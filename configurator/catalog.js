"use strict";

const departments = {
  chimney: "Дымоходы", fence: "Заборы", drain: "Водостоки",
  air: "Вентиляция", facade: "Фасады", roof: "Кровля", supplies: "Крепёж и химия",
  custom: "По чертежу"
};

const field = (key, label, value, min=5, max=2000) => ({key,label,value,min,max});
const widthField = (value=390) => field("width","Ширина основания A",value);
const depthField = (value=390) => field("depth","Длина основания B",value);
const heightField = (label="Высота H",value=250) => field("height",label,value);
const diameterField = (value=100) => field("diameter","Диаметр Ø",value);
const hoodFields = [
  widthField(),depthField(),heightField("Просвет до крыши H",135),
  field("rise","Подъём крыши P",110,10,600),field("overhang","Свес с каждой стороны S",45,5,300)
];
const pipeFields = [diameterField(),field("depth","Длина L",1000,30,6000)];
const ventFields = [widthField(300),depthField(220),heightField("Глубина корпуса H",65)];
const chimneySizes = [[390,390],[520,390],[520,520],[650,390]];

const catalog = {};
function add(id, category, name, options={}) {
  catalog[id]={category,name,short:name,...options};
}
function smoke(id,name,kind,hint) {
  add(id,"chimney",name,{assembly:"hood",kind,fields:hoodFields,sizes:chimneySizes,hint});
}
smoke("smoke","Дымник простой","open","Четырёхскатная крыша, четыре стойки и открытая посадочная рамка.");
smoke("smokeMesh","Дымник с сеткой","mesh","Сетка заполняет боковые проёмы между стойками.");
smoke("smokeGrille","Дымник с решёткой","grille","Решётки с горизонтальными ламелями в боковых проёмах.");
smoke("smokeTrim","Дымник с нащельником","trim","Вокруг основания добавлена накладная планка.");
for (const [id,name] of [["casing","Кожух простой"],["casingDeco","Кожух фигурный"],["casingSeam","Кожух под фальц"]]) {
  add(id,"chimney",name,{assembly:"casing",kind:id,fields:[widthField(),depthField(),heightField("Высота кожуха H",550)]});
}
add("flashRound","chimney","Фартук для круглого дымохода",{assembly:"flashing",kind:"round",fields:[widthField(500),depthField(500),diameterField(160),heightField("Высота воротника H",130)]});
for (const [id,name] of [["flashRect","Фартук для прямоугольного дымохода"],["flashSeam","Фартук под фальц"]]) {
  add(id,"chimney",name,{assembly:"flashing",kind:id,fields:[widthField(500),depthField(500),heightField("Высота борта H",100)]});
}

for (const [id,name] of [["postCap","Колпак на кирпичный столб"],["postLight","Колпак с подсветкой"]]) {
  add(id,"fence",name,{assembly:"post",kind:id,photo:id==="postCap" ? "Форма по фото из каталога" : undefined,defaultColor:id==="postCap" ? "#496e52" : undefined,fields:[widthField(),depthField(),field("rise","Подъём крыши P",id==="postCap" ? 176 : 105,10,600),field("overhang","Свес с каждой стороны S",25,5,300)]});
}
add("postTrim","fence","Колпак с нащельником",{
  assembly:"tieredPost", quoteOnly:true, photo:"Форма по фото от заказчика",
  fields:[
    field("width","Ширина посадочного места",390,50,2000),
    field("depth","Длина посадочного места",390,50,2000),
    {...field("tiers","Нащельников на колпак",3,1,20),unit:"шт.",step:1}
  ],
  hint:"Низкая крышка, ярусные нащельники и нижняя юбка."
});
add("fenceFlat","fence","Парапет плоский",{profile:"cap",length:1250,sides:[["Левый борт",35],["Ширина верхней полки",125],["Правый борт",35]]});
add("fenceHip","fence","Парапет двухскатный",{profile:"hipCover"});
add("fenceHouse","fence","Парапет домиком",{profile:"house"});
add("picket","fence","Евроштакетник",{profile:"picketChannel",length:1500,
  hint:"П-образная планка с продольной канавкой и загнутыми краями."});

