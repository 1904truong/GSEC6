// Ô nhập "Enter a 5-digit task code…" (A2): một khung bo góc chứa ô chữ, nút mở keypad và nút gửi; iPad dọc có thêm chữ cạnh icon keypad.
import { Icons } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { UI } from '../app/ui';

export interface ComposerProps {
  placeholder: string;
  /** null: màn rộng đã có nút mở keypad ở góc phải trên. */
  keypadLabel: string | null;
  /** Keypad đang mở: ẩn ô nhập để chỉ còn một chỗ nhập mã; chữ đang gõ dở vẫn giữ. */
  hidden: boolean;
  onKeypad: () => void;
  onSend: (text: string) => void;
}

export function Composer({ placeholder, keypadLabel, hidden, onKeypad, onSend }: ComposerProps) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };
  return (
    <form className="composer" hidden={hidden} onSubmit={submit}>
      <div className="composer__box">
        <Icons.Sparkles className="composer__spark" size={18} aria-hidden="true" />
        <input
          className="ask"
          value={text}
          placeholder={placeholder}
          aria-label={placeholder}
          maxLength={300}
          enterKeyHint="send"
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
        />
        {keypadLabel !== null && (
          <button type="button" className="g-btn g-btn--phone-main g-btn--round composer__keypad" aria-label={keypadLabel} title={keypadLabel} onClick={onKeypad}>
            <Icons.Keypad size={20} aria-hidden="true" />
            <span className="composer__label">{keypadLabel}</span>
          </button>
        )}
        <button type="submit" className="send" aria-label={UI.menu.send} disabled={!text.trim()}>
          <span className="send__disc" aria-hidden="true">
            <Icons.ArrowUp size={20} />
          </span>
        </button>
      </div>
    </form>
  );
}
