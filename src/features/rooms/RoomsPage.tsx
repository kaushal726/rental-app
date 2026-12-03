import { FiAlertCircle, FiChevronRight, FiHome, FiUserPlus } from "react-icons/fi";
import { href } from "../../app/router";
import { billAmounts } from "../../data/billing";
import { currentMonth } from "../../data/months";
import { roomViews, summary, tenantNames, type RoomView } from "../../data/selectors";
import { useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { Chip, EmptyState } from "../../ui/feedback";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { PaymentChip } from "../common/PaymentChip";
import styles from "./rooms.module.css";

export function RoomsPage() {
  const { state, reload } = useStore();
  const { t } = useI18n();

  if (state.status === "loading") return <><div className={styles.summarySkeleton}><LoadingCards count={1} height={108} /></div><LoadingCards count={4} /></>;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  if (!state.data.rooms.length) return <EmptyState icon={<FiHome />} title={t.rooms.emptyTitle} message={t.rooms.emptyText} />;

  const month = currentMonth();
  const views = roomViews(state.data, month);
  return (
    <>
      <Summary views={views} month={month} />
      <div className={styles.grid}>
        {views.map((v) => <RoomCard key={v.room.RoomId} view={v} month={month} />)}
      </div>
    </>
  );
}

function Summary({ views, month }: { views: RoomView[]; month: string }) {
  const { t, month: monthLabel } = useI18n();
  const s = summary(views);
  return (
    <section className={styles.summary}>
      <p className={styles.summaryLabel}>{s.totalDue > 0 ? t.rooms.totalDue : t.rooms.nothingDue}</p>
      <p className={styles.summaryAmount + " num"}>{formatMoney(s.totalDue)}</p>
      <div className={styles.summaryFacts}>
        <span>{t.rooms.occupied(s.occupied, views.length)}</span>
        <span className={styles.dot} aria-hidden>·</span>
        <span>{t.rooms.thisMonth(monthLabel(month))}: <strong className="num">{formatMoney(s.monthTotal)}</strong></span>
      </div>
      {s.missingBills > 0 && (
        <p className={styles.summaryWarn}><FiAlertCircle aria-hidden /> {t.rooms.missingBills(s.missingBills)}</p>
      )}
    </section>
  );
}

function RoomCard({ view, month }: { view: RoomView; month: string }) {
  const { t, month: monthLabel } = useI18n();
  const { room, active, monthBill } = view;
  return (
    <a className={styles.card} href={href({ name: "room", id: room.RoomId })}>
      <div className={styles.cardTop}>
        <div className={styles.cardTitleWrap}>
          <h2 className={styles.cardTitle}>{room.Room}</h2>
          <p className={styles.cardSub}>{active ? tenantNames(active.tenants) : t.rooms.vacantText}</p>
        </div>
        <FiChevronRight className={styles.chevron} aria-hidden />
      </div>

      {!active ? (
        <div className={styles.cardBottom}>
          <Chip>{t.roomStatus.Vacant}</Chip>
          <span className={styles.cta}><FiUserPlus aria-hidden /> {t.rooms.addTenants}</span>
        </div>
      ) : (
        <div className={styles.cardBottom}>
          {monthBill ? (
            <>
              <span className={styles.amount + " num"}>{formatMoney(billAmounts(monthBill).total)}</span>
              <span className={styles.chips}>
                <PaymentChip status={monthBill["Rent status"]} label={t.room.rent} />
                {monthBill["Electric status"] !== "N/A" && <PaymentChip status={monthBill["Electric status"]} label={t.room.electricity} />}
              </span>
            </>
          ) : (
            <span className={styles.muted}>{t.rooms.noBillYet(monthLabel(month))}</span>
          )}
        </div>
      )}
      {active && active.due > 0 && <p className={styles.due + " num"}>{t.rooms.dueAmount(formatMoney(active.due))}</p>}
    </a>
  );
}
