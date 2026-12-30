// Màn chat học sinh (Spec 4): header, luồng tin và card bài, keypad, ô Ask your Coach; màn rộng có thêm cột trái (5.1).
import type { Finish, Me, MyClasses, ReadyTask, Resume, TaskList } from '@gsec/content';
import { TaskView, isSupported, type TaskCtx } from '@gsec/task-ui';
import { Bubble, ChipRow, DoneLine, Icons, browserVoice, useChatAnchor } from '@gsec/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, avatarUrl, type Api } from '../app/apiClient';
import { t } from '../app/chatTexts';
import { prefs } from '../app/prefs';
import { appRecorder } from '../app/recorder';
import { UI } from '../app/ui';
import { useRoomy, useWide } from '../app/useWide';
import { LessonDone, ReportCard } from '../report/ReportCard';
import { reportChips } from '../report/model';
import { ChatSheet } from './ChatSheet';
import { classNotes } from './classNotes';
import { Composer } from './Composer';
import { Header } from './Header';
import { KeypadPanel } from './KeypadPanel';
import { MenuPanel } from './MenuPanel';
import type { SheetName } from './menuItems';
import { activeTask, closeOldChips, collapseTasks, newId, type ChipAction, type ChipSpec, type Item, type TaskItem } from './model';
import { resolveInput, startLesson } from './resolve';
import { resumeAsk, taskIntro } from './resume';
import { Sidebar } from './Sidebar';
import { StartCards } from './StartCards';
import { useTaskList } from './useTaskList';
import { Welcome } from './Welcome';

export interface ChatProps {
  api: Api;
  me: Me;
  onMe: (me: Me) => void;
  onSignOut: () => void;
  onExpired: () => void;
  /** Tốc độ audio giả lập (e2e đặt nhanh hơn). */
  audioRate?: number;
}

