// Ba thẻ dưới ô nhập lúc mới mở App trên máy tính và iPad (Spec 5.1): bài nên làm tiếp, Lesson đang học, kết quả.
import type { TaskList } from '@gsec/content';
import { Icons } from '@gsec/ui';
import type { ReactNode } from 'react';
import { UI, fill } from '../app/ui';
import { nextTask } from './resolve';

const T = UI.start;

interface CardProps {
  Icon: typeof Icons.Flag;
  title: string;
  text: string;
  /** Chữ ở viên góc phải: bấm vào thì có gì. */
  action: string;
  onClick: () => void;
  children?: ReactNode;
}

function Card({ Icon, title, text, action, onClick, children }: CardProps) {
  return (
    <button type="button" className="start__card" aria-label={`${title}: ${text}`} onClick={onClick}>
      <span className="start__icon">
        <Icon size={16} aria-hidden="true" />
      </span>
      <span className="start__go">{action}</span>
      <span className="start__title">{title}</span>
      <span className="start__text">{text}</span>
      {children}
    </button>
  );
}

export interface StartCardsProps {
  /** null là chưa tải xong: chỗ của thẻ vẫn giữ để ô nhập không nhảy. */
  list: TaskList | null;
  /** Bài làm dở mà Coach đang hỏi: không mời bài khác, thẻ Lesson theo bài đó. */
  unfinished: string | null;
  onTask: (code: string) => void;
  /** Mở keypad ở Lesson này: chọn bài vẫn qua keypad (Spec D4). */
  onLesson: (lesson: number) => void;
  onResults: () => void;
}

export function StartCards({ list, unfinished, onTask, onLesson, onResults }: StartCardsProps) {
  const next = unfinished === null ? nextTask(list) : null;
  const tasks = list?.tasks ?? [];
  // Đã xong hết thì thẻ Lesson dừng ở Lesson cuối.
  const at = tasks.find((x) => x.code === (next ?? unfinished)) ?? tasks.at(-1);
  const mates = tasks.filter((x) => x.unit === at?.unit && x.lesson === at.lesson);
  const done = mates.filter((x) => x.done).length;
  return (
    <section className="start" aria-label={T.label}>
      {at && (
        <>
          {next !== null && <Card Icon={Icons.ArrowRight} title={T.next} text={`${at.code} · ${at.title}`} action={T.open} onClick={() => onTask(next)} />}
          <Card
            Icon={Icons.Keypad}
            title={fill(T.lesson, { lesson: at.lesson })}
            text={fill(T.done, { done, total: mates.length })}
            action={T.pick}
            onClick={() => onLesson(at.lesson)}
          >
            <progress className="report__bar start__bar" value={done} max={mates.length} aria-hidden="true" />
          </Card>
          <Card Icon={Icons.ChartColumn} title={T.results} text={T.resultsText} action={T.see} onClick={onResults} />
        </>
      )}
    </section>
  );
}
