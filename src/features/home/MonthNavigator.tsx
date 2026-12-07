import { useState } from "react";
import { HiOutlineCalendarDays, HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi2";
import { addMonths, compareMonths, currentMonth } from "../../data/months";
import type { MonthKey } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { Sheet } from "../../ui/Sheet";
import styles from "./monthNavigator.module.css";

export function MonthNavigator({ value, onChange }: { value: MonthKey; onChange: (month: MonthKey) => void }) {
  const { t, month } = useI18n();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(value.slice(0, 4)));
  const today = currentMonth();
  const status = compareMonths(value, today) > 0 ? t.home.upcomingMonth : compareMonths(value, today) === 0 ? t.home.currentMonth : "";
  const choose = (key: MonthKey) => { onChange(key); setOpen(false); };

  return (
    <>
      <div className={styles.bar}>
        <div className={styles.label}><span className={styles.calendar}><HiOutlineCalendarDays aria-hidden /></span><span><strong>{month(value)}</strong>{status && <small>{status}</small>}</span></div>
        <div className={styles.controls}>
          <button type="button" onClick={() => onChange(addMonths(value, -1))} aria-label={t.home.prevMonth}><HiOutlineChevronLeft /></button>
          <button type="button" className={styles.pick} onClick={() => { setYear(Number(value.slice(0, 4))); setOpen(true); }} aria-label={t.home.chooseMonth}>{t.home.chooseMonth}</button>
          <button type="button" onClick={() => onChange(addMonths(value, 1))} aria-label={t.home.nextMonth}><HiOutlineChevronRight /></button>
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.home.chooseMonth}>
        <div className={styles.yearBar}>
          <button type="button" onClick={() => setYear((n) => n - 1)} aria-label={String(year - 1)}><HiOutlineChevronLeft /></button>
          <strong>{year}</strong>
          <button type="button" onClick={() => setYear((n) => n + 1)} aria-label={String(year + 1)}><HiOutlineChevronRight /></button>
        </div>
        <div className={styles.monthGrid} role="group" aria-label={t.home.chooseMonth}>
          {t.monthNames.map((name, i) => {
            const key = `${year}-${String(i + 1).padStart(2, "0")}`;
            return <button type="button" key={key} className={key === value ? styles.selected : undefined} aria-pressed={key === value} onClick={() => choose(key)}>{name}</button>;
          })}
        </div>
        <button type="button" className={styles.today} onClick={() => choose(today)}>{t.home.currentMonth} · {month(today)}</button>
      </Sheet>
    </>
  );
}
