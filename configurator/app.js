"use strict";

const profiles = {
  sill: {name:"Оконный отлив", short:"Оконный отлив", sides:[["Задняя полка",25],["Полка отлива",150],["Капельник",30]], bends:[100,95], signs:[1,1], tilt:-90, icon:[[7,4],[7,15],[38,20],[38,32]], hint:"Для нижней части окна. Задайте заднюю полку, ширину отлива и высоту капельника."},
  outer: {name:"Наружный угол", short:"Наружный угол", sides:[["Левая полка",100],["Правая полка",100]], bends:[90], signs:[1], tilt:-45, icon:[[7,28],[25,9],[45,28]], hint:"Закрывает наружный стык. Угол измеряется между полками."},
  inner: {name:"Внутренний угол", short:"Внутренний угол", sides:[["Левая полка",100],["Правая полка",100]], bends:[90], signs:[-1], tilt:45, icon:[[7,9],[25,28],[45,9]], hint:"Закрывает внутренний стык. Угол измеряется между полками."},
  cap: {name:"Парапетная планка", short:"Парапет", sides:[["Левый борт",40],["Верхняя полка",220],["Правый борт",40]], bends:[90,90], signs:[1,1], tilt:-90, icon:[[9,29],[9,9],[42,9],[42,29]], hint:"Накрывает верх парапета. Задайте ширину верхней полки и оба борта."},
  ridge: {name:"Плоский конёк", short:"Конёк", sides:[["Левый скат",160],["Правый скат",160]], bends:[120], signs:[1], tilt:-30, icon:[[4,27],[25,13],[47,27]], hint:"Для стыка двух скатов крыши. Введите внутренний угол между скатами."},
  valley: {name:"Нижняя ендова", short:"Ендова", sides:[["Левый борт",20],["Левая полка",180],["Правая полка",180],["Правый борт",20]], bends:[90,135,90], signs:[-1,-1,-1], tilt:67.5, icon:[[5,9],[11,22],[25,29],[39,22],[45,9]], hint:"Для внутреннего стыка кровли. Размеры бортов и полок задаются отдельно."},
  house: {name:"Парапет домиком",sides:[["Левый борт",35],["Левый скат",130],["Правый скат",130],["Правый борт",35]],bends:[115,130,115],signs:[1,1,1],tilt:-90,icon:[[6,32],[6,22],[26,10],[46,22],[46,32]],hint:"Укажите оба ската и борты продольного профиля."},
  custom: {name:"Деталь по чертежу", short:"По чертежу", icon:[[15,4],[34,4],[41,11],[41,32],[15,32],[15,4],[34,4],[34,11],[41,11]], hint:"Приложите свой чертёж. Длину и количество укажите в форме, остальные размеры — в файле или комментарии."},
};
// Cross-sections are visual references. Each angle is the inside angle at the next bend.
const profileShapes={
  baseDrip:{
    sides:[["Верхний монтажный борт",28],["Наклонная полка",200],["Лицевой капельник",36],["Подгиб",13]],
    bends:[104,104,75],signs:[1,1,1],tilt:-90
  },
  windowFrame:{
    sides:[["Нахлёст на фасад",85],["Откос",115],["Монтажный борт",20]],
    bends:[90,92],signs:[1,-1],tilt:0
  },
  seamCover:{
    sides:[["Левый край",27],["Левый уступ",20],["Верхняя накладка",75],["Правый уступ",20],["Правый край",27]],
    bends:[135,135,135,135],signs:[-1,1,1,-1],tilt:0
  },
  panelEnd:{
    sides:[["Нижний возврат",12],["Нижняя полка",42],["Торец панели",100],["Верхняя полка",42],["Верхний возврат",12]],
    bends:[90,90,90,90],signs:[-1,-1,-1,-1],tilt:90
  },
  plainFascia:{
    sides:[["Полка к свесу",95],["Лицевая полка",145],["Подгиб",12]],
    bends:[90,94],signs:[1,1],tilt:0
  },
  steppedFascia:{
    sides:[["Верхняя полка",90],["Верхний борт",50],["Ступень",27],["Нижний борт",100],["Подгиб",20]],
    bends:[90,120,120,94],signs:[1,-1,1,1],tilt:0
  },
  rakeTrim:{
    sides:[["Кромка ската",20],["Полка ската",100],["Торцевая полка",80],["Нижний подгиб",10]],
    bends:[145,90,105],signs:[-1,1,1],tilt:35
  },
  dripEdge:{
    sides:[["Монтажная полка",100],["Сливная полка",50],["Носик",15],["Подгиб",10]],
    bends:[117,110,45],signs:[1,-1,-1],tilt:0
  },
  ridgeCrown:{
    sides:[["Левый скат",120],["Левая ступень",23],["Верхняя площадка",30],["Правая ступень",23],["Правый скат",120]],
    bends:[135,110,110,135],signs:[-1,1,1,-1],tilt:-20
  },
  valleyCover:{
    sides:[["Левое крыло",110],["Левая ступень",20],["Центральная площадка",30],["Правая ступень",20],["Правое крыло",110]],
    bends:[132,140,140,132],signs:[-1,1,1,-1],tilt:0
  },
  hipCover:{
    sides:[["Левый подгиб",14],["Левый скат",155],["Правый скат",155],["Правый подгиб",14]],
    bends:[110,158,110],signs:[1,1,1],tilt:-81
  },
  panelCover:{
    sides:[["Левый капельник",15],["Левый борт",55],["Верхняя полка",260],["Правый борт",88],["Правый капельник",15]],
    bends:[137,93,87,137],signs:[1,1,1,1],tilt:-133
  },
  coverWithStrip:{
    sides:[["Левый край",17],["Левый борт",48],["Верхняя полка",220],["Правый борт",43],["Зацеп планки",15],["Подгиб зацепа",10]],
    bends:[138,90,90,88,91],signs:[1,1,1,1,-1],tilt:-132
  },
  standingCover:{
    sides:[["Левый борт",40],["Левая полка",112],["Высота фальца",24],["Головка фальца",8],["Возврат фальца",24],["Правая полка",112],["Правый борт",40]],
    bends:[93,90,90,90,90,93],signs:[1,-1,1,1,-1,1],tilt:-90
  },
  picketChannel:{
    sides:[["Левый завальцованный край",9],["Левое ребро",14],["Левая лицевая полка",42],["Левое ребро канавки",9],["Дно канавки",17],["Правое ребро канавки",9],["Правая лицевая полка",42],["Правое ребро",14],["Правый завальцованный край",9]],
    bends:[132,135,132,132,132,132,135,132],signs:[-1,1,1,-1,-1,1,1,-1],tilt:0
  },
};
Object.assign(profiles,profileShapes);
const $ = id => document.getElementById(id);
const number = (value, digits = 2) => new Intl.NumberFormat("ru-RU", {maximumFractionDigits:digits}).format(value);
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const settings = new Map();
const query = new URLSearchParams(location.search);
const namedProduct = query.get("product");
let category = Object.hasOwn(departments, query.get("category")) ? query.get("category") : "all";
let profileId;
let currentStep = 1;
let unlockedStep = 1;
let sizeMode = "0";
let ownDimensions = {};
let file = null;
let draft = null;
let dimensionFields = [];
let presets = [];
let optionFields = [];
let extraParts = [];
const configuredOptions = ["qty","material","thick","color","coating","customColor","capColor","capCustomColor","article"];

