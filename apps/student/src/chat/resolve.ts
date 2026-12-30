// Hiểu chữ học sinh gõ ở ô Ask your Coach hoặc keypad (Bộ tiêu chuẩn "Cách chọn bài"; Kế hoạch v2 12.1 Q5).
import { parseCode, parseTaskCode, resolveShortCode } from '@gsec/codes';
import type { TaskList } from '@gsec/content';
import { startUnit } from '../report/ResultsScreen';
import { reportTitle } from '../report/model';

export type Resolved =
  | { kind: 'open'; code: string }
  | { kind: 'which'; digits: string; codes: string[] }
  | { kind: 'noEnd'; digits: string }
  | { kind: 'report'; code: string }
  | { kind: 'digits' }
  | { kind: 'fixed' };

export function onlyDigits(s: string): boolean {
  return /^\d+$/.test(s.trim());
}

export function resolveInput(input: string, list: TaskList | null): Resolved {
  const s = input.trim().replace(/\s+/g, '');
  if (!onlyDigits(s)) return { kind: 'fixed' };
  if (s.length === 5) {
    const r = parseCode(s);
    if (r.ok && r.value.kind !== 'task') return { kind: 'report', code: s };
    return parseTaskCode(s) ? { kind: 'open', code: s } : { kind: 'digits' };
  }
  if (s.length === 3) {
    const codes = list?.tasks.map((t) => t.code) ?? [];
    const r = resolveShortCode(s, list?.grade ?? 6, codes);
    if (r.kind === 'one') return { kind: 'open', code: r.code };
    if (r.kind === 'many') return { kind: 'which', digits: s, codes: r.codes };
    return { kind: 'noEnd', digits: s };
  }
  return { kind: 'digits' };
}

/** Keypad: tên bài và mã sẽ mở theo các số đã gõ (mã bài hoặc mã báo cáo 5 số, hoặc 3 số cuối khớp đúng một bài). */
export function keypadTarget(value: string, list: TaskList | null): { code: string | null; title: string | null } {
  const find = (code: string) => list?.tasks.find((t) => t.code === code) ?? null;
  if (value.length === 5 && parseTaskCode(value)) return { code: value, title: find(value)?.title ?? null };
  const report = parseCode(value);
  if (report.ok && report.value.kind !== 'task') return { code: value, title: reportTitle({ unit: report.value.unit, lesson: report.value.kind === 'lessonReport' ? report.value.lesson : null }) };
  if (value.length === 3) {
    const r = resolveInput(value, list);
    if (r.kind === 'open') return { code: r.code, title: find(r.code)?.title ?? null };
  }
  return { code: null, title: null };
}

/** Lesson hiện ở keypad: Lesson đang gõ (số thứ 4 của mã, hoặc số thứ 2 của 3 số cuối), mặc định Lesson gần nhất. */
export function keypadLesson(value: string, list: TaskList | null, lastLesson: number): number {
  const lessonDigit = value.length >= 4 ? value[3] : value.length >= 2 && value.length <= 3 ? value[1] : undefined;
  return lessonDigit && /\d/.test(lessonDigit) && list?.tasks.some((t) => t.lesson === Number(lessonDigit)) ? Number(lessonDigit) : lastLesson;
}

/** Bài nên làm tiếp lúc mở App: bài chưa xong đầu tiên từ Unit đang học trở đi. */
export function nextTask(list: TaskList | null): string | null {
  if (!list) return null;
  const unit = startUnit(list);
  return list.tasks.find((x) => x.unit >= unit && !x.done)?.code ?? null;
}

/** Lesson mở sẵn ở keypad khi chưa làm bài nào: Lesson của bài dở, hoặc của bài nên làm tiếp. */
export function startLesson(list: TaskList | null, unfinished: string | null): number {
  const code = unfinished ?? nextTask(list) ?? list?.tasks.at(-1)?.code;
  return code ? Number(code[3]) : 1;
}

/** Các bài của Lesson đó. Bài nên làm tiếp là bài chưa xong đầu tiên, chỉ đánh dấu khi chưa gõ ra mã nào. */
export function keypadChips(value: string, list: TaskList | null, lastLesson: number) {
  const lesson = keypadLesson(value, list, lastLesson);
  const target = keypadTarget(value, list).code;
  const tasks = list?.tasks.filter((t) => t.lesson === lesson) ?? [];
  const next = target === null ? tasks.find((t) => !t.done)?.code : undefined;
  return tasks.map((t) => ({ code: t.code, label: t.code, done: t.done, match: t.code === target, next: t.code === next }));
}
