import { cakeImg, giftList   } from "./images"; 

export const CONFIG = {
  shopName: "WS Bakers",
  location: "Pune",
  address: "Lohagaon, Pune",
  whatsappNumber: "919922966020",
  emailjs: {
    serviceId: "service_l35yw3l",
    templateId: "template_3fvg69n",
    publicKey: "cnBrnhKSyPHm3DO3etGgq",
  },
};

export const WEIGHTS = [0.5, 1, 2];
export const FLAVOURS = ["Choco Chips", "Fruits", "Chocolate"];
export const CATEGORIES = ["All", "Chocolate", "Fruit", "Red Velvet", "Nutty", "Special"];

// price = sale price for baseKg (default 0.5 kg). If a price on your site is for 1 kg, set baseKg: 1
export const RAW_CAKES = [
  { id: 1,  name: "Signature Rose Cake",           cat: "Special",    price: 1499, mrp: 1599, tag: "New", img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600" },
  { id: 2,  name: "Oreo Cookies Chocolate Cake",   cat: "Chocolate",  price: 499, mrp: 599, img: "Fresh-Fruit-Cakes.webp" },
  { id: 3,  name: "Coconut Walnut Cake",           cat: "Nutty",      price: 499, mrp: 599, img: "pexels-christina-polupanova-138429930-10281284.jpg" },
  { id: 4,  name: "Chocolate Caramel Cake",        cat: "Chocolate",  price: 499, mrp: 599, img: "pexels-itay-weissman-3616837-5691261.jpg" },
  { id: 5,  name: "Fresh Mix Fruit Cake",          cat: "Fruit",      price: 499, mrp: 599, img: "pexels-patricio-ledeill-2922591-19036040.jpg" },
  { id: 6,  name: "German Fantasy Chocolate Cake", cat: "Chocolate",  price: 499, mrp: 599, img: "pineapple.webp" },
  { id: 7,  name: "Oreo Creamy Crumble Cake",      cat: "Chocolate",  price: 499, mrp: 599, img: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600" },
  { id: 8,  name: "Nutty Bliss Cake",              cat: "Nutty",      price: 499, mrp: 599, img: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600" },
  { id: 9,  name: "Dark Fantasy Chocolate Cake",   cat: "Chocolate",  price: 499, mrp: 599, img: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600" },
  { id: 10, name: "Hazelnut Cake",                 cat: "Nutty",      price: 340, mrp: 499, tag: "Best Seller", img: "https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=600" },
{ id: 11, name: "Signature Rose Cake",             cat: "Nutty",      price: 340, mrp: 499, tag: "Best Seller", img: "signarture-rose-cake.avif" },
{ id: 12, name: "Dad Cake",     cat: "Nutty",      price: 340, mrp: 499, tag: "Best Seller", img: "dad-cake.avif" },
{ id: 12, name: "Chocolate Caramel Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "choklet-ceremal-cake.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "fresh-mix-fruits.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "german-fantacy-choklet-cake.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "oreo-creamy-crumble-cake.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "nutty-bliss-cake.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "dark-fantacy-choklet.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "hazulnut.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "sweetheart-gateux.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "red-velvet.avif" },
{ id: 12, name: "Fresh Mix Fruit Cake",  cat: "Nutty",      price: 499, mrp: 499, tag: "Best Seller", img: "giaduja.avif" },

  

  // keep your commented-out cakes 11 to 16 here
];

export const CAKES = RAW_CAKES.map((c) => ({ ...c, img: cakeImg(c.img) }));

export { GALLERY } from "./images";
// Replace with REAL customer reviews
export const REVIEWS = [
  { name: " Rekha Patil", text: "I had a wonderful experience with WS Bakers! The cakes are fresh, delicious, and beautifully designed. They have a great variety of cakes and bakery items at reasonable prices. The quality and taste are excellent, and the staff is friendly and helpful.", stars: 5 },
  { name: "Pallavi Nagargoje name", text: "Amazing cakes with great taste and freshness! Beautiful designs, reasonable prices, and friendly service. WS Bakers is a perfect place for cakes and celebrations. Highly recommended!", stars: 5 },
  { name: "Mohan Mundhe name", text: "Beautiful cakes with excellent quality and taste. The designs are elegant, and the cakes are perfect for every occasion. Great bakery in Lohagaon!", stars: 5 },
  { name: "Suvarna name", text: "Fresh, tasty, and beautiful cakes at reasonable prices. Excellent service. Must try WS Bakers!", stars: 5 },
  { name: "Customer ", text: "The cake was delivered on time, properly packed, and in perfect condition. The taste was amazing, and the service was excellent.", stars: 4 },
  { name: "Navya Dhobale  ", text: "Rich chocolate flavour, soft texture, and perfect sweetness", stars: 5 },
  
];

// Optional: give a gift a nicer name or a price.
// The key is the image file name, written in lowercase with its extension.
const GIFT_INFO = {
  "choklet-bloks.avif": { name: "Chocolate Blocks" /* , price: 599 */ },
  // "another-photo.webp": { name: "Gift name" /* , price: 799 */ },
};

const prettify = (file) =>
  file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const GIFTS = giftList.map((g) => {
  const info = GIFT_INFO[g.file.toLowerCase()] || {};
  return {
    id: g.file.replace(/\.[^.]+$/, "").toLowerCase(),
    name: info.name || prettify(g.file),
    price: info.price ?? null,
    img: g.url,
  };
});
