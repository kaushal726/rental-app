/* Type this month's meter reading (or leave it empty), tap "Generate bill": the bill is created
 * with last month's rent and the room's rate, marked Due. Without a reading the
 * electricity stays Due until the reading is added on the room page.
 * Used on Home (rooms still without a bill) and at the top of a room. */
import { useState, type FormEvent } from "react";
import { HiOutlineDocumentPlus } from "react-icons/hi2";
import { billAmounts, billDefaultsForMonth, nextBillDefaults } from "../../data/billing";
import type { MonthKey } from "../../data/types";
import { withBill } from "../../data/changes";
import type { Bill, Room } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { useSave } from "../common/useSave";
import styles from "./quickBill.module.css";

interface QuickBillProps {
  stayId: string;
  room: Room;
  stayBills: Bill[];
  targetMonth?: MonthKey;
  draftReading?: { value: string; change: (value: string) => void };
  /** Opens the full bill form, for changing month, rent or rate. */
  onFullForm: () => void;
}

export function QuickBill({ stayId, room, stayBills, targetMonth, draftReading, onFullForm }: QuickBillProps) {
  const { t, month } = useI18n();
  const { save, busy } = useSave();
  const [localReading, setLocalReading] = useState("");
  const reading = draftReading?.value ?? localReading;
  const setReading = draftReading?.change ?? setLocalReading;
  const [error, setError] = useState<string>();
  const next = targetMonth ? billDefaultsForMonth(stayBills, room, targetMonth) : nextBillDefaults(stayBills, room);
  const value = parseNumberInput(reading);
  const draft = { Rent: next.Rent, "Meter reading": value, "Previous reading": next["Previous reading"], Rate: next.Rate };
  const total = billAmounts(draft).total;
  const id = `quick-${stayId}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (value !== null && !(Number.isFinite(value) && value >= 0)) return setError(t.validation.number);
    // Without a rent from an earlier bill there is nothing to copy: use the full form.
    if (next.Rent === null) return onFullForm();
    const bill = {
      StayId: stayId, Month: next.Month, Rent: next.Rent, "Meter reading": value, "Previous reading": next["Previous reading"],
      Rate: next.Rate, "Rent status": "Due" as const, "Electric status": next["Previous reading"] === null ? ("N/A" as const) : ("Due" as const), Note: "",
    };
    const ok = await save({ action: "saveBill", bill }, t.quickBill.generated(month(next.Month), formatMoney(total)), (data) => withBill(data, bill));
    if (ok) setReading("");
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <label className={styles.label} htmlFor={id}>{t.quickBill.inlineLabel(month(next.Month))}</label>
      <div className={styles.row}>
        <input id={id} className={styles.input + " num"} inputMode="decimal" autoComplete="off" value={reading}
          onChange={(e) => setReading(e.target.value)} placeholder={next["Previous reading"] !== null ? String(next["Previous reading"]) : "0"}
          aria-invalid={error ? true : undefined} />
        <Button type="submit" variant="primary" icon={<HiOutlineDocumentPlus />} disabled={busy}>{busy ? t.common.saving : t.quickBill.generate}</Button>
      </div>
      <div className={styles.foot}>
        <span className={error ? styles.error : undefined}>
          {error ?? (next.Rent !== null ? t.quickBill.preview(formatMoney(total)) : t.quickBill.noLastReading)}
        </span>
        <button type="button" className={styles.link} onClick={onFullForm}>{t.quickBill.fullForm}</button>
      </div>
    </form>
  );
}
