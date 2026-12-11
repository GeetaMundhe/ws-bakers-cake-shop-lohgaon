import WhatsAppIcon from "./WhatsAppIcon";
<WhatsAppIcon size={20} />
import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { CONFIG } from "../config";

const isField = (el) => el && ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName);

export default function StickyBar({ title, sub, message, onOrder, orderLabel = "Order now" }) {
  const [scrolled, setScrolled] = useState(false);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 240);
    const onIn = (e) => isField(e.target) && setTyping(true);
    const onOut = () => setTimeout(() => setTyping(isField(document.activeElement)), 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);

  const href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

  return (
    <div className={`sbar ${scrolled && !typing ? "show" : ""}`} role="region" aria-label="Quick order">
      <div className="sbar-text"><b>{title}</b>{sub && <span>{sub}</span>}</div>
      {onOrder && <button type="button" className="sbar-btn alt" onClick={onOrder}>{orderLabel}</button>}
      <a className="sbar-btn wa-btn" href={href} target="_blank" rel="noreferrer">
        <WhatsAppIcon size={18} /> {onOrder ? "WhatsApp" : "Order on WhatsApp"}
      </a>
    </div>
  );
}