// Trình soạn của một bài đã có (Spec 13.0 mục 13, 13.1b, 13.1c): lưu nháp không đổi bản học sinh đang làm; xuất bản tự lưu trước.
import { checkTask, type Partner, type TaskDetail, type TaskDoc, type TaskRow } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, type Api } from '../../app/apiClient';
import { PageHead } from '../../app/PageHead';
import { useToast } from '../../app/Toast';
import { errorText } from '../../app/ui';
import { useUnsaved, type LeaveGuard } from '../../app/useUnsaved';
import { Waiting } from '../../app/Waiting';
import type { StateKind } from '../labels';
import { EditorForm, IssueList } from './EditorForm';
import { BACK, Frame } from './Frame';
import { Manage } from './Manage';
import { sectionsOf } from './sections';

export interface TaskEditorProps {
  api: Api;
  id: string;
  rows: TaskRow[];
  guard: LeaveGuard;
  /** Mở bài khác, hoặc về danh sách (null); không hỏi phần chưa lưu. */
  onTask: (id: string | null) => void;
  /** Kho Task cần tải lại: tên, trạng thái, Task ID đã đổi. */
  onChanged: () => void;
}

function stateOf(d: TaskDetail): { kind: StateKind; text: string } {
  if (d.archived) return { kind: 'off', text: 'Đang ẩn' };
  if (d.status !== 'published') return { kind: 'wait', text: `Nháp v${d.version}, học sinh chưa mở được` };
  return { kind: 'on', text: `Học sinh đang làm v${d.liveVersion ?? d.version}${d.draft ? ` · bản nháp v${d.version} chưa xuất bản` : ''}` };
}

export function TaskEditor({ api, id, rows, guard, onTask, onChanged }: TaskEditorProps) {
  const say = useToast();
  const [detail, setDetail] = useState<TaskDetail | null>(null);
  const [doc, setDoc] = useState<TaskDoc | null>(null);
  const [fail, setFail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = detail !== null && doc !== null && doc !== detail.doc;
  const canLeave = useUnsaved(dirty, guard);

  /** `keep`: giữ phần đang soạn, chỉ lấy trạng thái mới. */
  const load = useCallback(
    async (keep = false) => {
      const d = await api.task(id);
      setDetail((old) => (keep && old ? { ...d, doc: old.doc } : d));
      if (!keep) setDoc(d.doc);
    },
    [api, id],
  );
  const open = useCallback(() => {
    setFail(null);
    load().catch((e: unknown) => setFail(errorText(e)));
  }, [load]);
  useEffect(open, [open]);

  const codes = useMemo(() => new Set(rows.map((r) => r.code)), [rows]);
  const check = useMemo(() => (doc && detail ? checkTask(doc, { codes, target: detail.target }) : null), [doc, detail, codes]);

  /** Làm một việc rồi báo; `work` trả câu báo khi xong. */
  const act = async (work: () => Promise<string>, keep = false) => {
    setBusy(true);
    try {
      const text = await work();
      await load(keep);
      setFail(null);
      say({ kind: 'ok', text });
      onChanged();
    } catch (e) {
      const stale = e instanceof ApiError && e.code === 'conflict' && !Array.isArray(e.body.issues);
      setFail(stale ? 'Bài đã được sửa ở nơi khác sau khi bạn mở. Chép lại phần vừa sửa rồi bấm Tải lại.' : errorText(e));
    } finally {
      setBusy(false);
    }
  };
  /** Lưu nếu có sửa. Lưu xong mà bước sau lỗi thì bản đang mở vẫn khớp với bản đã lưu. */
  const save = async () => {
    if (!doc || !detail || !dirty) return;
    await api.saveDraft(id, detail.updatedAt, doc);
    await load();
  };
  const publish = () =>
    act(async () => {
      await save();
      await api.publish(id);
      return 'Đã xuất bản. Lượt mở mới của học sinh dùng bản này.';
    });
  const pair = (p: Partner) =>
    act(async () => {
      await save();
      await api.publishWith(id, p.id);
      return `Đã xuất bản cả cặp với ${p.code}.`;
    });

  if (!detail || !doc || !check) {
    const row = rows.find((r) => r.id === id);
    return (
      <>
        <PageHead title={row ? `${row.code} · ${row.title}` : 'Soạn bài'} back={BACK} />
        <Waiting load={{ data: null, error: fail, reload: open }} />
      </>
    );
  }
  const state = stateOf(detail);
  return (
    <Frame
      title={`${detail.doc.code} · ${doc.title}`}
      note={
        <span className={`st st--${state.kind}`}>
          {state.text}
          {dirty ? ' · có thay đổi chưa lưu' : ''}
        </span>
      }
      actions={
        <>
          <Button surface="desktop" tier="main" disabled={busy || !dirty || !check.valid} onClick={() => void act(async () => (await save(), 'Đã lưu nháp. Học sinh chưa thấy thay đổi này.'))}>
            Lưu nháp
          </Button>
          <Button surface="desktop" tier="main" variant="pri" disabled={busy || !check.valid || detail.archived || (!dirty && !detail.draft && detail.status === 'published')} onClick={() => void publish()}>
            Xuất bản
          </Button>
        </>
      }
      fail={fail}
      onReload={() => canLeave() && open()}
      sections={sectionsOf(doc, check.issues, false)}
      api={api}
      doc={doc}
      ready={check.valid}
    >
      <IssueList issues={check.issues} />
      <EditorForm
        api={api}
        doc={doc}
        onDoc={setDoc}
        issues={check.issues}
        detail={detail}
        rows={rows}
        base={detail}
        links={{
          onPair: (p) => void pair(p),
          onReviewed: () => void act(async () => (await api.reviewed(id), 'Đã ghi nhận rà lại.'), true),
          onOpen: (other) => canLeave() && onTask(other),
        }}
      />
      <Manage
        api={api}
        detail={detail}
        locked={busy || dirty}
        dirty={dirty}
        act={act}
        onRemoved={() => {
          say({ kind: 'ok', text: `Đã xóa hẳn ${detail.doc.code}.` });
          onChanged();
          onTask(null);
        }}
        onError={setFail}
      />
    </Frame>
  );
}
