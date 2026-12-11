import { useEffect, useMemo, useState, useCallback } from "react";
import { Download, SlidersHorizontal } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { api } from "../../api";
import { useToast } from "../../Toast";
import { inr } from "../../format";
import { downloadCsv } from "../../csv";
import CostEditor from "./CostEditor";

const SORTS = { profit: "Profit", revenue: "Revenue", margin: "Margin %", units: "Units sold" };
const cls = (m) => (m === null ? "" : m >= 50 ? "m-good" : m >= 30 ? "m-ok" : "m-low");

export default function ProductProfit({ from, to }) {
  const toast = useToast();
  const [type, setType] = useState("");
  const [sort, setSort] = useState("profit");
  const [q, setQ] = useState("");
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams({ from, to });
    if (type) qs.set("type", type);
    api(`/admin/reports/products?${qs}`)
      .then((r) => setD({ rows: r.data, meta: r.meta }))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [from, to, type, toast]);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => {
    if (!d) return [];
    const list = d.rows.filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()));
    const v = (r) => (sort === "units" ? r.units : sort === "revenue" ? r.revenue : sort === "margin" ? r.margin : r.profit);
    return [...list].sort((a, b) => (v(b) ?? -Infinity) - (v(a) ?? -Infinity));
  }, [d, q, sort]);

  if (loading && !d) return <div className="adm-center" style={{ padding: 60 }}><div className="adm-spinner" /></div>;
  if (!d) return null;
  const m = d.meta;
  const chart = d.rows.filter((r) => r.profit !== null).slice(0, 8).map((r) => ({ name: r.name.length > 22 ? r.name.slice(0, 20) + "…" : r.name, profit: r.profit }));

  const exportCsv = () => downloadCsv(`product_profit_${from}_to_${to}.csv`, [
    ["Product", "Type", "Units sold", "Revenue", "Estimated cost", "Estimated profit", "Margin %", "Cost price set"],
    ...rows.map((r) => [r.name, r.type, r.units, r.revenue, r.est_cost, r.profit ?? "", r.margin ?? "", r.cost_missing ? "No" : "Yes"]),
  ]);

  return (
    <>
      <div className="adm-toolbar">
        <div className="adm-filters">
          <input className="plain" placeholder="Search product" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="plain" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option><option value="cake">Cakes</option><option value="gift">Gifts</option><option value="other">Other</option>
          </select>
          <select className="plain" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>Sort by {l}</option>)}
          </select>
        </div>
        <div className="adm-filters" style={{ flex: "0 0 auto" }}>
          <button className="adm-btn inline outline" onClick={exportCsv} disabled={!rows.length}><Download size={16} /> CSV</button>
          <button className="adm-btn inline" onClick={() => setEditing(true)}><SlidersHorizontal size={16} /> Set cost prices</button>
        </div>
      </div>

      {m.no_cost_revenue > 0 && (
        <div className="adm-warn">
          <span>{inr(m.no_cost_revenue)} of sales ({m.missing_count} products) have no cost price, so they are left out of the profit figures below.</span>
          <button className="adm-btn inline" onClick={() => setEditing(true)}>Add cost prices</button>
        </div>
      )}

      <div className="adm-stats">
        <div className="adm-stat"><span>Product sales</span><b>{inr(m.revenue)}</b><small>delivered orders + counter sales</small></div>
        <div className="adm-stat"><span>Estimated cost</span><b>{inr(m.est_cost)}</b><small>from your cost prices</small></div>
        <div className={`adm-stat ${m.est_profit >= 0 ? "good" : "bad"}`}><span>Estimated profit</span><b>{inr(m.est_profit)}</b>
          <small>{m.margin === null ? "Set cost prices to see margins" : `${m.margin}% margin on products with a cost price`}</small></div>
      </div>

      {chart.length > 0 && (
        <div className="adm-card">
          <h4 className="adm-h4">Top products by estimated profit</h4>
          <div className="adm-chartbox" style={{ height: Math.max(180, chart.length * 38) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" horizontal={false} />
                <XAxis type="number" fontSize={12} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
                <YAxis type="category" dataKey="name" width={150} fontSize={12} />
                <Tooltip formatter={(v) => inr(v)} />
                <Bar dataKey="profit" name="Estimated profit" fill="#4f9d69" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="adm-card adm-tablewrap" style={{ marginTop: 18 }}>
        <table className="adm-table" style={{ minWidth: 760 }}>
          <thead><tr><th>Product</th><th className="num">Units</th><th className="num">Revenue</th><th className="num">Est. cost</th><th className="num">Est. profit</th><th>Margin</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.product_id}-${r.name}`}>
                <td><b>{r.name}</b> <span className={`adm-badge ${r.type}`}>{r.type}</span></td>
                <td className="num">{r.units}</td>
                <td className="num">{inr(r.revenue)}</td>
                <td className="num">{r.profit === null ? "-" : inr(r.est_cost)}</td>
                <td className="num">{r.profit === null ? <button className="adm-chip" onClick={() => setEditing(true)}>Cost not set</button> : <b className={r.profit < 0 ? "adm-due" : ""}>{inr(r.profit)}</b>}</td>
                <td>{r.margin === null ? "-" : (
                  <span className={`adm-meter ${cls(r.margin)}`}><i style={{ "--w": `${Math.max(0, Math.min(100, r.margin))}%` }} />{r.margin}%</span>
                )}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="6" className="adm-none">No product sales in this period</td></tr>}
          </tbody>
        </table>
      </div>

      <p className="adm-note"><b>Estimates:</b> costs use today's cost price for every sale in the period. Counter sales of cakes sold by weight are approximate. Green margin is 50% or more, orange is 30 to 50%, red is under 30%.</p>

      {editing && <CostEditor onClose={() => setEditing(false)} onSaved={load} />}
    </>
  );
}