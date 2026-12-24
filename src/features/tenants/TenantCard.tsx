/* One person in a list: who they are, how to reach them, and a way into their page. */
import { href } from "../../app/router";
import { EXTRA_PHONE_FIELDS, type Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { initial } from "../../lib/format";
import { PhoneActions } from "./PhoneActions";
import styles from "./tenants.module.css";

export function TenantCard({ tenant }: { tenant: Tenant }) {
  const { t } = useI18n();
  const extras = EXTRA_PHONE_FIELDS.filter((f) => tenant[f]).length;
  const about = [tenant.College || tenant.Purpose, tenant.City].filter(Boolean).join(" · ");

  return (
    <li className={styles.card}>
      <a className={styles.head} href={href({ name: "tenant", id: tenant.TenantId })}>
        <span className={styles.avatar} aria-hidden>{initial(tenant.Name)}</span>
        <span className={styles.who}>
          <span className={styles.name}>{tenant.Name}</span>
          <span className={styles.fact + " num"}>{tenant.Phone ? `${tenant.Phone}${extras ? `  +${extras}` : ""}` : t.home.noPhone}</span>
          {about && <span className={styles.about}>{about}</span>}
        </span>
      </a>
      {tenant.Phone && <PhoneActions phone={tenant.Phone} who={tenant.Name} />}
    </li>
  );
}
