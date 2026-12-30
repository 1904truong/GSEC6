// Một phần của biểu mẫu soạn: khung có tên, mục lục nhảy tới được. `fold` là phần ít dùng, thu gọn sẵn.
import type { ReactNode } from 'react';
import { domId, type SectionId } from './sections';

export function Box({ id, title, fold = false, children }: { id: SectionId; title: string; fold?: boolean; children: ReactNode }) {
  if (fold) {
    return (
      <details className="box" id={domId(id)}>
        <summary>{title}</summary>
        {children}
      </details>
    );
  }
  return (
    <section className="box" id={domId(id)}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
