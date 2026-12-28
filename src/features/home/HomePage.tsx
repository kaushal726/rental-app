import { CreateHub } from "../../app/CreateHub";
import { Sidebar } from "../../app/Shell";
import { LoadError, LoadingCards } from "../../ui/PageStates";
import { useDesktop } from "../../ui/useDesktop";
import { SendBillSheet } from "../billing-share/SendBillSheet";
import { BillSheet } from "../bills/BillSheet";
import { HomeDesktop } from "./HomeDesktop";
import { HomeMobile, PhoneNav } from "./HomeMobile";
import { useHome } from "./useHome";
import s from "./home.module.css";

export function HomePage() {
  const desktop = useDesktop();
  const { model, state, reload } = useHome();
  const row = model?.selected;
  return (
    <div className={desktop ? s.desktop : s.phone}>
      {desktop ? <Sidebar route={{ name: "home" }} /> : <PhoneNav />}
      <main className={s.main}>
        <div className={s.add}><CreateHub /></div>
        {state.status === "loading" && <LoadingCards count={4} height={100} />}
        {state.status === "error" && <LoadError code={state.code} onRetry={reload} />}
        {model && (desktop ? <HomeDesktop home={model} /> : <HomeMobile home={model} />)}
      </main>
      {model && row?.active && model.dialog === "send" && row.due && (
        <SendBillSheet bills={row.due.dueBills} room={row.room.Room} onClose={() => model.setDialog(null)} />
      )}
      {model && row?.active && (model.dialog === "bill" || model.dialog === "reading") && (
        <BillSheet stayId={row.active.stay.StayId} room={row.room} stayBills={row.active.bills}
          bill={model.dialog === "reading" ? row.reading : undefined} targetMonth={model.period}
          onClose={() => model.setDialog(null)} />
      )}
    </div>
  );
}
