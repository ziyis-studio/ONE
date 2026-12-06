import { api, accessToken } from "./api";
import type {
  FinanceLedger,
  FinanceQuery,
  FinanceCommand,
  FinanceSnapshot,
  FinanceCurrency,
} from "../domain/finance";
export const FINANCE_DEMO_KEY = "one-finance-v1:demo";
export const expenseCategories = [
  "Food & drinks",
  "Groceries",
  "Transport",
  "Shopping",
  "Housing",
  "Bills",
  "Health",
  "Education",
  "Entertainment",
  "Gifts",
  "Other",
];
export const incomeCategories = [
  "Allowance",
  "Salary",
  "Freelance",
  "Gift",
  "Refund",
  "Other",
];
export const accountLabels = {
  cash: "Cash",
  bank: "Bank account",
  ewallet: "E-wallet",
  other: "Other",
};
export function money(amount: number, currency: FinanceCurrency) {
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount / 100);
}
/** Input hint only; the API validates integer minor units again. */
export function parseMoney(value: string, signed = false): number | null {
  const v = value.trim();
  if (!(signed ? /^-?\d{1,10}(\.\d{1,2})?$/ : /^\d{1,10}(\.\d{1,2})?$/).test(v))
    return null;
  const negative = v.startsWith("-"),
    [whole, fraction = ""] = v.replace("-", "").split(".");
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return n <= 100_000_000_000 ? (negative ? -n : n) : null;
}
export function shiftMonth(month: string, delta: number) {
  const d = new Date(month + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 7);
}
export function monthLabel(month: string) {
  return new Date(month + "-01T12:00:00Z").toLocaleDateString("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function sampleFinance(today: string): FinanceLedger {
  const cash = "c23a2133-5be4-41f9-83a9-3ece58aa3121",
    bank = "c23a2133-5be4-41f9-83a9-3ece58aa3122";
  return {
    accounts: [
      {
        id: cash,
        name: "Everyday cash",
        kind: "cash",
        currency: "MYR",
        openingMinor: 20000,
        archived: false,
        version: 1,
      },
      {
        id: bank,
        name: "Main account",
        kind: "bank",
        currency: "MYR",
        openingMinor: 150000,
        archived: false,
        version: 1,
      },
    ],
    entries: [
      {
        id: "d23a2133-5be4-41f9-83a9-3ece58aa3121",
        kind: "expense",
        amountMinor: 1850,
        date: today,
        accountId: cash,
        toAccountId: null,
        category: "Food & drinks",
        note: "Lunch with a friend",
        version: 1,
      },
      {
        id: "d23a2133-5be4-41f9-83a9-3ece58aa3122",
        kind: "expense",
        amountMinor: 4200,
        date: today.slice(0, 8) + "01",
        accountId: bank,
        toAccountId: null,
        category: "Groceries",
        note: "Weekly groceries",
        version: 1,
      },
      {
        id: "d23a2133-5be4-41f9-83a9-3ece58aa3123",
        kind: "income",
        amountMinor: 50000,
        date: today.slice(0, 8) + "01",
        accountId: bank,
        toAccountId: null,
        category: "Allowance",
        note: "Monthly allowance",
        version: 1,
      },
    ],
    budgets: [
      { month: today.slice(0, 7), currency: "MYR", amountMinor: 100000 },
    ],
  };
}
export function demoFinance(today: string): FinanceLedger {
  const raw = localStorage.getItem(FINANCE_DEMO_KEY);
  if (raw) return JSON.parse(raw);
  const seed = sampleFinance(today);
  localStorage.setItem(FINANCE_DEMO_KEY, JSON.stringify(seed));
  return seed;
}
export async function financeRequest(
  demo: boolean,
  today: string,
  query: FinanceQuery,
  options: {
    command?: FinanceCommand;
    action?: "snapshot" | "backup" | "csv";
    signal?: AbortSignal;
  } = {},
): Promise<{
  ledger?: FinanceLedger;
  snapshot?: FinanceSnapshot;
  csv?: string;
  saved?: boolean;
}> {
  const { command, action = "snapshot", signal } = options;
  if (demo) {
    const result = await api<{
      ledger: FinanceLedger;
      snapshot: FinanceSnapshot;
      csv?: string;
    }>("/v1/sample/finance", "", {
      method: "POST",
      body: JSON.stringify({
        ledger: demoFinance(today),
        query,
        command,
        action,
      }),
      signal,
    });
    if (command) {
      localStorage.setItem(FINANCE_DEMO_KEY, JSON.stringify(result.ledger));
      window.dispatchEvent(new Event("one-finance"));
    }
    return result;
  }
  const token = await accessToken();
  if (command) {
    await api("/v1/finance", token, {
      method: "POST",
      body: JSON.stringify(command),
    });
    return { saved: true };
  }
  if (action === "backup")
    return {
      ledger: await api<FinanceLedger>("/v1/finance/backup", token, { signal }),
    };
  const params = new URLSearchParams(
    Object.entries(query)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)]),
  );
  if (action === "csv")
    return await api<{ csv: string }>("/v1/finance/export?" + params, token, {
      signal,
    });
  return {
    snapshot: await api<FinanceSnapshot>("/v1/finance?" + params, token, {
      signal,
    }),
  };
}
export function saveDownload(
  content: string,
  name: string,
  type = "text/csv;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function validateFinanceBackup(
  demo: boolean,
  today: string,
  ledger: unknown,
) {
  if (demo) {
    await api("/v1/sample/finance", "", {
      method: "POST",
      body: JSON.stringify({
        ledger,
        query: { month: today.slice(0, 7), currency: "MYR" },
        action: "backup",
      }),
    });
  } else
    await api("/v1/finance/validate", await accessToken(), {
      method: "POST",
      body: JSON.stringify({ ledger }),
    });
}
export async function ledgerBackup(demo: boolean, today: string) {
  return (
    await financeRequest(
      demo,
      today,
      {
        month: today.slice(0, 7),
        currency: "MYR",
        kind: "all",
        q: "",
        offset: 0,
      },
      { action: "backup" },
    )
  ).ledger;
}
