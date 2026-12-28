import { HiOutlineArrowUpRight, HiOutlineCheck, HiOutlinePhone } from "react-icons/hi2";
import { href } from "../../app/router";
import { Button } from "../../ui/Button";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import type { Home, Row } from "./useHome";
import s from "./home.module.css";

export function ContactLinks({ row, home: { t } }: { row: Row; home: Home }) {
  return <>
    {row.phone && <a className={s.contact} href={row.phone} aria-label={t.common.call}><HiOutlinePhone /></a>}
    {row.chat && <a className={s.contact} href={row.chat} target="_blank" rel="noreferrer" aria-label={t.home.whatsapp}><WhatsAppIcon /></a>}
  </>;
}

export function CollectButton({ row, home: { canEdit, t } }: { row: Row; home: Home }) {
  if (!canEdit) return null;
  if (row.reading) return <Button variant="primary" disabled={row.reading.BillId.startsWith("pending-")} onClick={row.generate}>{t.home.makeBill}</Button>;
  if (!row.due) return null;
  return <Button variant="primary" icon={<HiOutlineCheck />} disabled={row.busy} onClick={row.receive}>{row.busy ? t.common.saving : t.home.markPaid}</Button>;
}

export function RoomLink({ row, home: { t, canEdit } }: { row: Row; home: Home }) {
  return <a href={href({ name: "room", id: row.id })} className={s.link}>
    {row.active || !canEdit ? t.tenantsOverview.viewRoom : t.rooms.addTenants} <HiOutlineArrowUpRight aria-hidden />
  </a>;
}
