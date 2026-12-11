import { useState } from "react";
import { Link } from "react-router-dom";
import { CONFIG } from "../config";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
    <div className="topbar">
      🎂 Fresh cakes & gifts · Home delivery available ·{" "}
      <a href={`https://wa.me/${CONFIG.whatsappNumber}`} target="_blank" rel="noreferrer">Order on WhatsApp</a>
    </div>
    <nav className="nav">
      <Link to="/" className="logo" onClick={close}>🎂 {CONFIG.shopName}</Link>
      <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">{open ? "✕" : "☰"}</button>
      <div className={`links ${open ? "open" : ""}`}>
        <a href="/#cakes" onClick={close}>Cakes</a>
        <a href="/#gifts" onClick={close}>Gifts</a>
        <a href="/#gallery" onClick={close}>Gallery</a>
        <a href="/#reviews" onClick={close}>Reviews</a>
        <a href="/#visit" onClick={close}>Visit Us</a>
        <a href="/#cakes" className="pill" onClick={close}>Order Now</a>
      </div>
    </nav>
    </>
  );
}