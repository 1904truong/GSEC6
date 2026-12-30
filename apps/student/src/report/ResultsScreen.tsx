// Màn "Kết quả của em" trong menu ☰ (Spec 10.4a mục 8): báo cáo cả Unit, bấm một Lesson để xem báo cáo Lesson, làm lại mã cần ôn.
import { unitReportCode } from '@gsec/codes';
import type { Report, TaskList } from '@gsec/content';
import { Button, Icons } from '@gsec/ui';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { Sheet } from '../app/Sheet';
import { UI, fill } from '../app/ui';
import { ReportCard } from './ReportCard';

const T = UI.results;

/** Các Unit có bài của khối đang học. */
export function unitsOf(list: TaskList): number[] {
  return [...new Set(list.tasks.map((x) => x.unit))].sort((a, b) => a - b);
}

/** Unit hiện lúc mở màn: Unit của bài mở gần nhất; Unit đó đã bị ẩn thì Unit đầu tiên có bài. */
export function startUnit(list: TaskList): number {
  const units = unitsOf(list);
  return units.includes(list.unit) ? list.unit : (units[0] ?? list.unit);
}

export function resultsError(e: unknown): string {
  if (e instanceof ApiError && e.status === 404) return T.none;
  return e instanceof ApiError && e.status === 0 ? UI.classes.offline : UI.classes.error;
}

export interface ResultsScreenProps {
  api: Pick<Api, 'tasks' | 'report'>;
  /** Làm lại một mã: đóng màn này rồi mở mã đó trong chat. */
  onOpen: (code: string) => void;
  onClose: () => void;
  onExpired: () => void;
}

export function ResultsScreen({ api, onOpen, onClose, onExpired }: ResultsScreenProps) {
  const [list, setList] = useState<TaskList | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  /** Mã báo cáo Lesson đang xem; null là đang xem cả Unit. */
  const [lesson, setLesson] = useState<string | null>(null);
  /** Lesson vừa xem: quay về cả Unit thì tiêu điểm nằm lại ở hàng đó. */
  const [left, setLeft] = useState<string | null>(null);
  const [reports, setReports] = useState<Partial<Record<string, Report>>>({});
  const [err, setErr] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  const units = list ? unitsOf(list) : [];
  const unit = list ? (picked ?? startUnit(list)) : null;
  const code = lesson ?? (list && unit !== null ? unitReportCode(list.grade, unit) : null);
  const report = code === null ? undefined : reports[code];
  const loaded = report !== undefined;

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) onExpired();
      else setErr(resultsError(e));
    },
    [onExpired],
  );
  useEffect(() => {
    if (list) return undefined;
    let live = true;
    api
      .tasks()
      .then((l) => live && setList(l))
      .catch((e: unknown) => live && fail(e));
    return () => {
      live = false;
    };
  }, [api, list, fail, tries]);
  useEffect(() => {
    if (code === null || loaded) return undefined;
    let live = true;
    api
      .report(code)
      .then((r) => live && setReports((all) => ({ ...all, [code]: r })))
      .catch((e: unknown) => live && fail(e));
    return () => {
      live = false;
    };
  }, [api, code, loaded, fail, tries]);

  const show = (next: string | null) => {
    setErr(null);
    setLeft(lesson);
    setLesson(next);
  };

  return (
    <Sheet title={T.title} onClose={onClose}>
      {lesson !== null && (
        <div className="results__up">
          <Button surface="phone" tier="secondary" autoFocus onClick={() => show(null)}>
            <Icons.ChevronLeft size={16} aria-hidden="true" />
            {fill(T.up, { unit: unit ?? '' })}
          </Button>
        </div>
      )}
      {lesson === null && units.length > 1 && (
        <div className="results__units" role="group" aria-label={T.pick}>
          {units.map((u) => (
            <button
              key={u}
              type="button"
              className={u === unit ? 'g-chip g-chip--on' : 'g-chip'}
              aria-pressed={u === unit}
              onClick={() => {
                setErr(null);
                setPicked(u);
              }}
            >
              Unit {u}
            </button>
          ))}
        </div>
      )}
      {!report && err === null && <p className="sheet__help">{UI.classes.loading}</p>}
      {report && (
        <>
          <div className="results__card" lang="en">
            {/* Xem cả Unit thì danh sách Lesson bấm được ở dưới thay cho See results. */}
            <ReportCard report={report} showResults={report.lesson !== null} />
          </div>
          {report.review.length > 0 && (
            <div className="results__again" role="group" aria-label={T.review}>
              {report.review.map((x) => (
                <Button key={x.code} surface="phone" tier="secondary" onClick={() => onOpen(x.code)}>
                  {fill(T.again, { code: x.code })}
                </Button>
              ))}
            </div>
          )}
          {report.lesson === null && (
            <>
              <h3 className="sheet__label">{T.lessons}</h3>
              <ul className="results__lessons">
                {report.lessons.map((l) => (
                  <li key={l.code}>
                    <button type="button" className="results__lesson" autoFocus={l.code === left} onClick={() => show(l.code)}>
                      <span className="results__name">{l.title ? `Lesson ${l.lesson} · ${l.title}` : `Lesson ${l.lesson}`}</span>
                      <span className={l.complete ? 'report__value report__value--done' : 'report__value'}>{`${l.done}/${l.total}`}</span>
                      <Icons.ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
      <p className="sheet__msg" role="status">
        {err}
      </p>
      {err !== null && (
        <Button
          surface="phone"
          tier="main"
          onClick={() => {
            setErr(null);
            setTries((n) => n + 1);
          }}
        >
          {T.retry}
        </Button>
      )}
    </Sheet>
  );
}
