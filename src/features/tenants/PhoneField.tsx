/* A phone input with Call and WhatsApp beside it. The buttons act on the number that is
 * saved, so they only appear once there is one (not while it is still being typed). */
import { useI18n } from "../../i18n/language";
import type { TenantField } from "../../data/types";
import { TextField } from "../../ui/Field";
import { PhoneActions } from "./PhoneActions";
import styles from "./tenantPage.module.css";

interface PhoneFieldProps {
  field: TenantField;
  value: string;
  saved: string;
  optional?: boolean;
  onChange: (value: string) => void;
}

export function PhoneField({ field, value, saved, optional = true, onChange }: PhoneFieldProps) {
  const { t } = useI18n();
  return (
    <div className={styles.phoneRow}>
      <div className={styles.phoneInput}>
        <TextField label={t.tenant.fields[field]} value={value} optional={optional} autoComplete="off" inputMode="tel" type="tel" onChange={onChange} />
      </div>
      {saved.trim() && <PhoneActions phone={saved} />}
    </div>
  );
}
