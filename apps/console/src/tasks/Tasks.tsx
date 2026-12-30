// Trang Kho Task: danh sách, trình soạn một bài, hoặc trang tạo bài mới. Bài đang mở nằm ở địa chỉ trang (Spec 13.0 mục 5).
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import type { Msg } from '../app/Message';
import { NEW_TASK } from '../app/route';
import { useLoad } from '../app/useLoad';
import type { LeaveGuard } from '../app/useUnsaved';
import { NewTask } from './editor/NewTask';
import { TaskEditor } from './editor/TaskEditor';
import { NO_FILTER, TaskList, type Filter } from './TaskList';

interface Props {
  api: Api;
  guard: LeaveGuard;
  /** Id bài đang mở, `NEW_TASK` khi đang tạo bài, null là danh sách. */
  task: string | null;
  /** Đổi bài đang mở. Trình soạn đã tự hỏi phần chưa lưu nên không hỏi lại. */
  onTask: (task: string | null) => void;
}

export function Tasks({ api, guard, task, onTask }: Props) {
  const { data: lib, error, reload } = useLoad(useCallback(() => api.tasks(), [api]));
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  /** Câu báo mang sang trình soạn sau khi vừa tạo bài. */
  const [first, setFirst] = useState<{ id: string; msg: Msg } | null>(null);
  const rows = lib?.tasks ?? [];
  const back = () => onTask(null);

  if (task === NEW_TASK) {
    return (
      <NewTask
        api={api}
        rows={rows}
        guard={guard}
        start={{ grade: Number(filter.grade) || 6, unit: Number(filter.unit) || 1 }}
        onBack={back}
        onCreated={(id, msg) => {
          reload();
          setFirst({ id, msg });
          onTask(id);
        }}
      />
    );
  }
  if (task !== null) return <TaskEditor key={task} api={api} id={task} rows={rows} guard={guard} first={first?.id === task ? first.msg : null} onOpen={onTask} onBack={back} onChanged={reload} />;
  return <TaskList api={api} lib={lib} error={error} filter={filter} onFilter={setFilter} onReload={reload} onOpen={onTask} onNew={() => onTask(NEW_TASK)} />;
}
