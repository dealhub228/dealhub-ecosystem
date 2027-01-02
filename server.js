require("dotenv").config();
const express=require("express"),session=require("express-session"),PgSession=require("connect-pg-simple")(session);
const {Pool}=require("pg"),helmet=require("helmet"),{rateLimit}=require("express-rate-limit"),bcrypt=require("bcryptjs");
const {PrismaClient}=require("@prisma/client"),{z}=require("zod"),crypto=require("crypto");
const app=express(),prisma=new PrismaClient(),pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSLMODE==="require"?{rejectUnauthorized:false}:undefined});
const production=process.env.NODE_ENV==="production";app.set("trust proxy",1);app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],baseUri:["'self'"],fontSrc:["'self'","https://fonts.gstatic.com","data:"],styleSrc:["'self'","https://fonts.googleapis.com","'unsafe-inline'"],imgSrc:["'self'","data:","https:"],scriptSrc:["'self'"],connectSrc:["'self'"],objectSrc:["'none'"],frameAncestors:["'none'"],formAction:["'self'"]}}}));app.use(express.json({limit:"1mb"}));
app.use(session({store:new PgSession({pool,createTableIfMissing:true,tableName:"user_sessions"}),name:"dealhub.sid",secret:process.env.SESSION_SECRET||(production?(()=>{throw Error("SESSION_SECRET required")})():"local-only-change-me"),resave:false,saveUninitialized:false,cookie:{httpOnly:true,secure:production,sameSite:"lax",maxAge:28800000}}));
const safeMethods=new Set(["GET","HEAD","OPTIONS"]);
app.get("/api/auth/csrf",(q,s)=>{if(!q.session.csrfToken)q.session.csrfToken=crypto.randomBytes(32).toString("hex");s.set("Cache-Control","no-store");s.json({token:q.session.csrfToken})});
app.use((q,s,n)=>{
 if(safeMethods.has(q.method)||!(q.path==="/api/auth/login"||q.path==="/api/auth/logout"||q.path.startsWith("/api/admin/")||q.path.startsWith("/api/customer/")))return n();
 const supplied=q.get("X-CSRF-Token")||"",expected=q.session.csrfToken||"";
 const a=Buffer.from(supplied),b=Buffer.from(expected);
 if(!expected||a.length!==b.length||!crypto.timingSafeEqual(a,b))return fail(s,403,"CSRF-проверка не пройдена. Обновите страницу и повторите действие.");
 n();
});
// Serve only known public storefront entry points; never expose the project root.
const publicRootFiles=new Set(["index.html","styles.css","app.js","admin.html","admin.css","admin.js","product.html","product-detail.js","product-detail.css","dealhub-cz-hero-web.mp4"]);
app.use((req,res,next)=>{
 let pathname;
 try{pathname=decodeURIComponent(req.path)}catch{return res.sendStatus(400)}
 if(pathname.includes(String.fromCharCode(92)))return res.sendStatus(404);
 const parts=pathname.split("/").filter(Boolean);
 if(parts.some(part=>part==="."||part===".."))return res.sendStatus(404);
 const first=parts[0]||"";
 const isHome=parts.length===0;
 const isApi=first==="api";
 const isAsset=first==="assets";
 const isPublicFile=parts.length===1&&publicRootFiles.has(first);
 const isAdminRoute=parts.length===1&&first==="admin";
 const isProductRoute=parts.length===2&&first==="p";
 if(isHome||isApi||isAsset||isPublicFile||isAdminRoute||isProductRoute)return next();
 return res.sendStatus(404);
});
app.use(express.static(__dirname,{index:"index.html",dotfiles:"ignore",maxAge:production?"1d":0,etag:true,lastModified:true}));
app.get("/admin",(q,s)=>s.sendFile(__dirname+"/admin.html"));
const limiter=rateLimit({windowMs:900000,limit:8,standardHeaders:true,legacyHeaders:false}),roles=["OWNER","ADMIN","WAREHOUSE"];
const fail=(r,n,m)=>r.status(n).json({error:m}),wrap=f=>(q,s,n)=>Promise.resolve(f(q,s,n)).catch(n);
const auth=wrap(async(q,s,n)=>{
 if(!q.session.user)return fail(s,401,"Требуется вход администратора");
 const u=await prisma.user.findUnique({where:{id:q.session.user.id},select:{id:true,email:true,name:true,role:true,active:true}});
 if(!u||!u.active){q.session.destroy(()=>{});s.clearCookie("dealhub.sid");return fail(s,401,"Доступ администратора отключён");}
 q.session.user={id:u.id,email:u.email,name:u.name,role:u.role};n();
});
const role=(...rs)=>(q,s,n)=>q.session.user&&rs.includes(q.session.user.role)?n():fail(s,403,"Недостаточно прав");
const qty=z.number().int().positive().max(1000000),money=z.number().int().min(0).max(1000000000);
const input=z.object({type:z.enum(["PALLET","MIXED_PALLET","RETAIL_SKU","WHOLESALE_LOT"]),title:z.string().trim().min(2).max(180),description:z.string().max(5000).optional().default(""),category:z.string().trim().min(2).max(80),brand:z.string().max(100).optional(),condition:z.enum(["NEW","A","B","C","MIXED","UNTESTED"]),ean:z.string().max(32).optional(),priceMinor:money,currency:z.string().length(3).default("CZK"),active:z.boolean().default(false),palletNumber:z.string().max(80).optional(),location:z.string().max(100).optional(),weightKg:z.number().positive().max(10000).optional()});
const prefix=t=>({PALLET:"PAL",MIXED_PALLET:"MIX",RETAIL_SKU:"SKU",WHOLESALE_LOT:"B2B"})[t];
async function audit(tx,actorId,action,entity,entityId,details={}){await tx.auditEvent.create({data:{actorId,action,entity,entityId,details}})}
app.get("/api/health",wrap(async(q,s)=>{await prisma.$queryRawUnsafe("SELECT 1");s.json({ok:true,service:"DealHub CZ API",database:"connected"})}));
app.get("/api/catalog/products",wrap(async(q,s)=>{const term=String(q.query.q||"").trim().slice(0,100),category=String(q.query.category||"").trim().slice(0,80),type=String(q.query.type||"").trim();const validType=["PALLET","MIXED_PALLET","RETAIL_SKU","WHOLESALE_LOT"].includes(type)?type:undefined;const items=await prisma.product.findMany({where:{active:true,...(validType?{type:validType}:{}),...(category?{category:{equals:category,mode:"insensitive"}}:{}),...(term?{OR:[{code:{contains:term,mode:"insensitive"}},{title:{contains:term,mode:"insensitive"}},{brand:{contains:term,mode:"insensitive"}},{category:{contains:term,mode:"insensitive"}}]}:{})},include:{balances:{select:{quantity:true}}},orderBy:{createdAt:"desc"},take:100});s.json({items:items.map(p=>({id:p.id,code:p.code,type:p.type,title:p.title,description:p.description,category:p.category,brand:p.brand,condition:p.condition,priceMinor:p.priceMinor,currency:p.currency,availableQty:p.balances.reduce((n,b)=>n+b.quantity,0)}))})}));
app.get("/p/:code",(q,s)=>s.sendFile(__dirname+"/product.html"));
app.get("/api/catalog/products/:code",wrap(async(q,s)=>{const item=await prisma.product.findFirst({where:{code:String(q.params.code).slice(0,80),active:true},include:{balances:{select:{quantity:true}},pallet:{include:{items:true}}}});if(!item)return fail(s,404,"Позиция не найдена");s.json({item:{id:item.id,code:item.code,type:item.type,title:item.title,description:item.description,category:item.category,brand:item.brand,condition:item.condition,priceMinor:item.priceMinor,currency:item.currency,availableQty:item.balances.reduce((n,b)=>n+b.quantity,0),pallet:item.pallet?{palletNumber:item.pallet.palletNumber,manifestStatus:item.pallet.manifestStatus,weightKg:item.pallet.weightKg,location:item.pallet.location,items:item.pallet.items.map(x=>({description:x.description,quantity:x.quantity,known:x.known}))}:null}})}));
const inquiryLimiter=rateLimit({windowMs:3600000,limit:10,standardHeaders:true,legacyHeaders:false});
app.post("/api/inquiries",inquiryLimiter,wrap(async(q,s)=>{
 const v=z.object({requestToken:z.string().uuid(),name:z.string().trim().min(2).max(120),email:z.string().email().max(190).optional().or(z.literal("")),phone:z.string().max(40).optional().default(""),company:z.string().max(160).optional().default(""),contactMethod:z.enum(["EMAIL","PHONE"]),city:z.string().trim().max(120).optional().default(""),postalCode:z.string().trim().max(20).optional().default(""),items:z.array(z.object({productId:z.string().uuid(),quantity:qty})).min(1).max(50)}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Проверьте контактные данные и состав запроса");
 const d=v.data;if((d.contactMethod==="EMAIL"&&!d.email)||(d.contactMethod==="PHONE"&&!d.phone))return fail(s,400,"Укажите выбранный способ связи");const number="DH-"+new Date().toISOString().slice(0,10).replace(/-/g,"")+"-"+crypto.createHash("sha256").update(d.requestToken).digest("hex").slice(0,12).toUpperCase();
 const existingOrder=await prisma.order.findUnique({where:{number},include:{lines:true}});
 if(existingOrder)return s.status(200).json({ok:true,replayed:true,number:existingOrder.number,status:existingOrder.status,message:"Этот запрос уже был принят."});
 const ids=[...new Set(d.items.map(x=>x.productId))],products=await prisma.product.findMany({where:{id:{in:ids},active:true}});
 if(products.length!==ids.length)return fail(s,400,"Одна или несколько позиций больше недоступны");
 const byId=new Map(products.map(p=>[p.id,p])),lines=d.items.map(x=>({productId:x.productId,quantity:x.quantity,unitPriceMinor:byId.get(x.productId).priceMinor}));
 const totalMinor=lines.reduce((sum,x)=>sum+x.quantity*x.unitPriceMinor,0);
 if(!Number.isSafeInteger(totalMinor))return fail(s,400,"Слишком большая сумма запроса");
 try {
  const order=await prisma.$transaction(async tx=>{
   const email=d.email?d.email.toLowerCase():null,existing=email?await tx.customer.findUnique({where:{email}}):null;
   if(existing?.passwordHash&&q.session.customer?.id!==existing.id)throw Object.assign(Error("Для этого email уже существует аккаунт. Войдите в личный кабинет, чтобы отправить запрос."),{status:409});
   const customer=existing||await tx.customer.create({data:{name:d.name,email,phone:d.phone||null,company:d.company||null}});
   return tx.order.create({data:{number,customerId:customer.id,status:"PENDING",currency:"CZK",totalMinor,contactMethod:d.contactMethod,city:d.city||null,postalCode:d.postalCode||null,responseDueAt:new Date(Date.now()+24*60*60*1000),lines:{create:lines},history:{create:{status:"PENDING",note:"Enquiry received"}}},include:{lines:true}});
  });
  return s.status(201).json({ok:true,replayed:false,number:order.number,status:order.status,message:"Запрос принят. Мы свяжемся с вами для подтверждения наличия и условий."});
 } catch(e) {
  if(e.code==="P2002") {
   const duplicate=await prisma.order.findUnique({where:{number}});
   if(duplicate)return s.status(200).json({ok:true,replayed:true,number:duplicate.number,status:duplicate.status,message:"Этот запрос уже был принят."});
  }
  throw e;
 }
}));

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
app.get("/api/admin/summary",auth,role(...roles,"SALES","FINANCE"),wrap(async(q,s)=>{const [products,customers,orders,warehouses,balances]=await Promise.all([prisma.product.count(),prisma.customer.count(),prisma.order.count(),prisma.warehouse.findMany({where:{active:true},orderBy:{name:"asc"}}),prisma.inventoryBalance.findMany({include:{product:{select:{code:true,title:true,type:true}},warehouse:{select:{code:true,name:true}}},orderBy:{updatedAt:"desc"},take:100})]);s.json({metrics:{products,customers,orders},warehouses,balances})}));
app.get("/api/admin/products",auth,role(...roles,"SALES"),wrap(async(q,s)=>{const term=String(q.query.q||"").slice(0,100),type=["PALLET","MIXED_PALLET","RETAIL_SKU","WHOLESALE_LOT"].includes(q.query.type)?q.query.type:undefined;const items=await prisma.product.findMany({where:{...(type?{type}:{}),...(term?{OR:[{code:{contains:term,mode:"insensitive"}},{title:{contains:term,mode:"insensitive"}}]}:{})},orderBy:{createdAt:"desc"},take:200});s.json({items})}));
app.post("/api/admin/products",auth,role("OWNER","ADMIN"),wrap(async(q,s)=>{const v=input.safeParse(q.body);if(!v.success)return fail(s,400,v.error.issues[0]?.message||"Некорректные данные");const d=v.data;const item=await prisma.$transaction(async tx=>{const p=prefix(d.type),last=await tx.product.findFirst({where:{code:{startsWith:p+"-"}},orderBy:{createdAt:"desc"},select:{code:true}}),code=p+"-"+String(last?Number(last.code.split("-")[1])+1:1).padStart(5,"0");const created=await tx.product.create({data:{code,type:d.type,title:d.title,description:d.description,category:d.category,brand:d.brand||null,condition:d.condition,ean:d.ean||null,priceMinor:d.priceMinor,currency:d.currency.toUpperCase(),active:d.active,pallet:["PALLET","MIXED_PALLET"].includes(d.type)?{create:{palletNumber:d.palletNumber||code,location:d.location||null,weightKg:d.weightKg||null}}:undefined}});await audit(tx,q.session.user.id,"PRODUCT_CREATED","Product",created.id,{code,type:d.type});return created});s.status(201).json({item})}));
app.patch("/api/admin/products/:id",auth,role("OWNER","ADMIN"),wrap(async(q,s)=>{const v=z.object({title:z.string().min(2).max(180).optional(),description:z.string().max(5000).optional(),category:z.string().min(2).max(80).optional(),brand:z.string().max(100).nullable().optional(),condition:z.enum(["NEW","A","B","C","MIXED","UNTESTED"]).optional(),priceMinor:money.optional(),active:z.boolean().optional()}).safeParse(q.body);if(!v.success)return fail(s,400,"Некорректные данные");const item=await prisma.$transaction(async tx=>{const p=await tx.product.update({where:{id:q.params.id},data:v.data});await audit(tx,q.session.user.id,"PRODUCT_UPDATED","Product",p.id,v.data);return p});s.json({item})}));

app.patch("/api/admin/pallets/:productId/inspection",auth,role("OWNER","ADMIN","WAREHOUSE"),wrap(async(q,s)=>{
 const v=z.object({manifestStatus:z.enum(["UNKNOWN","PARTIAL","VERIFIED"]),location:z.string().max(100).nullable().optional(),weightKg:z.number().positive().max(10000).nullable().optional()}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Некорректные данные проверки палеты");
 const pallet=await prisma.$transaction(async tx=>{
  const current=await tx.pallet.findUnique({where:{productId:q.params.productId},include:{items:true}});
  if(!current)throw Object.assign(Error("Палета не найдена"),{status:404});
  if(v.data.manifestStatus==="VERIFIED"&&current.items.some(item=>!item.known||!item.quantity))throw Object.assign(Error("Нельзя подтвердить манифест: есть непроверенные позиции или количество"),{status:409});
  const updated=await tx.pallet.update({where:{id:current.id},data:v.data,include:{items:true}});
  await audit(tx,q.session.user.id,"PALLET_INSPECTION_UPDATED","Pallet",updated.id,{manifestStatus:updated.manifestStatus,location:updated.location,weightKg:updated.weightKg});
  return updated;
 });
 s.json({item:pallet});
}));
app.post("/api/admin/pallets/:productId/items",auth,role("OWNER","ADMIN","WAREHOUSE"),wrap(async(q,s)=>{
 const v=z.object({description:z.string().trim().min(2).max(240),quantity:qty.optional(),known:z.boolean().default(false),productId:z.string().uuid().optional()}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Некорректная позиция манифеста");
 const item=await prisma.$transaction(async tx=>{
  const pallet=await tx.pallet.findUnique({where:{productId:q.params.productId}});
  if(!pallet)throw Object.assign(Error("Палета не найдена"),{status:404});
  const created=await tx.palletItem.create({data:{palletId:pallet.id,...v.data}});
  await tx.pallet.update({where:{id:pallet.id},data:{manifestStatus:"PARTIAL"}});
  await audit(tx,q.session.user.id,"PALLET_ITEM_RECORDED","Pallet",pallet.id,{itemId:created.id,known:created.known,quantity:created.quantity});
  return created;
 });
 s.status(201).json({item});
}));
app.get("/api/admin/warehouses",auth,role(...roles,"SALES"),wrap(async(q,s)=>s.json({items:await prisma.warehouse.findMany({where:{active:true},orderBy:{code:"asc"}})})));
app.get("/api/admin/inventory",auth,role(...roles,"SALES"),wrap(async(q,s)=>s.json({items:await prisma.inventoryBalance.findMany({include:{product:{select:{code:true,title:true,type:true}},warehouse:{select:{code:true,name:true}}},orderBy:[{warehouse:{code:"asc"}},{updatedAt:"desc"}],take:500})})));
app.post("/api/admin/pallets/:productId/dismantle",auth,role("OWNER","ADMIN","WAREHOUSE"),wrap(async(q,s)=>{
 const v=z.object({warehouseId:z.string().uuid(),reason:z.string().trim().min(5).max(300)}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Укажите склад и основание разбора");
 const d=v.data;
 const result=await prisma.$transaction(async tx=>{
  const pallet=await tx.pallet.findUnique({where:{productId:q.params.productId},include:{product:true,items:{orderBy:{id:"asc"}}}});
  if(!pallet)throw Object.assign(Error("Палета не найдена"),{status:404});
  if(pallet.dismantledAt||!pallet.product.active)throw Object.assign(Error("Палета уже выведена из продажи"),{status:409});
  if(pallet.manifestStatus!=="VERIFIED"||!pallet.items.length||pallet.items.some(item=>!item.known||!item.quantity||item.quantity<1))
   throw Object.assign(Error("Разбор разрешён только после полной проверки состава и количества"),{status:409});
  const locked=await tx.$queryRaw`SELECT "id","quantity" FROM "InventoryBalance" WHERE "productId"=${pallet.productId}::uuid AND "warehouseId"=${d.warehouseId}::uuid FOR UPDATE`;
  if(!locked.length||locked[0].quantity!==1)throw Object.assign(Error("Для разбора требуется ровно одна физическая палета на выбранном складе"),{status:409});
  const activeReservations=await tx.reservation.count({where:{productId:pallet.productId,warehouseId:d.warehouseId,status:"ACTIVE",expiresAt:{gt:new Date()}}});
  if(activeReservations)throw Object.assign(Error("Сначала освободите активный резерв палеты"),{status:409});
  const balance=await tx.inventoryBalance.update({where:{productId_warehouseId:{productId:pallet.productId,warehouseId:d.warehouseId}},data:{quantity:0}});
  const parentMove=await tx.inventoryTransaction.create({data:{productId:pallet.productId,warehouseId:d.warehouseId,quantityDelta:-1,kind:"WRITE_OFF",reason:"Dismantled: "+d.reason,actorId:q.session.user.id}});
  const created=[];
  for(let i=0;i<pallet.items.length;i++){
   const line=pallet.items[i],code="SKU-"+pallet.product.code+"-"+String(i+1).padStart(2,"0");
   const sku=await tx.product.create({data:{code,type:"RETAIL_SKU",title:line.description,description:"Получено при разборе палеты "+pallet.palletNumber,category:pallet.product.category,condition:pallet.product.condition,priceMinor:0,currency:pallet.product.currency,active:false,sourcePalletId:pallet.productId}});
   await tx.inventoryBalance.create({data:{productId:sku.id,warehouseId:d.warehouseId,quantity:line.quantity}});
   await tx.inventoryTransaction.create({data:{productId:sku.id,warehouseId:d.warehouseId,quantityDelta:line.quantity,kind:"RECEIPT",reason:"Dismantled from "+pallet.palletNumber,actorId:q.session.user.id}});
   created.push({id:sku.id,code:sku.code,quantity:line.quantity});
  }
  await tx.pallet.update({where:{id:pallet.id},data:{dismantledAt:new Date()}});
  await tx.product.update({where:{id:pallet.productId},data:{active:false}});
  await audit(tx,q.session.user.id,"PALLET_DISMANTLED","Pallet",pallet.id,{palletCode:pallet.product.code,warehouseId:d.warehouseId,reason:d.reason,childSkus:created,parentMovementId:parentMove.id});
  return {palletCode:pallet.product.code,remainingPalletQty:0,createdSkus:created};
 });
 s.status(201).json({ok:true,...result});
}));
app.post("/api/admin/reservations",auth,role("OWNER","ADMIN","SALES"),wrap(async(q,s)=>{
 const v=z.object({productId:z.string().uuid(),warehouseId:z.string().uuid(),quantity:qty,idempotencyKey:z.string().uuid(),ttlMinutes:z.number().int().min(1).max(1440).default(60)}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Некорректные данные резерва");
 const d=v.data;
 let result;
 try {
  result=await prisma.$transaction(async tx=>{
   const replay=await tx.reservation.findUnique({where:{idempotencyKey:d.idempotencyKey}});
   if(replay)return {reservation:replay,replayed:true};
   const locked=await tx.$queryRaw`SELECT "id" FROM "InventoryBalance" WHERE "productId"=${d.productId}::uuid AND "warehouseId"=${d.warehouseId}::uuid FOR UPDATE`;
   if(!locked.length)throw Object.assign(Error("На выбранном складе нет остатка"),{status:409});
   // Recheck after acquiring the stock-row lock: a concurrent request with the same key may have committed while this transaction waited.
   const afterLockReplay=await tx.reservation.findUnique({where:{idempotencyKey:d.idempotencyKey}});
   if(afterLockReplay)return {reservation:afterLockReplay,replayed:true};
   const now=new Date();
   await tx.reservation.updateMany({where:{productId:d.productId,warehouseId:d.warehouseId,status:"ACTIVE",expiresAt:{lte:now}},data:{status:"EXPIRED"}});
   const balance=await tx.inventoryBalance.findUnique({where:{productId_warehouseId:{productId:d.productId,warehouseId:d.warehouseId}}});
   const reserved=await tx.reservation.aggregate({where:{productId:d.productId,warehouseId:d.warehouseId,status:"ACTIVE",expiresAt:{gt:now}},_sum:{quantity:true}});
   const available=balance.quantity-(reserved._sum.quantity||0);
   if(available<d.quantity)throw Object.assign(Error("Недостаточно свободного остатка для резерва"),{status:409});
   const reservation=await tx.reservation.create({data:{idempotencyKey:d.idempotencyKey,productId:d.productId,warehouseId:d.warehouseId,quantity:d.quantity,expiresAt:new Date(now.getTime()+d.ttlMinutes*60000),actorId:q.session.user.id}});
   await audit(tx,q.session.user.id,"STOCK_RESERVED","Reservation",reservation.id,{productId:d.productId,warehouseId:d.warehouseId,quantity:d.quantity,expiresAt:reservation.expiresAt});
   return {reservation,replayed:false};
  });
 } catch(e) {
  // Two simultaneous retries can both pass the initial lookup. The unique key
  // is the final idempotency guard; replay the winner after the losing tx rolls back.
  if(e.code==="P2002") {
   const replay=await prisma.reservation.findUnique({where:{idempotencyKey:d.idempotencyKey}});
   if(replay)result={reservation:replay,replayed:true};
   else throw e;
  } else throw e;
 }
 s.status(result.replayed?200:201).json({ok:true,...result});
}));
app.patch("/api/admin/reservations/:id/release",auth,role("OWNER","ADMIN","SALES"),wrap(async(q,s)=>{
 const result=await prisma.$transaction(async tx=>{
  const current=await tx.reservation.findUnique({where:{id:q.params.id}});
  if(!current)throw Object.assign(Error("Резерв не найден"),{status:404});
  if(current.status!=="ACTIVE")throw Object.assign(Error("Резерв уже не активен"),{status:409});
  const locked=await tx.$queryRaw`SELECT "id" FROM "InventoryBalance" WHERE "productId"=${current.productId}::uuid AND "warehouseId"=${current.warehouseId}::uuid FOR UPDATE`;
  const updated=await tx.reservation.update({where:{id:current.id},data:{status:"RELEASED"}});
  await audit(tx,q.session.user.id,"STOCK_RESERVATION_RELEASED","Reservation",updated.id,{quantity:updated.quantity});
  return updated;
 });
 s.json({item:result});
}));

app.post("/api/admin/inventory/receive",auth,role(...roles),wrap(async(q,s)=>{const v=z.object({productId:z.string().uuid(),warehouseId:z.string().uuid(),quantity:qty,reason:z.string().min(3).max(300)}).safeParse(q.body);if(!v.success)return fail(s,400,"Проверьте товар, склад, количество и основание");const d=v.data,result=await prisma.$transaction(async tx=>{const p=await tx.product.findUniqueOrThrow({where:{id:d.productId}});await tx.warehouse.findUniqueOrThrow({where:{id:d.warehouseId}});const balance=await tx.inventoryBalance.upsert({where:{productId_warehouseId:{productId:d.productId,warehouseId:d.warehouseId}},create:{productId:d.productId,warehouseId:d.warehouseId,quantity:d.quantity},update:{quantity:{increment:d.quantity}}});const movement=await tx.inventoryTransaction.create({data:{productId:d.productId,warehouseId:d.warehouseId,quantityDelta:d.quantity,kind:"RECEIPT",reason:d.reason,actorId:q.session.user.id}});await audit(tx,q.session.user.id,"STOCK_RECEIVED","InventoryTransaction",movement.id,{code:p.code,quantity:d.quantity,reason:d.reason});return{balance,movement}});s.status(201).json(result)}));
app.post("/api/admin/inventory/transfer",auth,role(...roles),wrap(async(q,s)=>{const v=z.object({productId:z.string().uuid(),fromWarehouseId:z.string().uuid(),toWarehouseId:z.string().uuid(),quantity:qty,reason:z.string().min(3).max(300)}).safeParse(q.body);if(!v.success||v.data.fromWarehouseId===v.data.toWarehouseId)return fail(s,400,"Проверьте склады и количество");const d=v.data,result=await prisma.$transaction(async tx=>{const moved=await tx.inventoryBalance.updateMany({where:{productId:d.productId,warehouseId:d.fromWarehouseId,quantity:{gte:d.quantity}},data:{quantity:{decrement:d.quantity}}});if(moved.count!==1)throw Object.assign(Error("Недостаточно остатка на исходном складе"),{status:409});const id=crypto.randomUUID();await tx.inventoryBalance.upsert({where:{productId_warehouseId:{productId:d.productId,warehouseId:d.toWarehouseId}},create:{productId:d.productId,warehouseId:d.toWarehouseId,quantity:d.quantity},update:{quantity:{increment:d.quantity}}});const common={productId:d.productId,reason:d.reason,transferId:id,actorId:q.session.user.id};await tx.inventoryTransaction.createMany({data:[{...common,warehouseId:d.fromWarehouseId,kind:"TRANSFER_OUT",quantityDelta:-d.quantity},{...common,warehouseId:d.toWarehouseId,kind:"TRANSFER_IN",quantityDelta:d.quantity}]});await audit(tx,q.session.user.id,"STOCK_TRANSFERRED","InventoryTransfer",id,d);return{transferId:id,ok:true}});s.status(201).json(result)}));
app.get("/api/admin/orders",auth,role(...roles,"SALES","FINANCE"),wrap(async(q,s)=>s.json({items:await prisma.order.findMany({include:{customer:{select:{id:true,name:true,email:true,phone:true,company:true,ico:true}},assignedTo:{select:{id:true,name:true,email:true,role:true}},lines:{include:{product:{select:{code:true,title:true,type:true}}}},history:{orderBy:{createdAt:"asc"}}},orderBy:{createdAt:"desc"},take:100})})));
app.get("/api/admin/staff",auth,role("OWNER","ADMIN","SALES"),wrap(async(q,s)=>s.json({items:await prisma.user.findMany({where:{active:true,role:{in:["OWNER","ADMIN","SALES"]}},select:{id:true,name:true,email:true,role:true},orderBy:{name:"asc"}})})));
app.patch("/api/admin/orders/:id/assignee",auth,role("OWNER","ADMIN"),wrap(async(q,s)=>{
 const v=z.object({assignedToId:z.string().uuid().nullable()}).safeParse(q.body);
 if(!v.success)return fail(s,400,"Некорректный исполнитель");
 const result=await prisma.$transaction(async tx=>{
  if(v.data.assignedToId){
   const staff=await tx.user.findFirst({where:{id:v.data.assignedToId,active:true,role:{in:["OWNER","ADMIN","SALES"]}}});
   if(!staff)throw Object.assign(Error("Активный менеджер не найден"),{status:404});
  }
  const order=await tx.order.update({where:{id:q.params.id},data:{assignedToId:v.data.assignedToId},include:{assignedTo:{select:{id:true,name:true,email:true,role:true}}}});
  await audit(tx,q.session.user.id,"INQUIRY_ASSIGNED","Order",order.id,{assignedToId:v.data.assignedToId});
  return order;
 });
 s.json({item:result});
}));
app.patch("/api/admin/orders/:id/status",auth,role("OWNER","ADMIN","SALES"),wrap(async(q,s)=>{const v=z.object({status:z.enum(["PENDING","PROCESSING","COMPLETED","CANCELLED"]),note:z.string().max(500).optional().default("")}).safeParse(q.body);if(!v.success)return fail(s,400,"Некорректный статус");const result=await prisma.$transaction(async tx=>{const order=await tx.order.update({where:{id:q.params.id},data:{status:v.data.status}});await tx.orderHistory.create({data:{orderId:order.id,status:v.data.status,note:v.data.note||null,actorId:q.session.user.id}});await audit(tx,q.session.user.id,"INQUIRY_STATUS_CHANGED","Order",order.id,{status:v.data.status});return order});s.json({item:result})}));
app.get("/api/admin/customers",auth,role(...roles,"SALES"),wrap(async(q,s)=>s.json({items:await prisma.customer.findMany({select:{id:true,name:true,email:true,phone:true,company:true,ico:true,createdAt:true},orderBy:{createdAt:"desc"},take:200})})));
app.use((e,q,s,n)=>{console.error(e);if(s.headersSent)return n(e);if(e.code==="P2002")return fail(s,409,"Такая запись уже существует");if(e.code==="P2025")return fail(s,404,"Запись не найдена");s.status(e.status||500).json({error:e.status?e.message:"Внутренняя ошибка сервера"})});
async function bootstrapOwner(){
 const email=String(process.env.ADMIN_EMAIL||"").trim().toLowerCase(),password=process.env.ADMIN_PASSWORD,name=process.env.ADMIN_NAME||"DealHub Owner";
 if(!email||!password||password.length<14)throw Error("ADMIN_EMAIL and ADMIN_PASSWORD (minimum 14 characters) are required");
 const existing=await prisma.user.findUnique({where:{email}});
 if(existing){
  await prisma.user.update({where:{email},data:{name,role:"OWNER",active:true}});
 }else{
  await prisma.user.create({data:{email,name,passwordHash:await bcrypt.hash(password,12),role:"OWNER",active:true}});
 }
 await prisma.warehouse.upsert({where:{code:"PALLET"},update:{name:"Палетный склад"},create:{code:"PALLET",name:"Палетный склад"}});
 await prisma.warehouse.upsert({where:{code:"RETAIL"},update:{name:"Розничный склад"},create:{code:"RETAIL",name:"Розничный склад"}});
 console.log("DealHub CZ owner and warehouses are ready.");
}
const port=Number(process.env.PORT||3000);
bootstrapOwner().then(()=>app.listen(port,()=>console.log("DealHub CZ API listening on "+port))).catch(e=>{console.error("DealHub CZ startup failed:",e);process.exit(1)});
