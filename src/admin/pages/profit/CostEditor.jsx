import { useEffect, useState } from "react";
import { api } from "../../api";
import { useToast } from "../../Toast";
import Modal from "../../components/Modal";
import { inr } from "../../format";

export default function CostEditor({ onClose, onSaved }) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [vals, setVals] = useState({});
  const [busy, setBusy] = useState(null);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/admin/reports/product-costs")
      .then((r) => { setRows(r.data); setVals(Object.fromEntries(r.data.map((p) => [p.id, p.cost_price ?? ""]))); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [toast]);

  const dirty = (p) => String(vals[p.id] ?? "") !== String(p.cost_price ?? "");

  const save = async (p) => {
    setBusy(p.id);
    try {
      const r = await api(`/admin/reports/product-costs/${p.id}`, { method: "PUT", body: { cost_price: vals[p.id] } });
      setRows((rs) => rs.map((x) => (x.id === p.id ? { ...x, cost_price: r.data.cost_price } : x)));
      setVals((v) => ({ ...v, [p.id]: r.data.cost_price ?? "" }));
      toast.success(`Cost saved for ${p.name}`);
      onSaved();
    } catch (e) { toast.error(e.message); }
    finally { setBusy(null); }
  };

  const list = rows.filter((p) => !onlyMissing || p.cost_price === null);

  return (
    <Modal title="Cost prices" onClose={onClose} size="xl">
      <p className="adm-muted" style={{ marginTop: -6 }}>
        Enter what each item costs <b>you</b> to make: ingredients, packaging, gas. For cakes, enter the cost for the base weight (shown in the list). The report scales it for 1 kg and 2 kg. Leave it empty to remove a cost.
      </p>
      <label className="adm-check" style={{ margin: "0 0 12px" }}>
        <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} /> Show only products without a cost
      </label>

      {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
        <div className="adm-tablewrap" style={{ border: "1px solid var(--line)", borderRadius: 12 }}>
          <table className="adm-table" style={{ minWidth: 640 }}>
            <thead><tr><th>Product</th><th>Sells at</th><th>Your cost (₹)</th><th>Margin</th><th></th></tr></thead>
            <tbody>
              {list.map((p) => {
                const c = vals[p.id] === "" ? null : Number(vals[p.id]);
                const margin = c !== null && p.sell_price > 0 ? ((p.sell_price - c) / p.sell_price) * 100 : null;
                return (
                  <tr key={p.id}>
                    <td><b>{p.name}</b>{p.status === "inactive" && <small className="adm-muted-cell"> (inactive)</small>}</td>
                    <td>{p.sell_price > 0 ? inr(p.sell_price) : "On request"}<br /><small className="adm-muted-cell">{p.type === "cake" ? `per ${p.base_kg} kg` : "each"}</small></td>
                    <td>
                      <input className="plain cost-input" type="number" min="0" step="0.01" value={vals[p.id]}
                        onChange={(e) => setVals({ ...vals, [p.id]: e.target.value })}
                        onKeyDown={(e) => e.key === "Enter" && dirty(p) && save(p)} />
                    </td>
                    <td>{margin === null ? "-" : <b className={margin < 30 ? "adm-due" : margin >= 50 ? "adm-ok" : ""}>{margin.toFixed(0)}%</b>}</td>
                    <td className="adm-actions">
                      <button className="adm-btn inline" disabled={!dirty(p) || busy === p.id} onClick={() => save(p)}>{busy === p.id ? "..." : "Save"}</button>
                    </td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan="5" className="adm-none">{onlyMissing ? "Every product has a cost price" : "No products yet"}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}