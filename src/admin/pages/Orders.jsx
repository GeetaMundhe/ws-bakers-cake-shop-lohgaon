// import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import { Eye, Phone, MessageCircle, Trash2, ChevronLeft, ChevronRight, Search } from "lucide-react";
// import { api } from "../api";
// import { useToast } from "../Toast";
// import Modal from "../components/Modal";
// import { inr, today, ymd, rangeFor } from "../format";

// const STATUSES = [
//   ["new", "New Order"], ["confirmed", "Confirmed"], ["preparing", "Preparing"],
//   ["ready_for_pickup", "Ready for Pickup"], ["out_for_delivery", "Out for Delivery"],
//   ["delivered", "Delivered"], ["cancelled", "Cancelled"],
// ];
// const PAYMENTS = [["pending", "Pending"], ["paid", "Paid"], ["refunded", "Refunded"]];
// const PERIODS = [
//   ["all", "All time"], ["today", "Ordered today"], ["deliv_today", "Delivery today"],
//   ["deliv_tomorrow", "Delivery tomorrow"], ["month", "This month"], ["custom", "Custom range"],
// ];

// const sLabel = (v) => STATUSES.find((s) => s[0] === v)?.[1] || v;
// const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
// const fmtTime = (s) => new Date(s.replace(" ", "T")).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
// const waPhone = (p) => "91" + String(p).replace(/\D/g, "").slice(-10);

// function periodParams(f) {
//   const t = today();
//   const tomorrow = ymd(new Date(Date.now() + 864e5));
//   switch (f.period) {
//     case "today": return { from: t, to: t };
//     case "deliv_today": return { from: t, to: t, date_by: "delivery" };
//     case "deliv_tomorrow": return { from: tomorrow, to: tomorrow, date_by: "delivery" };
//     case "month": { const [a, b] = rangeFor("month"); return { from: a, to: b }; }
//     case "custom": return { ...(f.from && { from: f.from }), ...(f.to && { to: f.to }), ...(f.dateBy === "delivery" && { date_by: "delivery" }) };
//     default: return {};
//   }
// }

// function waMessage(o) {
//   const hi = `Hi ${o.customer_name}, `;
//   const total = o.total_amount > 0 ? ` Total: ${inr(o.total_amount)}.` : "";
//   const when = `${fmtDate(o.delivery_date)}${o.delivery_time ? ` (${o.delivery_time})` : ""}`;
//   return {
//     new: `${hi}we have received your order ${o.order_code} at WS Bakers. We will confirm it shortly.`,
//     confirmed: `${hi}your order ${o.order_code} is confirmed. Delivery on ${when}.${total} Thank you!`,
//     preparing: `${hi}your order ${o.order_code} is being prepared fresh for you.`,
//     ready_for_pickup: `${hi}your order ${o.order_code} is ready for pickup.`,
//     out_for_delivery: `${hi}your order ${o.order_code} is out for delivery and will reach you soon.`,
//     delivered: `${hi}your order ${o.order_code} has been delivered. Thank you for ordering from WS Bakers! We would love your feedback.`,
//     cancelled: `${hi}your order ${o.order_code} has been cancelled. Please message us if you have any questions.`,
//   }[o.order_status];
// }

// export default function Orders() {
//   const toast = useToast();
//   const [f, setF] = useState({ search: "", status: "", payment: "", period: "all", from: "", to: "", dateBy: "created" });
//   const [page, setPage] = useState(1);
//   const [rows, setRows] = useState([]);
//   const [meta, setMeta] = useState({ total: 0, pages: 1, counts: {} });
//   const [loading, setLoading] = useState(true);
//   const [openId, setOpenId] = useState(null);

//   const setFilter = (k, v) => { setF((x) => ({ ...x, [k]: v })); setPage(1); };

