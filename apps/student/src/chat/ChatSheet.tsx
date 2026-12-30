// Màn đang phủ lên khung chat, mở từ menu ☰ hoặc cột trái (Spec 10.4a mục 8).
import type { Me, MyClasses } from '@gsec/content';
import type { Api } from '../app/apiClient';
import { ClassesScreen } from '../classes/ClassesScreen';
import { ProblemScreen } from '../problem/ProblemScreen';
import { ProfileDialog } from '../profile/ProfileDialog';
import { ResultsScreen } from '../report/ResultsScreen';
import { PasswordScreen } from '../session/PasswordScreen';
import type { SheetName } from './menuItems';

export interface ChatSheetProps {
  name: SheetName;
  api: Api;
  me: Me;
  /** Học sinh vừa sửa hồ sơ. */
  onMe: (me: Me) => void;
  mine: MyClasses | null;
  /** Mã bài mở gần nhất trong chat, gửi kèm báo lỗi. */
  code: string | null;
  /** Làm lại một mã từ màn Kết quả của em. */
  onOpen: (code: string) => void;
  onClassesChanged: () => void;
  onClose: () => void;
  onExpired: () => void;
}

export function ChatSheet({ name, api, me, onMe, mine, code, onOpen, onClassesChanged, onClose, onExpired }: ChatSheetProps) {
  if (name === 'profile') return <ProfileDialog api={api} me={me} onMe={onMe} onClose={onClose} onExpired={onExpired} />;
  if (name === 'results') return <ResultsScreen api={api} onOpen={onOpen} onClose={onClose} onExpired={onExpired} />;
  if (name === 'password') return <PasswordScreen api={api} role={me.role} onClose={onClose} onExpired={onExpired} />;
  if (name === 'problem') return <ProblemScreen api={api} code={code} onClose={onClose} onExpired={onExpired} />;
  return <ClassesScreen api={api} data={mine} onChanged={onClassesChanged} onClose={onClose} onExpired={onExpired} />;
}
