import { useState } from "react";
import { HiOutlineMagnifyingGlass, HiOutlineUserGroup } from "react-icons/hi2";
import { href } from "../../app/router";
import { currentMonth } from "../../data/months";
import { roomViews } from "../../data/selectors";
import { useStore } from "../../data/store";
import type { Tenant } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { EmptyState } from "../../ui/feedback";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { TenantList } from "./TenantList";
import { TenantSheet } from "./TenantSheet";
import styles from "./tenantsPage.module.css";

export function TenantsPage() {
  const { state, reload } = useStore();
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<{ tenant: Tenant; roomName: string } | null>(null);

  if (state.status === "loading") return <LoadingCards count={4} height={110} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;

  const rooms = roomViews(state.data, currentMonth()).filter((view) => view.active);
  const total = rooms.reduce((count, view) => count + (view.active?.tenants.length ?? 0), 0);
  const term = query.trim().toLocaleLowerCase();
  const shown = rooms.map((view) => ({
    view,
    people: view.active!.tenants.filter((person) =>
      `${view.room.Room} ${person.Name} ${person.Phone} ${person["Phone 2"]}`.toLocaleLowerCase().includes(term)),
  })).filter(({ people }) => people.length);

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
            <div className={styles.grid}>
              {shown.map(({ view, people }) => (
                <section key={view.room.RoomId} className={styles.roomSection}>
                  <header className={styles.roomHeader}><div><h2>{view.room.Room}</h2><span>{people.length} {t.nav.tenants}</span></div>
                    <a className={styles.viewRoom} href={href({ name: "room", id: view.room.RoomId })}>{t.tenantsOverview.viewRoom}</a></header>
                  <TenantList tenants={people} onOpen={(tenant) => setSelected({ tenant, roomName: view.room.Room })} />
                </section>
              ))}
            </div>
          ) : <EmptyState icon={<HiOutlineMagnifyingGlass />} title={t.tenantsOverview.noMatches} />}
        </>
      ) : <EmptyState icon={<HiOutlineUserGroup />} title={t.tenantsOverview.emptyTitle} message={t.tenantsOverview.emptyText} />}
      {selected && <TenantSheet tenant={selected.tenant} roomName={selected.roomName} readOnly onClose={() => setSelected(null)} />}
    </div>
  );
}
