import {
  LayoutDashboard, Package, Tags, ShoppingBag, Store, Users, Boxes,
  Ticket, ShoppingCart, Wallet, TrendingUp, Settings, User,
} from "lucide-react";

export const NAV = [
  { to: "dashboard",     label: "Dashboard",        icon: LayoutDashboard, step: "Step 6" },
  { to: "products",      label: "Products",         icon: Package,         step: "Step 3" },
  { to: "categories",    label: "Categories",       icon: Tags,            step: "Step 3" },
  { to: "orders",        label: "Orders",           icon: ShoppingBag,     step: "Step 5" },
  { to: "counter-sales", label: "Counter Sales",    icon: Store,           step: "Step 4" },
  { to: "customers",     label: "Customers",        icon: Users,           step: "Step 7" },
  // { to: "inventory",     label: "Inventory",        icon: Boxes,           step: "Step 7" },
  // { to: "coupons",       label: "Offers & Coupons", icon: Ticket,          step: "Step 7" },
  { to: "purchases",     label: "Purchases",        icon: ShoppingCart,    step: "Step 4" },
  { to: "expenses",      label: "Expenses",         icon: Wallet,          step: "Step 4" },
  { to: "reports",       label: "Profit & Reports", icon: TrendingUp,      step: "Step 4" },
  // { to: "settings",      label: "Shop Settings",    icon: Settings,        step: "Step 7" },
  { to: "profile",       label: "Admin Profile",    icon: User,            step: "Step 7" },
];