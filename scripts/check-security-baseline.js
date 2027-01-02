const fs=require("node:fs");
const server=fs.readFileSync("server.js","utf8");
const admin=fs.readFileSync("admin.js","utf8");
const app=fs.readFileSync("app.js","utf8");
const checks=[
 ["CSP is enabled with restrictive script and frame policies",!server.includes("contentSecurityPolicy:false")&&server.includes("scriptSrc:[\"'self'\"]")&&server.includes("frameAncestors:[\"'none'\"]")],
 ["CSRF token endpoint exists and disables caching",server.includes('app.get("/api/auth/csrf"')&&server.includes('s.set("Cache-Control","no-store")')],
 ["unsafe admin, admin-auth and customer requests require CSRF",server.includes('q.path.startsWith("/api/admin/")')&&server.includes('q.path.startsWith("/api/customer/")')&&server.includes("timingSafeEqual")],
 ["admin client obtains and sends CSRF token",admin.includes('"/api/auth/csrf"')&&admin.includes('"X-CSRF-Token"')],
 ["customer client obtains and sends CSRF token",app.includes("customerCsrfToken")&&app.includes('headers["X-CSRF-Token"]=customerCsrfToken')],
 ["admin session role and active status are revalidated from database",server.includes("const auth=wrap(async")&&server.includes("select:{id:true,email:true,name:true,role:true,active:true}")&&server.includes("!u.active")],
 ["only OWNER and ADMIN can create or edit products",server.includes('app.post("/api/admin/products",auth,role("OWNER","ADMIN")')&&server.includes('app.patch("/api/admin/products/:id",auth,role("OWNER","ADMIN")')]
];
const failed=checks.filter(([,ok])=>!ok);
for(const [name,ok] of checks)console.log((ok?"PASS ":"FAIL ")+name);
if(failed.length)process.exit(1);
