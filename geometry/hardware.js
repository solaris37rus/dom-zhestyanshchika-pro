// Standalone original display geometry for ventilation and workshop consumables.
const TAU=Math.PI*2;
const steel={color:"#a6afb1",metal:.82,rough:.34},edge={color:"#616d72",metal:.86,rough:.32},dark={color:"#252729",metal:.12,rough:.77},wire={color:"#7d898b",metal:.78,rough:.39};
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s);
const length=a=>Math.hypot(...a), unit=a=>mul(a,1/(length(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const panelI=[4,5,6,4,6,7,0,2,1,0,3,2,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
function panel(p,q,t,m=steel){
 const n=mul(unit(cross(sub(q[1],q[0]),sub(q[2],q[0]))),t/2);
 if(!length(n))return;
 p.push({v:[...q.map(v=>sub(v,n)),...q.map(v=>add(v,n))].flat(),i:panelI.slice(),reverseFaces:[6,9],...m});
}
function box(p,c,w,h,d,m=steel){
 const [x,y,z]=c;
 panel(p,[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],h,m);
}
function rod(p,a,b,w,d=w,m=steel){
 const l=sub(b,a),axis=unit(l); if(length(l)<1e-8)return;
 const u=mul(unit(cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[1,0,0])),w/2);
 const v=mul(unit(cross(u,axis)),d/2);
 panel(p,[sub(a,u),add(a,u),add(b,u),sub(b,u)],length(v)*2,m);
}
function ring(p,{y=0,r=10,topR=r,height=5,hole=0,topHole=hole,steps=32,x=0,z=0,m=steel,rot=0}={}){
 const v=[], i=[], reverseFaces=[], dy=height/2;
 for(let row=0;row<4;row++)for(let n=0;n<steps;n++){
  const a=rot+n*TAU/steps,rr=[r,topR,Math.max(hole,.001),Math.max(topHole,.001)][row];
  v.push(x+rr*Math.cos(a),y+(row%2?dy:-dy),z+rr*Math.sin(a));
 }
 for(let n=0;n<steps;n++){
  const k=(n+1)%steps,L=steps;
  if(hole||topHole)reverseFaces.push(i.length+18,i.length+21);
  i.push(n,L+n,L+k,n,L+k,k, L+n,3*L+n,3*L+k,L+n,3*L+k,L+k,
    2*L+n,n,k,2*L+n,k,2*L+k,2*L+n,3*L+k,3*L+n,2*L+n,2*L+k,3*L+k);
 }
 p.push({v,i,reverseFaces,...m});
}
function rect(w,d,y,x=0,z=0){return [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];}
function rails(p,pts,w,depth=w,m=edge){for(let j=0;j<4;j++)rod(p,pts[j],pts[(j+1)%4],w,depth,m);}
function roof(p,lower,upper,t,m){
 for(let j=0;j<4;j++){
  const k=(j+1)%4;
  panel(p,[lower[j],upper[j],upper[k],lower[k]],t,m);
  const mid=mul(add(upper[j],lower[j]),.5);
  rod(p,lower[j],mid,t*1.4,t*1.2,edge);
  const f=lower[j], g=lower[k];
  panel(p,[f,g,add(g,[0,-t*3,0]),add(f,[0,-t*3,0])],t*.65,m);
 }
}
function modelOf(p){
 const id=String(p?.model??"").toLowerCase(), text=[p?.url,p?.name,p?.group,p?.parent].map(x=>String(x??"").toLowerCase()).join(" ");
 const ids=["ventoutside","ventinside","hoodcenter","hoodoffset","ventcap","ventmesh","screw","rivet","pressscrew","foam","glue","sealant"];
 if(ids.includes(id))return id;
 if(/ventilyaczii|вентиляц|вент.?канал/.test(text)){
  if(/zon|зонт/.test(text))return /offset|эксцентр|eksczentr|смещ/.test(text)?"hoodoffset":"hoodcenter";
  if(/kolpak|колпак/.test(text))return /setkoj|сетк/.test(text)?"ventmesh":"ventcap";
  if(/reshet|реш[её]т/.test(text))return /vnutren|interior|внутрен/.test(text)?"ventinside":"ventoutside";
 }
 if(/press|psh|пш|прессшайб/.test(text))return "pressscrew";
 if(/krovelnyie-samorezy|кровельн.{0,18}саморез/.test(text))return "screw";
 if(/klepk|кл[её]пк|закл[её]п/.test(text))return "rivet";
 if(/germet|герметик/.test(text))return "sealant";
 if(/klej-pena|клей.пен/.test(text))return "glue";
 if(/montazhnaya-pena|монтажн.{0,8}пен/.test(text))return "foam";
 return null;
}
function numbers(p){
 const s=String(p?.name??"").toLowerCase().replace(/(\d),(\d)/g,"$1.$2");
 const pair=s.match(/(\d+(?:\.\d+)?)\s*(?:мм\s*)?[xх×*]\s*(\d+(?:\.\d+)?)/i);
 const diameter=Number(s.match(/[ø⌀ф]\s*(\d+(?:\.\d+)?)/)?.[1])||null;
 const volume=Number(s.match(/(\d+)\s*мл/)?.[1])||null;
 const f=pair?Number(pair[1]):null,g=pair?Number(pair[2]):null;
 return {f,g,diameter,volume};
}
function coat(p,fallback=steel){
 if(p.color)return {color:p.color,metal:.4,rough:.42};
 const id=String(p?.name??"").match(/(?:ral\s*|rr\s*)(\d{2,4})/i)?.[1];
 const pal={32:"#413328",7024:"#414749",8017:"#463026",6005:"#163d30",3005:"#61242e",5005:"#185780",9005:"#242424",9003:"#eae9e3",7016:"#2e3639",8007:"#745342",9010:"#f4f3e7"};
 return pal[id]?{color:pal[id],metal:.23,rough:.49}:fallback;
}
function grille(p,w,h,ext,m,bodyDepth){
 const z=clamp(bodyDepth ? bodyDepth*(ext ? .78 : .58) : (ext?29:19),14,130), f=clamp(w*.029,7,17), ss=w/2-f/2,sh=h/2-f/2;
 for(const x of [-ss,ss])box(p,[x,0,0],f,h,z,m);
 for(const y of [-sh,sh])box(p,[0,y,0],w-2*f,f,z,m);
 const d=z/2+2;
 for(const x of [-ss,ss])box(p,[x,0,d],f*1.22,h,2,m);
 for(const y of [-sh,sh])box(p,[0,y,d],w-2*f*1.22,f*1.22,2,m);
 const n=clamp(Math.round(h/(ext?28:17)),5,24);
 const step=(h-2*f)/n, slope=ext?10:4;
 for(let j=0;j<n;j++){
  const y=-h/2+f+(j+.53)*step,x=w/2-f;
  const outer=[[-x,y-step*.26,z*.43],[x,y-step*.26,z*.43],[x,y+slope,-z*.43],[-x,y+slope,-z*.43]];
  panel(p,outer,1.05,m);
  rod(p,outer[0],outer[1],1.3,1.2,edge);
 }
 for(const x of [-ss,ss])for(const y of [-sh,sh])box(p,[x,y,d+1.3],2.7,2.7,.65,dark);
}
function extractor(p,w,d,offset,m,size,height,shift){
 const H=clamp(height||w*.43,115,465), neck=clamp(size||w*.29,90,w*.62);
 const offX=offset?clamp(shift||w*.18,5,(w-neck)/2.3):0;
 const offZ=offset?Math.min(offX*.82,Math.max(0,(d-neck)/2-9)):0;
 const lower=rect(w,d,-H*.5), upper=rect(neck+14,Math.min(d*.82,neck+14),H*.46,offX,offZ);
 roof(p,lower,upper,1.25,m);
 rails(p,lower,5,6,edge);
 const y=H*.46, ringR=neck*.47, hole=ringR-1.6, upperD=Math.min(d*.82,neck+14);
 for(let j=0;j<40;j++){
  const at=(index,round)=>{
   const angle=(index/40)*2*Math.PI,c=Math.cos(angle),s=Math.sin(angle);
   const flat=1/Math.max(Math.abs(c)/(neck/2+7),Math.abs(s)/(upperD/2));
   const radius=round?ringR:flat;
   return [offX+c*radius,y,offZ+s*radius];
  };
  panel(p,[at(j,false),at(j+1,false),at(j+1,true),at(j,true)],1.05,m);
 }
 ring(p,{x:offX,z:offZ,y,r:ringR,height:H*.24,hole,steps:40,m});
 ring(p,{x:offX,z:offZ,y:y+H*.24-2,r:ringR+2,topR:ringR+1.2,height:3,hole,steps:40,m:edge});
}
function ventCap(p,w,d,mesh,m,height,pitch,eaves){
 const roofY=clamp(w*.33,85,220), aperture=clamp(height||roofY*.48,22,450), rise=clamp(pitch||roofY*.45,15,400), edgeY=-(aperture+rise)/2;
 const E=2*clamp(eaves||20,8,180);
 const base=rect(w,d,edgeY), topPosts=rect(w,d,edgeY+aperture),lower=rect(w+E,d+E,edgeY+aperture+5);
 const ridge=[[0,edgeY+aperture+rise,-d*.13],[.8,edgeY+aperture+rise,-d*.13],[.8,edgeY+aperture+rise,d*.13],[0,edgeY+aperture+rise,d*.13]];
 const lowerCollar=rect(w,d,edgeY-30);
 roof(p,lowerCollar,base,1.05,m);
 rails(p,base,5,8,edge);
 for(let j=0;j<4;j++){
  const foot=base[j], top=topPosts[j];
  const shoulder=[top[0]+Math.sign(top[0])*E*.33,top[1],top[2]+Math.sign(top[2])*E*.33];
  rod(p,foot,shoulder,mesh?21:31,mesh?4:5,m);
 }
 roof(p,lower,ridge,1.1,m);
 if(!mesh)return;
 rails(p,topPosts,4,5,edge);
 for(let j=0;j<4;j++){
  const a=base[j], b=base[(j+1)%4], v=sub(b,a), span=length(v);
  for(const t of [.20,.80]){
   const foot=add(a,mul(v,t));
   const top=add(add(a,mul(v,t+(t<.5?.19:-.19))),[0,aperture,0]);
   rod(p,foot,top,Math.min(21,span*.1),4,m);
  }
 }
 for(let j=0;j<4;j++){
  const k=(j+1)%4, a=base[j], b=base[k], direction=sub(b,a), n=clamp(Math.round(length(direction)/16),6,30);
  for(let n0=1;n0<n;n0++){
   const q=add(a,mul(direction,n0/n));
   rod(p,add(q,[0,3,0]),add(q,[0,aperture-3,0]),1.2,1.2,wire);
  }
  for(let y=13;y<aperture-2;y+=13)rod(p,add(a,[0,y,0]),add(b,[0,y,0]),1.2,1.2,wire);
 }
}
function helix(p,r,height,y,bottom,m){
 const turns=clamp(Math.round(height/(r*.97)),3,30), steps=turns*22, v=[],i=[],pitch=height/turns;
 for(let k=0;k<=steps;k++){
  const u=k/steps, a=TAU*turns*u,cy=y+height*u,root=bottom+(r-bottom)*clamp(u*4,0,1);
  const ridge=root+.33*r*Math.min(1,u*7,(1-u)*7),c=Math.cos(a),s=Math.sin(a);
  v.push(root*c,cy-.31*pitch,root*s,ridge*c,cy,ridge*s,root*c,cy+.31*pitch,root*s);
 }
 for(let k=0;k<steps;k++){
  const a=k*3,b=a+3;
  i.push(a,b,a+1,a+1,b,b+1, a+1,b+1,a+2,a+2,b+1,b+2);
 }
 p.push({v,i,...m});
}
function screw(p,d,h,press,m){
 const r=d*.41, y=-h*.45, sh=h*.84, tip=Math.min(h*.19,d*.95);
 ring(p,{r:r*.16,topR:r,y:y+tip/2,height:tip,steps:22,m:steel});
 ring(p,{r,y:y+tip+(sh-tip)/2,height:sh-tip,steps:22,m:steel});
 helix(p,r,sh-.38*d,y+.21*d,r*.2,edge);
 const top=y+sh;
 if(press){
  ring(p,{r:d*.96,topR:d*.95,y:top+.16*d,height:.32*d,steps:32,m});
  ring(p,{r:d*.74,topR:d*.48,y:top+.42*d,height:.24*d,steps:32,m});
  box(p,[0,top+.543*d,0],d*.61,.022*d,d*.12,dark);
  box(p,[0,top+.544*d,0],d*.12,.022*d,d*.61,dark);
 }else{
  ring(p,{r:d*.97,topR:d*.97,y:top+.13*d,height:.27*d,steps:32,m:dark});
  ring(p,{r:d*1.03,topR:d*.96,y:top+.33*d,height:.18*d,steps:32,m});
  ring(p,{r:d*.77,topR:d*.77,y:top+.72*d,height:.61*d,steps:6,m,rot:TAU/12});
  ring(p,{r:d*.77,topR:d*.64,y:top+1.045*d,height:.065*d,steps:6,m,rot:TAU/12});
 }
}
function rivet(p,d,h,m){
 const r=d*.48;
 ring(p,{r:r*.86,topR:r,y:-h*.27,height:h*.69,hole:r*.38,steps:32,m});
 ring(p,{r:d*.91,topR:d*.85,y:h*.12,height:h*.11,hole:r*.37,steps:32,m});
 ring(p,{r:r*.35,topR:r*.35,y:h*.17,height:h*.95,steps:24,m:edge});
 ring(p,{r:r*.65,topR:r*.55,y:-h*.63,height:d*.37,steps:24,m:edge});
}
function chemistry(p,id,volume){
 const seal=id==="sealant", rb=(seal?24:32)*Math.cbrt(volume/(seal?300:750)), H=(seal?175:235)*Math.cbrt(volume/(seal?300:750));
 const finish={color:seal?"#46545d":id==="foam"?"#35644e":"#77602c",metal:.16,rough:.56};
 const paper={color:seal?"#82949d":id==="foam"?"#789f84":"#aa8d4a",metal:.04,rough:.68};
 ring(p,{r:rb,height:H,y:-H*.06,steps:42,m:finish});
 ring(p,{r:rb+.35,height:H*.38,y:-H*.1,steps:42,m:paper});
 for(const offset of [-.32,-.27,.14]) ring(p,{r:rb+.45,height:H*.016,y:H*offset,steps:42,m:edge});
 ring(p,{r:rb+1,topR:rb,y:-H*.56,height:4,steps:42,m:steel});
 ring(p,{r:rb,topR:seal?rb*.38:rb*.57,y:H*.48,height:seal?8:13,steps:42,m:steel});
 if(seal){
  ring(p,{r:rb*.34,topR:rb*.1,y:H*.69,height:H*.35,steps:34,m:{color:"#d4d1c9",metal:.05,rough:.63}});
  ring(p,{r:rb*.11,topR:rb*.09,y:H*.87,height:4,steps:30,m:dark});
 }else{
  ring(p,{r:rb*.55,topR:rb*.46,y:H*.57,height:H*.13,hole:rb*.21,steps:34,m:edge});
  ring(p,{r:rb*.19,topR:rb*.19,y:H*.65,height:H*.065,steps:28,m:steel});
 }
}
export function hardware(product){
 const id=modelOf(product);if(!id)return null;
 const n=numbers(product), m=coat(product), parts=[];
 const provided=Array.isArray(product?.spec?.fields)?product.spec.fields:[];
 const dim=key=>product.params?.[key]??(Number(provided.find(f=>f.key===key)?.value)||0);
 const w=clamp(dim("width")||n.f||300,90,1200),d=clamp(dim("depth")||n.g||240,70,1000);
 if(id==="ventoutside"||id==="ventinside")grille(parts,w,d,id==="ventoutside",m,dim("height"));
 else if(id==="hoodcenter"||id==="hoodoffset")extractor(parts,clamp(n.f||dim("width")||550,220,1500),clamp(n.g||dim("depth")||410,160,1300),id==="hoodoffset",m,dim("diameter")||n.diameter,dim("height"),dim("shift"));
 else if(id==="ventcap"||id==="ventmesh")ventCap(parts,w,d,id==="ventmesh",m,dim("height"),dim("rise"),dim("overhang"));
 else if(id==="screw"||id==="pressscrew")screw(parts,clamp(n.f||n.diameter||dim("diameter")||4.8,2.4,8),clamp(n.g||(dim("depth")||(id==="pressscrew"?16:35)),7,100),id==="pressscrew",m);
 else if(id==="rivet")rivet(parts,clamp(n.f||n.diameter||dim("diameter")||4,2.4,10),clamp(n.g||dim("depth")||12,5,35),m);
 else if(id==="foam"||id==="glue"||id==="sealant")chemistry(parts,id,clamp(n.volume||dim("volume")||(id==="sealant"?300:750),90,1200));
 else return null;
 const titles={ventoutside:"Наружная вентиляционная решётка",ventinside:"Внутренняя вентиляционная решётка",hoodcenter:"Вытяжной зонт с центральным патрубком",hoodoffset:"Вытяжной зонт со смещённым патрубком",ventcap:"Открытый колпак на вентканал",ventmesh:"Колпак на вентканал с сеткой",screw:"Кровельный саморез с шайбой",pressscrew:"Саморез с прессшайбой",rivet:"Вытяжная заклёпка",foam:"Монтажная пена",glue:"Клей-пена",sealant:"Картридж кровельного герметика"};
 return {parts,family:titles[id]};
}
