import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Download } from "lucide-react";
import { api } from "../api";
import { useToast } from "../Toast";
import Modal from "../components/Modal";
import DateRange from "../components/DateRange";
import { inr, today, rangeFor } from "../format";
import { downloadCsv } from "../csv";

const blank = () => ({ id: null, title: "", category: "Other", amount: "", expense_date: today(), note: "" });

export default function Expenses() {
  const toast = useToast();
  const [range, setRange] = useState(rangeFor("month"));
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, by_category: [], categories: [] });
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
    api(`/admin/expenses?${qs}`)
      .then((r) => { setRows(r.data); setMeta(r.meta); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [from, to, category, search, toast]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const { id, ...body } = form;
      await api(id ? `/admin/expenses/${id}` : "/admin/expenses", { method: id ? "PUT" : "POST", body });
      toast.success(id ? "Expense updated" : "Expense added");
      setForm(null);
      load();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally { setBusy(false); }
  };

  const remove = async (x) => {
    if (!window.confirm(`Delete "${x.title}"?`)) return;
    try {
      await api(`/admin/expenses/${x.id}`, { method: "DELETE" });
      toast.success("Expense deleted");
      load();
    } catch (e) { toast.error(e.message); }
  };

  const exportCsv = () => downloadCsv(`expenses_${from}_to_${to}.csv`, [
    ["Date", "Title", "Category", "Amount", "Note"],
    ...rows.map((r) => [r.expense_date, r.title, r.category, r.amount, r.note]),
    ["", "", "Total", meta.total, ""],
  ]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const Err = ({ k }) => (errors[k] ? <small className="adm-err">{errors[k]}</small> : null);
  const cats = meta.categories.length ? meta.categories : ["Other"];

  return (
    <>
      <div className="adm-toolbar">
        <DateRange from={from} to={to} onChange={(a, b) => setRange([a, b])} />
        <div className="adm-filters" style={{ flex: "0 0 auto" }}>
          <button className="adm-btn inline outline" onClick={exportCsv} disabled={!rows.length}><Download size={16} /> CSV</button>
          <button className="adm-btn inline" onClick={() => { setForm(blank()); setErrors({}); }}><Plus size={16} /> Add expense</button>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-filters">
          <input className="plain" placeholder="Search title or note" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="plain" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat bad"><span>Total expenses</span><b>{inr(meta.total)}</b><small>{rows.length} entries</small></div>
        <div className="adm-stat">
          <span>By category</span>
          <div className="adm-pills">
            {meta.by_category.length ? meta.by_category.map((c) => <span key={c.category} className="adm-pill">{c.category}: {inr(c.total)}</span>)
              : <small>No expenses in this period</small>}
          </div>
        </div>
      </div>

      <div className="adm-card adm-tablewrap">
        {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
          <table className="adm-table">
            <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Note</th><th className="num">Amount</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.expense_date}</td><td><b>{r.title}</b></td><td>{r.category}</td>
                  <td className="adm-muted-cell">{r.note}</td><td className="num"><b>{inr(r.amount)}</b></td>
                  <td className="adm-actions">
                    <button className="adm-iconbtn" onClick={() => { setForm({ ...r, amount: String(r.amount), note: r.note || "" }); setErrors({}); }} aria-label="Edit"><Pencil size={16} /></button>
                    <button className="adm-iconbtn danger" onClick={() => remove(r)} aria-label="Delete"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="6" className="adm-none">No expenses in this period</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <Modal title={form.id ? "Edit expense" : "Add expense"} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <div className="adm-field"><label>Title *</label>
              <input className="plain" value={form.title} onChange={set("title")} placeholder="e.g. Shop rent for December" /><Err k="title" /></div>
            <div className="adm-grid2">
              <div className="adm-field"><label>Category *</label>
                <select className="plain" value={form.category} onChange={set("category")}>{cats.map((c) => <option key={c}>{c}</option>)}</select><Err k="category" /></div>
              <div className="adm-field"><label>Amount (₹) *</label>
                <input className="plain" type="number" min="0" step="0.01" value={form.amount} onChange={set("amount")} /><Err k="amount" /></div>
            </div>
            <div className="adm-field"><label>Date *</label>
              <input className="plain" type="date" value={form.expense_date} onChange={set("expense_date")} /><Err k="expense_date" /></div>
            <div className="adm-field"><label>Note</label>
              <input className="plain" value={form.note} onChange={set("note")} /><Err k="note" /></div>
            <button className="adm-btn" disabled={busy}>{busy ? "Saving..." : "Save expense"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}