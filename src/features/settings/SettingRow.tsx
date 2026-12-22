/* One setting: an icon, its name and explanation, a control beside them (a switch)
 * and/or actions below. */
import type { ReactNode } from "react";
import styles from "./settings.module.css";

interface SettingRowProps {
  icon: ReactNode;
  title: string;
  text?: ReactNode;
  control?: ReactNode;
  children?: ReactNode;
}

export function SettingRow({ icon, title, text, control, children }: SettingRowProps) {
  return (
    <li className={styles.row}>
      <span className={styles.icon} aria-hidden>{icon}</span>
      <div className={styles.main}>
        <h2 className={styles.title}>{title}</h2>
        {text && <p className={styles.text}>{text}</p>}
      </div>
      {control}
      {children && <div className={styles.extra}>{children}</div>}
    </li>
  );
}
