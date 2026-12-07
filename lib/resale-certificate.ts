export const MAX_CERTIFICATE_BYTES = 3 * 1024 * 1024;
export const customerCertificatePath = "/account/resale-certificate";
export const adminCertificatePath = "/admin/resale-certificates";
export const certificateLabels: Record<string, string> = {
  pending: "Pending review", approved: "Approved", correction: "Needs correction", revoked: "Revoked"
};

export function certificateExtension(bytes: Uint8Array) {
  const has = (prefix: number[]) => prefix.every((n, i) => bytes[i] === n);
  if (has([37, 80, 68, 70, 45])) return "pdf";
  if (has([255, 216, 255])) return "jpg";
  if (has([137, 80, 78, 71, 13, 10, 26, 10])) return "png";
  return null;
}
