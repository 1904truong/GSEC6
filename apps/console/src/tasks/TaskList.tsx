// Danh sách Kho Task (Spec 13.0 mục 11, 13.1c, 13.3): mọi bài theo Task ID, chia theo Unit và Lesson; lọc, xuất bản, mở trình soạn.
import type { Library, TaskRow } from '@gsec/content/private';
import { Button, IconButton, Icons } from '@gsec/ui';
import { useState } from 'react';
import type { Api } from '../app/apiClient';
import { Confirm } from '../app/Dialog';
import { MoreMenu, type MenuItem } from '../app/MoreMenu';
import { PageHead } from '../app/PageHead';
import { NEW_TASK } from '../app/route';
import { Seg } from '../app/Seg';
import { useToast } from '../app/Toast';
import { UI, errorText } from '../app/ui';
import type { Loaded } from '../app/useLoad';
import { Waiting } from '../app/Waiting';
import { STATES, STATE_IDS, byLesson, filterRows, formName, issueTexts, lessonTitle, placeOf, placeOptions, taskState, unitTitle, type Filter, type Place } from './labels';
import { Names } from './Names';

/** Dòng nhắc chung cho mọi bài còn dữ liệu giả định, thay cho chữ "giả định" ở từng dòng. */
function Guesses({ rows }: { rows: readonly TaskRow[] }) {
  const some = rows.filter((t) => t.provisional);
  if (some.length === 0) return null;
  const all = some.length === rows.length;
  const text = `${all ? `Cả ${some.length}` : some.length} bài còn dữ liệu giả định: dùng được ở bản chạy thử, chưa xuất bản được lên bản chạy thật.`;
  if (all) return <p className="notebar">{text}</p>;
  return (
    <details className="notebar">
      <summary>{text}</summary>
      {some.map((t) => t.code).join(', ')}
    </details>
  );
}

