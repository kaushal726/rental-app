/* The edit form of a current tenant, as sections of a full page. Call and WhatsApp sit
 * beside every saved number; extra numbers appear as they are filled or added. */
import { useState, type FormEvent } from "react";
import { HiOutlinePlus } from "react-icons/hi2";
import { EXTRA_PHONE_FIELDS, TENANT_FIELDS, type Tenant, type TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { Group } from "../../ui/Group";
import { TextField } from "../../ui/Field";
import { useSave } from "../common/useSave";
import { fieldInputProps } from "./fieldInputProps";
import { PhoneField } from "./PhoneField";
import styles from "./tenantPage.module.css";

const DETAIL_FIELDS: TenantField[] = ["Email", "Aadhaar", "PAN", "Address", "City", "Purpose", "College"];
const FATHER_FIELDS: TenantField[] = ["Father name", "Father phone", "Father Aadhaar", "Father address"];
const MOTHER_FIELDS: TenantField[] = ["Mother name", "Mother phone", "Mother Aadhaar", "Mother address"];
const isPhone = (f: TenantField) => f === "Father phone" || f === "Mother phone";

type Form = Record<TenantField, string>;

export function TenantForm({ tenant, onDone }: { tenant: Tenant; onDone: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [form, setForm] = useState<Form>(() => Object.fromEntries(TENANT_FIELDS.map((f) => [f, tenant[f] ?? ""])) as Form);
  // Extra numbers: every saved one, plus however many empty ones were added.
  const [shownExtras, setShownExtras] = useState(() => Math.max(1, lastFilledExtra(tenant)));
  const [tried, setTried] = useState(false);
  const nameError = tried && !form.Name.trim() ? t.tenant.nameRequired : undefined;
  const set = (f: TenantField) => (value: string) => setForm((s) => ({ ...s, [f]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!form.Name.trim()) return;
    if (await save({ action: "saveTenant", tenant: { TenantId: tenant.TenantId, StayId: tenant.StayId, ...form } }, t.tenant.saved)) onDone();
  };

  const field = (f: TenantField) =>
    isPhone(f)
      ? <PhoneField key={f} field={f} value={form[f]} saved={tenant[f]} onChange={set(f)} />
      : <TextField key={f} label={t.tenant.fields[f]} value={form[f]} optional autoComplete="off" onChange={set(f)} {...fieldInputProps(f)} />;

  return (
    <form id="tenant-form" className={styles.form} onSubmit={submit} noValidate>
      <Group title={t.tenant.sectionPersonal} variant="padded">
        <TextField label={t.tenant.fields.Name} value={form.Name} autoComplete="off" onChange={set("Name")} error={nameError} />
      </Group>

      <Group title={t.tenant.sectionContact} variant="padded">
        <PhoneField field="Phone" value={form.Phone} saved={tenant.Phone} onChange={set("Phone")} />
        {EXTRA_PHONE_FIELDS.slice(0, shownExtras).map((f) => (
          <PhoneField key={f} field={f} value={form[f]} saved={tenant[f]} onChange={set(f)} />
        ))}
        {shownExtras < EXTRA_PHONE_FIELDS.length && (
          <button type="button" className={styles.addNumber} onClick={() => setShownExtras((n) => n + 1)}>
            <HiOutlinePlus aria-hidden /> {t.tenant.addNumber}
          </button>
        )}
      </Group>

      <Group title={t.tenant.details} variant="padded">{DETAIL_FIELDS.map(field)}</Group>
      <Group title={t.tenant.sectionFamily} variant="padded">{[...FATHER_FIELDS, ...MOTHER_FIELDS].map(field)}</Group>

      <div className={styles.saveBar + " " + styles.formActions}>
        <Button type="button" onClick={onDone} disabled={busy}>{t.common.cancel}</Button>
        <Button variant="primary" block type="submit" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>
      </div>
    </form>
  );
}

/** How many extra-number slots to show at first: up to the last saved one. */
function lastFilledExtra(tenant: Tenant): number {
  return EXTRA_PHONE_FIELDS.reduce((count, f, i) => (tenant[f] ? i + 1 : count), 0);
}
