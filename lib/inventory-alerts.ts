export type AlertPart = {
  productName: string;
  productSku: string;
  variantName: string;
  variantSku: string;
  stockQuantity: number;
};

export function stockLevel(quantity: number, threshold: number) {
  return quantity <= 0 ? "sold_out" : quantity <= threshold ? "low" : "ok";
}

export function escapeAlertHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]!);
}

export function inventoryEmail(kind: "sold_out" | "digest", parts: AlertPart[]) {
  const subject = kind === "sold_out"
    ? `Out of stock: ${parts[0]?.productName ?? "Diesel part"}`
    : `Daily low-stock summary: ${parts.length} variant${parts.length === 1 ? "" : "s"}`;
  const intro = kind === "sold_out"
    ? "This active variant reached zero or less in stock. Review current stock before reordering."
    : "These active variants were below or at your low-stock threshold when the summary was generated.";
  const lines = parts.map(p => `${p.productName} — ${p.variantName} | Part: ${p.productSku} | SKU: ${p.variantSku} | Stock: ${p.stockQuantity}`);
  const link = "https://yourfilterguys.com/admin/inventory";
  return {
    subject,
    text: [intro, "", ...lines, "", `Open Inventory Alerts: ${link}`].join("\n"),
    html: `<h2>${escapeAlertHtml(subject)}</h2><p>${escapeAlertHtml(intro)}</p><ul>${lines.map(line => `<li>${escapeAlertHtml(line)}</li>`).join("")}</ul><p><a href="${link}">Open Inventory Alerts</a></p>`
  };
}
