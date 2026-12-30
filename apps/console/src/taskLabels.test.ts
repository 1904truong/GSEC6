// Kho Task: lọc, trạng thái gộp, chia Unit và Lesson, mục lục của trang soạn (Spec 13.0 mục 11, 13).
import { TaskDoc, type Issue, type Library, type TaskRow } from '@gsec/content/private';
import { describe, expect, it } from 'vitest';
import raw60113 from '../../../content/gsec6-u1/60113.json';
import raw60165 from '../../../content/gsec6-u1/60165.json';
import { sectionsOf } from './tasks/editor/sections';
import { NO_FILTER, byLesson, filterRows, placeOptions, taskState } from './tasks/labels';

const doc60113 = TaskDoc.parse(raw60113);
const doc60165 = TaskDoc.parse(raw60165);
const row = (over: Partial<TaskRow>): TaskRow => ({ id: 't1', code: '60113', title: 'School things', formId: 'choose.matrix', status: 'published', archived: false, optional: false, version: 1, draft: false, provisional: false, needsReview: false, issues: [], ...over });
const lib: Library = {
  tasks: [row({}), row({ id: 't2', code: '60121', title: 'Words', formId: 'choose.bank', status: 'draft', draft: true }), row({ id: 't3', code: '70211', title: 'Khối 7', archived: true, status: 'draft' })],
  units: [{ grade: 6, unit: 1, name: 'My New School', aiNotes: null }],
  lessons: [],
};

describe('Kho Task: lọc và trạng thái', () => {
  it('lọc Kho Task: mặc định giấu bài ẩn; theo khối, Unit, chữ, trạng thái', () => {
    const codes = (f: object) => filterRows(lib.tasks, { ...NO_FILTER, ...f }).map((r) => r.code);
    expect(codes({})).toEqual(['60113', '60121']);
    expect(codes({ at: '7' })).toEqual([]);
    expect(codes({ state: 'hidden', at: '7' })).toEqual(['70211']);
    expect(codes({ at: '601', text: 'word' })).toEqual(['60121']);
    expect(codes({ state: 'draft' })).toEqual(['60121']);
  });
  it('Cần xử lý: có lỗi kiểm, cần rà lại hoặc bản nháp chưa xuất bản; bài gỡ xuống có chủ ý thì không', () => {
    const issues: Issue[] = [{ level: 'block', path: 'body', message: 'x' }];
    const rows = [row({ id: 'a' }), row({ id: 'b', issues }), row({ id: 'c', needsReview: true }), row({ id: 'd', draft: true }), row({ id: 'e', status: 'draft' }), row({ id: 'f', archived: true, issues })];
    expect(filterRows(rows, { ...NO_FILTER, state: 'todo' }).map((r) => r.id)).toEqual(['b', 'c', 'd']);
    expect(rows.map((r) => taskState(r).kind)).toEqual(['on', 'bad', 'warn', 'on', 'wait', 'off']);
    expect(taskState(row({ draft: true })).text).toBe('Đã xuất bản, có bản nháp mới');
  });
  it('ô chọn Khối và Unit: khối có hai Unit thì chọn được cả khối; chia theo Lesson', () => {
    const more: Library = { ...lib, tasks: [...lib.tasks.slice(0, 2), row({ id: 't4', code: '60211' }), row({ id: 't3', code: '70211' })] };
    expect(placeOptions(more)).toEqual([
      { id: '6', text: 'Khối 6 · mọi Unit' },
      { id: '601', text: 'Khối 6 · Unit 1: My New School' },
      { id: '602', text: 'Khối 6 · Unit 2' },
      { id: '702', text: 'Khối 7 · Unit 2' },
    ]);
    expect(byLesson(more.tasks).map((g) => g.key)).toEqual(['6011', '6012', '6021', '7021']);
  });
  it('mục lục: phần nào có thì mới hiện, lỗi đếm đúng phần', () => {
    const issue = (path: string, message = path): Issue => ({ level: 'error', path, message });
    const plain = sectionsOf(doc60113, [issue('title'), issue('body.items.0.key'), issue('body.items.1.key', 'body.items.0.key'), issue('link.saveFor')], false);
    expect(plain.map((s) => [s.id, s.bad])).toEqual([['common', 1], ['body', 1], ['link', 1], ['own', 0], ['guess', 0], ['manage', 0]]);
    expect(sectionsOf(doc60165, [], true).map((s) => s.id)).toEqual(['place', 'common', 'body', 'fix', 'try', 'link', 'own', 'guess']);
  });
});
