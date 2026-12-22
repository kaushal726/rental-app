/* Shares the app's link. The access key is never part of it: whoever opens the link
 * still has to be given the key to see any data. */
import { HiOutlineShare } from "react-icons/hi2";
import { APP_NAME } from "../../app/brand";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { useToast } from "../../ui/Toast";
import { SettingRow } from "./SettingRow";

export function ShareSetting() {
  const { t } = useI18n();
  const toast = useToast();

  const share = async () => {
    const url = new URL(import.meta.env.BASE_URL, window.location.origin).href;
    // Closing the share menu rejects too; there is nothing to report then.
    if (navigator.share) return void navigator.share({ title: APP_NAME, url }).catch(() => undefined);
    try {
      await navigator.clipboard.writeText(url);
      toast(t.settings.linkCopied);
    } catch {
      toast(url);
    }
  };

  return (
    <SettingRow icon={<HiOutlineShare />} title={t.settings.shareTitle} text={t.settings.shareText}>
      <Button icon={<HiOutlineShare />} onClick={() => void share()}>{t.settings.share}</Button>
    </SettingRow>
  );
}
