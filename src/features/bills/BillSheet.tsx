/* Add a month's bill, or edit one. Shows units, electricity and total as you type, using
 * the same rule as the Sheet. */
import { useState, type FormEvent } from "react";
import { FiTrash2 } from "react-icons/fi";
import { billAmounts, nextBillDefaults, readingWentDown } from "../../data/billing";
import { isMonthKey } from "../../data/months";
import type { Bill, PaymentStatus, Room } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney, numberToInput, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { TextAreaField, TextField } from "../../ui/Field";
import { Segmented } from "../../ui/Segmented";
import { Sheet } from "../../ui/Sheet";
import { useSave } from "../common/useSave";
import styles from "./bills.module.css";

interface BillSheetProps {
  stayId: string;
  room: Room;
  stayBills: Bill[];
  /** The bill being edited; a new month when absent. */
  bill?: Bill;
  onClose: () => void;
}

const STATUSES: PaymentStatus[] = ["Paid", "Due", "N/A"];

function initialForm(props: BillSheetProps) {
  const source = props.bill ?? { ...nextBillDefaults(props.stayBills, props.room), "Meter reading": null, "Rent status": "Due" as PaymentStatus, Note: "" };
  return {
    Month: source.Month,
    Rent: numberToInput(source.Rent),
    reading: numberToInput(source["Meter reading"]),
    previous: numberToInput(source["Previous reading"]),
    Rate: numberToInput(source.Rate),
    rentStatus: source["Rent status"],
    electricStatus: source["Electric status"],
    Note: source.Note,
  };
}

const validNumber = (n: number | null) => n === null || (Number.isFinite(n) && n >= 0);

export function BillSheet(props: BillSheetProps) {
  const { bill, stayId, onClose } = props;
  const { t } = useI18n();
  const ask = useConfirm();
  const { save, busy } = useSave();
  const [form, setForm] = useState(() => initialForm(props));
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const numbers = { Rent: parseNumberInput(form.Rent), reading: parseNumberInput(form.reading), previous: parseNumberInput(form.previous), Rate: parseNumberInput(form.Rate) };
  const amounts = billAmounts({ Rent: numbers.Rent, "Meter reading": numbers.reading, "Previous reading": numbers.previous, Rate: numbers.Rate });
  const wentDown = readingWentDown({ "Meter reading": numbers.reading, "Previous reading": numbers.previous });
  const errors = {
    Month: !isMonthKey(form.Month) ? t.validation.month : undefined,
    Rent: numbers.Rent === null ? t.validation.required : !validNumber(numbers.Rent) ? t.validation.number : undefined,
    reading: !validNumber(numbers.reading) ? t.validation.number : undefined,
    previous: !validNumber(numbers.previous) ? t.validation.number : undefined,
    Rate: !validNumber(numbers.Rate) ? t.validation.number : undefined,
  };
  const show = (e: string | undefined) => (tried ? e : undefined);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const saved = await save({
      action: "saveBill",
      bill: {
        ...(bill ? { BillId: bill.BillId, "Entry date": bill["Entry date"] } : {}),
        StayId: stayId, Month: form.Month, Rent: numbers.Rent, "Meter reading": numbers.reading, "Previous reading": numbers.previous,
        Rate: numbers.Rate, "Rent status": form.rentStatus, "Electric status": form.electricStatus, Note: form.Note,
      },
    }, t.bill.saved);
    if (saved) onClose();
  };

  const remove = async () => {
    if (!bill || !(await ask({ title: t.bill.deleteTitle, message: t.bill.deleteMessage, confirmLabel: t.common.delete, danger: true }))) return;
    if (await save({ action: "deleteBill", billId: bill.BillId }, t.bill.deleted)) onClose();
  };

  const statusOptions = STATUSES.map((s) => ({ value: s, label: t.payment[s] }));
  return (
    <Sheet open onClose={onClose} size="full" title={bill ? t.bill.editTitle : t.bill.newTitle} subtitle={props.room.Room}
      footer={
        <>
          {bill && <Button variant="danger" icon={<FiTrash2 />} onClick={remove} disabled={busy}>{t.common.delete}</Button>}
          <span className={styles.footerSpacer} />
          <Button variant="primary" type="submit" form="bill-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>
        </>
      }>
      <form id="bill-form" onSubmit={submit} noValidate>
        <div className={styles.grid2}>
          <TextField label={t.bill.month} type="month" value={form.Month} onChange={set("Month")} error={show(errors.Month)} />
          <TextField label={t.bill.rent} prefix="₹" inputMode="numeric" value={form.Rent} onChange={set("Rent")} error={show(errors.Rent)} />
          <TextField label={t.bill.meterReading} inputMode="decimal" value={form.reading} onChange={set("reading")} hint={t.bill.meterHint} error={show(errors.reading)} />
          <TextField label={t.bill.previousReading} inputMode="decimal" value={form.previous} onChange={set("previous")} error={show(errors.previous)} />
          <TextField label={t.bill.rate} prefix="₹" inputMode="decimal" value={form.Rate} onChange={set("Rate")} error={show(errors.Rate)} />
        </div>

        {numbers.previous === null && <p className={styles.hint}>{t.bill.firstMonthHint}</p>}
        {wentDown && <p className={styles.hint + " " + styles.hintWarn}>{t.bill.readingDownHint}</p>}

        <div className={styles.preview} aria-live="polite">
          <div className={styles.previewItem}><span className={styles.previewLabel}>{t.bill.units}</span><span className={styles.previewValue + " num"}>{amounts.units ?? "–"}</span></div>
          <div className={styles.previewItem}><span className={styles.previewLabel}>{t.bill.charge}</span><span className={styles.previewValue + " num"}>{amounts.charge === null ? "–" : formatMoney(amounts.charge)}</span></div>
          <div className={styles.previewItem}><span className={styles.previewLabel}>{t.bill.total}</span><span className={styles.previewValue + " num"}>{formatMoney(amounts.total)}</span></div>
        </div>

        <div className={styles.statusGroup}>
          <span className={styles.statusLabel}>{t.bill.rentStatus}</span>
          <Segmented label={t.bill.rentStatus} options={statusOptions} value={form.rentStatus} onChange={set("rentStatus")} />
        </div>
        <div className={styles.statusGroup}>
          <span className={styles.statusLabel}>{t.bill.electricStatus}</span>
          <Segmented label={t.bill.electricStatus} options={statusOptions} value={form.electricStatus} onChange={set("electricStatus")} />
        </div>
        <TextAreaField label={t.bill.note} optional value={form.Note} onChange={set("Note")} />
      </form>
    </Sheet>
  );
}
