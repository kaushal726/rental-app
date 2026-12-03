/* Past stays moved to History: a list grouped by most recent, and a read-only detail. */
import { useState } from "react";
import { FiArchive, FiChevronRight, FiClock } from "react-icons/fi";
import { href } from "../../app/router";
import { historyView, historyViews, tenantNames } from "../../data/selectors";
import { useStore } from "../../data/store";
import type { Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { Chip, EmptyState } from "../../ui/feedback";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { BillList } from "../bills/BillList";
import { TenantList } from "../tenants/TenantList";
import { TenantSheet } from "../tenants/TenantSheet";
import styles from "./history.module.css";

export function HistoryPage() {
  const { state, reload } = useStore();
  const { t, month } = useI18n();
  if (state.status === "loading") return <LoadingCards count={4} height={84} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;

  const views = historyViews(state.data);
  if (!views.length) return <EmptyState icon={<FiArchive />} title={t.history.emptyTitle} message={t.history.emptyText} />;
  return (
    <ul className={styles.list}>
      {views.map(({ stay, tenants, bills, due }) => (
        <li key={stay.StayId}>
          <a className={styles.row} href={href({ name: "historyStay", id: stay.StayId })}>
            <span className={styles.text}>
              <span className={styles.names}>{tenantNames(tenants) || stay.Room}</span>
              <span className={styles.sub}>{stay.Room} · {t.history.range(month(stay["Start month"]), month(stay["End month"]))} · {t.history.billsCount(bills.length)}</span>
            </span>
            {due > 0 && <Chip tone="due">{t.rooms.dueAmount(formatMoney(due))}</Chip>}
            <FiChevronRight className={styles.chevron} aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function HistoryStayPage({ stayId }: { stayId: string }) {
  const { state, reload } = useStore();
  const { t, month } = useI18n();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  if (state.status === "loading") return <LoadingCards count={3} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;

  const view = historyView(state.data, stayId);
  if (!view) return <EmptyState icon={<FiArchive />} title={t.history.notFound} />;
  const { stay, tenants, bills, due } = view;
  return (
    <>
      <section className={styles.head}>
        <h2 className={styles.title}>{stay.Room}</h2>
        <p className={styles.facts}>{t.history.range(month(stay["Start month"]), month(stay["End month"]))}</p>
        <p className={styles.readOnly}><FiClock aria-hidden /> {t.history.readOnly}</p>
        {stay.Note && <p className={styles.note}>{stay.Note}</p>}
        {due > 0 && <Chip tone="due">{t.rooms.dueAmount(formatMoney(due))}</Chip>}
      </section>
      <h3 className={styles.sectionTitle}>{t.room.tenants}</h3>
      <TenantList tenants={tenants} onOpen={setTenant} />
      <h3 className={styles.sectionTitle}>{t.room.bills}</h3>
      {bills.length ? <BillList bills={bills} /> : <EmptyState icon={<FiArchive />} title={t.room.noBillsTitle} />}
      {tenant && <TenantSheet tenant={tenant} roomName={stay.Room} readOnly onClose={() => setTenant(null)} />}
    </>
  );
}
