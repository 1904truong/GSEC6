// Học sinh trong lớp và lời mời đang chờ. Giáo viên không tự thêm học sinh: chỉ mời, học sinh tự chấp nhận (Spec 10.4a mục 4).
import type { ClassDetail, ClassProgress } from '@gsec/content';
import { Button, Icons, buttonClass } from '@gsec/ui';
import { useState, type ReactNode } from 'react';
import type { Api } from '../app/apiClient';
import { Confirm } from '../app/Dialog';
import { Face } from '../app/Face';
import { Link } from '../app/Link';
import { MoreMenu } from '../app/MoreMenu';
import type { Route } from '../app/route';
import { dateText } from './labels';
import { doneCount } from './Progress';

interface Props {
  api: Api;
  k: ClassDetail;
  /** Bảng tiến độ của Unit đang xem, để ghi số bài đã xong; chưa tải xong thì null. */
  table: ClassProgress | null;
  tabs: ReactNode;
  /** Chạy thao tác rồi báo kết quả hoặc lỗi ở góc màn hình; trả false khi lỗi. */
  act: (work: () => Promise<unknown>, done: string) => Promise<boolean>;
  onInvite: () => void;
}

export function Members({ api, k, table, tabs, act, onInvite }: Props) {
  const [leaving, setLeaving] = useState<{ id: string; name: string } | null>(null);
  const total = table?.tasks.length ?? 0;
  const done = (id: string) => {
    const s = table?.students.find((x) => x.id === id);
    return s && total ? `${doneCount(s.cells)}/${total}` : '';
  };
  const work = (studentId: string): Route => ({ page: 'student', id: k.id, studentId, tab: 'work', unit: table?.unit ?? null });

  return (
    <>
      <div className="tools">
        {tabs}
        <span className="grow" />
        <Button surface="desktop" tier="main" variant="pri" onClick={onInvite}>
          <Icons.Plus size={16} aria-hidden="true" />
          Mời học sinh
        </Button>
      </div>
      <div className="wide">
        <table className="grid">
          <thead>
            <tr>
              <th>Học sinh</th>
              <th>{table?.unit ? `Đã xong Unit ${table.unit}` : 'Đã xong'}</th>
              <th className="roomy">Ngày vào lớp</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {k.invites.map((i) => (
              <tr key={i.id}>
                <td>
                  <div className="who">
                    <span className="face" aria-hidden="true">
                      ?
                    </span>
                    <p>
                      <code>{i.username}</code>
                      <small>{`Mời lúc ${dateText(i.createdAt)}`}</small>
                    </p>
                  </div>
                </td>
                <td colSpan={2}>
                  <span className="st st--wait">Lời mời đang chờ</span>
                </td>
                <td className="actions">
                  <Button surface="desktop" tier="sm" variant="danger" aria-label={`Hủy lời mời ${i.username}`} onClick={() => void act(() => api.cancelInvite(k.id, i.id), `Đã hủy lời mời "${i.username}".`)}>
                    Hủy lời mời
                  </Button>
                </td>
              </tr>
            ))}
            {k.members.map((m) => (
              <tr key={m.id}>
                <td>
                  <div className="who">
                    <Face name={m.name} />
                    <p>
                      <Link className="name" to={work(m.id)}>
                        {m.name}
                      </Link>
                      <small>{m.username}</small>
                    </p>
                  </div>
                </td>
                <td className="num">{done(m.id)}</td>
                <td className="muted num roomy">{dateText(m.joinedAt)}</td>
                <td className="actions">
                  <Link className={buttonClass('desktop', 'sm')} to={work(m.id)} aria-label={`Xem bài làm: ${m.name}`}>
                    Xem bài làm
                  </Link>
                  <MoreMenu name={m.name} items={[{ label: 'Bỏ khỏi lớp', icon: <Icons.X size={16} aria-hidden="true" />, bad: true, onPick: () => setLeaving(m) }]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {leaving && (
        <Confirm title="Bỏ khỏi lớp" ok="Bỏ khỏi lớp" bad onOk={() => act(() => api.removeStudent(k.id, leaving.id), `Đã bỏ ${leaving.name} khỏi lớp.`)} onClose={() => setLeaving(null)}>
          Bỏ <b>{leaving.name}</b> khỏi lớp? Kết quả vẫn giữ trên tài khoản học sinh, nhưng bạn không xem được nữa.
        </Confirm>
      )}
    </>
  );
}
