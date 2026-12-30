// Trang Kho Task: danh sách, trình soạn một bài, hoặc trang tạo bài mới. Bài đang mở nằm ở địa chỉ trang (Spec 13.0 mục 5).
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { NEW_TASK } from '../app/route';
import { useLoad } from '../app/useLoad';
import type { LeaveGuard } from '../app/useUnsaved';
import { NewTask } from './editor/NewTask';
import { TaskEditor } from './editor/TaskEditor';
import { NO_FILTER, type Filter } from './labels';
import { TaskList } from './TaskList';

interface Props {
  api: Api;
  guard: LeaveGuard;
  /** Id bài đang mở, `NEW_TASK` khi đang tạo bài, null là danh sách. */
  task: string | null;
  /** Đổi bài đang mở mà không hỏi phần chưa lưu: trang gọi đã tự hỏi. */
  onTask: (task: string | null) => void;
}

export function Tasks({ api, guard, task, onTask }: Props) {
  const load = useLoad(useCallback(() => api.tasks(), [api]));
  // Giữ ở đây để soạn xong quay lại vẫn còn bộ lọc.
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const rows = load.data?.tasks ?? [];

  if (task === NEW_TASK) {
    return (
      <NewTask
        api={api}
        rows={rows}
        guard={guard}
        start={{ grade: Number(filter.at.slice(0, 1)) || 6, unit: Number(filter.at.slice(1)) || 1 }}
        onCreated={(id) => {
          load.reload();
          onTask(id);
        }}
      />
    );
  }
  if (task !== null) return <TaskEditor key={task} api={api} id={task} rows={rows} guard={guard} onTask={onTask} onChanged={load.reload} />;
  return <TaskList api={api} load={load} filter={filter} onFilter={setFilter} onTask={onTask} />;
}
