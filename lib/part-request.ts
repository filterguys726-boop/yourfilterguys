type RequestFields = { contact: string; contactKind: "email" | "phone"; vin: string | null; part: string };

export function parsePartRequest(value: unknown): RequestFields | null {
  if (typeof value !== "object" || !value) return null;
  const body = value as Record<string, unknown>;
  if (typeof body.contact !== "string" || typeof body.vin !== "string" || typeof body.part !== "string") return null;
  const contact = body.contact.trim();
  const vin = body.vin.trim().toUpperCase();
  const part = body.part.trim();
  if (part.length < 2 || part.length > 1000 || (vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))) return null;
  if (contact.length <= 254 && /^[A-Z0-9.!#$%&'*+/=?^_{}|~-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+$/i.test(contact)) {
    return { contact, contactKind: "email", vin: vin || null, part };
  }
  const digits = contact.replace(/\D/g, "");
  if (/^\+?[\d ().-]{10,30}$/.test(contact) && (digits.length === 10 || (digits.length === 11 && digits.startsWith("1")))) {
    return { contact: "+1" + digits.slice(-10), contactKind: "phone", vin: vin || null, part };
  }
  return null;
}
