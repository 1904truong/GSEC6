// Các mục mở màn phủ lên khung chat (Spec 10.4a mục 8): menu ☰ và cột trái trên màn rộng dùng chung.
import { Icons } from '@gsec/ui';
import { UI } from '../app/ui';

/** `profile` mở từ thẻ tên nên không có trong danh mục dưới. */
export type SheetName = 'profile' | 'results' | 'classes' | 'password' | 'problem';

export const MENU_ITEMS: { id: SheetName; label: string; Icon: typeof Icons.Flag }[] = [
  { id: 'results', label: UI.menu.results, Icon: Icons.ChartColumn },
  { id: 'classes', label: UI.menu.classes, Icon: Icons.Users },
  { id: 'password', label: UI.menu.password, Icon: Icons.KeyRound },
  { id: 'problem', label: UI.menu.problem, Icon: Icons.Flag },
];