$("capColor").replaceChildren(...Array.from($("color").options, option => option.cloneNode(true)));
const initialOptions = Object.fromEntries(configuredOptions.map(id => [id, $(id).value]));

function product(id = profileId) {
  const item = catalog[id];
  return {...profiles[item.profile || (item.custom ? "custom" : "")], ...item};
}

function fieldsFor(item) {
  if (!item.sides) return (item.fields || []).map(field => ({
    ...field, unit:field.unit || (field.key === "angle" ? "°" : "мм"), id:"dim-" + field.key
  }));
  return [
    {id:"length",label:"Длина детали",value:item.length ?? 2000,min:1,max:12000,unit:"мм"},
    ...item.sides.map(([label,value], index) => ({id:"side-" + index,label,value,min:1,max:3000,unit:"мм"})),
    ...item.bends.map((value, index) => ({
      id:"angle-" + index,label:"Внутренний угол " + letters[index] + "–" + letters[index + 1],
      value,min:10,max:179,unit:"°",angle:true
    }))
  ];
}

function formatValue(value, unit) {
  if (!Number.isFinite(value)) return "—";
  return number(value) + (unit === "°" ? "°" : " " + unit);
}

function sizeText(item, values) {
  if (item.custom) return "По вашему чертежу";
  if (item.sides) return "Длина " + formatValue(values.length, "мм");
  if (values["dim-width"] && values["dim-depth"]) {
    return number(values["dim-width"]) + " × " + formatValue(values["dim-depth"], "мм");
  }
  if (item.assembly === "gutter") return formatValue(values["dim-diameter"], "мм") + " × " + formatValue(values["dim-depth"], "мм");
  const fields = fieldsFor(item);
  return fields.slice(0, 2).map(({id,unit}) => formatValue(values[id], unit)).join(" · ");
}

