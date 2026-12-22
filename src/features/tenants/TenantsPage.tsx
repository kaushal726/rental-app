import { useState } from "react";
import { HiOutlineMagnifyingGlass, HiOutlineUserGroup } from "react-icons/hi2";
import { currentMonth } from "../../data/months";
import { roomViews } from "../../data/selectors";
import { useStore } from "../../data/store";
import { PHONE_FIELDS } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { EmptyState } from "../../ui/feedback";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { TenantList } from "./TenantList";
import styles from "./tenantsPage.module.css";

export function TenantsPage() {
  const { state, reload } = useStore();
  const { t } = useI18n();
  const [query, setQuery] = useState("");

  if (state.status === "loading") return <LoadingCards count={4} height={110} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;

  const rooms = roomViews(state.data, currentMonth()).filter((view) => view.active);
  const total = rooms.reduce((count, view) => count + (view.active?.tenants.length ?? 0), 0);
  const term = query.trim().toLocaleLowerCase();
  const shown = rooms.flatMap((view) => view.active!.tenants).filter((person) =>
    [person.Room, person.Name, ...PHONE_FIELDS.map((f) => person[f])].join(" ").toLocaleLowerCase().includes(term));

  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <span className={styles.icon} aria-hidden><HiOutlineUserGroup /></span>
        <p>{t.tenantsOverview.count(total, rooms.length)}</p>
      </div>
      {total > 0 ? (
        <>
          <label className={styles.search}>
            <HiOutlineMagnifyingGlass aria-hidden />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.tenantsOverview.search} aria-label={t.tenantsOverview.search} />
          </label>
          {shown.length ? (
            <TenantList tenants={shown} showRoom />
          ) : <EmptyState icon={<HiOutlineMagnifyingGlass />} title={t.tenantsOverview.noMatches} />}
        </>
      ) : <EmptyState icon={<HiOutlineUserGroup />} title={t.tenantsOverview.emptyTitle} message={t.tenantsOverview.emptyText} />}
    </div>
  );
}
