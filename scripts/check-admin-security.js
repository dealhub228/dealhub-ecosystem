const fs=require("node:fs");
const server=fs.readFileSync("server.js","utf8");
const admin=fs.readFileSync("admin.js","utf8");
const html=fs.readFileSync("admin.html","utf8");
const checks=[
 ["CSP is enabled",!server.includes("contentSecurityPolicy:false")&&server.includes("frameAncestors")],
 ["CSRF token endpoint exists",server.includes('app.get("/api/auth/csrf"')],
 ["unsafe admin/auth requests are CSRF checked",server.includes('q.path.startsWith("/api/admin/")')&&server.includes('q.path.startsWith("/api/customer/")')&&server.includes("timingSafeEqual")],
 ["admin client fetches and sends CSRF token",admin.includes('"/api/auth/csrf"')&&admin.includes('"X-CSRF-Token"')],
 ["admin client keeps same-origin credentials",admin.includes('credentials:"same-origin"')],
 ["customer account mutations use CSRF tokens",fs.readFileSync("app.js","utf8").includes("customerCsrfToken")&&fs.readFileSync("app.js","utf8").includes('headers["X-CSRF-Token"]=customerCsrfToken')],
 ["finance summary excludes warehouse and stock details",server.includes('if(q.session.user.role==="FINANCE")return s.json({metrics:{products,customers,orders}})')],
 ["admin account active state and role are revalidated",server.includes('const auth=wrap(async')&&server.includes('select:{id:true,email:true,name:true,role:true,active:true}')],
 ["product mutations exclude warehouse-only role",server.includes('app.post("/api/admin/products",auth,role(...managementRoles)')&&server.includes('app.patch("/api/admin/products/:id",auth,role(...managementRoles)')],
 ["product codes use collision-resistant random identifiers",server.includes('crypto.randomBytes(5).toString("hex").toUpperCase()')],
 ["order status changes enforce transition rules and audit",server.includes("orderTransitions")&&server.includes('"ORDER_STATUS_CHANGED"')],
 ["staff controls are owner-only",server.includes('app.patch("/api/admin/staff/:id",auth,role("OWNER")')],
 ["last active owner protection uses serializable isolation",server.includes('{isolationLevel:"Serializable"}')&&server.includes('role:"OWNER",active:true')],
 ["serialization conflicts return a safe retry response",server.includes('e.code==="P2034"')],
 ["order status update is conditional on the previous status",server.includes('where:{id:current.id,status:current.status}')],
 ["audit endpoint is permission-gated",server.includes('app.get("/api/admin/audit",auth,role("OWNER","ADMIN","FINANCE")')],
 ["inventory write-off is transactional and checks available stock",server.includes('app.post("/api/admin/inventory/write-off"')&&server.includes('quantity:{gte:d.quantity}')&&server.includes('"STOCK_WRITTEN_OFF"')],
 ["stock receipt rejects inactive warehouses",server.includes('where:{id:d.warehouseId,active:true}')],
 ["stock transfer requires both warehouses active",server.includes('id:{in:[d.fromWarehouseId,d.toWarehouseId]},active:true')],
 ["stock write-off rejects inactive warehouses",server.includes('where:{id:d.warehouseId,active:true},select:{id:true}')],
 ["finance summary is permission-gated",server.includes('app.get("/api/admin/finance/summary",auth,role("OWNER","ADMIN","FINANCE")')],
 ["staff, audit and finance sections exist",html.includes('id="tab-staff"')&&html.includes('id="tab-audit"')&&html.includes('id="tab-finance"')],
 ["finance-only UI avoids forbidden catalog and warehouse requests",admin.includes('const financeOnly=me.role==="FINANCE"')&&admin.includes('if(financeOnly){showTab("finance");return}')&&admin.includes('["overview","products","inventory","customers"]')]
];
const failed=checks.filter(([,ok])=>!ok);
for(const [name,ok] of checks)console.log((ok?"PASS ":"FAIL ")+name);
if(failed.length)process.exit(1);