function presetsFor(item, fields) {
  const defaults = Object.fromEntries(fields.map(({id,value}) => [id,value]));
  if (!fields.length) return [];
  return item.sizes ? item.sizes.map(([width,depth]) => ({...defaults,"dim-width":width,"dim-depth":depth})) : [defaults];
}

function element(tag, text, className) {
  const result = document.createElement(tag);
  if (text) result.textContent = text;
  if (className) result.className = className;
  return result;
}

function productImage(id, lazy = true) {
  const image = new Image(390, 214);
  image.src = "products/" + id + ".webp";
  image.alt = "";
  image.loading = lazy ? "lazy" : "eager";
  image.decoding = "async";
  return image;
}

const entries = Object.entries(catalog);
const catalogTabs = [["all","Все изделия"], ...Object.entries(departments)];
for (const [id,label] of catalogTabs) {
  const button = element("button",label);
  button.type = "button";
  button.dataset.department = id;
  button.addEventListener("click", () => {
    category = id;
    renderCatalog();
  });
  $("catalog").append(button);
}

const descriptions = {
  chimney:"Для труб и дымоходов", fence:"Для столбов и ограждений",
  drain:"Для водосточной системы", air:"Для вентиляционных каналов",
  facade:"Для фасадов и окон", roof:"Для кровли и парапетов",
  supplies:"Крепёж и расходные материалы", custom:"Прикрепите свой файл к заявке"
};

function searchTerms(value) {
  return value.toLocaleLowerCase("ru").replaceAll("ё","е").trim().split(/\s+/).filter(Boolean);
}

function renderCatalog() {
  const terms = searchTerms($("search").value);
  for (const button of $("catalog").children) button.setAttribute("aria-pressed", String(button.dataset.department === category));
  const matching = entries.filter(([,item]) => {
    if (category !== "all" && item.category !== category) return false;
    const searchText = searchTerms(item.name + " " + departments[item.category]).join(" ");
    return terms.every(term => searchText.includes(term));
  });
  $("profiles").replaceChildren();
  $("catalogStatus").textContent = matching.length ? "Изделий в разделе: " + matching.length : "По этому запросу ничего не найдено. Измените поиск или раздел.";
  for (const [id] of matching) {
    const item = product(id);
    const fields = fieldsFor(item);
    const example = presetsFor(item, fields)[0];
    const card = element("button", "", "product-card");
    card.type = "button";
    card.dataset.product = id;
    const thumb = element("span", "", "product-thumb");
    thumb.append(productImage(id));
    const details = element("span", "", "product-details");
    const title = element("span", item.name, "product-title");
    const description = element("span", item.hint || descriptions[item.category], "product-description");
    const size = element("span", item.custom ? "" : sizeText(item, example), "product-size");
    const action = element("span", "Настроить", "product-action");
    const arrow = element("span", "→");
    arrow.setAttribute("aria-hidden", "true");
    action.append(arrow);
    details.append(title, description);
    if (!item.custom) details.append(size);
    details.append(action);
    card.append(thumb, details);
    card.addEventListener("click", () => selectProduct(id));
    $("profiles").append(card);
  }
}
$("search").addEventListener("input", renderCatalog);

