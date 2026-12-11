import { ArrowUp, Cake, Clock, MapPin, Phone, Sparkles, Truck } from "lucide-react";
import { CONFIG } from "../config";
import { useShopInfo } from "../api/shop";
import WhatsAppIcon from "./WhatsAppIcon";

const LINKS = [
  ["Cakes", "/#cakes"], ["Gifts & Bouquets", "/#gifts"], ["Gallery", "/#gallery"],
  ["How it works", "/#how"], ["Reviews", "/#reviews"], ["Visit us", "/#visit"],
];

export default function Footer() {
  const info = useShopInfo();
  const n = CONFIG.whatsappNumber;
  const phone = `+${n.slice(0, 2)} ${n.slice(2, 7)} ${n.slice(7)}`;
  const address = info.shop_address || CONFIG.address || CONFIG.location;
  const hours = (info.opening_hours || "")
    .split("|").map((s) => s.trim()).filter(Boolean)
    .map((s) => { const i = s.indexOf(":"); return i > 0 ? [s.slice(0, i).trim(), s.slice(i + 1).trim()] : [s, ""]; });

  const perks = [
    { icon: <Cake size={20} />, t: "Baked fresh", d: "Made fresh every day" },
    { icon: <Truck size={20} />, t: `Delivery within ${info.delivery_radius_km} km`, d: "Or pick up from our shop" },
    { icon: <WhatsAppIcon size={20} />, t: "Easy ordering", d: "We confirm on WhatsApp" },
    { icon: <Sparkles size={20} />, t: "Made your way", d: "Your own message on the cake" },
  ];

  return (
    <footer className="ft">
      <div className="ft-wrap">
        <div className="ft-perks">
          {perks.map((p) => (
            <div className="ft-perk" key={p.t}>
              <i>{p.icon}</i>
              <div><b>{p.t}</b><span>{p.d}</span></div>
            </div>
          ))}
        </div>

        <div className="ft-grid">
          <div className="ft-brand">
            <a className="ft-logo" href="/#top">{CONFIG.shopName}</a>
            <p>Fresh cakes, chocolate bouquets and gifts for every celebration, baked with love in {address}.</p>
            <div className="ft-social">
              <a href="https://instagram.com/wsbakers_india" target="_blank" rel="noreferrer" aria-label="Instagram">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
              </a>
              <a href={`https://wa.me/${n}`} target="_blank" rel="noreferrer" aria-label="WhatsApp"><WhatsAppIcon size={18} /></a>
              <a href={`tel:+${n}`} aria-label="Call us"><Phone size={18} /></a>
            </div>
          </div>

          <nav aria-label="Footer">
            <h4>Explore</h4>
            {LINKS.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
          </nav>

          <div>
            <h4>Opening hours</h4>
            {hours.length ? (
              <ul className="ft-hours">
                {hours.map(([d, t]) => <li key={d}><span>{d}</span><span>{t}</span></li>)}
              </ul>
            ) : <p style={{ margin: 0, opacity: .75 }}>Message us on WhatsApp for our timings.</p>}
          </div>

          <div className="ft-contact">
            <h4>Visit & contact</h4>
            <p><MapPin size={16} /><span>{CONFIG.shopName}, {address}</span></p>
            <p><Phone size={16} /><a href={`tel:+${n}`}>{phone}</a></p>
            <p><WhatsAppIcon size={16} /><a href={`https://wa.me/${n}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a></p>
            <p><Clock size={16} /><span>Orders are confirmed on WhatsApp</span></p>
          </div>
        </div>
      </div>

      <div className="ft-bottom">
        <div className="ft-wrap ft-bottom-in">
          <span>© {new Date().getFullYear()} {CONFIG.shopName}. All rights reserved.</span>
          <button className="ft-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <ArrowUp size={16} /> Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}