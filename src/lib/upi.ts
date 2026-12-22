/* UPI: reading what the owner typed or pasted, and building the payment link a QR code carries. */

export interface UpiAccount {
  id: string;
  /** The payee name shown in the payer's UPI app; may be empty. */
  name: string;
}

const UPI_ID = /^[a-z0-9._-]{2,}@[a-z][a-z0-9.-]+$/i;

/** Accepts a UPI ID ("name@bank") or a whole "upi://pay?…" link. Null when neither holds a valid ID. */
export function parseUpi(input: string): UpiAccount | null {
  const text = input.trim();
  const isLink = /^upi:\/\//i.test(text);
  const params = new URLSearchParams(isLink ? text.slice(text.indexOf("?") + 1) : "");
  const id = (isLink ? params.get("pa") ?? "" : text).trim();
  return UPI_ID.test(id) ? { id, name: (params.get("pn") ?? "").trim() } : null;
}

/** A link that opens any UPI app with the payee, amount and note already filled in. */
export function upiPayLink(account: UpiAccount, amount: number, note: string): string {
  const params: [string, string][] = [
    ["pa", account.id],
    ["pn", account.name || account.id],
    ["am", amount.toFixed(2)],
    ["cu", "INR"],
    ["tn", note],
  ];
  // "@" stays as it is: some UPI apps don't decode it in the payee ID.
  return "upi://pay?" + params.map(([key, value]) => `${key}=${encodeURIComponent(value).replace(/%40/g, "@")}`).join("&");
}
