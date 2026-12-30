// Mảnh khung chat (Bộ tiêu chuẩn A2): bong bóng Coach và học sinh, chip 34px.
import { Fragment, type ReactNode } from 'react';
import { Rich } from './Rich';

/** Con tàu trong logo Pinta English, vẽ vector để nét ở mọi cỡ. */
const SHIP =
  'M42 11C49 14 57 12.500 63 8.500C67.500 11.500 70.500 15.500 72 20.500C62 18.500 53 24 43 24.500C44 20 43.500 15.500 42 11ZM40 29C52 32.500 58 25 69 25C78 25.500 84 32 87.500 41.500C68 36 54 50 34 50.500C39 43.500 41 36.500 40 29ZM32 55C46 61 62 46.500 80 47C93 47.500 102 55 106.500 66.500C78 58 54 83 23 83C31 74 34 64.500 32 55ZM2 87C40 102 78 71 122 74.500C114 84 110 93 109 104H26C16 100 8.500 94.500 2 87Z';

/** Coach là con tàu trong logo Pinta English kèm chấm xanh "đang trực"; học sinh là hình tự vẽ, tóc ngắn, đeo cặp. */
export function Avatar({ who }: { who: 'coach' | 'me' }) {
  if (who === 'coach') {
    return (
      <div className="g-avatar g-avatar--coach" aria-hidden="true">
        <svg viewBox="-18 -18 160 160" focusable="false">
          <path className="g-avatar__ship" d={SHIP} />
        </svg>
        <span className="g-avatar__badge" />
      </div>
    );
  }
  return (
    <div className="g-avatar g-avatar--me" aria-hidden="true">
      <svg viewBox="0 0 40 40" focusable="false">
        <circle className="g-avatar__hair" cx="20" cy="15" r="8.6" />
        <path className="g-avatar__shirt" d="M5 40c0-8 6-11 15-11s15 3 15 11z" />
        <path className="g-avatar__strap" d="M12.5 30.5V40M27.5 30.5V40" />
        <path className="g-avatar__skin" d="M17 24h6v5a3 3 0 0 1-6 0z" />
        <circle className="g-avatar__skin" cx="20" cy="18.5" r="7.2" />
        <path className="g-avatar__hair" d="M12.6 17.5c.2-9 14.6-9 14.8 0-3.6-.4-6.4-1.6-8-3.8-1.4 2-3.6 3.3-6.8 3.8z" />
        <circle className="g-avatar__eye" cx="17" cy="19.2" r="1" />
        <circle className="g-avatar__eye" cx="23" cy="19.2" r="1" />
        <path className="g-avatar__line" d="M17.8 22.8c1.3 1.1 3.1 1.1 4.4 0" />
      </svg>
    </div>
  );
}

/**
 * Bong bóng: Coach bên trái, học sinh bên phải, avatar cùng cỡ. `text` hỗ trợ <b>.
 * `example` là nhãn của câu mẫu (nền vàng): câu của App, không giả làm lời học sinh.
 */
export function Bubble({ who, text, vi, example, children }: { who: 'coach' | 'me'; text?: string; vi?: string | undefined; example?: string | undefined; children?: ReactNode }) {
  return (
    <div className={`g-msg g-msg--${who}`}>
      {who === 'coach' && <Avatar who="coach" />}
      <div className={example ? 'g-bubble g-bubble--example' : `g-bubble g-bubble--${who}`}>
        {example && <span className="g-bubble__tag">{example}</span>}
        {text !== undefined && (
          <p>
            <Rich text={text} />
          </p>
        )}
        {vi && (
          <p className="g-vi" lang="vi">
            {vi}
          </p>
        )}
        {children}
      </div>
      {who === 'me' && <Avatar who="me" />}
    </div>
  );
}

export interface Chip {
  id: string;
  label: ReactNode;
  /** Tên đọc màn hình khi nhãn chỉ có icon. */
  aria?: string;
  /** Bắt đầu một hàng mới, để các chip đi cùng nhau không bị tách. */
  newRow?: boolean | undefined;
}

/**
 * Hàng chip trong chat: chọn một chip thì chip đó nổi lên, các chip khác mờ và khóa (A2).
 * `chosen` do nơi chứa giữ để dấu vết ở lại trong luồng chat.
 */
export function ChipRow({ chips, chosen, onPick }: { chips: Chip[]; chosen?: string | null; onPick: (id: string) => void }) {
  return (
    <div className="g-chips" role="group">
      {chips.map((c) => (
        <Fragment key={c.id}>
          {c.newRow && <span className="g-chips__break" aria-hidden="true" />}
          <button
            type="button"
            className={['g-chip', chosen === c.id ? 'g-chip--on' : ''].filter(Boolean).join(' ')}
            disabled={chosen !== undefined && chosen !== null}
            aria-label={c.aria}
            aria-pressed={chosen === c.id}
            onClick={() => onPick(c.id)}
          >
            {c.label}
          </button>
        </Fragment>
      ))}
    </div>
  );
}

/** Dòng thu gọn của card cũ ("✓ 60113 complete"). */
export function DoneLine({ text, done }: { text: string; done: boolean }) {
  return <p className={done ? 'g-doneline g-doneline--ok' : 'g-doneline'}>{text}</p>;
}
