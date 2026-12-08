// Original catalogue display meshes. Nominal cross sections, not production drawings.
// x/y describe the folded section (y up); z is the longitudinal direction.
const shapes = {
  sill: ['Оконный отлив', [[-92,31],[-92,6],[66,-5],[66,-30],[61,-34],[57,-31]]],
  baseDrip: ['Отлив цоколя', [[-116,35],[-116,7],[89,-17],[87,-52],[77,-58],[71,-54]]],
  windowTrim: ['Обрамление окна', [[-103,24],[-103,18],[-18,18],[-18,-96],[-37,-96]]],
  coverStrip: ['Нащельник', [[-75,-12],[-48,-12],[-35,3],[35,3],[48,-12],[75,-12]]],
  outer: ['Наружный угол', [[-72,-65],[0,9],[72,-65]]],
  inner: ['Внутренний угол', [[-72,65],[0,-9],[72,65]]],
  endTrim: ['Торцевая заглушка', [[-30,-47],[-30,-53],[21,-53],[21,52],[-30,52],[-30,46]]],
  fascia: ['Лобовая планка', [[-53,30],[43,30],[43,-116],[30,-115],[27,-112]]],
  fasciaDeco: ['Лобовая планка фигурная', [[-63,62],[25,62],[25,13],[47,-2],[47,-106],[28,-106],[25,-101]]],
  wind: ['Ветровая планка', [[-71,47],[-51,38],[43,41],[43,-42],[32,-47],[27,-45]]],
  drip: ['Капельник', [[-78,28],[20,28],[53,-15],[68,-18],[60,-23],[55,-23]]],
  ridge: ['Коньковая планка', [[-152,-73],[-143,-70],[0,14],[143,-70],[152,-73]]],
  ridgeDeco: ['Коньковая планка фигурная', [[-138,-46],[-38,-15],[-19,20],[19,20],[38,-15],[138,-46]]],
  valley: ['Ендова внутренняя', [[-172,54],[-164,34],[0,-30],[164,34],[172,54]]],
  valleyOuter: ['Ендова наружная', [[-139,-32],[-120,-22],[-37,-2],[-16,22],[16,22],[37,-2],[120,-22],[139,-32]]],
  cap: ['Парапет плоский', [[-103,-45],[-112,-42],[-112,1],[112,1],[112,-42],[103,-45]]],
  roofHip: ['Парапет двухскатный', [[-161,-26],[-151,-19],[0,9],[151,-19],[161,-26]]],
  roofHouse: ['Парапет домиком', [[-117,-37],[-125,-33],[-125,1],[0,54],[125,1],[125,-33],[117,-37]]],
  roofSeam: ['Парапет с фальцем', [[-120,-30],[-120,9],[-6,9],[-6,33],[5,33],[5,9],[120,9],[120,-30]]],
  roofStrip: ['Парапет с планкой', [[-116,-39],[-123,-32],[-123,12],[103,12],[103,-32],[115,-33],[115,-23]]],
  roofPanel: ['Парапет для сэндвич-панели', [[-136,-47],[-128,-39],[-127,20],[133,20],[133,-66],[143,-72],[150,-69]]],
  picket: ['Евроштакетник', [[-60,-17],[-60,-12],[-51,0],[-13,0],[-8,-5],[8,-5],[13,0],[51,0],[60,-12],[60,-17]]]
};
const aliases={fenceFlat:'cap',fenceHip:'roofHip',fenceHouse:'roofHouse',plainFascia:'fascia',steppedFascia:'fasciaDeco',seamCover:'coverStrip',dripEdge:'drip',rakeTrim:'wind',ridgeCrown:'ridgeDeco',valleyCover:'valleyOuter',panelEnd:'endTrim',windowFrame:'windowTrim',hipCover:'roofHip',house:'roofHouse',panelCover:'roofPanel',coverWithStrip:'roofStrip',standingCover:'roofSeam',picketChannel:'picket'};
const modelKeys=new Map([...Object.keys(shapes),...Object.keys(aliases),'snowSeam','snowTile'].map(x=>[x.toLowerCase(),x]));
function resolve(p) {
 const model=modelKeys.get(String(p?.model||'').toLowerCase());
 if(model)return aliases[model]||model;
 const all=[p?.url,p?.name,p?.group,p?.parent].map(x=>String(x||'').toLowerCase().replace(/ё/g,'е')).join(' ');
 if(/снегозадерж|snegozaderzh/.test(all))return /фальц|falc/.test(all)?'snowSeam':'snowTile';
 if(/евроштакет|evroshtaket/.test(all))return 'picket';
 if(/парапет|parapet/.test(all)){
  if(/сэндвич|sendvich/.test(all))return 'roofPanel';
  if(/фальц|falcz/.test(all))return 'roofSeam';
  if(/с планкой|s-plankoj/.test(all))return 'roofStrip';
  if(/домиком|domikom/.test(all))return 'roofHouse';
  if(/двухскатн|dvuxskat/.test(all))return 'roofHip';
  return 'cap';
 }
 if(/лобов[а-я -]*планк|lobov[ayie_-]*-?plank/.test(all))return /фигурн|figurn/.test(all)?'fasciaDeco':'fascia';
 if(/коньк|konkov/.test(all))return /фигурн|figurn/.test(all)?'ridgeDeco':'ridge';
 if(/ендов|endov/.test(all))return /наруж|naruzh/.test(all)?'valleyOuter':'valley';
 if(/капельник|kapelnik/.test(all))return 'drip';
 if(/ветров|vetrov/.test(all))return 'wind';
 if(/отлив|otliv/.test(all))return /цокол|czokol/.test(all)?'baseDrip': 'sill';
 if(/обрамлен|obramlen/.test(all))return 'windowTrim';
 if(/торцев|torczev/.test(all)&&/заглуш|zaglush/.test(all))return 'endTrim';
 if(/нащельник|nashhelnik/.test(all)&&!/дымник|dyimnik|колпак|kolpak/.test(all))return 'coverStrip';
 if(/наружн[а-я ]*уг[оы]л|уг[ллы][а-я ]*наруж|uglyi-naruzh/.test(all))return 'outer';
 if(/внутренн[а-я ]*уг[оы]л|уг[ллы][а-я ]*внутр|uglyi-vnutr/.test(all))return 'inner';
 return null;
}
const finishes={'1014':'#d7c6a5','3005':'#692b37','3011':'#812f31','5005':'#235187','6005':'#294a38','7004':'#909491','7024':'#55575d','8004':'#8c5841','8007':'#6d4d3e','8017':'#563d35','9003':'#edece8','9005':'#26262a','9006':'#b7babc'};
function surface(p){
 const s=[p?.name,p?.url,p?.group].map(x=>String(x??'').toLowerCase()).join(' ');
 const color = /^#[\da-f]{6}$/i.test(String(p?.color??'')) ? p.color : finishes[s.match(/ral[\s-]*(\d{4})/)?.[1]] || (/rr\s*32/.test(s)?'#4c3a2f':null);
 if(color)return {color,metal:.49,rough:.36};
 return {color:/нерж|nerzh/.test(s)?'#cdd2d8':'#abb3b8',metal:.83,rough:.32};
}
function writer(finish){
 const v=[],i=[],reverseFaces=[];
 function face(...corners){
  const n=v.length/3;
  for(const p of corners)v.push(...p);
  for(let k=1;k+1<corners.length;k++)i.push(n,n+k,n+k+1);
 }
 function inside(...corners){
  for(let index=0;index<corners.length-2;index++)reverseFaces.push(i.length+index*3);
  face(...corners);
 }
 return {face, inside, part(){return {v,i,reverseFaces,...finish};}};
}
function unit(p,q){const x=q[0]-p[0], y=q[1]-p[1], h=Math.hypot(x,y);return [x/h,y/h];}
function smoothBends(pts){
 const out=[pts[0]];
 for(let j=1;j<pts.length-1;j++){
  const p=pts[j], prev=pts[j-1], next=pts[j+1], back=unit(p,prev), forward=unit(p,next);
  const cut=Math.min(1.7,Math.hypot(prev[0]-p[0],prev[1]-p[1])*.18,Math.hypot(next[0]-p[0],next[1]-p[1])*.18);
  const before=[p[0]+back[0]*cut,p[1]+back[1]*cut],after=[p[0]+forward[0]*cut,p[1]+forward[1]*cut];
  out.push(before);
  for(const t of [1/3,2/3])out.push(before.map((u,k)=>(1-t)**2*u+2*t*(1-t)*p[k]+t*t*after[k]));
  out.push(after);
 }
 out.push(pts.at(-1));return out;
}
function shell(points, length, thickness, finish, zCenter=0) {
 const section=smoothBends(points);
 const max=section.length-1;
 const normals=section.slice(0,-1).map((p,j)=>{const a=unit(p,section[j+1]);return [-a[1],a[0]];});
 const offset=(point,j,sign)=>{
  const left=normals[Math.max(0,j-1)],right=normals[Math.min(max-1,j)];
  const dx=left[0]+right[0],dy=left[1]+right[1],d=Math.hypot(dx,dy);
  const v=d<.02?right:[dx/d,dy/d];
  const m=sign*thickness/(2*Math.max(.5,v[0]*right[0]+v[1]*right[1]));
  return [point[0]+v[0]*m,point[1]+v[1]*m];
 };
 const a=section.map((p,j)=>offset(p,j,1)),b=section.map((p,j)=>offset(p,j,-1));
 const start=zCenter-length/2,end=zCenter+length/2;
 const A=(j,z)=>[...a[j],z],B=(j,z)=>[...b[j],z];
 const mesh=writer(finish);
 for(let j=0;j<max;j++){
  mesh.face(A(j,start),A(j,end),A(j+1,end),A(j+1,start));
  mesh.inside(B(j,start),B(j+1,start),B(j+1,end),B(j,end));
  mesh.face(A(j,start),A(j+1,start),B(j+1,start),B(j,start));
  mesh.face(A(j,end),B(j,end),B(j+1,end),A(j+1,end));
 }
 mesh.face(A(0,start),B(0,start),B(0,end),A(0,end));
 mesh.face(A(max,start),A(max,end),B(max,end),B(max,start));
 return mesh.part();
}
function box(x1,y1,z1,x2,y2,z2,finish){
 const w=writer(finish),a=[x1,y1,z1],b=[x2,y1,z1],c=[x2,y2,z1],d=[x1,y2,z1],A=[x1,y1,z2],B=[x2,y1,z2],C=[x2,y2,z2],D=[x1,y2,z2];
 w.face(d,c,b,a);w.face(A,B,C,D);w.face(a,b,B,A);w.face(D,C,c,d);w.face(a,A,D,d);w.face(c,C,B,b);return w.part();
}
function pipe(x,y,z,span,rx,ry,finish,wall){
 const w=writer(finish),N=32;
 const at=(s,z1,inner=0)=>[x+(rx-inner)*Math.cos(s),y+(ry-inner)*Math.sin(s),z1];
 for(let k=0;k<N;k++){
  const u=k*2*Math.PI/N,v=(k+1)*2*Math.PI/N,l=z-span/2,r=z+span/2;
  const a=at(u,l),b=at(v,l),c=at(v,r),d=at(u,r);
  w.face(a,b,c,d);
  if(wall){
   const A=at(u,l,wall),B=at(v,l,wall),C=at(v,r,wall),D=at(u,r,wall);
   w.inside(A,D,C,B);w.face(a,A,B,b);w.face(c,C,D,d);
  }else{
   w.face([x,y,l],b,a);w.face([x,y,r],d,c);
  }
 }
 return w.part();
}
function snow(key,p,color){
 const seam=key==='snowSeam',l=numberLength(p,950,470,1800);
 const height=p.params?.height??125, top=height-9, bottom=height-45;
 const parts=[pipe(-6,top,0,l,10,7,color,1.3),pipe(-6,bottom,0,l,10,7,color,1.3)];
 const hardware={color:'#c6c9ca',metal:.74,rough:.34};
 for(const at of [-l*.365,0,l*.365]){
  if(seam){
   parts.push(shell([[-37,18],[-37,6],[37,6],[37,18]],79,2.1,color,at));
   parts.push(shell([[-20,4],[-20,0],[21,0],[21,4]],68,1.35,hardware,at));
  } else {
   parts.push(shell([[-57,1],[-28,1],[-21,9],[42,9],[52,17],[99,17]],37,1.9,color,at));
  }
  for(const offset of [-11,11]){
   parts.push(shell([[14,14],[14,top+13],[4,top+17],[-9,top+12]],3.2,2.3,color,at+offset));
   parts.push(shell([[14,bottom+9],[55,17],[73,17]],3.2,2.35,color,at+offset));
   parts.push(shell([[-1,bottom-18],[-1,top],[11,top]],3.1,2.1,color,at+offset));
  }
  parts.push(box(-16,bottom-3,at-13,-8,bottom+3,at+13,color),box(-16,top-3,at-13,-8,top+3,at+13,color));
  const screwY=seam?13:19;
  parts.push(pipe(seam?23:71,screwY,at,43,4,4,hardware,0));
 }
 return {family:seam?'Снегозадерживатель для фальцевой кровли':'Снегозадерживатель для профлиста',parts};
}
function numberLength(p,fallback,min,max) {
 if(Number.isFinite(p.params?.length))return p.params.length;
 const label=String(p?.name||'').toLowerCase();
 const found=label.match(/(?:^|[\s(])(\d+(?:[.,]\d+)?)\s*(м|м\s*пог)(?:\s|[).,]|$)/u);
 const l=found ? Number(found[1].replace(',','.'))*1000 : Number(p?.spec?.length);
 return Number.isFinite(l)&&l>0 ? Math.max(min, Math.min(l,max)) : fallback;
}
function shapeSection(key,profile,p){
 if(p.params?.width&&['sill','baseDrip'].includes(key)){
  const start=profile[1][0],end=profile[2][0],move=p.params.width-(end-start);
  return profile.map(([x,y],i)=>[i<2?x:x+move,y]);
 }
 if(key!=='cap')return profile;
 const s=String(p?.name||'').toLowerCase();
 // Width is advertised for flat parapets; other section sizes are illustrative.
 const width=p.params?.width??Number(s.match(/(\d{2,4})\s*мм/)?.[1]);
 if(width<35||width>900||!Number.isFinite(width))return profile;
 const extra=(width-224)/2;
 return profile.map(([x,y])=>[x+Math.sign(x)*extra,y]);
}
export function profiles(p){
 const key=resolve(p);
 if(!key)return null;
 const metal=surface(p);
 if(key==='snowTile'||key==='snowSeam')return snow(key,p,metal);
 const shape=shapes[key];
 if(!shape)return null;
 const family=shape[0];
 const section=shapeSection(key,shape[1],p);
 const width=Math.max(...section.map(r=>r[0]))-Math.min(...section.map(r=>r[0]));
 // Show a manageable section of very long folded profiles; preserve the section silhouette.
 const span=numberLength(p,Math.max(385,width*3.4),200,6000);
 const center=(Math.max(...section.map(r=>r[1]))+Math.min(...section.map(r=>r[1])))/2;
 const local=section.map(([x,y])=>[x,y-center]);
 const parts=[shell(local,span,p.thickness??1.05,metal)];
 if(key==='roofStrip'){
  const point=103;
  parts.push(shell([[point+2,-27-center],[point+10,-29-center],[point+15,-33-center],[point+15,-53-center],[point+4,-57-center]],span*.985,1.45,metal));
 }
 return {family,parts,datum:key==='sill'||key==='baseDrip' ? [[section[1][0],0,-span/2],[section[2][0],0,span/2]] : undefined};
}