function valuesOf(fields) {
  return Object.fromEntries(fields.map(({id}) => [id,$(id).value]));
}

function saveSettings() {
  if (!profileId) return;
  if (sizeMode === "other") ownDimensions = valuesOf(dimensionFields);
  settings.set(profileId, {
    sizeMode, ownDimensions:{...ownDimensions},
    options:Object.fromEntries(configuredOptions.map(id => [id,$(id).value])),
    extras:Object.fromEntries(extraParts.map(({id}) => [id,$(id).value]))
  });
}

function numericField({id,label,value,min,max,unit,step = "any"}) {
  const fieldLabel = element("label", label + ", " + unit);
  const input = element("input");
  Object.assign(input,{id,type:"number",min,max,step,value,required:true});
  fieldLabel.append(input);
  return fieldLabel;
}

function renderSizeChoices() {
  const host = $("sizePresets");
  host.replaceChildren();
  host.hidden = !presets.length;
  if (!presets.length) return;
  const item = product();
  const options = presets.map((values,index) => [String(index),sizeText(item,values)]);
  options.push(["other","Другой размер"]);
  const group = element("div", "", "size-options");
  for (const [value,label] of options) {
    const button = element("button", label);
    button.type = "button";
    button.dataset.size = value;
    button.addEventListener("click", () => chooseSize(value));
    group.append(button);
  }
  host.append(element("p","Вариант размера","field-label"),group);
}

function chooseSize(mode) {
  if (!presets.length) return;
  if (mode === "other" && sizeMode !== "other" && !Object.keys(ownDimensions).length) ownDimensions = valuesOf(dimensionFields);
  if (mode !== "other" && sizeMode === "other") ownDimensions = valuesOf(dimensionFields);
  sizeMode = mode;
  const values = mode === "other" ? ownDimensions : presets[Number(mode)];
  for (const {id} of dimensionFields) {
    $(id).value = values[id] ?? presets[0][id];
    $(id).readOnly = mode !== "other";
  }
  $("angleDetails").open = mode === "other";
  for (const button of $("sizePresets").querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.size === mode));
  update();
}

const accessoryIds = {
  gutter:["gutterPlug","splice","bracket"],
  pipe:["pipeClamp","elbow","drainEnd"]
};

function renderAccessories(saved = {}) {
  const ids = accessoryIds[profileId] || [];
  extraParts = ids.map(id => ({id:"extra-" + id, part:catalog[id]}));
  $("extrasBlock").hidden = !ids.length;
  $("extras").replaceChildren();
  for (const {id,part} of extraParts) {
    $("extras").append(numericField({id,label:part.name,value:saved[id] ?? 0,min:0,max:10000,step:1,unit:"шт."}));
  }
}

function selectProduct(id) {
  saveSettings();
  profileId = id;
  const item = product();
  const saved = settings.get(id);
  const options = {...initialOptions,color:item.defaultColor || initialOptions.color,capColor:"#654a40",...saved?.options};
  for (const option of configuredOptions) $(option).value = options[option];
  dimensionFields = fieldsFor(item);
  presets = presetsFor(item, dimensionFields);
  ownDimensions = {...saved?.ownDimensions};
  sizeMode = saved?.sizeMode ?? "0";
  $("sides").replaceChildren(...dimensionFields.filter(field => field.id !== "length" && !field.angle).map(numericField));
  $("angles").replaceChildren(...dimensionFields.filter(field => field.angle).map(numericField));
  $("angleDetails").hidden = !item.bends?.length;
  $("lengthLabel").hidden = !item.sides;
  $("qtyLabel").textContent = item.quoteOnly ? "Колпаков в заказе, шт." : "Количество, шт.";
  $("dimensionsTitle").textContent = item.quoteOnly ? "Посадочное место и нащельники" : item.custom ? "Количество изделий" : "Размеры и количество";
  $("dimensionHint").textContent = item.custom ? "Размеры можно указать в своём файле на следующем шаге." : "Выберите предложенный размер или задайте свои значения.";
  $("finishPanel").hidden = Boolean(item.quoteOnly || item.custom || item.supply);
  $("capFinish").hidden = !item.quoteOnly;
  $("supplyOptions").hidden = !item.supply;
  $("orderAttachment").hidden = !item.custom;
  $("optionHint").textContent = item.custom ? "Для расчёта приложите один файл со своим чертежом, эскизом или фото." :
    item.quoteOnly ? "Выберите цвет колпака." :
    item.supply ? "Уточните марку или артикул, если они для вас важны." : "Выберите металл, толщину и покрытие.";
  optionFields = item.quoteOnly ? ["capCustomColor"] : item.custom || item.supply ? [] : ["customColor"];
  renderAccessories(saved?.extras);
  renderSizeChoices();
  if (sizeMode === "other") chooseSize("other");
  else chooseSize(sizeMode);
  $("recapImage").replaceChildren(productImage(id,false));
  if(id!=="custom"){const preview=document.createElement("a");preview.className="text-btn";preview.textContent="Открыть в 3D";preview.href="../product-3d.html?model="+encodeURIComponent(id);$("recapImage").append(preview)}
  unlockedStep = 2;
  showStep(2);
}

