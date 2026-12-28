import { useState } from "react";
import { billAmounts, readingPending } from "../../data/billing";
import { collection } from "../../data/collection";
import { currentMonth } from "../../data/months";
import { roomViews, tenantNames } from "../../data/selectors";
import { useCanEdit, useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { telHref, whatsappHref } from "../../lib/contact";
import { formatMoney } from "../../lib/format";
import { useMarkReceived } from "../common/useMarkReceived";

export type Filter = "all" | "due" | "missing" | "paid" | "vacant";
type Sort = "room" | "amount";
export type Home = NonNullable<ReturnType<typeof useHome>["model"]>;
export type Row = Home["rows"][number];

export function useHome() {
  const { state, reload } = useStore();
  const { t, month } = useI18n();
  const canEdit = useCanEdit();
  const { markReceived, busyId } = useMarkReceived();
  const [period, setPeriod] = useState(currentMonth);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, select] = useState("");
  const [expanded, expand] = useState(false);
  const [sort, setSort] = useState<{ key: Sort; reverse: boolean }>();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<"bill" | "send" | "reading" | null>(null);
  if (state.status !== "ready") return { state, reload, model: null };

  const c = collection(state.data, period);
  const dues = new Map(c.owes.map(o => [o.view.room.RoomId, o]));
  const views = roomViews(state.data, period);
  const labels = { all: t.roomsList.all, due: t.dashboard.due, missing: t.dashboard.missing, paid: t.home.paidUp, vacant: t.roomStatus.Vacant };
  const rows = views.map(view => {
    const { room, active, monthBill } = view;
    const id = room.RoomId;
    const due = dues.get(id);
    const reading = active?.bills.find(readingPending);
    const missing = !!active && !monthBill;
    const status: Filter = !active ? "vacant" : reading ? "missing" : due ? "due" : missing ? "missing" : "paid";
    const amount = due?.amount ?? (monthBill ? billAmounts(monthBill).total : null);
    const contact = active?.tenants.find(p => p.Phone);
    const day = active?.stay["Due day"] ?? room["Due day"];
    const date = day ? day + " " + month(due?.oldestMonth ?? period) : "";
    const when = due?.daysLate ? t.home.daysLate(due.daysLate) : date ? t.home.dueBy(date) : "";
    const key = active?.stay.StayId ?? id;
    const draftKey = key + "/" + period;
    const draftReading = {
      value: drafts[draftKey] ?? "",
      change: (value: string) => {
        select(id);
        setDrafts(d => ({ ...d, [draftKey]: value }));
      },
    };
    const open = (action: typeof dialog) => { select(id); setDialog(action); };
    return {
      id, room, active, monthBill, due, missing, status, reading, amount, when, draftReading,
      names: tenantNames(active?.tenants ?? []),
      phone: contact ? telHref(contact.Phone) : null,
      chat: contact && due ? whatsappHref(contact.Phone, t.home.reminder(contact.Name.split(" ")[0], formatMoney(due.amount), month(due.oldestMonth))) : null,
      busy: busyId === key,
      receive: () => due && markReceived(key, due.dueBills, room.Room),
      send: () => open("send"), generate: () => open("reading"), full: () => open("bill"),
    };
  });
  const matches = (row: typeof rows[number], f: Filter) =>
    f === "all" || row.status === f || (f === "missing" && row.missing) || (f === "due" && !!row.due);
  const filters = (Object.keys(labels) as Filter[]).map(key => ({ key, label: labels[key], count: rows.filter(r => matches(r, key)).length }));
  const visible = rows.filter(r => matches(r, filter));
  const order = new Map(c.owes.map((o, index) => [o.view.room.RoomId, index]));
  const rank = (r: typeof rows[number]) => order.get(r.id) ?? rows.length + (r.status === "missing" ? 0 : r.status === "paid" ? 1 : 2);
  visible.sort((a, b) => {
    if (!sort) return rank(a) - rank(b);
    const delta = sort.key === "room" ? a.room.Room.localeCompare(b.room.Room, undefined, {numeric:true}) : (a.amount ?? -1) - (b.amount ?? -1);
    return sort.reverse ? -delta : delta;
  });
  const changeFilter = (key: Filter) => { setFilter(key); expand(false); select(""); };
  const changeMonth = (value: string) => { setPeriod(value); changeFilter("all"); };
  const sortBy = (key: Sort) => setSort({ key, reverse: sort?.key === key ? !sort.reverse : key === "amount" });
  const left = Math.max(0, c.expected - c.collected);
  return { state, reload, model: {
    t, month, period, changeMonth, filter, changeFilter, filters, labels, sort, sortBy, expanded, expand,
    rows, visible, selected: rows.find(r => r.id === selected), select, dialog, setDialog, canEdit,
    c, left, percent: c.expected ? Math.round(c.collected * 100 / c.expected) : 0,
  }};
}
