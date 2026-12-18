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
      item.name =
        links.map(textOf).find(Boolean) ||
        t
          .split(/\n/)
          .find((s) => !/sku|internet|model|item #|qty|\$/i.test(s)) ||
        null;
      if (!rows.some((r) => r.el.contains(el) || el.contains(r.el)))
        rows.push({ el, item });
      break;
    }
  }
  return rows.map((r) => r.item);
}
