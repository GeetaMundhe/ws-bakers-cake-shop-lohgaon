import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Star, Search } from "lucide-react";
import { api } from "../api";
import { useToast } from "../Toast";

const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

export default function Products() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ search: "", category_id: "", type: "", status: "" });

  useEffect(() => {
    api("/admin/categories").then((r) => setCats(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
      api(`/admin/products${qs ? "?" + qs : ""}`)
        .then((r) => setRows(r.data))
        .catch((e) => toast.error(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [f, toast]);

  const patch = async (p, body) => {
    try {
      const r = await api(`/admin/products/${p.id}`, { method: "PATCH", body });
      setRows((rs) => rs.map((x) => (x.id === p.id ? r.data : x)));
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? Its images will be deleted too.`)) return;
    try {
      await api(`/admin/products/${p.id}`, { method: "DELETE" });
      setRows((rs) => rs.filter((x) => x.id !== p.id));
      toast.success("Product deleted");
    } catch (e) { toast.error(e.message); }
  };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <div className="adm-toolbar">
        <div className="adm-filters">
          <div className="adm-search"><Search size={16} />
            <input className="plain" placeholder="Search by name" value={f.search} onChange={set("search")} />
          </div>
          <select className="plain" value={f.category_id} onChange={set("category_id")}>
            <option value="">All categories</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="plain" value={f.type} onChange={set("type")}>
            <option value="">All types</option><option value="cake">Cakes</option>
            <option value="gift">Gifts</option><option value="other">Other</option>
          </select>
          <select className="plain" value={f.status} onChange={set("status")}>
            <option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </div>
        <Link to="/admin/products/new" className="adm-btn inline"><Plus size={16} /> Add product</Link>
      </div>

      <div className="adm-card adm-tablewrap">
        {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
          <table className="adm-table">
            <thead><tr><th>Image</th><th>Name</th><th>Category</th><th>Type</th><th>Price</th><th>In stock</th><th>Featured</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.images[0] ? <img className="adm-thumb" src={p.images[0].url} alt="" /> : <div className="adm-thumb ph">🎂</div>}</td>
                  <td><b>{p.name}</b></td>
                  <td>{p.category_name}</td>
                  <td><span className={`adm-badge ${p.product_type}`}>{p.product_type}</span></td>
                  <td>
                    {p.price === 0 ? <span className="adm-muted">On request</span> : p.discount_price
                      ? <><b>{inr(p.discount_price)}</b> <s className="adm-old">{inr(p.price)}</s></> : <b>{inr(p.price)}</b>}
                  </td>
                  <td><button className={`adm-switch ${p.is_available ? "on" : ""}`} onClick={() => patch(p, { is_available: p.is_available ? 0 : 1 })} aria-label="Toggle stock"><i /></button></td>
                  <td>
                    <button className={`adm-iconbtn star ${p.is_featured ? "on" : ""}`} onClick={() => patch(p, { is_featured: p.is_featured ? 0 : 1 })} aria-label="Toggle featured">
                      <Star size={17} fill={p.is_featured ? "currentColor" : "none"} />
                    </button>
                  </td>
                  <td>
                    <select className="plain small" value={p.status} onChange={(e) => patch(p, { status: e.target.value })}>
                      <option value="active">Active</option><option value="inactive">Inactive</option>
                    </select>
                  </td>
                  <td className="adm-actions">
                    <Link className="adm-iconbtn" to={`/admin/products/${p.id}`} aria-label="Edit"><Pencil size={16} /></Link>
                    <button className="adm-iconbtn danger" onClick={() => remove(p)} aria-label="Delete"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="9" className="adm-none">No products found</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}