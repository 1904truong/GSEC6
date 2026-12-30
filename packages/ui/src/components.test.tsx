// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { atBottom, nextScroll } from './anchor';
import { formatTime, simulatedPlayer } from './audio';
import { Card, Disclosure, Guide, HintBox, StatusLine } from './Card';
import { MatrixTable, OptionGrid, ResultStrip } from './Cells';
import { Bubble, ChipRow, DoneLine } from './Chat';
import { ErrorBoundary } from './ErrorBoundary';
import { Keypad } from './Keypad';
import { ListenBar, ScriptView, scriptWords } from './Listen';
import { SubmitButton, useNudge } from './Submit';
import { manualClock } from './testClock';

afterEach(cleanup);

describe('Card và mảnh trong card', () => {
  it('card có tiêu đề, phần bên phải, tông xanh khi xong', () => {
    const { container } = render(
      <Card title="First try" aside="1/6 correct" tone="done">
        x
      </Card>,
    );
    expect(screen.getByRole('heading', { name: 'First try' })).toBeTruthy();
    expect(container.querySelector('.g-card--done')).toBeTruthy();
    expect(screen.getByText('1/6 correct')).toBeTruthy();
  });

  it('dòng trạng thái luôn giữ chỗ (khoảng trắng cứng khi trống)', () => {
    const { container, rerender } = render(<StatusLine kind="none" />);
    expect(container.textContent).toBe('\u00a0');
    rerender(<StatusLine kind="ok" text="✓ Correct" />);
    expect(container.querySelector('.g-status--ok')?.textContent).toBe('✓ Correct');
  });

  it('ô gợi ý: nút Tiếng Việt mở dòng tiếng Việt; không có vi thì không có nút', () => {
    const { rerender } = render(<HintBox hint="Look <b>here</b>" count="2/3" vi="Nhìn đây" viLabel="Tiếng Việt" />);
    expect(screen.queryByText('Nhìn đây')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    expect(screen.getByText('Nhìn đây').lang).toBe('vi');
    expect(screen.getByText('here').tagName).toBe('B');
    rerender(<HintBox hint="x" count="1/3" vi={null} viLabel="Tiếng Việt" />);
    expect(screen.queryByRole('button', { name: 'Tiếng Việt' })).toBeNull();
  });

  it('hướng dẫn và mục thu/phóng', () => {
    render(
      <>
        <Guide text="Look at item 2." vi="Xem câu 2." />
        <Disclosure label="See details">
          <p>inside</p>
        </Disclosure>
      </>,
    );
    expect(screen.getByText('Xem câu 2.')).toBeTruthy();
    expect(screen.queryByText('inside')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'See details' }));
    expect(screen.getByText('inside')).toBeTruthy();
  });
});

