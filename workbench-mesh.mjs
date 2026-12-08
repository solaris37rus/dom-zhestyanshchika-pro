import {chimney} from './geometry/chimney.js?v=project-20261208-11';
import {gutter} from './geometry/gutter.js?v=project-20261208-11';
import {profiles} from './geometry/profiles.js?v=project-20261208-11';
import {hardware} from './geometry/hardware.js?v=project-20261208-11';

export const paints = {
  zinc: ['Оцинковка', '#acb5b9'], '7024': ['RAL 7024', '#484c53'],
  '8017': ['RAL 8017', '#4b3530'], '9003': ['RAL 9003', '#efefea'],
  '3005': ['RAL 3005', '#632e38'], '6005': ['RAL 6005', '#2a4b40'],
  '5005': ['RAL 5005', '#25517a'], '8007': ['RAL 8007', '#754c35'],
  '9005': ['RAL 9005', '#262626'], '7016': ['RAL 7016', '#374047'],
  rr32: ['RR 32', '#46342f'], stainless: ['Нержавеющая сталь', '#c1cbd2'],
  brownPhoto: ['Коричневый по фото', '#58473e'],
  greenPhoto: ['Зелёный по фото', '#285447'],
  graphitePhoto: ['Графит по фото', '#414d56'],
  winePhoto: ['Красный по фото', '#67343c'],
  darkPhoto: ['Тёмный по фото', '#292c2e'],
  metalPhoto: ['Серебристый по фото', '#acb5b9']
};

export function meshFor(product, values, finish, thickness, addons) {
  const coating = paints[finish];
  const fields = product.fields.map(field => ({...field, value:values[field.key]}));
  const spec = {...product.spec, fields, length:values.length ?? product.spec?.length};
  const record = {...product, params:values, spec, thickness,
    color:coating?.[1], finish, addons};
  for (const make of [chimney, gutter, profiles, hardware]) {
    const mesh = make(record);
    if (mesh?.parts?.length) return mesh;
  }
  return null;
}

export function defaultValues(product) {
  return Object.fromEntries(product.fields.map(field => [field.key, field.value]));
}

export function sectionBounds(parts) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const {v} of parts) for (let i=0; i<v.length; i++) {
    const axis = i%3;
    min[axis] = Math.min(min[axis], v[i]);
    max[axis] = Math.max(max[axis], v[i]);
  }
  return {min,max,span:max.map((n,i)=>n-min[i])};
}
