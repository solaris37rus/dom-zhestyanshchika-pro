'use strict';
const q=s=>document.querySelector(s);
const field=q('#catalog-search'), section=q('#catalog-section'), group=q('#catalog-group'), grid=q('#full-products'), status=q('#full-status'), more=q('#more'), branch=q('#catalog-branch');
const original='https://xn----8sbkfenolmf1bm6gwd.xn--p1ai';
const safe=v=>{try{const u=new URL(v); return u.origin===original?u.href:''}catch{return ''}};
const params=new URLSearchParams(location.search);
const edition="batch";
let inventory=[], structure={categories:{},groups:[]}, limit=24;
const cartKey='dom-zhestyanshchika-cart-v1', cart=new Map();
const money=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2,minimumFractionDigits:0});
const asPrice=v=>{const s=String(v||'').trim();if(!/^\d[\d\s]*(?:[.,]\d{1,2})?\s*₽$/.test(s))return 0;const n=Number(s.replace(/[\s₽]/g,'').replace(',','.'));return Number.isFinite(n)&&n>0&&n<1e8?n:0};
function readCart(){
 const known=new Set(inventory.filter(p=>asPrice(p.price)).map(p=>p.url));
 try{const rows=JSON.parse(localStorage.getItem(cartKey)||'[]');if(Array.isArray(rows))for(const r of rows)if(Array.isArray(r)&&known.has(r[0])&&Number.isInteger(r[1])&&r[1]>0&&r[1]<=99)cart.set(r[0],r[1])}catch{}
}
function changeCart(url,n){
 if(n===0)cart.delete(url);else cart.set(url,Math.max(1,Math.min(99,n)));
 try{localStorage.setItem(cartKey,JSON.stringify([...cart]))}catch{}
 paintCart();
}
function cartButton(label,cls){const b=el('button',cls,label);b.type='button';return b}
function paintCart(){
 const list=q('#cart-items'), totalEl=q('#cart-total'), mail=q('#cart-email'), rows=[];
 let total=0,count=0;
 list.replaceChildren();
 for(const [url,n] of cart){
  const p=inventory.find(x=>x.url===url);
  if(!p||!asPrice(p.price))continue;
  const cost=asPrice(p.price)*n; total+=cost;count+=n;
  rows.push(p.name+' — '+n+' шт. × '+money.format(asPrice(p.price))+' = '+money.format(cost));
  const item=el('li','cart-item'), ctl=el('div','cart-qty');
  const minus=cartButton('−','qty-control'), plus=cartButton('+','qty-control'), del=cartButton('Убрать','qty-remove');
  minus.setAttribute('aria-label','Уменьшить количество: '+p.name); minus.disabled=n===1;
  plus.setAttribute('aria-label','Увеличить количество: '+p.name); plus.disabled=n===99;
  del.setAttribute('aria-label','Убрать из корзины: '+p.name);
  minus.addEventListener('click',()=>changeCart(url,n-1));plus.addEventListener('click',()=>changeCart(url,n+1));del.addEventListener('click',()=>changeCart(url,0));
  ctl.append(minus,el('span','',String(n)),plus,del);
  item.append(el('strong','',p.name),el('span','cart-line-price',money.format(cost)),ctl);
  list.append(item);
 }
 q('#cart-count').textContent=count;
 for(const b of grid.querySelectorAll('.add-cart')){const qty=cart.get(b.dataset.product)||0;b.textContent=qty?'В корзине · '+qty:'В корзину'}
 totalEl.textContent=count?'Итого по каталогу: '+money.format(total):'Корзина пока пуста';
 mail.hidden=!count;
 if(count){const body=['Здравствуйте! Прошу уточнить наличие и стоимость:','',...rows,'','Итого по каталогу: '+money.format(total)].join('\r\n');mail.href='mailto:dom-zhestyanshchika@mail.ru?subject='+encodeURIComponent('Запрос по корзине')+'&body='+encodeURIComponent(body)}else mail.removeAttribute('href');
}
q('#cart-open').addEventListener('click',()=>{q('#cart-feedback').hidden=true;q('#store-cart').showModal()});

