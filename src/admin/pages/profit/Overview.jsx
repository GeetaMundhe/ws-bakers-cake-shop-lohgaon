import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { ResponsiveContainer, ComposedChart, BarChart, Bar, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, Cell } from "recharts";
import { api } from "../../api";
import { useToast } from "../../Toast";
import { inr } from "../../format";
import { downloadCsv } from "../../csv";
import Delta from "./Delta";

const dateText = (s) => new Date(s + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const short = (v) => (v >= 1000 ? `${v / 1000}k` : v);

export default function Overview({ from, to }) {
  const toast = useToast();
  const [d, setD] = useState(null);
  const [x, setX] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([
      api(`/admin/reports/profit-loss?from=${from}&to=${to}`),
      api(`/admin/reports/extra?from=${from}&to=${to}`),
    ])
      .then(([a, b]) => { if (live) { setD(a.data); setX(b.data); } })
      .catch((e) => toast.error(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [from, to, toast]);

  if (loading && !d) return <div className="adm-center" style={{ padding: 60 }}><div className="adm-spinner" /></div>;
  if (!d || !x) return null;

  const sales = d.sales.total, costs = d.costs.total, profit = d.profit;
  const purchases = d.costs.purchases.total, expenses = d.costs.expenses.total;
  const days = x.range.days, prev = x.previous;
  const foodPct = sales > 0 ? (purchases / sales) * 100 : null;
  const expPct = sales > 0 ? (expenses / sales) * 100 : null;
  const keep = sales > 0 && purchases < sales ? 1 - purchases / sales : null;       // what is left of each ₹1 after ingredients
  const breakEven = keep ? expenses / days / keep : null;
  const aov = x.orders.delivered_count > 0 ? x.orders.delivered_total / x.orders.delivered_count : null;
  const topDay = x.weekday.reduce((m, w) => (w.sales > (m?.sales || 0) ? w : m), null);
  const label = (k) => (d.granularity === "day" ? k.slice(8) : new Date(k + "-01").toLocaleString("en-IN", { month: "short", year: "2-digit" }));

  const exportCsv = () => downloadCsv(`profit_overview_${from}_to_${to}.csv`, [
    ["Profit & Loss overview", `${from} to ${to}`], ["Previous period", `${prev.from} to ${prev.to}`], [],
    ["", "This period", "Previous period"],
    ["Sales", sales, prev.sales], ["Costs", costs, prev.costs], ["Profit / (Loss)", profit, prev.profit], [],
    ["Online sales (delivered)", d.sales.online.total], ["Counter sales", d.sales.counter.total],
    ["Purchases", purchases], ["Expenses", expenses], [],
    ["Average sales per day", +(sales / days).toFixed(2)], ["Break-even sales per day", breakEven ? +breakEven.toFixed(2) : ""],
    ["Ingredient cost % of sales", foodPct !== null ? +foodPct.toFixed(1) : ""], ["Expenses % of sales", expPct !== null ? +expPct.toFixed(1) : ""],
    ["Orders delivered", x.orders.delivered_count], ["Average order value", aov ? +aov.toFixed(2) : ""],
    ["Orders cancelled", x.orders.cancelled_count], ["Cancelled value", x.orders.cancelled_total],
    ["New customers", x.customers.new], ["Repeat customers", x.customers.repeat],
    ["Delivered orders not paid yet", x.unpaid.total], ["Owed to suppliers (all time)", x.supplier_dues_total], [],
    ["Weekday", "Sales", "Orders"], ...x.weekday.map((w) => [w.day, w.sales, w.count]), [],
    [d.granularity === "day" ? "Date" : "Month", "Sales", "Costs", "Profit"], ...d.series.map((s) => [s.label, s.sales, s.costs, s.profit]),
  ]);

  return (
    <>
      <div className="adm-toolbar">
        <p className="adm-muted" style={{ margin: 0 }}>Compared with {dateText(prev.from)} to {dateText(prev.to)}</p>
        <button className="adm-btn inline outline" onClick={exportCsv}><Download size={16} /> Export CSV</button>
      </div>

      <div className="adm-stats">
        <div className="adm-stat"><span>Total sales</span><b>{inr(sales)}</b>
          <small>Online {inr(d.sales.online.total)} · Counter {inr(d.sales.counter.total)}</small>
          <Delta cur={sales} prev={prev.sales} /></div>
        <div className="adm-stat"><span>Total costs</span><b>{inr(costs)}</b>
          <small>Purchases {inr(purchases)} · Expenses {inr(expenses)}</small>
          <Delta cur={costs} prev={prev.costs} goodWhenUp={false} /></div>
        <div className={`adm-stat ${profit >= 0 ? "good" : "bad"}`}><span>{profit >= 0 ? "Profit" : "Loss"}</span>
          <b>{inr(Math.abs(profit))}</b><small>{d.margin === null ? "No sales yet" : `${d.margin}% of sales`}</small>
          <Delta cur={profit} prev={prev.profit} /></div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat sm"><span>Average sales per day</span><b>{inr(sales / days)}</b><small>over {days} days</small></div>
        <div className="adm-stat sm"><span>Break-even sales per day</span><b>{breakEven ? inr(breakEven) : "-"}</b>
          <small>{breakEven ? `You sold ${inr(sales / days)} per day on average` : "Needs sales and purchases data"}</small></div>
        <div className="adm-stat sm"><span>Ingredient cost</span><b>{foodPct !== null ? `${foodPct.toFixed(1)}%` : "-"}</b><small>of sales spent on purchases</small></div>
        <div className="adm-stat sm"><span>Expenses</span><b>{expPct !== null ? `${expPct.toFixed(1)}%` : "-"}</b><small>of sales (rent, salary...)</small></div>
        <div className="adm-stat sm"><span>Average order value</span><b>{aov ? inr(aov) : "-"}</b><small>{x.orders.delivered_count} online orders delivered</small></div>
        <div className="adm-stat sm"><span>Best day</span><b>{x.best_day ? inr(x.best_day.total) : "-"}</b><small>{x.best_day ? dateText(x.best_day.date) : "No sales yet"}</small></div>
      </div>

      <div className="adm-stats">
        <div className={`adm-stat sm ${x.unpaid.all_time_total > 0 ? "bad" : ""}`}><span>Delivered but not paid yet</span><b>{inr(x.unpaid.all_time_total)}</b>
          <small>{x.unpaid.all_time_count} orders (all time). {inr(x.unpaid.total)} in this period</small></div>
        <div className={`adm-stat sm ${x.supplier_dues_total > 0 ? "bad" : ""}`}><span>Owed to suppliers</span><b>{inr(x.supplier_dues_total)}</b><small>all unpaid bills, any date</small></div>
        <div className="adm-stat sm"><span>Cancelled orders</span><b>{x.orders.cancelled_count}</b><small>{inr(x.orders.cancelled_total)} of orders lost</small></div>
        <div className="adm-stat sm"><span>Customers</span><b>{x.customers.new} new</b><small>{x.customers.repeat} ordered more than once</small></div>
      </div>

      <div className="adm-card">
        <h4 className="adm-h4">Sales vs costs ({d.granularity === "day" ? "per day" : "per month"})</h4>
        <div className="adm-chartbox">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={d.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
              <XAxis dataKey="label" tickFormatter={label} fontSize={12} />
              <YAxis fontSize={12} tickFormatter={short} />
              <Tooltip labelFormatter={label} formatter={(v) => inr(v)} />
              <Legend />
              <Bar dataKey="sales" name="Sales" fill="#4f9d69" radius={[4, 4, 0, 0]} />
              <Bar dataKey="costs" name="Costs" fill="#c98a4b" radius={[4, 4, 0, 0]} />
              <Line dataKey="profit" name="Profit" stroke="#4a2f20" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="adm-split">
        <div className="adm-card">
          <h4 className="adm-h4">Sales by weekday</h4>
          <div className="adm-chartbox" style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={x.weekday}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} tickFormatter={short} />
                <Tooltip formatter={(v) => inr(v)} />
                <Bar dataKey="sales" name="Sales" radius={[4, 4, 0, 0]}>
                  {x.weekday.map((w) => <Cell key={w.day} fill={topDay && w.day === topDay.day ? "#4f9d69" : "#d8c3a5"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="adm-muted" style={{ margin: "8px 0 0" }}>
            {topDay ? `${topDay.day} is your strongest day. Plan extra stock for it.` : "Sales by weekday will appear here."}
          </p>
        </div>

        <div className="adm-card">
          <h4 className="adm-h4">Money in</h4>
          <table className="adm-mini"><tbody>
            <tr><td>Online orders delivered ({d.sales.online.count})</td><td>{inr(d.sales.online.total)}</td></tr>
            {x.online_by_payment.map((p) => <tr key={p.status} className="sub"><td>&nbsp;&nbsp;of which {p.status} ({p.c})</td><td>{inr(p.t)}</td></tr>)}
            <tr><td>Counter sales ({d.sales.counter.count})</td><td>{inr(d.sales.counter.total)}</td></tr>
            {x.counter_by_mode.map((m) => <tr key={m.mode} className="sub"><td>&nbsp;&nbsp;{m.mode.toUpperCase()} ({m.c})</td><td>{inr(m.t)}</td></tr>)}
            <tr><td><b>Total sales</b></td><td>{inr(sales)}</td></tr>
          </tbody></table>
          <h4 className="adm-h4" style={{ marginTop: 20 }}>Money out</h4>
          <table className="adm-mini"><tbody>
            <tr><td>Purchases ({d.costs.purchases.count})</td><td>{inr(purchases)}</td></tr>
            <tr><td>Expenses ({d.costs.expenses.count})</td><td>{inr(expenses)}</td></tr>
            <tr><td><b>Total costs</b></td><td>{inr(costs)}</td></tr>
          </tbody></table>
        </div>
      </div>

      <p className="adm-note"><b>How it is calculated:</b> Profit = Sales − Purchases − Expenses. Online sales count orders marked <i>Delivered</i> (by delivery date). Break-even per day = daily expenses ÷ (1 − ingredient cost % of sales). Wastage is already part of your purchases, so it is not subtracted again.</p>
    </>
  );
}