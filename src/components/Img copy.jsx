import { useState } from "react";

export default function Img({ src, alt }) {
  const [bad, setBad] = useState(false);
  return bad
    ? <div className="ph">🎂</div>
    : <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} />;
}