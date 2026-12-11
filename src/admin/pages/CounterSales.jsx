import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Download } from "lucide-react";
import { api } from "../api";
import { useToast } from "../Toast";
import Modal from "../components/Modal";
import DateRange from "../components/DateRange";
import { inr, today, rangeFor } from "../format";
import { downloadCsv } from "../csv";

const MODES = ["cash", "upi", "card", "other"];
const blank = () => ({ id: null, sale_date: today(), product_id: "", item_name: "", quantity: "1", unit_price: "", payment_mode: "cash", customer_name: "", note: "" });

export default function CounterSales() {
  const toast = useToast();
  const [range, setRange] = useState(rangeFor("today"));
  const [mode, setMode] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, count: 0, by_mode: [] });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [from, to] = range;

  useEffect(() => { api("/admin/products?status=active").then((r) => setProducts(r.data)).catch(() => {}); }, []);

  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams({ from, to });
    if (mode) qs.set("payment_mode", mode);
    if (search) qs.set("search", search);
    api(`/admin/counter-sales?${qs}`)
      .then((r) => { setRows(r.data); setMeta(r.meta); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [from, to, mode, search, toast]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const pickProduct = (e) => {
    const p = products.find((x) => String(x.id) === e.target.value);
    setForm({
      ...form, product_id: e.target.value,
      item_name: p ? p.name : form.item_name,
      unit_price: p && (p.discount_price || p.price) ? String(p.discount_price || p.price) : form.unit_price,
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const { id, ...body } = form;
      await api(id ? `/admin/counter-sales/${id}` : "/admin/counter-sales", { method: id ? "PUT" : "POST", body });
      toast.success(id ? "Sale updated" : "Sale recorded");
      setForm(null);
      load();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally { setBusy(false); }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete this sale of "${r.item_name}"?`)) return;
    try {
      await api(`/admin/counter-sales/${r.id}`, { method: "DELETE" });
      toast.success("Sale deleted");
      load();
    } catch (e) { toast.error(e.message); }
  };

  const exportCsv = () => downloadCsv(`counter_sales_${from}_to_${to}.csv`, [
    ["Date", "Item", "Quantity", "Price", "Total", "Payment", "Customer", "Note"],
    ...rows.map((r) => [r.sale_date, r.item_name, r.quantity, r.unit_price, r.total_amount, r.payment_mode, r.customer_name, r.note]),
    ["", "", "", "Total", meta.total, "", "", ""],
  ]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const Err = ({ k }) => (errors[k] ? <small className="adm-err">{errors[k]}</small> : null);
  const lineTotal = form ? (Number(form.quantity) || 0) * (Number(form.unit_price) || 0) : 0;

  return (
    <>
      <div className="adm-toolbar">
        <DateRange from={from} to={to} onChange={(a, b) => setRange([a, b])} />
        <div className="adm-filters" style={{ flex: "0 0 auto" }}>
          <button className="adm-btn inline outline" onClick={exportCsv} disabled={!rows.length}><Download size={16} /> CSV</button>
          <button className="adm-btn inline" onClick={() => { setForm(blank()); setErrors({}); }}><Plus size={16} /> Record sale</button>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-filters">
          <input className="plain" placeholder="Search item or customer" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="plain" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="">All payment modes</option>
            {MODES.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat good"><span>Counter sales</span><b>{inr(meta.total)}</b><small>{meta.count} entries</small></div>
        <div className="adm-stat"><span>By payment mode</span>
          <div className="adm-pills">
            {meta.by_mode.length ? meta.by_mode.map((m) => <span key={m.mode} className="adm-pill">{m.mode.toUpperCase()}: {inr(m.total)}</span>)
              : <small>No sales in this period</small>}
          </div>
        </div>
      </div>

      <div className="adm-card adm-tablewrap">
        {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
          <table className="adm-table">
            <thead><tr><th>Date</th><th>Item</th><th>Qty</th><th className="num">Price</th><th className="num">Total</th><th>Payment</th><th>Customer</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.sale_date}</td><td><b>{r.item_name}</b></td><td>{r.quantity}</td>
                  <td className="num">{inr(r.unit_price)}</td><td className="num"><b>{inr(r.total_amount)}</b></td>
                  <td><span className="adm-badge">{r.payment_mode}</span></td><td>{r.customer_name || "-"}</td>
                  <td className="adm-actions">
                    <button className="adm-iconbtn" onClick={() => { setErrors({}); setForm({ ...r, product_id: r.product_id || "", quantity: String(r.quantity), unit_price: String(r.unit_price), customer_name: r.customer_name || "", note: r.note || "" }); }} aria-label="Edit"><Pencil size={16} /></button>
                    <button className="adm-iconbtn danger" onClick={() => remove(r)} aria-label="Delete"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="8" className="adm-none">No counter sales in this period</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <Modal title={form.id ? "Edit sale" : "Record a counter sale"} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <div className="adm-field"><label>Date *</label>
              <input className="plain" type="date" value={form.sale_date} onChange={set("sale_date")} /><Err k="sale_date" /></div>
            <div className="adm-field"><label>Product from your menu (optional)</label>
              <select className="plain" value={form.product_id} onChange={pickProduct}>
                <option value="">Not in the list / type below</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select><Err k="product_id" /></div>
            <div className="adm-field"><label>Item name *</label>
              <input className="plain" value={form.item_name} onChange={set("item_name")} placeholder="e.g. Chocolate pastry" /><Err k="item_name" /></div>
            <div className="adm-grid2">
              <div className="adm-field"><label>Quantity *</label>
                <input className="plain" type="number" min="1" value={form.quantity} onChange={set("quantity")} /><Err k="quantity" /></div>
              <div className="adm-field"><label>Price per item (₹) *</label>
                <input className="plain" type="number" min="0" step="0.01" value={form.unit_price} onChange={set("unit_price")} /><Err k="unit_price" />
                <small className="adm-hint">For a cake sold by weight, enter the price for the weight sold.</small></div>
            </div>
            <div className="adm-grid2">
              <div className="adm-field"><label>Payment mode</label>
                <select className="plain" value={form.payment_mode} onChange={set("payment_mode")}>{MODES.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}</select><Err k="payment_mode" /></div>
              <div className="adm-field"><label>Customer name</label>
                <input className="plain" value={form.customer_name} onChange={set("customer_name")} /><Err k="customer_name" /></div>
            </div>
            <div className="adm-field"><label>Note</label>
              <input className="plain" value={form.note} onChange={set("note")} /><Err k="note" /></div>
            <p className="adm-total-line">Total: <b>{inr(lineTotal)}</b></p>
            <button className="adm-btn" disabled={busy}>{busy ? "Saving..." : "Save sale"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}