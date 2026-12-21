"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  BookOpen,
  ShoppingCart,
  Calendar,
  BarChart3,
  Bell,
  Settings,
  Sparkles,
  Package,
  Presentation,
  Store,
  Home,
  Images,
  UserPlus,
  ListTree,
  ScrollText,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";

const menuItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, group: "store" },
  { name: "Products", href: "/products", icon: Package, group: "store" },
  { name: "Website Customers", href: "/users", icon: Users, group: "store" },
  { name: "Store Orders", href: "/store-orders", icon: Store, group: "store" },
  {
    name: "Returns & Replacements",
    href: "/store-returns",
    icon: RotateCcw,
    group: "store",
  },
  {
    name: "Orders Recycle Bin",
    href: "/store-orders-recycle-bin",
    icon: Trash2,
    group: "store",
    superadminOnly: true,
  },
  { name: "Home Page", href: "/home-page", icon: Home, group: "store" },
  { name: "Blogs", href: "/blogs", icon: BookOpen, group: "store" },
  { name: "Category Banners", href: "/category-banners", icon: Images, group: "store" },
  { name: "Dropdown Menu", href: "/nav-menu", icon: ListTree, group: "store" },
  { name: "Create Admin Account", href: "/admin-users", icon: UserPlus, group: "store", superadminOnly: true },
  { name: "Activity Log", href: "/activity-log", icon: ScrollText, group: "store", hideFromUser: true },
  { name: "Query Tracker", href: "/queries", icon: MessageSquare, group: "tools" },
  { name: "PPT Builder", href: "/ppt-builder", icon: Presentation, group: "tools" },
  { name: "Recommendations", href: "/recommendations", icon: Sparkles, group: "tools" },
  { name: "Courses", href: "/courses", icon: BookOpen, group: "tools" },
  { name: "Orders", href: "/orders", icon: ShoppingCart, group: "tools" },
  { name: "Events & Content", href: "/events", icon: Calendar, group: "tools" },
  { name: "Reports", href: "/reports", icon: BarChart3, group: "tools" },
  { name: "Notifications", href: "/notifications", icon: Bell, group: "tools" },
  { name: "Settings", href: "/settings", icon: Settings, group: "tools" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const role = useAuthStore((state) => state.user?.role);
  const items = menuItems.filter((item) => {
    if ("superadminOnly" in item && item.superadminOnly) return role === "superadmin";
    if ("hideFromUser" in item && item.hideFromUser) return role !== "user";
    return true;
  });
  const storeItems = items.filter((item) => item.group === "store");
  const toolItems = items.filter((item) => item.group === "tools");

  const renderItem = (item: (typeof menuItems)[number]) => {
    const Icon = item.icon;
    const path = pathname || "";
    const isActive = path === item.href || path.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch
        className={cn(
          "flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors",
          isActive
            ? "bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white shadow-md"
            : "text-gray-700 hover:bg-spiritual-lightGold",
        )}
      >
        <Icon className="w-5 h-5 shrink-0" />
        <span className="font-medium text-sm">{item.name}</span>
      </Link>
    );
  };

  return (
    <aside className="w-64 bg-white shadow-lg h-screen fixed left-0 top-0 overflow-y-auto">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-spiritual-darkPurple">Tathasstu</h1>
        <p className="text-sm text-gray-500 mt-1">Admin Panel</p>
      </div>

      <nav className="p-4 space-y-1">
        <p className="px-4 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
          Website store
        </p>
        {storeItems.map(renderItem)}

        <p className="px-4 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
          Other tools
        </p>
        {toolItems.map(renderItem)}
      </nav>
    </aside>
  );
}
