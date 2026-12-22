import { useState } from "react";
import { HiOutlineArrowPath, HiOutlineArrowRightOnRectangle, HiOutlineEye, HiOutlineLanguage, HiOutlineLockClosed, HiOutlineLockOpen, HiOutlineTableCells } from "react-icons/hi2";
import { setConnection, useConnection } from "../../api/connection";
import { APP_NAME } from "../../app/brand";
import { ChoosePinForm } from "../../app/GateScreens";
import { forgetPin, lock, usePinState } from "../../app/pinLock";
import { setViewOnly } from "../../app/viewOnly";
import { useCanEdit, useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { LanguageSwitch } from "../../ui/LanguageSwitch";
import { InstallCard } from "../common/InstallCard";
import { Sheet } from "../../ui/Sheet";
import { useToast } from "../../ui/Toast";
import { SettingRow } from "./SettingRow";
import { UpiSetting } from "./UpiSetting";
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
    <div className={"enter " + styles.page}>
      <InstallCard />
      <ul className={styles.cards}>
        <UpiSetting />
        <SettingRow icon={<HiOutlineLanguage />} title={t.settings.language}>
          <LanguageSwitch />
        </SettingRow>
        <SettingRow icon={<HiOutlineEye />} title={t.viewOnly.title} text={canEdit ? t.viewOnly.textOff : t.viewOnly.textOn}
          control={
            <button type="button" role="switch" aria-checked={!canEdit} aria-label={t.viewOnly.title} className={styles.switch}
              onClick={() => { setViewOnly(canEdit); toast(canEdit ? t.viewOnly.turnedOn : t.viewOnly.turnedOff); }}>
              <span />
            </button>
          } />
        <SettingRow icon={<HiOutlineLockClosed />} title={t.settings.security} text={pin === "off" ? t.settings.pinOffText : t.settings.pinOnText}>
          {pin === "off" ? (
            <Button icon={<HiOutlineLockClosed />} onClick={() => setChoosing(true)}>{t.settings.setPin}</Button>
          ) : (
            <>
              <Button icon={<HiOutlineLockClosed />} onClick={lock}>{t.settings.lockNow}</Button>
              <Button icon={<HiOutlineLockOpen />} onClick={() => { forgetPin(); toast(t.settings.pinRemoved); }}>{t.settings.removePin}</Button>
            </>
          )}
        </SettingRow>
        <SettingRow icon={<HiOutlineTableCells />} title={t.settings.connection} text={<span className={styles.status}>{t.settings.connected}</span>}>
          {connection && <p className={styles.url}>{connection.url}</p>}
          <Button icon={<HiOutlineArrowPath />} onClick={() => { reload(); toast(t.settings.reloaded); }}>{t.settings.reload}</Button>
          <Button variant="danger" icon={<HiOutlineArrowRightOnRectangle />} onClick={disconnect}>{t.settings.disconnect}</Button>
        </SettingRow>
      </ul>
      <p className={styles.version}>{APP_NAME} v{__APP_VERSION__}</p>

      <Sheet open={choosing} onClose={() => setChoosing(false)} title={t.gate.chooseTitle}>
        <ChoosePinForm onDone={() => { setChoosing(false); toast(t.settings.pinSet); }} />
      </Sheet>
    </div>
  );
}
