import { useEffect, useRef } from "react";

export default function CursorFollower() {
  const dot = useRef(null);
  const ring = useRef(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.documentElement.classList.add("has-cursor");
    const label = ring.current.querySelector("span");
    let x = 0, y = 0, rx = 0, ry = 0, raf, magnet = null;

    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      dot.current.style.transform = `translate(${x}px, ${y}px)`;
      ring.current.classList.remove("off");

      const el = e.target;
      const hit = el.closest?.("a, button, label, [data-cursor]");
      const view = el.closest?.(".card, .m-item, [data-cursor]");
      ring.current.classList.toggle("hover", !!hit);
      ring.current.classList.toggle("view", !!view);
      label.textContent = view ? view.dataset.cursor || "View" : "";

      const m = el.closest?.(".btn, .pill, .s-arrow");
      if (magnet && magnet !== m) { magnet.style.setProperty("--mx", "0px"); magnet.style.setProperty("--my", "0px"); }
      magnet = m || null;
      if (m) {
        const r = m.getBoundingClientRect();
        m.style.setProperty("--mx", `${(x - (r.left + r.width / 2)) * 0.22}px`);
        m.style.setProperty("--my", `${(y - (r.top + r.height / 2)) * 0.3}px`);
      }
    };
    const leave = () => ring.current.classList.add("off");
    const tick = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      ring.current.style.transform = `translate(${rx}px, ${ry}px)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", move, { passive: true });
    document.addEventListener("mouseleave", leave);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", move);
      document.removeEventListener("mouseleave", leave);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cur-ring off" aria-hidden="true"><i><span /></i></div>
      <div ref={dot} className="cur-dot" aria-hidden="true" />
    </>
  );
}