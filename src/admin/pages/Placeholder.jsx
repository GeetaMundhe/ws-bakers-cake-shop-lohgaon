import { useAuth } from "../AuthContext";

export default function Placeholder({ item }) {
  const { admin } = useAuth();
  const Icon = item.icon;
  return (
    <div className="adm-card adm-empty">
      <Icon size={42} />
      {item.to === "dashboard" && <h2>Welcome back, {admin.name} 👋</h2>}
      <h3>{item.label}</h3>
      <p>This module is built in {item.step}. Login, sidebar and protected routes are working.</p>
    </div>
  );
}