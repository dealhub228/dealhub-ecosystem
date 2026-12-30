require("dotenv").config();
const express=require("express"),session=require("express-session"),PgSession=require("connect-pg-simple")(session);
const {Pool}=require("pg"),helmet=require("helmet"),{rateLimit}=require("express-rate-limit"),bcrypt=require("bcryptjs");
const {PrismaClient}=require("@prisma/client"),{z}=require("zod"),crypto=require("crypto");
const app=express(),prisma=new PrismaClient(),pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSLMODE==="require"?{rejectUnauthorized:false}:undefined});
const production=process.env.NODE_ENV==="production";app.set("trust proxy",1);app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],baseUri:["'self'"],fontSrc:["'self'","https://fonts.gstatic.com","data:"],styleSrc:["'self'","https://fonts.googleapis.com","'unsafe-inline'"],imgSrc:["'self'","data:","https:"],scriptSrc:["'self'"],connectSrc:["'self'"],objectSrc:["'none'"],frameAncestors:["'none'"],formAction:["'self'"]}}}));app.use(express.json({limit:"1mb"}));
app.use(session({store:new PgSession({pool,createTableIfMissing:true,tableName:"user_sessions"}),name:"dealhub.sid",secret:process.env.SESSION_SECRET||(production?(()=>{throw Error("SESSION_SECRET required")})():"local-only-change-me"),resave:false,saveUninitialized:false,cookie:{httpOnly:true,secure:production,sameSite:"lax",maxAge:28800000}}));
app.use((req,res,next)=>{if(["/server.js","/package.json","/package-lock.json"].includes(req.path)||req.path.startsWith("/prisma/")||req.path.startsWith("/.git/"))return res.sendStatus(404);next()});
app.use(express.static(__dirname,{index:"index.html",dotfiles:"ignore"}));app.get("/admin",(q,s)=>s.sendFile(__dirname+"/admin.html"));
const limiter=rateLimit({windowMs:900000,limit:8,standardHeaders:true,legacyHeaders:false}),roles=["OWNER","ADMIN","WAREHOUSE"];
const managementRoles=["OWNER","ADMIN"],inventoryRoles=["OWNER","ADMIN","WAREHOUSE"];
const fail=(r,n,m)=>r.status(n).json({error:m}),wrap=f=>(q,s,n)=>Promise.resolve(f(q,s,n)).catch(n);
const safeMethods=new Set(["GET","HEAD","OPTIONS"]);
app.get("/api/auth/csrf",(q,s)=>{if(!q.session.csrfToken)q.session.csrfToken=crypto.randomBytes(32).toString("hex");s.set("Cache-Control","no-store");s.json({token:q.session.csrfToken})});
app.use((q,s,n)=>{
 if(safeMethods.has(q.method)||!(q.path==="/api/auth/login"||q.path==="/api/auth/logout"||q.path.startsWith("/api/admin/")||q.path.startsWith("/api/customer/")))return n();
 const supplied=q.get("X-CSRF-Token")||"",expected=q.session.csrfToken||"";
 const a=Buffer.from(supplied),b=Buffer.from(expected);
 if(!expected||a.length!==b.length||!crypto.timingSafeEqual(a,b))return fail(s,403,"CSRF-проверка не пройдена. Обновите страницу и повторите действие.");
 n();
});
const auth=wrap(async(q,s,n)=>{if(!q.session.user)return fail(s,401,"Требуется вход администратора");const u=await prisma.user.findUnique({where:{id:q.session.user.id},select:{id:true,email:true,name:true,role:true,active:true}});if(!u||!u.active){q.session.destroy(()=>{});s.clearCookie("dealhub.sid");return fail(s,401,"Доступ администратора отключён");}q.session.user={id:u.id,email:u.email,name:u.name,role:u.role};n()});
const role=(...rs)=>(q,s,n)=>q.session.user&&rs.includes(q.session.user.role)?n():fail(s,403,"Недостаточно прав");
const qty=z.number().int().positive().max(1000000),money=z.number().int().min(0).max(1000000000);
const input=z.object({type:z.enum(["PALLET","MIXED_PALLET","RETAIL_SKU","WHOLESALE_LOT"]),title:z.string().trim().min(2).max(180),description:z.string().max(5000).optional().default(""),category:z.string().trim().min(2).max(80),brand:z.string().max(100).optional(),condition:z.enum(["NEW","A","B","C","MIXED","UNTESTED"]),ean:z.string().max(32).optional(),priceMinor:money,currency:z.string().length(3).default("CZK"),active:z.boolean().default(false),palletNumber:z.string().max(80).optional(),location:z.string().max(100).optional(),weightKg:z.number().positive().max(10000).optional()});
const prefix=t=>({PALLET:"PAL",MIXED_PALLET:"MIX",RETAIL_SKU:"SKU",WHOLESALE_LOT:"B2B"})[t];
async function audit(tx,actorId,action,entity,entityId,details={}){await tx.auditEvent.create({data:{actorId,action,entity,entityId,details}})}
app.get("/api/health",wrap(async(q,s)=>{await prisma.$queryRawUnsafe("SELECT 1");s.json({ok:true,service:"DealHub CZ API",database:"connected"})}));
app.get("/api/catalog/products",wrap(async(q,s)=>{const term=String(q.query.q||"").trim().slice(0,100),category=String(q.query.category||"").trim().slice(0,80),type=String(q.query.type||"").trim();const validType=["PALLET","MIXED_PALLET","RETAIL_SKU","WHOLESALE_LOT"].includes(type)?type:undefined;const items=await prisma.product.findMany({where:{active:true,...(validType?{type:validType}:{}),...(category?{category:{equals:category,mode:"insensitive"}}:{}),...(term?{OR:[{code:{contains:term,mode:"insensitive"}},{title:{contains:term,mode:"insensitive"}},{brand:{contains:term,mode:"insensitive"}},{category:{contains:term,mode:"insensitive"}}]}:{})},include:{balances:{select:{quantity:true}}},orderBy:{createdAt:"desc"},take:100});s.json({items:items.map(p=>({id:p.id,code:p.code,type:p.type,title:p.title,description:p.description,category:p.category,brand:p.brand,condition:p.condition,priceMinor:p.priceMinor,currency:p.currency,availableQty:p.balances.reduce((n,b)=>n+b.quantity,0)}))})}));
const inquiryLimiter=rateLimit({windowMs:3600000,limit:10,standardHeaders:true,legacyHeaders:false});
app.post("/api/inquiries",inquiryLimiter,wrap(async(q,s)=>{const v=z.object({name:z.string().trim().min(2).max(120),email:z.string().email().max(190),phone:z.string().max(40).optional().default(""),company:z.string().max(160).optional().default(""),items:z.array(z.object({productId:z.string().uuid(),quantity:qty})).min(1).max(50)}).safeParse(q.body);if(!v.success)return fail(s,400,"Проверьте контактные данные и состав запроса");const d=v.data,ids=[...new Set(d.items.map(x=>x.productId))],products=await prisma.product.findMany({where:{id:{in:ids},active:true}});if(products.length!==ids.length)return fail(s,400,"Одна или несколько позиций больше недоступны");const byId=new Map(products.map(p=>[p.id,p])),lines=d.items.map(x=>({productId:x.productId,quantity:x.quantity,unitPriceMinor:byId.get(x.productId).priceMinor}));const totalMinor=lines.reduce((sum,x)=>sum+x.quantity*x.unitPriceMinor,0);if(!Number.isSafeInteger(totalMinor))return fail(s,400,"Слишком большая сумма запроса");const number="DH-"+new Date().toISOString().slice(0,10).replace(/-/g,"")+"-"+crypto.randomBytes(3).toString("hex").toUpperCase();const order=await prisma.$transaction(async tx=>{const customer=d.email?await tx.customer.upsert({where:{email:d.email.toLowerCase()},update:{name:d.name,phone:d.phone||null,company:d.company||null},create:{name:d.name,email:d.email.toLowerCase(),phone:d.phone||null,company:d.company||null}}):await tx.customer.create({data:{name:d.name,phone:d.phone||null,company:d.company||null}});return tx.order.create({data:{number,customerId:customer.id,status:"DRAFT",currency:"CZK",totalMinor,lines:{create:lines}},include:{lines:true}})});s.status(201).json({ok:true,number:order.number,status:order.status,message:"Запрос принят. Мы свяжемся с вами для подтверждения наличия и условий."})}));

