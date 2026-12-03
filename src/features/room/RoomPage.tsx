import { useState } from "react";
import { FiArchive, FiFileText, FiPlus, FiSettings, FiUserPlus } from "react-icons/fi";
import { currentMonth } from "../../data/months";
import { roomView } from "../../data/selectors";
import { useStore } from "../../data/store";
import type { Bill, Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { Button, IconButton } from "../../ui/Button";
import { Chip, EmptyState } from "../../ui/feedback";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { BillList } from "../bills/BillList";
import { BillSheet } from "../bills/BillSheet";
import { useSave } from "../common/useSave";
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

/** The room's header actions live in the page; the Shell renders this component's title. */
export function RoomPage({ roomId }: { roomId: string }) {
  const { state, reload } = useStore();
  const { t, month } = useI18n();
  const { save, busy } = useSave();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);

  if (state.status === "loading") return <LoadingCards count={3} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  const view = roomView(state.data, roomId, currentMonth());
  if (!view) return <EmptyState icon={<FiFileText />} title={t.room.notFound} />;

  const { room, active } = view;
  const markPaid = (bill: Bill) =>
    save({ action: "saveBill", bill: { ...bill, "Rent status": "Paid", "Electric status": bill["Electric status"] === "Due" ? "Paid" : bill["Electric status"] } }, t.room.markedPaid);

  return (
    <>
      <section className={styles.head}>
        <div className={styles.headText}>
          <h2 className={styles.roomName}>{room.Room}</h2>
          <p className={styles.facts}>
            {room["Electric rate"] !== null && <span>{t.room.rate(formatMoney(room["Electric rate"]))}</span>}
            {active?.stay["Due day"] && <span>{t.room.dueDay(active.stay["Due day"])}</span>}
            {active && <span>{t.room.since(month(active.stay["Start month"]))}</span>}
          </p>
        </div>
        <IconButton label={t.room.roomSettings} icon={<FiSettings />} onClick={() => setOpen({ kind: "settings" })} />
      </section>

      {!active ? (
        <EmptyState icon={<FiUserPlus />} title={t.room.vacantTitle} message={t.room.vacantText}
          action={<Button variant="primary" icon={<FiUserPlus />} onClick={() => setOpen({ kind: "start" })}>{t.rooms.addTenants}</Button>} />
      ) : (
        <>
          {active.due > 0 && <div className={styles.dueBanner}><Chip tone="due">{t.rooms.dueAmount(formatMoney(active.due))}</Chip></div>}

          <div className={styles.sectionHead}>
            <h3 className={styles.sectionTitle}>{t.room.tenants}</h3>
            <Button size="sm" variant="ghost" icon={<FiPlus />} onClick={() => setOpen({ kind: "tenant" })}>{t.room.addTenant}</Button>
          </div>
          <TenantList tenants={active.tenants} onOpen={(tenant) => setOpen({ kind: "tenant", tenant })} />

          <div className={styles.sectionHead}>
            <h3 className={styles.sectionTitle}>{t.room.bills}</h3>
            <Button size="sm" variant="primary" icon={<FiPlus />} onClick={() => setOpen({ kind: "bill" })}>{t.room.addBill}</Button>
          </div>
          {active.bills.length ? (
            <BillList bills={active.bills} onOpen={(bill) => setOpen({ kind: "bill", bill })} onMarkPaid={markPaid} busy={busy} />
          ) : (
            <EmptyState icon={<FiFileText />} title={t.room.noBillsTitle} message={t.room.noBillsText}
              action={<Button variant="primary" icon={<FiPlus />} onClick={() => setOpen({ kind: "bill" })}>{t.room.addBill}</Button>} />
          )}

          <div className={styles.moveWrap}>
            <Button variant="danger" block icon={<FiArchive />} onClick={() => setOpen({ kind: "move" })}>{t.room.moveToHistory}</Button>
          </div>
        </>
      )}

      {open?.kind === "bill" && active && <BillSheet stayId={active.stay.StayId} room={room} stayBills={active.bills} bill={open.bill} onClose={close} />}
      {open?.kind === "tenant" && active && <TenantSheet tenant={open.tenant} stayId={active.stay.StayId} roomName={room.Room} onClose={close} />}
      {open?.kind === "start" && <StartStaySheet room={room} onClose={close} />}
      {open?.kind === "move" && active && <MoveToHistorySheet room={room} active={active} onClose={close} />}
      {open?.kind === "settings" && <RoomSettingsSheet room={room} onClose={close} />}
    </>
  );
}
