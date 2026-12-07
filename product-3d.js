import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {chimney} from './geometry/chimney.js';
import {gutter} from './geometry/gutter.js';
import {profiles} from './geometry/profiles.js';
import {hardware} from './geometry/hardware.js';
const $=id=>document.getElementById(id);
const original='https://xn----8sbkfenolmf1bm6gwd.xn--p1ai';
function sourced(url){try{return new URL(url).origin===original?url:null}catch{return null}}
const swatches={7024:0x434a56,8017:0x533529,8007:0x714527,6005:0x1c4938,3005:0x611a2b,5005:0x194677,9003:0xf2f1e7,9005:0x252629,7016:0x303843,1014:0xdfcfaf};
function colorFor(p){const s=p.name.toLowerCase();const c=(s.match(/ral\s*(\d{4})/)||[])[1];return swatches[c]??(s.includes('rr32')?0x463329:0xabb5bd)}
function environment(renderer){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const g=c.getContext('2d');const v=g.createLinearGradient(0,0,0,256);
 v.addColorStop(0,'#e1e6f4');v.addColorStop(.33,'#697c9e');v.addColorStop(.56,'#424956');v.addColorStop(1,'#1c2028');g.fillStyle=v;g.fillRect(0,0,512,256);
 g.fillStyle='#fffbec';g.fillRect(38,38,95,31);g.fillStyle='#cee6ff';g.fillRect(310,52,108,38);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.mapping=T.EquirectangularReflectionMapping;
 const pm=new T.PMREMGenerator(renderer);const env=pm.fromEquirectangular(texture);texture.dispose();pm.dispose();return env.texture;
}
async function go(){
 const req=await fetch('./inventory.json');if(!req.ok)throw Error('catalog unavailable');
 const inv=await req.json();const key=new URLSearchParams(location.search).get('id');const modelKey=new URLSearchParams(location.search).get('model');const featured=modelKey?inv.findIndex(x=>x.model===modelKey&&x.kind==='family'):inv.findIndex(x=>x.model==='smokeMesh'&&x.kind==='family');const id=key===null?featured:Number(key);
 const p=Number.isInteger(id)&&id>=0&&id<inv.length?inv[id]:null;if(!p){$('state').textContent='Выберите изделие в каталоге.';return}
 $('model-name').textContent=p.name;document.title=p.name+' · Дом жестянщика';
 const real=sourced(p.image)&&!/(?:logo|logotip|no[-_]?image|placeholder)/i.test(new URL(p.image).pathname);
 const photo=p.kind==='family'&&p.model==='smokeMesh'?'dymnik-studio.webp':real?p.image:(/^configurator\/products\/[A-Za-z0-9]+\.webp$/.test(p.image||'')?p.image:null);
 if(photo){$('photo').src=photo;$('photo').alt='Изображение: '+p.name;$('photo').hidden=false;$('caption').textContent=real?'Изображение с оригинального сайта':'Иллюстрация из конфигуратора';$('photo').addEventListener('error',()=>{$('photo').hidden=true;$('caption').textContent='Изображение сейчас недоступно.'},{once:true})}else $('caption').textContent='Оригинал не показывает фото изделия. Форма на 3D-превью ориентировочная.';
 const source=sourced(p.url);if(source){$('original').href=source;$('original').hidden=false}
 const next=await fetch('./edition.json').then(r=>r.ok?r.json():null).catch(()=>null);
 const code=next?.mode;
 $('order').href=code==='fast'?'./modes/fast.html?product='+encodeURIComponent(p.name):code==='wizard'&&p.model?'./configurator/?product='+encodeURIComponent(p.model):code==='batch'?'./modes/list.html?product='+encodeURIComponent(p.name):'./order.html';
 const model=[chimney,gutter,profiles,hardware].map(f=>f(p)).find(x=>x?.parts?.length);
 if(!model){$('state').textContent='Пока доступно фото этого изделия. 3D-форма ещё не сверена.';return}
 $('model-family').textContent=p.category;
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch{$('state').textContent='3D недоступно в этом браузере. Фото справа.';return}
 const host=$('screen'), scene=new T.Scene();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.55));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
 renderer.setClearColor(0,0);host.append(renderer.domElement);
 scene.environment=environment(renderer);scene.environmentIntensity=1;
 scene.add(new T.HemisphereLight(0xe7eeff,0x444655,2.1));
 const light=new T.DirectionalLight(0xffefd7,2.45);light.position.set(4,7,5);scene.add(light);
 const rim=new T.DirectionalLight(0x9ec9ff,1.15);rim.position.set(-5,3,-4);scene.add(rim);
 const object=new T.Group();
 for(const part of model.parts){
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(part.v,3));geom.setIndex(part.i);geom.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({color:part.color??colorFor(p),metalness:part.metal??.52,roughness:part.rough??.39,side:T.DoubleSide});
  object.add(new T.Mesh(geom,mat));
 }
 const bounds=new T.Box3().setFromObject(object);const size=bounds.getSize(new T.Vector3()), center=bounds.getCenter(new T.Vector3());const s=3.25/Math.max(size.x,size.y,size.z,1);
 object.scale.setScalar(s);object.position.copy(center).multiplyScalar(-s);scene.add(object);
 const shadow=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=64;const a=c.getContext('2d'),g=a.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=g;a.fillRect(0,0,64,64);return c})());
 const floor=new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({map:shadow,transparent:true,opacity:.85,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-size.y*s*.5-.045;scene.add(floor);
 const camera=new T.PerspectiveCamera(36,1,.05,110);camera.position.set(4,3.15,5.1);
 const controls=new OrbitControls(camera,renderer.domElement);controls.minDistance=2;controls.maxDistance=14;controls.enablePan=false;controls.autoRotateSpeed=1.35;
 function draw(){renderer.render(scene,camera)}function resize(){const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()}
 controls.addEventListener('change',draw);new ResizeObserver(resize).observe(host);
 function view(x,y,z){camera.position.set(x,y,z);controls.update();draw()}
 $('reset').onclick=()=>view(4,3.15,5.1);$('top').onclick=()=>view(0,7,.01);
 let frame=0;function loop(){if(controls.autoRotate){controls.update();frame=requestAnimationFrame(loop)}}
 $('rotate').onclick=()=>{controls.autoRotate=!controls.autoRotate;$('rotate').setAttribute('aria-pressed',String(controls.autoRotate));cancelAnimationFrame(frame);if(controls.autoRotate)loop()};
 for(const id of ['rotate','top','reset'])$(id).disabled=false;
 $('state').hidden=true;resize();controls.update();
}
go().catch(()=>{$('state').textContent='Не удалось открыть 3D-модель. Фотографии доступны в каталоге.'});
