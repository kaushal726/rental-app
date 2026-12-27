import { BUILT_IN_API_URL, getConnection } from "../../api/connection";
import { amountDue, readingPending, type BillCharges } from "../../data/billing";
import { parseUpi, upiPayLink, type UpiAccount } from "../../lib/upi";

type PaymentItem = BillCharges & { Month: string };
interface Snapshot {
  account: UpiAccount;
  items: PaymentItem[];
  token: string;
}

export const money = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

async function request(url: string, body: object): Promise<Snapshot> {
  const response = await fetch(url, {
    method: "POST", body: JSON.stringify(body), credentials: "omit",
    referrerPolicy: "no-referrer", signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Unavailable");
  const result: Snapshot & { ok: boolean } = await response.json();
  if (!result.ok || !result.token || !result.items?.length || parseUpi(result.account.id)?.id !== result.account.id) {
    throw new Error("Unavailable");
  }
  return result;
}

export function paymentDetails(account: UpiAccount, items: PaymentItem[]) {
  const owed = items.filter(b => amountDue(b) > 0);
  const total = Number(owed.reduce((sum, b) => sum + amountDue(b), 0).toFixed(2));
  if (!Number.isFinite(total) || total <= 0 || items.some(readingPending)) return null;
  const months = [...new Set([owed[0].Month, owed[owed.length - 1].Month])];
  return { total, owed, months, payLink: upiPayLink(account, total, months.join(" - ")) };
}

function sameCharges(a: PaymentItem, b: PaymentItem) {
  return a.Month === b.Month && a.Rent === b.Rent && a.Rate === b.Rate &&
    a["Meter reading"] === b["Meter reading"] && a["Previous reading"] === b["Previous reading"] &&
    a["Rent status"] === b["Rent status"] && a["Electric status"] === b["Electric status"];
}

export async function prepareLink(stayId: string, expected: NonNullable<ReturnType<typeof paymentDetails>>) {
  const connection = getConnection();
  if (!connection) throw new Error("Unavailable");
  const { account, items, token } = await request(connection.url, { action: "preparePayment", key: connection.key, stayId });
  const actual = paymentDetails(account, items);
  if (!actual || actual.payLink !== expected.payLink || actual.owed.length !== expected.owed.length ||
      !actual.owed.every((item, index) => sameCharges(item, expected.owed[index]))) {
    throw new Error("Bill changed");
  }
  const url = new URL(import.meta.env.BASE_URL, location.origin);
  url.search = "?pay";
  url.hash = token;
  return url.href;
}

export async function viewPayment(token: string) {
  const url = BUILT_IN_API_URL ?? "http://localhost:8798/exec";
  const result = await request(url, { action: "viewPayment", token });
  const details = paymentDetails(result.account, result.items);
  if (result.token !== token || !details) throw new Error("Unavailable");
  return { ...details, id: result.account.id };
}
