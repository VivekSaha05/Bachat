import {
  ArrowLeftRight,
  CalendarCheck,
  ChartColumn,
  House,
  Settings,
  Target,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  /** Shorter label for the mobile tab bar. */
  shortLabel: string;
  icon: LucideIcon;
}

export const NAV_ITEMS = {
  dashboard: { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: House },
  transactions: {
    href: "/transactions",
    label: "Transactions",
    shortLabel: "Activity",
    icon: ArrowLeftRight,
  },
  budgets: { href: "/budgets", label: "Budgets", shortLabel: "Budgets", icon: Target },
  insights: { href: "/insights", label: "Insights", shortLabel: "Insights", icon: ChartColumn },
  bills: { href: "/bills", label: "Bills", shortLabel: "Bills", icon: CalendarCheck },
  settings: { href: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
} as const satisfies Record<string, NavItem>;

export const SIDEBAR_ITEMS: NavItem[] = [
  NAV_ITEMS.dashboard,
  NAV_ITEMS.transactions,
  NAV_ITEMS.budgets,
  NAV_ITEMS.insights,
  NAV_ITEMS.bills,
  NAV_ITEMS.settings,
];

/** Mobile tab bar: two on each side of the + button; the rest live under "More". */
export const TAB_ITEMS_LEFT: NavItem[] = [NAV_ITEMS.dashboard, NAV_ITEMS.transactions];
export const TAB_ITEMS_RIGHT: NavItem[] = [NAV_ITEMS.budgets];
export const MORE_ITEMS: NavItem[] = [NAV_ITEMS.bills, NAV_ITEMS.insights, NAV_ITEMS.settings];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
