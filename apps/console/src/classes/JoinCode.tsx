// Mã lớp kèm nút sao chép: dùng ở thẻ lớp và ở đầu trang lớp. Kết quả sao chép báo ở góc màn hình.
import { IconButton, Icons } from '@gsec/ui';
import { useToast } from '../app/Toast';

export function useCopy() {
  const say = useToast();
  return (text: string, done: string) => {
    navigator.clipboard.writeText(text).then(
      () => say({ kind: 'ok', text: done }),
      () => say({ kind: 'err', text: 'Trình duyệt không cho sao chép. Chọn mã lớp rồi chép tay.' }),
    );
  };
}

/** `of`: tên lớp, ghi vào nhãn nút khi trang có nhiều mã. */
export function JoinCode({ code, of }: { code: string; of?: string }) {
  const copy = useCopy();
  return (
    <span className="joincode">
      <span className="vh">Mã lớp</span>
      <code>{code}</code>
      <IconButton surface="desktop" tier="sm" variant="ghost" label={of ? `Sao chép mã lớp ${of}` : 'Sao chép mã lớp'} onClick={() => copy(code, of ? `Đã sao chép mã lớp ${of}.` : 'Đã sao chép mã lớp.')}>
        <Icons.Copy size={16} />
      </IconButton>
    </span>
  );
}
