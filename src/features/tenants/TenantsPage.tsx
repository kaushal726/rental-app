import { useState } from "react";
import { href } from "../../app/router";
import { HiOutlineMagnifyingGlass, HiOutlineUserGroup } from "react-icons/hi2";
import { currentMonth } from "../../data/months";
import { roomViews } from "../../data/selectors";
import { useStore } from "../../data/store";
import { PHONE_FIELDS } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { EmptyState } from "../../ui/feedback";
import { Group } from "../../ui/Group";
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
  // One section per room; while searching, rooms without a match drop out.
  const sections = rooms
    .map(({ room, active }) => ({
      room,
      people: active!.tenants.filter((person) =>
        [person.Room, person.Name, ...PHONE_FIELDS.map((f) => person[f])].join(" ").toLocaleLowerCase().includes(term)),
    }))
    .filter((section) => section.people.length > 0);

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
          {sections.length ? sections.map(({ room, people }) => (
            <Group key={room.RoomId} title={room.Room} count={people.length}
              action={<a className={styles.viewRoom} href={href({ name: "room", id: room.RoomId })}>{t.tenantsOverview.viewRoom}</a>}>
              <TenantList tenants={people} inset />
            </Group>
          )) : <EmptyState icon={<HiOutlineMagnifyingGlass />} title={t.tenantsOverview.noMatches} />}
        </>
      ) : <EmptyState icon={<HiOutlineUserGroup />} title={t.tenantsOverview.emptyTitle} message={t.tenantsOverview.emptyText} />}
    </div>
  );
}
