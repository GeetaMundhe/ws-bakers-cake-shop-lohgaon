import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CONFIG, REVIEWS } from "../config";

const initials = (n) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const Stars = ({ n }) => (
  <span className="rv-stars" aria-label={`${n} out of 5 stars`}>
    {"★".repeat(n)}<span className="off">{"★".repeat(5 - n)}</span>
  </span>
);

export default function Reviews() {
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const total = REVIEWS.length;
  const avg = total ? REVIEWS.reduce((s, r) => s + r.stars, 0) / total : 0;
  const dist = [5, 4, 3, 2, 1].map((s) => [s, REVIEWS.filter((r) => r.stars === s).length]);

  const measure = () => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const go = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: "smooth" });

  if (!total) return null;

  return (
    <section id="reviews" className="section rv">
      <span className="eyebrow">Reviews</span>
      <h2 className="reveal">Loved by our customers</h2>
      <p className="sub">Real words from people who ordered from us</p>

      <div className="rv-wrap">
        <aside className="rv-sum reveal">
          <div className="rv-score">{avg.toFixed(1)}<small>/ 5</small></div>
          <Stars n={Math.round(avg)} />
          <p className="rv-count">Based on {total} customer review{total === 1 ? "" : "s"}</p>
          <div className="rv-bars">
            {dist.map(([s, c]) => (
              <div className="rv-bar" key={s}>
                <span>{s} ★</span>
                <i style={{ "--w": `${(c / total) * 100}%` }} />
                <span>{c}</span>
              </div>
            ))}
          </div>
          {CONFIG.googleReviewsUrl && (
            <a className="rv-g" href={CONFIG.googleReviewsUrl} target="_blank" rel="noreferrer">See all reviews on Google</a>
          )}
        </aside>

        <div className="rv-main">
          <div className="rv-track" ref={track} onScroll={measure}>
            {REVIEWS.map((r, i) => (
              <figure key={i} className="rv-card reveal stag" style={{ "--i": i }}>
                <div className="rv-head">
                  <span className="rv-av">{initials(r.name)}</span>
                  <div><b>{r.name.trim()}</b><Stars n={r.stars} /></div>
                </div>
                <p>{r.text}</p>
              </figure>
            ))}
          </div>
          <div className="rv-nav">
            <button className="rv-btn" onClick={() => go(-1)} disabled={edge.start} aria-label="Previous reviews"><ChevronLeft size={20} /></button>
            <button className="rv-btn" onClick={() => go(1)} disabled={edge.end} aria-label="Next reviews"><ChevronRight size={20} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}