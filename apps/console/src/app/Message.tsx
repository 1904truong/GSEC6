// Dòng báo kết quả ngay trong trang hoặc trong hộp nổi. Trang Lớp học và Tài khoản báo bằng câu nổi ở góc màn hình (Toast).
export type Msg = { kind: 'ok' | 'err'; text: string };

export function Message({ msg }: { msg: Msg | null }) {
  return msg ? (
    <p className={msg.kind === 'ok' ? 'notice' : 'error'} role="status">
      {msg.text}
    </p>
  ) : null;
}
