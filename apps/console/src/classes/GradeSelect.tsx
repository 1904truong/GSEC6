// Ô chọn khối, dùng khi tạo lớp và khi đổi khối.
const GRADES = [6, 7, 8, 9];

export function GradeSelect({ value, onChange }: { value: number; onChange: (grade: number) => void }) {
  return (
    <label className="field">
      <span>Khối</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {GRADES.map((g) => (
          <option key={g} value={g}>
            Khối {g}
          </option>
        ))}
      </select>
    </label>
  );
}
