import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { api } from "../../api";
import { useToast } from "../../Toast";
import { inr } from "../../format";
import { downloadCsv } from "../../csv";

const COLORS = ["#4a2f20", "#c98a4b", "#4f9d69", "#7b5640", "#e0a100", "#8e3fc4", "#2b6cb0", "#b3261e", "#9aa0a6"];
const dateText = (s) => new Date(s + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

export default function CostsSuppliers({ from, to }) {
  const toast = useToast();
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true);
    api(`/admin/reports/costs?from=${from}&to=${to}`)
      .then((r) => live && setD(r.data))
      .catch((e) => toast.error(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [from, to, toast]);

  if (loading && !d) return <div className="adm-center" style={{ padding: 60 }}><div className="adm-spinner" /></div>;
  if (!d) return null;

  const expTotal = d.expenses_by_category.reduce((s, c) => s + c.t, 0);
  const dues = Object.fromEntries(d.dues_all_time.map((x) => [x.name, x.due]));

  const exportCsv = () => downloadCsv(`costs_suppliers_${from}_to_${to}.csv`, [
    ["Expenses by category"], ...d.expenses_by_category.map((c) => [c.category, c.t]), [],
    ["Biggest expenses"], ...d.top_expenses.map((e) => [e.expense_date, e.title, e.category, e.amount]), [],
    ["Purchases by category"], ...d.purchases_by_category.map((c) => [c.category, c.t]), [],
    ["Top items bought", "Quantity", "Unit", "Amount"], ...d.top_items.map((i) => [i.item_name, i.q, i.unit, i.t]), [],
    ["Supplier", "Bills", "Bought", "Paid", "Due (all time)"], ...d.suppliers.map((s) => [s.name, s.c, s.t, s.paid, dues[s.name] ?? 0]),
  ]);

  return (
    <>
      <div className="adm-toolbar">
        <p className="adm-muted" style={{ margin: 0 }}>Expenses total {inr(expTotal)}</p>
        <button className="adm-btn inline outline" onClick={exportCsv}><Download size={16} /> Export CSV</button>
      </div>

      <div className="adm-split">
        <div className="adm-card">
          <h4 className="adm-h4">Expenses by category</h4>
          {d.expenses_by_category.length ? (
            <div className="adm-chartbox" style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={d.expenses_by_category} dataKey="t" nameKey="category" innerRadius={55} outerRadius={95} paddingAngle={2}>
                    {d.expenses_by_category.map((c, i) => <Cell key={c.category} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => inr(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="adm-muted">No expenses in this period</p>}
        </div>

        <div className="adm-card">
          <h4 className="adm-h4">Biggest expenses</h4>
          <table className="adm-mini"><tbody>
            {d.top_expenses.map((e, i) => (
              <tr key={i}><td>{e.title}<br /><small className="adm-muted-cell">{e.category} · {dateText(e.expense_date)}</small></td><td>{inr(e.amount)}</td></tr>
            ))}
            {!d.top_expenses.length && <tr><td>No expenses in this period</td><td>-</td></tr>}
          </tbody></table>
        </div>
      </div>

      <div className="adm-split">
        <div className="adm-card">
          <h4 className="adm-h4">Where your purchase money goes</h4>
          <table className="adm-mini"><tbody>
            {d.purchases_by_category.map((c) => <tr key={c.category}><td>{c.category} ({c.c})</td><td>{inr(c.t)}</td></tr>)}
            {!d.purchases_by_category.length && <tr><td>No purchases in this period</td><td>-</td></tr>}
          </tbody></table>
          <h4 className="adm-h4" style={{ marginTop: 20 }}>Top items you buy</h4>
          <table className="adm-mini"><tbody>
            {d.top_items.map((i, k) => <tr key={k}><td>{i.item_name}<br /><small className="adm-muted-cell">{i.q} {i.unit}</small></td><td>{inr(i.t)}</td></tr>)}
            {!d.top_items.length && <tr><td>No purchases in this period</td><td>-</td></tr>}
          </tbody></table>
        </div>

        <div className="adm-card adm-tablewrap">
          <h4 className="adm-h4" style={{ padding: "18px 18px 0" }}>Suppliers</h4>
          <table className="adm-table" style={{ minWidth: 420 }}>
            <thead><tr><th>Supplier</th><th className="num">Bought</th><th className="num">Paid</th><th className="num">Due (all time)</th></tr></thead>
            <tbody>
              {d.suppliers.map((s) => (
                <tr key={s.name}>
                  <td><b>{s.name}</b><br /><small className="adm-muted-cell">{s.c} bills</small></td>
                  <td className="num">{inr(s.t)}</td><td className="num">{inr(s.paid)}</td>
                  <td className="num">{dues[s.name] ? <b className="adm-due">{inr(dues[s.name])}</b> : <span className="adm-ok">Clear</span>}</td>
                </tr>
              ))}
              {!d.suppliers.length && <tr><td colSpan="4" className="adm-none">No purchases in this period</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}