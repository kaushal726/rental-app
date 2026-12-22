import type { Tenant } from "../../data/types";
import { cx } from "../../lib/cx";
import { TenantCard } from "./TenantCard";
import styles from "./tenants.module.css";

/** People as cards. `inset` pads them when they sit inside a card with a heading. */
export function TenantList({ tenants, inset, showRoom }: { tenants: Tenant[]; inset?: boolean; showRoom?: boolean }) {
  return (
    <ul className={cx(styles.list, inset && styles.inset)}>
      {tenants.map((tenant) => <TenantCard key={tenant.TenantId} tenant={tenant} showRoom={showRoom} />)}
    </ul>
  );
}
