/**
 * Một nguồn token duy nhất (Kế hoạch v2 mục 7.1; Spec 5; Bộ tiêu chuẩn A7).
 * `tokens.css` khai báo đúng các giá trị này thành biến CSS; test giữ hai nơi khớp nhau.
 */
export const COLORS = {
  brand: '#011D4F',
  brandSoft: '#7F95BF',
  /** Nền xanh nhạt của ô đang làm (A7: dải sửa). */
  brandTint: '#F1F5FB',
  /** Nền xanh nhạt của bong bóng học sinh, avatar và nút mở keypad. */
  brandWash: '#E6EDF8',
  text: '#1f2937',
  textMuted: '#646B78',
  hintText: '#4b5563',
  hintBg: '#F4F5F7',
  border: '#D5D9E0',
  /** Viền ô nhập chữ: đậm hơn viền card để đạt 3:1 (WCAG 1.4.11). */
  fieldBorder: '#858B96',
  divider: '#E2E5EA',
  surface: '#FFFFFF',
  chipSelected: '#EEF0F3',
  lockedBg: '#FAFAFA',
  lockedText: '#c4c9d2',
  /** Chữ Script chưa đọc tới: vẫn phải đọc được (WCAG 1.4.3). */
  wordUnread: '#6b7280',
  okText: '#15803d',
  okBorder: '#cfe9d7',
  okBg: '#f0fbf4',
  warnText: '#b45309',
  warnBorder: '#f3d9b8',
  warnBg: '#fff7ed',
  errText: '#b91c1c',
  errBorder: '#f6d0d0',
  errBg: '#fef2f2',
  /** Câu mẫu của người soạn khi học sinh Move on (bong bóng vàng). */
  exampleText: '#713f12',
  exampleBorder: '#fde68a',
  exampleBg: '#fefce8',
  link: '#1d4ed8',
  focus: '#011D4F',
  shadow: '#0000001a',
  /** Chấm "đang trực" ở góc avatar Coach. */
  online: '#16A34A',
  /** Da và tóc của hình avatar học sinh. */
  avatarSkin: '#F7D5BF',
  avatarHair: '#3A2B40',
  /** Khung máy tính và iPad (Spec 5.1): xanh tím nhấn và hai bậc nhạt, chữ lời chào, nền trang, nền ô nhập, viền mờ, nền nút hơi trong, luồng sáng bốn bậc từ đậm tới nhạt. */
  accent: '#454CD3',
  accentSoft: '#7077EE',
  accentLine: '#B4B9F4',
  ink: '#0F1115',
  pageBg: '#F4F4FA',
  softFill: '#F8F8FE',
  hairline: '#E6E7F2',
  glass: '#FFFFFFB3',
  /** Hộp nổi: xám trung tính, không ngả xanh; `veil` là lớp phủ lên trang phía sau. */
  softText: '#5C5C5F',
  softLine: '#E8E8EA',
  softFace: '#F9F9FA',
  veil: '#EBEBEDBF',
  aurora: '#6E78F542',
  auroraMid: '#6E78F521',
  auroraLow: '#6E78F516',
  auroraFaint: '#6E78F50A',
  /** Vạch tiến độ của Console (Spec 13.0): đã xong, xong mà cần ôn, chưa làm. Luôn đi kèm con số, không dùng riêng màu. */
  tickDone: '#7CCB98',
  tickReview: '#F2B36B',
  tickNone: '#E9EBF0',
} as const;

/** Cỡ nút theo bậc (Spec 5.2). Điện thoại: 44/32/64; máy tính: 36/28. */
export const BUTTON_HEIGHTS = {
  phone: { main: 44, secondary: 32, record: 64 },
  desktop: { main: 36, sm: 28 },
} as const;

export const LAYOUT = {
  /** Khung app học sinh tối đa (Spec 5.1). */
  frameMax: 480,
  cardRadius: 18,
  /** Mép dưới card cách ô nhập (Bộ tiêu chuẩn). */
  cardGap: 26,
  chipChat: 34,
  chipLesson: 30,
  disabledOpacity: 0.45,
} as const;

/** Thời gian chung (Spec 5.3): nhắc "chưa điền đủ" trên nút Submit. */
export const TIMING = { nudgeMs: 2600 } as const;

export type Surface = keyof typeof BUTTON_HEIGHTS;
export type Tier<S extends Surface> = keyof (typeof BUTTON_HEIGHTS)[S];

export function buttonHeight<S extends Surface>(surface: S, tier: Tier<S>): number {
  return (BUTTON_HEIGHTS[surface] as Record<string, number>)[tier as string] as number;
}

/** Tên biến CSS của một màu: brandSoft → --g-brand-soft. */
export function cssVar(name: keyof typeof COLORS): string {
  return `--g-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
}
