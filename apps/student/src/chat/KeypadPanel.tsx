// Keypad nối với danh sách mã (Spec 4.1): 5 số hoặc 3 số cuối; chip Lesson của Lesson đang gõ.
import type { TaskList } from '@gsec/content';
import { Keypad } from '@gsec/ui';
import { useState } from 'react';
import { keypadChips, keypadLesson, keypadTarget } from './resolve';

export function KeypadPanel({
  list,
  lastLesson,
  onClose,
  onOpen,
  texts,
}: {
  list: TaskList | null;
  lastLesson: number;
  onClose: () => void;
  onOpen: (code: string) => void;
  texts: { enter: string };
}) {
  const [value, setValue] = useState('');
  const target = keypadTarget(value, list);
  const chips = keypadChips(value, list, lastLesson);
  return (
    <Keypad
      value={value}
      onChange={setValue}
      title={target.title}
      canOpen={target.code !== null}
      onOpen={() => target.code && onOpen(target.code)}
      onClose={onClose}
      chips={chips}
      onChip={(code) => onOpen(code)}
      labels={{
        open: 'Open',
        close: 'Close',
        delete: 'Delete',
        enter: texts.enter,
        lessons: `Lesson ${keypadLesson(value, list, lastLesson)}`,
        lessonsDone: `${chips.filter((c) => c.done).length} of ${chips.length} done`,
        hint: 'Type the 5-digit code in your book.',
        bad: 'This code is not right. Check your book.',
      }}
    />
  );
}