export function Chat({ api, me, onMe, onSignOut, onExpired, audioRate }: ChatProps) {
  const [items, setItems] = useState<Item[]>(() => [
    { id: newId(), kind: 'welcome', text: t('chat.welcome'), vi: t('chat.welcomeVi') },
  ]);
  const [mine, setMine] = useState<MyClasses | null>(null);
  /** Đã hỏi xong máy chủ có bài dở hay không. */
  const [checked, setChecked] = useState(false);
  const [keypad, setKeypad] = useState(false);
  const [menu, setMenu] = useState(false);
  /** Màn phủ lên khung chat. */
  const [sheet, setSheet] = useState<SheetName | null>(null);
  /** Lesson mở sẵn ở keypad; null là chưa làm hay chọn Lesson nào ở lần mở App này. */
  const [lastLesson, setLastLesson] = useState<number | null>(null);
  const wide = useWide();
  const roomy = useRoomy();
  const scroller = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const { pinToBottom, away, toLatest } = useChatAnchor(scroller, content);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  /** Mã làm dở của lần trước, chưa chọn làm tiếp hay làm lại; `began` khi đã mở một bài ở lần này. */
  const unfinished = useRef<string | null>(null);
  const began = useRef(false);
  /** Đã nói cách nhập mã: chỉ nói một lần, sau bài đầu tiên của lần mở App này. */
  const guided = useRef(false);

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) onExpired();
      else setItems((xs) => [...xs, { id: newId(), kind: 'coach', text: t('chat.offline'), vi: t('chat.offlineVi') }]);
    },
    [onExpired],
  );

  const { list, failed, load, reload: loadList } = useTaskList(api, fail);

  // Không tải được lớp thì bỏ qua: việc học không phụ thuộc lớp. Admin học thử không có lớp.
  const loadClasses = useCallback(async () => {
    if (me.role !== 'student') return null;
    const r = await api.classes().catch(() => null);
    if (r) setMine(r);
    return r;
  }, [api, me.role]);
  useEffect(() => {
    let live = true;
    // Không hỏi được bài dở thì thôi: học sinh vẫn mở mã như thường.
    void Promise.all([api.current().catch(() => null), loadClasses()]).then(([cur, r]) => {
      if (!live) return;
      setChecked(true);
      const code = !began.current && cur && isSupported(cur.open.task.form) ? cur.open.task.code : null;
      if (code) unfinished.current = code;
      // Bài làm dở quan trọng hơn lời nhắc về lớp; lời mời vẫn có dấu ở nút ☰.
      const notes = code ? resumeAsk(code) : r ? classNotes(r) : [];
      // Học sinh đã bắt đầu gõ hoặc mở bài thì không chen thêm lời nhắc.
      if (notes.length) setItems((xs) => (xs.every((x) => x.kind === 'welcome' || x.kind === 'coach') ? [...xs, ...notes] : xs));
    });
    return () => {
      live = false;
    };
  }, [api, loadClasses]);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => {
    setMenu(false);
    menuButton.current?.focus();
  }, []);
  /** Nút ở cột trái đã mở màn phủ; menu ☰ thì để trống vì menu đóng theo. */
  const opener = useRef<HTMLElement | null>(null);
  const openSheet = (name: SheetName) => {
    opener.current = wide && document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setMenu(false);
    setSheet(name);
    if (name === 'classes') void loadClasses();
  };
  const closeSheet = () => {
    setSheet(null);
    // Khung chat còn `inert` tới lần vẽ sau nên chờ rồi mới trả tiêu điểm.
    requestAnimationFrame(() => (opener.current ?? menuButton.current)?.focus());
  };

  const add = (...more: Item[]) => setItems((xs) => [...closeOldChips(xs), ...more]);

  const taskItem = (open: ReadyTask, attemptId: string, run: number, resume?: Resume): TaskItem => {
    const { task, texts, params, source, aiSimulated } = open;
    began.current = true;
    unfinished.current = null;
    setLastLesson(Number(task.code[3]));
    return { id: newId(), kind: 'task', code: task.code, title: task.title, task, texts, params, source, aiSimulated, attemptId, resume, run, done: false };
  };

  const startTask = async (code: string, run = 0) => {
    const open = await api.open(code);
    // API có thể mới hơn bản App: dạng chưa có module ở máy này cũng báo chat.later.
    if (open.status === 'later' || !isSupported(open.task.form)) {
      const title = open.status === 'later' ? open.title : open.task.title;
      add({ id: newId(), kind: 'coach', text: `<b>${code}</b> · ${title}` }, { id: newId(), kind: 'coach', text: t('chat.later'), vi: t('chat.laterVi') });
      return;
    }
    const { attemptId } = await api.start(code, run > 0);
    const item = taskItem(open, attemptId, run);
    if (run > 0) {
      setItems((xs) => xs.map((x) => (x.kind === 'task' && x.code === code ? item : x)));
      return;
    }
    add(...taskIntro(open), item);
  };

  /** Làm tiếp bài dở. Hỏi lại máy chủ vì bài có thể đã làm tiếp hoặc xong ở máy khác; không còn thì mở như mã mới. */
  const resumeTask = async (code: string) => {
    try {
      const cur = await api.current();
      if (cur?.open.task.code === code) add(...taskIntro(cur.open), taskItem(cur.open, cur.attemptId, 0, cur.progress));
      else await doOpen(code);
    } catch (e) {
      fail(e);
    }
  };

  const openCode = async (code: string) => {
    const cur = activeTask(itemsRef.current);
    if (cur) {
      add(
        { id: newId(), kind: 'coach', ...(cur.code === code ? { text: t('chat.restart', { code }), vi: t('chat.restartVi', { code }) } : { text: t('chat.switch', { cur: cur.code, code }), vi: t('chat.switchVi', { cur: cur.code, code }) }) },
        {
          id: newId(),
          kind: 'chips',
          chosen: null,
          chips: [
            { id: 'keep', label: t('chat.keepGoing'), action: { kind: 'keep' } },
            cur.code === code
              ? { id: 'restart', label: t('chat.startAgain'), action: { kind: 'restart', code } }
              : { id: 'switch', label: t('chat.switchBtn'), action: { kind: 'switch', code } },
          ],
        },
      );
      return;
    }
    // Gõ lại đúng mã đang dở của lần trước: hỏi, không lặng lẽ bỏ phần đã nộp.
    if (unfinished.current === code) add(...resumeAsk(code));
    else await doOpen(code);
  };

  const doOpen = async (code: string) => {
    const cur = activeTask(itemsRef.current);
    if (cur) api.abandon(cur.attemptId).catch(() => undefined);
    setItems((xs) => collapseTasks(xs, { done: (c) => t('chat.doneLine', { code: c }), notDone: (c) => t('chat.notFinished', { code: c }) }));
    try {
      await startTask(code);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) add({ id: newId(), kind: 'coach', text: t('chat.notFound', { code }), vi: t('chat.notFoundVi') });
      else fail(e);
    }
  };

  /** Báo cáo chỉ để xem: bài đang làm dở vẫn giữ nguyên. */
  const openReport = async (code: string) => {
    try {
      const report = await api.report(code);
      pinToBottom();
      add({ id: newId(), kind: 'report', report }, { id: newId(), kind: 'chips', chosen: null, chips: reportChips(report) });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) add({ id: newId(), kind: 'coach', text: t('chat.notFound', { code }), vi: t('chat.reportNotFoundVi') });
      else fail(e);
    }
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    pinToBottom();
    add({ id: newId(), kind: 'me', text });
    answer(text, list);
  };

  const answer = (text: string, known: TaskList | null) => {
    const r = resolveInput(text, known);
    // Chưa có danh sách bài thì chưa biết 3 số cuối khớp bài nào: tải xong mới trả lời.
    if (r.kind === 'noEnd' && !known) load().then((l) => answer(text, l), fail);
    else if (r.kind === 'open') void openCode(r.code);
    else if (r.kind === 'which') {
      add(
        { id: newId(), kind: 'coach', text: t('chat.which', { n: r.codes.length, digits: r.digits }) },
        {
          id: newId(),
          kind: 'chips',
          chosen: null,
          chips: r.codes.map((c) => ({ id: c, label: t('chat.whichChip', { code: c, unit: Number(c.slice(1, 3)) }), action: { kind: 'open', code: c } })),
        },
      );
    } else if (r.kind === 'noEnd') add({ id: newId(), kind: 'coach', text: t('chat.noEnd', { digits: r.digits }), vi: t('chat.noEndVi') });
    else if (r.kind === 'report') void openReport(r.code);
    else if (r.kind === 'digits') add({ id: newId(), kind: 'coach', text: t('chat.digits'), vi: t('chat.digitsVi') });
    else add({ id: newId(), kind: 'coach', text: t('chat.fixed'), vi: t('chat.fixedVi') });
  };

  const chip = (rowId: string, chipId: string, action: ChipAction, label: string) => {
    // Mở màn Lớp học không phải một lựa chọn: đóng màn rồi vẫn bấm lại được.
    if (action.kind === 'classes') return openSheet('classes');
    pinToBottom();
    setItems((xs) => xs.map((x) => (x.id === rowId && x.kind === 'chips' ? { ...x, chosen: chipId } : x)));
    if (action.kind === 'keypad') {
      setKeypad(true);
      return;
    }
    add({ id: newId(), kind: 'me', text: label });
    // Chip ở báo cáo có thể bấm khi đang làm dở một bài: hỏi trước như khi gõ mã (Spec 4.4).
    if (action.kind === 'open') void openCode(action.code);
    else if (action.kind === 'resume') void resumeTask(action.code);
    else if (action.kind === 'switch' || action.kind === 'restart') void doOpen(action.code);
    else if (action.kind === 'report') void openReport(action.code);
  };

  const finished = (item: TaskItem, f: Finish) => {
    setItems((xs) => xs.map((x) => (x.id === item.id && x.kind === 'task' ? { ...x, done: true } : x)));
    loadList();
    const next = f.next;
    if (next) setLastLesson(Number(next.code[3]));
    const done: Item[] = f.lessonDone ? [{ id: newId(), kind: 'lessonDone', ...f.lessonDone }] : [];
    const say: Item = next
      ? { id: newId(), kind: 'coach', text: t('chat.next', { code: next.code }) }
      : { id: newId(), kind: 'coach', text: t('chat.unitDone', { unit: Number(item.code.slice(1, 3)) }) };
    const guide: Item[] = next && !guided.current ? [{ id: newId(), kind: 'coach', text: t('chat.intro'), vi: t('chat.introVi') }] : [];
    if (guide.length) guided.current = true;
    const chips: ChipSpec[] = [];
    if (f.lessonDone) chips.push({ id: 'report', label: t('chat.seeReport', { rc: f.lessonDone.report }), action: { kind: 'report', code: f.lessonDone.report } });
    if (next) {
      chips.push(
        // Có chip báo cáo ở trước thì xuống hàng, giữ Enter code đi cùng mũi tên.
        { id: 'keypad', label: t('chat.enterCode'), icon: 'keyboard', newRow: f.lessonDone !== undefined && f.lessonDone !== null, action: { kind: 'keypad' } },
        { id: 'next', label: '', icon: 'arrow', aria: next.code, action: { kind: 'open', code: next.code } },
      );
    }
    add(...done, say, ...guide, ...(chips.length ? [{ id: newId(), kind: 'chips' as const, chosen: null, chips }] : []));
  };

  const ctxFor = (item: TaskItem): TaskCtx => ({
    texts: item.texts,
    params: item.params,
    source: item.source,
    aiSimulated: item.aiSimulated,
    resume: item.resume,
    audioRate,
    loadAudio: api.audio,
    recorder: appRecorder(),
    voice: browserVoice(),
    prefs,
    api: {
      first: (answers, unchecked) => api.first(item.attemptId, answers, unchecked),
      repair: (i, a) => api.repair(item.attemptId, i, a),
      unit: (i, a, mode) => api.unit(item.attemptId, i, a, mode),
      transcribe: (i, wav) => api.transcribe(item.attemptId, i, wav),
      read: (i, wav) => api.read(item.attemptId, i, wav),
      keep: (i, unchecked, work) => api.keep(item.attemptId, i, unchecked, work),
      save: (choice, other) => api.save(item.attemptId, choice, other),
    },
    onDone: (f) => finished(item, f),
    onReset: () => {
      pinToBottom();
      startTask(item.code, item.run + 1).catch(fail);
    },
    onActivity: pinToBottom,
  });

  /** Bài đang mở mà chưa xong. */
  const doing = activeTask(items);
  /** Chưa làm gì ở lần mở App này: máy tính và iPad đặt lời chào, ô nhập và ba thẻ ở giữa khung. */
  const fresh = !keypad && items.every((x) => x.kind === 'welcome' || x.kind === 'coach' || x.kind === 'chips');
  const pickLesson = (lesson: number) => {
    setSheet(null);
    setLastLesson(lesson);
    setKeypad(true);
  };
  const account = { name: me.displayName, username: me.username, avatar: avatarUrl(me.avatarAt), invites: mine?.invites.length ?? 0, task: doing?.code ?? null, onOpen: openSheet, onSignOut };
  const placeholder = t('chat.placeholder');
  const ctxCache = useMemo(() => new Map<string, TaskCtx>(), []);

  return (
    <div className="shell">
      {wide && (
        <Sidebar
          {...account}
          list={list}
          failed={failed}
          onRetry={loadList}
          sheet={sheet}
          onLesson={pickLesson}
        />
      )}
      <div className={fresh ? 'frame frame--fresh' : 'frame'} inert={sheet !== null}>
        <Header
          status={t('chat.ready')}
          task={doing}
          noMenu={wide}
          keypadLabel={t('chat.enterCode')}
          onKeypad={() => setKeypad(true)}
          menuOpen={menu}
          menuRef={menuButton}
          invited={(mine?.invites.length ?? 0) > 0}
          onMenu={() => {
            if (!menu) void loadClasses();
            setMenu(!menu);
          }}
        />
        {menu && !wide && <MenuPanel {...account} onClose={closeMenu} />}
        <div className="chat__wrap">
          <main className="chat" ref={scroller}>
            {/* Trình đọc màn hình đọc tin mới; card bài tự có dòng báo riêng nên không đọc lại từng thay đổi bên trong. */}
            <div
              className="chat__inner"
              ref={content}
              role="log"
              aria-live="polite"
              aria-label={UI.chatLog}
            >
              {items.map((it) => {
                if (it.kind === 'welcome') return <Welcome key={it.id} title={me.displayName ? t('chat.hello', { name: me.displayName }) : t('chat.helloNoName')} text={it.text} vi={it.vi} />;
                if (it.kind === 'coach') return <Bubble key={it.id} who="coach" text={it.text} vi={it.vi} />;
                if (it.kind === 'me') return <Bubble key={it.id} who="me" text={it.text} />;
                if (it.kind === 'lessonDone') return <LessonDone key={it.id} lesson={it.lesson} report={it.report} />;
                if (it.kind === 'report')
                  return (
                    <div key={it.id} className="chat__report">
                      <ReportCard report={it.report} />
                    </div>
                  );
                if (it.kind === 'line') return <DoneLine key={it.id} text={it.text} done={it.done} />;
                if (it.kind === 'chips')
                  return (
                    <ChipRow
                      key={it.id}
                      chosen={it.chosen}
                      chips={it.chips.map((c) => ({
                        id: c.id,
                        aria: c.aria,
                        newRow: c.newRow,
                        label: (
                          <>
                            {c.icon === 'keyboard' && <Icons.Keyboard size={16} aria-hidden="true" />}
                            {c.label}
                            {c.icon === 'arrow' && <Icons.ArrowRight size={16} aria-hidden="true" />}
                          </>
                        ),
                      }))}
                      onPick={(id) => {
                        const c = it.chips.find((x) => x.id === id);
                        if (c) chip(it.id, id, c.action, c.label || c.aria || '');
                      }}
                    />
                  );
                const key = `${it.id}-${it.run}-${it.attemptId}`;
                let ctx = ctxCache.get(key);
                if (!ctx) {
                  ctx = ctxFor(it);
                  ctxCache.set(key, ctx);
                }
                return (
                  <div key={key} className="chat__task" aria-live="off">
                    <TaskView task={it.task} ctx={ctx} />
                  </div>
                );
              })}
            </div>
          </main>
          {away && (
            <button type="button" className="g-btn g-btn--phone-secondary g-btn--round chat__latest" aria-label={UI.latest} title={UI.latest} onClick={toLatest}>
              <Icons.ArrowDown size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        {keypad && (
          <KeypadPanel
            key={lastLesson}
            list={list}
            lastLesson={lastLesson ?? startLesson(list, unfinished.current)}
            onClose={() => setKeypad(false)}
            onOpen={(code) => {
              setKeypad(false);
              send(code);
            }}
            texts={{ enter: t('chat.enterCode') }}
          />
        )}
        <Composer placeholder={placeholder} keypadLabel={wide ? null : t('chat.enterCode')} hidden={keypad} onKeypad={() => setKeypad(true)} onSend={send} />
        {fresh && roomy && (
          <StartCards list={checked ? list : null} unfinished={unfinished.current} onTask={send} onLesson={pickLesson} onResults={() => openSheet('results')} />
        )}
      </div>
      {sheet !== null && (
        <ChatSheet
          name={sheet}
          api={api}
          me={me}
          onMe={onMe}
          mine={mine}
          code={items.findLast((x) => x.kind === 'task')?.code ?? null}
          onOpen={(code) => {
            closeSheet();
            send(code);
          }}
          onClassesChanged={() => {
            void loadClasses();
            loadList();
          }}
          onClose={closeSheet}
          onExpired={onExpired}
        />
      )}
    </div>
  );
}
