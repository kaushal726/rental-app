/* One person: who they are, how to reach them, and a way into their page. */
import type { ReactNode } from "react";
import { HiOutlineAcademicCap, HiOutlineChevronRight, HiOutlineMapPin, HiOutlinePhone } from "react-icons/hi2";
import { href } from "../../app/router";
import { EXTRA_PHONE_FIELDS, type Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { telHref, whatsappHref } from "../../lib/contact";
import { initial } from "../../lib/format";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import styles from "./tenants.module.css";

export function TenantCard({ tenant, showRoom }: { tenant: Tenant; showRoom?: boolean }) {
  const { t } = useI18n();
  const page = href({ name: "tenant", id: tenant.TenantId });
  const whatsapp = tenant.Phone ? whatsappHref(tenant.Phone) : null;
  const work = tenant.College || tenant.Purpose;
  const extras = EXTRA_PHONE_FIELDS.filter((f) => tenant[f]).length;

  return (
    <li className={styles.card}>
      <a className={styles.head} href={page}>
        <span className={styles.avatar} aria-hidden>{initial(tenant.Name)}</span>
        <span className={styles.who}>
          <span className={styles.name}>{tenant.Name}</span>
          {showRoom && <span className={styles.room}>{tenant.Room}</span>}
        </span>
        <HiOutlineChevronRight className={styles.chevron} aria-hidden />
      </a>
      <dl className={styles.facts}>
        <Fact icon={<HiOutlinePhone />} label={t.tenant.fields.Phone} value={tenant.Phone && (extras ? `${tenant.Phone}  +${extras}` : tenant.Phone)} />
        <Fact icon={<HiOutlineAcademicCap />} label={t.tenant.fields.Purpose} value={work} />
        <Fact icon={<HiOutlineMapPin />} label={t.tenant.fields.City} value={tenant.City} />
      </dl>
      <div className={styles.actions}>
        {tenant.Phone
          ? <a href={telHref(tenant.Phone)} aria-label={`${t.common.call} ${tenant.Name}`}><HiOutlinePhone aria-hidden /> {t.common.call}</a>
          : <span aria-disabled="true"><HiOutlinePhone aria-hidden /> {t.common.call}</span>}
        {whatsapp
          ? <a className={styles.whatsapp} href={whatsapp} target="_blank" rel="noreferrer"><WhatsAppIcon /> WhatsApp</a>
          : <span aria-disabled="true"><WhatsAppIcon /> WhatsApp</span>}
      </div>
    </li>
  );
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value?: string }) {
  return (
    <div className={styles.fact}>
      <dt aria-label={label} title={label}>{icon}</dt>
      <dd>{value || "–"}</dd>
    </div>
  );
}