const gutterWidth=field("diameter","Ширина желоба",125,25,1200);
const outletDiameter=diameterField(90);
const fittingAngle=field("angle","Угол поворота",60,10,165);
const waterItems=[
  ["gutter","Желоб водосточный",[gutterWidth,{...pipeFields[1],value:3000}]],
  ["outlet","Воронка выпускная к желобу",[gutterWidth,field("outlet","Диаметр выпуска",90,10,1200)]],
  ["collector","Воронка водосборная",[widthField(250),depthField(210),heightField("Высота воронки",180),outletDiameter]],
  ["splice","Соединитель желоба",[gutterWidth,field("depth","Длина соединителя",75,10,1000)]],
  ["gutterPlug","Заглушка желоба",[gutterWidth]],
  ["bracket","Крюк короткий для желоба",[gutterWidth,field("depth","Ширина крюка",25,5,150)]],
  ["gutterAngle","Угол желоба",[gutterWidth,{...fittingAngle,value:90}]],
  ["pipe","Труба водосточная",pipeFields],
  ["pipeClamp","Хомут водосточной трубы",[outletDiameter,field("depth","Ширина хомута",25,5,150)]],
  ["elbow","Колено водосточной трубы",[outletDiameter,fittingAngle]],
  ["tee","Тройник водосточной трубы",[outletDiameter,field("depth","Длина корпуса",285,160,1500),field("angle","Угол ответвления",60,45,90)]],
  ["drainEnd","Сливной отвод",[outletDiameter,{...fittingAngle,value:75},field("depth","Длина выпускного участка",130,15,1000)]]
];
for (const [id,name,fields] of waterItems) {
  const photo=["bracket","elbow"].includes(id) ? "Форма по фото из каталога" : undefined;
  add(id,"drain",name,{fields,assembly:id,photo,defaultColor:photo ? "#654a40" : undefined});
}

for (const [id,name] of [["ventOutside","Вентиляционная решётка наружная"],["ventInside","Вентиляционная решётка внутренняя"]]) {
  add(id,"air",name,{assembly:"vent",kind:id,fields:ventFields});
}
add("hoodCenter","air","Вытяжной зонт концентрический",{assembly:"extractor",fields:[widthField(550),depthField(420),heightField("Высота H",270),diameterField(160)]});
add("hoodOffset","air","Вытяжной зонт эксцентрический",{assembly:"extractor",kind:"offset",fields:[widthField(550),depthField(420),heightField("Высота H",270),diameterField(160),field("shift","Смещение патрубка от центра",80,0,500)]});
add("ventCap","air","Колпак на вентканал простой",{assembly:"hood",kind:"open",fields:hoodFields});
add("ventMesh","air","Колпак на вентканал с сеткой",{assembly:"hood",kind:"mesh",fields:hoodFields});

for (const [id,name,profile] of [
  ["sill","Оконный отлив","sill"],["baseDrip","Отлив цоколя","baseDrip"],["windowTrim","Обрамление окна","windowFrame"],
  ["coverStrip","Нащельник","seamCover"],["outer","Наружный угол","outer"],["inner","Внутренний угол","inner"],
  ["endTrim","Торцевая заглушка сэндвич-панели","panelEnd"]
]) add(id,"facade",name,{profile});

add("snowSeam","roof","Снегозадерживатель для фальцевой кровли",{assembly:"snowGuard",kind:"seam",fields:[pipeFields[1],heightField("Высота опоры",125)]});
add("snowTile","roof","Снегозадерживатель для профлиста и металлочерепицы",{assembly:"snowGuard",fields:[pipeFields[1],heightField("Высота опоры",125)]});
for (const [id,name,profile] of [
  ["fascia","Лобовая планка простая","plainFascia"],["fasciaDeco","Лобовая планка фигурная","steppedFascia"],
  ["wind","Ветровая планка","rakeTrim"],["drip","Капельник","dripEdge"],
  ["ridge","Коньковая планка простая","ridge"],["ridgeDeco","Коньковая планка фигурная","ridgeCrown"],
  ["valley","Внутренняя ендова","valley"],["valleyOuter","Наружная ендова","valleyCover"],
  ["cap","Парапет плоский","cap"],["roofHip","Парапет двухскатный","hipCover"],["roofHouse","Парапет домиком","house"],
  ["roofSeam","Парапет с фальцем","standingCover"],["roofStrip","Парапет с планкой","coverWithStrip"],["roofPanel","Парапет для сэндвич-панели","panelCover"]
]) add(id,"roof",name,{profile});

for (const [id,name] of [
  ["screw","Кровельные саморезы"],["rivet","Вытяжные клёпки"],["pressScrew","Саморезы ПШ и ПШС"],
  ["foam","Монтажная пена"],["glue","Клей-пена"],["sealant","Кровельный герметик"]
]) {
  const packaged=["foam","glue","sealant"].includes(id);
  const fields=packaged ? [{...field("volume","Объём упаковки",id==="sealant" ? 300 : 750,50,1400),unit:"мл",step:1}] :
    [field("diameter","Диаметр",id==="rivet" ? 4 : 4.8,1,16),field("depth","Длина",id==="rivet" ? 10 : 35,3,200)];
  add(id,"supplies",name,{supply:true,assembly:packaged ? "package" : "fastener",kind:id,fields});
}
add("custom","custom","Деталь по своему чертежу",{custom:true,hint:"Приложите чертёж, эскиз или фото и укажите нужное количество."});


// Reference status shown with the model. The link register is maintained separately from the shop.
for(const [id,item] of Object.entries(catalog)) {
  if(!item.custom && !item.photo && !["smokeTrim","postLight","roofStrip"].includes(id)) item.reference=true;
}
