let products=[
{id:"PAL-00001",name:"Микс-палета электроники",desc:"Гаджеты, аксессуары и бытовая техника",category:"pallets",condition:"b",kind:"pallet",symbol:"▤",price:"Цена по запросу",tag:"Микс-лот"},
{id:"MIX-00001",name:"Палета Home & Living",desc:"Товары для дома, кухни и интерьера",category:"pallets",condition:"a",kind:"pallet",symbol:"▥",price:"Цена по запросу",tag:"Опт"},
{id:"MIX-00002",name:"Палета Tools & DIY",desc:"Инструменты и оборудование",category:"pallets",condition:"b",kind:"pallet",symbol:"⚒",price:"Цена по запросу",tag:"Микс-лот"},
{id:"SKU-00001",name:"Беспроводные наушники",desc:"Аудио и аксессуары",category:"electronics",condition:"a",kind:"electronics",symbol:"♫",price:"Цена по запросу",tag:"Розница"},
{id:"SKU-00002",name:"Органайзер для дома",desc:"Хранение и организация пространства",category:"home",condition:"new",kind:"home",symbol:"⌂",price:"Цена по запросу",tag:"Розница"},
{id:"SKU-00003",name:"Набор инструментов",desc:"Инструменты для дома и мастерской",category:"tools",condition:"a",kind:"tools",symbol:"⚒",price:"Цена по запросу",tag:"Розница"},
{id:"SKU-00004",name:"Одежда и аксессуары",desc:"Ассортимент fashion",category:"fashion",condition:"b",kind:"fashion",symbol:"♧",price:"Цена по запросу",tag:"Розница"},
{id:"SKU-00005",name:"Игрушки и наборы",desc:"Товары для детей",category:"toys",condition:"new",kind:"toys",symbol:"✿",price:"Цена по запросу",tag:"Розница"}
];
const translations={
ru:{topline:"Палеты, опт и розница в Чехии",search:"Найти товары, палеты, бренды...",account:"Войти",cart:"Корзина",categories:"Все категории",pallets:"Палеты",retail:"Розница",wholesale:"Опт (B2B)",deals:"Акции",about:"О нас",delivery:"Доставка по Чехии и ЕС",heroEyebrow:"DEALHUB CZ · MARKETPLACE",heroTitle:"Палеты, товары<br>и выгодные сделки —<em> всё в одном месте!</em>",heroText:"Оптовые палеты, микс-лоты и отдельные товары. Покупайте для бизнеса или дома.",buyPallets:"Смотреть палеты",buyProducts:"Выбрать товары",point1:"Микс-палеты и целые лоты",point2:"Розничные товары",point3:"Проверка состояния",trust1:"Палеты и микс-лоты",trust1s:"Для бизнеса и перепродажи",trust2:"Розничные товары",trust2s:"Покупка поштучно",trust3:"Логистика",trust3s:"Чехия и Европа",trust4:"Прозрачное состояние",trust4s:"Информация по каждой позиции",categoryTitle:"Категории товаров",allCategories:"Все категории →",catAll:"Все товары",catAllSub:"Палеты и товары",catPallets:"Палеты",catElectronics:"Электроника",catHome:"Дом и быт",catTools:"Инструменты",catFashion:"Одежда",catToys:"Игрушки",catBeauty:"Красота и уход",catSports:"Спорт и отдых",catHousehold:"Бытовая химия",catDeals:"Спецпредложения",palletTitle:"Палеты и оптовые лоты",palletSub:"Подборки для предпринимателей, магазинов и реселлеров.",viewAll:"Смотреть всё →",retailTitle:"Товары поштучно",retailSub:"Отдельные позиции из ассортимента DealHub CZ.",conditionAll:"Любое состояние",conditionNew:"Новое",sortDefault:"Сортировка",sortName:"По названию",demoNote:"Демонстрационный каталог: ассортимент, цены и наличие будут подключены к базе данных после запуска складской системы.",b2bTitle:"Закупаете оптом?<br><em>Работайте напрямую с нами.</em>",b2bText:"Запросите условия для магазинов, реселлеров и корпоративных покупателей.",b2bCta:"Запросить B2B-условия →",b2bStat1:"Целые и микс-палеты",b2bStat2:"Отдельные позиции",b2bStat3:"Потенциал доставки по ЕС",dealsTitle:"Выгодные предложения<br><em>скоро здесь.</em>",dealsText:"Специальные лоты и акции появятся после загрузки реального ассортимента.",footerText:"Палеты, оптовые партии и розничные товары в одном месте.",footerShop:"Покупателям",footerInfo:"Информация",footerContact:"Связаться",contactPlaceholder:"Контактные данные требуют подтверждения.",footerLegal:"Информация о товарах и наличии будет публиковаться после проверки.",cartTitle:"Ваша корзина",cartDemo:"Демо-режим: оформление заказа пока не подключено.",requestCart:"Запросить список по email",added:"Добавлено в список",empty:"Пока нет товаров в этом разделе.",filterEmpty:"По заданным фильтрам ничего не найдено.",removed:"Удалено из списка",emailSubject:"Запрос по товарам DealHub CZ"},
cs:{topline:"Palety, velkoobchod a maloobchod v Česku",search:"Hledat produkty, palety, značky...",account:"Přihlásit",cart:"Košík",categories:"Všechny kategorie",pallets:"Palety",retail:"Maloobchod",wholesale:"Velkoobchod (B2B)",deals:"Akce",about:"O nás",delivery:"Doručení po Česku a EU",heroEyebrow:"DEALHUB CZ · MARKETPLACE",heroTitle:"Palety, zboží<br>a výhodné nabídky —<em> vše na jednom místě!</em>",heroText:"Velkoobchodní palety, mixované loty a jednotlivé produkty. Pro podnikání i domácnost.",buyPallets:"Prohlédnout palety",buyProducts:"Vybrat zboží",point1:"Mixované i celé palety",point2:"Maloobchodní zboží",point3:"Kontrola stavu",trust1:"Palety a mixované loty",trust1s:"Pro firmy a další prodej",trust2:"Maloobchodní zboží",trust2s:"Nákup po kusech",trust3:"Logistika",trust3s:"Česko a Evropa",trust4:"Transparentní stav",trust4s:"Informace ke každé položce",categoryTitle:"Kategorie zboží",allCategories:"Všechny kategorie →",catAll:"Všechno zboží",catAllSub:"Palety a produkty",catPallets:"Palety",catElectronics:"Elektronika",catHome:"Domácnost",catTools:"Nářadí",catFashion:"Oblečení",catToys:"Hračky",catBeauty:"Krása a péče",catSports:"Sport a outdoor",catHousehold:"Domácnost",catDeals:"Speciální nabídky",palletTitle:"Palety a velkoobchodní loty",palletSub:"Výběr pro podnikatele, obchody a prodejce.",viewAll:"Zobrazit vše →",retailTitle:"Zboží po kusech",retailSub:"Jednotlivé položky z nabídky DealHub CZ.",conditionAll:"Jakýkoliv stav",conditionNew:"Nové",sortDefault:"Řazení",sortName:"Podle názvu",demoNote:"Ukázkový katalog: sortiment, ceny a skladová dostupnost budou napojeny na databázi po spuštění skladového systému.",b2bTitle:"Nakupujete ve velkém?<br><em>Jednejte přímo s námi.</em>",b2bText:"Vyžádejte si podmínky pro obchody, prodejce a firemní zákazníky.",b2bCta:"Vyžádat B2B podmínky →",b2bStat1:"Celé a mixované palety",b2bStat2:"Jednotlivé položky",b2bStat3:"Možnost doručení v EU",dealsTitle:"Výhodné nabídky<br><em>již brzy.</em>",dealsText:"Speciální loty a akce zveřejníme po nahrání skutečného sortimentu.",footerText:"Palety, velkoobchodní loty a maloobchodní zboží na jednom místě.",footerShop:"Nakupování",footerInfo:"Informace",footerContact:"Kontakt",contactPlaceholder:"Kontaktní údaje čekají na potvrzení.",footerLegal:"Informace o produktech a dostupnosti zveřejníme po ověření.",cartTitle:"Váš košík",cartDemo:"Demo režim: dokončení objednávky zatím není aktivní.",requestCart:"Odeslat seznam e-mailem",added:"Přidáno do seznamu",empty:"V této kategorii zatím nejsou žádné položky.",filterEmpty:"Nebyly nalezeny žádné položky.",removed:"Odebráno ze seznamu",emailSubject:"Poptávka produktů DealHub CZ"},
en:{topline:"Pallets, wholesale and retail in Czechia",search:"Search products, pallets, brands...",account:"Sign in",cart:"Basket",categories:"All categories",pallets:"Pallets",retail:"Retail",wholesale:"Wholesale (B2B)",deals:"Deals",about:"About",delivery:"Delivery across Czechia and EU",heroEyebrow:"DEALHUB CZ · MARKETPLACE",heroTitle:"Pallets, products<br>and great deals —<em> all in one place!</em>",heroText:"Wholesale pallets, mixed lots and individual products. Shop for business or home.",buyPallets:"Browse pallets",buyProducts:"Shop products",point1:"Mixed and full pallets",point2:"Retail products",point3:"Condition information",trust1:"Pallets and mixed lots",trust1s:"For business and resale",trust2:"Retail products",trust2s:"Buy individual items",trust3:"Logistics",trust3s:"Czechia and Europe",trust4:"Clear condition details",trust4s:"Information for each item",categoryTitle:"Shop by category",allCategories:"All categories →",catAll:"All products",catAllSub:"Pallets and products",catPallets:"Pallets",catElectronics:"Electronics",catHome:"Home & Living",catTools:"Tools",catFashion:"Fashion",catToys:"Toys",catBeauty:"Beauty & Health",catSports:"Sports & Outdoor",catHousehold:"Household",catDeals:"Special Deals",palletTitle:"Pallets and wholesale lots",palletSub:"Curated lots for entrepreneurs, shops and resellers.",viewAll:"View all →",retailTitle:"Individual products",retailSub:"Individual items from the DealHub CZ range.",conditionAll:"Any condition",conditionNew:"New",sortDefault:"Sort by",sortName:"Name",demoNote:"Demo catalogue: real assortment, prices and stock will be connected to the database when warehouse management launches.",b2bTitle:"Buying wholesale?<br><em>Work directly with us.</em>",b2bText:"Request terms for shops, resellers and business buyers.",b2bCta:"Request B2B terms →",b2bStat1:"Full and mixed pallets",b2bStat2:"Individual items",b2bStat3:"EU delivery potential",dealsTitle:"Special offers<br><em>coming soon.</em>",dealsText:"Special lots and promotions will appear after real inventory is added.",footerText:"Pallets, wholesale lots and retail products in one place.",footerShop:"Shopping",footerInfo:"Information",footerContact:"Contact",contactPlaceholder:"Contact details require confirmation.",footerLegal:"Product and availability information will be published after verification.",cartTitle:"Your basket",cartDemo:"Demo mode: checkout is not connected yet.",requestCart:"Request list by email",added:"Added to list",empty:"No items in this section yet.",filterEmpty:"No items match these filters.",removed:"Removed from list",emailSubject:"DealHub CZ product inquiry"}};
let language=localStorage.getItem("dh-language")||"cs";let selectedCategory="all";let cart=[];let catalogMode="demo";
const $=s=>document.querySelector(s);const t=k=>translations[language]?.[k]||translations.ru[k]||k;
function applyLanguage(){document.documentElement.lang=language;document.querySelectorAll("[data-i18n]").forEach(el=>{const val=t(el.dataset.i18n);if(val)el.innerHTML=val});document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));$("#language").value=language;document.title="DealHub CZ — "+(language==="ru"?"Палеты, опт и розница":language==="cs"?"Palety, velkoobchod a maloobchod":"Pallets, wholesale and retail");renderProducts();renderCart()}
function esc(v){return String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;", "\"":"&quot;"}[c]))}
function productCard(p){return `<article class="product-card"><div class="product-image ${p.kind}-image"><span class="visual-symbol">${esc(p.symbol)}</span><span class="product-tag ${p.kind==="pallet"?"orange":""}">${esc(p.tag)}</span></div><div class="product-info"><span class="product-code">${esc(p.id)}</span><h3>${esc(p.name)}</h3><div class="product-desc">${esc(p.desc)}${p.availableQty>0?" · В наличии: "+p.availableQty:""}</div><div class="product-meta"><div><span class="price-label">Стоимость</span><strong class="price-value">${esc(p.price)}</strong></div><button class="product-add" data-add="${esc(p.id)}" aria-label="Add to basket">+</button></div></div></article>`}
function renderProducts(){const term=$("#searchInput").value.trim().toLowerCase();let pallets=products.filter(p=>p.kind==="pallet");if(term)pallets=pallets.filter(p=>(p.name+" "+p.desc+" "+(p.brand||"")+" "+(p.category||"")+" "+p.id).toLowerCase().includes(term));$("#palletGrid").innerHTML=pallets.map(productCard).join()||`<div class="empty-state">${t("empty")}</div>`;let list=products.filter(p=>p.kind!=="pallet"&&(selectedCategory==="all"||selectedCategory===p.category));if(term)list=list.filter(p=>(p.name+" "+p.desc+" "+p.id).toLowerCase().includes(term));const cond=$("#conditionFilter").value;if(cond!=="all")list=list.filter(p=>p.condition===cond);const stock=$("#stockFilter").value;if(stock==="available")list=list.filter(p=>(p.availableQty||0)>0);const max=Number($("#priceMax").value);if($("#priceMax").value!==""&&Number.isFinite(max))list=list.filter(p=>!p.priceMinor||p.priceMinor/100<=max);if($("#sortFilter").value==="name")list.sort((a,b)=>a.name.localeCompare(b.name));if($("#sortFilter").value==="priceAsc")list.sort((a,b)=>(a.priceMinor||0)-(b.priceMinor||0));if($("#sortFilter").value==="priceDesc")list.sort((a,b)=>(b.priceMinor||0)-(a.priceMinor||0));$("#productGrid").innerHTML=list.length?list.map(productCard).join():`<div class="empty-state">${t("filterEmpty")}</div>`}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const found=cart.find(x=>x.id===id);if(found)found.qty++;else cart.push({id,dbId:p.dbId||null,name:p.name,qty:1});renderCart();toast(t("added")+": "+p.name)}
function renderCart(){$("#cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);$("#cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><span><b>${x.name}</b><br><small>${x.id} · ${x.qty}×</small></span><button data-remove="${x.id}">✕</button></div>`).join():`<div class="empty-state">${t("empty")}</div>` ;$("#cartItems").querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{cart=cart.filter(x=>x.id!==b.dataset.remove);renderCart();toast(t("removed"))}))}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(window.dhToastTimer);window.dhToastTimer=setTimeout(()=>el.classList.remove("show"),2200)}
function openCart(){ $("#cartDrawer").classList.add("open");$("#overlay").classList.add("show");$("#cartDrawer").setAttribute("aria-hidden","false")}
function closeCart(){ $("#cartDrawer").classList.remove("open");$("#overlay").classList.remove("show");$("#cartDrawer").setAttribute("aria-hidden","true")}
$("#categoryGrid").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;selectedCategory=b.dataset.category;$("#categoryGrid").querySelectorAll(".category-card").forEach(x=>x.classList.toggle("active",x===b));if(selectedCategory==="pallets"){$("#pallets").scrollIntoView({behavior:"smooth"});return}$("#products").scrollIntoView({behavior:"smooth"});renderProducts()});
$("#searchForm").addEventListener("submit",e=>{e.preventDefault();selectedCategory="all";$("#categoryGrid").querySelectorAll(".category-card").forEach(x=>x.classList.toggle("active",x.dataset.category==="all"));$("#products").scrollIntoView({behavior:"smooth"});renderProducts()});
$("#searchInput").addEventListener("input",renderProducts);$("#conditionFilter").addEventListener("change",renderProducts);$("#sortFilter").addEventListener("change",renderProducts);$("#stockFilter").addEventListener("change",renderProducts);$("#priceMax").addEventListener("input",renderProducts);
$("#language").addEventListener("change",e=>{language=e.target.value;localStorage.setItem("dh-language",language);applyLanguage()});
$("#cartBtn").addEventListener("click",openCart);$("#closeCart").addEventListener("click",closeCart);$("#closeInquiry").addEventListener("click",()=>$("#inquiryDialog").close());$("#cancelInquiry").addEventListener("click",()=>$("#inquiryDialog").close());$("#overlay").addEventListener("click",closeCart);
$("#requestCart").addEventListener("click",()=>{if(!cart.length){toast(t("empty"));return}if(catalogMode==="live"&&cart.every(x=>x.dbId)){prefillInquiry();$("#inquiryDialog").showModal();return}const body=cart.map(x=>x.id+" — "+x.name+" — "+x.qty+" pcs").join("\r\n");location.href="mailto:info@dealhub.cz?subject="+encodeURIComponent(t("emailSubject"))+"&body="+encodeURIComponent(body)});
$("#inquiryForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget),data={name:f.get("name"),email:f.get("email"),phone:f.get("phone"),company:f.get("company"),items:cart.map(x=>({productId:x.dbId,quantity:x.qty}))},btn=$("#inquiryForm button[type=submit]");btn.disabled=true;try{const r=await fetch("/api/inquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}),d=await r.json();if(!r.ok)throw Error(d.error||"Не удалось отправить запрос");$("#inquiryDialog").close();e.currentTarget.reset();cart=[];renderCart();toast(d.message+" №"+d.number)}catch(err){toast(err.message)}finally{btn.disabled=false}});
$("#accountBtn").addEventListener("click",openCustomerAccount);
$("#mobileMenu").addEventListener("click",()=>$("#nav").classList.toggle("mobile-open"));
function closeCategoryMenu(){const menu=$("#categoryMenu");menu.hidden=true;$("#allCategories").setAttribute("aria-expanded","false")}
$("#allCategories").addEventListener("click",()=>{const menu=$("#categoryMenu");menu.hidden=!menu.hidden;$("#allCategories").setAttribute("aria-expanded",String(!menu.hidden))});
$("#closeCategoryMenu").addEventListener("click",closeCategoryMenu);
$("#categoryMenu").addEventListener("click",e=>{const b=e.target.closest("[data-menu-category]");if(!b)return;selectedCategory=b.dataset.menuCategory;$("#categoryGrid").querySelectorAll(".category-card").forEach(x=>x.classList.toggle("active",x.dataset.category===selectedCategory));closeCategoryMenu();if(selectedCategory==="pallets")$("#pallets").scrollIntoView({behavior:"smooth"});else $("#products").scrollIntoView({behavior:"smooth"});renderProducts()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeCategoryMenu()});
$("#year").textContent=new Date().getFullYear();["#palletGrid","#productGrid"].forEach(sel=>$(sel).addEventListener("click",e=>{const btn=e.target.closest("[data-add]");if(btn)addToCart(btn.dataset.add)}));applyLanguage();
async function loadLiveCatalog(){try{const r=await fetch("/api/catalog/products",{headers:{"Accept":"application/json"}});if(!r.ok)throw Error("catalog unavailable");const d=await r.json();products=d.items.map(p=>{const raw=String(p.category||"").toLowerCase(),category=raw.includes("beauty")||raw.includes("health")?"beauty":raw.includes("sport")||raw.includes("outdoor")?"sports":raw.includes("household")?"household":raw.includes("special")||raw.includes("deal")?"deals":raw.includes("elect")?"electronics":raw.includes("home")?"home":raw.includes("tool")?"tools":raw.includes("fashion")||raw.includes("cloth")?"fashion":raw.includes("toy")||raw.includes("kid")?"toys":"all",type=p.type||"RETAIL_SKU",kind=type.includes("PALLET")?"pallet":category==="all"?"electronics":category,condition=String(p.condition||"UNTESTED").toLowerCase();return{id:p.code,dbId:p.id,name:p.title,desc:p.description||p.brand||p.category,brand:p.brand||"",priceMinor:p.priceMinor||0,category:kind==="pallet"?"pallets":category,condition,symbol:kind==="pallet"?"▤":kind==="tools"?"⚒":kind==="home"?"⌂":kind==="fashion"?"♧":kind==="toys"?"✿":"♫",price:p.priceMinor>0?new Intl.NumberFormat(language==="cs"?"cs-CZ":language==="ru"?"ru-RU":"en-IE",{style:"currency",currency:p.currency||"CZK",maximumFractionDigits:0}).format(p.priceMinor/100):"Цена по запросу",tag:type==="PALLET"?"Целая палета":type==="MIXED_PALLET"?"Микс-лот":type==="WHOLESALE_LOT"?"B2B":"Розница",availableQty:p.availableQty||0}});catalogMode="live";$("#demoNote").textContent=products.length?(language==="cs"?"Aktuální katalog DealHub CZ. Dostupnost potvrdíme při objednávce.":language==="en"?"Live DealHub CZ catalogue. Availability is confirmed when you enquire.":"Актуальный каталог DealHub CZ. Наличие подтверждаем при обработке запроса."):(language==="cs"?"Katalog je připraven. Produkty budou zveřejněny po nahrání zásob.":language==="en"?"The catalogue is ready. Products will appear when inventory is added.":"Каталог подключён. Товары появятся после добавления реальных позиций.");renderProducts()}catch(e){catalogMode="demo"}}
loadLiveCatalog();

let currentCustomer=null;
async function customerRequest(path,options={}){
 const response=await fetch(path,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})},...options});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error||"Не удалось выполнить запрос");
 return data;
}
function setAccountView(view){
 $("#accountAuthView").hidden=view==="panel";
 $("#accountPanel").hidden=view!=="panel";
 $$("[data-account-view]").forEach(b=>b.classList.toggle("active",b.dataset.accountView===view));
 $("#accountLoginForm").hidden=view!=="login";
 $("#accountRegisterForm").hidden=view!=="register";
}
function updateAccountButton(){
 const label=$("#accountBtn span");
 if(label)label.textContent=currentCustomer?(currentCustomer.name.split(" ")[0]||currentCustomer.name):t("account");
 $("#accountBtn").setAttribute("aria-label",currentCustomer?("Account: "+currentCustomer.name):"Account");
}
function prefillInquiry(){
 if(!currentCustomer)return;
 const f=$("#inquiryForm");
 for(const [key,value] of Object.entries({name:currentCustomer.name,email:currentCustomer.email,phone:currentCustomer.phone||"",company:currentCustomer.company||""})){
  if(f.elements[key]&&!f.elements[key].value)f.elements[key].value=value;
 }
}
async function loadCustomerOrders(){
 const host=$("#accountOrders");host.innerHTML="<p>Загрузка запросов...</p>";
 try{
  const data=await customerRequest("/api/customer/orders");
  if(!data.items.length){host.innerHTML='<p class="account-privacy">Пока нет запросов. Добавьте товары в корзину и отправьте запрос — он появится здесь.</p>';return}
  host.innerHTML=data.items.map(o=>{
   const date=new Date(o.createdAt).toLocaleDateString(language==="cs"?"cs-CZ":language==="en"?"en-GB":"ru-RU");
   const lines=o.lines.map(line=>esc(line.product.title)+" × "+line.quantity).join(", ");
   const amount=new Intl.NumberFormat(language==="cs"?"cs-CZ":language==="en"?"en-GB":"ru-RU",{style:"currency",currency:o.currency||"CZK",maximumFractionDigits:0}).format((o.totalMinor||0)/100);
   return '<article class="account-order"><div class="account-order-top"><span>'+esc(o.number)+'</span><span>'+esc(o.status)+'</span></div><small>'+date+' · '+amount+'</small><div class="account-order-lines">'+lines+'</div></article>';
  }).join("");
 }catch(e){host.textContent=e.message}
}
function showCustomerPanel(){
 setAccountView("panel");
 $("#accountCustomerName").textContent=currentCustomer.name;
 $("#accountCustomerEmail").textContent=currentCustomer.email;
 updateAccountButton();
 loadCustomerOrders();
}
function openCustomerAccount(){
 if(currentCustomer)showCustomerPanel();
 else setAccountView("login");
 $("#accountLoginError").textContent="";
 $("#accountRegisterError").textContent="";
 $("#accountDialog").showModal();
}
async function loadCustomerSession(){
 try{const data=await customerRequest("/api/customer/me");currentCustomer=data.customer;updateAccountButton()}
 catch(e){currentCustomer=null;updateAccountButton()}
}
$$("[data-account-view]").forEach(b=>b.addEventListener("click",()=>setAccountView(b.dataset.accountView)));
$("#closeAccount").addEventListener("click",()=>$("#accountDialog").close());
$("#accountLoginForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type="submit"]'),data=Object.fromEntries(new FormData(form).entries());
 $("#accountLoginError").textContent="";button.disabled=true;
 try{const result=await customerRequest("/api/customer/login",{method:"POST",body:JSON.stringify(data)});currentCustomer=result.customer;showCustomerPanel()}
 catch(error){$("#accountLoginError").textContent=error.message}
 finally{button.disabled=false}
});
$("#accountRegisterForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type="submit"]'),data=Object.fromEntries(new FormData(form).entries());
 $("#accountRegisterError").textContent="";button.disabled=true;
 try{const result=await customerRequest("/api/customer/register",{method:"POST",body:JSON.stringify(data)});currentCustomer=result.customer;showCustomerPanel();form.reset()}
 catch(error){$("#accountRegisterError").textContent=error.message}
 finally{button.disabled=false}
});
$("#customerLogout").addEventListener("click",async()=>{
 try{await customerRequest("/api/customer/logout",{method:"POST"});currentCustomer=null;updateAccountButton();setAccountView("login");$("#accountDialog").close();toast("Вы вышли из аккаунта")}
 catch(error){toast(error.message)}
});
loadCustomerSession();
