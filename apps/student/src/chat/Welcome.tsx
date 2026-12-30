// Lời chào ở phần trên khung chat lúc mở App (Spec 4.1): ảnh Coach, câu chào, dòng chào đón và dòng tiếng Việt.
import { Rich } from '@gsec/ui';
import photo from './welcome.jpg';

export function Welcome({ title, text, vi }: { title: string; text: string; vi: string }) {
  return (
    <div className="welcome">
      <img className="welcome__photo" src={photo} alt="" width={64} height={64} />
      <p className="welcome__title">
        <Rich text={title} />
      </p>
      <p className="welcome__text">
        <Rich text={text} />
      </p>
      <p className="g-vi" lang="vi">
        {vi}
      </p>
    </div>
  );
}
