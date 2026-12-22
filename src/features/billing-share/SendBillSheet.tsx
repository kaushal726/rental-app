/* Preview of the bill picture with the ways to send it. The picture is made before any
 * button is tapped, because phones only open the share menu straight from a tap. */
import { useEffect, useState } from "react";
import { HiOutlineArrowDownTray, HiOutlineShare } from "react-icons/hi2";
import { navigate } from "../../app/router";
import { amountDue, billAmounts } from "../../data/billing";
import { tenantNames, upiAccount } from "../../data/selectors";
import { useStore } from "../../data/store";
import type { Bill, Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { whatsappHref } from "../../lib/contact";
import { formatMoney } from "../../lib/format";
import { upiPayLink } from "../../lib/upi";
import { Button } from "../../ui/Button";
import { Sheet } from "../../ui/Sheet";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import { drawBill } from "./billImage";
import styles from "./sendBill.module.css";

export interface SendBillProps {
  room: string;
  tenants: Tenant[];
  /** The unpaid bills, oldest first. */
  bills: Bill[];
  onClose: () => void;
}

export function SendBillSheet({ room, tenants, bills, onClose }: SendBillProps) {
  const { state } = useStore();
  const { t, month } = useI18n();
  const account = state.status === "ready" ? upiAccount(state.data) : null;
  const owed = bills.filter((bill) => amountDue(bill) > 0);
  const total = owed.reduce((sum, bill) => sum + amountDue(bill), 0);
  const contact = tenants.find((p) => p.Phone);
  const message = account ? t.send.message(room, formatMoney(total), account.id) : "";
  const chat = contact && account ? whatsappHref(contact.Phone, message) : null;
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [failed, setFailed] = useState(false);
  // Everything the picture shows, so it is redrawn only when that changes.
  const key = JSON.stringify([room, account, tenantNames(tenants), owed, t.send.scan]);

  useEffect(() => {
    if (!account) return;
    let url = "";
    let cancelled = false;
    const latest = owed[owed.length - 1];
    drawBill({
      room,
      names: tenantNames(tenants),
      months: owed.map((bill) => {
        const { units, charge } = billAmounts(bill);
        const lines: [string, string][] = [];
        if (bill["Rent status"] === "Due") lines.push([t.room.rent, formatMoney(bill.Rent ?? 0)]);
        if (bill["Electric status"] === "Due" && charge !== null) lines.push([`${t.room.electricity} (${t.room.units(units ?? 0)})`, formatMoney(charge)]);
        return { title: month(bill.Month), total: formatMoney(amountDue(bill)), lines };
      }),
      totalLabel: t.send.total,
      total: formatMoney(total),
      scanText: t.send.scan,
      upiId: account.id,
      payLink: upiPayLink(account, total, latest ? `${room} ${month(latest.Month)}` : room),
    }).then((blob) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      setPreview(url);
      setFile(new File([blob], `bill-${room.replace(/[^\p{L}\p{N}]+/gu, "-")}.png`, { type: "image/png" }));
    }).catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key]);

  const canShare = Boolean(file && navigator.canShare?.({ files: [file] }));
  // Closing the share menu without sending rejects too; there is nothing to report then.
  const share = () => file && void navigator.share({ files: [file], text: message }).catch(() => undefined);

  return (
    <Sheet open size="full" onClose={onClose} title={t.send.title} subtitle={room}
      footer={account ? (
        <div className={styles.actions}>
          {canShare && <Button variant="primary" icon={<HiOutlineShare />} onClick={share}>{t.send.share}</Button>}
          {file && <a className={canShare ? styles.link : styles.primaryLink} href={preview} download={file.name}><HiOutlineArrowDownTray aria-hidden /> {t.send.save}</a>}
          {chat && <a className={styles.link} href={chat} target="_blank" rel="noreferrer"><WhatsAppIcon /> {t.send.chat}</a>}
        </div>
      ) : undefined}>
      {!account ? (
        <div className={styles.notice}>
          <p>{t.send.noUpi}</p>
          <Button variant="primary" onClick={() => { onClose(); navigate({ name: "settings" }); }}>{t.send.openSettings}</Button>
        </div>
      ) : failed ? <p className={styles.notice}>{t.send.failed}</p>
        : preview ? <img className={styles.preview} src={preview} alt={`${t.send.preview}: ${room}, ${formatMoney(total)}`} />
        : <div className={styles.placeholder} aria-busy="true" />}
    </Sheet>
  );
}
