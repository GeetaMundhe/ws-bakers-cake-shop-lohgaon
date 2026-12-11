import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, X } from "lucide-react";
import { api } from "../api";
import { useToast } from "../Toast";

const blank = {
  name: "", category_id: "", product_type: "cake", price: "", discount_price: "", base_kg: "0.5",
  tag: "", description: "", is_featured: false, is_available: true, status: "active",
};

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const nav = useNavigate();
  const toast = useToast();

  const [f, setF] = useState(blank);
  const [cats, setCats] = useState([]);
  const [existing, setExisting] = useState([]);
  const [remove, setRemove] = useState([]);
  const [primary, setPrimary] = useState(0);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const jobs = [api("/admin/categories").then((r) => setCats(r.data))];
    if (editing) {
      jobs.push(api(`/admin/products/${id}`).then((r) => {
        const p = r.data;
        setF({
          name: p.name, category_id: String(p.category_id), product_type: p.product_type,
          price: String(p.price), discount_price: p.discount_price ?? "", base_kg: String(p.base_kg),
          tag: p.tag || "", description: p.description || "", is_featured: !!p.is_featured,
          is_available: !!p.is_available, status: p.status,
        });
        setExisting(p.images);
        setPrimary(p.images.find((i) => i.is_primary)?.id || 0);
      }));
    }
    Promise.all(jobs).catch((e) => toast.error(e.message)).finally(() => setLoading(false));
  }, [id, editing, toast]);

  const previews = useMemo(() => files.map((x) => URL.createObjectURL(x)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const keptCount = existing.filter((i) => !remove.includes(i.id)).length;

  const addFiles = (e) => {
    const picked = Array.from(e.target.files);
    if (keptCount + files.length + picked.length > 8) { toast.error("A product can have at most 8 images"); return; }
    setFiles([...files, ...picked]);
    e.target.value = "";
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, typeof v === "boolean" ? (v ? 1 : 0) : v));
    files.forEach((x) => fd.append("images[]", x));
    remove.forEach((r) => fd.append("remove_images[]", r));
    if (primary) fd.append("primary_image_id", primary);
    try {
      await api(editing ? `/admin/products/${id}` : "/admin/products", { method: editing ? "PUT" : "POST", formData: fd });
      toast.success(editing ? "Product updated" : "Product added");
      nav("/admin/products");
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
      setBusy(false);
    }
  };

  if (loading) return <div className="adm-center" style={{ padding: 60 }}><div className="adm-spinner" /></div>;

  const Err = ({ k }) => (errors[k] ? <small className="adm-err">{errors[k]}</small> : null);

  return (
    <form onSubmit={submit}>
      <div className="adm-toolbar">
        <Link to="/admin/products" className="adm-back-link"><ArrowLeft size={16} /> Back to products</Link>
        <button className="adm-btn inline" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Add product"}</button>
      </div>

      <div className="adm-form-layout">
        <div className="adm-card">
          <div className="adm-field"><label>Name *</label>
            <input className="plain" value={f.name} onChange={set("name")} placeholder="e.g. Black Forest Cake" /><Err k="name" /></div>
          <div className="adm-grid2">
            <div className="adm-field"><label>Category *</label>
              <select className="plain" value={f.category_id} onChange={set("category_id")}>
                <option value="">Select category</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select><Err k="category_id" /></div>
            <div className="adm-field"><label>Type</label>
              <select className="plain" value={f.product_type} onChange={set("product_type")}>
                <option value="cake">Cake</option><option value="gift">Gift</option><option value="other">Other (pastry, snack, drink)</option>
              </select><Err k="product_type" /></div>
          </div>
          <div className="adm-grid2">
            <div className="adm-field"><label>Price (₹) *</label>
              <input className="plain" type="number" min="0" step="0.01" value={f.price} onChange={set("price")} />
              <small className="adm-hint">For cakes: the price for the base weight below. Enter 0 for "Price on request".</small><Err k="price" /></div>
            <div className="adm-field"><label>Discounted price (₹)</label>
              <input className="plain" type="number" min="0" step="0.01" value={f.discount_price} onChange={set("discount_price")} />
              <small className="adm-hint">Optional. Customers pay this and see the price struck through.</small><Err k="discount_price" /></div>
          </div>
          <div className="adm-grid2">
            <div className="adm-field"><label>Base weight (kg)</label>
              <input className="plain" type="number" min="0.1" step="0.1" value={f.base_kg} onChange={set("base_kg")} />
              <small className="adm-hint">The weight the price above is for (0.5 = half kg).</small><Err k="base_kg" /></div>
            <div className="adm-field"><label>Tag</label>
              <input className="plain" value={f.tag} onChange={set("tag")} placeholder="New, Best Seller..." /><Err k="tag" /></div>
          </div>
          <div className="adm-field"><label>Description</label>
            <textarea className="plain" rows="4" value={f.description} onChange={set("description")} /></div>
        </div>

        <div>
          <div className="adm-card">
            <h4 className="adm-h4">Visibility</h4>
            <div className="adm-field"><label>Status</label>
              <select className="plain" value={f.status} onChange={set("status")}>
                <option value="active">Active (shown on website)</option><option value="inactive">Inactive (hidden)</option>
              </select></div>
            <label className="adm-check"><input type="checkbox" checked={f.is_available} onChange={set("is_available")} /> Available (untick = Out of stock)</label>
            <label className="adm-check"><input type="checkbox" checked={f.is_featured} onChange={set("is_featured")} /> Featured (shown first)</label>
          </div>

          <div className="adm-card" style={{ marginTop: 18 }}>
            <h4 className="adm-h4">Images <small>({keptCount + files.length}/8)</small></h4>
            <div className="adm-imgs">
              {existing.map((i) => {
                const gone = remove.includes(i.id);
                return (
                  <div key={i.id} className={`adm-img ${gone ? "gone" : ""}`}>
                    <img src={i.url} alt="" />
                    {!gone && <label className="adm-main"><input type="radio" name="primary" checked={primary === i.id} onChange={() => setPrimary(i.id)} /> Main</label>}
                    <button type="button" className="adm-x" onClick={() => setRemove(gone ? remove.filter((x) => x !== i.id) : [...remove, i.id])}>
                      {gone ? "Undo" : <X size={14} />}
                    </button>
                  </div>
                );
              })}
              {previews.map((src, i) => (
                <div key={src} className="adm-img">
                  <img src={src} alt="" />
                  <span className="adm-main">New</span>
                  <button type="button" className="adm-x" onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={14} /></button>
                </div>
              ))}
            </div>
            <input className="plain" type="file" accept="image/*" multiple onChange={addFiles} />
            <small className="adm-hint">JPG, PNG, WEBP, GIF or AVIF, up to 5 MB each. The first image is the main one unless you pick another.</small>
          </div>
        </div>
      </div>
    </form>
  );
}