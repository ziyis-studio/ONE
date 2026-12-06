import { useRef, useState } from "react";
import { Check, Trash2, ArrowRightLeft } from "lucide-react";
import { Dialog, Spinner } from "./ui";
import { SelectField } from "./SelectField";
import { DateTimeField } from "./DateTimeField";
import { DiscreteTabs } from "./interactions";
import { useConfirm } from "../lib/confirmation";
import { financeCurrencies } from "../domain/finance";
import type {
  FinanceAccount,
  FinanceEntry,
  FinanceSnapshot,
  FinanceCommand,
  FinanceCurrency,
  FinanceKind,
} from "../domain/finance";
import {
  accountLabels,
  expenseCategories,
  incomeCategories,
  parseMoney,
} from "../lib/finance";
export type FinanceEditorTarget =
  | { kind: "entry"; value?: FinanceEntry }
  | { kind: "account"; value?: FinanceAccount }
  | { kind: "budget" };
type Props = {
  target: FinanceEditorTarget;
  data: FinanceSnapshot;
  today: string;
  onSave: (command: FinanceCommand) => Promise<void>;
  onClose: () => void;
};
export default function FinanceEditor(props: Props) {
  return props.target.kind === "entry" ? (
    <EntryEditor {...props} value={props.target.value} />
  ) : props.target.kind === "account" ? (
    <AccountEditor {...props} value={props.target.value} />
  ) : (
    <BudgetEditor {...props} />
  );
}
function useSubmit(onSave: Props["onSave"], onClose: () => void) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const locked = useRef(false);
  return {
    pending,
    error,
    setError,
    submit: async (command: FinanceCommand) => {
      if (locked.current) return;
      locked.current = true;
      setPending(true);
      setError("");
      try {
        await onSave(command);
        onClose();
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "Could not save. Your draft is kept.",
        );
      } finally {
        locked.current = false;
        setPending(false);
      }
    },
  };
}
function EditorError({ message }: { message: string }) {
  return message ? (
    <p className="form-message error" role="alert">
      {message}
    </p>
  ) : null;
}
function EntryEditor({
  data,
  today,
  onSave,
  onClose,
  value,
}: Props & { value?: FinanceEntry }) {
  const confirm = useConfirm(),
    state = useSubmit(onSave, onClose);
  const [id] = useState(() => value?.id || crypto.randomUUID());
  const [kind, setKind] = useState<FinanceKind>(value?.kind || "expense"),
    [amount, setAmount] = useState(
      value ? (value.amountMinor / 100).toFixed(2) : "",
    ),
    [date, setDate] = useState(value?.date || today),
    [accountId, setAccount] = useState(
      value?.accountId ||
        data.accounts.find((a) => a.currency === data.currency && !a.archived)
          ?.id ||
        "",
    ),
    [toAccountId, setTo] = useState(value?.toAccountId || ""),
    [category, setCategory] = useState(value?.category || "Food & drinks"),
    [custom, setCustom] = useState(false),
    [note, setNote] = useState(value?.note || "");
  const source = data.accounts.find((a) => a.id === accountId),
    currency = source?.currency || data.currency;
  const accounts = data.accounts.filter(
    (a) =>
      a.currency === data.currency &&
      (!a.archived || a.id === value?.accountId),
  );
  const destinations = data.accounts.filter(
    (a) =>
      a.currency === currency &&
      a.id !== accountId &&
      (!a.archived || a.id === value?.toAccountId),
  );
  const categories = [
    ...new Set([
      ...(kind === "income" ? incomeCategories : expenseCategories),
      ...data.categoryOptions.filter((c) => c.kind === kind).map((c) => c.name),
      ...(value?.category ? [value.category] : []),
    ]),
  ];
  const initial = useRef(
    JSON.stringify({
      kind,
      amount,
      date,
      accountId,
      toAccountId,
      category,
      note,
    }),
  );
  const dirty =
    initial.current !==
    JSON.stringify({
      kind,
      amount,
      date,
      accountId,
      toAccountId,
      category,
      note,
    });
  return (
    <Dialog
      title={value ? "Edit entry" : "New entry"}
      onClose={() => {
        if (!state.pending) onClose();
      }}
      dirty={dirty}
    >
      <form
        className="finance-form"
        onSubmit={(e) => {
          e.preventDefault();
          const minor = parseMoney(amount);
          if (minor === null || minor <= 0) {
            state.setError(
              "Enter an amount greater than 0, with up to two decimal places.",
            );
            return;
          }
          if (
            !accountId ||
            !date ||
            (kind === "transfer" && !toAccountId) ||
            (kind !== "transfer" && !category.trim())
          ) {
            state.setError(
              "Choose the date, account and category. Transfers need a destination account.",
            );
            return;
          }
          void state.submit({
            type: "entry.save",
            expectedVersion: value?.version || 0,
            entry: {
              id,
              kind,
              amountMinor: minor,
              date,
              accountId,
              toAccountId: kind === "transfer" ? toAccountId : null,
              category:
                kind === "transfer"
                  ? null
                  : categories.find(
                      (c) => c.toLowerCase() === category.trim().toLowerCase(),
                    ) || category.trim(),
              note: note.trim(),
            },
          });
        }}
      >
        <fieldset disabled={state.pending}>
          <DiscreteTabs
            value={kind}
            onChange={(next) => {
              setKind(next);
              setCategory(next === "income" ? "Allowance" : "Food & drinks");
              setCustom(false);
              state.setError("");
            }}
            label="Entry type"
            items={[
              { value: "expense", label: "Expense" },
              { value: "income", label: "Income" },
              { value: "transfer", label: "Transfer" },
            ]}
          />
          <label className="finance-amount-label">
            Amount
            <div className="finance-amount-input">
              <span>{currency}</span>
              <input
                aria-label="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                maxLength={14}
                required
              />
            </div>
          </label>
          <div className="finance-form-grid">
            <DateTimeField
              min="1900-01-01"
              label="Date"
              value={date}
              onChange={setDate}
              today={today}
              required
            />
            <SelectField
              label={kind === "transfer" ? "From account" : "Account"}
              value={accountId}
              onChange={(id) => {
                setAccount(id);
                if (id === toAccountId) setTo("");
              }}
              options={accounts.map((a) => ({
                value: a.id,
                label: a.name + (a.archived ? " · Archived" : ""),
              }))}
              placeholder="Choose an account"
            />
          </div>
          {kind === "transfer" ? (
            <>
              <SelectField
                label="To account"
                value={toAccountId}
                onChange={setTo}
                options={destinations.map((a) => ({
                  value: a.id,
                  label: a.name + (a.archived ? " · Archived" : ""),
                }))}
                placeholder="Choose a different account"
              />
              <p className="finance-form-hint">
                <ArrowRightLeft size={14} /> Transfers move your recorded
                balance. They don’t count as income or expense.
              </p>
            </>
          ) : (
            <>
              <SelectField
                label="Category"
                value={custom ? "__new__" : category}
                onChange={(v) => {
                  setCustom(v === "__new__");
                  setCategory(v === "__new__" ? "" : v);
                }}
                options={[
                  ...categories.map((v) => ({ value: v, label: v })),
                  { value: "__new__", label: "+ Create a category" },
                ]}
              />
              {custom && (
                <label className="form-field">
                  <span>New category</span>
                  <input
                    aria-label="New category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    maxLength={60}
                    required
                    autoFocus
                    placeholder="e.g. Subscriptions"
                  />
                </label>
              )}
            </>
          )}
          <label className="form-field">
            <span>
              Note <small>optional</small>
            </span>
            <textarea
              aria-label="Entry note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="What was this for?"
            />
          </label>
        </fieldset>
        <EditorError message={state.error} />
        <footer className="finance-editor-footer">
          {value ? (
            <button
              type="button"
              className="delete-button"
              disabled={state.pending}
              onClick={async () => {
                if (
                  await confirm({
                    title: "Delete this entry?",
                    description:
                      "This permanently removes the entry from your ledger and updates the account balances. A complete backup keeps a copy.",
                    confirmLabel: "Delete entry",
                  })
                )
                  void state.submit({
                    type: "entry.delete",
                    id: value.id,
                    expectedVersion: value.version,
                  });
              }}
            >
              <Trash2 size={14} />
              Delete
            </button>
          ) : (
            <span />
          )}
          <button className="primary-button" disabled={state.pending}>
            {state.pending ? <Spinner size={15} /> : <Check size={15} />}{" "}
            {value ? "Save changes" : "Add entry"}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
function AccountEditor({
  value,
  data,
  onSave,
  onClose,
}: Props & { value?: FinanceAccount }) {
  const confirm = useConfirm(),
    state = useSubmit(onSave, onClose);
  const [id] = useState(() => value?.id || crypto.randomUUID()),
    [name, setName] = useState(value?.name || ""),
    [kind, setKind] = useState<FinanceAccount["kind"]>(value?.kind || "cash"),
    [currency, setCurrency] = useState<FinanceCurrency>(
      value?.currency || data.currency,
    ),
    [opening, setOpening] = useState(
      value ? (value.openingMinor / 100).toFixed(2) : "0.00",
    ),
    [archived, setArchived] = useState(value?.archived || false);
  return (
    <Dialog
      title={value ? "Edit account" : "New account"}
      onClose={onClose}
      dirty={
        name !== (value?.name || "") ||
        opening !== (value ? (value.openingMinor / 100).toFixed(2) : "0.00") ||
        kind !== (value?.kind || "cash") ||
        currency !== (value?.currency || data.currency) ||
        archived !== (value?.archived || false)
      }
    >
      <form
        className="finance-form"
        onSubmit={(e) => {
          e.preventDefault();
          const minor = parseMoney(opening, true);
          if (minor === null) {
            state.setError(
              "Enter an opening balance with up to two decimal places.",
            );
            return;
          }
          void state.submit({
            type: "account.save",
            account: {
              id,
              name: name.trim(),
              kind,
              currency,
              openingMinor: minor,
              archived,
            },
            expectedVersion: value?.version || 0,
          });
        }}
      >
        <fieldset disabled={state.pending}>
          <label className="form-field">
            <span>Account name</span>
            <input
              aria-label="Account name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={60}
              placeholder="e.g. Everyday cash"
            />
          </label>
          <div className="finance-form-grid">
            <SelectField
              label="Account type"
              value={kind}
              onChange={(v) => setKind(v as FinanceAccount["kind"])}
              options={Object.entries(accountLabels).map(([value, label]) => ({
                value,
                label,
              }))}
            />
            <SelectField
              label="Currency"
              value={currency}
              onChange={(v) => setCurrency(v as FinanceCurrency)}
              options={financeCurrencies.map((v) => ({ value: v, label: v }))}
            />
          </div>
          <label className="form-field">
            <span>Opening balance</span>
            <input
              aria-label="Opening balance"
              value={opening}
              onChange={(e) => setOpening(e.target.value)}
              inputMode="decimal"
              required
              maxLength={15}
            />
            <small>
              The balance before your first entry. A negative balance is
              allowed.
            </small>
          </label>
          {value && (
            <label className="finance-archive">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => setArchived(e.target.checked)}
              />
              <span>
                Archive account
                <small>
                  Keep its history and balance; exclude it from new entries.
                </small>
              </span>
            </label>
          )}
          <p className="finance-form-hint">
            Manual records only. No bank connection is required. An account with
            entries keeps its original currency.
          </p>
        </fieldset>
        <EditorError message={state.error} />
        <footer className="finance-editor-footer">
          {value ? (
            <button
              type="button"
              className="delete-button"
              disabled={state.pending}
              onClick={async () => {
                if (
                  await confirm({
                    title: "Delete this account?",
                    description:
                      "Only accounts without entries can be deleted. Archive an account to keep its history.",
                    confirmLabel: "Delete account",
                  })
                )
                  void state.submit({
                    type: "account.delete",
                    id: value.id,
                    expectedVersion: value.version,
                  });
              }}
            >
              <Trash2 size={14} />
              Delete
            </button>
          ) : (
            <span />
          )}
          <button className="primary-button" disabled={state.pending}>
            {state.pending ? <Spinner size={15} /> : <Check size={15} />}{" "}
            {value ? "Save changes" : "Create account"}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
function BudgetEditor({ data, onSave, onClose }: Props) {
  const state = useSubmit(onSave, onClose),
    [amount, setAmount] = useState(
      data.summary.budgetMinor
        ? (data.summary.budgetMinor / 100).toFixed(2)
        : "",
    );
  return (
    <Dialog title="Monthly budget" onClose={onClose} dirty={!!amount}>
      <form
        className="finance-form"
        onSubmit={(e) => {
          e.preventDefault();
          const minor = amount.trim() ? parseMoney(amount) : 0;
          if (minor === null) {
            state.setError("Enter a budget with up to two decimal places.");
            return;
          }
          void state.submit({
            type: "budget.set",
            budget: {
              month: data.month,
              currency: data.currency,
              amountMinor: minor,
            },
          });
        }}
      >
        <fieldset disabled={state.pending}>
          <label className="form-field">
            <span>Spending limit · {data.currency}</span>
            <input
              aria-label="Monthly spending limit"
              autoFocus
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 1000.00"
              maxLength={14}
            />
            <small>
              Applies to this month and currency. Enter 0 or leave blank to
              remove the budget.
            </small>
          </label>
        </fieldset>
        <EditorError message={state.error} />
        <footer className="finance-editor-footer">
          <span />
          <button className="primary-button" disabled={state.pending}>
            <Check size={15} />
            Save budget
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
