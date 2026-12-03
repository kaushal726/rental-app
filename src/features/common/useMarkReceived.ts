/* "Received": marks every Due part of the given bills as Paid (see paidVersion), after a
 * receipt-style confirmation listing what is being marked. Bills are saved one by one;
 * the Sheet's reply after each keeps the screen true even if a later one fails. */
import { useState } from "react";
import { errorCode } from "../../api/client";
import { amountDue, billAmounts, paidVersion } from "../../data/billing";
import { useStore } from "../../data/store";
import type { Bill } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { useConfirm, type ConfirmLine } from "../../ui/Confirm";
import { useToast } from "../../ui/Toast";

export function useMarkReceived() {
  const { run } = useStore();
  const { t, error, month } = useI18n();
  const ask = useConfirm();
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  /** One receipt line per Due part that has an amount. */
  const receiptLines = (bills: Bill[]): ConfirmLine[] =>
    bills.flatMap((bill) => {
      const { units, charge } = billAmounts(bill);
      const lines: ConfirmLine[] = [];
      if (bill["Rent status"] === "Due") lines.push({ label: `${month(bill.Month)} · ${t.room.rent}`, value: formatMoney(bill.Rent ?? 0) });
      if (bill["Electric status"] === "Due" && charge !== null) {
        lines.push({ label: `${month(bill.Month)} · ${t.room.electricity} (${t.room.units(units ?? 0)})`, value: formatMoney(charge) });
      }
      return lines;
    });

  /** `key` identifies what is being marked (a stay or a bill), so only its button shows busy. */
  const markReceived = async (key: string, bills: Bill[], where: string): Promise<void> => {
    const due = bills.filter((b) => amountDue(b) > 0);
    if (!due.length || busyId) return;
    const total = due.reduce((sum, b) => sum + amountDue(b), 0);
    const ok = await ask({
      title: t.home.confirmTitle,
      message: where,
      lines: receiptLines(due),
      total: { label: t.bill.total, value: formatMoney(total) },
      confirmLabel: t.home.confirmYes,
    });
    if (!ok) return;
    setBusyId(key);
    try {
      for (const bill of due) await run({ action: "saveBill", bill: paidVersion(bill) });
      toast(t.home.received);
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
    } finally {
      setBusyId(null);
    }
  };

  return { markReceived, busyId };
}