function selectedText(id) {
  return $(id).selectedOptions[0].textContent;
}

function invalidMessage(message, field) {
  $("stepError").textContent = message;
  $("stepError").hidden = false;
  if (field) {
    const details = field.closest("details");
    if (details) details.open = true;
    field.focus();
    if (!field.validity.valid) field.reportValidity();
  }
  return false;
}

function validate(step) {
  if (step === 2) {
    const bad = [...dimensionFields.map(({id}) => id), "qty"].map($).find(field => !field.validity.valid);
    if (bad) return invalidMessage("Проверьте размеры и количество.", bad);
    const item = product();
    const value = id => $("dim-" + id)?.valueAsNumber || 0;
    const diameter = value("diameter");
    const tooWide = item.assembly === "flashing" && item.kind === "round" && diameter >= Math.min(value("width"),value("depth"));
    const doesNotFit = item.assembly === "extractor" && (diameter >= value("depth") || diameter + 2 * value("shift") >= value("width"));
    if (tooWide || doesNotFit) return invalidMessage("Уменьшите диаметр или увеличьте основание, чтобы патрубок поместился.", $("dim-diameter"));
  }
  if (step === 3) {
    for (const id of optionFields) {
      const field = $(id);
      if (!field.parentElement.hidden && !field.value.trim()) return invalidMessage("Укажите название цвета или код.", field);
    }
    const bad = extraParts.map(({id}) => $(id)).find(field => !field.validity.valid);
    if (bad) return invalidMessage("Укажите целое количество дополнительных деталей. Введите 0, чтобы пропустить позицию.", bad);
    if (product().custom && !file) return invalidMessage("Прикрепите свой чертёж, эскиз или фото.", $("file"));
  }
  return true;
}

function showStep(step, focus = true) {
  currentStep = step;
  $("stepError").hidden = true;
  $("choose").hidden = step !== 1;
  $("builder").hidden = step === 1;
  $("builder").dataset.currentStep = step;
  for (const button of document.querySelectorAll("[data-step]")) {
    const index = Number(button.dataset.step);
    button.disabled = index > unlockedStep;
    button.classList.toggle("visited", index < step);
    if (index === step) button.setAttribute("aria-current","step");
    else button.removeAttribute("aria-current");
  }
  for (const panel of document.querySelectorAll("[data-panel]")) panel.hidden = Number(panel.dataset.panel) !== step;
  $("next").hidden = step === 4;
  $("next").firstChild.textContent = step === 2 ? "К комплектации " : "Проверить заявку ";
  $("prepare").hidden = step !== 4;
  $("recapActions").hidden = step !== 4;
  const url = new URL(location.href);
  if (step === 1) url.searchParams.delete("product");
  else url.searchParams.set("product",profileId);
  if (url.href !== location.href) history.replaceState(null,"",url);
  if (step > 1) update();
  if (focus) {
    const heading = step === 1 ? $("catalogTitle") : document.querySelector("[data-panel='" + step + "'] h2");
    heading.focus({preventScroll:true});
    document.querySelector(".stepper").scrollIntoView({block:"start"});
  }
}

