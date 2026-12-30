// Một lớp (Spec 10.4, 10.4a, 13.0): mã lớp ở đầu trang và ba phần Tiến độ, Học sinh, Câu sai nhiều, mỗi phần một địa chỉ.
import { Button, Icons } from '@gsec/ui';
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { Dialog } from '../app/Dialog';
import { MoreMenu } from '../app/MoreMenu';
import { PageHead } from '../app/PageHead';
import { useNav, type ClassTab, type Route } from '../app/route';
import { Tabs } from '../app/Seg';
import { useToast } from '../app/Toast';
import { UI, errorText } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { Waiting } from '../app/Waiting';
import { EmptyClass } from './EmptyClass';
import { GradeSelect } from './GradeSelect';
import { JoinCode, useCopy } from './JoinCode';
import { Invite } from './Invite';
import { Members } from './Members';
import { Mistakes } from './Mistakes';
import { Progress } from './Progress';
import { inviteMessage, shortName } from './labels';

const TABS: readonly [ClassTab, string][] = [
  ['progress', 'Tiến độ'],
  ['members', 'Học sinh'],
  ['mistakes', 'Câu sai nhiều'],
];

function ChangeGrade({ now, onSave, onClose }: { now: number; onSave: (grade: number) => Promise<boolean>; onClose: () => void }) {
  const [grade, setGrade] = useState(now);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    await onSave(grade);
    onClose();
  };
  return (
    <Dialog title="Đổi khối của lớp" onClose={onClose}>
      <GradeSelect value={grade} onChange={setGrade} />
      <p className="muted small">Kết quả cũ vẫn giữ. Trang lớp và App của học sinh chuyển sang bài của khối mới.</p>
      <div className="dlg__foot">
        <Button surface="desktop" tier="main" onClick={onClose}>
          Hủy
        </Button>
        <Button surface="desktop" tier="main" variant="pri" disabled={busy || grade === now} onClick={() => void save()}>
          Đổi khối
        </Button>
      </div>
    </Dialog>
  );
}

interface Props {
  api: Api;
  admin: boolean;
  at: Extract<Route, { page: 'class' }>;
  /** Tên, khối hoặc sĩ số đã đổi: danh sách lớp ở cột trái cần tải lại. */
  onChanged: () => void;
}

export function ClassPage({ api, admin, at, onChanged }: Props) {
  const nav = useNav();
  const say = useToast();
  const copy = useCopy();
  const [grading, setGrading] = useState(false);
  const [inviting, setInviting] = useState(false);
  // Học sinh vào lớp và làm bài trong lúc trang đang mở: sang phần khác thì tải lại.
  const detail = useLoad(useCallback(() => api.classDetail(at.id), [api, at.id]), at.tab);
  const table = useLoad(useCallback(() => api.progress(at.id, at.unit), [api, at.id, at.unit]), at.tab);
  const k = detail.data;

  /** Lớp vừa đổi: báo kết quả, tải lại lớp, bảng tiến độ và danh sách lớp. */
  const changed = (text: string) => {
    say({ kind: 'ok', text });
    detail.reload();
    table.reload();
    onChanged();
  };
  const act = async (work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      changed(done);
      return true;
    } catch (e) {
      say({ kind: 'err', text: errorText(e) });
      return false;
    }
  };
  const setGrade = async (grade: number) => {
    const ok = await act(() => api.setGrade(at.id, grade), `Đã đổi sang Khối ${grade}.`);
    // Khối khác là danh sách Unit khác: về Unit mới nhất.
    if (ok) nav?.jump({ ...at, unit: null }, true);
    return ok;
  };
  const invite = async (name: string) => {
    await api.invite(at.id, name);
    changed(`Đã ghi lời mời "${name}". Nếu tên đăng nhập đúng, học sinh sẽ thấy lời mời trong App.`);
  };
  const onUnit = (unit: number) => nav?.jump({ ...at, unit }, true);

  const tabs = <Tabs label="Phần của lớp" items={TABS.map(([tab, text]) => ({ text, to: { ...at, tab }, on: tab === at.tab }))} />;
  const note = k ? [`Khối ${k.grade}`, `${k.members.length} học sinh`, ...(admin && k.teacher ? [k.teacher] : [])].join(' · ') : undefined;
  /** Chưa có em nào thì không có gì để xem ở cả ba phần; riêng phần Học sinh vẫn liệt kê lời mời đang chờ. */
  const empty = k !== null && k.members.length === 0 && !(at.tab === 'members' && k.invites.length > 0);
  const mark = k && (
    <span className="tile" aria-hidden="true">
      {shortName(k.name)}
    </span>
  );
  return (
    <>
      <PageHead title={k?.name ?? (detail.error ? UI.nav.classes : UI.loading)} note={note} mark={mark} back={admin ? { to: { page: 'classes' }, label: UI.nav.classes } : undefined}>
        {k && (
          <>
            <JoinCode code={k.joinCode} />
            <MoreMenu
              name={`lớp ${k.name}`}
              items={[
                { label: 'Sao chép tin nhắn mẫu', icon: <Icons.Copy size={16} aria-hidden="true" />, onPick: () => copy(inviteMessage(k.name, k.joinCode), 'Đã sao chép tin nhắn mẫu.') },
                { label: 'Đổi khối của lớp', icon: <Icons.Settings size={16} aria-hidden="true" />, onPick: () => setGrading(true) },
              ]}
            />
          </>
        )}
      </PageHead>
      <div className="body">
        <Waiting load={detail} />
        {k && empty && (
          <>
            <div className="tools">{tabs}</div>
            <EmptyClass k={k} onInvite={() => setInviting(true)} />
          </>
        )}
        {k && !empty && at.tab === 'progress' && <Progress k={k} load={table} tabs={tabs} onUnit={onUnit} />}
        {k && !empty && at.tab === 'members' && <Members api={api} k={k} table={table.data} tabs={tabs} act={act} onInvite={() => setInviting(true)} />}
        {k && !empty && at.tab === 'mistakes' && <Mistakes key={k.grade} api={api} classId={k.id} unit={at.unit} tabs={tabs} onUnit={onUnit} />}
      </div>
      {k && inviting && <Invite onSend={invite} onClose={() => setInviting(false)} />}
      {k && grading && <ChangeGrade now={k.grade} onSave={setGrade} onClose={() => setGrading(false)} />}
    </>
  );
}
