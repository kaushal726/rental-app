/* Runs a change against the Sheet with a busy flag, a success toast and a translated error
 * toast, so every form behaves the same way. */
import { useState } from "react";
import { errorCode, type Action } from "../../api/client";
import { useStore } from "../../data/store";
import { useI18n } from "../../i18n/language";
import { useToast } from "../../ui/Toast";

export function useSave() {
  const { run } = useStore();
  const { error } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  /** Resolves true when the Sheet saved it. */
  const save = async (action: Exclude<Action, { action: "load" }>, successMessage: string): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    try {
      await run(action);
      toast(successMessage);
      return true;
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { save, busy };
}
