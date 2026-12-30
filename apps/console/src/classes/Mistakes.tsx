// Câu sai nhiều theo mã (Spec 10.4; Q3 của GĐ4): tỉ lệ học sinh không đúng ngay lần đầu, theo lượt hoàn thành đầu tiên.
import { useCallback, type ReactNode } from 'react';
import type { Api } from '../app/apiClient';
import { useLoad } from '../app/useLoad';
import { Waiting } from '../app/Waiting';
import { UnitSelect } from './UnitSelect';

export function Mistakes({ api, classId, unit, tabs, onUnit }: { api: Api; classId: string; unit: number | null; tabs: ReactNode; onUnit: (unit: number) => void }) {
  const load = useLoad(useCallback(() => api.mistakes(classId, unit), [api, classId, unit]));
  const { data } = load;
  return (
    <>
      <div className="tools">
        {tabs}
        {data && <UnitSelect value={data} onChange={onUnit} />}
      </div>
      <Waiting load={load} />
      {data && data.tasks.length > 0 && <p className="muted small">Số em chưa đạt ngay lần trả lời đầu, tính ở lượt làm xong đầu tiên của từng em. Câu chưa chấm được thì không tính.</p>}
      {data && data.unit !== null && data.tasks.length === 0 && <p className="empty">Chưa có câu nào sai.</p>}
      {data?.tasks.map((t) => (
        <section key={t.code} className="misses">
          <h2>
            <code>{t.code}</code> {t.title}
          </h2>
          <ol>
            {t.items.map((i) => (
              <li key={i.n} className="miss">
                <span className="muted num">{i.n}</span>
                <span>{i.text}</span>
                <span className="meter meter--warn" aria-hidden="true">
                  <i style={{ width: `${(100 * i.missed) / i.students}%` }} />
                </span>
                <span className="num">
                  {i.missed}/{i.students} em
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
