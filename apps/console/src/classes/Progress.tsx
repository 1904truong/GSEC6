// Tiến độ lớp (Spec 10.4, 13.0 mục 9): mỗi Lesson một cột, bấm tên Lesson thì mở ra từng mã. Kết quả là lượt xong gần nhất; xuất CSV đủ mọi mã.
import type { ClassDetail, ClassProgress, ProgressCell } from '@gsec/content';
import { Button, Icons } from '@gsec/ui';
import { Fragment, useState, type ReactNode } from 'react';
import { Link } from '../app/Link';
import type { Loaded } from '../app/useLoad';
import { Waiting } from '../app/Waiting';
import { UnitSelect } from './UnitSelect';
import { download, progressCsv } from './csv';
import { KINDS, cellKind, cellShort, cellText, type CellKind } from './labels';

/** Chỗ của từng mã trong hàng, gom theo Lesson. */
function lessonsOf(tasks: ClassProgress['tasks']): { lesson: number; at: number[] }[] {
  const out: { lesson: number; at: number[] }[] = [];
  tasks.forEach((t, i) => {
    const last = out.at(-1);
    if (last?.lesson === t.lesson) last.at.push(i);
    else out.push({ lesson: t.lesson, at: [i] });
  });
  return out;
}

export const doneCount = (cells: readonly ProgressCell[]) => cells.filter((c) => c.status === 'done').length;

/** Ô một Lesson: số mã đã xong và dãy vạch, mỗi vạch một mã. Màu chỉ là phần thêm, số mã cần ôn có ghi bằng chữ. */
function LessonCell({ cells }: { cells: ProgressCell[] }) {
  const done = doneCount(cells);
  const review = cells.filter((c) => c.review).length;
  return (
    <span className={done ? 'ls num' : 'ls ls--zero num'} title={review ? `${review} mã cần ôn` : undefined}>
      {done}/{cells.length}
      {review > 0 && <span className="vh">, {review} mã cần ôn</span>}
      <span className="ticks" aria-hidden="true">
        {cells.map((c, i) => (
          <i key={i} className={`k-${cellKind(c)}`} />
        ))}
      </span>
    </span>
  );
}

function CodeCell({ cell }: { cell: ProgressCell }) {
  const long = cellText(cell) || 'Chưa làm';
  return (
    <span className={`cell cell--${cellKind(cell)}`} title={cell.runs > 1 ? `${long} · đã làm ${cell.runs} lượt` : long}>
      <span aria-hidden="true">{cellShort(cell)}</span>
      <span className="vh">{long}</span>
    </span>
  );
}

function Table({ data, classId }: { data: ClassProgress; classId: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const lessons = lessonsOf(data.tasks);
  return (
    <>
      <ul className="legend">
        {(Object.entries(KINDS) as [CellKind, string][]).map(([kind, text]) => (
          <li key={kind}>
            <i className={`k-${kind}`} />
            {text}
          </li>
        ))}
      </ul>
      <div className="wide" tabIndex={0} role="region" aria-label="Bảng tiến độ">
        <table className="grid pg">
          <thead>
            <tr>
              <th>Học sinh</th>
              <th>Đã xong</th>
              {lessons.map(({ lesson, at }) => {
                const on = open === lesson;
                return (
                  <Fragment key={lesson}>
                    <th className={on ? 'pg__open' : undefined}>
                      <button type="button" className="lh" aria-expanded={on} aria-label={`Lesson ${lesson}`} title={on ? 'Thu gọn' : 'Xem từng mã'} onClick={() => setOpen(on ? null : lesson)}>
                        {on ? <Icons.ChevronLeft size={13} aria-hidden="true" /> : <Icons.ChevronRight size={13} aria-hidden="true" />}
                        <span className="lh__long">Lesson {lesson}</span>
                        <span className="lh__short">L{lesson}</span>
                      </button>
                    </th>
                    {on &&
                      at.map((i) => (
                        <th key={i} className="pg__open num" title={data.tasks[i]?.title}>
                          {data.tasks[i]?.code}
                        </th>
                      ))}
                  </Fragment>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.students.map((s) => (
              <tr key={s.id}>
                <th scope="row">
                  <Link className="name" to={{ page: 'student', id: classId, studentId: s.id, tab: 'work', unit: data.unit }}>
                    {s.name}
                  </Link>
                </th>
                <td className="pg__sum num">
                  {doneCount(s.cells)}
                  <span className="muted">/{data.tasks.length}</span>
                </td>
                {lessons.map(({ lesson, at }) => {
                  const cells = at.map((i) => s.cells[i]).filter((c): c is ProgressCell => c !== undefined);
                  const on = open === lesson;
                  return (
                    <Fragment key={lesson}>
                      <td className={on ? 'pg__open' : undefined}>
                        <LessonCell cells={cells} />
                      </td>
                      {on &&
                        cells.map((c, i) => (
                          <td key={at[i]} className="pg__open num">
                            <CodeCell cell={c} />
                          </td>
                        ))}
                    </Fragment>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">Bấm tên Lesson để xem kết quả từng mã. Mỗi ô là lượt làm xong gần nhất.</p>
    </>
  );
}

export function Progress({ k, load, tabs, onUnit }: { k: ClassDetail; load: Loaded<ClassProgress>; tabs: ReactNode; onUnit: (unit: number) => void }) {
  const { data } = load;
  return (
    <>
      <div className="tools">
        {tabs}
        {data && <UnitSelect value={data} onChange={onUnit} />}
        <span className="grow" />
        {data && (
          <Button surface="desktop" tier="main" disabled={data.students.length === 0 || data.tasks.length === 0} onClick={() => download(`tien-do-khoi${k.grade}-unit${data.unit}.csv`, progressCsv(data))}>
            <Icons.Download size={16} aria-hidden="true" />
            Xuất CSV
          </Button>
        )}
      </div>
      <Waiting load={load} />
      {/* Sang Unit khác thì đóng Lesson đang mở. */}
      {data && data.students.length > 0 && data.tasks.length > 0 && <Table key={data.unit} data={data} classId={k.id} />}
    </>
  );
}
