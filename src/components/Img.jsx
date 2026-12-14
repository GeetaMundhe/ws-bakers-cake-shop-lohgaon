import { useEffect, useRef, useState } from "react";

// Shown whenever a cake or gift has no photo (or its photo is broken)
export const DEFAULT_IMG = "/uploads/products/f0c3058f3d3a9eed71be.webp";

export default function Img({ src, alt }) {
  const ref = useRef(null);
  const [bad, setBad] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setBad(false);
    const el = ref.current;
    setLoaded(Boolean(el && el.complete && el.naturalWidth > 0));
  }, [src]);

  return (
    <img
      ref={ref}
      src={!src || bad ? DEFAULT_IMG : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`fade ${loaded ? "loaded" : ""}`}
      onLoad={() => setLoaded(true)}
     onError={(e) => {
  console.log("IMAGE FAILED:", alt, src, e.currentTarget.src);
  setBad(true);
}}
    />
  );
}