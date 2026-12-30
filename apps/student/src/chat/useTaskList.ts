// Danh sách bài của khối: tải lúc mở App và sau mỗi bài. Tải hỏng thì tự thử lại khi có mạng hoặc khi quay lại App.
import type { TaskList } from '@gsec/content';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, type Api } from '../app/apiClient';

export function useTaskList(api: Pick<Api, 'tasks'>, onError: (e: unknown) => void) {
  const [list, setList] = useState<TaskList | null>(null);
  const [failed, setFailed] = useState(false);
  /** Đã báo lần hỏng này: các lần tự thử lại sau đó không báo thêm. */
  const told = useRef(false);
  /** Tải và trả danh sách cho nơi đang cần ngay; hỏng thì nơi gọi tự báo. */
  const load = useCallback(async () => {
    try {
      const l = await api.tasks();
      told.current = false;
      setFailed(false);
      setList(l);
      return l;
    } catch (e) {
      setFailed(true);
      throw e;
    }
  }, [api]);
  const reload = useCallback(() => {
    load().catch((e: unknown) => {
      if (!told.current || (e instanceof ApiError && e.status === 401)) onError(e);
      told.current = true;
    });
  }, [load, onError]);
  useEffect(reload, [reload]);
  useEffect(() => {
    if (!failed) return undefined;
    const again = () => {
      if (document.visibilityState === 'visible') reload();
    };
    window.addEventListener('online', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      window.removeEventListener('online', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [failed, reload]);
  return { list, failed, load, reload };
}