function State({ t }: { t: TaskRow }) {
  const [open, setOpen] = useState(false);
  const s = taskState(t);
  const texts = issueTexts(t.issues);
  return (
    <>
      <span className={`st st--${s.kind}`}>{s.text}</span>
      <small className="tasks__version num"> v{t.version}</small>
      {t.needsReview && <span className="tag tag--warn">Cần rà lại</span>}
      {texts.length > 0 && (
        <button type="button" className="linkbtn tasks__more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {texts.length} chỗ phải sửa
        </button>
      )}
      {open && texts.length > 0 && (
        <ul className="issues">
          {texts.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
    </>
  );
}

interface Props {
  api: Api;
  load: Loaded<Library>;
  filter: Filter;
  onFilter: (f: Filter) => void;
  /** Mở một bài, hoặc trang tạo bài mới. */
  onTask: (task: string) => void;
}

export function TaskList({ api, load, filter, onFilter, onTask }: Props) {
  const say = useToast();
  const [naming, setNaming] = useState<Place | null>(null);
  const [leaving, setLeaving] = useState<TaskRow | null>(null);
  const lib = load.data;
  const all = lib?.tasks ?? [];
  const kept = all.filter((t) => !t.archived);
  const rows = filterRows(all, filter);

  const act = async (t: TaskRow, work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      say({ kind: 'ok', text: `${t.code}: ${done}.` });
      load.reload();
    } catch (x) {
      say({ kind: 'err', text: `${t.code}: ${errorText(x)}` });
    }
  };
  const more = (t: TaskRow): MenuItem[] => {
    if (t.archived) return [{ label: 'Khôi phục về nháp', icon: <Icons.Eye size={16} aria-hidden="true" />, onPick: () => void act(t, () => api.setArchived(t.id, false), 'đã khôi phục về nháp') }];
    const live = t.status === 'published';
    return [
      ...(!live || t.draft ? [{ label: live ? 'Xuất bản bản nháp mới' : 'Xuất bản', icon: <Icons.Check size={16} aria-hidden="true" />, onPick: () => void act(t, () => api.publish(t.id), 'đã xuất bản') }] : []),
      ...(live ? [{ label: 'Gỡ xuất bản', icon: <Icons.EyeOff size={16} aria-hidden="true" />, bad: true, onPick: () => setLeaving(t) }] : []),
    ];
  };

  return (
    <>
      <PageHead title={UI.nav.tasks} note={lib ? `${kept.length} bài · ${kept.filter((t) => t.status === 'published').length} đã xuất bản` : undefined}>
        <Button surface="desktop" tier="main" variant="pri" aria-label="+ Task" disabled={!lib} onClick={() => onTask(NEW_TASK)}>
          <Icons.Plus size={16} aria-hidden="true" />
          Task
        </Button>
      </PageHead>
      <div className="body">
        <div className="tools">
          <label className="search">
            <Icons.Search size={15} aria-hidden="true" />
            <input className="in" type="search" aria-label="Tìm bài" placeholder="Tìm mã hoặc tên bài" value={filter.text} maxLength={80} autoComplete="off" onChange={(e) => onFilter({ ...filter, text: e.target.value })} />
          </label>
          <select className="in" aria-label="Khối và Unit" value={filter.at} onChange={(e) => onFilter({ ...filter, at: e.target.value })}>
            <option value="">Mọi Khối, mọi Unit</option>
            {lib &&
              placeOptions(lib).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.text}
                </option>
              ))}
          </select>
          <Seg label="Lọc theo trạng thái" value={filter.state} onChange={(state) => onFilter({ ...filter, state })} items={STATE_IDS.map((id) => ({ id, text: STATES[id], count: lib ? filterRows(all, { ...filter, state: id }).length : undefined }))} />
        </div>
        <Waiting load={load} />
        <Guesses rows={kept} />
        {lib && rows.length === 0 && <p className="empty">Không có bài nào khớp bộ lọc.</p>}
        {lib && rows.length > 0 && (
          <div className="wide">
            <table className="grid tasks">
              <thead>
                <tr>
                  <th>Task ID</th>
                  <th>Tên bài</th>
                  <th className="roomy">Task Form</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              {byLesson(rows).map((g, i, groups) => {
                const p = placeOf(g.key);
                const rename = `Sửa tên Unit ${p.unit}, Lesson ${p.lesson} của Khối ${p.grade}`;
                return (
                  <tbody key={g.key}>
                    {groups[i - 1]?.key.slice(0, 3) !== g.key.slice(0, 3) && (
                      <tr className="gr gr--unit">
                        <th colSpan={5}>{unitTitle(lib, p)}</th>
                      </tr>
                    )}
                    <tr className="gr">
                      <th colSpan={5}>
                        {lessonTitle(lib, p)}
                        <small className="num">{g.rows.length} bài</small>
                        <IconButton surface="desktop" tier="sm" variant="ghost" label={rename} onClick={() => setNaming(p)}>
                          <Icons.Pencil size={14} />
                        </IconButton>
                      </th>
                    </tr>
                    {g.rows.map((t) => (
                      <tr key={t.id} className={t.archived ? 'dim' : undefined}>
                        <td>
                          <code>{t.code}</code>
                        </td>
                        <td>
                          <button type="button" className="name" onClick={() => onTask(t.id)}>
                            {t.title}
                          </button>
                          {t.optional && <span className="small muted"> · không bắt buộc</span>}
                        </td>
                        <td className="muted roomy">{formName(t.formId)}</td>
                        <td>
                          <State t={t} />
                        </td>
                        <td className="actions">
                          <Button surface="desktop" tier="sm" aria-label={`Soạn ${t.code}`} onClick={() => onTask(t.id)}>
                            Soạn
                          </Button>
                          <MoreMenu name={t.code} items={more(t)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                );
              })}
            </table>
          </div>
        )}
      </div>
      {lib && naming && (
        <Names
          api={api}
          lib={lib}
          at={naming}
          onClose={() => setNaming(null)}
          onDone={(text) => {
            setNaming(null);
            say({ kind: 'ok', text });
            load.reload();
          }}
        />
      )}
      {leaving && (
        <Confirm title="Gỡ xuất bản" ok="Gỡ xuất bản" bad onOk={() => act(leaving, () => api.unpublish(leaving.id), 'đã gỡ xuất bản')} onClose={() => setLeaving(null)}>
          Gỡ xuất bản{' '}
          <b>
            {leaving.code} · {leaving.title}
          </b>
          ? Học sinh không mở được mã này cho tới khi xuất bản lại. Kết quả đã làm vẫn giữ.
        </Confirm>
      )}
    </>
  );
}
