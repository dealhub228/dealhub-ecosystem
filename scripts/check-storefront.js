const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const html = read("index.html");
const app = read("app.js");
const css = read("styles.css");
const server = read("server.js");
const detail = read("product-detail.js");

const requiredIds = [
  "categoryGrid", "palletGrid", "products", "productGrid",
  "conditionFilter", "sortFilter", "stockFilter", "priceMax",
  "clearFilters", "searchInput", "cartDrawer", "accountDialog", "demoNote"
];

const missing = requiredIds.filter((id) => !html.includes(`id="${id}"`));
if (missing.length) {
  throw new Error(`Storefront HTML is missing required IDs: ${missing.join(", ")}`);
}

const requiredAppHooks = [
  '$("#clearFilters")',
  '$("#productGrid")',
  '$("#palletGrid")',
  '$("#accountBtn")',
  '$("#customerLogout")'
];
const unbound = requiredAppHooks.filter((hook) => !app.includes(hook));
if (unbound.length) {
  throw new Error(`Storefront JavaScript is missing expected hooks: ${unbound.join(", ")}`);
}

if (!app.includes('pallets.map(productCard).join("")') ||
    !app.includes('list.map(productCard).join("")')) {
  throw new Error("Product cards must be joined without comma text nodes.");
}
if (/map\(productCard\)\.join\(\)/.test(app)) {
  throw new Error("Found a product-card render using Array.join() with its default comma separator.");
}
if (!app.includes('localStorage.setItem("dh-cart"')) {
  throw new Error("Cart persistence is missing.");
}
if (!css.includes("#products .filter-wrap") ||
    !css.includes("#products .product-grid")) {
  throw new Error("Responsive catalogue filter/grid rules are missing.");
}
for (const key of ["clearFilters", "filtersCleared"]) {
  if (!app.includes(`${key}:`)) {
    throw new Error(`Missing catalogue translation key: ${key}`);
  }
}


if (!html.includes('id="viewAllPallets"') || !html.includes('href="#pallets" id="viewAllPallets"')) {
  throw new Error("The all-pallets link must stay on the #pallets section.");
}
if (!html.includes('mailto:dealhubcz@gmail.com') || html.includes('info@dealhub.cz') || html.includes('business@dealhub.cz')) {
  throw new Error("Unverified contact placeholders remain in the storefront.");
}
if (!server.includes('app.get("/p/:code"') || !server.includes('app.get("/api/catalog/products/:code"')) {
  throw new Error("Stable product detail route or detail API is missing.");
}
if (!detail.includes('"PAL-00001"') || !detail.includes('"SKU-DEMO-00001"') || !detail.includes("DEMO")) {
  throw new Error("Explicit demo pallet and retail detail fixtures are missing.");
}
if (!detail.includes("manifestStatus") || !detail.includes("knownCount")) {
  throw new Error("Pallet manifest completeness states are missing.");
}


const requiredFilterHooks = [
  '$("#stockFilter").addEventListener("change",renderProducts)',
  '$("#priceMax").addEventListener("input",renderProducts)',
  '$("#clearFilters").addEventListener("click"'
];
const missingFilterHooks = requiredFilterHooks.filter((hook) => !app.includes(hook));
if (missingFilterHooks.length) {
  throw new Error(`Catalogue filters are not wired: ${missingFilterHooks.join(", ")}`);
}
if (!html.includes('href="#pallets" id="viewAllPallets"')) {
  throw new Error("The all-pallets CTA must target the pallet catalogue.");
}
if (html.includes("info@dealhub.cz") || html.includes("business@dealhub.cz")) {
  throw new Error("Unverified email addresses remain in the storefront.");
}
if (!detail.includes('localStorage.setItem("dh-language"') || !detail.includes('localStorage.setItem("dh-cart"')) {
  throw new Error("Detail page language or cart integration is missing.");
}


