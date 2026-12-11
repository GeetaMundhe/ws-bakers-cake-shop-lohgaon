// Shows how much a number changed compared with the previous period
export default function Delta({ cur, prev, goodWhenUp = true }) {
  if (!prev) return <small className="adm-delta flat">No data in the previous period</small>;
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  if (!isFinite(pct) || Math.abs(pct) < 0.05) return <small className="adm-delta flat">Same as the previous period</small>;
  const up = pct > 0;
  return (
    <small className={`adm-delta ${up === goodWhenUp ? "good" : "bad"}`}>
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}% vs previous period
    </small>
  );
}