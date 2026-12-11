import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { REVIEWS } from "../config";

export default function Testimonials() {
  const track = useRef(null);
  const avg = REVIEWS.length ? REVIEWS.reduce((s, r) => s + r.stars, 0) / REVIEWS.length : 0;
  const scroll = (dir) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (!REVIEWS.length) return null;
  return (
    <>
      <p className="rating-line">
        <b>{avg.toFixed(1)}</b> <span className="stars">{"★".repeat(Math.round(avg))}</span> from {REVIEWS.length} customer reviews
      </p>
      <div className="t-wrap">
        <button className="t-btn l" onClick={() => scroll(-1)} aria-label="Previous reviews"><ChevronLeft size={20} /></button>
        <div className="t-track" ref={track}>
          {REVIEWS.map((r, i) => (
            <figure className="t-card" key={i}>
              <div className="stars">{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}</div>
              <blockquote>“{r.text}”</blockquote>
              <figcaption>{r.name.trim()}</figcaption>
            </figure>
          ))}
        </div>
        <button className="t-btn r" onClick={() => scroll(1)} aria-label="Next reviews"><ChevronRight size={20} /></button>
      </div>
    </>
  );
}