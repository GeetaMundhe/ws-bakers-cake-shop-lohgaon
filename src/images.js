const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });

const galleryFiles = import.meta.glob(
  "/src/assets/gallery/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP,AVIF,GIF}",
  { eager: true, query: "?url", import: "default" }
);

// "/src/**/cakes/" finds the folder even if it is spelled assets or assests
const cakeFiles = import.meta.glob(
  "/src/**/cakes/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP,AVIF,GIF}",
  { eager: true, query: "?url", import: "default" }
);

export const GALLERY = Object.keys(galleryFiles).sort(natural).map((k) => galleryFiles[k]);

const cakeMap = {};
for (const path in cakeFiles) {
  cakeMap[path.split("/").pop().toLowerCase()] = cakeFiles[path];
}

// Pass a file name like "pineapple.webp" (or a full https link)
export const cakeImg = (ref) => {
  if (!ref) return "";
  if (/^https?:\/\//.test(ref)) return ref;
  return cakeMap[ref.toLowerCase()] || "";
};

// Temporary check. Delete this line once all cake photos show
console.log("cake files found:", Object.keys(cakeMap));


const giftFiles = import.meta.glob(
  "/src/**/gifts/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP,AVIF,GIF}",
  { eager: true, query: "?url", import: "default" }
);

const giftMap = {};
for (const path in giftFiles) {
  giftMap[path.split("/").pop().toLowerCase()] = giftFiles[path];
}

export const giftImg = (ref) => {
  if (!ref) return "";
  if (/^https?:\/\//.test(ref)) return ref;
  return giftMap[ref.toLowerCase()] || "";
};

export const giftList = Object.keys(giftFiles)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .map((p) => ({ file: p.split("/").pop(), url: giftFiles[p] }));