import { useEffect, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Plus,
  Wallet,
  Search,
  Download,
  RefreshCw,
  SlidersHorizontal,
  PencilLine,
  Target,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useOne } from "../lib/workspace";
import { useViewState } from "../lib/view-state";
import { ChartEntrance } from "../lib/chart-entrance";
import {
  financeRequest,
  money,
  monthLabel,
  shiftMonth,
  saveDownload,
  accountLabels,
} from "../lib/finance";
import { financeCurrencies } from "../domain/finance";
import type {
  FinanceQuery,
  FinanceSnapshot,
  FinanceCommand,
  FinanceCurrency,
} from "../domain/finance";
import { PageIntro } from "./Pages";
import { SelectField } from "./SelectField";
import { Empty, Spinner } from "./ui";
import FinanceEditor from "./FinanceEditor";
import type { FinanceEditorTarget } from "./FinanceEditor";
import "./finance.css";
const entryIcons = {
  expense: ArrowUpRight,
  income: ArrowDownLeft,
  transfer: ArrowRightLeft,
};
export default function Finance() {
  const { demo, today, notify } = useOne();
  const [query, setQuery] = useViewState<FinanceQuery>("finance.query", {
    month: today.slice(0, 7),
    currency: "MYR",
    kind: "all",
    q: "",
    offset: 0,
  });
  const [allCategories, setAllCategories] = useState(false),
    [version, setVersion] = useState(0),
    [result, setResult] = useState<{
      key: string;
      data: FinanceSnapshot;
    } | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [target, setTarget] = useState<FinanceEditorTarget | null>(null),
    [exporting, setExporting] = useState(false);
  const locked = useRef(false),
    key = JSON.stringify(query) + ":" + version;
  const change = (patch: Partial<FinanceQuery>) =>
    setQuery((v) => ({ ...v, ...patch, offset: patch.offset ?? 0 }));
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const timer = setTimeout(
      () => {
        void financeRequest(demo, today, query, { signal: controller.signal })
          .then((r) => {
            if (!controller.signal.aborted && r.snapshot)
              setResult({ key, data: r.snapshot });
          })
          .catch((e) => {
            if (!controller.signal.aborted)
              setError(
                e instanceof Error ? e.message : "Could not load your ledger.",
              );
          })
          .finally(() => {
            if (!controller.signal.aborted) setLoading(false);
          });
      },
      query.q ? 180 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, demo, today]);
  useEffect(() => {
    const sync = () => setVersion((v) => v + 1);
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const current = result?.data;
  const data =
      current?.month === query.month && current.currency === query.currency
        ? current
        : undefined,
    shown = result?.key === key ? data : null;
  async function save(command: FinanceCommand) {
    if (locked.current) throw new Error("A save is already in progress.");
    locked.current = true;
    try {
      await financeRequest(demo, today, query, { command });
      if (
        command.type === "account.save" &&
        command.account.currency !== query.currency
      )
        change({
          currency: command.account.currency,
          accountId: undefined,
          category: undefined,
        });
      if (query.offset) change({ offset: 0 });
      setVersion((v) => v + 1);
      notify(
        command.type.endsWith("delete")
          ? "Removed from your ledger."
          : "Ledger updated.",
      );
    } finally {
      locked.current = false;
    }
  }
  async function exportCsv() {
    setExporting(true);
    try {
      const r = await financeRequest(demo, today, query, { action: "csv" });
      if (r.csv)
        saveDownload(r.csv, `one-ledger-${query.month}-${query.currency}.csv`);
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Could not export entries.",
        true,
      );
    } finally {
      setExporting(false);
    }
  }
  const active =
    data?.accounts.filter(
      (a) => a.currency === query.currency && !a.archived,
    ) || [];
  return (
    <div className="finance-page">
      <PageIntro
        title="Money"
        subtitle="A clear view of what comes in, what goes out, and what stays."
      />
      <div className="finance-toolbar">
        <div className="finance-month">
          <button
            className="icon-button"
            aria-label="Previous month"
            disabled={query.month <= "1900-01"}
            onClick={() => change({ month: shiftMonth(query.month, -1) })}
          >
            <ArrowLeft size={16} />
          </button>
          <label>
            <span className="one-visually-hidden">Ledger month</span>
            <input
              aria-label="Ledger month"
              type="month"
              min="1900-01"
              max="9998-12"
              value={query.month}
              onChange={(e) => {
                if (
                  /^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value) &&
                  e.target.value >= "1900-01" &&
                  e.target.value <= "9998-12"
                )
                  change({ month: e.target.value });
              }}
            />
          </label>
          <button
            className="icon-button"
            aria-label="Next month"
            disabled={query.month >= "9998-12"}
            onClick={() => change({ month: shiftMonth(query.month, 1) })}
          >
            <ArrowRight size={16} />
          </button>
          {query.month !== today.slice(0, 7) && (
            <button
              className="text-button"
              onClick={() => change({ month: today.slice(0, 7) })}
            >
              This month
            </button>
          )}
        </div>
        <div className="finance-toolbar-actions">
          <SelectField
            label="Ledger currency"
            hideLabel
            value={query.currency}
            onChange={(v) =>
              change({
                currency: v as FinanceCurrency,
                accountId: undefined,
                category: undefined,
              })
            }
            options={financeCurrencies.map((v) => ({ value: v, label: v }))}
          />
          <button
            className="icon-button"
            aria-label="Refresh ledger"
            disabled={loading}
            onClick={() => setVersion((v) => v + 1)}
          >
            <RefreshCw size={15} />
          </button>
          <button
            className="secondary-button"
            onClick={() => void exportCsv()}
            disabled={!shown || exporting}
          >
            {exporting ? <Spinner size={14} /> : <Download size={14} />}Export
          </button>
          <button
            className="primary-button"
            onClick={() =>
              setTarget(active.length ? { kind: "entry" } : { kind: "account" })
            }
            disabled={!shown}
          >
            <Plus size={15} />
            {data?.accounts.some(
              (a) => a.currency === query.currency && !a.archived,
            )
              ? "Add entry"
              : "Add account"}
          </button>
        </div>
      </div>
      {error ? (
        <div className="finance-error" role="alert">
          <strong>Couldn’t load your ledger</strong>
          <p>{error}</p>
          <button
            className="secondary-button"
            onClick={() => setVersion((v) => v + 1)}
          >
            <RefreshCw size={14} />
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="finance-loading" role="status">
          <Spinner />
          Loading your ledger…
        </div>
      ) : (
        <div className="finance-content" aria-busy={loading}>
          {loading && (
            <div className="finance-refresh" role="status">
              <Spinner size={14} />
              Updating ledger…
            </div>
          )}
          <section className="finance-summary" aria-label="Monthly overview">
            <Metric
              title="Recorded balance"
              value={money(data.summary.balanceMinor, query.currency)}
              icon={Wallet}
              detail="All dates · all accounts"
            />
            <Metric
              title="Income"
              value={money(data.summary.incomeMinor, query.currency)}
              icon={ArrowDownLeft}
              detail={monthLabel(query.month)}
              tone="income"
            />
            <Metric
              title="Expenses"
              value={money(data.summary.expenseMinor, query.currency)}
              icon={ArrowUpRight}
              detail={monthLabel(query.month)}
              tone="expense"
            />
            <Metric
              title="Net this month"
              value={money(
                data.summary.incomeMinor - data.summary.expenseMinor,
                query.currency,
              )}
              icon={TrendingUp}
              detail="Income minus expenses · transfers excluded"
            />
          </section>
          <section
            className="finance-accounts"
            aria-labelledby="finance-accounts-title"
          >
            <header>
              <div>
                <h2 id="finance-accounts-title">Your accounts</h2>
                <p>
                  Balances in {query.currency}. Each currency stays separate.
                </p>
              </div>
              <button
                className="text-button"
                onClick={() => setTarget({ kind: "account" })}
                disabled={loading}
              >
                <Plus size={14} />
                Add account
              </button>
            </header>
            <div className="finance-account-grid">
              {data.accounts
                .filter((a) => a.currency === query.currency)
                .map((a) => (
                  <button
                    key={a.id}
                    className={
                      "finance-account" + (a.archived ? " is-archived" : "")
                    }
                    onClick={() => setTarget({ kind: "account", value: a })}
                    disabled={loading}
                    aria-label={"Edit account " + a.name}
                  >
                    <span className="finance-account-icon">
                      <Wallet size={17} />
                    </span>
                    <span>
                      <strong>{a.name}</strong>
                      <small>
                        {a.archived ? "Archived" : accountLabels[a.kind]}
                      </small>
                    </span>
                    <b>{money(a.balanceMinor, a.currency)}</b>
                    <PencilLine size={13} />
                  </button>
                ))}
              {!data.accounts.some((a) => a.currency === query.currency) && (
                <Empty
                  title="Give your money a place"
                  detail="Add a cash, bank or e-wallet account to start recording."
                  action={() => setTarget({ kind: "account" })}
                  label="Add an account"
                />
              )}
            </div>
          </section>
          <div className="finance-insights">
            <section
              className="finance-panel"
              aria-labelledby="finance-spending-title"
            >
              <header>
                <h2 id="finance-spending-title">Where it went</h2>
                <span>{monthLabel(query.month)}</span>
              </header>
              <ChartEntrance
                className="finance-categories"
                replayKey={query.month + query.currency}
              >
                {data.categories.length ? (
                  data.categories
                    .slice(0, allCategories ? undefined : 6)
                    .map((c, i) => (
                      <button
                        key={c.name}
                        className="finance-category"
                        disabled={loading}
                        onClick={() =>
                          change({
                            kind: "expense",
                            category:
                              query.category === c.name ? undefined : c.name,
                          })
                        }
                        aria-pressed={query.category === c.name}
                      >
                        <span>
                          <i style={{ opacity: 1 - i * 0.1 }} />
                          {c.name}
                        </span>
                        <b>{money(c.amountMinor, query.currency)}</b>
                        <div>
                          <i
                            data-chart-enter="bar-x"
                            style={{
                              width:
                                (c.amountMinor /
                                  Math.max(1, data.summary.expenseMinor)) *
                                  100 +
                                "%",
                              opacity: 1 - i * 0.1,
                            }}
                          />
                        </div>
                      </button>
                    ))
                ) : (
                  <Empty
                    title="No spending this month"
                    detail="Your expense categories will appear here."
                  />
                )}
              </ChartEntrance>
              {data.categories.length > 6 && (
                <button
                  className="text-button finance-category-more"
                  onClick={() => setAllCategories((v) => !v)}
                >
                  {allCategories
                    ? "Show less"
                    : "Show all " + data.categories.length + " categories"}
                </button>
              )}
            </section>
            <section
              className="finance-panel finance-budget"
              aria-labelledby="finance-budget-title"
            >
              <header>
                <h2 id="finance-budget-title">Monthly budget</h2>
                <button
                  className="icon-button"
                  aria-label="Edit monthly budget"
                  disabled={loading}
                  onClick={() => setTarget({ kind: "budget" })}
                >
                  <PencilLine size={15} />
                </button>
              </header>
              <span className="finance-budget-icon">
                <Target size={24} />
              </span>
              {data.summary.budgetMinor > 0 ? (
                <>
                  <strong>
                    {money(
                      Math.max(
                        0,
                        data.summary.budgetMinor - data.summary.expenseMinor,
                      ),
                      query.currency,
                    )}
                  </strong>
                  <p>
                    {data.summary.expenseMinor > data.summary.budgetMinor
                      ? money(
                          data.summary.expenseMinor - data.summary.budgetMinor,
                          query.currency,
                        ) + " over budget"
                      : "left to spend this month"}
                  </p>
                  <div className="finance-budget-track">
                    <i
                      style={{
                        width:
                          Math.min(
                            100,
                            (data.summary.expenseMinor /
                              data.summary.budgetMinor) *
                              100,
                          ) + "%",
                      }}
                    />
                  </div>
                  <small>
                    {money(data.summary.expenseMinor, query.currency)} of{" "}
                    {money(data.summary.budgetMinor, query.currency)}
                  </small>
                </>
              ) : (
                <>
                  <strong>A little room to plan</strong>
                  <p>Set a spending limit for this month.</p>
                  <button
                    className="secondary-button"
                    onClick={() => setTarget({ kind: "budget" })}
                    disabled={loading}
                  >
                    Set budget
                    <ChevronRight size={14} />
                  </button>
                </>
              )}
            </section>
            <section
              className="finance-panel"
              aria-labelledby="finance-cashflow-title"
            >
              <header>
                <h2 id="finance-cashflow-title">Cash flow</h2>
                <span>Last 6 months</span>
              </header>
              <Cashflow data={data} />
              <div className="finance-chart-legend">
                <span className="income">Income</span>
                <span className="expense">Expenses</span>
              </div>
            </section>
          </div>
          <section
            className="finance-panel finance-transactions"
            aria-labelledby="finance-entries-title"
          >
            <header>
              <div>
                <h2 id="finance-entries-title">Transactions</h2>
                <span>
                  {monthLabel(query.month)} · {data.total}{" "}
                  {data.total === 1 ? "entry" : "entries"} matching filters
                </span>
              </div>
              <SlidersHorizontal size={16} />
            </header>
            <div className="finance-filters">
              <label className="finance-search">
                <Search size={15} />
                <input
                  aria-label="Search transactions"
                  value={query.q}
                  onChange={(e) => change({ q: e.target.value })}
                  placeholder="Search notes, categories or accounts…"
                  maxLength={200}
                />
              </label>
              <SelectField
                label="Entry type filter"
                hideLabel
                value={query.kind}
                onChange={(v) =>
                  change({
                    kind: v as FinanceQuery["kind"],
                    category: undefined,
                  })
                }
                options={[
                  { value: "all", label: "All types" },
                  { value: "expense", label: "Expenses" },
                  { value: "income", label: "Income" },
                  { value: "transfer", label: "Transfers" },
                ]}
              />
              <SelectField
                label="Account filter"
                hideLabel
                value={query.accountId || "all"}
                onChange={(v) =>
                  change({ accountId: v === "all" ? undefined : v })
                }
                options={[
                  { value: "all", label: "All accounts" },
                  ...data.accounts
                    .filter((a) => a.currency === query.currency)
                    .map((a) => ({ value: a.id, label: a.name })),
                ]}
              />
              {(query.kind !== "all" ||
                query.accountId ||
                query.category ||
                query.q) && (
                <button
                  className="text-button"
                  onClick={() =>
                    change({
                      kind: "all",
                      accountId: undefined,
                      category: undefined,
                      q: "",
                    })
                  }
                >
                  Clear filters{query.category ? " · " + query.category : ""}
                </button>
              )}
            </div>
            {!shown ? (
              <div className="finance-loading">
                <Spinner size={20} />
                Loading entries…
              </div>
            ) : shown.entries.length ? (
              <div className="finance-entry-list">
                {shown.entries.map((e) => {
                  const Icon = entryIcons[e.kind],
                    a = data.accounts.find((a) => a.id === e.accountId),
                    to = data.accounts.find((a) => a.id === e.toAccountId);
                  return (
                    <button
                      key={e.id}
                      className={"finance-entry " + e.kind}
                      aria-label={
                        "Edit " +
                        e.kind +
                        " " +
                        (e.category || "Transfer") +
                        " " +
                        money(e.amountMinor, query.currency)
                      }
                      onClick={() => setTarget({ kind: "entry", value: e })}
                    >
                      <span className="finance-entry-icon">
                        <Icon size={17} />
                      </span>
                      <span className="finance-entry-copy">
                        <strong>{e.category || "Transfer"}</strong>
                        <small>
                          {a?.name}
                          {to ? " → " + to.name : ""}
                          {e.note ? " · " + e.note : ""}
                        </small>
                      </span>
                      <time dateTime={e.date}>
                        {new Date(e.date + "T12:00:00Z").toLocaleDateString(
                          "en",
                          { month: "short", day: "numeric", timeZone: "UTC" },
                        )}
                      </time>
                      <b>
                        {e.kind === "expense"
                          ? "−"
                          : e.kind === "income"
                            ? "+"
                            : ""}
                        {money(e.amountMinor, query.currency)}
                      </b>
                      <PencilLine size={13} />
                    </button>
                  );
                })}
              </div>
            ) : (
              <Empty
                title={
                  query.q ||
                  query.kind !== "all" ||
                  query.accountId ||
                  query.category
                    ? "No matching entries"
                    : "Nothing recorded yet"
                }
                detail="Add an entry, choose another month, or clear the filters."
                action={
                  active.length ? () => setTarget({ kind: "entry" }) : undefined
                }
                label="Add an entry"
              />
            )}
            <footer className="finance-pagination">
              <span>
                Overview totals cover the whole month. Transfers don’t change
                your net balance.
              </span>
              <div>
                <button
                  className="icon-button"
                  aria-label="Previous transaction page"
                  disabled={loading || query.offset === 0}
                  onClick={() =>
                    change({ offset: Math.max(0, query.offset - 50) })
                  }
                >
                  <ArrowLeft size={15} />
                </button>
                <span>
                  {data.total ? Math.min(query.offset + 1, data.total) : 0}–
                  {Math.min(query.offset + 50, data.total)} of {data.total}
                </span>
                <button
                  className="icon-button"
                  aria-label="Next transaction page"
                  disabled={loading || query.offset + 50 >= data.total}
                  onClick={() => change({ offset: query.offset + 50 })}
                >
                  <ArrowRight size={15} />
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}
      {target && data && (
        <FinanceEditor
          key={target.kind + (("value" in target && target.value?.id) || "new")}
          target={target}
          data={data}
          today={today}
          onSave={save}
          onClose={() => setTarget(null)}
        />
      )}
    </div>
  );
}
function Metric({
  title,
  value,
  icon: Icon,
  detail,
  tone = "",
}: {
  title: string;
  value: string;
  icon: LucideIcon;
  detail: string;
  tone?: string;
}) {
  return (
    <article className={"finance-metric " + tone}>
      <header>
        <span>{title}</span>
        <Icon size={17} />
      </header>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}
function Cashflow({ data }: { data: FinanceSnapshot }) {
  const max = Math.max(
    1,
    ...data.trend.flatMap((v) => [v.incomeMinor, v.expenseMinor]),
  );
  return (
    <ChartEntrance
      className="finance-cashflow"
      replayKey={data.month + data.currency}
    >
      <svg
        viewBox="0 0 300 150"
        role="img"
        aria-label="Income and expenses over the last six months"
      >
        <line x1="10" y1="120" x2="290" y2="120" stroke="#ffffff12" />
        {data.trend.map((v, i) => (
          <g key={v.month}>
            <rect
              className="income"
              x={i * 48 + 18}
              y={120 - (v.incomeMinor / max) * 90}
              width="12"
              height={Math.max(2, (v.incomeMinor / max) * 90)}
              rx="3"
              data-chart-enter="bar-y"
            />
            <rect
              className="expense"
              x={i * 48 + 33}
              y={120 - (v.expenseMinor / max) * 90}
              width="12"
              height={Math.max(2, (v.expenseMinor / max) * 90)}
              rx="3"
              data-chart-enter="bar-y"
            />
            <text x={i * 48 + 31} y="142" textAnchor="middle">
              {new Date(v.month + "-01T12:00:00Z").toLocaleDateString("en", {
                month: "short",
                timeZone: "UTC",
              })}
            </text>
            <title>
              {monthLabel(v.month) +
                ": income " +
                money(v.incomeMinor, data.currency) +
                ", expenses " +
                money(v.expenseMinor, data.currency)}
            </title>
          </g>
        ))}
      </svg>
    </ChartEntrance>
  );
}
