// Quản lý bài: đổi Task ID, gỡ xuất bản, ẩn, khôi phục, xóa hẳn (Spec 13.1c, 13.3). Việc khó hoàn tác thì hỏi trong hộp nổi và nêu ảnh hưởng trước.
import { parseTaskCode } from '@gsec/codes';
import type { TaskDetail } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState } from 'react';
import { ApiError, type Api } from '../../app/apiClient';
import { Confirm } from '../../app/Dialog';
import { errorText } from '../../app/ui';
import { Box } from './Box';

export function codeText(code: string): string | null {
  const a = parseTaskCode(code);
  return a ? `Khối ${a.grade} · Unit ${a.unit} · Lesson ${a.lesson} · Task ${a.taskNo}` : null;
}

/** Lý do không xóa được, theo câu trả lời của API. */
export function removeError(e: unknown): string {
  return e instanceof ApiError && Array.isArray(e.body.issues) ? `Chưa xóa được. ${(e.body.issues as string[]).join(' ')}` : errorText(e);
}

interface Props {
  api: Api;
  detail: TaskDetail;
  /** Đổi trạng thái là tải lại bài: còn phần chưa lưu thì mất, nên chờ lưu xong. */
  locked: boolean;
  dirty: boolean;
  act: (work: () => Promise<string>, keep?: boolean) => Promise<void>;
  onRemoved: () => void;
  onError: (text: string) => void;
}

export function Manage({ api, detail, locked, dirty, act, onRemoved, onError }: Props) {
  const [code, setCode] = useState('');
  const [ask, setAsk] = useState<'code' | 'unpublish' | 'hide' | 'remove' | null>(null);
  const { id } = detail;
  const from = detail.doc.code;
  const place = codeText(code);
  const close = () => setAsk(null);

  const rename = () =>
    act(async () => {
      try {
        await api.changeCode(id, code);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'conflict') throw new ApiError(409, 'conflict', { issues: [`đã có bài mang mã ${code} (kể cả bài đang ẩn)`] });
        throw e;
      }
      setCode('');
      return `Đã đổi ${from} thành ${code}.`;
    });
  const remove = async () => {
    try {
      await api.removeTask(id);
      onRemoved();
    } catch (e) {
      onError(removeError(e));
    }
  };
  return (
    <>
      <Box id="manage" title="Quản lý bài: đổi Task ID, ẩn, xóa" fold>
        {dirty && <p className="warn small">Lưu nháp trước khi dùng các nút dưới đây.</p>}
        <div className="group__row">
          <label className="field">
            <span>Task ID mới</span>
            <input value={code} inputMode="numeric" maxLength={5} autoComplete="off" onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          </label>
          <Button surface="desktop" tier="main" disabled={locked || !place || code === from} onClick={() => setAsk('code')}>
            Đổi Task ID
          </Button>
        </div>
        <p className="small muted">{place ?? (code.length === 5 ? 'Mã không hợp lệ: Khối 6–9, Unit 1–99, Lesson 1–9, Task 1–9.' : `Đang là ${from}: ${codeText(from) ?? ''}`)}</p>
        <div className="group__row">
          {detail.status === 'published' && (
            <Button surface="desktop" tier="sm" disabled={locked} onClick={() => setAsk('unpublish')}>
              Gỡ xuất bản
            </Button>
          )}
          {detail.archived ? (
            <Button surface="desktop" tier="sm" disabled={locked} onClick={() => void act(async () => (await api.setArchived(id, false), 'Đã khôi phục về trạng thái nháp.'))}>
              Khôi phục bài
            </Button>
          ) : (
            <Button surface="desktop" tier="sm" disabled={locked} onClick={() => setAsk('hide')}>
              Ẩn bài
            </Button>
          )}
          <Button surface="desktop" tier="sm" variant="danger" disabled={locked} onClick={() => setAsk('remove')}>
            Xóa hẳn
          </Button>
        </div>
      </Box>
      {ask === 'code' && (
        <Confirm title="Đổi Task ID" ok="Đổi Task ID" onOk={rename} onClose={close}>
          Đổi <b>{from}</b> thành <b>{code}</b> ({place})? Mã cũ ngừng dùng ngay; kết quả, liên kết và audio đi theo bài sang mã mới. Mã đã in trong sách hoặc đã gửi học sinh thì phải báo lại.
        </Confirm>
      )}
      {ask === 'unpublish' && (
        <Confirm title="Gỡ xuất bản" ok="Gỡ xuất bản" bad onOk={() => act(async () => (await api.unpublish(id), 'Đã gỡ xuất bản.'))} onClose={close}>
          Gỡ xuất bản <b>{from}</b>? Học sinh không mở được mã này cho tới khi xuất bản lại. Kết quả đã làm vẫn giữ.
        </Confirm>
      )}
      {ask === 'hide' && (
        <Confirm title="Ẩn bài" ok="Ẩn bài" bad onOk={() => act(async () => (await api.setArchived(id, true), 'Đã ẩn bài.'))} onClose={close}>
          Ẩn <b>{from}</b>? Bài bị gỡ xuất bản và học sinh không mở được. Kết quả cũ vẫn giữ, khôi phục được.
        </Confirm>
      )}
      {ask === 'remove' && (
        <Confirm title="Xóa hẳn" ok="Xóa hẳn" bad onOk={remove} onClose={close}>
          Xóa hẳn{' '}
          <b>
            {from} · {detail.doc.title}
          </b>
          ? Mọi phiên bản và tệp audio của bài bị xóa, không khôi phục được.
        </Confirm>
      )}
    </>
  );
}
