'use strict';
const by=id=>document.getElementById(id);
const products=[
 ['mesh','Дымник с сеткой','Четыре ската, плавные опоры',[[390,390],[520,390],[520,520],[650,390]],['Ширина посадки','Глубина посадки']],
 ['gable','Дымник простой','Без сетки',[[390,390],[520,390],[520,520],[650,390]],['Ширина посадки','Глубина посадки']],
 ['cap','Колпак на столб','Четырёхскатная крышка',[[390,390]],['Ширина посадки','Глубина посадки']],
 ['sill','Отлив','Профиль с капельником',[[1000,150],[1250,180],[1500,200]],['Длина','Полка']],
 ['parapet','Парапет','П-образное накрытие',[[1000,200],[1250,250],[1500,300]],['Длина','Ширина посадки']],
 ['flashing','Планки и нащельники','Доборные элементы',[[1000,70],[1250,100],[1500,120]],['Длина','Ширина полки']],
 ['gutter','Элементы водостока','Желоба без расчёта дома',[[1000,100],[1500,125],[2000,150]],['Длина желоба','Ширина желоба']],
 ['custom','По чертежу','Для нестандартных деталей',[],['Длина заготовки','Ширина заготовки']]
];
const colors=[['Оцинковка','#b8bcc0','opacity(1)'],['RAL 7024 · графитовый','#45494e','brightness(.51) saturate(.50)'],['RAL 8017 · шоколад','#4a332d','sepia(.87) saturate(1.25) brightness(.53)'],['RAL 9003 · белый','#f5f4ee','brightness(1.42) saturate(.22)'],['RAL 3005 · бордо','#673131','sepia(.72) hue-rotate(320deg) saturate(1.85) brightness(.63)'],['RAL 6005 · зелёный','#25463b','sepia(.70) hue-rotate(91deg) saturate(1.55) brightness(.57)']];
const art={
 gable:'<path fill="#9eaab4" d="M24 78 132 108 199 85 92 55z"/><path fill="#6f7d88" d="M39 78h8v37h-8zm128 16 7-2v28l-7 3zm-40 11 8 2v31l-8-2z"/><path fill="#758591" d="m18 72 49-46 64 28 76 24-74 29z"/><path fill="#ccd6de" d="m18 72 49-46 109 33-43 48z"/><path fill="#8d9ba4" d="m67 26 73-25 67 77-31-19z"/>',
 cap:'<path fill="#63717c" d="m22 92 110 37 74-31V80l-74 32-110-38z"/><path fill="#bfccd5" d="m22 74 75-31 109 37-74 32z"/><path fill="#d3dde3" d="m22 74 81-59 30 97z"/><path fill="#8e9da8" d="m206 80-103-65 30 97z"/><path fill="#a3b1bc" d="m103 15-6 28 109 37z"/>',
 sill:'<path fill="#ced9e0" d="m14 68 142-39 49 34-140 43z"/><path fill="#8597a3" d="m65 106 140-43v13l-140 45z"/><path fill="#81909a" d="M14 68V54l142-39v14z"/><path fill="#acbac4" d="m65 121 8 4 136-46-4-3z"/>',
 parapet:'<path fill="#9faeb9" d="m15 80 129-48 61 39-133 51z"/><path fill="#64747f" d="m15 80 57 42v16l-57-43z"/><path fill="#83919b" d="m72 122 133-51v17l-133 50z"/><path fill="#d5dfe6" d="m15 80 129-48 61 39-133 51z"/>',
 flashing:'<path fill="#b9c9d4" d="m16 93 132-48 24 12-132 50z"/><path fill="#8798a5" d="m40 107 132-50v-22L40 86z"/><path fill="#cfdae2" d="m70 109 115-44 24 13-117 46z"/><path fill="#8c9da9" d="m92 124 117-46v-13L92 111z"/>',
 gutter:'<path fill="#788994" d="m41 73 128-38 34 8-116 61-30-10z"/><path fill="#d0dbe1" d="M24 59 164 21q12 33 46 20L70 93Q39 101 24 59Z"/><path fill="#677581" d="M20 61 27 57Q42 95 70 88q15-6 21-18l7 3q-7 16-25 24Q35 111 20 61Z"/>',
 custom:'<path fill="#dce4e6" d="m39 20 133 0 24 29v72H39z"/><path fill="#becdd4" d="M172 20v29h24"/><path fill="none" d="m66 84 26-21 38 14 33-18v32l-33 16-38-11-26 20zM67 42h54"/>'
};
function icon(p){
 if(p[0]==='mesh')return 'dymnik-studio.webp';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 225 145"><g stroke="#455461" stroke-width="1" stroke-linejoin="round">'+art[p[0]]+'</g></svg>';
 return 'data:image/svg+xml,'+encodeURIComponent(svg);
}
const img=(p,desc='')=>'<img alt="'+desc+'" src="'+icon(p)+'">';
let model=0,size=0,col=0;
const sizes=by('sizes'),custom=by('custom'),spec=by('spec');
function choiceButtons(){
 by('cards').innerHTML=products.map((p,i)=>'<button type="button" class="prod" data-model="'+i+'"><span class="prodvisual">'+img(p)+'</span><span class="prod-body"><b>'+p[1]+'</b><span>'+p[2]+'</span></span></button>').join('');
 by('choices').innerHTML=products.map((p,i)=>'<button type="button" class="choose" data-model="'+i+'" aria-pressed="'+(i===model)+'">'+img(p)+p[1]+'</button>').join('');
 by('swatches').innerHTML=colors.map((c,i)=>'<button type="button" class="swatch" aria-label="'+c[0]+'" title="'+c[0]+'" style="background:'+c[1]+'" data-color="'+i+'" aria-pressed="'+(i===col)+'"></button>').join('');
}
function optionButtons(){
 const p=products[model];
 const isCustom=p[0]==='custom';
 by('finish').hidden=isCustom;
 by('sizeNote').textContent=isCustom?'Для индивидуальной детали приложи чертёж. Размеры можно не заполнять, если они уже есть на нём.':(p[0]==='mesh'||p[0]==='gable'||p[0]==='cap'?'Примеры из каталога. Измерьте наружную ширину и глубину посадки, не крышку.':'Примеры размеров для демо; размеры указываются в миллиметрах.');
 sizes.innerHTML=p[3].map((s,i)=>'<button type="button" class="chip" data-size="'+i+'" aria-pressed="'+(size===i)+'">'+s.join(' × ')+'</button>').join('')+(isCustom?'':'<button type="button" class="chip" data-size="-1" aria-pressed="'+(size===-1)+'">Другой размер</button>');
 custom.hidden=size!==-1;
 custom.innerHTML=p[4].map((n,i)=>'<label>'+n+', мм<input id="dim'+i+'" type="number" min="1" max="20000" step="1" placeholder="Например, '+(i===0?465:375)+'" '+(isCustom?'':'required')+'></label>').join('');
}
function read(){
 const p=products[model], own=p[0]==='custom';
 const dims=size===-1?['dim0','dim1'].map(id=>by(id)?.valueAsNumber??NaN):p[3][size];
 return {product:p[1],dims,own,validDims:dims.every((v,i)=>own&&by('dim'+i)?.value===''||Number.isInteger(v)&&v>=1&&v<=20000), color:own?'По чертежу':colors[col][0],thick:own?'По чертежу':by('thick').value+' мм',qty:own?1:by('count').valueAsNumber,file:by('file').files[0]?.name||null};
}
function addKV(k,v){const d=document.createElement('dt'),dd=document.createElement('dd');d.textContent=k;dd.textContent=v;spec.append(d,dd);}
function update(){
 const s=read(), p=products[model];
 by('productName').textContent=s.product;
 if(by('picture').dataset.product!==p[0]){by('picture').innerHTML=img(p,s.product);by('picture').dataset.product=p[0];}
 by('picture').style.setProperty('--tint',s.own?'opacity(1)':colors[col][2]);
 by('colorNote').textContent=s.own?'':colors[col][0]+' · цвет на экране ориентировочный';
 by('filename').textContent=s.file??'Файл не выбран';
 spec.replaceChildren();
 addKV('Габариты',s.dims.every(Number.isFinite)?s.dims.join(' × ')+' мм':s.own?'По чертежу':'Укажите размеры');
 addKV('Цвет',s.color);addKV('Лист',s.thick);if(!s.own)addKV('Количество',Number.isFinite(s.qty)?s.qty+' шт.':'Укажите количество');
 if(s.file)addKV('Файл',s.file);
 by('error').textContent='';
}
function selectModel(i,scroll){
 model=i;size=products[i][0]==='custom'?-1:0;
 for(const el of by('choices').children)el.setAttribute('aria-pressed',el.dataset.model===String(i));
 optionButtons();update();
 if(scroll)by('builder').scrollIntoView();
}
by('cards').addEventListener('click',e=>{const el=e.target.closest('[data-model]');if(el)selectModel(Number(el.dataset.model),true);});
by('choices').addEventListener('click',e=>{const el=e.target.closest('[data-model]');if(el)selectModel(Number(el.dataset.model),false);});
sizes.addEventListener('click',e=>{const el=e.target.closest('[data-size]');if(!el)return;size=Number(el.dataset.size);for(const b of sizes.children)b.setAttribute('aria-pressed',b===el);custom.hidden=size!==-1;update();if(size===-1)by('dim0').focus();});
by('swatches').addEventListener('click',e=>{const el=e.target.closest('[data-color]');if(!el)return;col=Number(el.dataset.color);for(const b of by('swatches').children)b.setAttribute('aria-pressed',b===el);update();});
by('form').addEventListener('submit',e=>e.preventDefault());
by('form').addEventListener('input',update);by('file').addEventListener('change',update);
by('download').addEventListener('click',()=>{
 const s=read();
 if(!s.validDims){by('error').textContent='Впишите допустимые размеры целыми числами в миллиметрах.';by('dim0')?.focus();return;}
 if(!s.own&&(!Number.isInteger(s.qty)||s.qty<1||s.qty>999)){by('error').textContent='Укажите количество от 1 до 999.';by('count').focus();return;}
 if(s.own&&!s.file){by('error').textContent='Для индивидуальной детали выберите файл чертежа или фото.';by('file').focus();return;}
 const data=['ДОМ ЖЕСТЯНЩИКА • ДЕМО-ЗАЯВКА','Изделие: '+s.product,'Размеры: '+(s.dims.every(Number.isFinite)?s.dims.join(' × ')+' мм':'по чертежу'),'Покрытие: '+s.color,'Толщина: '+s.thick,'Количество: '+s.qty+' шт.','Файл (приложить отдельно): '+(s.file||'нет'),'Не отправлено. Это проверочный файл, а не заказ.'].join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/plain;charset=utf-8'})), el=document.createElement('a');el.href=url;el.download='dom-zhestyanshchika-demo.txt';el.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
});
choiceButtons();optionButtons();update();
const groups=[
 ['Всё',products.map((_,i)=>i)],['Дымники',[0,1]],['Кровля и фасад',[3,4,5]],
 ['Забор',[2,4,5]],['Водосток',[6]],['По чертежу',[7]]
];
by('filters').innerHTML=groups.map(([name],i)=>'<button type="button" class="filterbtn" data-group="'+i+'" aria-pressed="'+(i===0)+'">'+name+'</button>').join('');
by('filters').addEventListener('click',e=>{
 const button=e.target.closest('[data-group]');if(!button)return;
 const ids=groups[Number(button.dataset.group)][1];
 for(const c of by('cards').children)c.hidden=!ids.includes(Number(c.dataset.model));
 for(const b of by('filters').children)b.setAttribute('aria-pressed',String(b===button));
});
by('heroStage').addEventListener('click',e=>{
 const b=e.target.closest('button[data-view]');if(!b)return;
 const st=by('heroStage'), mode=b.dataset.view;
 st.dataset.view=mode;
 st.querySelector('.stage-main').hidden=mode!=='metal';
 st.querySelector('.stage-draft').hidden=mode!=='draft';
 for(const item of st.querySelectorAll('button[data-view]'))item.setAttribute('aria-pressed',String(item===b));
});
