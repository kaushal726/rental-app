import { useState } from "react";
import { FiLock, FiLogOut, FiRefreshCw, FiUnlock } from "react-icons/fi";
import { setConnection, useConnection } from "../../api/connection";
import { APP_NAME } from "../../app/brand";
import { ChoosePinForm } from "../../app/GateScreens";
import { forgetPin, lock, usePinState } from "../../app/pinLock";
import { useCanEdit, useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { LanguageSwitch } from "../../ui/LanguageSwitch";
import { InstallCard } from "../common/InstallCard";
import { ViewOnlyAccess } from "./ViewOnlyAccess";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import styles from "./settings.module.css";

export function SettingsPage() {
  const { t } = useI18n();
  const connection = useConnection();
  const { reload } = useStore();
  const ask = useConfirm();
  const toast = useToast();
  const pin = usePinState();
  const [choosing, setChoosing] = useState(false);
  const canEdit = useCanEdit();

  const disconnect = async () => {
    if (!(await ask({ title: t.settings.disconnectTitle, message: t.settings.disconnectMessage, confirmLabel: t.settings.disconnect, danger: true }))) return;
    forgetPin();
    setConnection(null);
  };

  return (
    <div className={styles.stack}>
      <InstallCard />
      {!canEdit && (
        <section className={styles.card}>
          <span className={styles.viewBadge}>{t.viewOnly.badge}</span>
          <p className={styles.pinText + " " + styles.viewText}>{t.viewOnly.viewerText}</p>
        </section>
      )}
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

      {canEdit && <ViewOnlyAccess />}

      <section className={styles.card}>
        <h2 className={styles.heading}>{t.settings.security}</h2>
        <p className={styles.pinText}>{pin === "off" ? t.settings.pinOffText : t.settings.pinOnText}</p>
        <div className={styles.actions}>
          {pin === "off" ? (
            <Button icon={<FiLock />} onClick={() => setChoosing(true)}>{t.settings.setPin}</Button>
          ) : (
            <>
              <Button icon={<FiLock />} onClick={lock}>{t.settings.lockNow}</Button>
              <Button icon={<FiUnlock />} onClick={() => { forgetPin(); toast(t.settings.pinRemoved); }}>{t.settings.removePin}</Button>
            </>
          )}
        </div>
        <p className={styles.version}>{APP_NAME} v{__APP_VERSION__}</p>
      </section>

      <Sheet open={choosing} onClose={() => setChoosing(false)} title={t.gate.chooseTitle}>
        <ChoosePinForm onDone={() => { setChoosing(false); toast(t.settings.pinSet); }} />
      </Sheet>
    </div>
  );
}