//   const query = useMemo(() => {
//     const qs = new URLSearchParams({ page });
//     if (f.search) qs.set("search", f.search);
//     if (f.status) qs.set("status", f.status);
//     if (f.payment) qs.set("payment_status", f.payment);
//     Object.entries(periodParams(f)).forEach(([k, v]) => qs.set(k, v));
//     return qs.toString();
//   }, [f, page]);

//   const fetchOrders = useCallback((silent) => {
//     if (!silent) setLoading(true);
//     api(`/admin/orders?${query}`)
//       .then((r) => { setRows(r.data); setMeta(r.meta); })
//       .catch((e) => toast.error(e.message))
//       .finally(() => setLoading(false));
//   }, [query, toast]);

//   useEffect(() => { const t = setTimeout(() => fetchOrders(false), 250); return () => clearTimeout(t); }, [fetchOrders]);
//   useEffect(() => { const t = setInterval(() => fetchOrders(true), 60000); return () => clearInterval(t); }, [fetchOrders]);   // new orders appear by themselves

//   const quickStatus = async (o, order_status) => {
//     setRows((rs) => rs.map((x) => (x.id === o.id ? { ...x, order_status } : x)));
//     try {
//       await api(`/admin/orders/${o.id}`, { method: "PATCH", body: { order_status } });
//       toast.success(`${o.order_code}: ${sLabel(order_status)}`);
//       fetchOrders(true);
//     } catch (e) { toast.error(e.message); fetchOrders(true); }
//   };

//   const allCount = Object.values(meta.counts).reduce((a, b) => a + b, 0);

//   return (
//     <>
//       <div className="adm-tabs">
//         <button className={!f.status ? "on" : ""} onClick={() => setFilter("status", "")}>All <i>{allCount}</i></button>
//         {STATUSES.map(([v, l]) => (
//           <button key={v} className={f.status === v ? "on" : ""} onClick={() => setFilter("status", v)}>{l} <i>{meta.counts[v] || 0}</i></button>
//         ))}
//       </div>

//       <div className="adm-toolbar">
//         <div className="adm-filters">
//           <div className="adm-search"><Search size={16} />
//             <input className="plain" placeholder="Order ID, name or phone" value={f.search} onChange={(e) => setFilter("search", e.target.value)} />
//           </div>
//           <select className="plain" value={f.payment} onChange={(e) => setFilter("payment", e.target.value)}>
//             <option value="">Any payment status</option>
//             {PAYMENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
//           </select>
//           <select className="plain" value={f.period} onChange={(e) => setFilter("period", e.target.value)}>
//             {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
//           </select>
//           {f.period === "custom" && (
//             <>
//               <input className="plain" type="date" value={f.from} onChange={(e) => setFilter("from", e.target.value)} />
//               <input className="plain" type="date" value={f.to} onChange={(e) => setFilter("to", e.target.value)} />
//               <select className="plain" value={f.dateBy} onChange={(e) => setFilter("dateBy", e.target.value)}>
//                 <option value="created">By order date</option><option value="delivery">By delivery date</option>
//               </select>
//             </>
//           )}
//         </div>
//         <p className="adm-muted" style={{ margin: 0 }}>{meta.total} orders</p>
//       </div>

//       <div className="adm-card adm-tablewrap">
//         {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
//           <table className="adm-table" style={{ minWidth: 980 }}>
//             <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Delivery</th><th className="num">Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
//             <tbody>
//               {rows.map((o) => (
//                 <tr key={o.id}>
//                   <td><b>{o.order_code}</b><br /><small className="adm-muted-cell">{fmtTime(o.created_at)}</small></td>
//                   <td><b>{o.customer_name}</b><br /><small className="adm-muted-cell">{o.phone}</small></td>
//                   <td className="adm-items">{o.items_summary}</td>
//                   <td>{fmtDate(o.delivery_date)}<br /><small className="adm-muted-cell">{o.delivery_time || "Anytime"}</small></td>
//                   <td className="num">{o.total_amount > 0 ? <b>{inr(o.total_amount)}</b> : <span className="adm-due">Set price</span>}</td>
//                   <td><span className={`adm-badge pay-${o.payment_status}`}>{o.payment_status}</span></td>
//                   <td>
//                     <select className={`plain small st-select st-${o.order_status}`} value={o.order_status} onChange={(e) => quickStatus(o, e.target.value)}>
//                       {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
//                     </select>
//                   </td>
//                   <td className="adm-actions">
//                     <button className="adm-iconbtn" onClick={() => setOpenId(o.id)} aria-label="View order" title="View details"><Eye size={16} /></button>
//                   </td>
//                 </tr>
//               ))}
//               {!rows.length && <tr><td colSpan="8" className="adm-none">No orders found</td></tr>}
//             </tbody>
//           </table>
//         )}
//       </div>

