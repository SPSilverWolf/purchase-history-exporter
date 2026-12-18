# Universal Purchase Exporter

[中文使用说明](#中文使用说明) · [Download ZIP](https://github.com/SPSilverWolf/universal-purchase-exporter/archive/refs/heads/main.zip)

Export purchase history from **Home Depot US** and **Amazon US** to local JSON. This independent, experimental Manifest V3 extension uses the signed-in browser and two site-specific parsers. It has no AI, learning mode, analytics or server. It does not work on arbitrary stores.

| Store | Open this page | Product identifiers |
| --- | --- | --- |
| Home Depot | [Purchase History](https://www.homedepot.com/myaccount/purchase-history) | Item number, SKU, Internet number, UPC and model when shown |
| Amazon | [Your Orders](https://www.amazon.com/gp/your-account/order-history) | ASIN from product links on order details |

## Install and run

1. Download the ZIP above and extract it to a permanent folder. No build or npm installation is required.
2. Open `edge://extensions/` in Edge or `chrome://extensions/` in Chrome. Enable **Developer mode**, select **Load unpacked** and choose the extracted folder containing `manifest.json`. Disable any older exporter on the same site to avoid duplicate panels.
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

这是独立开发的实验版扩展，目前支持 **Home Depot 美国站和 Amazon 美国站的英文页面**。每个网站单独导出一个 JSON 文件。无需 API 密钥，也没有学习模式。

1. 点击页面上方的 **Download ZIP**，解压到长期保留的文件夹。无需安装 Node.js。
2. 在 Edge 地址栏输入 `edge://extensions/`，Chrome 用户输入 `chrome://extensions/`。开启「开发人员模式」，点击「加载解压缩的扩展」，选择包含 `manifest.json` 的文件夹。如果已安装旧版 Home Depot 插件，建议先停用旧版。
3. 登录自己的账户，打开上表中的购买历史链接并刷新。把网站语言设为英文，筛选想导出的年份，回到第一页。如果网站按季度显示，分季度运行。
4. 在右上角输入相同年份，点击 **Export 导出**。程序会依次打开详情页并自动翻页，请保留原标签页，不要手动关闭临时标签页。
5. **Save 保存** 可随时下载当前结果，**Stop 停止** 会在当前查询结束后停止。完成后按 Ctrl+J 查看下载。没有识别到订单时不会生成文件。
6. 在 JSON 中查看 orders → items。Amazon 的 itemNumber 是 ASIN，Home Depot 优先使用商品编号或 SKU。price 可能是多件合计，unitPrice 表示识别到的单价，lineTotal 表示标明的行金额。null 表示未知。
7. 核对订单数量和首尾日期，查看 note、reviewOrders 和 issue。如果连续三笔详情无法识别，检查登录状态和网页布局。找不到下一页时可能提前结束，可从遗漏页重新运行并核对重复记录。

插件只在匹配的网站页面运行。翻页进度保存在浏览器会话中，关闭标签页后清除。导出的文件可能包含私人信息，请勿公开分享。真实网站的完整流程尚未验证，请用原始收据核对结果。

## Development

The manifest loads common price helpers, two independent store adapters and the export panel. The service worker handles temporary tabs and tab-specific session state. To run synthetic DOM checks from this folder with Node.js 22 or later, run `npm install --no-save --no-package-lock jsdom@26` then `node test.cjs`. Tests cover representative markup only. Neither live site has been verified end to end.

Unaffiliated with Amazon or The Home Depot.
