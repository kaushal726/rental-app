/* A tenant's details, read only (past tenants, and phones set to view only). Every saved
 * phone number, parents' included, has Call and WhatsApp beside it. */
import { PHONE_FIELDS, TENANT_FIELDS, type Tenant, type TenantField } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { Group } from "../../ui/Group";
import { PhoneActions } from "./PhoneActions";
import styles from "./tenantPage.module.css";

const PHONES: readonly TenantField[] = PHONE_FIELDS;

export function TenantDetails({ tenant }: { tenant: Tenant }) {
  const { t } = useI18n();
  const filled = TENANT_FIELDS.filter((f) => f !== "Name" && tenant[f]);
  return (
    <Group title={t.tenant.details} variant="padded">
      {filled.length ? (
        <dl className={styles.details}>
          {filled.map((f) => (
            <div key={f} className={styles.detail}>
              <div className={styles.detailText}>
                <dt>{t.tenant.fields[f]}</dt>
                <dd>{tenant[f]}</dd>
              </div>
              {PHONES.includes(f) && <PhoneActions phone={tenant[f]} />}
            </div>
          ))}
        </dl>
      ) : <p className={styles.empty}>{t.tenant.noDetails}</p>}
    </Group>
  );
}
