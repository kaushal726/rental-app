import { PHONE_FIELDS, type TenantField } from "../../data/types";

const PHONES: readonly TenantField[] = PHONE_FIELDS;

/** Input hints so phones get the number pad and email the email keyboard. */
export function fieldInputProps(field: TenantField) {
  if (PHONES.includes(field)) return { inputMode: "tel" as const, type: "tel" };
  if (field === "Email") return { inputMode: "email" as const, type: "email" };
  if (field.endsWith("Aadhaar")) return { inputMode: "numeric" as const };
  return {};
}
