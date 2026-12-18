# Purchase History Exporter

[中文使用说明](#中文使用说明) · [Download ZIP](https://github.com/SPSilverWolf/purchase-history-exporter/archive/refs/heads/main.zip)

Export purchase history from **Home Depot US** and **Amazon US** to local JSON. This independent, experimental Manifest V3 extension uses the signed-in browser and two site-specific parsers. It does not work on arbitrary stores.

| Store | Open this page | Product identifiers |
| --- | --- | --- |
| Home Depot | [Purchase History](https://www.homedepot.com/myaccount/purchase-history) | Item number, SKU, Internet number, UPC and model when shown |
| Amazon | [Your Orders](https://www.amazon.com/gp/your-account/order-history) | ASIN from product links on order details |

## Browser compatibility

These instructions cover desktop browsers. Chrome and Edge are the primary targets. No browser has been verified end to end on both live stores. Click a browser name for its documentation.

| Browser | Current build | Open the extensions manager |
| --- | --- | --- |
| [Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world) | Primary target | `chrome://extensions/` |
| [Edge](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/getting-started/extension-sideloading) | Primary target | `edge://extensions/` |
| [Brave](https://brave.com/compare/chrome-vs-brave/) | Expected to work, untested | `brave://extensions/` |
| [Opera](https://help.opera.com/en/extensions/testing/) | Expected to work, untested | `opera:extensions` |
| [Vivaldi](https://help.vivaldi.com/desktop/appearance-customization/extensions/) | Expected to work, untested | **Tools → Extensions** or Ctrl+Shift+E on Windows |
| [Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background) | Unsupported | Requires a port from the service worker to background scripts. |
| [Safari](https://developer.apple.com/safari/extensions/) | Unsupported | Requires a Safari build converted and packaged with Xcode. |

## Install and run

Use the steps below for Chrome, Edge, Brave, Opera or Vivaldi. Firefox and Safari users can use a desktop Chrome or Edge profile signed in to the same store account.

1. Download the ZIP above and extract it to a permanent folder. No build or npm installation is required.
2. Open the extensions manager listed above. Type internal addresses directly in the address bar. Enable **Developer mode** and click **Load unpacked** (**Load Unpacked Extension** in Opera). Select the extracted folder containing `manifest.json`. Confirm **Purchase History Exporter** is enabled. Disable any older exporter on the same site to avoid duplicate panels.
3. Sign in on the US site in English. Open the history link above and refresh. Select the desired year on the site, newest first, and start on page 1. If the site splits the year into periods, run each period separately.
4. Enter the same year in the floating panel. Click **Export** once per store. Keep the history tab open. Temporary tabs open and close as the extension checks one order at a time. Do not navigate them manually.
5. **Save** downloads progress so far. **Stop** ends the run after the current lookup. The completed run downloads one JSON per store to your browser downloads. No file is created if no orders were captured.

## Check your results

Compare the first and last order, order count and a few multi-item receipts with the site. A missing Next control can end the run early. Read `note`, `reviewOrders` and each order's `issue`. A review suffix also appears on partial files. Unflagged exports can still omit items.

- `orders[]` contains the site date, order or receipt number and `items[]`. Keep identifiers as strings to preserve zeros.
- `itemNumber` uses ASIN on Amazon and the first available item number, SKU, Internet number or UPC on Home Depot. Name and quantity can be missing.
- `price` is an explicitly labeled unit price or a single displayed amount. It could cover multiple units. `unitPrice` and `lineTotal` require recognized labels. `displayedAmounts` retains other candidates. A null price is unknown. Never assume it is zero.
- A price does not establish the final amount after refunds, discounts, shipping and taxes. Check the original receipts before bookkeeping.

## Troubleshooting and privacy

- **Missing panel** — Refresh the supported history page. Check the extension is enabled, the site is in English and the URL matches a path in the manifest.
- **No orders or early stop** — Check the year and sign-in. Resume manually from the first missing page and check for overlap. Use Save regularly. Closing the tab clears session progress.
- **Three unreadable details** — The run stops after three consecutive lookup failures on a page. Check a receipt manually. PDF-only receipts, digital orders, changed layouts, verification prompts and alternate domains may require manual review. Complete verification yourself.
- Only use your own authorized history in accordance with site terms. The extension reads matching account and order pages and uses browser session storage between pages. Downloads stay on your computer. Never include real receipts, account screenshots or JSON exports in public issues.
- Remove the extension on the browser extensions page when finished.

## 中文使用说明

这是独立开发的实验版扩展，目前支持 **Home Depot 美国站和 Amazon 美国站的英文页面**。每个网站单独导出一个 JSON 文件。

### 浏览器兼容性

以下说明适用于电脑端。目前尚未在任何浏览器上完成两个网站的全流程实测。点击上方英文兼容性表格中的浏览器名称，可查看对应的官方文档。

| 浏览器 | 当前版本兼容情况 | 扩展管理入口或限制 |
| --- | --- | --- |
| Chrome | 主要适配 | `chrome://extensions/` |
| Edge | 主要适配 | `edge://extensions/` |
| Brave | 预计兼容，尚未实测 | `brave://extensions/` |
| Opera | 预计兼容，尚未实测 | `opera:extensions` |
| Vivaldi | 预计兼容，尚未实测 | 菜单「工具 → 扩展程序」，Windows 可按 Ctrl+Shift+E |
| Firefox | 当前不支持 | 需要将后台服务工作线程改为 Firefox 支持的后台脚本。 |
| Safari | 当前不支持 | 需要用 Xcode 转换并打包 Safari 专用版本。 |

### 安装与使用

以下步骤适用于表格中的前五款浏览器。Firefox 和 Safari 暂时无法直接安装此 ZIP 包，可在电脑上用 Chrome 或 Edge 登录同一个购物账号后导出。

1. 点击页面上方的 **Download ZIP**，解压到长期保留的文件夹。无需安装 Node.js。
2. 按上表打开扩展管理页，内部地址请直接输入浏览器地址栏。开启「开发者模式」，点击 **Load unpacked（加载已解压的扩展程序）**，Opera 中选 **Load Unpacked Extension**。选择解压后包含 `manifest.json` 的文件夹，确认 **Purchase History Exporter** 已启用。如果已安装旧版 Home Depot 插件，建议先停用旧版。
3. 登录自己的账户，打开上表中的购买历史链接并刷新。把网站语言设为英文，筛选想导出的年份，回到第一页。如果网站按季度显示，分季度运行。
4. 在右上角输入相同年份，点击 **Export 导出**。程序会依次打开详情页并自动翻页，请保留原标签页，不要手动关闭临时标签页。
5. **Save 保存** 可随时下载当前结果，**Stop 停止** 会在当前查询结束后停止。完成后在浏览器的下载记录中查看文件。没有识别到订单时不会生成文件。
6. 在 JSON 中查看 orders → items。Amazon 的 itemNumber 是 ASIN，Home Depot 优先使用商品编号或 SKU。price 可能是多件合计，unitPrice 表示识别到的单价，lineTotal 表示标明的行金额。null 表示未知。
7. 核对订单数量和首尾日期，查看 note、reviewOrders 和 issue。如果连续三笔详情无法识别，检查登录状态和网页布局。找不到下一页时可能提前结束，可从遗漏页重新运行并核对重复记录。

插件只在匹配的网站页面运行。翻页进度保存在浏览器会话中，关闭标签页后清除。导出的文件可能包含私人信息，请勿公开分享。真实网站的完整流程尚未验证，请用原始收据核对结果。

## Development

The manifest loads common price helpers, two independent store adapters and the export panel. The service worker handles temporary tabs and tab-specific session state. To run synthetic DOM checks from this folder with Node.js 22 or later, run `npm install --no-save --no-package-lock jsdom@26` then `node test.cjs`. Tests cover representative markup only. Neither live site has been verified end to end.

Unaffiliated with Amazon or The Home Depot.