const customerLimiter=rateLimit({windowMs:900000,limit:10,standardHeaders:true,legacyHeaders:false});
const customerAuth=(q,s,n)=>q.session.customer?n():fail(s,401,"Войдите в личный кабинет");
const customerView=c=>({id:c.id,email:c.email,name:c.name,phone:c.phone,company:c.company,createdAt:c.createdAt});
function establishCustomerSession(q,s,c){q.session.regenerate(e=>{if(e)return fail(s,500,"Не удалось создать сессию");q.session.customer=customerView(c);q.session.save(e2=>e2?fail(s,500,"Не удалось сохранить сессию"):s.json({customer:q.session.customer}))})}
app.post("/api/customer/register",customerLimiter,wrap(async(q,s)=>{
 const v=z.object({name:z.string().trim().min(2).max(120),email:z.string().email().max(190),password:z.string().min(10).max(200),phone:z.string().max(40).optional().default(""),company:z.string().max(160).optional().default("")}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Укажите имя, корректный email и пароль не короче 10 символов");
 const d=v.data,email=d.email.toLowerCase(),existing=await prisma.customer.findUnique({where:{email}});
 if(existing)return fail(s,409,existing.passwordHash?"Аккаунт с таким email уже существует. Войдите.":"По этому email уже есть запрос. Для безопасного подключения старой истории потребуется подтверждение email; пока обратитесь в поддержку.");
 const passwordHash=await bcrypt.hash(d.password,12);
 const customer=await prisma.customer.create({data:{name:d.name,email,phone:d.phone||null,company:d.company||null,passwordHash}});
 establishCustomerSession(q,s,customer);
}));
app.post("/api/customer/login",customerLimiter,wrap(async(q,s)=>{
 const v=z.object({email:z.string().email().max(190),password:z.string().min(1).max(200)}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Проверьте email и пароль");
 const c=await prisma.customer.findUnique({where:{email:v.data.email.toLowerCase()}});
 if(!c?.passwordHash||!(await bcrypt.compare(v.data.password,c.passwordHash)))return fail(s,401,"Неверный email или пароль");
 establishCustomerSession(q,s,c);
}));
app.get("/api/customer/me",customerAuth,(q,s)=>s.json({customer:q.session.customer}));
app.post("/api/customer/logout",customerAuth,(q,s)=>{q.session.customer=null;q.session.save(e=>e?fail(s,500,"Ошибка выхода"):s.json({ok:true}))});
app.get("/api/customer/orders",customerAuth,wrap(async(q,s)=>{
 const items=await prisma.order.findMany({where:{customerId:q.session.customer.id},include:{lines:{include:{product:{select:{code:true,title:true,type:true}}}}},orderBy:{createdAt:"desc"},take:50});
 s.json({items});
}));
app.post("/api/auth/login",limiter,wrap(async(q,s)=>{const v=z.object({email:z.string().email().max(190),password:z.string().min(1).max(200)}).safeParse(q.body);if(!v.success)return fail(s,400,"Проверьте email и пароль");const u=await prisma.user.findUnique({where:{email:v.data.email.toLowerCase()}});if(!u||!u.active||!(await bcrypt.compare(v.data.password,u.passwordHash)))return fail(s,401,"Неверный email или пароль");q.session.regenerate(e=>{if(e)return fail(s,500,"Ошибка сессии");q.session.user={id:u.id,email:u.email,name:u.name,role:u.role};q.session.save(e2=>e2?fail(s,500,"Ошибка сессии"):s.json({user:q.session.user}))})}));
app.post("/api/auth/logout",auth,(q,s)=>q.session.destroy(()=>{s.clearCookie("dealhub.sid");s.json({ok:true})}));
app.get("/api/auth/me",auth,(q,s)=>s.json({user:q.session.user}));
app.get("/api/admin/summary",auth,role(...roles,"SALES","FINANCE"),wrap(async(q,s)=>{const [products,customers,orders]=await Promise.all([prisma.product.count(),prisma.customer.count(),prisma.order.count()]);if(q.session.user.role==="FINANCE")return s.json({metrics:{products,customers,orders}});const [warehouses,balances]=await Promise.all([prisma.warehouse.findMany({where:{active:true},orderBy:{name:"asc"}}),prisma.inventoryBalance.findMany({include:{product:{select:{code:true,title:true,type:true}},warehouse:{select:{code:true,name:true}}},orderBy:{updatedAt:"desc"},take:100})]);s.json({metrics:{products,customers,orders},warehouses,balances})}));
app.get("/api/admin/products",auth,role(...roles,"SALES"),wrap(async(q,s)=>{const term=String(q.query.q||"").slice(0,100),type=["PALLET","MIXED_PALLET","RETAIL_SKU","WHOLESALE_LOT"].includes(q.query.type)?q.query.type:undefined;const items=await prisma.product.findMany({where:{...(type?{type}:{}),...(term?{OR:[{code:{contains:term,mode:"insensitive"}},{title:{contains:term,mode:"insensitive"}}]}:{})},orderBy:{createdAt:"desc"},take:200});s.json({items})}));
app.post("/api/admin/products",auth,role(...managementRoles),wrap(async(q,s)=>{const v=input.safeParse(q.body);if(!v.success)return fail(s,400,v.error.issues[0]?.message||"Некорректные данные");const d=v.data;const item=await prisma.$transaction(async tx=>{const p=prefix(d.type),code=p+"-"+crypto.randomBytes(5).toString("hex").toUpperCase();const created=await tx.product.create({data:{code,type:d.type,title:d.title,description:d.description,category:d.category,brand:d.brand||null,condition:d.condition,ean:d.ean||null,priceMinor:d.priceMinor,currency:d.currency.toUpperCase(),active:d.active,pallet:["PALLET","MIXED_PALLET"].includes(d.type)?{create:{palletNumber:d.palletNumber||code,location:d.location||null,weightKg:d.weightKg||null}}:undefined}});await audit(tx,q.session.user.id,"PRODUCT_CREATED","Product",created.id,{code,type:d.type});return created});s.status(201).json({item})}));
app.patch("/api/admin/products/:id",auth,role(...managementRoles),wrap(async(q,s)=>{const v=z.object({title:z.string().min(2).max(180).optional(),description:z.string().max(5000).optional(),category:z.string().min(2).max(80).optional(),brand:z.string().max(100).nullable().optional(),condition:z.enum(["NEW","A","B","C","MIXED","UNTESTED"]).optional(),priceMinor:money.optional(),active:z.boolean().optional()}).safeParse(q.body);if(!v.success)return fail(s,400,"Некорректные данные");const item=await prisma.$transaction(async tx=>{const p=await tx.product.update({where:{id:q.params.id},data:v.data});await audit(tx,q.session.user.id,"PRODUCT_UPDATED","Product",p.id,v.data);return p});s.json({item})}));
app.get("/api/admin/warehouses",auth,role(...roles,"SALES"),wrap(async(q,s)=>s.json({items:await prisma.warehouse.findMany({where:{active:true},orderBy:{code:"asc"}})})));
app.get("/api/admin/inventory",auth,role(...roles,"SALES"),wrap(async(q,s)=>s.json({items:await prisma.inventoryBalance.findMany({include:{product:{select:{code:true,title:true,type:true}},warehouse:{select:{code:true,name:true}}},orderBy:[{warehouse:{code:"asc"}},{updatedAt:"desc"}],take:500})})));
app.post("/api/admin/inventory/receive",auth,role(...inventoryRoles),wrap(async(q,s)=>{const v=z.object({productId:z.string().uuid(),warehouseId:z.string().uuid(),quantity:qty,reason:z.string().min(3).max(300)}).safeParse(q.body);if(!v.success)return fail(s,400,"Проверьте товар, склад, количество и основание");const d=v.data,result=await prisma.$transaction(async tx=>{const p=await tx.product.findUniqueOrThrow({where:{id:d.productId}});await tx.warehouse.findUniqueOrThrow({where:{id:d.warehouseId,active:true}});const balance=await tx.inventoryBalance.upsert({where:{productId_warehouseId:{productId:d.productId,warehouseId:d.warehouseId}},create:{productId:d.productId,warehouseId:d.warehouseId,quantity:d.quantity},update:{quantity:{increment:d.quantity}}});const movement=await tx.inventoryTransaction.create({data:{productId:d.productId,warehouseId:d.warehouseId,quantityDelta:d.quantity,kind:"RECEIPT",reason:d.reason,actorId:q.session.user.id}});await audit(tx,q.session.user.id,"STOCK_RECEIVED","InventoryTransaction",movement.id,{code:p.code,quantity:d.quantity,reason:d.reason});return{balance,movement}});s.status(201).json(result)}));
app.post("/api/admin/inventory/transfer",auth,role(...inventoryRoles),wrap(async(q,s)=>{const v=z.object({productId:z.string().uuid(),fromWarehouseId:z.string().uuid(),toWarehouseId:z.string().uuid(),quantity:qty,reason:z.string().min(3).max(300)}).safeParse(q.body);if(!v.success||v.data.fromWarehouseId===v.data.toWarehouseId)return fail(s,400,"Проверьте склады и количество");const d=v.data,result=await prisma.$transaction(async tx=>{const activeWarehouses=await tx.warehouse.count({where:{id:{in:[d.fromWarehouseId,d.toWarehouseId]},active:true}});if(activeWarehouses!==2)throw Object.assign(Error("Один из складов неактивен или не найден"),{status:409});const moved=await tx.inventoryBalance.updateMany({where:{productId:d.productId,warehouseId:d.fromWarehouseId,quantity:{gte:d.quantity}},data:{quantity:{decrement:d.quantity}}});if(moved.count!==1)throw Object.assign(Error("Недостаточно остатка на исходном складе"),{status:409});const id=crypto.randomUUID();await tx.inventoryBalance.upsert({where:{productId_warehouseId:{productId:d.productId,warehouseId:d.toWarehouseId}},create:{productId:d.productId,warehouseId:d.toWarehouseId,quantity:d.quantity},update:{quantity:{increment:d.quantity}}});const common={productId:d.productId,reason:d.reason,transferId:id,actorId:q.session.user.id};await tx.inventoryTransaction.createMany({data:[{...common,warehouseId:d.fromWarehouseId,kind:"TRANSFER_OUT",quantityDelta:-d.quantity},{...common,warehouseId:d.toWarehouseId,kind:"TRANSFER_IN",quantityDelta:d.quantity}]});await audit(tx,q.session.user.id,"STOCK_TRANSFERRED","InventoryTransfer",id,d);return{transferId:id,ok:true}});s.status(201).json(result)}));
app.get("/api/admin/orders",auth,role("OWNER","ADMIN","SALES","FINANCE"),wrap(async(q,s)=>s.json({items:await prisma.order.findMany({include:{customer:{select:{id:true,name:true,email:true,phone:true,company:true,ico:true}},lines:true},orderBy:{createdAt:"desc"},take:100})})));
app.get("/api/admin/customers",auth,role("OWNER","ADMIN","SALES"),wrap(async(q,s)=>s.json({items:await prisma.customer.findMany({select:{id:true,name:true,email:true,phone:true,company:true,ico:true,createdAt:true},orderBy:{createdAt:"desc"},take:200})})));
const orderTransitions={DRAFT:["PENDING","CANCELLED"],PENDING:["PAID","PROCESSING","CANCELLED"],PAID:["PROCESSING","REFUNDED"],PROCESSING:["SHIPPED","CANCELLED"],SHIPPED:["COMPLETED"],COMPLETED:["REFUNDED"],CANCELLED:[],REFUNDED:[]};
app.patch("/api/admin/orders/:id/status",auth,role("OWNER","ADMIN","SALES","FINANCE"),wrap(async(q,s)=>{
 const v=z.object({status:z.enum(["DRAFT","PENDING","PAID","PROCESSING","SHIPPED","COMPLETED","CANCELLED","REFUNDED"]),reason:z.string().trim().min(3).max(300)}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Укажите новый статус и основание изменения");
 const result=await prisma.$transaction(async tx=>{
  const current=await tx.order.findUnique({where:{id:q.params.id},select:{id:true,status:true,number:true}});
  if(!current)return null;
  if(!orderTransitions[current.status]?.includes(v.data.status))throw Object.assign(Error("Недопустимый переход статуса заказа"),{status:409});
  const changed=await tx.order.updateMany({where:{id:current.id,status:current.status},data:{status:v.data.status}});
  if(changed.count!==1)throw Object.assign(Error("Заказ уже изменён другим сотрудником. Обновите список."),{status:409});
  await audit(tx,q.session.user.id,"ORDER_STATUS_CHANGED","Order",current.id,{number:current.number,from:current.status,to:v.data.status,reason:v.data.reason});
  return tx.order.findUnique({where:{id:current.id},include:{customer:{select:{name:true,email:true}},lines:true}});
 });
 if(!result)return fail(s,404,"Заказ не найден");
 s.json({item:result});
}));

app.get("/api/admin/finance/summary",auth,role("OWNER","ADMIN","FINANCE"),wrap(async(q,s)=>{
 const groups=await prisma.order.groupBy({by:["status"],_count:{_all:true},_sum:{totalMinor:true}});
 s.json({items:groups.map(x=>({status:x.status,count:x._count._all,totalMinor:x._sum.totalMinor||0}))});
}));
app.post("/api/admin/inventory/write-off",auth,role("OWNER","ADMIN","WAREHOUSE"),wrap(async(q,s)=>{
 const v=z.object({productId:z.string().uuid(),warehouseId:z.string().uuid(),quantity:qty,reason:z.string().trim().min(3).max(300)}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Проверьте товар, склад, количество и основание");
 const d=v.data;
 const result=await prisma.$transaction(async tx=>{
  const warehouse=await tx.warehouse.findFirst({where:{id:d.warehouseId,active:true},select:{id:true}});if(!warehouse)throw Object.assign(Error("Склад неактивен или не найден"),{status:409});const changed=await tx.inventoryBalance.updateMany({where:{productId:d.productId,warehouseId:d.warehouseId,quantity:{gte:d.quantity}},data:{quantity:{decrement:d.quantity}}});
  if(changed.count!==1)throw Object.assign(Error("Недостаточно остатка для списания"),{status:409});
  const movement=await tx.inventoryTransaction.create({data:{productId:d.productId,warehouseId:d.warehouseId,quantityDelta:-d.quantity,kind:"WRITE_OFF",reason:d.reason,actorId:q.session.user.id}});
  await audit(tx,q.session.user.id,"STOCK_WRITTEN_OFF","InventoryTransaction",movement.id,{quantity:d.quantity,reason:d.reason});
  return movement;
 });
 s.status(201).json({ok:true,movement:result});
}));
app.get("/api/admin/audit",auth,role("OWNER","ADMIN","FINANCE"),wrap(async(q,s)=>{
 const take=Math.min(Math.max(Number(q.query.take)||50,1),100);
 const items=await prisma.auditEvent.findMany({include:{actor:{select:{id:true,name:true,email:true,role:true}}},orderBy:{createdAt:"desc"},take});
 s.json({items});
}));
app.get("/api/admin/staff",auth,role("OWNER"),wrap(async(q,s)=>{
 const items=await prisma.user.findMany({select:{id:true,name:true,email:true,role:true,active:true,createdAt:true},orderBy:{createdAt:"asc"}});
 s.json({items});
}));
app.patch("/api/admin/staff/:id",auth,role("OWNER"),wrap(async(q,s)=>{
 const v=z.object({role:z.enum(["OWNER","ADMIN","WAREHOUSE","SALES","FINANCE"]),active:z.boolean()}).strict().safeParse(q.body);
 if(!v.success)return fail(s,400,"Некорректная роль или статус сотрудника");
 if(q.params.id===q.session.user.id)return fail(s,400,"Нельзя менять собственную роль или отключать собственный аккаунт");
 const result=await prisma.$transaction(async tx=>{
  const target=await tx.user.findUnique({where:{id:q.params.id}});
  if(!target)return null;
  if(target.role==="OWNER"&&target.active&&(!v.data.active||v.data.role!=="OWNER")){
   const count=await tx.user.count({where:{role:"OWNER",active:true}});
   if(count<=1)throw Object.assign(Error("Нельзя отключить или понизить последнего активного владельца"),{status:409});
  }
  const changed=await tx.user.update({where:{id:target.id},data:v.data,select:{id:true,name:true,email:true,role:true,active:true,createdAt:true}});
  await audit(tx,q.session.user.id,"STAFF_UPDATED","User",target.id,{from:{role:target.role,active:target.active},to:v.data});
  return changed;
 },{isolationLevel:"Serializable"});
 if(!result)return fail(s,404,"Сотрудник не найден");
 s.json({item:result});
}));
app.use((e,q,s,n)=>{console.error(e);if(s.headersSent)return n(e);if(e.code==="P2034")return fail(s,409,"Параллельное изменение данных. Обновите страницу и повторите операцию.");if(e.code==="P2002")return fail(s,409,"Такая запись уже существует");if(e.code==="P2025")return fail(s,404,"Запись не найдена");s.status(e.status||500).json({error:e.status?e.message:"Внутренняя ошибка сервера"})});
const port=Number(process.env.PORT||3000);app.listen(port,()=>console.log("DealHub CZ API listening on "+port));
