/* Adds a new person to an occupied room. Existing people open as a full page (TenantPage). */
import { useState, type FormEvent } from "react";
import { HiOutlineChevronDown, HiOutlineChevronUp } from "react-icons/hi2";
import { TENANT_FIELDS, type TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/Field";
import { Sheet } from "../../ui/Sheet";
import { useSave } from "../common/useSave";
import { fieldInputProps } from "./fieldInputProps";
import styles from "./tenants.module.css";

const FAMILY_FIELDS = TENANT_FIELDS.filter((f) => f.startsWith("Father") || f.startsWith("Mother"));
const BASIC_FIELDS: TenantField[] = ["Name", "Phone"];
const MORE_PERSONAL_FIELDS = TENANT_FIELDS.filter((f) => !FAMILY_FIELDS.includes(f) && !BASIC_FIELDS.includes(f));

export function TenantSheet({ stayId, roomName, onClose }: { stayId: string; roomName: string; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [form, setForm] = useState<Record<TenantField, string>>(() => Object.fromEntries(TENANT_FIELDS.map((f) => [f, ""])) as Record<TenantField, string>);
  const [tried, setTried] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showFamily, setShowFamily] = useState(false);
  const nameError = tried && !form.Name.trim() ? t.tenant.nameRequired : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!form.Name.trim()) return;
    if (await save({ action: "saveTenant", tenant: { StayId: stayId, ...form } }, t.tenant.saved)) onClose();
  };

  const field = (f: TenantField) => (
    <TextField key={f} label={t.tenant.fields[f]} value={form[f]} optional={f !== "Name"} autoComplete="off"
      onChange={(v) => setForm((s) => ({ ...s, [f]: v }))} error={f === "Name" ? nameError : undefined} {...fieldInputProps(f)} />
  );

  return (
    <Sheet open onClose={onClose} size="full" title={t.tenant.newTitle} subtitle={roomName}
      footer={<Button variant="primary" block type="submit" form="tenant-form" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>}>
      <form id="tenant-form" onSubmit={submit} noValidate>
        <h3 className={styles.section}>{t.tenant.sectionPersonal}</h3>
        {BASIC_FIELDS.map(field)}
        <button type="button" className={styles.disclosure} onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}>
          {showMore ? t.tenant.lessDetails : t.tenant.moreDetails} {showMore ? <HiOutlineChevronUp aria-hidden /> : <HiOutlineChevronDown aria-hidden />}
        </button>
        {showMore && MORE_PERSONAL_FIELDS.map(field)}
        <button type="button" className={styles.disclosure} onClick={() => setShowFamily((v) => !v)} aria-expanded={showFamily}>
          {t.tenant.sectionFamily} {showFamily ? <HiOutlineChevronUp aria-hidden /> : <HiOutlineChevronDown aria-hidden />}
        </button>
        {showFamily && FAMILY_FIELDS.map(field)}
      </form>
    </Sheet>
  );
}
