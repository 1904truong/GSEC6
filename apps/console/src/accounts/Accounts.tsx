// Tài khoản (Spec 2.2 U2, 13.0, 13.1): tìm, lọc, tạo học sinh/giáo viên/Admin với mật khẩu tạm, sửa hồ sơ, đặt lại mật khẩu, khóa/mở. Mọi thao tác ghi audit_log ở API.
import { Button, Icons } from '@gsec/ui';
import { useCallback, useState } from 'react';
import type { Account, Api, Profile, Role } from '../app/apiClient';
import { Confirm } from '../app/Dialog';
import { Face } from '../app/Face';
import { MoreMenu, type MenuItem } from '../app/MoreMenu';
import { PageHead } from '../app/PageHead';
import { Seg } from '../app/Seg';
import { useToast } from '../app/Toast';
import { UI, errorText } from '../app/ui';
import { useLoad } from '../app/useLoad';
import type { LeaveGuard } from '../app/useUnsaved';
import { Waiting } from '../app/Waiting';
import { EditProfile } from './EditProfile';
import { NewAccount, newPassword } from './NewAccount';
import { TempPassword } from './TempPassword';
import { ROLE, ROLES, accountState, matches } from './labels';

/** Hộp đang mở. */
type Box = { kind: 'new' } | { kind: 'edit' | 'reset' | 'lock'; id: string };

/** SĐT rút gọn và các đồng ý đã ghi nhận. */
function Parent({ a }: { a: Account }) {
  return (
    <span className="parent">
      {a.phoneEnd ? <span className="num">…{a.phoneEnd}</span> : <span className="muted">Chưa có số</span>}
      {a.zaloConsentAt !== null && <span className="tag">Zalo</span>}
      {a.recordingConsentAt !== null && <span className="tag">Ghi âm</span>}
    </span>
  );
}

function State({ a }: { a: Account }) {
  const s = accountState(a);
  return (
    <>
      <span className={`st st--${s.kind}`}>{s.text}</span>
      {a.role === 'admin' && !a.totpEnabled && <small className="warn">Chưa bật xác thực hai bước</small>}
    </>
  );
}

