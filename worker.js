const db = chrome.storage.session;
const key = (id) => "run-" + id;
chrome.tabs.onRemoved.addListener((id) => db.remove(key(id)));
async function handle(q, s) {
  const k = key(s.tab.id);
  if (q.action === "save") return db.set({ [k]: q.state });
  if (q.action === "load") return (await db.get(k))[k] || null;
  if (q.action === "clear") return db.remove(k);
  if (q.action !== "lookup") throw Error("Unknown action");
  let tab;
  try {
    const origin = new URL(s.url).origin;
    if (q.url) {
      const u = new URL(q.url);
      const allowed =
        origin === "https://www.amazon.com"
          ? /^\/(?:gp\/your-account\/order-details|your-orders\/order-details|your-account\/order-details|gp\/css\/summary)/
          : /^\/myaccount\//;
      if (u.origin !== origin || !allowed.test(u.pathname))
        throw Error("Unsupported detail link");
      tab = await chrome.tabs.create({ url: q.url, active: false });
    } else {
      if (!origin.endsWith("homedepot.com"))
        throw Error("Missing Amazon detail link");
      tab = await chrome.tabs.duplicate(s.tab.id);
    }
    let opened = !!q.url,
      last = "",
      stable = 0;
    for (let n = 0; n < 24; n++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      let res;
      try {
        res = await chrome.tabs.sendMessage(tab.id, {
          type: opened ? "extract" : "open",
          number: q.number,
        });
      } catch {
        continue;
      }
      if (res?.clicked) {
        opened = true;
        continue;
      }
      if (!res?.items?.length) {
        stable = 0;
        continue;
      }
      const signature = JSON.stringify(res.items);
      stable = signature === last ? stable + 1 : 0;
      last = signature;
      if (stable >= 2) return res;
    }
    return {
      items: [],
      issue: "No verified items. Check login and page layout.",
    };
  } finally {
    if (tab) await chrome.tabs.remove(tab.id).catch(() => {});
  }
}
chrome.runtime.onMessage.addListener((q, s, reply) => {
  handle(q, s)
    .then((x) => reply({ value: x }))
    .catch((e) => reply({ error: e.message }));
  return true;
});