//       {meta.pages > 1 && (
//         <div className="adm-pagebar">
//           <button className="adm-iconbtn" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button>
//           <span>Page {meta.page} of {meta.pages}</span>
//           <button className="adm-iconbtn" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button>
//         </div>
//       )}

//       {openId && <OrderDetail id={openId} onClose={() => setOpenId(null)} onChanged={() => fetchOrders(true)} />}
//     </>
//   );
// }

// function OrderDetail({ id, onClose, onChanged }) {
//   const toast = useToast();
//   const closeRef = useRef(onClose);
//   closeRef.current = onClose;
//   const [o, setO] = useState(null);
//   const [total, setTotal] = useState("");
//   const [busy, setBusy] = useState(false);

//   useEffect(() => {
//     api(`/admin/orders/${id}`)
//       .then((r) => { setO(r.data); setTotal(String(r.data.total_amount)); })
//       .catch((e) => { toast.error(e.message); closeRef.current(); });
//   }, [id, toast]);

//   const patch = async (body, message) => {
//     setBusy(true);
//     try {
//       const r = await api(`/admin/orders/${id}`, { method: "PATCH", body });
//       setO(r.data);
//       setTotal(String(r.data.total_amount));
//       toast.success(message);
//       onChanged();
//     } catch (e) { toast.error(e.message); }
//     finally { setBusy(false); }
//   };

//   const remove = async () => {
//     if (!window.confirm(`Delete order ${o.order_code} permanently?`)) return;
//     try {
//       await api(`/admin/orders/${id}`, { method: "DELETE" });
//       toast.success("Order deleted");
//       onChanged();
//       onClose();
//     } catch (e) { toast.error(e.message); }
//   };

//   if (!o) return <Modal title="Order" onClose={onClose} size="xl"><div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div></Modal>;

//   const wa = `https://wa.me/${waPhone(o.phone)}?text=${encodeURIComponent(waMessage(o))}`;

//   return (
//     <Modal title={`Order ${o.order_code}`} onClose={onClose} size="xl">
//       <p className="adm-muted" style={{ margin: "-6px 0 14px" }}>Placed on {fmtTime(o.created_at)}</p>

//       <div className="adm-detail-grid">
//         <div>
//           <h4 className="adm-h4">Customer</h4>
//           <dl className="adm-kv">
//             <dt>Name</dt><dd>{o.customer_name}</dd>
//             <dt>Mobile</dt><dd>{o.phone}</dd>
//             {o.email && <><dt>Email</dt><dd>{o.email}</dd></>}
//           </dl>
//           <h4 className="adm-h4" style={{ marginTop: 16 }}>Delivery</h4>
//           <dl className="adm-kv">
//             <dt>Date</dt><dd>{fmtDate(o.delivery_date)}</dd>
//             <dt>Time</dt><dd>{o.delivery_time || "Anytime"}</dd>
//             <dt>Address</dt><dd>{o.delivery_address}</dd>
//             {o.special_instructions && <><dt>Notes</dt><dd>{o.special_instructions}</dd></>}
//           </dl>
//         </div>

