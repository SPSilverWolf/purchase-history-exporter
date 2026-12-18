// Development only. Install jsdom@26 locally before running node test.cjs.
const { JSDOM } = require("jsdom"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const source = ["common", "homedepot", "amazon", "export"]
  .map((f) => fs.readFileSync(__dirname + "/" + f + ".js", "utf8"))
  .join("\n");
function fixture(host, html) {
  const dom = new JSDOM(html, {
    url: "https://" + host + "/test",
    runScripts: "outside-only",
  });
  const w = dom.window;
  w.chrome = { runtime: { onMessage: { addListener() {} } } };
  w.HTMLElement.prototype.getClientRects = () => [{}];
  return w.eval(
    source +
      "\n;({amazonOrders,amazonItems,depotOrders,depotItems,nextPage,yearOf,priceFields,doc:document})",
  );
}
const num = "123-1234567-1234567";
const a = fixture(
  "www.amazon.com",
  '<div class="order-card"><div class="order-header">Order placed March 4, 2025</div><a href="/gp/your-account/order-details?orderID=' +
    num +
    '">View order details</a><a href="/gp/your-account/order-details?orderID=' +
    num +
    '">View again</a></div><div class="a-fixed-left-grid"><a href="/dp/B012345678">Test lamp</a> Qty: 2 Unit price: $4.99 Item total: $9.98</div><div class="a-carousel-container"><a href="/dp/B012345679">Other</a>$1.00</div><ul class="a-pagination"><li class="a-last"><a href="?page=2">Next →</a></li></ul>',
);
assert.equal(a.amazonOrders().length, 1);
assert.equal(a.yearOf(a.amazonOrders()[0].date), 2025);
assert.equal(a.nextPage(1).search, "?page=2");
const items = a.amazonItems(a.doc.body);
assert.equal(items.length, 1);
assert.equal(items[0].asin, "B012345678");
assert.equal(items[0].quantity, 2);
assert.equal(items[0].unitPrice, "$4.99");
assert.equal(items[0].lineTotal, "$9.98");
const d = fixture(
  "www.homedepot.com",
  '<main>Order # TEST123\nDecember 10, 2026 | Total: $21.00\nReceipt # 00001-00001\nJanuary 4, 2025\n<div><span>SKU # 001234567</span> Qty: 1 $7.99</div><div><a href="/p/Test/123456789">Test drill</a> $12.00</div><button disabled>Next</button></main>',
);
assert.equal(
  d.depotOrders().filter((o) => d.yearOf(o.date) === 2026).length,
  1,
);
assert.equal(d.depotOrders()[1].type, "Receipt");
const rows = d.depotItems(d.doc.body);
assert.equal(rows.length, 2);
assert.equal(rows[0].sku, "001234567");
assert.equal(rows[0].price, "$7.99");
assert.equal(rows[1].internet, "123456789");
assert.equal(d.nextPage(1), null);
assert.equal(d.priceFields("$12.99 $9.99").price, null);
console.log("Passed both stores, pagination, dates, identifiers and prices");
const compactReceipt = fixture(
  "www.homedepot.com",
  "<main><div>Product InformationItemQtyPriceSample Nozzle Gel1$10.02Model #TEST500Store SKU #000123456</div><div>Sample Brush Compatible with Model ABC2011$9.00Model #ABCStore SKU #000123457</div></main>",
);
const compactRows = compactReceipt.depotItems(compactReceipt.doc.body);
assert.equal(compactRows[0].name, "Sample Nozzle Gel");
assert.equal(compactRows[1].name, "Sample Brush Compatible with Model ABC201");
assert.equal(compactRows[0].review, true);
console.log("Receipt name tests passed");
async function testPanel(host) {
  const w = fixture(host, "<main></main>").doc.defaultView;
  w.chrome.runtime.sendMessage = async () => ({ value: null });
  const attach = w.Element.prototype.attachShadow;
  let root;
  w.Element.prototype.attachShadow = function (opts) {
    return (root = attach.call(this, opts));
  };
  const show = w.eval(source + "\n;panel");
  await show();
  const [start, stop, save, minimize, open] = root.querySelectorAll("button");
  assert.equal(minimize.textContent, "Minimize");
  assert.equal(open.textContent, "Open exporter");
  assert.doesNotMatch(root.textContent, /\p{Script=Han}/u);
  const year = root.querySelector("input");
  year.value = "2025";
  start.click();
  minimize.click();
  assert.equal(open.hidden, false);
  assert.equal(root.querySelector("section").hidden, true);
  open.click();
  assert.equal(root.querySelector("section").hidden, false);
  assert.equal(year.value, "2025");
  assert.equal(stop.disabled, false);
  assert.equal(start.disabled, true);
  stop.click();
  minimize.click();
  await show();
  assert.equal(root.querySelector("section").hidden, true);
  root.querySelectorAll("button")[4].click();
  assert.equal(root.querySelector("section").hidden, false);
  w.close();
}
Promise.all(["www.homedepot.com", "www.amazon.com"].map(testPanel)).then(() =>
  console.log("Panel checks passed on both hosts"),
);
