import type { ReactNode } from "react";
import { FiArrowLeft, FiClock, FiGrid, FiSettings } from "react-icons/fi";
import { useI18n } from "../i18n/language";
import type { Strings } from "../i18n/strings";
import { cx } from "../lib/cx";
import { APP_NAME } from "./brand";
import { href } from "./router";
import type { Route } from "./routes";
import styles from "./shell.module.css";

const TABS: { route: Route; label: keyof Strings["nav"]; icon: ReactNode; matches: Route["name"][] }[] = [
  { route: { name: "rooms" }, label: "rooms", icon: <FiGrid />, matches: ["rooms", "room"] },
  { route: { name: "history" }, label: "history", icon: <FiClock />, matches: ["history", "historyStay"] },
  { route: { name: "settings" }, label: "settings", icon: <FiSettings />, matches: ["settings"] },
];

interface ShellProps {
  route: Route;
  title: string;
  /** Where the back arrow goes; no arrow on top-level screens. */
  back?: Route;
  action?: ReactNode;
  children: ReactNode;
}

export function Shell({ route, title, back, action, children }: ShellProps) {
  const { t } = useI18n();
  const tabs = TABS.map((tab) => ({ ...tab, label: t.nav[tab.label], active: tab.matches.includes(route.name) }));
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {back ? (
            <a className={styles.back} href={href(back)} aria-label="Back"><FiArrowLeft /></a>
          ) : (
            <span className={styles.brand}>{APP_NAME}</span>
          )}
          <h1 className={cx(styles.title, !back && styles.titleHiddenOnPhone)}>{back ? title : ""}</h1>
          <nav className={styles.topTabs} aria-label="Main">
            {tabs.map((tab) => (
              <a key={tab.label} href={href(tab.route)} className={cx(styles.topTab, tab.active && styles.active)} aria-current={tab.active ? "page" : undefined}>
                {tab.icon}<span>{tab.label}</span>
              </a>
            ))}
          </nav>
          <div className={styles.action}>{action}</div>
        </div>
      </header>
      <main className={styles.main}>
        {!back && <h1 className={styles.pageTitle}>{title}</h1>}
        {children}
      </main>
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
