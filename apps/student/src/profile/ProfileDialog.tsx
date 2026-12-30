// Hộp "Hồ sơ của em" (Spec 10.4a mục 8), mở từ thẻ tên ở menu ☰ hoặc cột trái: đổi ảnh đại diện và tên hiển thị. Chỉ lưu khi bấm Lưu thay đổi.
import type { Me } from '@gsec/content';
import { Button, Icons } from '@gsec/ui';
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiError, avatarUrl, type Api } from '../app/apiClient';
import { Face } from '../app/Face';
import { UI, fill } from '../app/ui';
import { waitMinutes } from '../session/fields';
import { shrinkPhoto } from './photo';

const T = UI.profile;

export function profileError(e: unknown): string {
  if (!(e instanceof ApiError)) return UI.password.error;
  if (e.status === 0) return UI.password.offline;
  return e.code === 'rate_limited' ? fill(T.locked, { min: waitMinutes(e) }) : UI.password.error;
}

export interface ProfileDialogProps {
  api: Pick<Api, 'saveProfile'>;
  me: Me;
  /** Hồ sơ mới sau khi lưu. */
  onMe: (me: Me) => void;
  onClose: () => void;
  onExpired: () => void;
}

export function ProfileDialog({ api, me, onMe, onClose, onExpired }: ProfileDialogProps) {
  const id = useId();
  const box = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(me.displayName ?? '');
  /** undefined: giữ ảnh cũ; null: xóa ảnh; chuỗi: ảnh mới đã thu nhỏ (data URL). */
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [why, setWhy] = useState(false);
  const src = photo === undefined ? avatarUrl(me.avatarAt) : photo;

  // `showModal` lo việc giữ tiêu điểm trong hộp và phím Esc.
  useEffect(() => {
    if (box.current && !box.current.open) box.current.showModal();
  }, []);

  const choose = () => file.current?.click();
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    // Xóa lựa chọn để chọn lại đúng ảnh đó vẫn nhận.
    e.target.value = '';
    if (!picked) return;
    setErr(null);
    try {
      setPhoto(await shrinkPhoto(picked));
    } catch {
      setErr(T.badPhoto);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const next = name.trim();
    if (busy || !next) return;
    if (next === me.displayName && photo === undefined) {
      onClose();
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      onMe(await api.saveProfile({ name: next, ...(photo === undefined ? {} : { avatar: photo && photo.slice(photo.indexOf(',') + 1) }) }));
      onClose();
    } catch (x) {
      setBusy(false);
      if (x instanceof ApiError && x.status === 401) onExpired();
      else setErr(profileError(x));
    }
  };

  return (
    <dialog ref={box} className="profile" aria-labelledby={`${id}t`} lang="vi" onClose={onClose}>
      <header className="profile__top">
        <h2 id={`${id}t`}>{T.title}</h2>
        <Button surface="phone" tier="main" variant="ghost" round aria-label={T.close} title={T.close} onClick={onClose}>
          <Icons.X size={18} aria-hidden="true" />
        </Button>
      </header>
      <form className="profile__body" onSubmit={(e) => void save(e)} noValidate>
        <div className="profile__photo">
          {/* Bấm thẳng vào ảnh cũng được; bàn phím và trình đọc màn hình dùng nút bên dưới. */}
          <div className="profile__pick" onClick={choose} aria-hidden="true">
            <Face name={name || me.username} src={src} big />
            <span className="profile__plus">
              <Icons.Plus size={16} />
            </span>
          </div>
          <p className="profile__label">{T.photo}</p>
          <p className="profile__hint">{T.photoHint}</p>
          <div className="profile__row">
            <Button surface="phone" tier="secondary" onClick={choose}>
              {src === null ? T.add : T.change}
            </Button>
            {src !== null && (
              <Button surface="phone" tier="secondary" onClick={() => setPhoto(me.avatarAt ? null : undefined)}>
                {T.remove}
              </Button>
            )}
          </div>
          <input ref={file} type="file" accept="image/jpeg,image/png" hidden onChange={(e) => void pick(e)} />
        </div>
        <div className="profile__fields">
          <div className="field">
            <label htmlFor={`${id}n`}>
              {T.name}
              <span className="profile__star" aria-hidden="true">
                *
              </span>
            </label>
            <input id={`${id}n`} className="field__input" value={name} required maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <div className="profile__line">
              <label htmlFor={`${id}u`}>{T.username}</label>
              <button type="button" className="profile__info" aria-label={T.usernameAsk} aria-expanded={why} aria-controls={`${id}h`} onClick={() => setWhy(!why)} onBlur={() => setWhy(false)}>
                <Icons.Info size={18} aria-hidden="true" />
              </button>
              <p id={`${id}h`} className="profile__why" role="status" hidden={!why}>
                {T.usernameWhy}
              </p>
            </div>
            {/* Không sửa được nên phím Tab bỏ qua; trình đọc màn hình vẫn đọc được. */}
            <input id={`${id}u`} className="field__input" value={me.username} readOnly tabIndex={-1} aria-describedby={`${id}h`} />
          </div>
          <p className="profile__err" role="alert">
            {err}
          </p>
          <div className="profile__actions">
            <Button surface="phone" tier="main" onClick={onClose}>
              {T.cancel}
            </Button>
            <Button surface="phone" tier="main" variant="pri" type="submit" disabled={busy || !name.trim()}>
              {busy ? T.busy : T.save}
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
