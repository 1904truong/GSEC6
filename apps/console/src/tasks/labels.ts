// Chữ và cách lọc của Kho Task (Spec 13.0 mục 11): trạng thái gộp một cột, bộ lọc theo việc cần làm, chia theo Unit và Lesson.
import { FORM_DEFS } from '@gsec/content';
import type { Library, TaskRow } from '@gsec/content/private';

export interface Place {
  grade: number;
  unit: number;
  lesson: number;
}
/** Chỗ của bài trong chương trình, đọc từ Task ID (Spec 3.1). */
export const placeOf = (code: string): Place => ({ grade: Number(code[0]), unit: Number(code.slice(1, 3)), lesson: Number(code[3]) });

const FORM_NAMES = new Map<string, string>(FORM_DEFS.map((d) => [d.id, d.name]));
export const formName = (id: string) => FORM_NAMES.get(id) ?? id;

export const STATES = { all: 'Tất cả', todo: 'Cần xử lý', draft: 'Chưa xuất bản', hidden: 'Đang ẩn' } as const;
export type StateFilter = keyof typeof STATES;
export const STATE_IDS = Object.keys(STATES) as StateFilter[];

/** "Cần xử lý": còn lỗi kiểm, cần rà lại, hoặc có bản nháp chưa xuất bản. Bài đang ẩn chỉ nằm ở mục Đang ẩn. */
const inState: Record<StateFilter, (t: TaskRow) => boolean> = {
  all: (t) => !t.archived,
  todo: (t) => !t.archived && (t.issues.length > 0 || t.needsReview || t.draft),
  draft: (t) => !t.archived && t.status !== 'published',
  hidden: (t) => t.archived,
};

export interface Filter {
  /** Phần đầu của Task ID: "6" là Khối 6, "601" là Khối 6 Unit 1, trống là tất cả. */
  at: string;
  text: string;
  state: StateFilter;
}
export const NO_FILTER: Filter = { at: '', text: '', state: 'all' };

export function filterRows(rows: readonly TaskRow[], f: Filter): TaskRow[] {
  const q = f.text.trim().toLowerCase();
  return rows.filter((t) => inState[f.state](t) && t.code.startsWith(f.at) && (!q || `${t.code} ${t.title}`.toLowerCase().includes(q)));
}

export type StateKind = 'on' | 'wait' | 'off' | 'warn' | 'bad';

export function taskState(t: TaskRow): { kind: StateKind; text: string } {
  if (t.archived) return { kind: 'off', text: 'Đang ẩn' };
  const live = t.status === 'published';
  const text = !live ? 'Nháp' : t.draft ? 'Đã xuất bản, có bản nháp mới' : 'Đã xuất bản';
  return { kind: t.issues.length > 0 ? 'bad' : t.needsReview ? 'warn' : live ? 'on' : 'wait', text };
}

/** Câu báo lỗi kiểm, bỏ câu trùng. */
export const issueTexts = (issues: readonly { message: string }[]) => [...new Set(issues.map((i) => i.message))];

export function unitTitle(lib: Library, p: Place): string {
  const name = lib.units.find((u) => u.grade === p.grade && u.unit === p.unit)?.name;
  return `Khối ${p.grade} · Unit ${p.unit}${name ? `: ${name}` : ''}`;
}
export function lessonTitle(lib: Library, p: Place): string {
  const title = lib.lessons.find((l) => l.grade === p.grade && l.unit === p.unit && l.lesson === p.lesson)?.title;
  return `Lesson ${p.lesson}${title ? `: ${title}` : ''}`;
}

/** Mục của ô chọn Khối và Unit. Khối có từ hai Unit thì có thêm mục chọn cả khối. */
export function placeOptions(lib: Library): { id: string; text: string }[] {
  const units = [...new Set(lib.tasks.map((t) => t.code.slice(0, 3)))].sort();
  const inGrade = (grade: string) => units.filter((u) => u.startsWith(grade));
  return units.flatMap((u) => {
    const grade = u.slice(0, 1);
    const mates = inGrade(grade);
    const own = { id: u, text: unitTitle(lib, placeOf(u)) };
    return mates.length > 1 && mates[0] === u ? [{ id: grade, text: `Khối ${grade} · mọi Unit` }, own] : [own];
  });
}

/** Chia theo Lesson, giữ thứ tự Task ID. */
export function byLesson(rows: readonly TaskRow[]): { key: string; rows: TaskRow[] }[] {
  const groups = new Map<string, TaskRow[]>();
  for (const t of rows) {
    const key = t.code.slice(0, 4);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return [...groups].map(([key, list]) => ({ key, rows: list }));
}