const fold=s=>(s||'').toLowerCase().replace(/ё/g,'е').replace(/([0-9])\s*[xх×]\s*([0-9])/g,'$1 $2').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const option=(key,value)=>new Option(value,key);
function el(tag,cl,txt){const e=document.createElement(tag); if(cl)e.className=cl; if(txt)e.textContent=txt; return e}
function anchor(to,text,cl){const a=el('a',cl,text);a.href=to;return a}
function card(p){
 const c=el('article','full-card'), media=el('div','full-media');
 const photo=safe(p.image)||(/^configurator\/products\/[A-Za-z0-9]+\.webp$/.test(p.image||'')?p.image:null);
 if(photo){const img=el('img');img.loading='lazy';img.decoding='async';img.alt=p.name;img.src=photo; img.addEventListener('error',()=>{img.remove();media.append(el('span','img-label','Фото на оригинальном сайте'))},{once:true});media.append(img)}
 else media.append(el('span','img-label','Фото на оригинальном сайте'));
 c.append(media,el('p','eyebrow',p.group+(p.kind==='family'?' · НА ЗАКАЗ':'')),el('h2','',p.name),el('p','cost',p.price||'По запросу'));
 const actions=el('div','card-actions');
 const url=edition==='fast'?'./modes/fast.html?product='+encodeURIComponent(p.name):edition==='wizard'&&p.model?'./configurator/?product='+encodeURIComponent(p.model):edition==='batch'?'./modes/list.html?product='+encodeURIComponent(p.name):'./order.html';
 if(asPrice(p.price)){
  const add=cartButton('В корзину','button primary add-cart'); add.dataset.product=p.url;
  add.addEventListener('click',()=>{
   const n=cart.get(p.url)||0;
   if(n<99)changeCart(p.url,n+1);
   const feedback=q('#cart-feedback');feedback.hidden=false;feedback.textContent=n<99?'В корзине: '+p.name+' · '+(n+1)+' шт.':'В этой позиции уже 99 штук.';
  });
  const n=cart.get(p.url)||0;if(n)add.textContent='В корзине · '+n;
  actions.append(add);
 }else actions.append(anchor(url,'Настроить','button primary'));
 if(p.geometryFamily) actions.append(anchor('./product-3d.html?id='+inventory.indexOf(p),'Смотреть в 3D','button outline'));
 const source=safe(p.url); if(source)actions.append(anchor(source,'Оригинал','small-link'));
 c.append(actions);return c;
}
function groups(){
 const selected=group.value;
 group.replaceChildren(option('','Все подразделы'));
 const coll=structure.groups.filter(g=>g.section&&(!section.value||g.section===section.value)&&g.path.split('/').filter(Boolean).length>2);
 for(const g of coll)group.add(option(g.path,g.name+(section.value?'':' · '+structure.categories[g.section])));
 if([...group.options].some(o=>o.value===selected))group.value=selected;
}
function render(){
 const terms=fold(field.value).split(/\s+/).filter(Boolean);
 const result=inventory.filter(p=>(!section.value||p.categoryId===section.value)&&(!group.value||p.parent.startsWith(group.value))&&terms.every(t=>fold(p.name+' '+p.group+' '+p.category).includes(t)));
 const children=structure.groups.filter(g=>section.value&&g.section===section.value&&g.path.split('/').filter(Boolean).length===3);
 branch.replaceChildren();
 if(children.length&&!group.value&&!terms.length){const tag=el('nav','full-branches');tag.setAttribute('aria-label','Подразделы');for(const g of children){const b=el('button','chip',g.name);b.type='button';b.addEventListener('click',()=>{group.value=g.path;limit=24;render()});tag.append(b)}branch.append(tag)}
 status.textContent=result.length ? 'Показано '+Math.min(limit,result.length)+' из '+result.length+' товаров' : 'Товары не найдены. Проверьте другой подраздел или откройте его на оригинальном сайте.';
 grid.replaceChildren(...result.slice(0,limit).map(card));more.hidden=result.length<=limit;
 if(!result.length&&group.value){const g=structure.groups.find(g=>g.path===group.value);if(g&&safe(g.url))branch.append(anchor(g.url,'Открыть подраздел на оригинальном сайте','button outline'))}
}
async function init(){
 try{
  const c=await Promise.all(['inventory.json','sections.json'].map(async a=>{const r=await fetch(a);if(!r.ok)throw Error(a);return r.json()}));
  [inventory,structure]=c;
  for(const [key,name] of Object.entries(structure.categories))section.add(option(key,name));
  if(Object.hasOwn(structure.categories,params.get('section')))section.value=params.get('section');
  if(params.get('q'))field.value=params.get('q').slice(0,150);
  readCart(); paintCart(); groups(); render();
 }catch{status.textContent='Не удалось загрузить каталог. Ниже есть ссылка на оригинал.'}
}
section.addEventListener('change',()=>{group.value='';groups();limit=24;render()});
group.addEventListener('change',()=>{limit=24;render()});
field.addEventListener('input',()=>{limit=24;render()});
more.addEventListener('click',()=>{limit+=24;render()});
init();
