// Lời Coach về lớp học lúc mở App (Spec 10.4a mục 7).
import type { MyClasses } from '@gsec/content';
import { t } from '../app/chatTexts';
import { newId, type Item } from './model';

/** Báo lời mời đang chờ, hoặc nhắc một lần khi chưa ở lớp nào. */
export function classNotes(mine: MyClasses): Item[] {
  const invite = mine.invites[0];
  if (invite) {
    return [
      { id: newId(), kind: 'coach', text: t('chat.invited'), vi: t('chat.invitedVi', { class: invite.name }) },
      { id: newId(), kind: 'chips', chosen: null, chips: [{ id: 'invite', label: t('chat.seeInvite'), action: { kind: 'classes' } }] },
    ];
  }
  if (mine.classes.length) return [];
  return [
    { id: newId(), kind: 'coach', text: t('chat.classNudge'), vi: t('chat.classNudgeVi') },
    { id: newId(), kind: 'chips', chosen: null, chips: [{ id: 'enter', label: t('chat.enterClass'), action: { kind: 'classes' } }] },
  ];
}
