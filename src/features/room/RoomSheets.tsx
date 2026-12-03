/* The room-level forms: add tenants to an empty room, move the current tenants to
 * History, and the room's own settings. */
import { useState, type FormEvent } from "react";
import { FiPlus, FiX } from "react-icons/fi";
import { addMonths, currentMonth, isMonthKey } from "../../data/months";
import { tenantNames, type StayView } from "../../data/selectors";
import type { Room, TenantDraft, TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { numberToInput, parseNumberInput } from "../../lib/format";
import { Button } from "../../ui/Button";
import { TextAreaField, TextField } from "../../ui/Field";
import { Sheet } from "../../ui/Sheet";
import { useSave } from "../common/useSave";
import { fieldInputProps } from "../tenants/TenantSheet";
import styles from "./room.module.css";

const MAX_PEOPLE = 4;
/** The rest of a tenant's details can be filled in later from their own page. */
const QUICK_FIELDS: TenantField[] = ["Name", "Phone", "Aadhaar", "Address", "College"];

const isDueDay = (n: number | null) => n !== null && Number.isInteger(n) && n >= 1 && n <= 31;

export function StartStaySheet({ room, onClose }: { room: Room; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [startMonth, setStartMonth] = useState(currentMonth());
  const [dueDay, setDueDay] = useState(numberToInput(room["Due day"]));
  const [people, setPeople] = useState<TenantDraft[]>([{}]);
  const [tried, setTried] = useState(false);

  const named = people.filter((p) => p.Name?.trim());
  const errors = {
    month: !isMonthKey(startMonth) ? t.validation.month : undefined,
    dueDay: !isDueDay(parseNumberInput(dueDay)) ? t.validation.dueDay : undefined,
    people: named.length ? undefined : t.startStay.needOne,
  };

  const setPerson = (i: number, field: TenantField, value: string) => setPeople((list) => list.map((p, j) => (j === i ? { ...p, [field]: value } : p)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const ok = await save({ action: "startStay", stay: { RoomId: room.RoomId, "Start month": startMonth, "Due day": parseNumberInput(dueDay) }, tenants: named }, t.startStay.started);
    if (ok) onClose();
  };

  return (
    <Sheet open onClose={onClose} size="full" title={t.startStay.title} subtitle={room.Room}
      footer={<Button variant="primary" block type="submit" form="stay-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="stay-form" onSubmit={submit} noValidate>
        <div className={styles.grid2}>
          <TextField label={t.startStay.startMonth} type="month" value={startMonth} onChange={setStartMonth} error={tried ? errors.month : undefined} />
          <TextField label={t.startStay.dueDay} inputMode="numeric" value={dueDay} onChange={setDueDay} error={tried ? errors.dueDay : undefined} />
        </div>
        {people.map((person, i) => (
          <fieldset key={i} className={styles.person}>
            <div className={styles.personHead}>
              <legend className={styles.personTitle}>{t.startStay.tenantN(i + 1)}</legend>
              {people.length > 1 && (
                <Button size="sm" icon={<FiX />} onClick={() => setPeople((list) => list.filter((_, j) => j !== i))}>{t.startStay.removePerson}</Button>
              )}
            </div>
            {QUICK_FIELDS.map((f) => (
              <TextField key={f} label={t.tenant.fields[f]} optional={f !== "Name"} autoComplete="off" value={person[f] ?? ""}
                onChange={(v) => setPerson(i, f, v)} error={tried && i === 0 && f === "Name" ? errors.people : undefined} {...fieldInputProps(f)} />
            ))}
          </fieldset>
        ))}
        {people.length < MAX_PEOPLE && (
          <Button block icon={<FiPlus />} onClick={() => setPeople((list) => [...list, {}])}>{t.startStay.addPerson}</Button>
        )}
      </form>
    </Sheet>
  );
}

export function MoveToHistorySheet({ room, active, onClose }: { room: Room; active: StayView; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const lastBill = active.bills[active.bills.length - 1];
  const [endMonth, setEndMonth] = useState(lastBill?.Month ?? addMonths(currentMonth(), -1));
  const [tried, setTried] = useState(false);
  const error = tried && !isMonthKey(endMonth) ? t.validation.month : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!isMonthKey(endMonth)) return;
    if (await save({ action: "moveToHistory", stayId: active.stay.StayId, endMonth }, t.move.moved)) onClose();
  };

  return (
    <Sheet open onClose={onClose} title={t.move.title} subtitle={room.Room}
      footer={
        <>
          <Button block onClick={onClose}>{t.common.cancel}</Button>
          <Button block variant="dangerSolid" type="submit" form="move-form" disabled={busy}>{busy ? t.common.saving : t.move.confirm}</Button>
        </>
      }>
      <form id="move-form" onSubmit={submit} noValidate>
        <p className={styles.message}>{t.move.message(tenantNames(active.tenants))}</p>
        <TextField label={t.move.endMonth} type="month" value={endMonth} onChange={setEndMonth} error={error} />
      </form>
    </Sheet>
  );
}

export function RoomSettingsSheet({ room, onClose }: { room: Room; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [name, setName] = useState(room.Room);
  const [rate, setRate] = useState(numberToInput(room["Electric rate"]));
  const [dueDay, setDueDay] = useState(numberToInput(room["Due day"]));
  const [notes, setNotes] = useState(room.Notes);
  const [tried, setTried] = useState(false);

  const rateValue = parseNumberInput(rate);
  const errors = {
    name: name.trim() ? undefined : t.validation.required,
    rate: rateValue !== null && Number.isFinite(rateValue) && rateValue >= 0 ? undefined : t.validation.number,
    dueDay: isDueDay(parseNumberInput(dueDay)) ? undefined : t.validation.dueDay,
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const ok = await save({ action: "saveRoom", room: { RoomId: room.RoomId, Room: name, "Electric rate": rateValue, "Due day": parseNumberInput(dueDay), Status: room.Status, Notes: notes } }, t.roomSettings.saved);
    if (ok) onClose();
  };

  return (
    <Sheet open onClose={onClose} title={t.roomSettings.title} subtitle={room.Room}
      footer={<Button variant="primary" block type="submit" form="room-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="room-form" onSubmit={submit} noValidate>
        <TextField label={t.roomSettings.roomName} value={name} onChange={setName} error={tried ? errors.name : undefined} />
        <div className={styles.grid2}>
          <TextField label={t.roomSettings.electricRate} prefix="₹" inputMode="decimal" value={rate} onChange={setRate} error={tried ? errors.rate : undefined} />
          <TextField label={t.roomSettings.dueDay} inputMode="numeric" value={dueDay} onChange={setDueDay} error={tried ? errors.dueDay : undefined} />
        </div>
        <TextAreaField label={t.roomSettings.notes} optional value={notes} onChange={setNotes} />
      </form>
    </Sheet>
  );
}
