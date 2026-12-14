import { useEffect, useState } from "react";

async function get(path) {
  const res = await fetch("/api" + path);
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message || "Could not load data");
  return json.data;
}

export const fetchProducts = () => get("/products");
export const fetchProduct = (id) => get(`/products/${id}`);

// Converts a database product into the shape the pages already use
export function toItem(p) {
  const sale = p.discount_price ? p.discount_price : p.price;
  const images = Array.isArray(p.images) ? p.images : [];

  return {
    id: p.id,
    name: p.name,
    cat: p.category_name,
    type: p.product_type,
    price: sale || null,
    mrp: p.discount_price ? p.price : null,
    baseKg: p.base_kg,
    tag: p.tag,
    isAvailable: !!p.is_available,
    featured: !!p.is_featured,
    description: p.description,
    images: images.map((i) => i.url).filter(Boolean),
    img: images[0]?.url || "",
  };
}

export function useCatalog() {
  const [state, setState] = useState({ cakes: [], gifts: [], loading: true, error: "" });
  useEffect(() => {
    let live = true;
    fetchProducts()
      .then((rows) => {
        if (!live) return;
        const items = rows.map(toItem);
        setState({ cakes: items.filter((i) => i.type !== "gift"), gifts: items.filter((i) => i.type === "gift"), loading: false, error: "" });
      })
      .catch((e) => live && setState({ cakes: [], gifts: [], loading: false, error: e.message }));
    return () => { live = false; };
  }, []);
  return state;
}

const DEFAULT_INFO = {
  delivery_radius_km: 3, delivery_available: true, pickup_available: true,
  delivery_charge: 0, min_order_amount: 0, shop_address: "", opening_hours: "",
};
let infoCache = null;

// Shop details from the database (delivery radius, pickup on/off...)
export function useShopInfo() {
  const [info, setInfo] = useState(infoCache || DEFAULT_INFO);
  useEffect(() => {
    if (infoCache) return;
    get("/shop-info").then((d) => { infoCache = d; setInfo(d); }).catch(() => {});
  }, []);
  return info;
}

export async function checkDelivery(lat, lng) {
  const res = await fetch("/api/delivery/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lng }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message || "Could not check your location");
  return json.data;
}