const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const html = read("index.html");
const app = read("app.js");
const css = read("styles.css");

const requiredIds = [
  "categoryGrid", "palletGrid", "products", "productGrid",
  "conditionFilter", "sortFilter", "stockFilter", "priceMax",
  "clearFilters", "searchInput", "cartDrawer", "accountDialog"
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

console.log("DealHub storefront smoke checks passed.");
