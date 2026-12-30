// Đầu trang dính trên cùng (Spec 13.0): nút ☰ (chỉ điện thoại), nút về, tên trang, dòng phụ và nút chính.
import { IconButton, Icons, buttonClass } from '@gsec/ui';
import { createContext, useContext, type ReactNode } from 'react';
import { Link } from './Link';
import type { Route } from './route';

const MenuContext = createContext<() => void>(() => undefined);
/** Việc mở cột trái trên điện thoại. */
export const MenuProvider = MenuContext.Provider;

export function MenuButton() {
  const open = useContext(MenuContext);
  return (
    <span className="menubtn">
      <IconButton surface="desktop" tier="main" variant="ghost" label="Mở menu" onClick={open}>
        <Icons.Menu size={20} />
      </IconButton>
    </span>
  );
}

interface Props {
  title: string;
  note?: ReactNode;
  back?: { to: Route; label: string };
  /** Ô tên ngắn của lớp hoặc hình tròn của học sinh; có nó thì dòng phụ nằm dưới tên. */
  mark?: ReactNode;
  /** Dòng phụ dài thì nằm dưới tên. */
  stacked?: boolean;
  children?: ReactNode;
}

export function PageHead({ title, note, back, mark, stacked = Boolean(mark), children }: Props) {
  return (
    <header className="phead">
      <MenuButton />
      {back && (
        <Link className={buttonClass('desktop', 'main', 'normal', true)} to={back.to} aria-label={`Về ${back.label}`} title={`Về ${back.label}`}>
          <Icons.ChevronLeft size={18} aria-hidden="true" />
        </Link>
      )}
      {mark}
      <div className={stacked ? 'phead__title phead__title--two' : 'phead__title'}>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {children}
    </header>
  );
}
