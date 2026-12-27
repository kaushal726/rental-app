import { useEffect, useState } from "react";
import { HiOutlineArrowUpRight, HiOutlineLinkSlash } from "react-icons/hi2";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { Skeleton } from "../../ui/feedback";
import { paymentQr } from "./billImage";
import { money, viewPayment } from "./payment";
import styles from "./sendBill.module.css";

type Payment = Awaited<ReturnType<typeof viewPayment>> & { qr: string };

export function PaymentPage() {
  const { t, month } = useI18n();
  const [payment, setPayment] = useState<Payment | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const retry = () => {
      setPayment(undefined);
      setAttempt(n => n + 1);
    };
    window.addEventListener("hashchange", retry);
    const token = location.hash.slice(1);
    if (!token) setPayment(null);
    else viewPayment(token).then(result => {
      if (!cancelled) setPayment({ ...result, qr: paymentQr(result.payLink) });
    }).catch(() => !cancelled && setPayment(null));
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", retry);
    };
  }, [attempt]);

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        {payment === undefined ? <Skeleton height={380} /> : !payment ? (
          <div className={styles.notice}>
            <HiOutlineLinkSlash size={30} aria-hidden />
            <p>{t.send.unavailable}</p>
            <Button onClick={() => location.reload()}>{t.common.retry}</Button>
          </div>
        ) : (
          <>
            <p>{payment.months.map(month).join(" – ")}</p>
            <h1>{money.format(payment.total)}</h1>
            <p className={styles.payee}>{payment.id}</p>
            <a className={styles.primaryLink} href={payment.payLink}>
              {t.send.pay} <HiOutlineArrowUpRight aria-hidden />
            </a>
            <img className={styles.qr} src={payment.qr} alt={t.send.scan} />
            <p>{t.send.scan}</p>
          </>
        )}
      </section>
    </main>
  );
}
