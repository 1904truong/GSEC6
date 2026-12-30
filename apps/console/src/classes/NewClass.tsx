// Hộp Tạo lớp (Spec 10.4a mục 1). Admin tạo lớp cho một giáo viên (Spec 13.1 mục 1).
import { Button } from '@gsec/ui';
import { useCallback, useState, type FormEvent } from 'react';
import { Dialog } from '../app/Dialog';
import type { Api } from '../app/apiClient';
import { UI, errorText } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { GradeSelect } from './GradeSelect';

export function NewClass({ api, admin, onClose, onCreated }: { api: Api; admin: boolean; onClose: () => void; onCreated: (id: string, name: string) => void }) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(6);
  const [teacherId, setTeacherId] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const accounts = useLoad(useCallback(() => (admin ? api.accounts() : Promise.resolve(null)), [api, admin]));
  const teachers = accounts.data?.accounts.filter((a) => a.role === 'teacher' && a.status === 'active') ?? [];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const made = await api.createClass({ name: name.trim(), grade, ...(admin ? { teacherId } : {}) });
      onCreated(made.id, name.trim());
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  };
  return (
    <Dialog title={UI.newClass} onClose={onClose}>
      <form className="dlg__form" onSubmit={(e) => void submit(e)}>
        <label className="field">
          <span>Tên lớp</span>
          <input data-first value={name} maxLength={60} autoComplete="off" placeholder="Ví dụ: 6A1" onChange={(e) => setName(e.target.value)} />
        </label>
        <GradeSelect value={grade} onChange={setGrade} />
        {admin && (
          <label className="field">
            <span>Giáo viên</span>
            <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
              <option value="">Chọn giáo viên</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName ? `${t.fullName} (${t.username})` : t.username}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="error" role="alert">
          {err ?? accounts.error ?? ''}
        </p>
        <div className="dlg__foot">
          <Button surface="desktop" tier="main" onClick={onClose}>
            Hủy
          </Button>
          <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || !name.trim() || (admin && !teacherId)}>
            {UI.newClass}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
