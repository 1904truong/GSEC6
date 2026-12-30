// Logo và tên trang ở các màn chưa vào trong: đăng nhập, đổi mật khẩu, mất mạng, trang hỏng.
import logo from '@gsec/ui/pinta-logo.png';
import { UI } from './ui';

export function Brand() {
  return (
    <p className="brand">
      <img src={logo} alt="" />
      <span>{UI.title}</span>
    </p>
  );
}
