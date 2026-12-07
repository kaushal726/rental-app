import { useState } from "react";
import { HiOutlineBanknotes, HiOutlineBuildingOffice2, HiOutlineChevronRight, HiOutlineHomeModern, HiOutlineUserPlus } from "react-icons/hi2";
import { currentMonth } from "../data/months";
import { roomViews, tenantNames, type RoomView } from "../data/selectors";
import { useCanEdit, useStore } from "../data/store";
import { useI18n } from "../i18n/language";
import { BillSheet } from "../features/bills/BillSheet";
import { RoomSettingsSheet, StartStaySheet } from "../features/room/RoomSheets";
import { TenantSheet } from "../features/tenants/TenantSheet";
import { Sheet } from "../ui/Sheet";
import styles from "./createHub.module.css";

type Kind = "room" | "stay" | "tenant" | "bill";
type Step = "choices" | "choose" | "form";

export function CreateHub() {
  const { state } = useStore();
  const canEdit = useCanEdit();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("choices");
  const [kind, setKind] = useState<Kind>("room");
  const [selected, setSelected] = useState<RoomView | null>(null);
  if (!canEdit) return null;

  const close = () => { setOpen(false); setStep("choices"); setSelected(null); };
  const views = state.status === "ready" ? roomViews(state.data, currentMonth()) : [];
  const available = views.filter((view) => kind === "stay" ? !view.active : Boolean(view.active));
  const options = [
    { kind: "room", icon: <HiOutlineBuildingOffice2 />, title: t.create.room, hint: t.create.roomHint },
    { kind: "stay", icon: <HiOutlineHomeModern />, title: t.create.stay, hint: t.create.stayHint },
    { kind: "tenant", icon: <HiOutlineUserPlus />, title: t.create.tenant, hint: t.create.tenantHint },
    { kind: "bill", icon: <HiOutlineBanknotes />, title: t.create.bill, hint: t.create.billHint },
  ] as const;

  const choose = (next: Kind) => { setKind(next); setStep(next === "room" ? "form" : "choose"); };
  const title = step === "choices" ? t.create.title : step === "choose" ? t.create.chooseRoom : "";

  return (
    <>
      <button className={styles.trigger} type="button" onClick={() => setOpen(true)} aria-label={t.create.title}>
        <span className={styles.plus} aria-hidden>+</span><span>{t.create.action}</span>
      </button>
      {open && step !== "form" && (
        <Sheet open onClose={close} title={title}>
          {step === "choices" ? (
            <div className={styles.choices}>
              {options.map((option) => (
                <button className={styles.choice} type="button" key={option.kind} onClick={() => choose(option.kind)}>
                  <span className={styles.icon} aria-hidden>{option.icon}</span>
                  <span className={styles.choiceText}><strong>{option.title}</strong><small>{option.hint}</small></span>
                  <HiOutlineChevronRight aria-hidden />
                </button>
              ))}
            </div>
          ) : (
            <div className={styles.choices}>
              <button className={styles.back} type="button" onClick={() => setStep("choices")}>{t.create.back}</button>
              {available.length ? available.map((view) => (
                <button className={styles.choice} type="button" key={view.room.RoomId} onClick={() => { setSelected(view); setStep("form"); }}>
                  <span className={styles.roomMark} aria-hidden>{view.room.Room.slice(0, 1)}</span>
                  <span className={styles.choiceText}><strong>{view.room.Room}</strong><small>{view.active ? tenantNames(view.active.tenants) : t.roomStatus.Vacant}</small></span>
                  <HiOutlineChevronRight aria-hidden />
                </button>
              )) : <p className={styles.empty}>{kind === "stay" ? t.create.noVacant : t.create.noOccupied}</p>}
            </div>
          )}
        </Sheet>
      )}
      {open && step === "form" && kind === "room" && <RoomSettingsSheet onClose={close} />}
      {open && step === "form" && kind === "stay" && selected && <StartStaySheet room={selected.room} onClose={close} />}
      {open && step === "form" && kind === "tenant" && selected?.active && <TenantSheet stayId={selected.active.stay.StayId} roomName={selected.room.Room} onClose={close} />}
      {open && step === "form" && kind === "bill" && selected?.active && <BillSheet stayId={selected.active.stay.StayId} room={selected.room} stayBills={selected.active.bills} onClose={close} />}
    </>
  );
}
