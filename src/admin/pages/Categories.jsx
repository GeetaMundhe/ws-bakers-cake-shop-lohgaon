import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useToast } from "../Toast";

const blank = { id: null, name: "", sort_order: 0, is_active: true, image: null };

export default function Categories() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);      // null = modal closed
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api("/admin/categories")
      .then((r) => setRows(r.data))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const open = (c) => { setForm(c ? { ...c, is_active: !!c.is_active } : { ...blank }); setFile(null); setErrors({}); };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("sort_order", form.sort_order || 0);
    fd.append("is_active", form.is_active ? 1 : 0);
    if (file) fd.append("image", file);
    try {
      await api(form.id ? `/admin/categories/${form.id}` : "/admin/categories",
        { method: form.id ? "PUT" : "POST", formData: fd });
      toast.success(form.id ? "Category updated" : "Category added");
      setForm(null);
      load();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (c) => {
    try {
      await api(`/admin/categories/${c.id}`, { method: "PATCH", body: { is_active: c.is_active ? 0 : 1 } });
      load();
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await api(`/admin/categories/${c.id}`, { method: "DELETE" });
      toast.success("Category deleted");
      load();
    } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <div className="adm-toolbar">
        <p className="adm-muted" style={{ margin: 0 }}>{rows.length} categories</p>
        <button className="adm-btn inline" onClick={() => open(null)}><Plus size={16} /> Add category</button>
      </div>

      <div className="adm-card adm-tablewrap">
        {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
          <table className="adm-table">
            <thead><tr><th>Image</th><th>Name</th><th>Products</th><th>Order</th><th>Active</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{c.image ? <img className="adm-thumb" src={c.image} alt="" /> : <div className="adm-thumb ph">🎂</div>}</td>
                  <td><b>{c.name}</b></td>
                  <td>{c.product_count}</td>
                  <td>{c.sort_order}</td>
                  <td>
                    <button className={`adm-switch ${c.is_active ? "on" : ""}`} onClick={() => toggle(c)} aria-label="Toggle active"><i /></button>
                  </td>
                  <td className="adm-actions">
                    <button className="adm-iconbtn" onClick={() => open(c)} aria-label="Edit"><Pencil size={16} /></button>
                    <button className="adm-iconbtn danger" onClick={() => remove(c)} aria-label="Delete"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="6" className="adm-none">No categories yet</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <div className="adm-modal-bg" onClick={() => setForm(null)}>
          <form className="adm-modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <div className="adm-modal-head">
              <h3>{form.id ? "Edit category" : "Add category"}</h3>
              <button type="button" className="adm-iconbtn" onClick={() => setForm(null)}><X size={18} /></button>
            </div>

            <div className="adm-field">
              <label>Name</label>
              <input className="plain" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              {errors.name && <small className="adm-err">{errors.name}</small>}
            </div>
            <div className="adm-field">
              <label>Display order</label>
              <input className="plain" type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Image</label>
              {form.image && !file && <img className="adm-thumb big" src={form.image} alt="" />}
              <input className="plain" type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
            </div>
            <label className="adm-check">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active (visible on website)
            </label>

            <button className="adm-btn" disabled={busy}>{busy ? "Saving..." : "Save category"}</button>
          </form>
        </div>
      )}
    </>
  );
}