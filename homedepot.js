function findOrder(number) {
  const nodes = [...document.querySelectorAll("main *,[role=main] *")];
  if (!nodes.length) nodes.push(...document.body.querySelectorAll("*"));
  let el = nodes
    .reverse()
    .find((x) => x.innerText?.includes(number) && x.innerText.length < 160);
  for (; el && el !== document.body; el = el.parentElement) {
    if ((el.innerText.match(/(?:Order|Receipt)\s*#/gi) || []).length > 1) break;
    const controls = [
      el,
      ...el.querySelectorAll("a,button,[role=link],[role=button]"),
    ];
    const hit = controls.find(
      (a) =>
        a.matches("a,button,[role=link],[role=button]") &&
        ((a.innerText?.includes(number) && a.innerText.length < 100) ||
          /^(?:view |see |show )?(?:(?:order|purchase|receipt|transaction) ?(?:details)?|details)$/i.test(
            (a.innerText || a.ariaLabel || "").trim(),
          )) &&
        !/track|cancel|return|buy|reorder|print|edit|delete|remove|submit|pay|add to|share|email/i.test(
          [a.innerText, a.ariaLabel, a.title].join(" "),
        ),
    );
    if (hit) return hit;
  }
  return null;
}
function fields(t) {
  const ids = {};
  for (const m of t.matchAll(
    /\b(SKU|Item|Internet|Model|UPC)\s*(?:#|No\.?|Number|:)?\s*:?\s*([A-Z0-9][A-Z0-9.-]{2,})/gi,
  )) {
    if (!/\d/.test(m[2])) continue;
    const k = m[1].toLowerCase();
    if (ids[k] && ids[k] !== m[2]) return null;
    ids[k] = m[2];
  }
  return ids;
}
function line(t, internet) {
  const ids = fields(t);
  if (
    !ids ||
    /\b(?:subtotal|order total|sales tax|payment method|recommended for you|order #|receipt #)/i.test(
      t,
    )
  )
    return;
  if (internet) ids.internet ??= internet;
  const itemNumber = ids.item || ids.sku || ids.internet || ids.upc || null;
  if (!itemNumber && !ids.model) return;
  const prices = priceFields(t);
  return {
    itemNumber,
    ...ids,
    ...prices,
    review: !itemNumber || prices.review,
  };
}
// Some receipt layouts concatenate the product, quantity and price without spaces.
function receiptName(raw) {
  const header = /^Product\s*Information\s*Item\s*Qty\s*Price\s*/i;
  const cleaned = raw.trim().replace(header, "");
  const compact = cleaned.match(
    /^(.+?)\s*\$[\d,.]+\s*Model\s*#.*?Store\s*SKU\s*#/is,
  );
  if (compact) {
    let prefix = compact[1].trim();
    // Keep model suffixes when a code and quantity run together.
    const qty = /(?:\bModel\s+[a-z]+\d{2,}|\bT\d{2}|[a-z]\d{4,})\d$/i.test(
      prefix,
    )
      ? /\d$/
      : /\d+$/;
    const name = prefix.replace(qty, "").trim();
    if (/[a-z]/i.test(name)) return name;
  }
  return (
    cleaned
      .split(/\n/)
      .map((s) => s.trim())
      .find(
        (s) =>
          /[a-z]/i.test(s) &&
          !/^(?:(?:Store\s+)?SKU|Internet|Model\s*#|Item\s*#|Qty|Quantity|Price|Product Information)\b|\$/i.test(
            s,
          ),
      ) || null
  );
}
function depotItems(scope) {
  const rows = [];
  for (const seed of scope.querySelectorAll(
    'a[href*="/p/"],span,div,p,td,li,strong,small',
  )) {
    if (
      !seed.matches("a") &&
      (!/\b(?:sku|item|internet|model|upc)\b/i.test(seed.textContent) ||
        seed.textContent.length > 180)
    )
      continue;
    for (let el = seed; el && el !== scope; el = el.parentElement) {
      if (
        el.closest(
          'footer,header,nav,[class*="carousel" i],[class*="recommend" i]',
        )
      )
        break;
      const t = textOf(el);
      if (!t || !t.includes("$")) continue;
      if (t.length > 1400) break;
      const links = [...el.querySelectorAll('a[href*="/p/"]')];
      const nums = [
        ...new Set(
          links
            .map((a) => a.pathname.match(/\/(\d{6,})\/?$/)?.[1])
            .filter(Boolean),
        ),
      ];
      if (nums.length > 1) break;
      const item = line(t, nums[0]);
      if (!item) continue;
      const title = el.querySelector(
        '[data-testid="product-name"],[itemprop="name"],[class*="product-title" i]',
      );
      const linked = links.map(textOf).find((s) => s && !s.includes("$"));
      const explicit =
        linked ||
        textOf(title) ||
        links.find((a) => a.title)?.title ||
        el.querySelector('a[href*="/p/"] img[alt]')?.alt;
      item.name = explicit || receiptName(t);
      if (!explicit && (!item.name || /\d\s*\$/.test(t))) item.review = true;
      if (!rows.some((r) => r.el.contains(el) || el.contains(r.el)))
        rows.push({ el, item });
      break;
    }
  }
  return rows.map((r) => r.item);
}
