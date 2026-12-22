/* The UPI account every bill asks to be paid into. Kept in the Sheet, so all phones share it. */
import { useState } from "react";
import { HiOutlineQrCode } from "react-icons/hi2";
import { useCanEdit, useStore } from "../../data/store";
import { upiAccount } from "../../data/selectors";
import { useI18n } from "../../i18n/language";
import { parseUpi } from "../../lib/upi";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/Field";
import { Sheet } from "../../ui/Sheet";
import { useSave } from "../common/useSave";
import { SettingRow } from "./SettingRow";

export function UpiSetting() {
  const { state } = useStore();
  const { t } = useI18n();
  const canEdit = useCanEdit();
  const [editing, setEditing] = useState(false);
  const account = state.status === "ready" ? upiAccount(state.data) : null;

  return (
    <>
      <SettingRow icon={<HiOutlineQrCode />} title={t.send.upiLabel} text={account ? account.id : t.send.upiHint}>
        {canEdit && state.status === "ready" && <Button icon={<HiOutlineQrCode />} onClick={() => setEditing(true)}>{account ? t.common.edit : t.send.upiAdd}</Button>}
      </SettingRow>
      {editing && <UpiForm initialId={account?.id ?? ""} initialName={account?.name ?? ""} onClose={() => setEditing(false)} />}
    </>
  );
}

function UpiForm({ initialId, initialName, onClose }: { initialId: string; initialName: string; onClose: () => void }) {
  const { t } = useI18n();
  const { save, busy } = useSave();
  const [id, setId] = useState(initialId);
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string>();

  const submit = async () => {
    const account = parseUpi(id);
    if (!account) return setError(t.send.upiInvalid);
    const settings = { upiId: account.id, upiName: name.trim() || account.name };
    if (await save({ action: "saveSettings", settings }, t.send.upiSaved)) onClose();
  };

  return (
    <Sheet open onClose={onClose} title={t.send.upiLabel} footer={<Button variant="primary" disabled={busy} onClick={submit}>{busy ? t.common.saving : t.common.save}</Button>}>
      <TextField label={t.send.upiIdLabel} value={id} onChange={(v) => { setId(v); setError(undefined); }} error={error} hint={t.send.upiHint} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <TextField label={t.send.upiNameLabel} value={name} onChange={setName} optional />
    </Sheet>
  );
}