export function Accounts({ api, meId, guard }: { api: Api; meId: string; guard: LeaveGuard }) {
  const say = useToast();
  const load = useLoad(useCallback(() => api.accounts(), [api]));
  const [query, setQuery] = useState('');
  const [only, setOnly] = useState<Role | ''>('');
  const [box, setBox] = useState<Box | null>(null);
  /** Mật khẩu tạm vừa đặt, hiện tới khi Admin bấm đóng. */
  const [secret, setSecret] = useState<{ username: string; password: string } | null>(null);
  const rows = load.data?.accounts;
  const shown = rows?.filter((a) => matches(a, query, only)) ?? [];
  const count = (role: Role) => rows?.filter((a) => a.role === role).length;
  const picked = box && 'id' in box ? rows?.find((a) => a.id === box.id) : undefined;
  const close = () => setBox(null);

  const saveProfile = async (a: Account, p: Profile) => {
    await api.updateProfile(a.id, p);
    say({ kind: 'ok', text: `Đã lưu hồ sơ "${a.username}".` });
    close();
    load.reload();
  };
  const setStatus = async (a: Account, status: Account['status']) => {
    try {
      await api.setStatus(a.id, status);
      say({ kind: 'ok', text: `Đã ${status === 'disabled' ? 'khóa' : 'mở khóa'} "${a.username}".` });
      load.reload();
    } catch (x) {
      say({ kind: 'err', text: errorText(x) });
    }
  };
  const reset = async (a: Account) => {
    const password = newPassword(a.role);
    try {
      await api.resetPassword(a.id, password);
      setSecret({ username: a.username, password });
      load.reload();
    } catch (x) {
      say({ kind: 'err', text: errorText(x) });
    }
  };
  const more = (a: Account): MenuItem[] => [
    { label: 'Đặt lại mật khẩu', icon: <Icons.KeyRound size={16} aria-hidden="true" />, onPick: () => setBox({ kind: 'reset', id: a.id }) },
    // Không tự khóa mình.
    ...(a.id === meId
      ? []
      : a.status === 'active'
        ? [{ label: 'Khóa tài khoản', icon: <Icons.Lock size={16} aria-hidden="true" />, bad: true, onPick: () => setBox({ kind: 'lock', id: a.id }) }]
        : [{ label: 'Mở khóa', icon: <Icons.LockOpen size={16} aria-hidden="true" />, onPick: () => void setStatus(a, 'active') }]),
  ];

  return (
    <>
      <PageHead title={UI.nav.accounts}>
        <Button surface="desktop" tier="main" variant="pri" onClick={() => setBox({ kind: 'new' })}>
          <Icons.Plus size={16} aria-hidden="true" />
          Tạo tài khoản
        </Button>
      </PageHead>
      <div className="body">
        <div className="tools">
          <label className="search">
            <Icons.Search size={15} aria-hidden="true" />
            <input className="in" type="search" aria-label="Tìm tài khoản" placeholder="Tìm tên hoặc tên đăng nhập" value={query} maxLength={80} autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
          </label>
          <Seg label="Lọc theo vai trò" value={only} onChange={setOnly} items={[{ id: '' as const, text: 'Tất cả', count: rows?.length }, ...ROLES.map((id) => ({ id, text: ROLE[id], count: count(id) }))]} />
        </div>
        <Waiting load={load} />
        {rows && shown.length === 0 && <p className="empty">Không có tài khoản nào khớp.</p>}
        {shown.length > 0 && (
          <div className="wide">
            <table className="grid">
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th className="roomy">Vai trò</th>
                  <th>Trạng thái</th>
                  <th className="roomy">Phụ huynh</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.id} className={a.status === 'disabled' ? 'dim' : undefined}>
                    <td>
                      <div className="who">
                        <Face name={a.fullName ?? a.username} />
                        <p>
                          <button type="button" className="name" onClick={() => setBox({ kind: 'edit', id: a.id })}>
                            {a.fullName ?? a.username}
                          </button>
                          {a.fullName && <small>{a.username}</small>}
                        </p>
                      </div>
                    </td>
                    <td className="line roomy">{ROLE[a.role]}</td>
                    <td>
                      <State a={a} />
                    </td>
                    <td className="roomy">{a.role === 'student' && <Parent a={a} />}</td>
                    <td className="actions">
                      <Button surface="desktop" tier="sm" aria-label={`Sửa hồ sơ ${a.username}`} onClick={() => setBox({ kind: 'edit', id: a.id })}>
                        Sửa
                      </Button>
                      <MoreMenu name={a.username} items={more(a)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {box?.kind === 'new' && (
        <NewAccount
          api={api}
          onClose={close}
          onCreated={(username, password) => {
            close();
            setSecret({ username, password });
            load.reload();
          }}
        />
      )}
      {box?.kind === 'edit' && picked && <EditProfile account={picked} onSave={(p) => saveProfile(picked, p)} onClose={close} />}
      {box?.kind === 'reset' && picked && (
        <Confirm title="Đặt lại mật khẩu" ok="Đặt lại mật khẩu" onOk={() => reset(picked)} onClose={close}>
          Đặt lại mật khẩu của <b>{picked.fullName ?? picked.username}</b>? Người này bị đăng xuất khỏi mọi thiết bị.
        </Confirm>
      )}
      {box?.kind === 'lock' && picked && (
        <Confirm title="Khóa tài khoản" ok="Khóa tài khoản" bad onOk={() => setStatus(picked, 'disabled')} onClose={close}>
          Khóa tài khoản của <b>{picked.fullName ?? picked.username}</b>? Người này bị đăng xuất và không đăng nhập được cho tới khi mở lại.
        </Confirm>
      )}
      {secret && <TempPassword {...secret} guard={guard} onClose={() => setSecret(null)} />}
    </>
  );
}