//         <div>
//           <h4 className="adm-h4">Update order</h4>
//           <div className="adm-field"><label>Order status</label>
//             <select className={`plain st-select st-${o.order_status}`} value={o.order_status} disabled={busy}
//               onChange={(e) => patch({ order_status: e.target.value }, `Status: ${sLabel(e.target.value)}`)}>
//               {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
//             </select></div>
//           <div className="adm-field"><label>Payment ({o.payment_method === "cod" ? "cash or UPI on delivery" : o.payment_method})</label>
//             <select className="plain" value={o.payment_status} disabled={busy}
//               onChange={(e) => patch({ payment_status: e.target.value }, `Payment: ${e.target.value}`)}>
//               {PAYMENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
//             </select></div>
//           <div className="adm-field"><label>Final amount (₹)</label>
//             <div className="adm-inline">
//               <input className="plain" type="number" min="0" step="0.01" value={total} onChange={(e) => setTotal(e.target.value)} />
//               <button className="adm-btn inline" disabled={busy || Number(total) === o.total_amount}
//                 onClick={() => patch({ total_amount: total }, "Amount updated")}>Save</button>
//             </div>
//             <small className="adm-hint">Edit this after you confirm the price with the customer. Reports use this amount.</small></div>
//         </div>
//       </div>

//       <h4 className="adm-h4" style={{ marginTop: 18 }}>Items</h4>
//       <div className="adm-tablewrap" style={{ border: "1px solid var(--line)", borderRadius: 12 }}>
//         <table className="adm-table" style={{ minWidth: 480 }}>
//           <thead><tr><th>Item</th><th>Details</th><th className="num">Price</th></tr></thead>
//           <tbody>
//             {o.items.map((i) => (
//               <tr key={i.id}>
//                 <td><b>{i.product_name}</b></td>
//                 <td className="adm-muted-cell">
//                   {i.weight_kg !== null ? `${i.weight_kg} kg` : `Qty ${i.quantity}`}
//                   {i.flavour ? ` · ${i.flavour}` : ""}
//                   {i.message_on_cake ? <><br />Message: “{i.message_on_cake}”</> : null}
//                 </td>
//                 <td className="num">{inr(i.line_total)}</td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>
//       <dl className="adm-kv adm-totals">
//         <dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd>
//         {o.delivery_charge > 0 && <><dt>Delivery charge</dt><dd>{inr(o.delivery_charge)}</dd></>}
//         <dt><b>Total</b></dt><dd><b>{inr(o.total_amount)}</b></dd>
//       </dl>

//       <div className="adm-detail-actions">
//         <a className="adm-btn inline wa" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp customer</a>
//         <a className="adm-btn inline outline" href={`tel:+${waPhone(o.phone)}`}><Phone size={16} /> Call</a>
//         {o.order_status === "cancelled" && (
//           <button className="adm-btn inline outline danger" onClick={remove}><Trash2 size={16} /> Delete order</button>
//         )}
//       </div>
//     </Modal>
//   );
// }


import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, Phone, MessageCircle, Trash2, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { api } from "../api";
import { useToast } from "../Toast";
import Modal from "../components/Modal";
import { inr, today, ymd, rangeFor } from "../format";

const STATUSES = [
  ["new", "New Order"], ["confirmed", "Confirmed"], ["preparing", "Preparing"],
  ["ready_for_pickup", "Ready for Pickup"], ["out_for_delivery", "Out for Delivery"],
  ["delivered", "Delivered"], ["cancelled", "Cancelled"],
];
const PAYMENTS = [["pending", "Pending"], ["paid", "Paid"], ["refunded", "Refunded"]];
const PERIODS = [
  ["all", "All time"], ["today", "Ordered today"], ["deliv_today", "Delivery today"],
  ["deliv_tomorrow", "Delivery tomorrow"], ["month", "This month"], ["custom", "Custom range"],
];

