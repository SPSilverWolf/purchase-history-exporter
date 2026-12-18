const amazon = location.hostname === "www.amazon.com";
const textOf = (e) => (e?.innerText ?? e?.textContent ?? "").trim();
const dates =
  /\b(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d\d-\d\d)\b/i;
function yearOf(date) {
  return Number(date?.match(/\d{4}/)?.[0]);
}
function priceFields(t) {
  const amounts = [...t.matchAll(/-?\$\s*[\d,]+(?:\.\d{2}|\s+\d{2}\b)?/g)].map(
    (m) => m[0].replace(/\$\s*/, "$").replace(/\s+(\d\d)$/, ".$1"),
  );
  const unitPrice =
    t.match(/(?:unit price|price each|@)\s*:?\s*(-?\$[\d,.]+)/i)?.[1] ||
    t.match(/(-?\$[\d,.]+)\s*(?:\/\s*)?(?:ea|each)\b/i)?.[1] ||
    null;
  const lineTotal =
    t.match(
      /(?:line total|item total|extended price)\s*:?\s*(-?\$[\d,.]+)/i,
    )?.[1] || null;
  const quantity =
    Number(t.match(/\b(?:Qty|Quantity)\s*:?\s*(\d+(?:\.\d+)?)/i)?.[1]) || null;
  const price = unitPrice || (amounts.length === 1 ? amounts[0] : null);
  return {
    quantity,
    price,
    unitPrice,
    lineTotal,
    displayedAmounts: amounts,
    review:
      !price ||
      (!unitPrice && quantity !== 1) ||
      /discount|savings|was \$|refund|cancel/i.test(t),
  };
}
