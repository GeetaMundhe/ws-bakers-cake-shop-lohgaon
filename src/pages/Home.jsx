import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Cake, Palette, Truck } from "lucide-react";
import { CONFIG, REVIEWS } from "../config";
import { useCatalog, useShopInfo } from "../api/shop";
import Img from "../components/Img";
import Gallery from "../components/Gallery";
import HeroSlider from "../components/HeroSlider";
import CountUp from "../components/CountUp";
import Reviews from "../components/Reviews";

const WHY = [
  { icon: Cake,    title: "Baked fresh",      text: `Made fresh every day in ${CONFIG.location}.` },
  { icon: Palette, title: "Made your way",    text: "Choose the weight and flavour, and add your own message on the cake." },
  { icon: Truck,   title: "Delivered to you", text: "Home delivery within {km} km of our shop, or pick up from the shop. We confirm on WhatsApp." },
];

const STEPS = [
  { t: "Choose your cake", d: "Browse the menu and open any cake you like." },
  { t: "Make it yours",    d: "Pick the weight and flavour, and add your message." },
  { t: "Place your order", d: "Fill in your details and delivery date." },
  { t: "We confirm",       d: "We contact you on WhatsApp to confirm everything." },
];

const BAND = ["Birthday Cakes", "Anniversary", "Chocolate Bouquets", "Custom Messages", "Baked Fresh"];

function Card({ c, to, badge, i = 0 }) {
  const off = c.mrp && c.price ? Math.round((1 - c.price / c.mrp) * 100) : 0;
  return (
    <Link to={to} className="card reveal" style={{ "--i": i % 8 }}>
      <div className="img-wrap">
        <Img src={c.img} alt={c.name} />
        {badge && <span className="badge">{badge}</span>}
        {!c.isAvailable ? <span className="ribbon sold">Sold out</span> : c.tag && <span className="ribbon">{c.tag}</span>}
        {off > 0 && <span className="off">{off}% OFF</span>}
        <span className="quick">View & Order →</span>
      </div>
      <div className="card-body">
        <h3>{c.name}</h3>
        <p className={`price ${c.price ? "" : "ask"}`}>
          {c.price ? `₹${c.price}` : "Price on request"} {c.mrp && <s className="old">₹{c.mrp}</s>}
        </p>
      </div>
    </Link>
  );
}

export default function Home() {
  const { cakes, gifts, loading, error } = useCatalog();
  const info = useShopInfo();
  const [q, setQ] = useState("");

  const list = cakes.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const slides = cakes.filter((c) => c.img && c.isAvailable).sort((a, b) => Number(b.featured) - Number(a.featured));

  const avg = REVIEWS.length ? REVIEWS.reduce((s, r) => s + r.stars, 0) / REVIEWS.length : 0;
  const stats = [
    cakes.length > 0 && { to: cakes.length, suffix: "+", label: "Cakes on our menu" },
    gifts.length > 0 && { to: gifts.length, suffix: "+", label: "Gifts & bouquets" },
    REVIEWS.length > 0 && { to: avg, decimals: 1, suffix: " ★", label: `Rated by ${REVIEWS.length} customers` },
  ].filter(Boolean);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView(), 500);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }),
      { threshold: 0.12 }
    );
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [loading, list.length, gifts.length, stats.length, q]);

  return (
    <>
      <HeroSlider items={slides} />

      <div className="bigband" aria-hidden="true">
        <div className="bb-track">
          {[...BAND, ...BAND, ...BAND, ...BAND].map((t, i) => <span key={i}>{t}<i>✦</i></span>)}
        </div>
      </div>

      <section id="cakes" className="section">
        <span className="eyebrow">Our Menu</span>
        <h2 className="reveal">Special Cakes</h2>
        <p className="sub">Tap a cake to choose weight, flavour and your message</p>
        <input className="search" placeholder="Search cakes..." value={q} onChange={(e) => setQ(e.target.value)} />
        {loading && (
          <div className="grid">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="card skel"><div className="img-wrap" /><div className="card-body"><i /><i className="s" /></div></div>
            ))}
          </div>
        )}
        {error && <p className="sub">Could not load cakes right now. Please try again in a moment.</p>}
        {!loading && !error && list.length === 0 && <p className="sub">No cakes found.</p>}
        <div className="grid">
          {list.map((c, i) => <Card key={c.id} c={c} to={`/cake/${c.id}`} i={i} />)}
        </div>
      </section>

      {gifts.length > 0 && (
        <section id="gifts" className="section gifts">
          <span className="eyebrow">Gifting</span>
          <h2 className="reveal">Gifts & Bouquets</h2>
          <p className="sub">Chocolate bouquets that make every surprise special</p>
          <div className="grid few">
            {gifts.map((g, i) => <Card key={g.id} c={g} to={`/gift/${g.id}`} badge="Gift" i={i} />)}
          </div>
        </section>
      )}

      {stats.length >= 2 && (
        <section className="stats-band">
          <div className="stats-grid reveal">
            {stats.map((s) => (
              <div key={s.label}>
                <b><CountUp to={s.to} decimals={s.decimals || 0} suffix={s.suffix || ""} /></b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <span className="eyebrow">Why {CONFIG.shopName}</span>
        <h2 className="reveal">Made with care, delivered with a smile</h2>
        <div className="why">
          {WHY.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="why-card reveal stag" style={{ "--i": i }}>
              <div className="ico"><Icon size={26} /></div>
              <h3>{title}</h3>
              <p>{text.replace("{km}", info.delivery_radius_km)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="gallery" className="section alt">
        <span className="eyebrow">Moments</span>
        <h2 className="reveal">Cake Gallery</h2>
        <p className="sub">A look at what we bake. Tap a photo to open it.</p>
        <Gallery />
      </section>

      <section id="how" className="section">
        <span className="eyebrow">Simple & quick</span>
        <h2 className="reveal">How it works</h2>
        <div className="steps4">
          {STEPS.map((s, i) => (
            <div key={s.t} className="step-card reveal stag" style={{ "--i": i }}>
              <span className="n">{String(i + 1).padStart(2, "0")}</span>
              <h4>{s.t}</h4>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <Reviews />

      <section className="section">
        <div className="cta reveal">
          <h2>Want something custom?</h2>
          <p>Photo cakes, theme cakes, bouquets and hampers. Tell us your idea on WhatsApp.</p>
          <a className="btn" href={`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent("Hi WS Bakers, I want a custom cake.")}`} target="_blank" rel="noreferrer">
            Chat on WhatsApp
          </a>
        </div>
      </section>

      <section id="visit" className="section alt">
        <span className="eyebrow">Find us</span>
        <h2 className="reveal">Visit Us</h2>
        <p className="sub">📍 {CONFIG.shopName}, {CONFIG.location}</p>
        <div className="map reveal">
          <iframe
            title="WS Bakers location"
            src={`https://www.google.com/maps?q=${encodeURIComponent(CONFIG.shopName + " " + CONFIG.location)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  );
}