import { FiLock, FiLogOut, FiRefreshCw } from "react-icons/fi";
import { setConnection, useConnection } from "../../api/connection";
import { APP_NAME } from "../../app/brand";
import { forgetPin, lock } from "../../app/pinLock";
import { useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { LanguageSwitch } from "../../ui/LanguageSwitch";
import { InstallCard } from "../common/InstallCard";
import { useToast } from "../../ui/Toast";
import styles from "./settings.module.css";

export function SettingsPage() {
  const { t } = useI18n();
  const connection = useConnection();
  const { reload } = useStore();
  const ask = useConfirm();
  const toast = useToast();

  const disconnect = async () => {
    if (!(await ask({ title: t.settings.disconnectTitle, message: t.settings.disconnectMessage, confirmLabel: t.settings.disconnect, danger: true }))) return;
    forgetPin();
    setConnection(null);
  };

  return (
    <div className={styles.stack}>
      <InstallCard />
      <section className={styles.card}>
        <h2 className={styles.heading}>{t.settings.language}</h2>
        <LanguageSwitch />
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>{t.settings.connection}</h2>
        <p className={styles.status}><span className={styles.dot} aria-hidden /> {t.settings.connected}</p>
        {connection && <p className={styles.url}>{connection.url}</p>}
        <div className={styles.actions}>
          <Button icon={<FiRefreshCw />} onClick={() => { reload(); toast(t.settings.reloaded); }}>{t.settings.reload}</Button>
          <Button variant="danger" icon={<FiLogOut />} onClick={disconnect}>{t.settings.disconnect}</Button>
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>{t.settings.security}</h2>
        <Button icon={<FiLock />} onClick={lock}>{t.settings.lockNow}</Button>
        <p className={styles.version}>{APP_NAME} v{__APP_VERSION__}</p>
      </section>
    </div>
  );
}
