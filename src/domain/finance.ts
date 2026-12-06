/** Public ledger API contract. Financial rules and persistence live in planner-api. */
export const financeCurrencies = [
  "MYR",
  "USD",
  "SGD",
  "CNY",
  "EUR",
  "GBP",
] as const;
export type FinanceCurrency = (typeof financeCurrencies)[number];
export type FinanceKind = "expense" | "income" | "transfer";
export type FinanceAccount = {
  id: string;
  name: string;
  kind: "cash" | "bank" | "ewallet" | "other";
  currency: FinanceCurrency;
  openingMinor: number;
  archived: boolean;
  version: number;
};
export type FinanceEntry = {
  id: string;
  kind: FinanceKind;
  amountMinor: number;
  date: string;
  accountId: string;
  toAccountId: string | null;
  category: string | null;
  note: string;
  version: number;
};
export type FinanceBudget = {
  month: string;
  currency: FinanceCurrency;
  amountMinor: number;
};
export type FinanceLedger = {
  accounts: FinanceAccount[];
  entries: FinanceEntry[];
  budgets: FinanceBudget[];
};
export type FinanceQuery = {
  month: string;
  currency: FinanceCurrency;
  kind: "all" | FinanceKind;
  accountId?: string;
  category?: string;
  q: string;
  offset: number;
};
export type FinanceSnapshot = {
  month: string;
  currency: FinanceCurrency;
  accounts: (FinanceAccount & { balanceMinor: number })[];
  entries: FinanceEntry[];
  total: number;
  summary: {
    incomeMinor: number;
    expenseMinor: number;
    balanceMinor: number;
    budgetMinor: number;
  };
  categories: { name: string; amountMinor: number }[];
  categoryOptions: { kind: string; name: string }[];
  trend: { month: string; incomeMinor: number; expenseMinor: number }[];
};
export type FinanceCommand =
  | {
      type: "account.save";
      account: Omit<FinanceAccount, "version">;
      expectedVersion: number;
    }
  | {
      type: "account.delete" | "entry.delete";
      id: string;
      expectedVersion: number;
    }
  | {
      type: "entry.save";
      entry: Omit<FinanceEntry, "version">;
      expectedVersion: number;
    }
  | { type: "budget.set"; budget: FinanceBudget }
  | { type: "restore"; ledger: unknown; asCopy: boolean; restoreKey: string };
