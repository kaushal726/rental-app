/* All rooms in one calm list: who lives there and the monthly rent, or that it's empty. */
import { useState } from "react";
import { HiOutlineChevronRight, HiOutlineHomeModern, HiOutlineMagnifyingGlass, HiOutlinePlus } from "react-icons/hi2";
import { href } from "../../app/router";
import { currentMonth } from "../../data/months";
import { roomViews, summary, tenantNames } from "../../data/selectors";
import { useCanEdit, useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { cx } from "../../lib/cx";
import { formatMoney } from "../../lib/format";
import { EmptyState } from "../../ui/feedback";
import { Group } from "../../ui/Group";
import { Button } from "../../ui/Button";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { RoomSettingsSheet } from "../room/RoomSheets";
import styles from "./rooms.module.css";

export function RoomsPage() {
  const { state, reload } = useStore();
  const { t } = useI18n();
  const canEdit = useCanEdit();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "occupied" | "vacant">("all");
  const addButton = canEdit ? <Button size="sm" variant="ghost" icon={<HiOutlinePlus />} onClick={() => setAdding(true)}>{t.newRoom.add}</Button> : undefined;
  const addSheet = adding && <RoomSettingsSheet onClose={() => setAdding(false)} />;

  if (state.status === "loading") return <LoadingCards count={5} height={68} />;
  if (state.status === "error") return <LoadError code={state.code} onRetry={reload} />;
  if (!state.data.rooms.length) {
    return <><EmptyState icon={<HiOutlineHomeModern />} title={t.rooms.emptyTitle} message={t.rooms.emptyText} action={addButton} />{addSheet}</>;
  }

  const views = roomViews(state.data, currentMonth());
  const s = summary(views);
  const shown = views.filter((view) => (filter === "all" || (filter === "occupied") === Boolean(view.active)) &&
    `${view.room.Room} ${tenantNames(view.active?.tenants ?? [])}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return (
    <div className="enter">
    <div className={styles.toolbar}>
      <div className={styles.intro}><strong>{t.roomsList.subtitle(s.occupied, views.length)}</strong><span>{t.rooms.missingBills(s.missingBills)}</span></div>
      {addButton}
    </div>
    <label className={styles.search}><HiOutlineMagnifyingGlass aria-hidden /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.roomsList.search} aria-label={t.roomsList.search} /></label>
    <div className={styles.filters} role="group" aria-label={t.nav.rooms}>
      {(["all", "occupied", "vacant"] as const).map((key) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{t.roomsList[key]}</button>)}
    </div>
    <Group className={styles.group} title={t.nav.rooms} count={shown.length}>
      <ul className={styles.list}>
        {shown.map(({ room, active }) => {
          const rent = active?.bills[active.bills.length - 1]?.Rent;
          return (
            <li key={room.RoomId}>
              <a className={styles.row} href={href({ name: "room", id: room.RoomId })}>
                <span className={styles.roomIcon} aria-hidden><HiOutlineHomeModern /></span>
                <span className={styles.text}>
                  <span className={styles.name}>{room.Room}</span>
                  <span className={styles.sub}>{active ? tenantNames(active.tenants) : t.rooms.vacantText}</span>
                </span>
                <span className={cx(styles.status, active ? styles.occupied : styles.vacant)}>{t.roomStatus[active ? "Occupied" : "Vacant"]}</span>
                <span className={styles.rowFoot}>
                  <span className={styles.rent + " num"}>{active && rent != null ? t.roomsList.perMonth(formatMoney(rent)) : !active ? t.tenantsOverview.viewRoom : ""}</span>
                  <HiOutlineChevronRight className={styles.chevron} aria-hidden />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className={styles.noMatches}>{t.roomsList.noMatches}</p>}
    </Group>
    {addSheet}
    </div>
  );
}
