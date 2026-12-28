import { HiOutlineArrowsUpDown, HiOutlineBuildingOffice2, HiOutlineCalendarDays, HiOutlineChevronRight } from "react-icons/hi2";
import { href } from "../../app/router";
import { amountDue, billAmounts } from "../../data/billing";
import { formatMoney as money } from "../../lib/format";
import { Button } from "../../ui/Button";
import { EmptyState } from "../../ui/feedback";
import { QuickBill } from "../bills/QuickBill";
import { CollectButton, ContactLinks, RoomLink } from "./HomeControls";
import type { Home, Row } from "./useHome";
import s from "./home.module.css";

export function HomeDesktop({ home }: { home: Home }) {
  const { t, c, visible, selected, sort, sortBy } = home;
  const row = selected ?? visible[0];
  const direction = (key: "room" | "amount") => sort?.key !== key ? "none" : sort.reverse ? "descending" : "ascending";
  return <>
    <header className={s.toolbar}>
      <h1>{t.dashboard.ledger}</h1>
      {!home.canEdit && <span>{t.viewOnly.badge}</span>}
      <label><HiOutlineCalendarDays aria-hidden />
        <input type="month" aria-label={t.home.chooseMonth} value={home.period}
          onChange={e => { if (e.target.value && e.target.validity.valid) home.changeMonth(e.target.value); }} />
      </label>
    </header>
    <section className={s.metrics}>
      <div>{t.home.monthTotal}<strong>{money(c.expected)}</strong></div>
      <div>{t.home.collected}<strong className={s.paid}>{money(c.collected)}</strong></div>
      <div>{t.home.left}<strong>{money(home.left)}</strong></div>
      <div className={s.progress}>{t.home.percent(home.percent)}
        <progress value={home.percent} max={100} aria-label={t.home.collected} />
      </div>
    </section>
    <div className={s.workspace}>
      <section className={s.ledger}>
        <div className={s.filters}>{home.filters.map(f =>
          <button key={f.key} aria-pressed={home.filter === f.key} onClick={() => home.changeFilter(f.key)}>{f.label} <span>{f.count}</span></button>
        )}</div>
        {visible.length ? <table>
          <thead><tr>
            <th aria-sort={direction("room")}><button onClick={() => sortBy("room")}>{t.create.room} <HiOutlineArrowsUpDown /></button></th>
            <th>{t.dashboard.status}</th>
            <th aria-sort={direction("amount")}><button onClick={() => sortBy("amount")}>{t.dashboard.amount} <HiOutlineArrowsUpDown /></button></th>
          </tr></thead>
          <tbody>{visible.map(item =>
            <tr key={item.id} data-selected={item.id === row?.id} onClick={() => home.select(item.id)}>
              <td><button aria-pressed={item.id === row?.id}>{item.room.Room}
                {item.names && <small>{item.names}</small>}</button></td>
              <td><span className={s[item.status]}>{home.labels[item.status]}</span>
                {item.due && <small>{item.when}</small>}</td>
              <td>{item.amount !== null ? money(item.amount) : "—"} <HiOutlineChevronRight /></td>
            </tr>
          )}</tbody>
        </table> : <EmptyState icon={<HiOutlineBuildingOffice2 />} title={t.roomsList.noMatches}
          action={home.rows.length ? <Button onClick={() => home.changeFilter("all")}>{t.roomsList.all}</Button> : <a className={s.link} href={href({name:"rooms"})}>{t.nav.rooms}</a>} />}
      </section>
      {row && <DesktopDetail home={home} row={row} />}
    </div>
  </>;
}

function DesktopDetail({ home, row }: { home: Home; row: Row }) {
  const { t, month } = home;
  const bills = row.due?.dueBills ?? (row.monthBill ? [row.monthBill] : []);
  return <aside className={s.detail}>
    <h2>{row.room.Room}</h2>
    <div className={s.contactRow}><span>{row.names || t.roomStatus.Vacant}</span><ContactLinks row={row} home={home} /></div>
    {bills.map(b => {
      const { charge, units, total } = billAmounts(b);
      return <dl key={b.BillId} className={s.facts}>
        <dt>{month(b.Month)}</dt><dd>{money(row.due ? amountDue(b) : total)}</dd>
        <dt>{t.room.rent}</dt><dd>{money(b.Rent ?? 0)}</dd>
        <dt>{t.room.electricity}{units !== null && " · " + t.room.units(units)}</dt>
        <dd>{charge == null ? "—" : money(charge)}</dd>
      </dl>;
    })}
    {row.due && <div className={s.amount}>{t.home.toCollect}<strong>{money(row.due.amount)}</strong></div>}
    <div className={s.buttons}>
      {row.due && !row.reading && <Button onClick={row.send}>{t.send.button}</Button>}
      <CollectButton row={row} home={home} />
    </div>
    {row.missing && row.active && home.canEdit && <QuickBill key={row.id + home.period} stayId={row.active.stay.StayId}
      room={row.room} stayBills={row.active.bills} targetMonth={home.period} draftReading={row.draftReading} onFullForm={row.full} />}
    <RoomLink row={row} home={home} />
  </aside>;
}
