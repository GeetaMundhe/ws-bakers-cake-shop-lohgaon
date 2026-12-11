import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Download, CheckCircle2 } from "lucide-react";
import { api } from "../api";
import { useToast } from "../Toast";
import Modal from "../components/Modal";
import DateRange from "../components/DateRange";
import { inr, today, rangeFor } from "../format";
import { downloadCsv } from "../csv";

const UNITS = ["kg", "g", "litre", "ml", "pcs", "box", "packet", "dozen"];
const blank = () => ({
  id: null, purchase_date: today(), item_name: "", category: "Ingredients", supplier_name: "",
  bill_no: "", quantity: "1", unit: "kg", total_amount: "", paid_amount: "", note: "",
});

export default function Purchases() {
  const toast = useToast();
  const [range, setRange] = useState(rangeFor("month"));
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, paid: 0, due: 0, categories: [] });
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [from, to] = range;

  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams({ from, to });
    if (category) qs.set("category", category);
    if (search) qs.set("search", search);
    if (dueOnly) qs.set("due_only", "1");
    api(`/admin/purchases?${qs}`)
      .then((r) => { setRows(r.data); setMeta(r.meta); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [from, to, category, search, dueOnly, toast]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const loadSuppliers = useCallback(() => { api("/admin/purchases/suppliers").then((r) => setSuppliers(r.data)).catch(() => {}); }, []);
  useEffect(() => { loadSuppliers(); }, [loadSuppliers]);

  const openEdit = (r) => {
    setErrors({});
    setForm({
      id: r.id, purchase_date: r.purchase_date, item_name: r.item_name, category: r.category,
      supplier_name: r.supplier_name || "", bill_no: r.bill_no || "", quantity: String(r.quantity), unit: r.unit,
      total_amount: String(r.total_amount), paid_amount: String(r.paid_amount), note: r.note || "",
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const { id, ...body } = form;
      await api(id ? `/admin/purchases/${id}` : "/admin/purchases", { method: id ? "PUT" : "POST", body });
      toast.success(id ? "Purchase updated" : "Purchase added");
      setForm(null);
      load();
      loadSuppliers();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally { setBusy(false); }
  };

  const markPaid = async (r) => {
    try {
      await api(`/admin/purchases/${r.id}`, { method: "PATCH" });
      toast.success("Marked as fully paid");
      load();
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete purchase "${r.item_name}"?`)) return;
    try {
      await api(`/admin/purchases/${r.id}`, { method: "DELETE" });
      toast.success("Purchase deleted");
      load();
    } catch (e) { toast.error(e.message); }
  };

  const exportCsv = () => downloadCsv(`purchases_${from}_to_${to}.csv`, [
    ["Date", "Item", "Category", "Supplier", "Bill no", "Quantity", "Unit", "Total", "Paid", "Due"],
    ...rows.map((r) => [r.purchase_date, r.item_name, r.category, r.supplier_name, r.bill_no, r.quantity, r.unit, r.total_amount, r.paid_amount, r.due]),
    ["", "", "", "", "", "", "Totals", meta.total, meta.paid, meta.due],
  ]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const Err = ({ k }) => (errors[k] ? <small className="adm-err">{errors[k]}</small> : null);
  const cats = meta.categories.length ? meta.categories : ["Ingredients"];

  return (
    <>
      <div className="adm-toolbar">
        <DateRange from={from} to={to} onChange={(a, b) => setRange([a, b])} />
        <div className="adm-filters" style={{ flex: "0 0 auto" }}>
          <button className="adm-btn inline outline" onClick={exportCsv} disabled={!rows.length}><Download size={16} /> CSV</button>
          <button className="adm-btn inline" onClick={() => { setForm(blank()); setErrors({}); }}><Plus size={16} /> Add purchase</button>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-filters">
          <input className="plain" placeholder="Search item, supplier or bill no" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="plain" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
          <label className="adm-check" style={{ margin: 0 }}>
            <input type="checkbox" checked={dueOnly} onChange={(e) => setDueOnly(e.target.checked)} /> Unpaid only
          </label>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat"><span>Total purchases</span><b>{inr(meta.total)}</b><small>{rows.length} entries</small></div>
        <div className="adm-stat good"><span>Paid</span><b>{inr(meta.paid)}</b></div>
        <div className={`adm-stat ${meta.due > 0 ? "bad" : ""}`}><span>Still to pay suppliers</span><b>{inr(meta.due)}</b></div>
      </div>

      <div className="adm-card adm-tablewrap">
        {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
          <table className="adm-table">
            <thead><tr><th>Date</th><th>Item</th><th>Supplier</th><th>Qty</th><th className="num">Total</th><th className="num">Paid</th><th className="num">Due</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.purchase_date}</td>
                  <td><b>{r.item_name}</b><br /><small className="adm-muted-cell">{r.category}{r.bill_no ? ` · Bill ${r.bill_no}` : ""}</small></td>
                  <td>{r.supplier_name || "-"}</td>
                  <td>{r.quantity} {r.unit}</td>
                  <td className="num">{inr(r.total_amount)}</td>
                  <td className="num">{inr(r.paid_amount)}</td>
                  <td className="num">{r.due > 0 ? <b className="adm-due">{inr(r.due)}</b> : <span className="adm-ok">Paid</span>}</td>
                  <td className="adm-actions">
                    {r.due > 0 && <button className="adm-iconbtn" onClick={() => markPaid(r)} aria-label="Mark paid" title="Mark as fully paid"><CheckCircle2 size={16} /></button>}
                    <button className="adm-iconbtn" onClick={() => openEdit(r)} aria-label="Edit"><Pencil size={16} /></button>
                    <button className="adm-iconbtn danger" onClick={() => remove(r)} aria-label="Delete"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="8" className="adm-none">No purchases in this period</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <Modal title={form.id ? "Edit purchase" : "Add purchase"} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <div className="adm-grid2">
              <div className="adm-field"><label>Date *</label>
                <input className="plain" type="date" value={form.purchase_date} onChange={set("purchase_date")} /><Err k="purchase_date" /></div>
              <div className="adm-field"><label>Category *</label>
                <select className="plain" value={form.category} onChange={set("category")}>{cats.map((c) => <option key={c}>{c}</option>)}</select><Err k="category" /></div>
            </div>
            <div className="adm-field"><label>Item *</label>
              <input className="plain" value={form.item_name} onChange={set("item_name")} placeholder="e.g. Maida, Cream, Cake boxes" /><Err k="item_name" /></div>
            <div className="adm-grid2">
              <div className="adm-field"><label>Supplier</label>
                <input className="plain" list="supplier-list" value={form.supplier_name} onChange={set("supplier_name")} />
                <datalist id="supplier-list">{suppliers.map((s) => <option key={s} value={s} />)}</datalist><Err k="supplier_name" /></div>
              <div className="adm-field"><label>Bill no</label>
                <input className="plain" value={form.bill_no} onChange={set("bill_no")} /><Err k="bill_no" /></div>
            </div>
            <div className="adm-grid2">
              <div className="adm-field"><label>Quantity *</label>
                <input className="plain" type="number" min="0" step="0.01" value={form.quantity} onChange={set("quantity")} /><Err k="quantity" /></div>
              <div className="adm-field"><label>Unit *</label>
                <input className="plain" list="unit-list" value={form.unit} onChange={set("unit")} />
                <datalist id="unit-list">{UNITS.map((u) => <option key={u} value={u} />)}</datalist><Err k="unit" /></div>
            </div>
            <div className="adm-grid2">
              <div className="adm-field"><label>Total amount (₹) *</label>
                <input className="plain" type="number" min="0" step="0.01" value={form.total_amount} onChange={set("total_amount")} /><Err k="total_amount" /></div>
              <div className="adm-field"><label>Paid so far (₹)</label>
                <input className="plain" type="number" min="0" step="0.01" value={form.paid_amount} onChange={set("paid_amount")} placeholder="0" /><Err k="paid_amount" /></div>
            </div>
            <div className="adm-field"><label>Note</label>
              <input className="plain" value={form.note} onChange={set("note")} /><Err k="note" /></div>
            <button className="adm-btn" disabled={busy}>{busy ? "Saving..." : "Save purchase"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}