// Dải nút chọn một trong vài mục: lọc danh sách, chọn vai trò. Dải chuyển phần của một trang dùng `Tabs`, vì mỗi phần có địa chỉ riêng.
import { Link } from './Link';
import type { Route } from './route';

export function Seg<T extends string>({ label, items, value, onChange }: { label: string; items: readonly { id: T; text: string; count?: number }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {items.map((i) => (
        <button key={i.id} type="button" className="seg__item" aria-pressed={i.id === value} onClick={() => onChange(i.id)}>
          {i.text}
          {i.count === undefined ? null : <small className="num"> {i.count}</small>}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ label, items }: { label: string; items: readonly { text: string; to: Route; on: boolean }[] }) {
  return (
    <nav className="seg" aria-label={label}>
      {items.map((i) => (
        <Link key={i.text} className="seg__item" to={i.to} aria-current={i.on ? 'page' : undefined}>
          {i.text}
        </Link>
      ))}
    </nav>
  );
}
