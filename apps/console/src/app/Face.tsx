// Hình tròn mang chữ cái đầu của tên gọi (từ cuối trong họ tên): "Nguyễn Bảo An" → "A". Chỉ để trang trí, tên luôn ghi bên cạnh.
export function Face({ name }: { name: string }) {
  return (
    <span className="face" aria-hidden="true">
      {(name.normalize('NFC').trim().split(/\s+/).at(-1)?.[0] ?? '').toUpperCase()}
    </span>
  );
}
