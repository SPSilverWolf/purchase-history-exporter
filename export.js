function depotOrders() {
  const t = textOf(document.querySelector("main,[role=main]") || document.body);
  const result = [];
  for (const m of t.matchAll(
    /\b(Order|Receipt)\s*#\s*([a-z0-9-]+)(?=\s|$)/gi,
  )) {
    if (!/\d/.test(m[2])) continue;
    const date = t
      .slice(m.index + m[0].length)
      .trim()
      .match(dates);
    result.push({
      type: m[1],
      number: m[2],
      date: date && date.index < 35 ? date[0] : null,
    });
  }
  return result;
}
function nextPage(n) {
  const visible = (b) =>
    b.getClientRects().length &&
    !b.closest('header,footer,[class*="carousel" i],nav[aria-label="Main"]');
  const pager = (b) =>
    b.closest(
      '[class*="pagin" i],[aria-label*="pagin" i],[data-testid*="pagin" i]',
    );
  const controls = [
    ...document.querySelectorAll("a,button,[role=button]"),
  ].filter(visible);
  const labels = (b) =>
    [b.ariaLabel, b.title, textOf(b)].filter(Boolean).map((t) => t.trim());
  const matches = controls.filter(
    (b) =>
      b.rel === "next" ||
      b.matches(".a-last a") ||
      labels(b).some(
        (t) =>
          /^(?:(?:go to )?(?:the )?next(?: page| \d+ (?:orders|purchases|results))?|(?:load|show|view) more (?:orders|purchases|results|transactions))[ ›»→>]*$/i.test(
            t,
          ) ||
          (pager(b) && /^[›»→>]$/.test(t)),
      ),
  );
  const b =
    matches.find(pager) ||
    (matches.length === 1 ? matches[0] : null) ||
    controls.find((b) => pager(b) && textOf(b) === String(n + 1));
  if (
    !b ||
    b.matches(":disabled,[aria-disabled=true]") ||
    b.closest(".disabled,.a-disabled,[aria-disabled=true]")
  )
    return null;
  if (
    b.tagName === "A" &&
    (b.origin !== location.origin || b.target === "_blank")
  )
    throw Error("Unexpected navigation");
  return b;
}
chrome.runtime.onMessage.addListener((q, s, reply) => {
  if (q.type === "open" && !amazon) {
    const b = findOrder(q.number);
    if (!b) return reply({});
    if (b.tagName === "A") {
      if (b.origin !== location.origin || !b.pathname.startsWith("/myaccount/"))
        return reply({});
      b.target = "_self";
    }
    reply({ clicked: true });
    b.click();
  } else if (q.type === "extract") {
    const scope =
      document.querySelector("[role=dialog]") ||
      document.querySelector(
        "main,[role=main],#ordersContainer,#orderDetails",
      ) ||
      document.body;
    if (
      !textOf(document.body).includes(q.number) ||
      (/purchase-history/.test(location.pathname) &&
        (textOf(scope).match(/(?:Order|Receipt)\s*#/gi) || []).length > 1)
    )
      return reply({});
    reply({ items: amazon ? amazonItems(scope) : depotItems(scope) });
  }
});
async function request(action, args = {}) {
  const r = await chrome.runtime.sendMessage({ action, ...args });
  if (r.error) throw Error(r.error);
  return r.value;
}
async function panel() {
  const platform = amazon ? "Amazon US" : "Home Depot US";
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:16px;right:16px;z-index:2147483647";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML =
    "<style>section{background:#102f3a;color:white;font:14px/1.5 system-ui;padding:18px;border-radius:14px;width:264px;box-shadow:0 6px 22px #0004}button,input{font:inherit;padding:6px;border:0;border-radius:6px;margin:3px;color:#103344;background:#e5f4f7}button{cursor:pointer}button:first-of-type{background:#73eed0;font-weight:bold}button:disabled{opacity:.5}input{width:80px}p{overflow-wrap:anywhere}</style><section><strong>" +
    platform +
    " · Purchase History Exporter</strong><p>Match the site’s year filter and start on page 1.</p><label>Year <input type=number min=1995 max=2100></label><br><button>Export</button><button>Stop</button><button>Save</button><button>Minimize</button></section><button hidden>Open exporter</button>";
  document.body.append(host);
  const [start, stop, save, minimize, reopen] = root.querySelectorAll("button"),
    year = root.querySelector("input"),
    msg = (t) => (root.querySelector("p").textContent = t);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let state = await request("load"),
    running = false;
  year.value = state?.year || new Date().getFullYear();
  function download(note) {
    if (!state.orders.length) return;
    const orders = state.orders,
      reviewOrders = orders
        .filter((o) => o.issue || o.items.some((i) => i.review))
        .map((o) => o.number);
    const data = {
      platform,
      year: state.year,
      currency: "USD",
      note,
      exportedAt: new Date().toISOString(),
      pages: state.page,
      orderCount: orders.length,
      itemCount: orders.reduce((n, o) => n + o.items.length, 0),
      reviewOrders,
      orders,
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download =
      platform.replaceAll(" ", "-") +
      "-" +
      state.year +
      (reviewOrders.length || note.startsWith("Stopped") ? "-review" : "") +
      ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  async function run() {
    running = true;
    start.disabled = year.disabled = true;
    stop.disabled = false;
    let note = "No next page detected. Verify coverage.";
    try {
      while (running) {
        msg("Reading page " + (state.page + 1) + " …");
        let rows,
          signature,
          last = "",
          stable = 0;
        for (let n = 0; n < 35 && running; n++) {
          await wait(650);
          rows = amazon ? amazonOrders() : depotOrders();
          signature = rows.map((r) => r.number).join("|");
          if (
            !signature ||
            signature === state.last ||
            document.querySelector("main [aria-busy=true]")
          ) {
            stable = 0;
            continue;
          }
          stable = last === signature ? stable + 1 : 0;
          last = signature;
          if (stable >= 3) break;
        }
        if (!running) throw Error("Canceled");
        if (stable < 3)
          throw Error(
            "No new orders. Check login, US English layout and filter.",
          );
        if (rows.some((r) => !r.date))
          throw Error("Unreadable order date. Check the site filter.");
        state.last = signature;
        state.page++;
        const known = new Set(state.orders.map((o) => o.number));
        const pending = rows.filter(
          (r) => yearOf(r.date) === state.year && !known.has(r.number),
        );
        if (!pending.length) {
          note =
            "Stopped. No new orders for this year on page " +
            state.page +
            ". Check filters.";
          break;
        }
        let misses = 0;
        for (const row of pending) {
          if (!running) throw Error("Canceled");
          if (known.has(row.number)) continue;
          known.add(row.number);
          const { url, ...order } = row;
          msg(
            "Page " +
              state.page +
              " · Order " +
              (state.orders.length + 1) +
              " · " +
              row.number,
          );
          const el = amazon ? null : findOrder(row.number);
          const link =
            url ||
            (el?.origin === location.origin &&
            el.pathname.startsWith("/myaccount/") &&
            el.href !== location.href
              ? el.href
              : null);
          let result;
          try {
            result = await request("lookup", { number: row.number, url: link });
          } catch (e) {
            result = { items: [], issue: e.message };
          }
          state.orders.push({ ...order, ...result });
          save.disabled = false;
          misses = result.items.length ? 0 : misses + 1;
          if (misses >= 3)
            throw Error("Three details unreadable. Check sign-in and layout.");
        }
        if (!running) throw Error("Canceled");
        const next = nextPage(state.page);
        if (!next) break;
        if (state.page >= 500) throw Error("Page limit");
        await request("save", { state });
        next.scrollIntoView({ block: "center" });
        next.click();
      }
    } catch (e) {
      note = "Stopped. " + e.message;
    }
    running = false;
    stop.disabled = true;
    start.disabled = year.disabled = false;
    await request("clear").catch(() => {});
    msg(
      note +
        " " +
        state.orders.length +
        " orders · " +
        state.orders.reduce((n, o) => n + o.items.length, 0) +
        " items",
    );
    download(note);
  }
  stop.disabled = save.disabled = true;

  const section = root.querySelector("section");
  const key = "purchase-history-exporter:minimized";
  function togglePanel(minimized, focus = true) {
    section.hidden = minimized;
    reopen.hidden = !minimized;
    if (focus) (minimized ? reopen : minimize).focus();
    try {
      sessionStorage.setItem(key, minimized ? "1" : "0");
    } catch {}
  }
  minimize.onclick = () => togglePanel(true);
  reopen.onclick = () => togglePanel(false);
  try {
    togglePanel(sessionStorage.getItem(key) === "1", false);
  } catch {}

  stop.onclick = () => {
    running = false;
  };
  save.onclick = () => download("Stopped. Manual snapshot");
  start.onclick = () => {
    if (!year.value || !year.validity.valid) {
      msg("Enter a year between 1995 and 2100.");
      return;
    }
    state = { year: +year.value, page: 0, orders: [], last: "" };
    save.disabled = true;
    run();
  };
  if (state && state.orders.length) {
    save.disabled = false;
    run();
  }
}
if (
  amazon
    ? /\/(?:order-history|your-orders\/orders|your-orders\/?$)/.test(
        location.pathname,
      )
    : location.pathname.startsWith("/myaccount/purchase-history")
)
  panel();
