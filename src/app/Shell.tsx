import type { ReactNode } from "react";
import { HiOutlineArrowLeft, HiOutlineChartBarSquare, HiOutlineClock, HiOutlineCog6Tooth, HiOutlineSquares2X2, HiOutlineUserGroup } from "react-icons/hi2";
import { useI18n } from "../i18n/language";
import type { Strings } from "../i18n/strings";
import { cx } from "../lib/cx";
import { APP_NAME } from "./brand";
import { CreateHub } from "./CreateHub";
import { canGoBackInApp, href } from "./router";
import type { Route } from "./routes";
import styles from "./shell.module.css";

export const TABS: { route: Route; label: keyof Strings["nav"]; icon: ReactNode; matches: Route["name"][] }[] = [
  { route: { name: "home" }, label: "home", icon: <HiOutlineChartBarSquare />, matches: ["home"] },
  { route: { name: "rooms" }, label: "rooms", icon: <HiOutlineSquares2X2 />, matches: ["rooms", "room"] },
  { route: { name: "tenants" }, label: "tenants", icon: <HiOutlineUserGroup />, matches: ["tenants", "tenant"] },
  { route: { name: "history" }, label: "history", icon: <HiOutlineClock />, matches: ["history", "historyStay"] },
  { route: { name: "settings" }, label: "settings", icon: <HiOutlineCog6Tooth />, matches: ["settings"] },
];

interface ShellProps {
  route: Route;
  title: string;
  /** Where the back arrow goes; top-level screens have none and show a large title instead. */
  back?: Route;
  /** Take the back arrow to the screen the user came from, when that was inside the app. */
  backInApp?: boolean;
  /** Shown at the right of the title row. */
  action?: ReactNode;
  children: ReactNode;
}

export function Shell({ route, title, back, backInApp, action, children }: ShellProps) {
  const { t } = useI18n();
  const tabs = TABS.map((tab) => ({ ...tab, label: t.nav[tab.label], active: tab.matches.includes(route.name) }));
  return (
    <div className={styles.shell}>
      <Sidebar route={route}><div className={styles.sidebarAdd}><CreateHub /></div></Sidebar>
      <div className={styles.workspace}>
        <header className={styles.top}>
          <div className={styles.topInner}>
            {back && (
              <a className={styles.back} href={href(back)} aria-label={t.common.back}
                onClick={backInApp ? (e) => { if (canGoBackInApp()) { e.preventDefault(); history.back(); } } : undefined}><HiOutlineArrowLeft /></a>
            )}
            <div className={styles.titleWrap}>
              <h1 className={styles.pageTitle}>{title}</h1>
            </div>
            <div className={styles.action}>{action}<span className={styles.headerAdd}><CreateHub /></span></div>
          </div>
        </header>
        <main className={styles.main}>{children}</main>
      </div>
      <nav className={styles.tabbar} aria-label="Main">
        {tabs.map((tab) => (
          <a key={tab.label} href={href(tab.route)} className={cx(styles.tab, tab.active && styles.active)} aria-current={tab.active ? "page" : undefined}>
            <span className={styles.tabIcon} aria-hidden>{tab.icon}</span>
            <span>{tab.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

/** Tabs in the header bar on tablets and computers (phones use the bottom bar). */
function TopTabs({ tabs }: { tabs: { route: Route; label: string; icon: ReactNode; active: boolean }[] }) {
  return (
    <nav className={styles.topTabs} aria-label="Main">
      {tabs.map((tab) => (
        <a key={tab.label} href={href(tab.route)} className={cx(styles.topTab, tab.active && styles.active)} aria-current={tab.active ? "page" : undefined}>
          {tab.icon}<span>{tab.label}</span>
        </a>
      ))}
    </nav>
  );
}


export function Sidebar({ route, children }: { route: Route; children?: ReactNode }) {
  const { t } = useI18n();
  const tabs = TABS.map(tab => ({ ...tab, label: t.nav[tab.label], active: tab.matches.includes(route.name) }));
  return (
      <aside className={styles.sidebar}>
        <a href={href({ name: "home" })} className={styles.brand}><img className={styles.brandIcon} src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" width={39} height={39} /><span>{APP_NAME}<small>Property ledger</small></span></a>
        <TopTabs tabs={tabs} />
        {children}
      </aside>
  );
}
