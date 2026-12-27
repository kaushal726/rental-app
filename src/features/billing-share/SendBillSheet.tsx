/* Preview of the bill picture with the ways to send it. The picture is made before any
 * button is tapped, because phones only open the share menu straight from a tap. */
import { useEffect, useState } from "react";
import { HiOutlineArrowDownTray, HiOutlineShare } from "react-icons/hi2";
import { navigate } from "../../app/router";
import { amountDue, billAmounts, readingPending } from "../../data/billing";
import { upiAccount } from "../../data/selectors";
import { useStore } from "../../data/store";
import type { Bill } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { money, paymentDetails, prepareLink } from "./payment";
import { Button } from "../../ui/Button";
import { Sheet } from "../../ui/Sheet";
import { drawBill } from "./billImage";
import styles from "./sendBill.module.css";

export interface SendBillProps {
  room: string;
  /** The unpaid bills, oldest first. */
  bills: Bill[];
  onClose: () => void;
}

export function SendBillSheet({ room, bills, onClose }: SendBillProps) {
  const { state, reload } = useStore();
  const { t, month } = useI18n();
  const account = state.status === "ready" ? upiAccount(state.data) : null;
  const payment = account && paymentDetails(account, bills);
  const pending = bills.some(readingPending);
  const total = payment?.total ?? 0;
  const key = JSON.stringify([account, bills, t.send.scan]);
  const [picture, setPicture] = useState<{ key: string; file: File; url: string; link: string }>();
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState(false);
  const [failure, setFailure] = useState<string>();
  const current = picture?.key === key ? picture : undefined;
  const file = current?.file;
  const preview = current?.url;

  useEffect(() => {
    if (!account || !payment) return;
    setFailure(undefined);
    setManual(false);
    setCopied("");
    let url = "";
    let cancelled = false;
    const { owed, payLink } = payment;
    Promise.all([prepareLink(bills[0].StayId, payment), drawBill({
      months: owed.map((bill) => {
        const { units, charge } = billAmounts(bill);
        const lines: [string, string][] = [];
        if (bill["Rent status"] === "Due") lines.push([t.room.rent, money.format(bill.Rent ?? 0)]);
        if (bill["Previous reading"] != null) lines.push([t.bill.previousReading, String(bill["Previous reading"])]);
        if (bill["Meter reading"] != null) lines.push([t.send.currentReading, String(bill["Meter reading"])]);
        if (units !== null) lines.push([t.bill.units, String(units)]);
        if (bill["Electric status"] === "Due" && charge !== null) {
          lines.push([t.room.electricity, money.format(charge)]);
        }
        return { title: month(bill.Month), total: money.format(amountDue(bill)), lines };
      }),
      totalLabel: t.send.total,
      total: money.format(total),
      scanText: t.send.scan,
      upiId: account.id,
      payLink,
    })]).then(([link, blob]) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      const file = new File([blob], "bill.png", { type: "image/png" });
      setPicture({ key, file, url, link });
    }).catch(() => !cancelled && setFailure(key));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key]);

  const payload = current && { files: [current.file], text: current.link };
  const canShare = payload && navigator.canShare?.(payload);
  const share = async () => {
    if (!payload) return;
    try {
      await navigator.share(payload);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setManual(true);
    }
  };
  const copy = async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current.link);
      setCopied(current.link);
    } catch {
      setManual(true);
    }
  };

  return (
    <Sheet open size="full" onClose={onClose} title={t.send.title} subtitle={room}
      footer={account ? (
        <div className={styles.actions}>
          {canShare && <Button variant="primary" icon={<HiOutlineShare />} onClick={share}>{t.send.share}</Button>}
          {current && <Button onClick={copy}>{copied === current.link ? t.send.copied : t.send.copy}</Button>}
          {manual && current && <input aria-label={t.send.copy} readOnly value={current.link} onFocus={e => e.target.select()} />}
          {file && <a className={canShare ? styles.link : styles.primaryLink} href={preview} download={file.name}><HiOutlineArrowDownTray aria-hidden /> {t.send.save}</a>}
        </div>
      ) : undefined}>
      {!account ? (
        <div className={styles.notice}>
          <p>{t.send.noUpi}</p>
          <Button variant="primary" onClick={() => { onClose(); navigate({ name: "settings" }); }}>{t.send.openSettings}</Button>
        </div>
      ) : pending ? <p className={styles.notice}>{t.quickBill.readingPending}</p>
        : failure === key || !payment ? <div className={styles.notice}>
          <p>{t.send.failed}</p>
          <Button onClick={() => { onClose(); reload(); }}>{t.settings.reload}</Button>
        </div>
        : preview ? <img className={styles.preview} src={preview} alt={`${t.send.preview}: ${room}, ${money.format(total)}`} />
        : <div className={styles.placeholder} aria-busy="true" />}
    </Sheet>
  );
}