function navigate(step) {
  for (let index = Math.max(2,currentStep); index < step; index++) {
    if (currentStep !== index) showStep(index,false);
    if (!validate(index)) return;
  }
  unlockedStep = Math.max(unlockedStep,step);
  showStep(step);
}

document.querySelector(".stepper").addEventListener("click",event => {
  const button = event.target.closest("button[data-step]");
  if (!button) return;
  navigate(Number(button.dataset.step));
});
$("back").addEventListener("click", () => navigate(currentStep - 1));
$("next").addEventListener("click", () => navigate(currentStep + 1));
$("recapActions").addEventListener("click", event => {
  const button = event.target.closest("button[data-edit]");
  if (button) navigate(Number(button.dataset.edit));
});

function attachmentRows() {
  return product().custom && file ? [["Вложение",file.name]] : [];
}

function dimensionRows() {
  const rows = [["Количество", $("qty").validity.valid ? formatValue($("qty").valueAsNumber,"шт.") : "—"]];
  for (const {id,label,unit} of dimensionFields) rows.push([label,$(id).validity.valid ? formatValue($(id).valueAsNumber,unit) : "—"]);
  return rows;
}

function extraRows() {
  const diameter = $("dim-diameter")?.valueAsNumber;
  return extraParts.filter(({id}) => $(id).validity.valid && $(id).valueAsNumber > 0).map(({id,part}) => {
    const dimensions = part.fields.map(field => formatValue(field.key === "diameter" ? diameter : field.value, field.key === "angle" ? "°" : "мм"));
    return [part.name, formatValue($(id).valueAsNumber,"шт.") + " · " + dimensions.join(" / ")];
  });
}

function optionRows() {
  const item = product();
  if (item.custom) return attachmentRows();
  if (item.supply) return $("article").value.trim() ? [["Артикул или марка",$("article").value.trim()]] : [];
  if (item.quoteOnly) return [["Цвет",$("capColor").value === "custom" ? $("capCustomColor").value.trim() || "—" : selectedText("capColor")]];
  const rows = [["Материал",selectedText("material")],["Толщина",selectedText("thick") + " мм"]];
  if ($("material").value === "paint") {
    rows.push(["Цвет",$("color").value === "custom" ? $("customColor").value.trim() || "—" : selectedText("color")],
      ["Сторона покрытия",selectedText("coating")]);
  }
  return rows;
}

function update() {
  const item = product();
  const coated = $("material").value === "paint";
  for (const label of document.querySelectorAll(".coated")) label.hidden = !coated;
  $("customColorLabel").hidden = !coated || $("color").value !== "custom";
  $("capCustomLabel").hidden = $("capColor").value !== "custom";
  $("capChip").style.background = $("capCustomLabel").hidden ? $("capColor").value : "";
  $("finishChip").style.background = $("customColorLabel").hidden ? $("color").value : "";
  $("recapName").textContent = item.name;
  $("recapCategory").textContent = departments[item.category];
  const rows = dimensionRows();
  if (currentStep === 2 && rows.length > 4) {
    rows.splice(1,rows.length-1,["Размер",sizeText(item,Object.fromEntries(dimensionFields.map(({id}) => [id,$(id).valueAsNumber])))]);
  }
  if (currentStep >= 3) rows.push(...optionRows(),...extraRows());
  $("recapRows").replaceChildren(...rows.map(([label,value]) => {
    const row = element("div");
    row.append(element("dt",label),element("dd",value));
    return row;
  }));
}
$("builder").addEventListener("input",() => {
  $("stepError").hidden = true;
  update();
});

function setFile(next) {
  file = next;
  $("fileStatus").textContent = next ? next.name + " · " + formatValue(next.size / 1024,"КБ") : "";
  $("removeFile").hidden = !next;
  update();
}
$("file").addEventListener("change", () => {
  const next = $("file").files[0];
  setFile(null);
  if (!next) return;
  if (!/\.(pdf|docx|dxf|dwg|png|jpe?g|webp)$/i.test(next.name) || next.size < 1 || next.size > 10 * 1024 * 1024) {
    $("file").value = "";
    $("fileStatus").textContent = "Выберите непустой файл из списка форматов размером до 10 МБ.";
    return;
  }
  setFile(next);
});
$("removeFile").addEventListener("click", () => {
  $("file").value = "";
  setFile(null);
});

