/* A tenant's details as a full page, opened from Tenants, a room or History. It opens
 * read only; a current tenant has an Edit button (not on view-only phones). */
import { useState } from "react";
import { HiOutlinePencilSquare, HiOutlineUser } from "react-icons/hi2";
import { useCanEdit, useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { initial } from "../../lib/format";
import { Button } from "../../ui/Button";
import { EmptyState } from "../../ui/feedback";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { TenantDetails } from "./TenantDetails";
import { TenantForm } from "./TenantForm";
import styles from "./tenantPage.module.css";

export function TenantPage({ tenantId }: { tenantId: string }) {
  const { state, reload } = useStore();
  const { t } = useI18n();
  const canEdit = useCanEdit();
  const [editing, setEditing] = useState(false);
  if (state.status === "loading") return <LoadingCards count={3} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;

  const current = state.data.tenants.find((p) => p.TenantId === tenantId);
  const tenant = current ?? state.data.historyTenants.find((p) => p.TenantId === tenantId);
  if (!tenant) return <EmptyState icon={<HiOutlineUser />} title={t.tenant.notFound} />;

  return (
    <div className="enter stack">
      <section className={styles.head}>
        <span className={styles.avatar} aria-hidden>{initial(tenant.Name)}</span>
        <div className={styles.headText}>
          <h2 className={styles.name}>{tenant.Name}</h2>
          <p className={styles.sub}>{tenant.Room}{!current && ` · ${t.history.readOnly}`}</p>
        </div>
        {current && canEdit && !editing && (
          <Button className={styles.edit} variant="primary" icon={<HiOutlinePencilSquare />} onClick={() => setEditing(true)}>{t.common.edit}</Button>
        )}
      </section>
      {current && canEdit && editing
        ? <TenantForm key={tenant.TenantId} tenant={tenant} onDone={() => setEditing(false)} />
        : <TenantDetails tenant={tenant} />}
    </div>
  );
}
