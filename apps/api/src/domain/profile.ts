// Hồ sơ tự sửa trong App học sinh (Spec 10.4a mục 8): tên hiển thị và ảnh đại diện. Ảnh chỉ chính chủ mở được (Spec 15).
// Họ tên học sinh không đổi theo: giáo viên, tin Zalo và việc che tên trước khi gửi AI đều cần họ tên Admin đã nhập.
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema';
import { displayName, getUser, type UserRow } from './accounts';
import { auditInsert } from './audit';
import type { Db } from './db';

/** Mỗi tài khoản một tệp: ảnh mới đè ảnh cũ nên không sót tệp cũ. */
const keyOf = (userId: string) => `avatar/${userId}.jpg`;

/** Nhận loại theo byte đầu tệp, không tin loại người gửi khai. */
const isJpeg = (b: Uint8Array) => b.byteLength > 128 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/**
 * Lưu tên và ảnh. Nhật ký chỉ ghi phần nào đổi, không ghi tên. Ảnh mới: ghi dòng trước, tệp sau; xóa ảnh: tệp trước, dòng sau,
 * để tệp nào còn trên R2 cũng có dòng trỏ tới.
 */
export async function saveOwnProfile(db: Db, media: R2Bucket, u: UserRow, p: { name: string; avatar?: string | null | undefined }, now = Date.now()): Promise<UserRow | 'bad_file'> {
  const photo = p.avatar ? Uint8Array.from(atob(p.avatar), (ch) => ch.charCodeAt(0)) : null;
  if (photo && !isJpeg(photo)) return 'bad_file';
  const renamed = (await displayName(db, u)) !== p.name;
  if (!renamed && p.avatar === undefined) return u;
  if (p.avatar === null) await media.delete(keyOf(u.id));
  // Đặt lại đúng họ tên thì coi như chưa tự đặt, để sau này theo họ tên Admin sửa.
  const own = (await displayName(db, { ...u, displayName: null })) === p.name ? null : p.name;
  const detail = { name: renamed, ...(p.avatar === undefined ? {} : { avatar: photo ? 'new' : 'removed' }) };
  await db.batch([
    db
      .update(schema.user)
      .set({ updatedAt: now, displayName: own, ...(p.avatar === undefined ? {} : { avatarAt: photo ? now : null }) })
      .where(eq(schema.user.id, u.id)),
    auditInsert(db, { actorId: u.id, action: 'account.profile', targetType: 'user', targetId: u.id, detail }, now),
  ]);
  if (photo) await media.put(keyOf(u.id), photo, { httpMetadata: { contentType: 'image/jpeg' } });
  return (await getUser(db, u.id)) as UserRow;
}

export const openAvatar = (media: R2Bucket, userId: string): Promise<R2ObjectBody | null> => media.get(keyOf(userId));