const sLabel = (v) => STATUSES.find((s) => s[0] === v)?.[1] || v;
const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const fmtTime = (s) => new Date(s.replace(" ", "T")).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const waPhone = (p) => "91" + String(p).replace(/\D/g, "").slice(-10);

function periodParams(f) {
  const t = today();
  const tomorrow = ymd(new Date(Date.now() + 864e5));
  switch (f.period) {
    case "today": return { from: t, to: t };
    case "deliv_today": return { from: t, to: t, date_by: "delivery" };
    case "deliv_tomorrow": return { from: tomorrow, to: tomorrow, date_by: "delivery" };
    case "month": { const [a, b] = rangeFor("month"); return { from: a, to: b }; }
    case "custom": return { ...(f.from && { from: f.from }), ...(f.to && { to: f.to }), ...(f.dateBy === "delivery" && { date_by: "delivery" }) };
    default: return {};
  }
}

function waMessage(o) {
  const hi = `Hi ${o.customer_name}, `;
  const total = o.total_amount > 0 ? ` Total: ${inr(o.total_amount)}.` : "";
  const when = `${fmtDate(o.delivery_date)}${o.delivery_time ? ` (${o.delivery_time})` : ""}`;
  return {
    new: `${hi}we have received your order ${o.order_code} at WS Bakers. We will confirm it shortly.`,
    confirmed: `${hi}your order ${o.order_code} is confirmed. Delivery on ${when}.${total} Thank you!`,
    preparing: `${hi}your order ${o.order_code} is being prepared fresh for you.`,
    ready_for_pickup: `${hi}your order ${o.order_code} is ready for pickup.`,
    out_for_delivery: `${hi}your order ${o.order_code} is out for delivery and will reach you soon.`,
    delivered: `${hi}your order ${o.order_code} has been delivered. Thank you for ordering from WS Bakers! We would love your feedback.`,
    cancelled: `${hi}your order ${o.order_code} has been cancelled. Please message us if you have any questions.`,
  }[o.order_status];
}

