// Chữ của kết quả ở trang Giáo viên. Bài mở chỉ có nhãn, không có con số (B7).
import type { ProgressCell, ResultSummary } from '@gsec/content';

/** Tên gọi ngắn của lớp cho ô nhỏ: "6A Trường Nguyễn Du" → "6A". Tên đủ luôn ghi bên cạnh. */
export const shortName = (name: string) => [...(name.trim().split(/\s+/)[0] ?? '')].slice(0, 4).join('');

/** Tin nhắn mẫu gửi học sinh kèm mã lớp. */
export const inviteMessage = (name: string, code: string) =>
  `Mã lớp ${name}: ${code}. Em mở App Pinta English, vào mục Lớp học, nhập mã này rồi bấm Chấp nhận vào lớp.`;

type Label = NonNullable<Extract<ResultSummary, { kind: 'open' }>['label']>;

export const LABEL: Record<Label, string> = {
  first: 'Đạt lần 1',
  second: 'Đạt lần 2',
  third: 'Đạt lần 3',
  fourthPlus: 'Đạt từ lần 4',
  ready: 'Đạt ngay',
  improved: 'Đạt sau khi sửa',
  kept: 'Giữ bài chưa đạt',
  practise: 'Cần luyện thêm',
  notChecked: 'Chưa chấm',
};

export function resultText(r: ResultSummary | null): string {
  if (!r) return 'Đã làm';
  if (r.kind === 'saved') return 'Đã lưu';
  if (r.kind === 'open') return r.label ? LABEL[r.label] : 'Đã làm';
  if (r.kind === 'scale') return r.average === null ? LABEL.notChecked : `${r.average} điểm`;
  return `${r.first}/${r.total} đúng ngay`;
}

/** Ô bảng tiến độ, cũng dùng cho CSV. */
export function cellText(c: ProgressCell): string {
  if (c.status === 'none') return '';
  return c.status === 'started' ? 'Đang dở' : resultText(c.result);
}

/** Bốn trạng thái của một mã ở bảng tiến độ, theo thứ tự chú thích màu. */
export const KINDS = { done: 'Đã xong', review: 'Xong, cần ôn', started: 'Đang làm dở', none: 'Chưa làm' } as const;
export type CellKind = keyof typeof KINDS;

export const cellKind = (c: Pick<ProgressCell, 'status' | 'review'>): CellKind => (c.status === 'done' && c.review ? 'review' : c.status);

const NOT_YET = new Set<Label>(['kept', 'practise']);

/** Bản ngắn của `cellText`, vừa một cột hẹp của bảng tiến độ; chữ đầy đủ nằm ở dòng nhắc khi rê chuột. */
export function cellShort(c: ProgressCell): string {
  if (c.status === 'none') return '–';
  if (c.status === 'started') return 'Dở';
  const r = c.result;
  if (r?.kind === 'scored') return `${r.first}/${r.total}`;
  if (r?.kind === 'scale') return r.average === null ? LABEL.notChecked : String(r.average);
  if (r?.kind === 'open' && r.label && r.label !== 'notChecked') return NOT_YET.has(r.label) ? 'Chưa đạt' : 'Đạt';
  return resultText(r);
}

export const dateText = (ms: number) => new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
