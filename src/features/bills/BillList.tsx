/* Monthly bills, newest first. Used by a room (editable) and by History (read only). */
import { FiAlertTriangle, FiCheck } from "react-icons/fi";
import { billAmounts, readingWentDown } from "../../data/billing";
import type { Bill } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { Button } from "../../ui/Button";
import { PaymentChip } from "../common/PaymentChip";
import styles from "./bills.module.css";

interface BillListProps {
  bills: Bill[];
  onOpen?: (bill: Bill) => void;
  onMarkPaid?: (bill: Bill) => void;
  busy?: boolean;
}

export function BillList({ bills, onOpen, onMarkPaid, busy }: BillListProps) {
  return (
    <ul className={styles.list}>
      {[...bills].reverse().map((bill) => <BillRow key={bill.BillId} bill={bill} onOpen={onOpen} onMarkPaid={onMarkPaid} busy={busy} />)}
    </ul>
  );
}

function BillRow({ bill, onOpen, onMarkPaid, busy }: { bill: Bill } & Omit<BillListProps, "bills">) {
  const { t, month } = useI18n();
  const { units, charge, total } = billAmounts(bill);
  const hasDue = bill["Rent status"] === "Due" || (bill["Electric status"] === "Due" && charge !== null);
  const content = (
    <>
      <div className={styles.rowTop}>
        <span className={styles.month}>{month(bill.Month)}</span>
        <span className={styles.total + " num"}>{formatMoney(total)}</span>
      </div>
      <p className={styles.breakdown + " num"}>
        {t.room.rent} {formatMoney(bill.Rent ?? 0)}
        {charge !== null && <> · {t.room.electricity} {formatMoney(charge)} ({t.room.units(units ?? 0)})</>}
      </p>
      {readingWentDown(bill) && <p className={styles.warn}><FiAlertTriangle aria-hidden /> {t.room.readingWentDown}</p>}
      <div className={styles.chips}>
        <PaymentChip status={bill["Rent status"]} label={t.room.rent} />
        {bill["Electric status"] !== "N/A" && <PaymentChip status={bill["Electric status"]} label={t.room.electricity} />}
      </div>
      {bill.Note && <p className={styles.note}>{bill.Note}</p>}
    </>
  );
  return (
    <li className={styles.row}>
      {onOpen ? <button type="button" className={styles.rowButton} onClick={() => onOpen(bill)}>{content}</button> : <div className={styles.rowStatic}>{content}</div>}
      {onMarkPaid && hasDue && (
        <div className={styles.rowAction}>
          <Button size="sm" icon={<FiCheck />} disabled={busy} onClick={() => onMarkPaid(bill)}>{t.room.markPaid}</Button>
        </div>
      )}
    </li>
  );
}