function textForOrder() {
  const item = product();
  const text = ["Здравствуйте! Прошу рассчитать стоимость.", "",
    "Раздел: " + departments[item.category], "Изделие: " + item.name,
    ...dimensionRows().map(([label,value]) => label + ": " + value),
    ...optionRows().map(([label,value]) => label + ": " + value)
  ];
  const extras = extraRows();
  if (extras.length) text.push("", "Дополнительные детали",...extras.map(([label,value]) => "— " + label + ": " + value));
  if ($("comments").value.trim()) text.push("", "Комментарий: " + $("comments").value.trim());
  text.push("", "Имя: " + ($("customer").value.trim() || "—"), "Для связи: " + $("contact").value.trim());
  return text.join("\n");
}

$("builder").addEventListener("submit",event => {
  event.preventDefault();
  if (currentStep < 4) {
    navigate(currentStep + 1);
    return;
  }
  if (!validate(4)) return;
  const attachment = product().custom ? file : null;
  const body = textForOrder();
  const subject = "Заявка на изготовление: " + product().name;
  draft = {subject,body,file:attachment};
  $("letterHint").textContent = attachment
    ? "Это демо. Выбранный файл останется у вас и попадёт только в скачанный черновик."
    : "Это демо. Черновик можно скачать, но он не будет отправлен.";
  $("saveLetter").hidden = false;
  $("letterBody").textContent = body;
  $("letterStatus").textContent = "";
  $("letter").showModal();
});
function download(blob,name) {
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
}
$("closeLetter").addEventListener("click",()=>$("letter").close());
function base64(bytes) {
  const chunks=[];
  for (let i=0;i<bytes.length;i+=8192) chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
  return btoa(chunks.join(""));
}
const encode = value => base64(new TextEncoder().encode(value));
const foldLines = value => value.match(/.{1,76}/g)?.join("\r\n") || "";
async function makeLetter({subject, body, file}) {
  const separator="draft_"+crypto.randomUUID();
  const subjectHeader=Array.from(subject).reduce((words,character,i)=>{
    if (i%10 === 0) words.push("");
    words[words.length-1]+=character;
    return words;
  },[]).map(word=>"=?UTF-8?B?"+encode(word)+"?=").join("\r\n ");
  const contents=[
    "Subject: "+subjectHeader,
    "MIME-Version: 1.0",
    "X-Unsent: 1",
    'Content-Type: multipart/mixed; boundary="'+separator+'"',
    "",
    "--"+separator,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    foldLines(encode(body.replace(/\r?\n/g,"\r\n")))
  ];
  if (file) {
    const name=file.name;
    const escaped=encodeURIComponent(name).replace(/['()*]/g,character=>"%"+character.charCodeAt(0).toString(16).toUpperCase());
    const fallback=name.replace(/[^\w. -]/g,"_").slice(-120) || "attachment";
    contents.push(
      "--"+separator,
      "Content-Type: application/octet-stream",
      "Content-Transfer-Encoding: base64",
      "Content-Disposition: attachment; filename*=UTF-8''"+escaped+";",
      ` filename="${fallback}"`,
      "",
      foldLines(base64(new Uint8Array(await file.arrayBuffer())))
    );
  }
  contents.push("--"+separator+"--","");
  return new Blob([contents.join("\r\n")],{type:"message/rfc822"});
}
$("saveLetter").addEventListener("click",async()=>{
  const button=$("saveLetter");
  button.disabled=true;
  try {
    download(await makeLetter(draft),"dom-zhestyanshchika-demo.eml");
    $("letterStatus").textContent="Файл письма скачан. Проверьте вложения в почтовом приложении перед отправкой.";
  } catch {
    $("letterStatus").textContent="Не удалось скачать черновик. Попробуйте ещё раз.";
  } finally {
    button.disabled=false;
  }
});

if (Object.hasOwn(catalog, namedProduct)) category = catalog[namedProduct].category;
renderCatalog();
if (Object.hasOwn(catalog, namedProduct)) selectProduct(namedProduct);
else showStep(1, false);
