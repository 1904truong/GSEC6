// Khung chung của trang soạn và trang tạo bài (Spec 13.0 mục 13): đầu trang dính kèm dòng báo lỗi, mục lục, biểu mẫu, xem trước.
import type { TaskDoc } from '@gsec/content/private';
import type { ReactNode } from 'react';
import type { Api } from '../../app/apiClient';
import { PageHead } from '../../app/PageHead';
import type { Route } from '../../app/route';
import { UI } from '../../app/ui';
import { Preview } from './Preview';
import type { Section } from './sections';
import { Toc } from './Toc';

/** Nút về danh sách. Đang có phần chưa lưu thì khung Console hỏi trước khi đi. */
export const BACK: { to: Route; label: string } = { to: { page: 'tasks', task: null }, label: UI.nav.tasks };

interface Props {
  title: string;
  note?: ReactNode;
  /** Nút Lưu và Xuất bản. */
  actions: ReactNode;
  /** Lỗi của việc vừa làm, nằm ngay dưới đầu trang nên cuộn tới đâu cũng thấy. */
  fail: string | null;
  onReload?: () => void;
  sections: Section[];
  api: Api;
  doc: TaskDoc;
  /** Bài không có lỗi cấu trúc nên xem trước được. */
  ready: boolean;
  children: ReactNode;
}

export function Frame({ title, note, actions, fail, onReload, sections, api, doc, ready, children }: Props) {
  return (
    <div className="edit-page">
      <div className="stuck">
        <PageHead title={title} note={note} stacked back={BACK}>
          {actions}
        </PageHead>
        {fail && (
          <div className="failbar" role="alert">
            <p>{fail}</p>
            {onReload && (
              <button type="button" className="linkbtn" onClick={onReload}>
                Tải lại
              </button>
            )}
          </div>
        )}
      </div>
      <div className="edit">
        <Toc items={sections} />
        <div className="edit__form">{children}</div>
        <Preview api={api} doc={doc} ready={ready} />
      </div>
    </div>
  );
}
