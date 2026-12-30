const fs=require("node:fs");
const server=fs.readFileSync("server.js","utf8");
const admin=fs.readFileSync("admin.js","utf8");
const checks=[
 ["CSP is enabled",!server.includes("contentSecurityPolicy:false")&&server.includes("frameAncestors")],
 ["CSRF token endpoint exists",server.includes('app.get("/api/auth/csrf"')],
 ["unsafe admin/auth requests are CSRF checked",server.includes('q.path.startsWith("/api/admin/")')&&server.includes('timingSafeEqual')],
 ["admin client fetches and sends CSRF token",admin.includes('"/api/auth/csrf"')&&admin.includes('"X-CSRF-Token"')],
 ["admin client keeps same-origin credentials",admin.includes('credentials:"same-origin"')]
];
const failed=checks.filter(([,ok])=>!ok);
for(const [name,ok] of checks)console.log((ok?"PASS ":"FAIL ")+name);
if(failed.length)process.exit(1);
