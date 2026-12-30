// @vitest-environment happy-dom
// Vùng nhập (ô chữ, Speak/Type, ghi âm, You said) và bộ neo cuộn khi đang gõ.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { revealOffset, useChatAnchor } from './anchor';
import { ResultStrip } from './Cells';
import { ModeSwitch, RecordButton, ReviewPanel, SaidBox, TextField } from './Input';

afterEach(cleanup);

describe('vùng nhập', () => {
  it('ô chữ tắt trợ giúp của bàn phím; Enter gọi onEnter, trừ khi đang ghép dấu tiếng Việt', () => {
    const onChange = vi.fn();
    const onEnter = vi.fn();
    render(<TextField label="Item 1" value="go" onChange={onChange} onEnter={onEnter} missing />);
    const input = screen.getByRole('textbox', { name: 'Item 1' });
    expect(input.getAttribute('spellcheck')).toBe('false');
    expect(input.getAttribute('autocapitalize')).toBe('none');
    expect(input.className).toContain('g-field--missing');
    fireEvent.change(input, { target: { value: 'goes' } });
    expect(onChange).toHaveBeenCalledWith('goes');
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'a' });
    expect(onEnter).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });

  it('bộ chuyển Speak/Type báo cách đang chọn', () => {
    const onChange = vi.fn();
    render(<ModeSwitch mode="speak" labels={{ speak: 'Speak', type: 'Type' }} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Speak' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Type' }));
    expect(onChange).toHaveBeenCalledWith('type');
  });

  it('nút ghi âm bậc 64px, có chữ trạng thái', () => {
    const onClick = vi.fn();
    const { rerender } = render(<RecordButton recording={false} label="Record" text="Tap to record" onClick={onClick} />);
    const b = screen.getByRole('button', { name: 'Record' });
    expect(b.className).toContain('g-btn--phone-record');
    fireEvent.click(b);
    expect(onClick).toHaveBeenCalled();
    rerender(<RecordButton recording label="Stop" text="3 sec" onClick={onClick} />);
    expect(screen.getByRole('button', { name: 'Stop' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('3 sec')).toBeTruthy();
  });

  it('You said: trống thì chưa xác nhận được; Again thu lại', () => {
    const onConfirm = vi.fn();
    const onAgain = vi.fn();
    const labels = { said: 'You said', hint: 'fix it', again: 'Again', confirm: "That's right" };
    const p = { labels, onChange: vi.fn(), onAgain, onConfirm };
    const { rerender } = render(<SaidBox {...p} value=" " />);
    expect((screen.getByRole('button', { name: "That's right" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(onConfirm).not.toHaveBeenCalled();
    rerender(<SaidBox {...p} value="I study" />);
    fireEvent.click(screen.getByRole('button', { name: "That's right" }));
    fireEvent.click(screen.getByRole('button', { name: 'Again' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onAgain).toHaveBeenCalledTimes(1);
  });

  it('bảng xem lại; ô khóa trong dải bấm được', () => {
    const onPick = vi.fn();
    render(
      <>
        <ReviewPanel rows={[{ label: 'You', value: 'I study' }]} />
        <ResultStrip cells={[{ n: 1, text: '4', mark: 'given', locked: true }, { n: 2, mark: 'current' }]} columns={2} onPick={onPick} />
      </>,
    );
    expect(screen.getByText('I study')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '1 4, given in your book' }));
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '2, now' }));
    expect(onPick).toHaveBeenCalledWith(1);
  });

  it('bộ neo: sự kiện cuộn đến muộn (nội dung vừa đổi cỡ, hoặc ngay sau cú chạm) không làm thôi neo; học sinh cuộn thật thì thôi neo', () => {
    let resize = () => {};
    vi.stubGlobal('ResizeObserver', class {
      constructor(fn: () => void) {
        resize = fn;
      }
      observe() {}
      disconnect() {}
    });
    let pin = () => {};
    let anchor = { away: false, toLatest: () => {} };
    function Box() {
      const sc = useRef<HTMLDivElement>(null);
      const ct = useRef<HTMLDivElement>(null);
      const a = useChatAnchor(sc, ct);
      pin = a.pinToBottom;
      anchor = a;
      return <div data-testid="sc" ref={sc}><div data-testid="ct" ref={ct}><p>tin</p></div></div>;
    }
    const size = { content: 500 };
    const get = (o: object, k: string, fn: () => number) => Object.defineProperty(o, k, { configurable: true, get: fn });
    render(<Box />);
    const sc = screen.getByTestId('sc');
    get(sc, 'clientHeight', () => 300);
    get(sc, 'scrollHeight', () => size.content);
    get(screen.getByTestId('ct'), 'offsetHeight', () => size.content);
    sc.scrollTo = ((o: ScrollToOptions) => void (sc.scrollTop = o.top ?? 0)) as typeof sc.scrollTo;
    const grow = (h: number) => {
      size.content = h;
      act(() => resize());
      return sc.scrollTop;
    };
    pin(); // lúc dựng, khung giả lập còn cao 0 nên chưa neo
    expect(grow(500)).toBe(200);
    size.content = 700;
    fireEvent.scroll(sc);
    expect(grow(700)).toBe(400);
    sc.scrollTop = 330;
    pin();
    fireEvent.scroll(sc);
    expect(grow(720)).toBe(420);
    sc.scrollTop = 100;
    fireEvent.scroll(sc);
    expect(grow(800)).toBe(100);
    // Đang xem xa đáy thì có nút về tin mới nhất; bấm thì về đáy và neo lại.
    expect(anchor.away).toBe(true);
    act(() => anchor.toLatest());
    fireEvent.scroll(sc);
    expect(grow(900)).toBe(600);
    expect(anchor.away).toBe(false);
    vi.unstubAllGlobals();
  });

  it('bộ neo: ô đang gõ bị đẩy khỏi khung thì cuộn vừa đủ để thấy lại', () => {
    const box = { top: 50, bottom: 350 };
    expect(revealOffset(box, { top: 100, bottom: 144 })).toBe(0);
    expect(revealOffset(box, { top: -60, bottom: -16 })).toBe(-122);
    expect(revealOffset(box, { top: 330, bottom: 374 })).toBe(36);
  });
});
