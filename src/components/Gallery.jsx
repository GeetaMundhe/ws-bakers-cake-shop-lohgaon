import { useState, useEffect } from "react";
import { GALLERY } from "../config";
import Img from "./Img";

export default function Gallery() {
  const [show, setShow] = useState(9);
  const [open, setOpen] = useState(null);
  const total = GALLERY.length;

  const prev = () => setOpen((i) => (i - 1 + total) % total);
  const next = () => setOpen((i) => (i + 1) % total);

  useEffect(() => {
    if (open === null) return;
    const key = (e) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [open]);

  if (total === 0) return <p className="sub">Add photos to src/assets/gallery to show them here.</p>;

  return (
    <>
      <div className="masonry">
        {GALLERY.slice(0, show).map((g, i) => (
          <button key={g} className="m-item" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1}`}>
            <Img src={g} alt={`Cake photo ${i + 1}`} />
          </button>
        ))}
      </div>

      {show < total && (
        <button className="btn ghost" onClick={() => setShow(show + 9)}>Show more photos</button>
      )}

      {open !== null && (
        <div className="lightbox" onClick={() => setOpen(null)}>
          <button className="lb-close" aria-label="Close">✕</button>
          <button className="lb-nav lb-prev" aria-label="Previous"
            onClick={(e) => { e.stopPropagation(); prev(); }}>‹</button>
          <img src={GALLERY[open]} alt="Cake" onClick={(e) => e.stopPropagation()} />
          <button className="lb-nav lb-next" aria-label="Next"
            onClick={(e) => { e.stopPropagation(); next(); }}>›</button>
          <span className="lb-count">{open + 1} / {total}</span>
        </div>
      )}
    </>
  );
}