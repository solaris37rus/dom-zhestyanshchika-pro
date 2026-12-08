import {paints, meshFor, defaultValues} from './workbench-mesh.mjs?v=project-20261208-12';
import {createViewer} from './viewer.mjs?v=project-20261208-12';

const $ = id => document.getElementById(id);
const $$ = query => [...document.querySelectorAll(query)];
const mode = document.body.dataset.edition;
const build=document.querySelector('meta[name=build]').content;
const studio=mode==='wizard', project=mode==='batch', drawing=mode==='drawing';
const query=new URLSearchParams(location.search);
const fromCatalog=location.pathname.endsWith('/catalog.html');
const cartKey='dom-zhestyanshchika-cart-v1', projectKey='dom-zhestyanshchika-project-v2';
const money = new Intl.NumberFormat('ru',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2});
const fmt = new Intl.NumberFormat('ru',{maximumFractionDigits:2});
const modelStep=['Модель',['selection'],'К размерам'];
const sizeStep=['Размеры',['dimension-block'],'К покрытию'];
const finishStep=['Покрытие',['finish-block'],'К сводке'];
const reviewStep=['Сводка',['review-block']];
const flows={
  fast:[['Модель',['selection'],'К параметрам'],['Размеры и покрытие',['dimension-block','finish-block'],'Проверить заказ'],['Заказ',['review-block']]],
  wizard:[modelStep,sizeStep,finishStep,reviewStep],
  batch:[['Модель',['selection'],'Подтвердить'],['Размеры и покрытие',['dimension-block','finish-block'],'Подтвердить'],['Допы',['addons-block'],'Подтвердить']],
  drawing:[modelStep,sizeStep,['Покрытие',['finish-block'],'К эскизу'],['Эскиз',['attachments'],'К черновику'],['Черновик',['review-block']]],
};
const flow=flows[mode];
const canAddOptions=product=>project&&['smoke','smokeMesh','smokeGrille','smokeTrim'].includes(product?.model);
const lastStep=()=>project&&!canAddOptions(state?.p)?flow.length-2:flow.length-1;
const addonTitles={mesh:'Сетка',screen:'Экран',outlet:'Выпуск для дыма'};
const stepPanels=[...new Set(flow.flatMap(([,panels])=>panels))];
const previewButtons=$$('[data-view]');
let inventory, structure, edition, photos, viewer, products, state, attachment, attachmentURL, renderFrame;
let step=0, furthestStep=0, compareZinc=false, showAll=fromCatalog||query.has('q')||query.has('section'), limit=24, editing=null;
let rows=[], basket=new Map(), draft='', lastMeshKey='';
const priceOf=p=>{
  const raw=String(p?.price??'');
  return p?.kind==='sku'&&/^\d[\d\s]*(?:[.,]\d{1,2})?\s*₽$/.test(raw)?Number(raw.replace(/[\s₽]/g,'').replace(',','.')):0;
};
const element=(tag,text,cls)=>{
  const result=document.createElement(tag);
  if(text)result.textContent=text;
  if(cls)result.className=cls;
  return result;
};
function button(text,action,cls) {
  const b=element('button',text,cls);
  b.type='button';
  b.addEventListener('click',action);
  return b;
}
function link(text,href) {
  const a=element('a',text);
  a.href=href;return a;
}
function storage(key,value) {
  try{
    if(value===undefined)return JSON.parse(localStorage.getItem(key)??'null');
    localStorage.setItem(key,JSON.stringify(value));
  }catch{return null;}
}
const fold=text=>String(text??'').toLowerCase().replace(/ё/g,'е').replace(/(\d)\s*[×xх]\s*(\d)/g,'$1 $2').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const balance=fields=>fields.every(f=>fits(f,state.values[f.key]));
const amount=s=>!hasOptionalAddons(s)&&priceOf(s.p)&&s.finish===s.p.finish&&(s.thickness===null||s.thickness===s.p.sheet)&&s.p.fields.every(f=>s.values[f.key]===f.value)?priceOf(s.p)*s.qty:0;
function photosFor(product) {
  const result=(photos[product.productKey]??[]).map(photo=>({...photo,src:'photos/'+photo.file+'?v='+build}));
  if(result.length||product.kind!=='sku')return result;
  return (photos['type-'+product.model]??[]).filter(photo=>photo.catalogTitle).map(photo=>
    ({...photo,example:true,src:'photos/'+photo.file+'?v='+build}));
}
function initPhotoFilters() {
  const ns='http://www.w3.org/2000/svg';
  const node=(tag,attrs)=>{
    const item=document.createElementNS(ns,tag);
    for(const [name,value] of Object.entries(attrs))item.setAttribute(name,value);
    return item;
  };
  const negative=(raw,level,i)=>{
    if(i===0||i===8)return level;
    const strength=[0,.34,.62,.84,1,.95,.72,.34,0][i];
    return Math.max(0,Math.min(1,level+(raw-.5)*strength*.76));
  };
  const grayValues=[0,.085,.21,.32,.47,.61,.76,.90,1];
  for(const [finish,[,color]] of Object.entries(paints)){
    if(finish.endsWith('Photo'))continue;
    const filter=node('filter',{id:'photo-finish-'+finish,'color-interpolation-filters':'sRGB'});
    filter.append(node('feColorMatrix',{type:'saturate',values:0}));
    const transfer=node('feComponentTransfer',{});
    for(const [i,channel] of ['R','G','B'].entries()){
      const raw=parseInt(color.slice(1+i*2,3+i*2),16)/255;
      const table=grayValues.map((level,index)=>negative(raw,level,index).toFixed(3));
      transfer.append(node('feFunc'+channel,{type:'table',tableValues:table.join(' ')}));
    }
    filter.append(transfer);
    $('photo-filters').append(filter);
  }
}
function photoFinish(frame, finish) {
  const known=paints[finish]&&!finish.endsWith('Photo');
  frame.dataset.photoFinish=known?finish:'';
  frame.style.setProperty('--photo-filter',known?'url(#photo-finish-'+finish+')':'none');
}
function photoFrame(entry, name, finish='') {
  const frame=element('span','','catalog-photo');
  frame.dataset.photoStyle=entry.style??'original';
  const picture=element('img');
  picture.src=entry.src;picture.alt=(entry.catalogTitle?'Пример исполнения · ':'Фото · ')+name;picture.loading='lazy';
  frame.append(picture);
  photoFinish(frame,finish);
  return frame;
}
const notation=(value,unit)=>fmt.format(value)+(unit==='°'?'°':' '+unit);
const line=s=>s.p.fields.filter(f=>Number.isFinite(s.values[f.key])).map(f=>notation(s.values[f.key],f.unit)).slice(0,3).join(' · ');
function effectiveAddons(s) {
  if(!canAddOptions(s.p))return null;
  const {mesh,screen,outlet}=s.addons;
  return {mesh,screen:screen||outlet,outlet};
}
function hasOptionalAddons(s) {
  const addons=effectiveAddons(s);
  return Boolean(addons&&(addons.screen||addons.outlet||addons.mesh!==(s.p.model==='smokeMesh')));
}
function addonLabels(s) {
  const addons=effectiveAddons(s);
  return addons?Object.entries(addons).filter(([,selected])=>selected).map(([key])=>addonTitles[key]):[];
}
const breakdown=s=>[
  s.p.name, 'Позиция '+s.p.productKey,
  ...(s.p.material?['Материал по карточке — '+s.p.material]:[]),
  ...s.p.fields.filter(f=>Number.isFinite(s.values[f.key])).map(f=>f.label+' — '+notation(s.values[f.key],f.unit)),
  ...(!s.p.spec?.supply?['Покрытие — '+(paints[s.finish]?.[0]??s.finish)]:[]),
  ...((s.p.activeThickness||s.p.sheet)?['Толщина — '+(s.thickness||s.p.sheet?notation(s.thickness||s.p.sheet,'мм'):'по спецификации')]:[]),
  ...addonLabels(s).map(label=>'Допы — '+label),
  'Количество — '+s.qty+' шт.',
  amount(s)?'Сумма по каталогу — '+money.format(amount(s)):'Стоимость — по запросу'
];
function download(text,name,mime='text/plain;charset=utf-8') {
  const url=URL.createObjectURL(new Blob([text],{type:mime}));
  const a=link('',url);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function newState(p) {return {p,values:defaultValues(p),finish:p.finish,thickness:null,qty:1,addons:{mesh:p.model==='smokeMesh',screen:false,outlet:false}};}
function cleanState(row) {
  const p=products.get(row?.productKey);
  if(!p)return null;
  const s=newState(p);
  for(const f of p.fields){
    const n=row.values?.[f.key];
    if(fits(f,n))s.values[f.key]=n;
  }
  if(Object.hasOwn(paints,row.finish))s.finish=row.finish;
  if(p.activeThickness&&[.45,.5,.7,1].includes(row.thickness))s.thickness=row.thickness;
  if(Number.isInteger(row.qty)&&row.qty>0&&row.qty<=99)s.qty=row.qty;
  if(canAddOptions(p))for(const key of Object.keys(s.addons)){
    if(typeof row.addons?.[key]==='boolean')s.addons[key]=row.addons[key];
  }
  return s;
}
function record(s) {
  return {productKey:s.p.productKey,values:{...s.values},finish:s.finish,thickness:s.thickness,qty:s.qty,
    ...(canAddOptions(s.p)?{addons:{...s.addons}}:{})};
}
function fits(f,value) {
  return Number.isFinite(value)&&value>=f.min&&value<=f.max&&(!f.options||f.options.includes(value))&&
    (f.step===1?Number.isInteger(value):Math.abs((value-f.min)/f.step-Math.round((value-f.min)/f.step))<1e-6);
}
function clearInvalid() {
  $$('.fields [aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
  $('validation').hidden=true;
}
function validForAction() {return balance(state.p.fields)&&$('settings').querySelector('[aria-invalid="true"]')===null;}
function refresh() {
  paintRecap();
  scheduleMesh();
}
function select(p,next=null) {
  if(!p)return;
  editing=next;
  compareZinc=false;
  state=next!==null&&rows[next]?.productKey===p.productKey?cleanState(rows[next]):newState(p);
  if(!state)return;
  clearInvalid();
  paintInputs();paintTiles();paintRecap();
  scheduleMesh();
  if(project)return;
  const url=new URL(location.href);
  for(const key of ['product','model','id'])url.searchParams.delete(key);
  url.searchParams.set('product',p.productKey);
  history.replaceState(null,'',url);
}
function readInitial() {
  const key=query.get('product')??query.get('model');
  const idx=query.has('id')?Number(query.get('id')):-1;
  return products.get(key)||products.get('type-'+key)||inventory.find(p=>fold(p.name)===fold(key)&&key)||inventory[idx]||products.get(edition.priorities[0]);
}
function makeTile(p) {
  const card=element('article','','product');
  card.dataset.key=p.productKey;
  card.dataset.active=String(p===state.p);
  const b=button('',()=>{
    if(p===state.p)return;
    furthestStep=0;
    select(p,project?editing:null);
    setStep(0);
    $('models').querySelector('[data-select="'+p.productKey+'"]')?.focus({preventScroll:true});
  },'tile');
  b.setAttribute('aria-pressed',String(p===state.p));b.dataset.select=p.productKey;
  const owner=photosFor(p)[0];
  if(owner){
    b.append(photoFrame(owner,owner.catalogTitle??p.name,owner.example?p.finish:''));
  }else if(p.illustration){
    const image=element('img');
    image.alt='Иллюстрация формы';
    image.src=p.illustration+'?v='+build;
    image.loading='lazy';
    b.append(image);
  }
  const title=element('strong',fromCatalog&&p.kind==='family'&&owner?.catalogTitle?owner.catalogTitle:p.name);
  b.append(title);
  if(owner?.catalogTitle)b.append(element('small',owner.example?'Визуализация покрытия · '+(paints[p.finish]?.[0]??p.finish):owner.label,'photo-caption'));
  if(p.detail)b.append(element('small',p.detail,'tile-detail'));
  if(showAll)b.append(element('small',priceOf(p)?money.format(priceOf(p)):p.kind==='sku'?'Цена по запросу':'Изготовление'));
  card.append(b);
  if(!project&&priceOf(p)){
    const n=basket.get(p.url)||0;
    const add=button(n?'В корзине · '+n:'В корзину',()=>addToCart(p,1),'quick-add');
    add.dataset.cartKey=p.productKey;
    card.append(add);
  }
  return card;
}
function configureGroups() {
  const cat=$('category').value;
  const groups=structure.groups.filter(g=>g.section&&(!cat||g.section===cat)&&g.path.split('/').filter(Boolean).length>2);
  $('group').replaceChildren(new Option('Все подразделы',''),...groups.map(g=>new Option(g.name,g.path)));
  if(query.has('group')&&groups.some(g=>g.path===query.get('group')))$('group').value=query.get('group');
}
function paintTiles() {
  const filter=$('search').value;
  const terms=fold(filter).split(' ').filter(Boolean);
  const cat=$('category').value, group=$('group').value;
  const all=inventory.filter(p=>(!cat||p.categoryId===cat)&&(!group||p.parent.startsWith(group))&&terms.every(t=>fold([p.name,p.productKey,p.category,p.group].join(' ')).includes(t)));
  const quick=edition.priorities.map(key=>products.get(key)).filter(Boolean);
  if(state&&!quick.includes(state.p))quick.push(state.p);
  // Show photographed forms before exact SKU variants, including in a filtered catalog.
  if(fromCatalog)all.sort((a,b)=>Number(b.kind==='family'&&photos[b.productKey]?.length>0)-Number(a.kind==='family'&&photos[a.productKey]?.length>0));
  const list=showAll?all.slice(0,limit):quick;
  $('filters').hidden=!showAll;$('result-count').hidden=!showAll;
  $('result-count').textContent=all.length?'Показано '+list.length+' из '+all.length:'Изделия по этим условиям не найдены.';
  $('workbench').dataset.filtered=showAll;
  $('all-models').textContent=showAll?'Быстрый выбор':'Все изделия';
  $('models').replaceChildren(...list.map(makeTile));
  $('more').hidden=!showAll||all.length<=limit;
}
function markPresets() {
  for(const b of $('presets').querySelectorAll('button')){
    const key=state.values.width+'x'+state.values.depth;
    const active=b.dataset.dim==='custom'?
      ![...$('presets').querySelectorAll('button')].some(control=>control.dataset.dim===key):b.dataset.dim===key;
    b.setAttribute('aria-pressed',String(active));
  }
}
function paintInputs() {
  const p=state.p;
  const hasSeat=p.fields.some(f=>f.key==='width')&&p.fields.some(f=>f.key==='depth')&&/^smoke|^post/.test(p.model);
  $('dimension-tip').textContent=p.model==='postTrim'?'На фото три нащельника. Вариант с пятью требует согласования.':hasSeat?'Измерьте посадочное место под изделием. Свес крыши задаётся отдельно.':'Укажите размеры, подписанные у каждого поля.';
  $('dimensions').replaceChildren(...p.fields.map(f=>{
    const input=element(f.options?'select':'input');
    input.id='param-'+f.key; input.required=true;
    if(f.options){
      input.append(...f.options.map(value=>new Option(value===5?'5 · на согласование':String(value),value)));
    }else{
      input.type='number';input.min=f.min;input.max=f.max;input.step=f.step;
      input.inputMode=f.step===1?'numeric':'decimal';
    }
    input.value=state.values[f.key];
    const label=element('label');
    const range=element('small',f.options?'Количество, шт.':fmt.format(f.min)+'–'+notation(f.max,f.unit));
    range.id='range-'+f.key;
    input.setAttribute('aria-describedby',range.id);
    label.append(element('span',f.label),input,range);
    input.addEventListener('input',()=>{
      const value=f.options?Number(input.value):input.valueAsNumber;
      if(!fits(f,value)){invalid(input,'Проверьте поле «'+f.label+'» и допустимый диапазон.');return;}
      input.removeAttribute('aria-invalid');
      state.values[f.key]=value;
      if(!$('settings').querySelector('[aria-invalid="true"]'))$('validation').hidden=true;
      markPresets();refresh();
    });
    return label;
  }));
  $('presets').replaceChildren(...(hasSeat?[[390,390],[520,390],[520,520],[650,390],[650,520]]:[]).map(([a,b])=>{
    const control=button(a+' × '+b,()=>{
      for(const [key,value] of [['width',a],['depth',b]]){
        state.values[key]=value;
        $('param-'+key).value=value;
        $('param-'+key).removeAttribute('aria-invalid');
      }
      if(!$('settings').querySelector('[aria-invalid="true"]'))$('validation').hidden=true;
      markPresets();refresh();
    });
    control.dataset.dim=a+'x'+b;
    return control;
  }));
  if(hasSeat){
    const custom=button('Другой размер',()=>{
      const width=$('param-width');
      width.focus();width.select();
    });
    custom.dataset.dim='custom';
    $('presets').append(custom);
  }
  markPresets();
  const colors=p.spec?.supply?[p.finish]:['zinc','7024','8017','9003','3005','6005','5005','8007','9005','7016','rr32','stainless'];
  if(p.finish.endsWith('Photo'))colors.unshift(p.finish);
  $('finishes').replaceChildren(...colors.map(id=>{
    const [title,color]=paints[id]??[id,'#a9aca8'];
    const b=button('',()=>{state.finish=id;compareZinc=false;paintColor();refresh();});
    b.title=title;b.setAttribute('aria-label',title);b.dataset.finish=id;b.style.setProperty('--swatch',color);
    return b;
  }));
  $('thickness-field').hidden=!p.activeThickness;
  $('thickness').value=state.thickness??'';
  $('qty').value=state.qty;
  paintColor();
}
function paintColor() {
  for(const b of $('finishes').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.finish===state.finish));
  if(studio){
    $('compare-zinc').hidden=state.finish==='zinc'||Boolean(state.p.spec?.supply);
    $('compare-zinc').textContent=compareZinc?'Вернуть выбранное покрытие':'Сравнить с оцинковкой';
    $('compare-zinc').setAttribute('aria-pressed',String(compareZinc));
    $('compare-label').hidden=!compareZinc;
  }
  $('finish-name').textContent=state.p.spec?.supply?'Исполнение по спецификации':(paints[state.finish]?.[0]??state.finish)+' · цвет на экране ориентировочный';
}
function invalid(input,message) {
  input.setAttribute('aria-invalid','true');
  $('validation').textContent=message;
  $('validation').hidden=false;
  paintRecap();
}
function paintRecap() {
  const s=state,p=s.p;
  $('preview').dataset.productKey=p.productKey;
  $('product-name').textContent=p.name;
  $('product-detail').textContent=p.detail??'';
  $('product-detail').hidden=!p.detail;
  $('product-meta').textContent=p.category+' · '+(p.kind==='sku'?p.productKey+(p.makerArticle?' · арт. '+p.makerArticle:''):'Форма на заказ');
  const props=p.fields.map(f=>[f.label,notation(s.values[f.key],f.unit)]);
  if(p.material)props.push(['Материал по карточке',p.material]);
  if(!p.spec?.supply)props.push(['Покрытие',paints[s.finish]?.[0]??s.finish]);
  if(p.activeThickness||p.sheet)props.push(['Толщина',s.thickness||p.sheet?notation(s.thickness||p.sheet,'мм'):'По спецификации']);
  props.push(['Количество',s.qty+' шт.']);
  const extras=addonLabels(s);
  if(extras.length)props.push(['Допы',extras.join(' · ')]);
  $('summary').replaceChildren(...props.flatMap(([label,value])=>{
    const name=element('dt',label), item=element('dd',value);
    if(!project)return [name,item];
    const group=element('div','','summary-field');
    group.append(name,item);return [group];
  }));
  const available=photosFor(p);
  if($('photos').dataset.for!==p.productKey){
    $('photos').dataset.for=p.productKey;
    $('photos').replaceChildren(...available.map(entry=>{
      const a=link('',entry.src);
      a.target='_blank';a.rel='noopener';
      a.title='Открыть исходное фото формы';
      a.append(photoFrame(entry,entry.catalogTitle??p.name));
      a.append(element('small',entry.label,'photo-caption'));
      return a;
    }));
    $('photos').hidden=!available.length;
    const ref=[];
    if(p.sourceLink)ref.push(link(p.kind==='sku'?'Оригинальная карточка':'Раздел оригинального каталога',p.sourceLink));
    if(p.refs?.[0])ref.push(link(['product-photo','photo-of-family','unverified-photo'].includes(p.imageMatch)?'Референс формы':p.referenceClass||'Референс формы',p.refs[0]));
    $('source-links').replaceChildren(...ref);
  }
  const repaint=p.kind==='sku'||s.finish!==p.finish;
  for(const [i,a] of [...$('photos').children].entries()){
    const entry=available[i];
    const finish=entry.catalogTitle&&repaint?s.finish:'';
    photoFinish(a.firstElementChild,finish);
    a.lastElementChild.textContent=paints[finish]&&!finish.endsWith('Photo')
      ?'Визуализация покрытия · '+paints[finish][0]:entry.label;
  }
  const valid=validForAction();
  const total=valid?amount(s):0;
  $('price-info').textContent=!valid?'Проверьте введённые значения':total?'По каталогу · '+money.format(total):'Стоимость по запросу';
  if(project){
    $('preview-values').textContent=[line(s),!p.spec?.supply&&paints[s.finish]?.[0],...extras].filter(Boolean).join(' · ');
    paintProjectAddons();
    $('next').disabled=step>0&&!valid;
  }else{
    const request=$('request');
    request.textContent=drawing?'Собрать черновик':total?'В корзину':'Запросить расчёт';
    request.hidden=step!==lastStep();
    request.disabled=!valid;
    $('next').disabled=!valid;
  }
  if(drawing)paintDrawingStatus();
}
function scheduleMesh() {
  cancelAnimationFrame(renderFrame);
  renderFrame=requestAnimationFrame(()=>{
    const s=state;
    const finish=compareZinc?'zinc':s.finish;
    const addons=effectiveAddons(s);
    const signature=JSON.stringify([s.p.productKey,s.values,finish,s.thickness,addons]);
    if(signature===lastMeshKey)return;
    lastMeshKey=signature;
    const geometry=meshFor(s.p,s.values,finish,s.thickness??s.p.sheet,addons);
    viewer.show(geometry,s.p);
    if(project){
      const roles=new Set(geometry?.parts.map(part=>part.role));
      $('stage').dataset.meshHasNet=String(roles.has('mesh'));
      $('stage').dataset.meshHasScreen=String(roles.has('screen'));
      $('stage').dataset.meshHasOutlet=String(roles.has('outlet')&&roles.has('outletCap'));
    }
    $('stage').dataset.meshKey=s.p.productKey;
    $('stage').dataset.finish=finish;
  });
}
function setStep(value,focus=false) {
  step=value;
  furthestStep=Math.max(furthestStep,step);
  const [label,panels,next]=flow[step];
  $('workbench').dataset.step=step;
  const stepCount=lastStep()+1;
  $('flow-progress').textContent='Шаг '+(step+1)+' из '+stepCount+' · '+label;
  if(project)$('steps').style.setProperty('--step-count',stepCount);
  for(const id of stepPanels)$(id).hidden=!panels.includes(id);
  $('back').hidden=step===0;
  $('next').hidden=!project&&step===lastStep();
  $('next').textContent=next??'';
  for(const [i,b] of [...$('steps').children].entries()){
    if(i===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    b.hidden=i>=stepCount;
    b.disabled=i>furthestStep;
  }
  if(compareZinc&&!panels.includes('finish-block')){
    compareZinc=false;paintColor();scheduleMesh();
  }
  if(state)paintRecap();
  if(focus)$('flow-progress').focus();
}
function paintProjectAddons(){
  const addons=effectiveAddons(state);
  if(!addons)return;
  for(const [key,checked] of Object.entries(addons))$('addon-'+key).checked=checked;
  $('addon-screen').disabled=addons.outlet;
  $('addon-screen-help').textContent=addons.outlet?'Экран обязателен для выпуска дыма.':'Цветной упор на кирпичную кладку. Вид снизу.';
  $('outlet-scheme').hidden=!addons.outlet;
}
function paintProject() {
  if(!project)return;
  const current=rows.map(cleanState);
  const total=current.reduce((sum,s)=>sum+amount(s),0);
  $('project-send').disabled=$('export-project').disabled=!current.length;
  $('project-summary').textContent=current.length+' поз.'+(total?' · по каталогу '+money.format(total):'');
  $('ledger-empty').hidden=current.length!==0;
  $('project-rows').replaceChildren(...current.map((s,i)=>{
    const row=element('tr','','line');
    const name=element('th',s.p.name,'specification-name');
    name.scope='row';name.title=s.p.name;
    const coating=[!s.p.spec?.supply&&paints[s.finish]?.[0],...addonLabels(s)].filter(Boolean).join(' · ');
    const size=element('td',line(s),'specification-size');
    size.title=s.p.fields.map(f=>f.label+' '+notation(s.values[f.key],f.unit)).join(' · ');
    const finish=element('td',coating,'specification-finish');
    finish.title=coating;
    name.append(element('small',[line(s),coating].filter(Boolean).join(' · '),'specification-mobile'));
    const qty=element('td',String(s.qty),'specification-qty');
    const cost=element('td',amount(s)?money.format(amount(s)):'По запросу','specification-cost');
    const actions=element('td','','ledger-row-actions');
    const controls=element('div');
    const edit=button('Изменить',()=>openProject(s.p,i));
    edit.setAttribute('aria-label','Изменить позицию '+(i+1)+': '+s.p.name);
    const remove=button('Удалить',()=>{
      rows.splice(i,1);storage(projectKey,rows);paintProject();
      if(editing===i)openProject(state.p);else if(editing!==null&&editing>i){
        editing--;paintEditorStatus();
      }
      $('project-new').focus({preventScroll:true});
    });
    remove.setAttribute('aria-label','Удалить позицию '+(i+1)+': '+s.p.name);
    controls.append(edit,remove);actions.append(controls);
    row.append(name,size,finish,qty,cost,actions);
    return row;
  }));
}
function paintEditorStatus(){
  $('edit-status').hidden=editing===null;
  $('editor-title').textContent=editing===null?'':'Редактирование позиции '+(editing+1);
}
function openProject(product,index=null,focus=true){
  furthestStep=0;
  select(product,index);
  paintEditorStatus();
  setStep(index===null?0:1,focus);
}
function saveProject(){
  if(!validForAction())return;
  const isNew=editing===null;
  if(isNew)rows.push(record(state));else rows[editing]=record(state);
  storage(projectKey,rows);paintProject();
  if(isNew)$('project-list').scrollTop=$('project-list').scrollHeight;
  editing=null;furthestStep=0;
  paintEditorStatus();
  setStep(0);
  $('project-new').focus({preventScroll:true});
}
function exportSpecification(){
  if(!rows.length)return;
  const records=rows.map(cleanState).map(s=>[
    s.p.productKey,s.p.name,
    s.p.fields.map(f=>f.label+' '+notation(s.values[f.key],f.unit)).join(' / '),
    s.p.spec?.supply?'':paints[s.finish]?.[0]??s.finish,
    s.thickness??s.p.sheet??'',addonLabels(s).join(' / '),s.qty,amount(s)||'По запросу'
  ]);
  const headings=['Ключ','Изделие','Размеры','Покрытие','Толщина листа, мм','Допы','Количество, шт.','Стоимость по каталогу'];
  const quote=value=>'"'+String(value).replaceAll('"','""')+'"';
  download('\uFEFF'+[headings,...records].map(record=>record.map(quote).join(';')).join('\r\n'),'Спецификация.csv','text/csv;charset=utf-8');
}
function initProjectRequest(){
  const dialog=$('project-request'),form=$('project-request-form'),submit=$('request-submit');
  const status=$('request-status'),mailHelp=$('request-mail-help'),text=$('request-text');
  const contact=form.elements.contact;
  const endpoint=form.dataset.endpoint;
  const setStatus=message=>{status.textContent=message;status.hidden=!message;};
  if(endpoint){submit.textContent='Отправить запрос';mailHelp.hidden=true;}
  $('project-send').addEventListener('click',()=>{
    if(!rows.length)return;
    $('request-positions').textContent='Позиций в запросе: '+rows.length;
    $('request-email-copy').hidden=true;setStatus('');
    if(!dialog.open)dialog.showModal();
  });
  contact.addEventListener('input',()=>contact.setCustomValidity(''));
  $('request-copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(text.value);setStatus('Текст скопирован.');}
    catch{text.focus();text.select();setStatus('Текст выделен. Его можно скопировать вручную.');}
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!rows.length||submit.disabled)return;
    const fields=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
    if(!fields.contact){contact.setCustomValidity('Укажите телефон или почту.');contact.reportValidity();return;}
    const selections=rows.map(cleanState);
    const header=[fields.name&&'Имя: '+fields.name,'Контакт: '+fields.contact,fields.note&&'Комментарий: '+fields.note].filter(Boolean);
    const positions=selections.map((s,i)=>[(i+1)+'. '+s.p.name,...breakdown(s).slice(1)].join('\r\n'));
    const message=[header.join('\r\n'),...positions].join('\r\n\r\n');
    if(endpoint){
      submit.disabled=true;setStatus('Отправляем запрос…');
      try{
        const url=new URL(endpoint,location.href);
        if(url.origin!==location.origin)throw Error('Endpoint must be hosted with the configurator');
        const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({...fields,positions:selections.map(s=>({...record(s),name:s.p.name,...(canAddOptions(s.p)?{addons:effectiveAddons(s)}:{})})),message})});
        if(!response.ok)throw Error('Request failed');
        setStatus('Запрос отправлен.');form.reset();
      }catch{setStatus('Запрос не отправился. Проверьте соединение и попробуйте ещё раз.');}
      finally{submit.disabled=false;}
      return;
    }
    const email=body=>'mailto:'+form.dataset.email+'?subject='+encodeURIComponent('Запрос на расчёт · Дом жестянщика')+'&body='+encodeURIComponent(body);
    const compact=selections.map((s,i)=>{
      const sizes=s.p.fields.map(f=>f.key+' '+notation(s.values[f.key],f.unit));
      const metal=s.thickness??s.p.sheet;
      return [(i+1)+'. '+s.p.name+' ['+s.p.productKey+']',
        [...sizes,paints[s.finish]?.[0],...addonLabels(s),metal&&'лист '+notation(metal,'мм'),s.qty+' шт.'].filter(Boolean).join(' · ')].join('\r\n');
    });
    const detailed=email(message);
    const fullEmail=detailed.length<=1900?detailed:email([header.join('\r\n'),...compact].join('\r\n\r\n'));
    const fitsMail=fullEmail.length<=1900;
    text.value=message;$('request-email-copy').hidden=false;
    setStatus(fitsMail?'Письмо подготовлено. Отправьте его в своём почтовом приложении.':
      'Письмо открывается с коротким текстом. Скопируйте полный запрос ниже и вставьте в письмо.');
    const mailLink=link('',fitsMail?fullEmail:email('Здравствуйте! Прошу рассчитать позиции из конструктора. Полная ведомость ниже.'));
    mailLink.hidden=true;form.append(mailLink);mailLink.click();mailLink.remove();
  });
}
function paintDrawingStatus(){
  const note=$('task-note').value.trim();
  const status=$('drawing-ready');
  status.textContent=[attachment?'Файл: '+attachment.name:'',note?'Добавлено описание.':''].filter(Boolean).join(' · ')||
    'В черновик войдёт комплектация выбранной модели.';
}
function addToCart(p,count) {
  if(!priceOf(p))return;
  basket.set(p.url,Math.min(99,(basket.get(p.url)||0)+count));
  storage(cartKey,[...basket]);
  paintCart();
}
function paintCart() {
  let units=0,total=0;
  const list=[];
  for(const [url,n] of basket){
    const p=inventory.find(product=>product.url===url);
    if(!priceOf(p))continue;
    units+=n;total+=n*priceOf(p);
    const row=element('div','','line');
    row.append(element('strong',p.name),element('span',money.format(n*priceOf(p))),element('span',n+' шт.'),button('+',()=>addToCart(p,1)),button('Убрать',()=>{
      basket.delete(url);storage(cartKey,[...basket]);paintCart();
    }));
    list.push(row);
  }
  $('cart-count').textContent=units;
  $('cart-total').textContent=units?'Итого по каталогу · '+money.format(total):'Корзина пока пуста';
  $('cart-rows').replaceChildren(...list);
  $('export-cart').disabled=!units;
  $$('[data-cart-key]').forEach(b=>{
    const q=basket.get(products.get(b.dataset.cartKey).url);
    b.textContent=q?'В корзине · '+q:'В корзину';
  });
}
function selectFile(file) {
  if(file&&(!/\.(?:webp|jpe?g|png|pdf|dxf|dwg|svg)$/i.test(file.name)||file.size>25*1024*1024)){
    $('file-info').textContent='Этот файл не подходит. Выберите изображение, PDF, DXF, DWG или SVG до 25 МБ.';
    return;
  }
  if(attachmentURL)URL.revokeObjectURL(attachmentURL);
  attachment=file;
  attachmentURL=file?URL.createObjectURL(file):null;
  $('attachment-preview').hidden=!file||!/^image\/(?:jpeg|png|webp)$/.test(file.type);
  if(!$('attachment-preview').hidden)$('attachment-preview').src=attachmentURL;
  else $('attachment-preview').removeAttribute('src');
  $('remove-file').hidden=!file;
  $('file-info').textContent=file?file.name+' · файл выбран на этом устройстве':'JPG, PNG, WEBP, PDF, DXF, DWG или SVG · до 25 МБ';
  paintDrawingStatus();
}
async function init() {
  [inventory, structure, edition, photos]=await Promise.all(['inventory','sections','edition','photo-manifest'].map(async key=>{
    const response=await fetch(key+'.json?v='+build);
    if(!response.ok)throw Error(key);
    return response.json();
  }));
  products=new Map(inventory.map(p=>[p.productKey,p]));
  const priced=new Set(inventory.filter(priceOf).map(p=>p.url));
  const stored=storage(cartKey);
  basket=new Map((Array.isArray(stored)?stored:[]).filter(row=>Array.isArray(row)&&priced.has(row[0])&&Number.isInteger(row[1])&&row[1]>0&&row[1]<=99));
  const saved=storage(projectKey);
  rows=(Array.isArray(saved)?saved:[]).map(cleanState).filter(Boolean).map(record);
  for(const [key,label] of Object.entries(structure.categories))$('category').add(new Option(label,key));
  $('category').value=Object.hasOwn(structure.categories,query.get('section'))?query.get('section'):'';
  $('search').value=(query.get('q')??'').slice(0,150);
  configureGroups();
  if(fromCatalog){
    document.body.dataset.catalog='true';
    if(!project){
      document.querySelector('h1').textContent='Каталог изделий';
      $('intro-copy').textContent='Найдите готовую позицию или выберите форму и задайте размер.';
    }
  }
  $('workbench').hidden=false;
  $('app-status').hidden=true;
  initPhotoFilters();
  viewer=createViewer($('stage'),previewButtons,$('stage-note'),$('renderer-label'));
  const initialProduct=readInitial();
  if(project)openProject(initialProduct,null,false);else select(initialProduct);
  paintProject();
  if(!project)paintCart();

  $('all-models').addEventListener('click',()=>{showAll=!showAll;limit=24;paintTiles();if(showAll)$('search').focus();});
  $('search').addEventListener('input',()=>{limit=24;paintTiles();});
  $('category').addEventListener('change',()=>{limit=24;configureGroups();paintTiles();});
  $('group').addEventListener('change',()=>{limit=24;paintTiles();});
  $('more').addEventListener('click',()=>{limit+=24;paintTiles();});
  $('thickness').addEventListener('change',()=>{state.thickness=+$('thickness').value||null;refresh();});
  $('qty').addEventListener('input',()=>{
    const n=$('qty').valueAsNumber;
    if(!Number.isInteger(n)||n<1||n>99){invalid($('qty'),'Укажите от 1 до 99 изделий.');return;}
    $('qty').removeAttribute('aria-invalid');
    if(!$('settings').querySelector('[aria-invalid="true"]'))$('validation').hidden=true;
    state.qty=n;refresh();
  });
  $('cart-open')?.addEventListener('click',()=>$('cart').showModal());
  $('request')?.addEventListener('click',()=>{
    if(!validForAction()||step!==lastStep())return;
    if(!drawing&&amount(state)){addToCart(state.p,state.qty);$('cart').showModal();return;}
    draft=['Дом жестянщика · Черновик запроса расчёта',''];
    draft.push(...breakdown(state));
    if(drawing){
      if($('task-note').value.trim())draft.push('Описание — '+$('task-note').value.trim());
      if(attachment)draft.push('Вложение — '+attachment.name+' (файл сохраняется отдельно)');
    }
    draft=draft.join('\n');
    $('draft-body').textContent=draft;
    $('download-attachment').hidden=!attachment;
    if(attachment){$('download-attachment').href=attachmentURL;$('download-attachment').download=attachment.name;}
    $('draft').showModal();
  });
  $('download-draft')?.addEventListener('click',()=>download(draft,'Запрос расчёта.txt'));
  $('export-cart')?.addEventListener('click',()=>{
    const text=[...basket].map(([url,qty])=>breakdown({...newState(inventory.find(p=>p.url===url)),qty}).join('\n')).join('\n\n');
    download('Дом жестянщика · Черновик корзины\n\n'+text+'\n\n'+$('cart-total').textContent,'Корзина.txt');
  });
  if(project){
    $('project-new').addEventListener('click',()=>openProject(initialProduct));
    $('editor-cancel').addEventListener('click',()=>openProject(initialProduct));
    for(const key of Object.keys(addonTitles))$('addon-'+key).addEventListener('change',event=>{
      if(!canAddOptions(state.p)||event.target.disabled)return;
      state.addons[key]=event.target.checked;
      refresh();
    });
    $('export-project').addEventListener('click',exportSpecification);
    initProjectRequest();
    if(window.parent!==window){
      const page=$('workbench').parentElement;
      new ResizeObserver(()=>{
        if($('fullscreen-toggle').getAttribute('aria-pressed')==='true')return;
        window.parent.postMessage({type:'dom-pro:resize',height:Math.ceil(page.getBoundingClientRect().bottom+scrollY)},'*');
      }).observe(page);
    }
  }
  if(drawing){
    const upload=$('upload'),drop=$('drop-area');
    upload.addEventListener('change',()=>selectFile(upload.files[0]));
    $('remove-file').addEventListener('click',()=>{upload.value='';selectFile(null);});
    $('task-note').addEventListener('input',paintDrawingStatus);
    drop.addEventListener('dragover',event=>{event.preventDefault();drop.dataset.drag='true';});
    drop.addEventListener('dragleave',()=>{delete drop.dataset.drag;});
    drop.addEventListener('drop',event=>{
      event.preventDefault();delete drop.dataset.drag;
      const file=event.dataTransfer.files[0];
      if(file){upload.value='';selectFile(file);}
    });
  }
  if(studio)$('compare-zinc').addEventListener('click',()=>{
    compareZinc=!compareZinc;
    paintColor();scheduleMesh();
  });
  $('steps').hidden=false;$('step-actions').hidden=false;
  $('steps').append(...flow.map(([name],i)=>button((i+1)+'. '+name,()=>{
    if(i<step||validForAction())setStep(i,true);
  })));
  $('back').addEventListener('click',()=>setStep(step-1,true));
  $('next').addEventListener('click',()=>{
    if(project&&step===lastStep()){saveProject();return;}
    if(step<lastStep()&&(project&&step===0||validForAction()))setStep(step+1,true);
  });
  setStep(0);
}
init().catch(error=>{
  console.error(error);
  $('app-status').hidden=false;
  $('app-status').textContent='Каталог не загрузился. Обновите страницу.';
});
