/* Call and WhatsApp buttons for one saved phone number. WhatsApp needs a full mobile
 * number, so for anything else its button is shown dimmed with the reason. */
import { HiOutlinePhone } from "react-icons/hi2";
import { useI18n } from "../../i18n/language";
import { telHref, whatsappHref } from "../../lib/contact";
import { cx } from "../../lib/cx";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import styles from "./phoneActions.module.css";

/** `who` names the person for screen readers where the number alone would not be clear. */
export function PhoneActions({ phone, who = phone }: { phone: string; who?: string }) {
  const { t } = useI18n();
  const whatsapp = whatsappHref(phone);
  return (
    <span className={styles.actions}>
      <a className={styles.action} href={telHref(phone)} aria-label={`${t.common.call} ${who}`}><HiOutlinePhone /></a>
      {whatsapp ? (
        <a className={cx(styles.action, styles.whatsapp)} href={whatsapp} target="_blank" rel="noreferrer" aria-label={`${t.home.whatsapp} ${who}`}><WhatsAppIcon /></a>
      ) : (
        <span className={cx(styles.action, styles.disabled)} role="img" title={t.tenant.whatsappUnavailable} aria-label={t.tenant.whatsappUnavailable}><WhatsAppIcon /></span>
      )}
    </span>
  );
}
