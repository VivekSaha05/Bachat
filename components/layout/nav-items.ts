import {
  CalendarCheck,
  ChartColumn,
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
  history: { href: "/transactions", label: "History", icon: ReceiptText },
  plan: { href: "/budgets", label: "Plan", icon: Target },
  bills: { href: "/bills", label: "Bills", icon: CalendarCheck },
  charts: { href: "/insights", label: "Charts", icon: ChartColumn },
  settings: { href: "/settings", label: "Settings", icon: Settings },
} as const satisfies Record<string, NavItem>;

export const SIDEBAR_ITEMS: NavItem[] = Object.values(NAV_ITEMS);

/**
 * Mobile tab bar: two on each side of the + button, and nothing hidden behind a "More" menu.
 * Charts are linked from Home, Settings from the account menu.
 */
export const TAB_ITEMS_LEFT: NavItem[] = [NAV_ITEMS.home, NAV_ITEMS.history];
export const TAB_ITEMS_RIGHT: NavItem[] = [NAV_ITEMS.plan, NAV_ITEMS.bills];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
