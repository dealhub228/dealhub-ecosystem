// Disposable-PostgreSQL HTTP integration tests. Never run against a non-local database.
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");

const url = new URL(process.env.DATABASE_URL || "");
if (!["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
  throw new Error("Integration tests are restricted to a local disposable PostgreSQL database.");
}
if (process.env.DEALHUB_INTEGRATION_TESTS !== "1") {
  throw new Error("Set DEALHUB_INTEGRATION_TESTS=1 only in the disposable CI job.");
}
const prisma = new PrismaClient();
const port = 3400 + Math.floor(Math.random() * 500);
const base = "http://127.0.0.1:" + port;
const tag = crypto.randomUUID().slice(0, 8);
let child, cookie;
const ids = { products: [], customers: [], users: [], warehouses: [], orders: [] };

function assert(ok, message) { if (!ok) throw new Error(message); }
let csrfToken;
async function ensureCsrf() {
  const headers = cookie ? { cookie } : {};
  const response = await fetch(base + "/api/auth/csrf", { headers });
  const data = await response.json();
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  assert(response.ok && data.token && cookie, "Could not establish CSRF session.");
  csrfToken = data.token;
}
async function request(path, method = "GET", body, authenticated = true) {
  const headers = { "content-type": "application/json" };
  const unsafe = !["GET", "HEAD", "OPTIONS"].includes(method);
  const protectedRoute = path === "/api/auth/login" || path === "/api/auth/logout" || path.startsWith("/api/admin/") || path.startsWith("/api/customer/");
  if (unsafe && protectedRoute) {
    if (!csrfToken) await ensureCsrf();
    headers["x-csrf-token"] = csrfToken;
  }
  if (authenticated && cookie) headers.cookie = cookie;
  const response = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  if (path === "/api/auth/login" || path === "/api/customer/login" || path === "/api/customer/register") csrfToken = undefined;
  return { status: response.status, data: await response.json() };
}
async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(base + "/api/health")).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error("Test server did not become healthy.");
}
async function main() {
  const password = "TestOnly-" + crypto.randomUUID() + "-Aa9!";
  const user = await prisma.user.create({ data: { email: "ci-" + tag + "@example.invalid", name: "CI Test", passwordHash: await bcrypt.hash(password, 10), role: "OWNER" } });
  ids.users.push(user.id);
  const warehouse = await prisma.warehouse.create({ data: { code: "CI-" + tag, name: "Disposable CI Warehouse" } });
  ids.warehouses.push(warehouse.id);
  child = spawn(process.execPath, ["server.js"], { env: { ...process.env, PORT: String(port), SESSION_SECRET: crypto.randomUUID(), NODE_ENV: "test", ADMIN_EMAIL: "bootstrap-" + tag + "@example.invalid", ADMIN_PASSWORD: "CI-Only-" + crypto.randomUUID() + "-Aa9!", ADMIN_NAME: "CI Bootstrap Owner" }, stdio: "ignore" });
  await waitForServer();
  const homeResponse=await fetch(base+"/");
  assert(homeResponse.status===200 && (await homeResponse.text()).includes("DealHub"),"Public storefront home page must remain accessible.");
  const heroVideoResponse=await fetch(base+"/dealhub-cz-hero-web.mp4",{method:"HEAD"});
  assert(heroVideoResponse.status===200 && /video\/mp4/i.test(heroVideoResponse.headers.get("content-type")||""),"The configured storefront hero video must remain publicly accessible.");
  for(const path of ["/server.js","/%73erver.js","/render.yaml","/prisma/schema.prisma","/node_modules/express/package.json"]){
    const response=await fetch(base+path);
    assert(response.status===404,"Private project file was exposed at "+path);
  }
  const missingCsrf = await fetch(base + "/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: user.email, password }) });
  assert(missingCsrf.status === 403, "Admin login must reject a request without a CSRF token.");
  const login = await request("/api/auth/login", "POST", { email: user.email, password });
  assert(login.status === 200 && cookie, "Admin login or session cookie capture failed.");

  const makeProduct = async (code, type, active = true) => {
    const p = await prisma.product.create({ data: { code: "CI-" + tag + "-" + code, type, title: code, category: "CI", condition: "A", active } });
    ids.products.push(p.id);
    return p;
  };
  const stock = await makeProduct("STOCK", "RETAIL_SKU");
  await prisma.inventoryBalance.create({ data: { productId: stock.id, warehouseId: warehouse.id, quantity: 1 } });
  const concurrent = await Promise.all([
    request("/api/admin/reservations", "POST", { productId: stock.id, warehouseId: warehouse.id, quantity: 1, idempotencyKey: crypto.randomUUID() }),
    request("/api/admin/reservations", "POST", { productId: stock.id, warehouseId: warehouse.id, quantity: 1, idempotencyKey: crypto.randomUUID() })
  ]);
  assert(concurrent.filter(x => x.status === 201).length === 1 && concurrent.filter(x => x.status === 409).length === 1, "Last-unit concurrency must yield exactly one reservation and one conflict.");
  const reservations = await prisma.reservation.findMany({ where: { productId: stock.id } });
  assert(reservations.length === 1, "Concurrent reservation created an incorrect number of rows.");
  const key = crypto.randomUUID();
  const first = await request("/api/admin/reservations", "POST", { productId: stock.id, warehouseId: warehouse.id, quantity: 1, idempotencyKey: key });
  assert(first.status === 409, "A reserved last unit must not be reserved again.");
  const release = await request("/api/admin/reservations/" + reservations[0].id + "/release", "PATCH", {});
  assert(release.status === 200, "Reservation release failed.");

  const palletProduct = await makeProduct("PALLET", "PALLET", true);
  const pallet = await prisma.pallet.create({ data: { productId: palletProduct.id, palletNumber: "PAL-CI-" + tag } });
  const received = await request("/api/admin/inventory/receive", "POST", { productId: palletProduct.id, warehouseId: warehouse.id, quantity: 1, reason: "CI receipt PAL-00001 synthetic lot" });
  assert(received.status === 201 && received.data.balance.quantity === 1, "Pallet warehouse receipt failed.");
  await prisma.palletItem.create({ data: { palletId: pallet.id, description: "Verified demo item", quantity: 3, known: true } });
  const verify = await request("/api/admin/pallets/" + palletProduct.id + "/inspection", "PATCH", { manifestStatus: "VERIFIED" });
  assert(verify.status === 200, "Complete pallet manifest could not be verified.");
  const dismantle = await request("/api/admin/pallets/" + palletProduct.id + "/dismantle", "POST", { warehouseId: warehouse.id, reason: "CI integration dismantle" });
  assert(dismantle.status === 201 && dismantle.data.createdSkus?.length === 1, "Verified pallet dismantling failed.");
  const childSku = await prisma.product.findUnique({ where: { code: dismantle.data.createdSkus[0].code } });
  assert(childSku?.sourcePalletId === palletProduct.id, "Derived SKU lineage was not preserved.");
  assert((await prisma.inventoryBalance.findUnique({ where: { productId_warehouseId: { productId: palletProduct.id, warehouseId: warehouse.id } } })).quantity === 0, "Parent pallet stock was not retired.");

  const sale = await makeProduct("INQUIRY", "RETAIL_SKU");
  const inquiry = { requestToken: crypto.randomUUID(), name: "CI Buyer", email: "buyer-" + tag + "@example.invalid", contactMethod: "EMAIL", city: "Praha", postalCode: "11000", items: [{ productId: sale.id, quantity: 1 }] };
  const submitted = await request("/api/inquiries", "POST", inquiry, false);
  const replay = await request("/api/inquiries", "POST", inquiry, false);
  assert(submitted.status === 201 && replay.status === 200 && replay.data.replayed, "Inquiry retry did not replay the original request.");
  const order = await prisma.order.findUnique({ where: { number: submitted.data.number }, include: { lines: true, history: true } });
  assert(order && order.lines.length === 1 && order.history.length === 1 && order.responseDueAt > new Date(), "Reseller inquiry record, line or response SLA is missing.");
  ids.orders.push(order.id);
  const manager = await prisma.user.create({ data: { email: "manager-" + tag + "@example.invalid", name: "CI Sales Manager", passwordHash: await bcrypt.hash(password, 10), role: "SALES" } });
  ids.users.push(manager.id);
  const assigned = await request("/api/admin/orders/" + order.id + "/assignee", "PATCH", { assignedToId: manager.id });
  assert(assigned.status === 200 && assigned.data.item.assignedToId === manager.id, "Manager assignment failed.");
  const status = await request("/api/admin/orders/" + order.id + "/status", "PATCH", { status: "PROCESSING", note: "CI manager reviewing delivery" });
  assert(status.status === 200, "Manager status update failed.");
  const managed = await prisma.order.findUnique({ where: { id: order.id }, include: { history: true } });
  assert(managed.assignedToId === manager.id && managed.history.length === 2, "Manager assignment or status history was not persisted.");

  const defect = await prisma.product.create({ data: { code: "CI-" + tag + "-DEFECT", type: "RETAIL_SKU", title: "Known defect demo item", description: "DEMO: cosmetic scratch on housing; tested and working.", category: "CI", condition: "B", active: true, priceMinor: 9900, currency: "CZK" } });
  ids.products.push(defect.id);
  await prisma.inventoryBalance.create({ data: { productId: defect.id, warehouseId: warehouse.id, quantity: 2 } });
  const detail = await request("/api/catalog/products/" + defect.code, "GET", undefined, false);
  assert(detail.status === 200 && detail.data.item.condition === "B" && detail.data.item.availableQty === 2, "Verified defect product detail or stock is incorrect.");
  const retailInquiry = { requestToken: crypto.randomUUID(), name: "CI Retail Buyer", phone: "+420700000000", contactMethod: "PHONE", city: "Brno", items: [{ productId: defect.id, quantity: 1 }] };
  const retailSubmitted = await request("/api/inquiries", "POST", retailInquiry, false);
  assert(retailSubmitted.status === 201, "Retail buyer inquiry for known-defect SKU failed.");
  const retailOrder = await prisma.order.findUnique({ where: { number: retailSubmitted.data.number }, include: { lines: true } });
  assert(retailOrder && retailOrder.contactMethod === "PHONE" && retailOrder.lines[0].productId === defect.id, "Retail inquiry record or selected SKU is incorrect.");
  ids.orders.push(retailOrder.id);
  const remaining = await prisma.inventoryBalance.findUnique({ where: { productId_warehouseId: { productId: defect.id, warehouseId: warehouse.id } } });
  assert(remaining.quantity === 2, "Inquiry must not silently reserve or decrement stock before manager confirmation.");

  await prisma.user.update({ where: { id: user.id }, data: { role: "WAREHOUSE" } });
  const deniedProductWrite = await request("/api/admin/products", "POST", { type: "RETAIL_SKU", title: "Role guard test", category: "CI", condition: "A", priceMinor: 1, currency: "CZK", active: false });
  assert(deniedProductWrite.status === 403, "A downgraded WAREHOUSE account must not retain product write access.");
  await prisma.user.update({ where: { id: user.id }, data: { active: false } });
  const inactiveAdmin = await request("/api/auth/me");
  assert(inactiveAdmin.status === 401, "An inactive administrator must lose access immediately.");
  cookie = undefined;
  csrfToken = undefined;

  const customerEmail = "customer-" + tag + "@example.invalid";
  const customerPassword = "CustomerOnly-" + crypto.randomUUID() + "-Aa9!";
  const customerPasswordHash = await bcrypt.hash(customerPassword, 10);
  await prisma.customer.create({ data: { email: customerEmail, name: "CI Customer", passwordHash: customerPasswordHash } });
  const customerMissingCsrf = await fetch(base + "/api/customer/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: customerEmail, password: customerPassword }) });
  assert(customerMissingCsrf.status === 403, "Customer login must reject a request without a CSRF token.");
  const customerLogin = await request("/api/customer/login", "POST", { email: customerEmail, password: customerPassword });
  assert(customerLogin.status === 200, "Customer login with a valid CSRF token failed.");
  const customerMe = await request("/api/customer/me");
  assert(customerMe.status === 200 && customerMe.data.customer.email === customerEmail, "Customer session was not established.");

  const foreignCustomer = await prisma.customer.create({ data: { email: "foreign-" + tag + "@example.invalid", name: "Foreign CI Customer" } });
  const foreignOrder = await prisma.order.create({ data: { number: "CI-" + tag + "-FOREIGN", customerId: foreignCustomer.id, status: "PENDING", currency: "CZK", totalMinor: 100 } });
  ids.orders.push(foreignOrder.id);
  const ownOrders = await request("/api/customer/orders");
  assert(ownOrders.status === 200 && !ownOrders.data.items.some(item => item.number === foreignOrder.number), "Customer order history exposed another customer's order.");

  const accountInquiry = { requestToken: crypto.randomUUID(), name: "CI Customer", email: customerEmail, contactMethod: "EMAIL", city: "Praha", items: [{ productId: sale.id, quantity: 1 }] };
  const ownedInquiry = await request("/api/inquiries", "POST", accountInquiry);
  assert(ownedInquiry.status === 201, "A logged-in customer could not submit an inquiry for their own account.");
  const ownedOrder = await prisma.order.findUnique({ where: { number: ownedInquiry.data.number } });
  assert(ownedOrder && ownedOrder.customerId === customerMe.data.customer.id, "Customer inquiry was not attached to the authenticated account.");
  ids.orders.push(ownedOrder.id);

  const customerLogout = await request("/api/customer/logout", "POST", {});
  assert(customerLogout.status === 200, "Customer logout with CSRF protection failed.");
  const customerAfterLogout = await request("/api/customer/me");
  assert(customerAfterLogout.status === 401, "Customer session remained active after logout.");
  const takeoverAttempt = await request("/api/inquiries", "POST", { ...accountInquiry, requestToken: crypto.randomUUID() }, false);
  assert(takeoverAttempt.status === 409, "Unauthenticated inquiry must not attach to an existing password-protected customer account.");
  const customerAfterTakeoverAttempt = await prisma.customer.findUnique({ where: { email: customerEmail } });
  assert(customerAfterTakeoverAttempt?.passwordHash === customerPasswordHash, "Existing customer password hash changed unexpectedly.");

  console.log("DealHub HTTP integration tests passed: CSRF enforcement for admin/customer login, immediate admin role downgrade and deactivation, customer login/logout, last-unit concurrency, release, pallet receipt, verified dismantling lineage, reseller inquiry + manager SLA/assignment/history, retail known-defect inquiry, inquiry idempotency.");
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (child) child.kill("SIGTERM");
  try {
    const orderIds = ids.orders;
    await prisma.orderHistory.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.orderLine.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await prisma.customer.deleteMany({ where: { email: { endsWith: "@" + "example.invalid" } } });
    for (const productId of ids.products) {
      const derived = await prisma.product.findMany({ where: { sourcePalletId: productId }, select: { id: true } });
      const derivedIds = derived.map(x => x.id);
      if (derivedIds.length) {
        await prisma.inventoryTransaction.deleteMany({ where: { productId: { in: derivedIds } } });
        await prisma.inventoryBalance.deleteMany({ where: { productId: { in: derivedIds } } });
        await prisma.product.deleteMany({ where: { id: { in: derivedIds } } });
      }
      await prisma.reservation.deleteMany({ where: { productId } });
      await prisma.inventoryTransaction.deleteMany({ where: { productId } });
      await prisma.inventoryBalance.deleteMany({ where: { productId } });
      const p = await prisma.pallet.findUnique({ where: { productId } });
      if (p) await prisma.palletItem.deleteMany({ where: { palletId: p.id } });
      await prisma.pallet.deleteMany({ where: { productId } });
      await prisma.product.deleteMany({ where: { id: productId } });
    }
    await prisma.auditEvent.deleteMany({ where: { actorId: { in: ids.users } } });
    await prisma.user.deleteMany({ where: { id: { in: ids.users } } });
    await prisma.warehouse.deleteMany({ where: { id: { in: ids.warehouses } } });
  } catch (cleanupError) { console.error("CI cleanup warning:", cleanupError.message); process.exitCode = 1; }
  await prisma.$disconnect();
});
