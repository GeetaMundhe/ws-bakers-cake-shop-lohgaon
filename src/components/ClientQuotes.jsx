import { useState, useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { REVIEWS } from "../config";

const initials = (n) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const snippet = (t) => { const s = t.split(/[.!?]/)[0].trim(); return s.length > 90 ? s.slice(0, 87) + "..." : s; };

export default function ClientQuotes() {
  const n = REVIEWS.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const startX = useRef(null);
  if (!n) return null;

  const go = (k) => setI((k + n) % n);
  const r = REVIEWS[i];
  const words = r.text.trim().split(/\s+/);
  const chips = REVIEWS.map((x) => ({ name: x.name.trim(), text: snippet(x.text) }));
  const loop = [...chips, ...chips, ...chips, ...chips];

  const onKey = (e) => {
    if (e.key === "ArrowRight") go(i + 1);
    if (e.key === "ArrowLeft") go(i - 1);
  };
  const down = (e) => { startX.current = e.clientX; };
  const up = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
  };

  return (
    <section id="reviews" className="cq" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="cq-inner" tabIndex={0} onKeyDown={onKey} aria-roledescription="carousel" aria-label="Customer reviews">
        <div className="cq-top">
          <span className="eyebrow light">Trusted by our customers</span>
          <span className="cq-count"><b>{String(i + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}</span>
        </div>

        <div className="cq-stage" data-cursor="Drag" onPointerDown={down} onPointerUp={up} onPointerLeave={() => { startX.current = null; }}>
          <blockquote key={i} className={`cq-text ${r.text.length > 170 ? "long" : ""}`}>
            {words.map((w, k) => (
              <span key={k}>
                <span className="w"><span style={{ "--d": `${Math.min(k, 45) * 26}ms` }}>{w}</span></span>{" "}
              </span>
            ))}
          </blockquote>
          <div className="cq-who" key={`who${i}`}>
            <span className="cq-av">{initials(r.name)}</span>
            <div>
              <b>{r.name.trim()}</b>
              <span className="cq-stars">{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}</span>
            </div>
          </div>
        </div>

        <div className="cq-ctrl">
          <div className="cq-segs">
            {REVIEWS.map((_, k) => (
              <button key={k} className={`seg ${k < i ? "done" : ""}`} onClick={() => go(k)} aria-label={`Review ${k + 1}`}>
                <b
                  className={k === i ? "fill" : ""}
                  style={{ "--play": paused ? "paused" : "running" }}
                  onAnimationEnd={k === i ? () => go(i + 1) : undefined}
                />
              </button>
            ))}
          </div>
          <div className="cq-arrows">
            <button className="cq-arr" onClick={() => go(i - 1)} aria-label="Previous review"><ArrowLeft size={20} /></button>
            <button className="cq-arr" onClick={() => go(i + 1)} aria-label="Next review"><ArrowRight size={20} /></button>
          </div>
        </div>
      </div>

      <div className="cq-rows" aria-hidden="true">
        <div className="cq-row"><div className="cq-track">{loop.map((c, k) => <span key={k} className="cq-chip"><b>{c.name}</b><span>{c.text}</span></span>)}</div></div>
        <div className="cq-row rev"><div className="cq-track">{[...loop].reverse().map((c, k) => <span key={k} className="cq-chip"><b>{c.name}</b><span>{c.text}</span></span>)}</div></div>
      </div>
    </section>
  );
}