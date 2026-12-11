import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CONFIG } from "../config";
import { useShopInfo } from "../api/shop";
import Img from "./Img";

const SPRINKLES = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37) % 100, delay: (i * 1.3) % 9, dur: 9 + (i % 5) * 2, c: i % 4, rot: (i * 47) % 180,
}));

export default function HeroSlider({ items }) {
  const info = useShopInfo();
  const slides = [{ brand: true }, ...items.slice(0, 4)];
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const cur = i < n ? i : 0;
  const s = slides[cur];

  useEffect(() => {
    if (paused || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6500);
    return () => clearInterval(t);
  }, [paused, n]);

  const go = (k) => setI((k + n) % n);
  const [first, ...rest] = s.brand ? [] : s.name.split(" ");

  const onMove = (e) => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    e.currentTarget.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const onLeave = (e) => {
    e.currentTarget.style.setProperty("--px", 0);
    e.currentTarget.style.setProperty("--py", 0);
    setPaused(false);
  };

  return (
    <header
      id="top"
      className="hero slider"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="sprinkles" aria-hidden="true">
        {SPRINKLES.map((p, k) => (
          <i key={k} className={`c${p.c}`}
            style={{ left: `${p.left}%`, animationDelay: `-${p.delay}s`, animationDuration: `${p.dur}s`, "--r": `${p.rot}deg` }} />
        ))}
      </div>

      {s.brand ? (
        <div className="hero-text" key="brand">
          <span className="tag">Freshly baked in {CONFIG.location}</span>
          <h1>Cakes that make every moment <em>sweeter</em></h1>
          <p>Birthdays, anniversaries or just because. Pick your cake, choose weight and flavour, and we will bake it fresh.</p>
          <div className="hero-btns">
            <a href="#cakes" className="btn">Explore Cakes</a>
            <a href={`https://wa.me/${CONFIG.whatsappNumber}`} target="_blank" rel="noreferrer" className="btn ghost">WhatsApp Us</a>
          </div>
          <div className="stats">
            <div><b>Fresh</b><span>Baked daily</span></div>
            <div><b>Custom</b><span>Designs on request</span></div>
            <div><b>{info.delivery_radius_km} km</b><span>Home delivery</span></div>
          </div>
        </div>
      ) : (
        <div className="hero-text" key={s.id}>
            <span className="tag">{s.tag || "Featured cake"}</span>
          <h1><em>{first}</em> {rest.join(" ")}</h1>
          <p className="clamp">{s.description || "Baked fresh to order. Choose your weight and flavour, and add your own message on the cake."}</p>
          {s.price ? <p className="hero-price">From ₹{s.price} {s.mrp && <s className="old">₹{s.mrp}</s>}</p> : null}
          <div className="hero-btns">
            <Link to={`/cake/${s.id}`} className="btn">Order this cake</Link>
            <a href="#cakes" className="btn ghost">See all cakes</a>
          </div>
        </div>
      )}

      <div className="hero-visual" key={s.brand ? "bv" : `v${s.id}`}>
        <div className="hero-img"><Img src={s.brand ? items[0]?.img : s.img} alt={s.brand ? "Featured cake" : s.name} /></div>
        {s.brand && (
          <>
            <div className="float-badge b1">⭐ Baked fresh daily</div>
            <div className="float-badge b2">🚚 Delivery within {info.delivery_radius_km} km</div>
            {items[1] && <div className="mini-img"><Img src={items[1].img} alt={items[1].name} /></div>}
          </>
        )}
      </div>

      {n > 1 && (
        <div className="slider-ui">
          <button className="s-arrow" onClick={() => go(cur - 1)} aria-label="Previous slide"><ChevronLeft size={18} /></button>
          <div className="dots">
            {slides.map((_, k) => (
              <button key={k} className={`dot ${k === cur ? "on" : ""}`} onClick={() => go(k)} aria-label={`Slide ${k + 1}`} />
            ))}
          </div>
          <button className="s-arrow" onClick={() => go(cur + 1)} aria-label="Next slide"><ChevronRight size={18} /></button>
        </div>
      )}
    </header>
  );
}