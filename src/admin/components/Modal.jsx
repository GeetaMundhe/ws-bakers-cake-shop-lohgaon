import { X } from "lucide-react";

export default function Modal({ title, onClose, children, size }) {
  return (
    <div className="adm-modal-bg" onClick={onClose}>
      <div className={`adm-modal ${size === "xl" ? "xl" : "wide"}`} onClick={(e) => e.stopPropagation()}>
        <div className="adm-modal-head">
          <h3>{title}</h3>
          <button type="button" className="adm-iconbtn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}