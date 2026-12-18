const orderPattern = /\b\d{3}-\d{7}-\d{7}\b/;
function amazonOrders() {
  const found = new Map();
  for (const link of document.querySelectorAll(
    'a[href*="order-details"],a[href*="orderID="],a[href*="orderId="],a[href*="/css/summary"]',
  )) {
    if (
      !/order-details|css\/summary/.test(link.pathname) ||
      link.origin !== location.origin
    )
      continue;
    const number = link.href.match(orderPattern)?.[0];
    if (!number) continue;
    let card = link.closest(
      ".order-card,.js-order-card,.order,[data-order-id]",
    );
    if (!card) {
      for (
        let el = link.parentElement;
        el && el !== document.body;
        el = el.parentElement
      ) {
        const t = textOf(el);
        if (new Set(t.match(/\d{3}-\d{7}-\d{7}/g)).size > 1) break;
        if (dates.test(t) && /order placed/i.test(t)) {
          card = el;
          break;
        }
      }
    }
    const header =
      textOf(
        card?.querySelector(
          ".order-header,.yohtmlc-order-header,.a-box-group > .a-box:first-child",
        ),
      ) || textOf(card);
    const date = (header.split(/order placed/i)[1] || header).match(dates)?.[0];
    found.set(number, { number, date, url: link.href, type: "Order" });
  }
  return [...found.values()];
}
function asinOf(a) {
  return a.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i)?.[1];
}
function amazonItems(scope) {
  const results = [],
    selector = 'a[href*="/dp/"],a[href*="/gp/product/"]';
  for (const a of scope.querySelectorAll(selector)) {
    const asin = asinOf(a);
    if (
      !asin ||
      a.closest(
        'nav,footer,header,.a-carousel-container,[id*="recommend"],[id*="similar"],[id*="sims-"],[id*="buyAgain"]',
      )
    )
      continue;
    let box = a.closest(
      '.yohtmlc-item,.shipment-is-delivered .item-view-left-col-inner,.item-view,.shipment-item,[data-component="purchasedItems"] .a-fixed-left-grid,.a-fixed-left-grid,tr',
    );
    if (!box || !textOf(box).includes("$")) {
      for (
        let el = a.parentElement;
        el && el !== scope;
        el = el.parentElement
      ) {
        if (
          /subtotal|grand total|payment method|order placed|shipping address/i.test(
            textOf(el),
          )
        )
          break;
        if (textOf(el).includes("$")) {
          box = el;
          break;
        }
      }
    }
    if (!box || results.some((r) => r.box.contains(box) || box.contains(r.box)))
      continue;
    const links = [...box.querySelectorAll(selector)].filter((l) => asinOf(l));
    if (new Set(links.map(asinOf)).size !== 1) continue;
    const t = textOf(box);
    if (
      t.length > 1800 ||
      /grand total|order subtotal|order placed|shipping address|payment method/i.test(
        t,
      )
    )
      continue;
    const name =
      links.map(textOf).sort((a, b) => b.length - a.length)[0] ||
      a.querySelector("img")?.alt ||
      null;
    const fields = priceFields(t);
    fields.quantity ??=
      Number(
        textOf(
          box.querySelector(
            ".item-view-qty,.yohtmlc-item-quantity,.quantity,.a-badge-text",
          ),
        ),
      ) || null;
    results.push({ box, item: { asin, itemNumber: asin, name, ...fields } });
  }
  return results.map((r) => r.item);
}