for (const key of ["inquiryTitle", "inquiryIntro", "nameLabel", "emailLabel", "phoneLabel", "companyLabel", "cancelInquiry", "sendInquiry"]) {
  if (!html.includes(`data-i18n="${key}"`) || !app.includes(`${key}:`)) {
    throw new Error(`Inquiry form translation is missing: ${key}`);
  }
}


if (!server.includes("requestToken:z.string().uuid()") || !server.includes("crypto.createHash(\"sha256\")") || !server.includes('findUnique({where:{number}})')) {
  throw new Error("Inquiry idempotency is missing on the server.");
}
if (!app.includes("inquiryRequestToken") || !app.includes("requestToken:inquiryRequestToken")) {
  throw new Error("The enquiry form does not reuse its idempotency token on retry.");
}

console.log("DealHub storefront smoke checks passed.");

if (!html.includes('name="contactMethod"') || !html.includes('name="city"') || !html.includes('name="postalCode"')) {
  throw new Error("Inquiry contact preference and delivery location fields are missing.");
}
if (!app.includes('contactMethod:f.get("contactMethod")') || !app.includes('postalCode:f.get("postalCode")')) {
  throw new Error("Inquiry form does not submit its contact and delivery fields.");
}
if (!server.includes('responseDueAt:new Date(Date.now()+24*60*60*1000)') ||
    !server.includes('history:{create:{status:"PENDING"') ||
    !server.includes('/api/admin/orders/:id/status')) {
  throw new Error("Manager workflow, SLA or status history is missing.");
}
const admin = read("admin.js");
if (!admin.includes('class="order-status"') || !admin.includes("async function loadOrders()") || !server.includes('INQUIRY_STATUS_CHANGED')) {
  throw new Error("Manager queue status controls or audit event are missing.");
}

if (!server.includes('/api/admin/staff') || !server.includes('/api/admin/orders/:id/assignee') || !server.includes('INQUIRY_ASSIGNED')) {
  throw new Error("Manager assignment API or audit event is missing.");
}
if (!admin.includes('class="order-assignee"') || !admin.includes('/assignee')) {
  throw new Error("Manager assignment control is missing from the queue.");
}

if (!server.includes('/api/admin/pallets/:productId/inspection') || !server.includes('/api/admin/pallets/:productId/items') || !server.includes('manifestStatus==="VERIFIED"')) {
  throw new Error("Pallet inspection workflow or manifest verification guard is missing.");
}
if (!server.includes('/api/admin/reservations') || !server.includes('FOR UPDATE') || !server.includes('expiresAt:{gt:now}') || !server.includes('STOCK_RESERVED')) {
  throw new Error("Atomic reservation, expiry or audit logic is missing.");
}
if (!server.includes("afterLockReplay") || server.indexOf("afterLockReplay") < server.indexOf("FOR UPDATE")) {
  throw new Error("Concurrent retries must recheck the idempotency key after acquiring the stock-row lock.");
}
if (!server.includes('/api/admin/reservations/:id/release') || !server.includes('STOCK_RESERVATION_RELEASED')) {
  throw new Error("Reservation release workflow is missing.");
}

if (!server.includes('/api/admin/pallets/:productId/dismantle') ||
    !server.includes('PALLET_DISMANTLED') ||
    !server.includes('manifestStatus!=="VERIFIED"') ||
    !server.includes('sourcePalletId:pallet.productId')) {
  throw new Error("Pallet dismantling guard, audit or SKU lineage is missing.");
}
if (!server.includes('SKU-"+pallet.product.code') || !server.includes('kind:"WRITE_OFF"')) {
  throw new Error("Pallet dismantling must retire the parent pallet and create traceable child SKUs.");
}

if (!server.includes("const publicRootFiles=new Set(") ||
    !server.includes("if(isHome||isApi||isAsset||isPublicFile||isAdminRoute||isProductRoute)return next()") ||
    !server.includes("decodeURIComponent(req.path)") ||
    !server.includes('maxAge:production?"1d":0')) {
  throw new Error("Static file allowlist, path validation or production caching is missing.");
}
