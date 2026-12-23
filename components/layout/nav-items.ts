import {
  CalendarCheck,
  ChartPie,
  House,
  ReceiptText,
  Settings,
  Target,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS = {
  home: { href: "/dashboard", label: "Home", icon: House },
  charts: { href: "/insights", label: "Charts", icon: ChartPie },
  history: { href: "/transactions", label: "History", icon: ReceiptText },
  plan: { href: "/budgets", label: "Plan", icon: Target },
  bills: { href: "/bills", label: "Bills", icon: CalendarCheck },
  settings: { href: "/settings", label: "Settings", icon: Settings },
} as const satisfies Record<string, NavItem>;

export const SIDEBAR_ITEMS: NavItem[] = Object.values(NAV_ITEMS);

/** Mobile tab bar: everything except Settings, which is in the account menu. */
export const TAB_ITEMS: NavItem[] = [
  NAV_ITEMS.home,
  NAV_ITEMS.charts,
  NAV_ITEMS.history,
  NAV_ITEMS.plan,
  NAV_ITEMS.bills,
];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
