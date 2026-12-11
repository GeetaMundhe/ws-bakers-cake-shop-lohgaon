export const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());

// Quick date ranges for the filters
export function rangeFor(key) {
  const n = new Date();
  const y = n.getFullYear();
  const m = n.getMonth();
  if (key === "today") return [ymd(n), ymd(n)];
  if (key === "last")  return [ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))];
  if (key === "fy") {   // Indian financial year: 1 April to 31 March
    const s = m >= 3 ? y : y - 1;
    return [ymd(new Date(s, 3, 1)), ymd(new Date(s + 1, 2, 31))];
  }
  return [ymd(new Date(y, m, 1)), ymd(new Date(y, m + 1, 0))];   // this month
}