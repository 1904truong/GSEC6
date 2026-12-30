// @vitest-environment happy-dom
// Ba thẻ dưới ô nhập lúc mới mở App trên máy tính và iPad (Spec 5.1, bản 0.5.34).
import type { TaskList } from '@gsec/content';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StartCards } from './chat/StartCards';
import { nextTask } from './chat/resolve';

afterEach(cleanup);

const item = (code: string, done = false) => ({ code, title: `Bài ${code}`, unit: Number(code.slice(1, 3)), lesson: Number(code[3]), taskNo: Number(code[4]), done });
const listOf = (unit: number, ...tasks: TaskList['tasks']): TaskList => ({ grade: 6, unit, unitName: null, tasks });
const list = listOf(1, item('60111', true), item('60112'), item('60121', true), item('60122'), item('60211'));

describe('bài nên làm tiếp', () => {
  it('là bài chưa xong đầu tiên từ Unit đang học trở đi; xong hết thì không có', () => {
    expect(nextTask(null)).toBeNull();
    expect(nextTask(list)).toBe('60112');
    expect(nextTask(listOf(2, item('60112'), item('60211')))).toBe('60211');
    expect(nextTask(listOf(1, item('60111', true), item('60211')))).toBe('60211');
    expect(nextTask(listOf(1, item('60111', true)))).toBeNull();
  });
});

describe('ba thẻ', () => {
  const show = (over: { list?: TaskList | null; unfinished?: string }) => {
    const p = { onTask: vi.fn(), onLesson: vi.fn(), onResults: vi.fn() };
    render(<StartCards list={over.list === undefined ? list : over.list} unfinished={over.unfinished ?? null} {...p} />);
    return p;
  };
  const names = () => screen.queryAllByRole('button').map((b) => b.getAttribute('aria-label'));

  it('mỗi thẻ mở đúng chỗ của nó', () => {
    const p = show({});
    expect(names()).toEqual(['Next task: 60112 · Bài 60112', 'Lesson 1: 1 of 2 tasks done', 'My results: See how you did in each Lesson.']);
    for (const b of screen.getAllByRole('button')) fireEvent.click(b);
    expect(p.onTask).toHaveBeenCalledWith('60112');
    expect(p.onLesson).toHaveBeenCalledWith(1);
    expect(p.onResults).toHaveBeenCalledTimes(1);
  });

  it('có bài dở thì không mời bài khác, thẻ Lesson theo bài dở', () => {
    show({ unfinished: '60122' });
    expect(names()).toEqual(['Lesson 2: 1 of 2 tasks done', 'My results: See how you did in each Lesson.']);
  });

  it('xong hết thì còn Lesson cuối và kết quả; chưa tải xong hoặc không có bài thì không có thẻ', () => {
    show({ list: listOf(1, item('60111', true), item('60121', true)) });
    expect(names()).toEqual(['Lesson 2: 1 of 1 tasks done', 'My results: See how you did in each Lesson.']);
    cleanup();
    show({ list: null });
    expect(names()).toEqual([]);
    cleanup();
    show({ list: listOf(1) });
    expect(names()).toEqual([]);
  });
});
