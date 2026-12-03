/* Owner-only: make a link that connects another phone as view-only (the Sheet refuses
 * every change from it), share it, or turn that access off. A new link stops the old one. */
import { useState } from "react";
import { FiCopy, FiEye, FiEyeOff } from "react-icons/fi";
import { BUILT_IN_API_URL, useConnection } from "../../api/connection";
import { errorCode } from "../../api/client";
import { href } from "../../app/router";
import { useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { Button } from "../../ui/Button";
import { useConfirm } from "../../ui/Confirm";
import { useToast } from "../../ui/Toast";
import { WhatsAppIcon } from "../common/WhatsAppIcon";
import styles from "./settings.module.css";

/** Setup link for a view-only phone; the key sits in the #fragment, never sent to a server. */
function viewLink(viewKey: string, url: string): string {
  const params = new URLSearchParams({ key: viewKey });
  if (!BUILT_IN_API_URL) params.set("url", url); // dev builds don't know the Sheet's URL
  return `${location.origin}${href({ name: "connect" })}#${params.toString()}`;
}

export function ViewOnlyAccess() {
  const { t, error } = useI18n();
  const { run } = useStore();
  const connection = useConnection();
  const ask = useConfirm();
  const toast = useToast();
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    if (!connection) return;
    setBusy(true);
    try {
      const reply = await run({ action: "createViewKey" });
      if (reply.viewKey) setLink(viewLink(reply.viewKey, connection.url));
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    if (!(await ask({ title: t.viewOnly.offConfirmTitle, message: t.viewOnly.offConfirmMessage, confirmLabel: t.viewOnly.turnOff, danger: true }))) return;
    setBusy(true);
    try {
      await run({ action: "removeViewKey" });
      setLink(null);
      toast(t.viewOnly.turnedOff);
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast(t.viewOnly.copied);
    } catch {
      // Clipboard blocked: the link is still selectable in the box.
    }
  };

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>{t.viewOnly.title}</h2>
      <p className={styles.pinText}>{t.viewOnly.text}</p>
      {link ? (
        <>
          <input className={styles.linkBox} readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label={t.viewOnly.title} />
          <div className={styles.actions}>
            <Button icon={<FiCopy />} onClick={copy}>{t.viewOnly.copy}</Button>
            <a className={styles.whatsapp} href={`https://wa.me/?text=${encodeURIComponent(t.viewOnly.shareMessage(link))}`} target="_blank" rel="noreferrer">
              <WhatsAppIcon /> {t.viewOnly.share}
            </a>
          </div>
          <p className={styles.note}>{t.viewOnly.renewNote}</p>
        </>
      ) : (
        <div className={styles.actions}>
          <Button variant="primary" icon={<FiEye />} disabled={busy} onClick={create}>{busy ? t.viewOnly.creating : t.viewOnly.create}</Button>
        </div>
      )}
      <div className={styles.actions + " " + styles.spaced}>
        <Button variant="danger" icon={<FiEyeOff />} disabled={busy} onClick={turnOff}>{t.viewOnly.turnOff}</Button>
      </div>
    </section>
  );
}
