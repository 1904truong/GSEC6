// Các phần của trang soạn, dùng cho mục lục và để biết lỗi kiểm nằm ở phần nào.
import { correctionSlots, phraseTests, type Issue, type TaskDoc } from '@gsec/content/private';
import { issueTexts } from '../labels';

export const SECTION = {
  place: 'Vị trí và dạng bài',
  common: 'Thông tin chung',
  body: 'Nội dung',
  fix: 'Lời sửa',
  try: 'Thử câu',
  link: 'Dữ liệu liên kết',
  own: 'Chữ riêng của bài',
  guess: 'Dữ liệu giả định',
  manage: 'Quản lý bài',
} as const;
export type SectionId = keyof typeof SECTION;

export interface Section {
  id: SectionId;
  text: string;
  /** Số chỗ phải sửa nằm trong phần này. */
  bad: number;
}

export const domId = (id: SectionId) => `phan-${id}`;

/** Đường dẫn của lỗi kiểm bắt đầu bằng tên phần; còn lại thuộc Thông tin chung. */
const HOME: Record<string, SectionId> = { body: 'body', link: 'link', overrides: 'own', provisional: 'guess' };

export function sectionsOf(doc: TaskDoc, issues: readonly Issue[], creating: boolean): Section[] {
  const ids: SectionId[] = [
    ...(creating ? (['place'] as const) : []),
    'common',
    'body',
    ...(correctionSlots(doc).length > 0 ? (['fix'] as const) : []),
    ...(phraseTests(doc).length > 0 ? (['try'] as const) : []),
    'link',
    'own',
    'guess',
    ...(creating ? [] : (['manage'] as const)),
  ];
  const homeOf = (i: Issue) => HOME[i.path.split('.')[0] ?? ''] ?? 'common';
  return ids.map((id) => ({ id, text: SECTION[id], bad: issueTexts(issues.filter((i) => homeOf(i) === id)).length }));
}
