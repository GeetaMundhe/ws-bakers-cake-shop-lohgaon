import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { WEIGHTS, FLAVOURS } from "../config";
import { fetchProduct, toItem } from "../api/shop";
import { sendOrder } from "../sendOrder";
import Img from "../components/Img";

const rupee = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function Product() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [load, setLoad] = useState("loading");
  const [active, setActive] = useState(0);
  const [f, setF] = useState({
    weight: "1", qty: "1", flavour: FLAVOURS[0], cake_message: "",
    name: "", phone: "", date: "", address: "",
  });
  const [status, setStatus] = useState("");
  const [orderId, setOrderId] = useState("");

  useEffect(() => {
    setLoad("loading");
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

  const isGift = item.type === "gift";
  const soldOut = !item.isAvailable;
  const set = (e) => setF({ ...f, [e.target.name]: e.target.value });
  const base = item.baseKg || 0.5;
  const price = !item.price ? null
    : isGift ? item.price * Number(f.qty)
    : item.price * (Number(f.weight) / base);
  const priceText = price ? rupee(price) : "Price on request";
  const today = new Date().toISOString().split("T")[0];

  const submit = async (e) => {
    e.preventDefault();
    if (soldOut) return;
    setStatus("sending");
    const result = await sendOrder({
      cake: item.name,
      weight: isGift ? `Quantity: ${f.qty}` : `${f.weight} kg`,
      flavour: isGift ? "-" : f.flavour,
      cake_message: f.cake_message,
      price: priceText,
      name: f.name, phone: f.phone, date: f.date, address: f.address,
    });
    setOrderId(result.orderId);
    setStatus("done");
  };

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
          {!isGift && item.mrp && Number(f.weight) === base && <s className="old">{rupee(item.mrp)}</s>}
          <small>{price ? "estimated, final price confirmed on WhatsApp" : "we will share the price on WhatsApp"}</small>
        </p>
        {item.description && <p className="p-desc">{item.description}</p>}
        {soldOut && <p className="soldout-note">This item is currently unavailable. Message us on WhatsApp to ask when it is back.</p>}

        <form onSubmit={submit}>
          <div className="field">
            <label>{isGift ? "Gift" : "Cake"}</label>
            <input value={item.name} readOnly />
          </div>

          {isGift ? (
            <div className="field">
              <label>Quantity</label>
              <select name="qty" value={f.qty} onChange={set}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          ) : (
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
          )}

          <div className="field">
            <label>{isGift ? "Message on card (optional)" : "Message on cake"}</label>
            <input name="cake_message" maxLength={40} placeholder="e.g. Happy Birthday Geeta"
              value={f.cake_message} onChange={set} />
          </div>

          <h4 className="form-h">Your details</h4>
          <input name="name" placeholder="Your name" value={f.name} onChange={set} required />
          <input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10}
            placeholder="10-digit mobile number" value={f.phone} onChange={set} required />
          <div className="field">
            <label>Delivery date</label>
            <input name="date" type="date" min={today} value={f.date} onChange={set} required />
          </div>
          <textarea name="address" placeholder="Delivery address" value={f.address} onChange={set} required />

          <button className="btn full" disabled={status === "sending" || soldOut}>
            {soldOut ? "Currently unavailable" : status === "sending" ? "Sending..." : "Place Order"}
          </button>

          {status === "done" && (
            <div className="success">
              <h4>✅ Order placed!</h4>
              <p>Order ID: <b>{orderId}</b></p>
              <p>WhatsApp has opened with your order. Please press <b>Send</b> so we receive it. We will confirm your order on WhatsApp shortly.</p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}