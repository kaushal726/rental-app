import { useState } from "react";
import { HiOutlineBuildingOffice2, HiOutlineChevronDown, HiOutlineChevronRight, HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import { APP_NAME } from "../../app/brand";
import { href } from "../../app/router";
import { TABS } from "../../app/Shell";
import { billAmounts } from "../../data/billing";
import { useCanEdit } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { formatMoney as money, initial } from "../../lib/format";
import { Button } from "../../ui/Button";
import { EmptyState } from "../../ui/feedback";
import { Sheet } from "../../ui/Sheet";
import { QuickBill } from "../bills/QuickBill";
import { CollectButton, ContactLinks, RoomLink } from "./HomeControls";
import { MonthNavigator } from "./MonthNavigator";
import type { Home, Row } from "./useHome";
import s from "./home.module.css";

const LIMIT = 4;

export function PhoneNav() {
  const { t } = useI18n();
  const [more, setMore] = useState(false);
  const canEdit = useCanEdit();
  const links = TABS.map(tab => <a key={tab.label} href={href(tab.route)} aria-current={tab.label === "home" ? "page" : undefined}>
    {tab.icon}{t.nav[tab.label]}
  </a>);
  return <>
    <nav className={s.nav}>
      {links.slice(0, 2)}
      {canEdit && <span aria-hidden />}
      {links[2]}
      <button onClick={() => setMore(true)}><HiOutlineEllipsisHorizontal />{t.dashboard.more}</button>
    </nav>
    <Sheet title={t.dashboard.more} open={more} onClose={() => setMore(false)}>
      <div className={s.more}>{links.slice(3)}</div>
    </Sheet>
  </>;
}

export function HomeMobile({ home }: { home: Home }) {
  const { t, c, period, visible, selected, expanded, expand } = home;
  const [summary, setSummary] = useState(false);
  return <>
    <header className={s.mobileHead}>
      <h1>{APP_NAME}</h1>
      <MonthNavigator value={period} onChange={home.changeMonth} />
    </header>
    <section className={s.balance}>
      <button onClick={() => setSummary(!summary)} aria-expanded={summary}>
        <span>{t.dashboard.outstanding}<strong>{money(c.pending)}</strong></span>
        <span className={s.breakdown}>{t.dashboard.summary}<HiOutlineChevronDown /></span>
      </button>
      {summary && <dl className={s.facts}>
        <dt>{t.home.monthTotal}</dt><dd>{money(c.expected)}</dd>
        <dt>{t.home.collected}</dt><dd>{money(c.collected)}</dd>
        <dt>{t.home.left}</dt><dd>{money(home.left)}</dd>
      </dl>}
    </section>
    <section className={s.queue}>
      <div className={s.tabs}>{home.filters.filter(f => f.count || f.key === home.filter || f.key === "all").map(f =>
        <button key={f.key} aria-pressed={home.filter === f.key} onClick={() => home.changeFilter(f.key)}>{f.label} {f.count}</button>
      )}</div>
      {visible.slice(0, expanded ? undefined : LIMIT).map(row =>
        <button className={s.line} key={row.id} onClick={() => home.select(row.id)}>
          <span className={s.avatar}>{initial(row.room.Room)}</span>
          <span className={s.name}>{row.room.Room}<small className={s[row.status]}>
            {row.status === "due" && row.when ? row.when : home.labels[row.status]}
          </small></span>
          {row.amount !== null && <strong>{money(row.amount)}</strong>}
          <HiOutlineChevronRight aria-hidden />
        </button>
      )}
      {!visible.length && <EmptyState icon={<HiOutlineBuildingOffice2 />} title={t.roomsList.noMatches}
        action={home.rows.length ? <Button onClick={() => home.changeFilter("all")}>{t.roomsList.all}</Button> : <a className={s.link} href={href({name:"rooms"})}>{t.nav.rooms}</a>} />}
      {visible.length > LIMIT && <button className={s.show} onClick={() => expand(!expanded)}>{expanded ? t.dashboard.less : t.dashboard.all}</button>}
    </section>
    {selected && <PhoneDetail row={selected} home={home} />}
  </>;
}

function PhoneDetail({ row, home }: { row: Row; home: Home }) {
  const { t, month } = home;
  const bills = row.due?.dueBills ?? (row.monthBill ? [row.monthBill] : []);
  return <Sheet open onClose={() => home.select("")} title={row.room.Room} subtitle={row.names}
    footer={<div className={s.buttons}>
      <ContactLinks row={row} home={home} />
      {row.due && !row.reading && <Button onClick={row.send}>{t.send.button}</Button>}
      <CollectButton row={row} home={home} />
    </div>}>
    {bills.map(b => <dl key={b.BillId} className={s.facts}>
      <dt>{month(b.Month)} · {t.room.rent}</dt><dd>{money(b.Rent ?? 0)}</dd>
      <dt>{t.room.electricity}</dt><dd>{billAmounts(b).charge == null ? "—" : money(billAmounts(b).charge!)}</dd>
    </dl>)}
    {row.amount !== null && <div className={s.amount}>{row.due ? t.home.toCollect : t.home.paidUp}<strong>{money(row.amount)}</strong></div>}
    {row.missing && row.active && home.canEdit && <QuickBill stayId={row.active.stay.StayId} room={row.room} stayBills={row.active.bills}
      targetMonth={home.period} draftReading={row.draftReading} onFullForm={row.full} />}
    <RoomLink row={row} home={home} />
  </Sheet>;
}