export default function Orders() {
  const toast = useToast();
  const [f, setF] = useState({ search: "", status: "", payment: "", period: "all", from: "", to: "", dateBy: "created" });
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1, counts: {} });
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);

  const setFilter = (k, v) => { setF((x) => ({ ...x, [k]: v })); setPage(1); };

  const query = useMemo(() => {
    const qs = new URLSearchParams({ page });
    if (f.search) qs.set("search", f.search);
    if (f.status) qs.set("status", f.status);
    if (f.payment) qs.set("payment_status", f.payment);
    Object.entries(periodParams(f)).forEach(([k, v]) => qs.set(k, v));
    return qs.toString();
  }, [f, page]);

  const fetchOrders = useCallback((silent) => {
    if (!silent) setLoading(true);
    api(`/admin/orders?${query}`)
      .then((r) => { setRows(r.data); setMeta(r.meta); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [query, toast]);

  useEffect(() => { const t = setTimeout(() => fetchOrders(false), 250); return () => clearTimeout(t); }, [fetchOrders]);
  useEffect(() => { const t = setInterval(() => fetchOrders(true), 60000); return () => clearInterval(t); }, [fetchOrders]);   // new orders appear by themselves

  const quickStatus = async (o, order_status) => {
    setRows((rs) => rs.map((x) => (x.id === o.id ? { ...x, order_status } : x)));
    try {
      await api(`/admin/orders/${o.id}`, { method: "PATCH", body: { order_status } });
      toast.success(`${o.order_code}: ${sLabel(order_status)}`);
      fetchOrders(true);
    } catch (e) { toast.error(e.message); fetchOrders(true); }
  };

  const allCount = Object.values(meta.counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <div className="adm-tabs">
        <button className={!f.status ? "on" : ""} onClick={() => setFilter("status", "")}>All <i>{allCount}</i></button>
        {STATUSES.map(([v, l]) => (
          <button key={v} className={f.status === v ? "on" : ""} onClick={() => setFilter("status", v)}>{l} <i>{meta.counts[v] || 0}</i></button>
        ))}
      </div>

      <div className="adm-toolbar">
        <div className="adm-filters">
          <div className="adm-search"><Search size={16} />
            <input className="plain" placeholder="Order ID, name or phone" value={f.search} onChange={(e) => setFilter("search", e.target.value)} />
          </div>
          <select className="plain" value={f.payment} onChange={(e) => setFilter("payment", e.target.value)}>
            <option value="">Any payment status</option>
            {PAYMENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select className="plain" value={f.period} onChange={(e) => setFilter("period", e.target.value)}>
            {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          {f.period === "custom" && (
            <>
              <input className="plain" type="date" value={f.from} onChange={(e) => setFilter("from", e.target.value)} />
              <input className="plain" type="date" value={f.to} onChange={(e) => setFilter("to", e.target.value)} />
              <select className="plain" value={f.dateBy} onChange={(e) => setFilter("dateBy", e.target.value)}>
                <option value="created">By order date</option><option value="delivery">By delivery date</option>
              </select>
            </>
          )}
        </div>
        <p className="adm-muted" style={{ margin: 0 }}>{meta.total} orders</p>
      </div>

      <div className="adm-card adm-tablewrap">
        {loading ? <div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div> : (
          <table className="adm-table" style={{ minWidth: 980 }}>
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Delivery</th><th className="num">Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><b>{o.order_code}</b><br /><small className="adm-muted-cell">{fmtTime(o.created_at)}</small></td>
                  <td><b>{o.customer_name}</b><br /><small className="adm-muted-cell">{o.phone}</small></td>
                  <td className="adm-items">{o.items_summary}</td>
                  <td>{fmtDate(o.delivery_date)}<br /><small className="adm-muted-cell">{o.delivery_time || "Anytime"}</small></td>
                  <td className="num">{o.total_amount > 0 ? <b>{inr(o.total_amount)}</b> : <span className="adm-due">Set price</span>}</td>
                  <td><span className={`adm-badge pay-${o.payment_status}`}>{o.payment_status}</span></td>
                  <td>
                    <select className={`plain small st-select st-${o.order_status}`} value={o.order_status} onChange={(e) => quickStatus(o, e.target.value)}>
                      {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td className="adm-actions">
                    <button className="adm-iconbtn" onClick={() => setOpenId(o.id)} aria-label="View order" title="View details"><Eye size={16} /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="8" className="adm-none">No orders found</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {meta.pages > 1 && (
        <div className="adm-pagebar">
          <button className="adm-iconbtn" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button>
          <span>Page {meta.page} of {meta.pages}</span>
          <button className="adm-iconbtn" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button>
        </div>
      )}

      {openId && <OrderDetail id={openId} onClose={() => setOpenId(null)} onChanged={() => fetchOrders(true)} />}
    </>
  );
}

function OrderDetail({ id, onClose, onChanged }) {
  const toast = useToast();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [o, setO] = useState(null);
  const [total, setTotal] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/admin/orders/${id}`)
      .then((r) => { setO(r.data); setTotal(String(r.data.total_amount)); })
      .catch((e) => { toast.error(e.message); closeRef.current(); });
  }, [id, toast]);

  const patch = async (body, message) => {
    setBusy(true);
    try {
      const r = await api(`/admin/orders/${id}`, { method: "PATCH", body });
      setO(r.data);
      setTotal(String(r.data.total_amount));
      toast.success(message);
      onChanged();
    } catch (e) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete order ${o.order_code} permanently?`)) return;
    try {
      await api(`/admin/orders/${id}`, { method: "DELETE" });
      toast.success("Order deleted");
      onChanged();
      onClose();
    } catch (e) { toast.error(e.message); }
  };

  if (!o) return <Modal title="Order" onClose={onClose} size="xl"><div className="adm-center" style={{ padding: 40 }}><div className="adm-spinner" /></div></Modal>;

  const wa = `https://wa.me/${waPhone(o.phone)}?text=${encodeURIComponent(waMessage(o))}`;

  return (
    <Modal title={`Order ${o.order_code}`} onClose={onClose} size="xl">
      <p className="adm-muted" style={{ margin: "-6px 0 14px" }}>Placed on {fmtTime(o.created_at)}</p>

      <div className="adm-detail-grid">
        <div>
          <h4 className="adm-h4">Customer</h4>
          <dl className="adm-kv">
            <dt>Name</dt><dd>{o.customer_name}</dd>
            <dt>Mobile</dt><dd>{o.phone}</dd>
            {o.email && <><dt>Email</dt><dd>{o.email}</dd></>}
          </dl>
          <h4 className="adm-h4" style={{ marginTop: 16 }}>Delivery</h4>
          <dl className="adm-kv">
            <dt>Date</dt><dd>{fmtDate(o.delivery_date)}</dd>
            <dt>Time</dt><dd>{o.delivery_time || "Anytime"}</dd>
            <dt>Address</dt><dd>{o.delivery_address}</dd>
            {o.special_instructions && <><dt>Notes</dt><dd>{o.special_instructions}</dd></>}
          </dl>
        </div>

        <div>
          <h4 className="adm-h4">Update order</h4>
          <div className="adm-field"><label>Order status</label>
            <select className={`plain st-select st-${o.order_status}`} value={o.order_status} disabled={busy}
              onChange={(e) => patch({ order_status: e.target.value }, `Status: ${sLabel(e.target.value)}`)}>
              {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></div>
          <div className="adm-field"><label>Payment ({o.payment_method === "cod" ? "cash or UPI on delivery" : o.payment_method})</label>
            <select className="plain" value={o.payment_status} disabled={busy}
              onChange={(e) => patch({ payment_status: e.target.value }, `Payment: ${e.target.value}`)}>
              {PAYMENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></div>
          <div className="adm-field"><label>Final amount (₹)</label>
            <div className="adm-inline">
              <input className="plain" type="number" min="0" step="0.01" value={total} onChange={(e) => setTotal(e.target.value)} />
              <button className="adm-btn inline" disabled={busy || Number(total) === o.total_amount}
                onClick={() => patch({ total_amount: total }, "Amount updated")}>Save</button>
            </div>
            <small className="adm-hint">Edit this after you confirm the price with the customer. Reports use this amount.</small></div>
        </div>
      </div>

      <h4 className="adm-h4" style={{ marginTop: 18 }}>Items</h4>
      <div className="adm-tablewrap" style={{ border: "1px solid var(--line)", borderRadius: 12 }}>
        <table className="adm-table" style={{ minWidth: 480 }}>
          <thead><tr><th>Item</th><th>Details</th><th className="num">Price</th></tr></thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.id}>
                <td><b>{i.product_name}</b></td>
                <td className="adm-muted-cell">
                  {i.weight_kg !== null ? `${i.weight_kg} kg` : `Qty ${i.quantity}`}
                  {i.flavour ? ` · ${i.flavour}` : ""}
                  {i.message_on_cake ? <><br />Message: “{i.message_on_cake}”</> : null}
                </td>
                <td className="num">{inr(i.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="adm-kv adm-totals">
        <dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd>
        {o.delivery_charge > 0 && <><dt>Delivery charge</dt><dd>{inr(o.delivery_charge)}</dd></>}
        <dt><b>Total</b></dt><dd><b>{inr(o.total_amount)}</b></dd>
      </dl>

      <div className="adm-detail-actions">
        <a className="adm-btn inline wa" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp customer</a>
        <a className="adm-btn inline outline" href={`tel:+${waPhone(o.phone)}`}><Phone size={16} /> Call</a>
        {o.order_status === "cancelled" && (
          <button className="adm-btn inline outline danger" onClick={remove}><Trash2 size={16} /> Delete order</button>
        )}
      </div>
    </Modal>
  );
}