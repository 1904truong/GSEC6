// Bộ chọn Unit của trang lớp (Spec 10.4a mục 6a): mặc định Unit mới nhất có bài đã xuất bản.
interface Choice {
  unit: number | null;
  units: { unit: number; name: string | null }[];
}

const unitText = (u: Choice['units'][number]) => (u.name ? `Unit ${u.unit} · ${u.name}` : `Unit ${u.unit}`);

export function UnitSelect({ value, onChange }: { value: Choice; onChange: (unit: number) => void }) {
  if (value.unit === null) return <p className="muted">Khối này chưa có bài nào được xuất bản.</p>;
  // Mới có một Unit thì không có gì để chọn: chỉ ghi tên.
  const only = value.units.length === 1 ? value.units[0] : undefined;
  if (only) return <p className="unit">{unitText(only)}</p>;
  return (
    <select className="in" aria-label="Unit" value={value.unit} onChange={(e) => onChange(Number(e.target.value))}>
      {value.units.map((u) => (
        <option key={u.unit} value={u.unit}>
          {unitText(u)}
        </option>
      ))}
    </select>
  );
}
