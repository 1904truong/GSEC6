// Chi tiết một học sinh (Spec 10.4, 13.0): bài làm trong Unit gom theo Lesson, kể cả mã chưa làm, mở một lượt để xem từng câu; báo cáo Lesson/Unit. Chỉ xem, không sửa.
import { parseTaskCode } from '@gsec/codes';
import type { StudentWork } from '@gsec/content';
import { Button } from '@gsec/ui';
import { Fragment, useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { Face } from '../app/Face';
import { PageHead } from '../app/PageHead';
import { useNav, type Route } from '../app/route';
import { Tabs } from '../app/Seg';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { Waiting } from '../app/Waiting';
import { AttemptDetail } from './AttemptDetail';
import { StudentReport } from './StudentReport';
import { UnitSelect } from './UnitSelect';
import { cellKind, dateText, resultText } from './labels';

type Attempt = StudentWork['attempts'][number];
interface TaskRuns {
  code: string;
  title: string;
  lesson: number;
  /** Mới nhất trước. */
  runs: Attempt[];
}

/** Mọi mã của Unit kèm các lượt đã làm, gom theo Lesson. Bài đã ẩn mà em từng làm vẫn hiện. */
export function lessonsOf(w: Pick<StudentWork, 'tasks' | 'attempts'>): { lesson: number; tasks: TaskRuns[] }[] {
  const known = new Set(w.tasks.map((t) => t.code));
  const gone = new Map(w.attempts.filter((a) => !known.has(a.code)).map((a) => [a.code, { code: a.code, title: a.title, lesson: parseTaskCode(a.code)?.lesson ?? 0 }]));
  const all = [...w.tasks, ...gone.values()].sort((a, b) => a.code.localeCompare(b.code)).map((t) => ({ ...t, runs: w.attempts.filter((a) => a.code === t.code) }));
  return [...new Set(all.map((t) => t.lesson))].map((lesson) => ({ lesson, tasks: all.filter((t) => t.lesson === lesson) }));
}

const finished = (t: TaskRuns) => t.runs.some((r) => r.status === 'finished');

function runText(a: Attempt): string {
  if (a.status === 'finished') return resultText(a.result);
  return a.status === 'open' ? 'Đang làm' : 'Bỏ dở';
}

function Work({ api, at, data }: { api: Api; at: Extract<Route, { page: 'student' }>; data: StudentWork }) {
  const [open, setOpen] = useState<string | null>(null);
  const row = (t: TaskRuns, a: Attempt, first: boolean) => (
    <Fragment key={a.id}>
      <tr>
        <td className="codecol">{first && <code>{t.code}</code>}</td>
        <td>{first ? t.title : <span className="muted">Lượt trước</span>}</td>
        <td className="muted num roomy">{dateText(a.startedAt)}</td>
        <td>
          <span className={`cell cell--${cellKind({ status: a.status === 'finished' ? 'done' : 'started', review: a.review })}`}>{runText(a)}</span>
        </td>
        <td className="actions">
          {a.status === 'finished' && (
            <Button surface="desktop" tier="sm" aria-expanded={open === a.id} aria-label={`${open === a.id ? 'Đóng' : 'Xem bài'} ${t.code}`} onClick={() => setOpen(open === a.id ? null : a.id)}>
              {open === a.id ? 'Đóng' : 'Xem bài'}
            </Button>
          )}
        </td>
      </tr>
      {open === a.id && (
        <tr className="detail">
          <td colSpan={5}>
            <AttemptDetail api={api} classId={at.id} studentId={at.studentId} attemptId={a.id} />
          </td>
        </tr>
      )}
    </Fragment>
  );
  return (
    <div className="wide">
      <table className="grid">
        {lessonsOf(data).map(({ lesson, tasks }) => (
          <tbody key={lesson}>
            <tr className="gr">
              <th colSpan={5} scope="rowgroup">
                Lesson {lesson}
                <small className="num">
                  {tasks.filter(finished).length}/{tasks.length} đã xong
                </small>
              </th>
            </tr>
            {tasks.map((t) =>
              t.runs.length ? (
                t.runs.map((a, i) => row(t, a, i === 0))
              ) : (
                <tr key={t.code}>
                  <td className="codecol">
                    <code>{t.code}</code>
                  </td>
                  <td>{t.title}</td>
                  <td className="roomy" />
                  <td>
                    <span className="cell cell--none">Chưa làm</span>
                  </td>
                  <td />
                </tr>
              ),
            )}
          </tbody>
        ))}
      </table>
    </div>
  );
}

export function StudentPage({ api, at }: { api: Api; at: Extract<Route, { page: 'student' }> }) {
  const nav = useNav();
  const load = useLoad(useCallback(() => api.studentWork(at.id, at.studentId, at.unit), [api, at.id, at.studentId, at.unit]));
  const { data } = load;
  const done = data ? data.tasks.filter((t) => data.attempts.some((a) => a.code === t.code && a.status === 'finished')).length : 0;
  const note = data ? [data.student.username, ...(data.unit === null ? [] : [`đã xong ${done}/${data.tasks.length} của Unit ${data.unit}`])].join(' · ') : undefined;
  const bar = data && (
    <>
      <Tabs
        label="Phần của học sinh"
        items={[
          { text: 'Bài làm', to: { ...at, tab: 'work' }, on: at.tab === 'work' },
          { text: 'Báo cáo', to: { ...at, tab: 'report' }, on: at.tab === 'report' },
        ]}
      />
      <UnitSelect value={data} onChange={(unit) => nav?.jump({ ...at, unit }, true)} />
    </>
  );
  return (
    <>
      <PageHead title={data?.student.name ?? (load.error ? 'Học sinh' : UI.loading)} note={note} mark={data && <Face name={data.student.name} />} back={{ to: { page: 'class', id: at.id, tab: 'progress', unit: at.unit }, label: data?.className ?? 'lớp' }} />
      <div className="body">
        <Waiting load={load} />
        {data && at.tab === 'report' && data.unit !== null ? (
          <StudentReport key={data.unit} api={api} classId={at.id} studentId={at.studentId} grade={data.grade} unit={data.unit} bar={bar} />
        ) : (
          bar && <div className="tools">{bar}</div>
        )}
        {data && at.tab === 'work' && data.unit !== null && <Work api={api} at={at} data={data} />}
      </div>
    </>
  );
}
