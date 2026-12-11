import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import { ToastProvider } from "./Toast";
import RequireAdmin from "./RequireAdmin";
import AdminLayout from "./layout/AdminLayout";
import { NAV } from "./layout/nav";
import Login from "./pages/Login";
import Placeholder from "./pages/Placeholder";
import Categories from "./pages/Categories";
import Products from "./pages/Products";
import ProductForm from "./pages/ProductForm";
import CounterSales from "./pages/CounterSales";
import Purchases from "./pages/Purchases";
import Expenses from "./pages/Expenses";
import ProfitLoss from "./pages/ProfitLoss";
import "./admin.css";
import Orders from "./pages/Orders";

const BUILT = {
  categories: <Categories />,
  products: <Products />,
  orders: <Orders />,
  "counter-sales": <CounterSales />,
  purchases: <Purchases />,
  expenses: <Expenses />,
  reports: <ProfitLoss />,
};

export default function AdminApp() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route element={<RequireAdmin />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id" element={<ProductForm />} />
              {NAV.map((item) => (
                <Route key={item.to} path={item.to} element={BUILT[item.to] || <Placeholder item={item} />} />
              ))}
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}