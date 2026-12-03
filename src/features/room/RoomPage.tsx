import { useState } from "react";
import { FiCheck, FiFileText, FiMoreHorizontal, FiPlus, FiUserPlus } from "react-icons/fi";
import { currentMonth } from "../../data/months";
import { roomView, tenantNames } from "../../data/selectors";
import { useStore } from "../../data/store";
import type { Bill, Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { Button, IconButton } from "../../ui/Button";
import { EmptyState } from "../../ui/feedback";
import { Group } from "../../ui/Group";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { BillList } from "../bills/BillList";
import { BillSheet } from "../bills/BillSheet";
import { QuickBill } from "../bills/QuickBill";
import { useMarkReceived } from "../common/useMarkReceived";
import { TenantList } from "../tenants/TenantList";
import { TenantSheet } from "../tenants/TenantSheet";
import styles from "./room.module.css";
import { MoveToHistorySheet, RoomSettingsSheet, StartStaySheet } from "./RoomSheets";

type Open =
  | { kind: "bill"; bill?: Bill }
  | { kind: "tenant"; tenant?: Tenant }
  | { kind: "start" }
  | { kind: "move" }
  | { kind: "settings" }
  | null;

export function RoomPage({ roomId }: { roomId: string }) {
  const { state, reload } = useStore();
  const { t, month } = useI18n();
  const { markReceived, busyId } = useMarkReceived();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);

  if (state.status === "loading") return <LoadingCards count={3} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  const view = roomView(state.data, roomId, currentMonth());
  if (!view) return <EmptyState icon={<FiFileText />} title={t.room.notFound} />;

  const { room, active } = view;
  const lastRent = active?.bills[active.bills.length - 1]?.Rent;
  const dueBills = active?.bills.filter((b) => b["Rent status"] === "Due" || b["Electric status"] === "Due") ?? [];

  return (
    <div className="enter stack">
      <section className={styles.headCard}>
        <div className={styles.head}>
          <div className={styles.headText}>
            <h2 className={styles.roomName}>{room.Room}</h2>
            <p className={styles.headSub}>{active ? tenantNames(active.tenants) : t.roomStatus.Vacant}</p>
          </div>
          <IconButton label={t.room.options} icon={<FiMoreHorizontal />} onClick={() => setOpen({ kind: "settings" })} />
        </div>
        <div className={styles.stats}>
          <Stat label={t.room.statRent} value={lastRent != null ? formatMoney(lastRent) : "–"} />
          <Stat label={t.room.statRate} value={room["Electric rate"] != null ? formatMoney(room["Electric rate"]) : "–"} />
          <Stat label={t.room.statDue} value={(active?.stay["Due day"] ?? room["Due day"]) ? t.room.dueValue((active?.stay["Due day"] ?? room["Due day"])!) : "–"} />
        </div>
      </section>

      {!active ? (
        <EmptyState icon={<FiUserPlus />} title={t.room.vacantTitle} message={t.room.vacantText}
          action={<Button variant="primary" icon={<FiUserPlus />} onClick={() => setOpen({ kind: "start" })}>{t.rooms.addTenants}</Button>} />
      ) : (
        <>
          {active.due > 0 && (
            <div className={styles.dueBanner}>
              <div>
                <p className={styles.dueLabel}>{t.home.toCollect}</p>
                <p className={styles.dueAmount + " num"}>{formatMoney(active.due)}</p>
              </div>
              <Button variant="primary" icon={<FiCheck />} disabled={busyId === active.stay.StayId}
                onClick={() => markReceived(active.stay.StayId, dueBills, room.Room)}>
                {busyId === active.stay.StayId ? t.common.saving : t.home.markPaid}
              </Button>
            </div>
          )}

          <section className={styles.headCard}>
            <QuickBill stayId={active.stay.StayId} room={room} stayBills={active.bills} onFullForm={() => setOpen({ kind: "bill" })} />
          </section>

          <Group title={t.room.tenants} count={active.tenants.length}
            action={<Button size="sm" variant="ghost" icon={<FiPlus />} onClick={() => setOpen({ kind: "tenant" })}>{t.room.addTenant}</Button>}>
            <TenantList tenants={active.tenants} onOpen={(tenant) => setOpen({ kind: "tenant", tenant })} />
          </Group>

          {active.bills.length ? (
            <Group title={t.room.bills} count={active.bills.length}>
              <BillList bills={active.bills} onOpen={(bill) => setOpen({ kind: "bill", bill })} busyId={busyId}
                onMarkPaid={(bill) => markReceived(bill.BillId, [bill], `${room.Room}, ${month(bill.Month)}`)} />
            </Group>
          ) : (
            <EmptyState icon={<FiFileText />} title={t.room.noBillsTitle} message={t.room.noBillsText} />
          )}
        </>
      )}

      {open?.kind === "bill" && active && <BillSheet stayId={active.stay.StayId} room={room} stayBills={active.bills} bill={open.bill} onClose={close} />}
      {open?.kind === "tenant" && active && <TenantSheet tenant={open.tenant} stayId={active.stay.StayId} roomName={room.Room} onClose={close} />}
      {open?.kind === "start" && <StartStaySheet room={room} onClose={close} />}
      {open?.kind === "move" && active && <MoveToHistorySheet room={room} active={active} onClose={close} />}
      {open?.kind === "settings" && (
        <RoomSettingsSheet room={room} onClose={close} onMoveToHistory={active ? () => setOpen({ kind: "move" }) : undefined} />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue + " num"}>{value}</span>
    </div>
  );
}
