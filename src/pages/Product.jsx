import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { WEIGHTS, FLAVOURS } from "../config";

import { fetchProduct, toItem, useShopInfo } from "../api/shop";
import { placeOrder, OrderError } from "../sendOrder";
import Img from "../components/Img";
import StickyBar from "../components/StickyBar";

const rupee = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const SLOTS = ["Anytime", "Morning (9am to 12pm)", "Afternoon (12pm to 4pm)", "Evening (4pm to 8pm)"];
const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const initial = {
  weight: "1", qty: "1", flavour: FLAVOURS[0], cake_message: "",
  name: "", phone: "", date: "", time: SLOTS[0], address: "", notes: "", website: "",
};

export default function Product() {
  const { id } = useParams();
    const info = useShopInfo();
  const [item, setItem] = useState(null);
  const [load, setLoad] = useState("loading");
  const [active, setActive] = useState(0);
  const [f, setF] = useState(initial);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(null);

  useEffect(() => {
    setLoad("loading");
    setDone(null);
    fetchProduct(id)
      .then((p) => { setItem(toItem(p)); setActive(0); setLoad("ready"); })
      .catch(() => setLoad("missing"));
  }, [id]);

  if (load === "loading") return <div className="section"><p className="sub">Loading...</p></div>;
  if (load === "missing" || !item) {
    return (
      <div className="section">
        <h2>Item not found</h2>
        <Link to="/" className="btn">Back to home</Link>
      </div>
    );
  }

  const byWeight = item.type === "cake";
  const isGift = item.type === "gift";
  const soldOut = !item.isAvailable;
  const set = (e) => setF({ ...f, [e.target.name]: e.target.value });
  const base = item.baseKg || 0.5;
  const price = !item.price ? null : byWeight ? item.price * (Number(f.weight) / base) : item.price * Number(f.qty);
  const priceText = price ? rupee(price) : "Price on request";
  const Err = ({ k }) => (errors[k] ? <small className="ferr">{errors[k]}</small> : null);

  const submit = async (e) => {
    e.preventDefault();
    if (soldOut || status === "sending") return;
    setStatus("sending");
    setErrors({});
    setFormError("");

    const order = {
      name: f.name, phone: f.phone, delivery_date: f.date, delivery_time: f.time === SLOTS[0] ? "" : f.time,
      address: f.address, special_instructions: f.notes, website: f.website,
      items: [{
        product_id: item.id, message: f.cake_message,
        ...(byWeight ? { weight_kg: Number(f.weight), flavour: f.flavour } : { quantity: Number(f.qty) }),
      }],
    };
    const view = {
      itemName: item.name, weightText: byWeight ? `${f.weight} kg` : `Quantity: ${f.qty}`,
      flavour: byWeight ? f.flavour : "-", message: f.cake_message,
      name: f.name, phone: f.phone, date: f.date, time: f.time, address: f.address, notes: f.notes,
    };

    try {
      const result = await placeOrder(order, view);
      setDone(result);
      setF(initial);
      setStatus("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const eo = err instanceof OrderError ? err : new OrderError("Something went wrong. Please try again.");
      setErrors(eo.errors);
      setFormError(eo.errors.items || eo.message);
      setStatus("error");
    }
  };

  const waText =
    `Hi WS Bakers, I'd like to order ${item.name}` +
    (byWeight ? ` (${f.weight} kg, ${f.flavour})` : ` (Qty ${f.qty})`) +
    (f.cake_message ? `. Message on cake: ${f.cake_message}` : "") + ".";

  return (
    <div className="product">
      <div>
        <div className="p-img"><Img src={item.images[active] || item.img} alt={item.name} /></div>
        {item.images.length > 1 && (
          <div className="thumbs">
            {item.images.map((src, i) => (
              <button key={src} type="button" className={i === active ? "on" : ""} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`}>
                <img src={src} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="p-info">
        <a href={isGift ? "/#gifts" : "/#cakes"} className="back">← Back</a>
        {item.tag && <span className="ribbon static">{item.tag}</span>}
        <h1>{item.name}</h1>
        <p className="p-price">
          {priceText}{" "}
          {byWeight && item.mrp && Number(f.weight) === base && <s className="old">{rupee(item.mrp)}</s>}
          <small>{price ? "estimated, final price confirmed on WhatsApp" : "we will share the price on WhatsApp"}</small>
        </p>
        {item.description && <p className="p-desc">{item.description}</p>}
        {soldOut && <p className="soldout-note">This item is currently unavailable. Message us on WhatsApp to ask when it is back.</p>}

        {done ? (
          <div className="success big">
            <h4>✅ Order placed!</h4>
            <p>Order ID: <b>{done.orderCode}</b></p>
            <p>Total: <b>{done.priceText}</b>{done.pricePending ? " (we will share the price on WhatsApp)" : ""}</p>
            <p>Your order is saved and we have been notified. WhatsApp opens so you can send us the details too. If it did not open, tap the button below.</p>
            <div className="success-btns">
              <a className="btn wa-open" href={done.waUrl} target="_blank" rel="noreferrer">Open WhatsApp</a>
              <button type="button" className="btn ghost" onClick={() => setDone(null)}>Place another order</button>
            </div>
          </div>
        ) : (
          <form id="order-form" onSubmit={submit} noValidate>
            {formError && <div className="form-error">{formError}</div>}

            <div className="field">
              <label>{isGift ? "Gift" : byWeight ? "Cake" : "Item"}</label>
              <input value={item.name} readOnly />
            </div>

            {byWeight ? (
              <div className="row">
                <div className="field">
                  <label>Weight</label>
                  <select name="weight" value={f.weight} onChange={set}>
                    {WEIGHTS.map((w) => <option key={w} value={w}>{w} kg</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Flavour</label>
                  <select name="flavour" value={f.flavour} onChange={set}>
                    {FLAVOURS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </div>
              </div>
            ) : (
              <div className="field">
                <label>Quantity</label>
                <select name="qty" value={f.qty} onChange={set}>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            )}

            <div className="field">
              <label>{byWeight ? "Message on cake" : "Message on card (optional)"}</label>
              <input name="cake_message" maxLength={40} placeholder="e.g. Happy Birthday Geeta" value={f.cake_message} onChange={set} />
            </div>

            <h4 className="form-h">Your details</h4>
            <div className="field">
              <input name="name" placeholder="Your name" value={f.name} onChange={set} autoComplete="name" required />
              <Err k="name" />
            </div>
            <div className="field">
              <input name="phone" type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number"
                value={f.phone} onChange={set} autoComplete="tel-national" required />
              <Err k="phone" />
            </div>
            <div className="row">
              <div className="field">
                <label>Delivery date</label>
                <input name="date" type="date" min={todayLocal()} value={f.date} onChange={set} required />
                <Err k="delivery_date" />
              </div>
              <div className="field">
                <label>Time slot</label>
                <select name="time" value={f.time} onChange={set}>
                  {SLOTS.map((s) => <option key={s}>{s}</option>)}
                </select>
                <Err k="delivery_time" />
              </div>
            </div>
            <div className="field">
              <textarea name="address" placeholder="Full delivery address" value={f.address} onChange={set} autoComplete="street-address" required />
              <Err k="address" />
            </div>
            <div className="field">
              <textarea name="notes" placeholder="Special instructions (optional), e.g. eggless, allergies" value={f.notes} onChange={set} rows={2} />
              <Err k="special_instructions" />
            </div>
            <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set} />

            <button className="btn full" disabled={status === "sending" || soldOut}>
              {soldOut ? "Currently unavailable" : status === "sending" ? "Placing your order..." : "Place Order"}
            </button>
          </form>
        )}
      </div>

      <StickyBar
        title={item.name}
        sub={priceText}
        message={waText}
        onOrder={() => document.getElementById("order-form")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        orderLabel="Order now"
      />
    </div>
  );
}