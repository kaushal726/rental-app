/* Links that open the phone's dialer or WhatsApp. */

/** Digits only; a 10-digit Indian mobile gets the 91 country code for WhatsApp. */
export function whatsappNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return "91" + digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return null;
}

/** A WhatsApp chat link; with a message the chat opens with it typed in. */
export function whatsappHref(phone: string, message = ""): string | null {
  const number = whatsappNumber(phone);
  if (!number) return null;
  return message ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : `https://wa.me/${number}`;
}

export function telHref(phone: string): string {
  return "tel:" + phone.replace(/[^\d+]/g, "");
}
