import emailjs from "@emailjs/browser";
import { CONFIG } from "./config";

export class OrderError extends Error {
  constructor(message, errors) {
    super(message);
    this.errors = errors || {};
  }
}

const tenDigits = (p) => String(p).replace(/\D/g, "").slice(-10);
const money = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

// Call this directly inside the form's submit handler, before any await.
// (Phone browsers only allow opening the WhatsApp tab from a tap.)
export async function placeOrder(order, view) {
  const tab = window.open("", "_blank");
  try { tab?.document.write("<p style='font-family:sans-serif;padding:24px'>Placing your order...</p>"); } catch { /* ignore */ }

  let data;
  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) throw new OrderError(json?.message || "Could not place the order", json?.errors);
    data = json.data;
  } catch (err) {
    tab?.close();
    throw err instanceof OrderError ? err : new OrderError("Cannot reach the server. Please try again, or message us on WhatsApp.");
  }

  const priceText = data.price_pending ? "To be confirmed" : money(data.total);

  // WhatsApp message to the shop
  const text =
    `*New Order - ${CONFIG.shopName}*\n\n` +
    `Order ID: ${data.order_code}\n` +
    `Item: ${view.itemName}\n` +
    `Weight/Qty: ${view.weightText}\n` +
    `Flavour: ${view.flavour}\n` +
    `Message: ${view.message || "-"}\n` +
    `Total: ${priceText}\n\n` +
    `Name: ${view.name}\nPhone: ${view.phone}\n` +
    `Delivery: ${view.date} (${view.time})\n` +
    `Address: ${view.address}\n` +
    `Notes: ${view.notes || "-"}`;
  const waUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
  if (tab && !tab.closed) tab.location.href = waUrl;

  // Link for the shop owner to confirm the order to the customer (used in the Gmail alert)
  const confirmText =
    `Hi ${view.name}, thank you for ordering from ${CONFIG.shopName}!\n\n` +
    `Order ID: ${data.order_code}\nItem: ${view.itemName} (${view.weightText})\nDelivery: ${view.date}\n\n` +
    `Your order is confirmed. We will contact you shortly for the final details.`;
  const wa_reply_link = `https://wa.me/91${tenDigits(view.phone)}?text=${encodeURIComponent(confirmText)}`;

  // Gmail alert. The order is already saved, so a failure here is not a problem
  emailjs
    .send(CONFIG.emailjs.serviceId, CONFIG.emailjs.templateId, {
      cake: view.itemName, weight: view.weightText, flavour: view.flavour,
      cake_message: view.message || "-", price: priceText,
      name: view.name, phone: view.phone, date: view.date, address: view.address,
      delivery_time: view.time, notes: view.notes || "-",
      order_id: data.order_code, wa_reply_link,
    }, CONFIG.emailjs.publicKey)
    .catch((e) => console.error("EmailJS error:", e?.status, e?.text));

  return { orderCode: data.order_code, total: data.total, pricePending: data.price_pending, priceText, waUrl };
}