import { createContext, useContext, useState, useCallback, useMemo } from "react";

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((type, text) => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, type, text }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 4000);
  }, []);

  const toast = useMemo(
    () => ({ success: (t) => push("ok", t), error: (t) => push("err", t) }),
    [push]
  );

  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="adm-toasts">
        {items.map((i) => <div key={i.id} className={`adm-toast ${i.type}`}>{i.text}</div>)}
      </div>
    </Ctx.Provider>
  );
}