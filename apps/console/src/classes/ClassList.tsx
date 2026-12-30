// Danh sách lớp (Spec 10.4a, 13.0 mục 3): mỗi lớp một thẻ, bấm chỗ nào trên thẻ cũng mở lớp. Giáo viên thấy lớp của mình;
// Admin thấy mọi lớp kèm tên giáo viên. Có từ hai khối trở lên thì xếp theo khối.
import type { ClassListItem } from '@gsec/content';
import { Button, Icons } from '@gsec/ui';
import { Link } from '../app/Link';
import { PageHead } from '../app/PageHead';
import { UI } from '../app/ui';
import type { Loaded } from '../app/useLoad';
import { Waiting } from '../app/Waiting';
import { JoinCode } from './JoinCode';
import { shortName } from './labels';

/** Mức xong trung bình của lớp, hoặc lý do chưa có con số đó. */
function Average({ k }: { k: ClassListItem }) {
  if (k.average === null) return <p className="klass__none">{k.students ? 'Khối này chưa có bài.' : 'Gửi mã lớp để học sinh vào lớp.'}</p>;
  return (
    <div className="klass__avg">
      <p>
        {`Trung bình xong Unit ${k.unit ?? ''}`}
        <b className="num">{k.average}%</b>
      </p>
      <div className="meter" aria-hidden="true">
        <i style={{ width: `${k.average}%` }} />
      </div>
    </div>
  );
}

function Card({ k, admin, level: Name }: { k: ClassListItem; admin: boolean; level: 'h2' | 'h3' }) {
  return (
    <li className="klass">
      <div className="klass__head">
        <span className="tile" aria-hidden="true">
          {shortName(k.name)}
        </span>
        <div>
          <Name>
            <Link to={{ page: 'class', id: k.id, tab: 'progress', unit: null }}>{k.name}</Link>
          </Name>
          <p>{admin ? `Khối ${k.grade} · ${k.teacher ?? 'Giáo viên chưa ghi tên'}` : `Khối ${k.grade}`}</p>
        </div>
      </div>
      <Average k={k} />
      <div className="klass__foot">
        <p>
          {`${k.students} học sinh`}
          {k.pending > 0 && <small>{`${k.pending} lời mời chờ`}</small>}
        </p>
        <JoinCode code={k.joinCode} of={k.name} />
      </div>
    </li>
  );
}

function Cards({ rows, admin, level }: { rows: ClassListItem[]; admin: boolean; level: 'h2' | 'h3' }) {
  return (
    <ul className="klasses">
      {rows.map((k) => (
        <Card key={k.id} k={k} admin={admin} level={level} />
      ))}
    </ul>
  );
}

export function ClassList({ admin, load, onAdd }: { admin: boolean; load: Loaded<{ classes: ClassListItem[] } | null>; onAdd: () => void }) {
  const rows = load.data?.classes ?? [];
  const grades = [...new Set(rows.map((k) => k.grade))].sort((a, b) => a - b);
  return (
    <>
      <PageHead title={admin ? UI.nav.classes : UI.myClasses} note={rows.length ? `${rows.length} lớp` : undefined}>
        <Button surface="desktop" tier="main" variant="pri" onClick={onAdd}>
          <Icons.Plus size={16} aria-hidden="true" />
          {UI.newClass}
        </Button>
      </PageHead>
      <div className="body">
        <Waiting load={load} />
        {load.data && rows.length === 0 && (
          <div className="empty">
            <p>Chưa có lớp nào.</p>
            <p>{`Bấm "${UI.newClass}" để có mã lớp gửi cho học sinh.`}</p>
          </div>
        )}
        {grades.length === 1 && <Cards rows={rows} admin={admin} level="h2" />}
        {grades.length > 1 &&
          grades.map((g) => {
            const own = rows.filter((k) => k.grade === g);
            return (
              <section key={g} className="grade">
                <h2>
                  Khối {g} <small>{own.length} lớp</small>
                </h2>
                <Cards rows={own} admin={admin} level="h3" />
              </section>
            );
          })}
      </div>
    </>
  );
}
