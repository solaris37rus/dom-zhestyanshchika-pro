// Original, approximate visual meshes based on catalog forms. Millimetres, Y up.
const sub=(a,b)=>a.map((v,k)=>v-b[k]);
const add=(a,b)=>a.map((v,k)=>v+b[k]);
const mul=(a,n)=>a.map(v=>v*n);
const mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const Y=[0,1,0];
const edges=n=>Array.from({length:n},(_,i)=>[i,(i+1)%n]);
const rest=(a,y)=>[a[0],y,a[2]];
const shift=(a,y)=>add(a,[0,y,0]);
const rectangle=(w,d,y)=>[[-w/2,y,-d/2],[-w/2,y,d/2],[w/2,y,d/2],[w/2,y,-d/2]];
const rgb={
  3005:"#672c36",5005:"#155591",6005:"#294c3a",7024:"#505860",8007:"#775244",
  8017:"#503832",9003:"#e5e6e2",9005:"#242628",3011:"#833438",7004:"#a1a5a9",
  7035:"#c4c6c3",1014:"#dfca9b",1015:"#e2d4b5",3009:"#74423d",8019:"#493936"
};
function create(color,metal=.65,rough=.37){return {v:[],i:[],color,metal,rough};}
function verts(part,a){const start=part.v.length/3;for(const p of a)part.v.push(...p);return start;}
function cap(part,offset,n,reverse=false){
 for(let k=1;k+1<n;k++)part.i.push(offset,...(reverse?[offset+k+1,offset+k]:[offset+k,offset+k+1]));
}
function quad(part,a,b,c,d){ const i=verts(part,[a,b,c,d]);part.i.push(i,i+1,i+2,i,i+2,i+3); }
function panel(part,face,t=.8){
 let n=norm(cross(sub(face[1],face[0]),sub(face[2],face[0])));
 t=part.sheet??t;
 let f=face.map(a=>sub(a,mul(n,t)));const a=verts(part,face),b=verts(part,f),k=face.length;
 cap(part,a,k);
 if(!part.coatedInside)for(let j=0;j<k-2;j++)(part.reverseFaces??=[]).push(part.i.length+j*3);
 cap(part,b,k,true);
 for(const [i,j] of edges(k))part.i.push(a+j,a+i,b+i,a+j,b+i,b+j);
}
function ring(part,w,d,y,w2,d2,y2,t=.85) {
 const a=rectangle(w,d,y),b=rectangle(w2,d2,y2);
 for(const [i,j] of edges(4))panel(part,[a[i],a[j],b[j],b[i]],t);
}
function bar(part,a,b,w,h,or=Y){
 const dir=norm(sub(b,a)); if(Math.hypot(...sub(b,a))<.0005)return;
 if(Math.abs(dot(dir,or))>.997)or=[1,0,0];
 const u=mul(norm(cross(dir,or)),w/2),v=mul(norm(cross(dir,u)),h/2);
 const pts=[add(u,v),sub(u,v),mul(add(u,v),-1),sub(v,u)];
 const start=verts(part,pts.map(x=>add(x,a))),end=verts(part,pts.map(x=>add(x,b)));
 cap(part,start,4);cap(part,end,4,true);
 for(const [i,j] of edges(4))part.i.push(start+j,start+i,end+i,start+j,end+i,end+j);
}
function wire(part,a,b,r=.9,N=6){
 const delta=sub(b,a),direction=norm(delta); 
 if(Math.hypot(...delta)<.0005)return;
 const u=norm(cross(direction,Math.abs(direction[1])>.98?[1,0,0]:Y)),v=cross(direction,u);
 const offsets=Array.from({length:N},(_,i)=>add(mul(u,r*Math.cos(i*2*Math.PI/N)),mul(v,r*Math.sin(i*2*Math.PI/N))));
 const A=verts(part,offsets.map(x=>add(x,a))),B=verts(part,offsets.map(x=>add(x,b)));
 cap(part,A,N,true);cap(part,B,N);
 for(const [i,j] of edges(N))part.i.push(A+i,A+j,B+j,A+i,B+j,B+i);
}
function fold(part,section,length,t=.9){
 for(let k=0;k<section.length-1;k++){
  const [x,y]=section[k],[u,v]=section[k+1];
  panel(part,[[x,y,-length/2],[x,y,length/2],[u,v,length/2],[u,v,-length/2]],t);
 }
}
function screw(part,a,r=2.2){
 wire(part,a,shift(a,1.3),r,8);
 bar(part,add(a,[-r*.58,1.36,0]),add(a,[r*.58,1.36,0]),.65,.18);
}
function finish(name){
 const s=name.toLowerCase(),ral=(s.match(/\bral\s*(\d{4})/)||[])[1];
 if(ral)return {color:rgb[ral]||"#62727a",metal:.48,rough:.36};
 if(/rr\s*32/.test(s))return {color:"#3d2c28",metal:.48,rough:.36};
 if(/нержав/.test(s))return {color:"#c1cbd2",metal:.88,rough:.25};
 return {color:"#a0a9ae",metal:.87,rough:.45};
}
function clipRoofFace(face,axis,sign,half,keepOpening){
 const clipped=[];
 const distance=p=>(sign*p[axis]-half)*(keepOpening?1:-1);
 for(let i=0;i<face.length;i++){
  const a=face[i],b=face[(i+1)%face.length], an=distance(a),bn=distance(b);
  if(an<0)clipped.push(a);
  if((an<0)!==(bn<0))clipped.push(mix(a,b,an/(an-bn)));
 }
 return clipped;
}
function roofPanels(body,face,opening){
 if(!opening){panel(body,face,1.05);return;}
 let remaining=face;
 for(const [axis,sign] of [[0,1],[0,-1],[2,1],[2,-1]]){
  const exposed=clipRoofFace(remaining,axis,sign,opening,false);
  if(exposed.length>2)panel(body,exposed,1.05);
  remaining=clipRoofFace(remaining,axis,sign,opening,true);
 }
}
function hip(body,seams,w,d,y,h,opening=0){
 const base=rectangle(w,d,y),s=Math.abs(w-d)/2;
 const ridged=s>2;
 let A=w>=d?[-s,y+h,0]:[0,y+h,-s],B=w>=d?[s,y+h,0]:[0,y+h,s];
 if(!ridged){A=[0,y+h,0];B=A;}
 const roofs= !ridged?edges(4).map(([i,j])=>[base[i],base[j],A]):w>=d?[
  [base[0],base[1],A],[base[1],base[2],B,A],[base[2],base[3],B],[base[3],base[0],A,B]
 ]:[
  [base[0],base[1],B,A],[base[1],base[2],B],[base[2],base[3],A,B],[base[3],base[0],A]
 ];
 for(const face of roofs)roofPanels(body,face,opening);
 ring(body,w,d,y-15,w,d,y,1);
 ring(body,w-5,d-5,y-17,w,d,y-15,.85);
 for(const [i,j] of edges(4)){
  bar(seams,shift(base[i],-13.8),shift(base[j],-13.8),2.7,2.1);
  let p=ridged?(w>=d?(i<2?A:B):(i===0||i===3?A:B)):A;
  const a=shift(mix(base[i],p,.022),1.25);
  if(opening&&Math.max(Math.abs(p[0]),Math.abs(p[2]))<opening){
   const end=Math.max(...[0,2].map(axis=>(Math.abs(base[i][axis])-opening)/(Math.abs(base[i][axis])-Math.abs(p[axis]))));
   p=mix(base[i],p,end);
  }
  const b=shift(p,1.25);
  bar(seams,a,b,4,.9);bar(seams,shift(a,1),shift(b,1),1.1,2.5);
 }
 const ridge=(a,b)=>{bar(seams,shift(a,1.45),shift(b,1.45),5,1.4);bar(seams,shift(a,2.9),shift(b,2.9),1.3,1.8);};
 if(ridged&&!opening)ridge(A,B);
 if(ridged&&opening<s&&opening>0){
  ridge(A,mix(A,B,(s-opening)/(2*s)));
  ridge(mix(A,B,(s+opening)/(2*s)),B);
 }
}
function foldedSupports(part,fast,w,d,y0,y1,reach,width){
 const corners=rectangle(w-10,d-10,y0);
 for(const [a,b] of edges(4)){
  const p=corners[a], tangent=norm(sub(corners[b],p)), out=cross(tangent,Y);
  const lower=add(p,mul(tangent,5));
  const upper=add(rest(lower,y1),mul(out,reach));
  const lip=mul(tangent,width), flange=mul(out,-10);
  panel(part,[lower,add(lower,lip),add(upper,lip),upper],1.05);
  panel(part,[lower,upper,add(upper,flange),add(lower,flange)],1.05);
  panel(part,[lower,add(lower,flange),add(add(lower,lip),flange),add(lower,lip)],1.05);
  screw(fast,add(add(lower,mul(lip,.5)),flange),2.1);
 }
}
function visibleFasteners(part,w,d,y,number=2){
 const outline=rectangle(w,d,y);
 for(const [i,j] of edges(4)){
  const a=outline[i],b=outline[j],out=cross(norm(sub(b,a)),Y);
  for(let n=1;n<=number;n++){
   const center=add(mix(a,b,n/(number+1)),mul(out,.14));
   wire(part,center,add(center,mul(out,1.5)),2.2,10);
  }
 }
}
function archedSupport(part,fast,anchor,out,y0,y1,reach){
 const side=cross(Y,out),thickness=part.sheet??1.05;
 const section=[[-28,-5],[-28,0],[-21,1],[-16,3.6],[16,3.6],[21,1],[28,0],[28,-5]];
 const at=t=>add(rest(anchor,y0+(y1-y0)*t),mul(out,reach*(.18*t+.82*t*t)));
 const place=(center,x,z)=>add(add(center,mul(side,x)),mul(out,z));
 const steps=26;
 for(let row=0;row<steps;row++){
  const a=at(row/steps),b=at((row+1)/steps);
  for(let k=1;k<section.length;k++){
   const [x,z]=section[k-1],[u,v]=section[k];
   panel(part,[place(a,x,z),place(a,u,v),place(b,u,v),place(b,x,z)],thickness);
  }
 }
 for(const [t,x] of [[.055,-14],[.055,14],[.947,-14],[.947,14]]){
  const base=place(at(t),x,3.6);
  wire(fast,base,add(base,mul(out,1.4)),2.25,10);
 }
}
function tieredCap(part,details,inner,fast,w,d,count){
 const bottom=6,first=44,step=34,outer=80;
 ring(part,w+22,d+22,0,w,d,bottom,1);
 ring(part,w,d,bottom,w,d,first-10,1.1);
 ring(inner,w-8,d-8,bottom,w-8,d-8,first+count*step+12,.9);
 const sections=[];
 for(let i=0;i<count;i++){
  const y=first+i*step,band=create(part.color,part.metal,part.rough);
  band.sheet=part.sheet;
  band.role="tier";
  ring(band,w+outer-7,d+outer-7,y-2,w+outer,d+outer,y,.85);
  ring(band,w+outer,d+outer,y,w+outer,d+outer,y+16,1.05);
  ring(band,w+outer,d+outer,y+16,w-9,d-9,y+20,1.05);
  visibleFasteners(fast,w+outer,d+outer,y+9);
  sections.push(band);
 }
 const capY=first+(count-1)*step+48;
 ring(part,w+30,d+30,capY-28,w+30,d+30,capY,1.1);
 const lid=rectangle(w+30,d+30,capY),peak=[0,capY+19,0];
 for(const [i,j] of edges(4)){
  panel(part,[lid[i],lid[j],peak],1.05);
  bar(details,shift(lid[i],.8),shift(peak,.8),2,.7);
 }
 visibleFasteners(fast,w+30,d+30,capY-14);
 return {family:"fence-tiered-cap",parts:centered([part,...sections,details,inner,fast]),datum:rectangle(w,d,bottom)};
}
function meshFrame(frame,mesh,fast,w,d,y0,y1){
 const edge=rectangle(w,d,y0);
 for(const [a,b] of edges(edge.length)){
  const p=edge[a],q=edge[b],along=norm(sub(q,p)),outside=cross(along,Y);
  const pts=(u,y,v=0)=>add(rest(mix(p,q,u),y),mul(outside,v));
  const len=Math.hypot(...sub(q,p));
  for(const y of [y0,y1])bar(frame,pts(0,y),pts(1,y),7,17);
  for(const z of [0,1])bar(frame,pts(z,y0),pts(z,y1),17,7,outside);
  for(const y of [y0,y1])for(const t of [.09,.5,.91]){
   const center=pts(t,y,3.55);
   wire(fast,center,add(center,mul(outside,1.1)),1.9,8);
  }
  const H=y1-y0, pitch=12;
  for(const direction of [-1,1]) for(let intercept=-H+2;intercept<len+H-2;intercept+=pitch){
   const from=Math.max(0,direction>0?-intercept:intercept-len);
   const to=Math.min(H,direction>0?len-intercept:intercept);
   if(to-from>2)wire(mesh,pts((intercept+from*direction)/len,y0+from,direction*.60),pts((intercept+to*direction)/len,y0+to,direction*.60),.77,5);
  }
 }
}
function crossGrille(frames,blades,w,d,y0,y1){
 const corners=rectangle(w,d,y0), band=17, aperture=y1-y0-20;
 for(const [a,b] of edges(4)){
  const p=corners[a], q=corners[b], span=Math.hypot(...sub(q,p));
  const tangent=norm(sub(q,p)), out=cross(tangent,Y);
  const at=(x,y,z=0)=>add(add(rest(p,y),mul(tangent,x)),mul(out,z));
  for(const y of [y0+6,y1-6])bar(frames,at(0,y),at(span,y),8,12);
  for(const x of [8,span-8])bar(frames,at(x,y0),at(x,y1),16,8,out);
  const pitch=85, limit=span-16, run=aperture*.58;
  for(const direction of [-1,1]) for(let x=-run;x<limit+run;x+=pitch){
   const from=Math.max(0,direction===1?-x:x-limit);
   const to=Math.min(run,direction===1?limit-x:x);
   if(to-from<10)continue;
   const lower=at(8+x+direction*from,y0+10+aperture*from/run,direction*1.2);
   const upper=at(8+x+direction*to,y0+10+aperture*to/run,direction*1.2);
   bar(blades,lower,upper,blades.sheet??.8,band);
  }
 }
}
function collarCorners(w,d){return [Math.atan2(d,w),Math.atan2(d,-w),Math.atan2(-d,-w),Math.atan2(-d,w)];}
const TWO_PI=Math.PI*2;
function collarAngles(w,d){
 const angles=Array.from({length:48},(_,i)=>i*TWO_PI/48);
 return [...new Set([...angles,...collarCorners(w,d).map(a=>(a+TWO_PI)%TWO_PI)].map(a=>Math.round(a*1e6)/1e6))].sort((a,b)=>a-b);
}
function circularPoint(radius,y,angle){return [radius*Math.cos(angle),y,radius*Math.sin(angle)];}
function collarSurface(part,w,d,y,r){
 const angles=collarAngles(w,d);
 const outer=a=>circularPoint(1/Math.max(Math.abs(Math.cos(a))/(w/2),Math.abs(Math.sin(a))/(d/2)),y,a);
 for(const [i,j] of edges(angles.length)){
  const a=angles[i],b=angles[j];
  panel(part,[outer(b),outer(a),circularPoint(r,y,a),circularPoint(r,y,b)]);
 }
}
function chimneyScreen(part,w,d,seat,r){
 const screen=create(part.color,part.metal,part.rough);
 screen.sheet=part.sheet;screen.coatedInside=true;screen.role="screen";
 const width=w-10,depth=d-10;
 ring(screen,width,depth,seat-9,width,depth,seat);
 if(r)collarSurface(screen,width,depth,seat,r);
 else ring(screen,width,depth,seat,width*.59,depth*.59,seat);
 return screen;
}
function chimneyPassage(part,hardware,seat,peak,r){
 const passage=create(part.color,part.metal,part.rough);
 passage.sheet=part.sheet;passage.role="outlet";
 const upper=peak+r*.71, angle=Array.from({length:48},(_,i)=>i*TWO_PI/48);
 for(const [i,j] of edges(angle.length)){
  const a=angle[i],b=angle[j];
  panel(passage,[circularPoint(r,seat-11,a),circularPoint(r,upper,a),circularPoint(r,upper,b),circularPoint(r,seat-11,b)]);
 }
 collarSurface(passage,r*2+26,r*2+26,peak+1,r);
 const cap=create(part.color,part.metal,part.rough);
 cap.sheet=part.sheet;cap.role="outletCap";
 const capBase=upper+r*.60+15;
 for(const p of rectangle(r*1.45,r*1.45,upper-3))bar(passage,p,rest(p,capBase-2),5,5);
 hip(cap,hardware,r*2.55,r*2.55,capBase,r*.36);
 return [passage,cap];
}
function capBands(part,w,d,y0,y1){
 const bandWidth=28, bands=4, interval=(y1-y0)/bands;
 const stack=[];
 for(let index=0;index<bands;index++){
  const level=y0+index*interval, shape=create(part.color,part.metal,part.rough);
  shape.sheet=part.sheet;shape.role="trimBand";
  const hem=Math.min(14,interval*.48);
  ring(shape,w+bandWidth-4,d+bandWidth-4,level,w+bandWidth,d+bandWidth,level+2);
  ring(shape,w+bandWidth,d+bandWidth,level+2,w+bandWidth,d+bandWidth,level+hem);
  ring(shape,w+bandWidth,d+bandWidth,level+hem,w-8,d-8,level+hem+2);
  stack.push(shape);
 }
 return stack;
}
function centered(parts){
 const nonempty=parts.filter(p=>p.i.length);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of nonempty)for(let k=0;k<p.v.length;k++){const a=k%3;lo[a]=Math.min(lo[a],p.v[k]);hi[a]=Math.max(hi[a],p.v[k]);}
 const c=lo.map((x,i)=>(x+hi[i])/2);
 for(const p of nonempty)for(let k=0;k<p.v.length;k++)p.v[k]-=c[k%3];
 return nonempty;
}
export function chimney(p){
 if(!p)return null;
 const n=String(p.name||""), s=[n,p.group,p.model,p.url].join(" ").toLowerCase();
 const by=(path,ru)=>p.categoryId===path||p.spec?.category===(path.endsWith("zaborov")?"fence":"chimney")||s.includes("/"+path+"/")||String(p.category||"").toLowerCase().includes(ru);
 const isChimney=by("elementyi-dyimoxodov","дымоход"),isFence=by("elementyi-zaborov","забор");
 if(!isChimney&&!isFence)return null;
 const spec=p.spec||{}, field=(key,fallback)=>{const a=spec.fields?.find?.(f=>f.key===key)?.value;return Number.isFinite(a)&&a>0?a:fallback};
 const A=p.params?.width,B=p.params?.depth;
 const a=n.match(/(\d{2,4})\s*[x×х]\s*(\d{2,4})/i),w=A??(a?+a[1]:field("width",390)),d=B??(a?+a[2]:field("depth",390)),finishSpec=p.color?{...finish(s),color:p.color,metal:p.finish==="zinc"?.83:.52}:finish(s);
 const {color,metal,rough}=finishSpec,part=create(color,metal,rough),details=create(color,metal,Math.min(.6,rough+.07));
 const inner=create("#4e585c",.83,.45), hardware=create("#9aa4a9",.81,.36),wireMat=create("#55616a",.8,.43);
 part.sheet=p.thickness;details.sheet=p.thickness;
 let family, datum;
 if(isFence&&/парапет|parapet/.test(s)){
  const width=p.params?.width??Number((n.match(/(\d{2,4})\s*мм/i)||[])[1]||125);
  const lengthMatch=n.match(/(\d+[.,]\d+|\d+)\s*м(?!м)/iu);
  const length=p.params?.length??(lengthMatch?Number(lengthMatch[1].replace(",","."))*1000:1250);
  const half=width/2;
  const peak=/fencehip|двухскат/.test(s)?width*.20:/fencehouse|домиком/.test(s)?width*.31:0;
  fold(part,[[-half-15,-43],[-half-6,-37],[-half,-31],[-half,0],...(peak?[[0,peak]]:[]),[half,0],[half,-31],[half+6,-37],[half+15,-43]],length,1.05);
  if(peak)bar(details,[0,peak+1,-length/2],[0,peak+1,length/2],3,1.8);
  fold(details,[[-half-13,-42],[-half-11,-38]],length,.9);fold(details,[[half+11,-38],[half+13,-42]],length,.9);
  family=peak?"pitched-parapet":"flat-parapet";
 }else if(isFence&&/колпак|kolpak/.test(s)){
  if(/posttrim|нащельн/.test(s)){
   return tieredCap(part,details,inner,hardware,w,d,field("tiers",3));
  }else if(/postlight|подсвет/.test(s)){
   ring(part,w,d,0,w,d,48,1);
   const lights=create("#f9d793",.08,.22);
   ring(lights,w-12,d-12,47,w-12,d-12,63,2.1);
   ring(details,w-17,d-17,48,w-17,d-17,63,.75);
   const over=2*field("overhang",35);
   hip(part,details,w+over,d+over,78,field("rise",105));
   return {family:"fence-lit-cap",parts:centered([part,details,lights]),datum:rectangle(w,d,0)};
  }else{
   ring(part,w,d,0,w,d,49,1.08);ring(details,w+1,d+1,0,w+9,d+9,3,1);
  const over=2*field("overhang",35);
  ring(part,w,d,49,w+over-2,d+over-2,62,.9);
  hip(part,details,w+over,d+over,68,field("rise",142));
  ring(inner,w-20,d-20,49,w-28,d-28,53,1.15);
  for(const a of rectangle(w-8,d-8,48))screw(hardware,a,2);
   datum=rectangle(w,d,0);
   family="fence-post-cap";
  }
 }else if(isChimney&&/дымник|dyimnik|smoke/.test(s)){
  const type=({smoke:"open",smokeMesh:"mesh",smokeGrille:"grille",smokeTrim:"trim"})[p.model];
  if(!type)return null;
  const height=field("height",125),base=60,roof=base+height+13,over=field("overhang",54),hh=field("rise",110);
  if(type==="mesh"){
   ring(part,w+112,d+112,0,w+12,d+12,14,1);
   ring(details,w+107,d+107,-1.8,w+112,d+112,0,1.02);
   ring(part,w+12,d+12,14,w+12,d+12,base-5,1.05);
   ring(details,w+15,d+15,base-7,w+12,d+12,base-5,1);
   ring(part,w+12,d+12,base-5,w,d,base-4,1);
  }else{
   ring(part,w+58,d+58,0,w+22,d+22,26,1);ring(details,w+56,d+56,-1,w+58,d+58,0,1.02);
   ring(part,w+22,d+22,26,w,d,base-4,1.05);
  }
  ring(part,w,d,base-4,w-19,d-19,base,1.05);ring(inner,w-19,d-19,base,w-19,d-19,base-8,.9);
  datum=rectangle(w,d,base-4);
  const components={}, bands=[];
  if(type==="trim"){
   const flashing=create(color,metal,rough);
   flashing.sheet=part.sheet;
   ring(flashing,w+58,d+58,12,w+58,d+58,base+2);
   ring(flashing,w+58,d+58,base+2,w-8,d-8,base+9);
   bands.push(...capBands(part,w+36,d+36,base+16,roof-10));
   components.flashing=flashing;
  }
  const outlet=p.addons?.outlet?Math.min(71,w*.18,d*.18):0;
  hip(part,details,w+over*2,d+over*2,roof,hh,outlet?outlet+2:0);
  const extras=[];
  if(p.addons?.screen||outlet)extras.push(chimneyScreen(part,w,d,base-11,outlet));
  if(outlet)extras.push(...chimneyPassage(part,details,base-11,roof+hh,outlet));
  if(p.addons?.mesh??(type==="mesh")){
   const meshRails=create(color,metal,rough);
   meshFrame(meshRails,wireMat,hardware,w-24,d-24,base+9,roof-23);
   components.meshRails=meshRails;
   components.mesh=wireMat;
  }
  if(type==="mesh"){
   const supports=create(color,metal,rough);
   supports.sheet=part.sheet;
   components.curvedSupports=supports;
   visibleFasteners(hardware,w+over*2,d+over*2,roof-8,3);
   const offset=Math.min(8.5,over/3);
   const corners=rectangle(w+offset*2,d+offset*2,base);
   for(const [a,b] of edges(4)){
    const c=corners[a],e=corners[b],outward=cross(norm(sub(e,c)),Y);
    for(const t of [.22,.78])archedSupport(supports,hardware,mix(c,e,t),outward,base-4,roof-10,Math.max(1,over-offset-1.5));
   }
  }else{
   const supports=create(color,metal,rough);
   supports.sheet=part.sheet;
   const reach=type==="trim"?0:Math.max(4,over-9);
   foldedSupports(supports,hardware,w,d,base,roof-7,reach,type==="grille"?40:34);
   components.foldedSupports=supports;
   if(type==="grille"){
    const frames=create(color,metal,.43),blades=create(color,metal,.56);
    frames.sheet=part.sheet;blades.sheet=part.sheet;
    crossGrille(frames,blades,w-22,d-22,base+2,roof-13);
    components.grilleFrame=frames;
    components.crossGrille=blades;
   }
  }
  for(const [role,component] of Object.entries(components))component.role=role;
  return {family:"chimney-cap-"+type,parts:centered([part,details,inner,hardware,...Object.values(components),...bands,...extras]),datum};
 }else if(isChimney&&/кожух|kozhux/.test(s)){
  const H=field("height",380), ornament=/deco|фигур/.test(s), standing=/seam|фальц/.test(s);
  ring(part,w,d,0,w,d,H-15);
  ring(details,w+28,d+28,0,w,d,9);
  ring(part,w,d,H-15,w+17,d+17,H-6);
  ring(part,w+17,d+17,H-6,w-15,d-15,H);
  if(ornament||standing){
   for(const sign of [-1,1]){
    for(const x of [-w*.28,0,w*.28])bar(details,[x,9,sign*d/2],[x,H-19,sign*d/2],3,5);
    for(const z of [-d*.28,0,d*.28])bar(details,[sign*w/2,9,z],[sign*w/2,H-19,z],3,5);
   }
  }
  const clearance=ornament?95:72;
  foldedSupports(details,hardware,w-18,d-18,H-2,H+clearance-5,standing?0:6,standing?13:21);
  if(ornament){
   for(const band of capBands(part,w,d,H+5,H+clearance-9)) {
    const offset=part.v.length/3;
    for(const position of band.v)part.v.push(position);
    for(const start of band.reverseFaces??[])(part.reverseFaces??=[]).push(part.i.length+start);
    for(const index of band.i)part.i.push(offset+index);
   }
  }
  hip(part,details,w+58,d+58,H+clearance,ornament?19:27);
  datum=rectangle(w,d,0);
  family="chimney-casing";
 }else if(isChimney&&/фартук|fartuk/.test(s)){
  const H=field("height",98), round=/round|кругл/.test(s), standing=/seam|фальц/.test(s);
  if(round){
   const radius=field("diameter",160)/2, count=40;
   const circle=(r,y)=>Array.from({length:count},(_,i)=>{const b=i/count*Math.PI*2;return [Math.cos(b)*r,y,Math.sin(b)*r]});
   const flareRadius=radius+Math.min(H*.52,84,Math.max(.1,Math.min(w,d)*.5-radius-12));
   const circ=circle(flareRadius,4), rim=circle(radius,H), flare=circle(flareRadius+4,1);
   const outer=circle(flareRadius,0).map(([x,y,z])=>{const f=1/Math.max(Math.abs(x)/(w/2),Math.abs(z)/(d/2));return [x*f,y,z*f]});
   for(const [a,b] of edges(count)){
    panel(part,[outer[b],outer[a],flare[a],flare[b]],.95);
    panel(part,[flare[b],flare[a],circ[a],circ[b]],.85);
    panel(part,[circ[b],circ[a],rim[a],rim[b]],.95);
    wire(details,rim[a],rim[b],1.2,5);
   }
  }else{
   ring(part,w+125,d+125,0,w,d,2,.85);ring(details,w+125,d+125,0,w+115,d+115,-4,1.1);ring(part,w,d,2,w,d,H,.95);
   ring(details,w,d,H,w-7,d-7,H-3);
   datum=rectangle(w,d,2);
   if(standing)for(const x of [-w/2-45,w/2+45]){
    const end=d/2+57;
    panel(details,[[x,1,-end],[x,1,end],[x,17,end],[x,17,-end]]);
    panel(details,[[x,17,-end],[x,17,end],[x+Math.sign(x)*6,17,end],[x+Math.sign(x)*6,17,-end]]);
   }
  }
  family="chimney-flashing";
 }else if(isFence&&/picket|штакет/.test(s)){
  fold(part,[[-65,-3],[-59,1],[-56,9],[-49,16],[-16,16],[-12,12],[12,12],[16,16],[49,16],[56,9],[59,1],[65,-3]],spec.length||1500,.85);
  family="picket";
 }else return null;
 return {family,parts:centered([part,details,inner,hardware,wireMat]),datum};
}
