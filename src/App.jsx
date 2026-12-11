import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Product from "./pages/Product";
import { CONFIG } from "./config";
import "./App.css";
import StickyBar from "./components/StickyBar";
import WhatsAppIcon from "./components/WhatsAppIcon";

const AdminApp = lazy(() => import("./admin/AdminApp"));

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();

  if (pathname.startsWith("/admin")) {
    return (
      <Suspense fallback={<div style={{ padding: 40 }}>Loading...</div>}>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <>
      <ScrollTop />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cake/:id" element={<Product type="cake" />} />
        <Route path="/gift/:id" element={<Product type="gift" />} />
        <Route path="*" element={<Home />} />
      </Routes>
      <Footer />
      {!/^\/(cake|gift)\//.test(pathname) && (
        <StickyBar title="Fresh cakes & gifts" sub="Home delivery available" message="Hi WS Bakers, I want to order a cake." />
      )}
      
      <a className="wa" href={`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent("Hi WS Bakers, I would like to know more about your cakes.")}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><WhatsAppIcon size={30} /></a>
    </>
  );
}