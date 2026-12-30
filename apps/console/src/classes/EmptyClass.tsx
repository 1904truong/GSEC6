// Lớp chưa có học sinh (Spec 10.4a mục 2): hai cách đưa học sinh vào lớp, hiện thay cho bảng ở cả ba phần của trang lớp.
import type { ClassDetail } from '@gsec/content';
import { Button, Icons } from '@gsec/ui';
import { Link } from '../app/Link';
import { useCopy } from './JoinCode';
import { inviteMessage } from './labels';

export function EmptyClass({ k, onInvite }: { k: ClassDetail; onInvite: () => void }) {
  const copy = useCopy();
  const message = inviteMessage(k.name, k.joinCode);
  return (
    <section className="start">
      <h2>Lớp chưa có học sinh</h2>
      <p>Học sinh vào lớp rồi thì tiến độ và câu sai nhiều hiện ở đây.</p>
      {k.invites.length > 0 && (
        <p>
          <Link to={{ page: 'class', id: k.id, tab: 'members', unit: null }}>{`Đang chờ ${k.invites.length} em chấp nhận lời mời`}</Link>
        </p>
      )}
      <div className="start__ways">
        <div className="way">
          <span className="tile" aria-hidden="true">
            <Icons.Send size={18} />
          </span>
          <h3>Gửi mã cho cả lớp</h3>
          <p>Cách nhanh nhất. Sao chép tin này rồi gửi vào nhóm lớp.</p>
          <blockquote>{message}</blockquote>
          <Button surface="desktop" tier="main" variant="pri" onClick={() => copy(message, 'Đã sao chép tin nhắn mẫu.')}>
            <Icons.Copy size={16} aria-hidden="true" />
            Sao chép tin nhắn
          </Button>
        </div>
        <div className="way">
          <span className="tile" aria-hidden="true">
            <Icons.UserPlus size={18} />
          </span>
          <h3>Mời từng em</h3>
          <p>Dùng khi em đã có tên đăng nhập. Em thấy lời mời trong App, bấm Chấp nhận thì vào lớp.</p>
          <Button surface="desktop" tier="main" onClick={onInvite}>
            Mời học sinh
          </Button>
        </div>
      </div>
    </section>
  );
}