describe('ô đáp án', () => {
  it('dải kết quả: ô bấm được khi có onPick, có nhãn đọc màn hình', () => {
    const pick = vi.fn();
    render(<ResultStrip columns={3} onPick={pick} cells={[{ n: 1, text: 'a', mark: 'ok' }, { n: 2, mark: 'current' }, { n: 3, mark: 'kept' }]} />);
    fireEvent.click(screen.getByRole('button', { name: '2, now' }));
    expect(pick).toHaveBeenCalledWith(1);
    expect(screen.getByRole('button', { name: '1 a, correct' })).toBeTruthy();
  });

  it('dải kết quả không bấm được thì là hình có nhãn', () => {
    render(<ResultStrip columns={2} stacked cells={[{ n: 1, text: 'b', mark: 'err' }]} />);
    const cell = screen.getByRole('img', { name: '1 b, not yet' });
    expect(cell.parentElement?.className).toBe('g-strip g-strip--stacked');
    expect(cell.querySelector('.g-cell__ans svg')).toBeTruthy();
  });

  it('lưới lựa chọn: ô khóa không bấm được', () => {
    const pick = vi.fn();
    render(<OptionGrid label="Item 1" columns={2} onPick={pick} options={[{ value: 'a', label: 'a', locked: true }, { value: 'b', label: 'b', selected: true, sub: '×1', ok: true }]} />);
    const a = screen.getByRole('button', { name: 'a' }) as HTMLButtonElement;
    expect(a.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /b/ }));
    expect(pick).toHaveBeenCalledWith('b');
  });

  it('bảng ma trận: hàng xong khóa và có ✓, ô đã chọn sai khóa', () => {
    const pick = vi.fn();
    render(
      <MatrixTable
        caption="answers"
        labels={['a', 'b']}
        labelSub={['one', '']}
        rows={[
          { n: 1, value: null, state: 'done', okValue: 'a' },
          { n: 2, value: null, state: 'active', locked: ['a'] },
          { n: 3, value: 'b', state: 'open', missing: true },
        ]}
        onPick={pick}
      />,
    );
    expect((screen.getByRole('button', { name: '1 a' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '2 a' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '2 b' }));
    expect(pick).toHaveBeenCalledWith(1, 'b');
    expect(screen.getByRole('button', { name: '3 b' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: '1 a' }).querySelector('svg')).toBeTruthy();
    // Đáp án đã chọn sai mang dấu ✕.
    expect(screen.getByRole('button', { name: '2 a' }).querySelector('svg')).toBeTruthy();
    // Có chú thích cột thì giữ hàng tiêu đề.
    expect(screen.getAllByRole('columnheader')).toHaveLength(3);
  });

  it('bảng ma trận: nhãn ngắn nằm trong nút, không có hàng tiêu đề; nhãn dài thì có', () => {
    const rows = [{ n: 1, value: null, state: 'open' as const }];
    const { rerender } = render(<MatrixTable caption="answers" labels={['T', 'F']} rows={rows} onPick={vi.fn()} />);
    expect(screen.queryAllByRole('columnheader')).toHaveLength(0);
    expect(screen.getByRole('button', { name: '1 T' }).textContent).toBe('T');
    rerender(<MatrixTable caption="answers" labels={['Agree', 'Disagree']} rows={rows} onPick={vi.fn()} />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(3);
    expect(screen.getByRole('button', { name: '1 Agree' }).textContent).toBe('');
  });
});

