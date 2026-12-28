import { useEffect } from "react";
import { HiOutlineMap } from "react-icons/hi2";
import { useConnection } from "../api/connection";
import { StoreProvider, useStore } from "../data/store";
import { HistoryPage, HistoryStayPage } from "../features/history/HistoryPages";
import { HomePage } from "../features/home/HomePage";
import { RoomPage } from "../features/room/RoomPage";
import { RoomsPage } from "../features/rooms/RoomsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { TenantPage } from "../features/tenants/TenantPage";
import { TenantsPage } from "../features/tenants/TenantsPage";
import { useI18n } from "../i18n/language";
import { ConfirmProvider } from "../ui/Confirm";
import { EmptyState } from "../ui/feedback";
import { ToastProvider } from "../ui/Toast";
import { ConnectScreen, PinScreen } from "./GateScreens";
import { usePinState } from "./pinLock";
import { href, useRoute } from "./router";
import type { Route } from "./routes";
import { Shell } from "./Shell";

export function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Gates />
      </ConfirmProvider>
    </ToastProvider>
  );
}

/** Connect → PIN → app. */
function Gates() {
  const connection = useConnection();
  const pin = usePinState();
  const route = useRoute();
  useEffect(() => {
    if (connection && route.name === "connect") history.replaceState(null, "", href({ name: "home" }));
  }, [connection, route.name]);
  if (!connection) return <ConnectScreen />;
  if (pin === "locked") return <PinScreen />;
  return (
    <StoreProvider connection={connection}>
      <Screen route={route.name === "connect" ? { name: "home" } : route} />
    </StoreProvider>
  );
}

function Screen({ route }: { route: Route }) {
  const { t } = useI18n();
  const { state } = useStore();
  const data = state.status === "ready" ? state.data : null;

  switch (route.name) {
    case "home":
      return <Shell route={route} title={t.home.title}><HomePage /></Shell>;
    case "rooms":
      return <Shell route={route} title={t.nav.rooms}><RoomsPage /></Shell>;
    case "tenants":
      return <Shell route={route} title={t.tenantsOverview.title}><TenantsPage /></Shell>;
    case "tenant": {
      const person = data?.tenants.find((p) => p.TenantId === route.id) ?? data?.historyTenants.find((p) => p.TenantId === route.id);
      // Where the arrow goes when the user did not come from inside the app: the person's room or past stay.
      const parent: Route = person
        ? data?.tenants.includes(person) ? { name: "room", id: person.RoomId } : { name: "historyStay", id: person.StayId }
        : { name: "tenants" };
      return <Shell route={route} title={person?.Name ?? ""} back={parent} backInApp><TenantPage key={route.id} tenantId={route.id} /></Shell>;
    }
    case "room": {
      const name = data?.rooms.find((r) => r.RoomId === route.id)?.Room ?? "";
      return <Shell route={route} title={name} back={{ name: "rooms" }}><RoomPage roomId={route.id} /></Shell>;
    }
    case "history":
      return <Shell route={route} title={t.nav.history}><HistoryPage /></Shell>;
    case "historyStay": {
      const name = data?.historyStays.find((s) => s.StayId === route.id)?.Room ?? "";
      return <Shell route={route} title={name} back={{ name: "history" }}><HistoryStayPage stayId={route.id} /></Shell>;
    }
    case "settings":
      return <Shell route={route} title={t.nav.settings}><SettingsPage /></Shell>;
    default:
      return (
        <Shell route={route} title="" back={{ name: "home" }}>
          <EmptyState icon={<HiOutlineMap />} title={t.room.pageNotFound} />
        </Shell>
      );
  }
}
