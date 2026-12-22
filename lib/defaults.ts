import { colorForType, type CategoryType } from "@/lib/category-types";
import type { CategoryIconName } from "@/lib/icons";

export interface DefaultCategory {
  /** Stable id, so seeding is idempotent and code can refer to e.g. the card bill. */
  id: string;
  name: string;
  type: CategoryType;
  icon: CategoryIconName;
}

/** Ids the app's logic depends on. */
export const CREDIT_CARD_BILL_CATEGORY_ID = "credit-card-bill";
/** SIPs and investments. It was the only savings category at first, hence the id. */
export const SAVINGS_CATEGORY_ID = "savings";
export const EMERGENCY_FUND_CATEGORY_ID = "emergency-fund";
export const OTHER_SAVINGS_CATEGORY_ID = "other-savings";

export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  // Mandatory bills
  { id: "rent", name: "Rent", type: "mandatory", icon: "house" },
  { id: "electricity", name: "Electricity bill", type: "mandatory", icon: "zap" },
  { id: "water", name: "Water bill", type: "mandatory", icon: "droplet" },
  { id: "mobile", name: "Mobile recharge", type: "mandatory", icon: "smartphone" },
  { id: "internet", name: "Internet / WiFi", type: "mandatory", icon: "wifi" },
  {
    id: CREDIT_CARD_BILL_CATEGORY_ID,
    name: "Credit card bill",
    type: "mandatory",
    icon: "credit-card",
  },
  { id: "loan-emi", name: "Loan / EMI", type: "mandatory", icon: "landmark" },
  { id: "insurance", name: "Insurance", type: "mandatory", icon: "shield-check" },
  { id: "gas", name: "Gas / LPG", type: "mandatory", icon: "flame" },
  { id: "home-help", name: "Maid / Cook / Laundry", type: "mandatory", icon: "hand-helping" },
  // Daily needs
  { id: "groceries", name: "Groceries", type: "needs", icon: "shopping-basket" },
  { id: "food", name: "Food (home / tiffin / office)", type: "needs", icon: "soup" },
  { id: "transport", name: "Transport (fuel / cab / metro)", type: "needs", icon: "car" },
  { id: "health", name: "Medicines / Health", type: "needs", icon: "pill" },
  { id: "personal-care", name: "Personal care", type: "needs", icon: "scissors" },
  { id: "household", name: "Household items", type: "needs", icon: "spray-can" },
  { id: "family", name: "Family / Sent home", type: "needs", icon: "heart-handshake" },
  // Lifestyle
  {
    id: "eating-out",
    name: "Eating out / Swiggy / Zomato",
    type: "lifestyle",
    icon: "utensils-crossed",
  },
  { id: "shopping", name: "Shopping (clothes / gadgets)", type: "lifestyle", icon: "shopping-bag" },
  { id: "entertainment", name: "Entertainment / Movies", type: "lifestyle", icon: "clapperboard" },
  { id: "subscriptions", name: "Subscriptions / OTT", type: "lifestyle", icon: "tv" },
  { id: "fitness", name: "Gym / Fitness", type: "lifestyle", icon: "dumbbell" },
  { id: "travel", name: "Trips / Travel", type: "lifestyle", icon: "plane" },
  { id: "gifts", name: "Gifts / Parties", type: "lifestyle", icon: "gift" },
  { id: "misc", name: "Other / Misc", type: "lifestyle", icon: "package" },
  // Savings
  {
    id: SAVINGS_CATEGORY_ID,
    name: "SIP / Investment",
    type: "savings",
    icon: "trending-up",
  },
  {
    id: EMERGENCY_FUND_CATEGORY_ID,
    name: "Emergency fund",
    type: "savings",
    icon: "shield-check",
  },
  { id: OTHER_SAVINGS_CATEGORY_ID, name: "Other savings", type: "savings", icon: "piggy-bank" },
];

/** Firestore fields for a seeded category (timestamps are added by the writer). */
export function defaultCategoryFields(category: DefaultCategory, order: number) {
  return {
    name: category.name,
    type: category.type,
    monthlyBudget: null,
    icon: category.icon,
    color: colorForType(category.type),
    order,
    archived: false,
    isDefault: true,
  };
}

export interface PaymentMethod {
  id: string;
  name: string;
}

/** The credit card method has a fixed id: card spend and double-counting checks rely on it. */
export const CREDIT_CARD_METHOD_ID = "credit-card";

export const DEFAULT_PAYMENT_METHODS: readonly PaymentMethod[] = [
  { id: "upi", name: "UPI" },
  { id: "cash", name: "Cash" },
  { id: "debit-card", name: "Debit card" },
  { id: CREDIT_CARD_METHOD_ID, name: "Credit card" },
  { id: "net-banking", name: "Net banking" },
  { id: "wallet", name: "Wallet / Other" },
];

export const INCOME_SOURCES = [
  "salary",
  "bonus",
  "freelance",
  "refund",
  "interest",
  "other",
] as const;
export type IncomeSource = (typeof INCOME_SOURCES)[number];

export const INCOME_SOURCE_META: Record<IncomeSource, { label: string; icon: CategoryIconName }> = {
  salary: { label: "Salary", icon: "briefcase-business" },
  bonus: { label: "Bonus", icon: "party-popper" },
  freelance: { label: "Freelance", icon: "laptop" },
  refund: { label: "Refund", icon: "undo-2" },
  interest: { label: "Interest", icon: "percent" },
  other: { label: "Other", icon: "coins" },
};

export const CREDIT_CARD_MODES = ["perPurchase", "billOnly"] as const;
export type CreditCardMode = (typeof CREDIT_CARD_MODES)[number];

export const CREDIT_CARD_MODE_META: Record<CreditCardMode, { title: string; description: string }> =
  {
    perPurchase: {
      title: "I log every card purchase",
      description:
        "Add each swipe as it happens. When you pay the card bill, don't add it again — it's already counted.",
    },
    billOnly: {
      title: "I only log the monthly card bill",
      description: "Add one expense when you pay the bill. Less detail, less typing.",
    },
  };