describe('chat', () => {
  it('bong bóng Coach và học sinh, dòng thu gọn', () => {
    const { container } = render(
      <>
        <Bubble who="coach" text="Hi <b>An</b>" vi="Chào" />
        <Bubble who="me" text="113" />
        <DoneLine text="✓ 60113 complete" done />
      </>,
    );
    expect(container.querySelectorAll('.g-msg--coach')).toHaveLength(1);
    expect(container.querySelector('.g-msg--me')?.textContent).toContain('113');
    expect(screen.getByText('Chào').lang).toBe('vi');
    expect(container.querySelector('.g-doneline--ok')).toBeTruthy();
    // Avatar là hình trang trí, trình đọc màn hình bỏ qua.
    expect(container.querySelectorAll('.g-avatar[aria-hidden="true"]')).toHaveLength(2);
    expect(container.querySelectorAll('.g-avatar--coach .g-avatar__badge')).toHaveLength(1);
    expect(container.querySelectorAll('.g-avatar--coach .g-avatar__ship')).toHaveLength(1);
  });

  it('hàng chip: đã chọn thì cả hàng khóa', () => {
    const pick = vi.fn();
    const { rerender } = render(<ChipRow chips={[{ id: 'k', label: 'Keep going' }, { id: 's', label: 'Switch' }]} chosen={null} onPick={pick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch' }));
    expect(pick).toHaveBeenCalledWith('s');
    rerender(<ChipRow chips={[{ id: 'k', label: 'Keep going' }, { id: 's', label: 'Switch' }]} chosen="s" onPick={pick} />);
    expect((screen.getByRole('button', { name: 'Keep going' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Switch' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('lưới chắn lỗi', () => {
  const Broken = ({ on }: { on: boolean }) => {
    if (on) throw new Error('hỏng');
    return <p>ổn</p>;
  };
  it('phần bên trong hỏng thì hiện màn thay thế; không hỏng thì hiện như thường', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rerender } = render(
      <ErrorBoundary fallback={<p>báo lỗi</p>}>
        <Broken on={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('ổn')).toBeTruthy();
    rerender(
      <ErrorBoundary fallback={<p>báo lỗi</p>}>
        <Broken on />
      </ErrorBoundary>,
    );
    expect(screen.getByText('báo lỗi')).toBeTruthy();
    expect(screen.queryByText('ổn')).toBeNull();
    quiet.mockRestore();
  });
});

describe('keypad', () => {
  const labels = { open: 'Open', close: 'Close', delete: 'Delete', enter: 'Enter code', lessons: 'Lesson 1', lessonsDone: '1 of 2 done', hint: 'Type the code', bad: 'Check the code' };
  it('gõ số, xóa, tối đa 5 số; Open chỉ bật khi hợp lệ; chip Lesson', () => {
    const change = vi.fn();
    const chip = vi.fn();
    const open = vi.fn();
    const { rerender } = render(
      <Keypad value="6011" onChange={change} title={null} canOpen={false} onOpen={open} onClose={() => undefined} chips={[{ code: '60113', label: '60113', done: true, match: true }, { code: '60114', label: '60114', done: false, next: true }]} onChip={chip} labels={labels} />,
    );
    expect(screen.getByRole('group', { name: 'Lesson 1' })).toBeTruthy();
    expect(screen.getByText('1 of 2 done')).toBeTruthy();
    expect(screen.getByRole('button', { name: '60114, next' }).className).toContain('g-lessonchip--next');
    fireEvent.click(screen.getByRole('button', { name: '3' }));
    expect(change).toHaveBeenLastCalledWith('60113');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(change).toHaveBeenLastCalledWith('601');
    expect((screen.getByRole('button', { name: 'Open' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '60113, done' }));
    expect(chip).toHaveBeenCalledWith('60113');
    rerender(<Keypad value="60113" onChange={change} title="School things" canOpen onOpen={open} onClose={() => undefined} chips={[]} onChip={chip} labels={labels} />);
    const calls = change.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '4' }));
    expect(change.mock.calls.length).toBe(calls);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(open).toHaveBeenCalled();
    expect(screen.getByText('School things')).toBeTruthy();
  });

  it('gõ được bằng bàn phím máy tính; có lời nhắc khi chưa đủ số hoặc mã sai', () => {
    const change = vi.fn();
    const open = vi.fn();
    const close = vi.fn();
    const pad = (value: string, title: string | null) => <Keypad value={value} onChange={change} title={title} canOpen={title !== null} onOpen={open} onClose={close} chips={[]} onChip={vi.fn()} labels={labels} />;
    const { rerender } = render(pad('60', null));
    const box = screen.getByRole('dialog', { name: 'Enter code' });
    expect(document.activeElement).toBe(box);
    expect(screen.getByText('Type the code')).toBeTruthy();
    const cur = () => [...box.querySelectorAll('.g-otp__cell')].findIndex((c) => c.classList.contains('g-otp__cell--cur'));
    expect(cur()).toBe(2);
    fireEvent.keyDown(box, { key: '1' });
    expect(change).toHaveBeenLastCalledWith('601');
    fireEvent.keyDown(box, { key: 'Backspace' });
    expect(change).toHaveBeenLastCalledWith('6');
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(open).not.toHaveBeenCalled();
    rerender(pad('99999', null));
    expect(screen.getByText('Check the code')).toBeTruthy();
    // Đủ số thì ô cuối vẫn sáng.
    expect(cur()).toBe(4);
    rerender(pad('60113', 'School things'));
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(open).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
  });
});

describe('nhắc trên Submit', () => {
  function Probe() {
    const { text, nudge, clear } = useNudge(2600);
    return (
      <SubmitButton label="Submit" nudge={text} onClick={() => nudge('Answer all 6 items first')}>
        <button type="button" onClick={clear}>
          clear
        </button>
      </SubmitButton>
    );
  }
  it('hiện chữ nhắc trên chính nút 2,6 giây rồi trở lại', () => {
    vi.useFakeTimers();
    render(<Probe />);
    expect(screen.getByRole('button', { name: 'Submit' }).className).toContain('g-btn--pri');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('button', { name: 'Answer all 6 items first' }).className).toContain('g-submit--nudge');
    act(() => vi.advanceTimersByTime(2599));
    expect(screen.queryByText('Submit')).toBeNull();
    act(() => vi.advanceTimersByTime(2));
    expect(screen.getByRole('button', { name: 'Submit' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    fireEvent.click(screen.getByRole('button', { name: 'clear' }));
    expect(screen.getByRole('button', { name: 'Submit' })).toBeTruthy();
    vi.useRealTimers();
  });
});

describe('bộ neo cuộn', () => {
  const box = { scrollTop: 0, scrollHeight: 1000, clientHeight: 600 };
  it('ở đáy khi còn ≤ 24px', () => {
    expect(atBottom({ ...box, scrollTop: 380 })).toBe(true);
    expect(atBottom({ ...box, scrollTop: 300 })).toBe(false);
  });
  it('dính đáy khi đang ở đáy; giữ nguyên khi đã cuộn lên; card mới cao hơn khung thì đưa đỉnh lên', () => {
    expect(nextScroll(box, true, { top: 800, height: 100, isNew: true }, 26)).toEqual({ top: 400, pinned: true });
    expect(nextScroll(box, false, { top: 800, height: 100, isNew: false }, 26)).toBeNull();
    expect(nextScroll(box, true, { top: 300, height: 700, isNew: true }, 26)).toEqual({ top: 300, pinned: false });
    expect(nextScroll({ ...box, scrollHeight: 100 }, true, null, 26)).toEqual({ top: 0, pinned: true });
  });
});

describe('audio giả lập', () => {
  it('chạy theo đồng hồ, dừng ở `until`, phát hết báo ended, seek khi đang phát', () => {
    const clock = manualClock();
    const p = simulatedPlayer(10, clock);
    const events: { t: number; playing: boolean; ended: boolean }[] = [];
    p.subscribe((e) => events.push(e));
    p.play(3);
    p.play();
    clock.advance(3500);
    expect(p.time()).toBe(3);
    expect(p.playing()).toBe(false);
    p.play();
    clock.advance(2000);
    p.stop();
    p.stop();
    expect(p.time()).toBeCloseTo(5, 0);
    p.play();
    p.seek(8);
    expect(p.playing()).toBe(true);
    clock.advance(3000);
    expect(events.at(-1)?.ended).toBe(true);
    p.play();
    expect(p.time()).toBe(0);
    p.dispose();
    expect(p.simulated).toBe(true);
    expect(formatTime(75.4)).toBe('1:15');
  });
});

describe('thanh nghe và Script', () => {
  const labels = { play: 'Play', stop: 'Stop', seek: 'Listen', part: (l: string) => `Part ${l}` };
  const segs = [
    { label: '1', start: 0, end: 4 },
    { label: '2', start: 4, end: 8 },
  ];

  it('lượt 1: Stop giữa chừng về 0; nghe hết thì báo xong', () => {
    const clock = manualClock();
    const p = simulatedPlayer(8, clock);
    const done = vi.fn();
    render(<ListenBar player={p} pass="first" segments={segs} onFirstDone={done} labels={labels} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => clock.advance(2000));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(p.time()).toBe(0);
    expect(screen.queryByRole('slider')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => clock.advance(9000));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('lượt 2: kéo được, bấm mốc nghe riêng đoạn rồi dừng; Stop giữ vị trí', () => {
    const clock = manualClock();
    const p = simulatedPlayer(8, clock);
    render(<ListenBar player={p} pass="free" segments={segs} labels={labels} />);
    fireEvent.change(screen.getByRole('slider', { name: 'Listen' }), { target: { value: '2' } });
    expect(p.time()).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Part 2' }));
    act(() => clock.advance(5000));
    expect(p.time()).toBe(8);
    p.seek(1);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => clock.advance(1000));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(p.time()).toBeCloseTo(2, 0);
  });

  it('Script: chia từ theo thời gian; chạm chữ để nghe từ đó; tô chữ đang đọc', () => {
    const words = scriptWords([{ label: '1', start: 0, end: 10, text: 'Hello there friend' }]);
    expect(words.map((w) => w.text)).toEqual(['Hello', 'there', 'friend']);
    expect(words[1]?.start).toBeGreaterThan(0);
    const clock = manualClock();
    const p = simulatedPlayer(10, clock);
    const { container } = render(<ScriptView player={p} segments={[{ label: '1', start: 0, end: 10, text: 'Hello there friend' }]} labels={{ play: 'Play', stop: 'Stop', tap: 'Tap any word' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'there' }));
    act(() => clock.advance(100));
    expect(container.querySelector('.g-word--now')?.textContent).toBe('there');
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(p.playing()).toBe(true);
  });
});
