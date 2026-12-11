import { rangeFor } from "../format";

const PRESETS = [["today", "Today"], ["month", "This month"], ["last", "Last month"], ["fy", "This FY"]];

export default function DateRange({ from, to, onChange }) {
  return (
    <div className="adm-range">
      <input className="plain" type="date" value={from} max={to}
        onChange={(e) => e.target.value && onChange(e.target.value, to)} />
      <span>to</span>
      <input className="plain" type="date" value={to} min={from}
        onChange={(e) => e.target.value && onChange(from, e.target.value)} />
      {PRESETS.map(([k, label]) => (
        <button key={k} type="button" className="adm-chip" onClick={() => { const [a, b] = rangeFor(k); onChange(a, b); }}>
          {label}
        </button>
      ))}
    </div>
  );
}