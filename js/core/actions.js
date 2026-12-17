// 사용자 동작: 상태를 바꾸고 저장해요. (화면 그리기는 호출한 쪽에서)

import { S, findRecipe, saveLocal, savePrefs } from './store.js';
import { norm, split, ownedSet, score } from './recommend.js';

/** 냉장고에 재료 넣기. 새로 넣은 개수를 돌려줘요. */
export function addToFridge(raw) {
  S.demo = false;
  let added = 0;
  for (const it of split(raw)) {
    if (!S.fridge.some(f => norm(f) === norm(it))) { S.fridge.push(it); added++; }
  }
  if (added) saveLocal();
  return added;
}

export function removeFromFridge(index) {
  S.fridge.splice(index, 1);
  S.demo = false;
  saveLocal();
}

export function popFridge() {
  S.fridge.pop();
  saveLocal();
}

/** 냉장고 비우기. 되돌리기용 이전 목록을 돌려줘요. */
export function clearFridge() {
  const prev = S.fridge.slice();
  S.fridge = []; S.demo = false;
  saveLocal();
  return () => { S.fridge = prev; saveLocal(); };
}

export function setBasics(on) {
  S.basics = on;
  savePrefs();
}

/** 즐겨찾기 토글. 추가됐으면 true */
export function toggleFav(id) {
  const on = !S.favs.includes(id);
  S.favs = on ? [...S.favs, id] : S.favs.filter(x => x !== id);
  savePrefs();
  return on;
}

/* ---------- 장보기 ---------- */
/** 레시피의 없는 재료를 장보기에 담아요. 새로 담은 개수를 돌려줘요. */
export function addMissingToShop(id) {
  const r = findRecipe(id);
  if (!r) return 0;
  const { missing } = score(r, ownedSet(S.fridge, S.basics), S.basics);
  let n = 0;
  for (const m of missing) {
    if (!S.shop.some(s => norm(s.name) === m && !s.done)) { S.shop.push({ name: m, for: r.name, done: false }); n++; }
  }
  savePrefs();
  return n;
}

export function addShopItems(raw) {
  split(raw).forEach(name => S.shop.push({ name, done: false }));
  savePrefs();
}

export function setShopDone(index, done) {
  const s = S.shop[index];
  if (s) { s.done = done; savePrefs(); }
}

export function removeShopItem(index) {
  S.shop.splice(index, 1);
  savePrefs();
}

export function clearBought() {
  S.shop = S.shop.filter(s => !s.done);
  savePrefs();
}

/** 산 것(체크한 것)을 냉장고로 옮겨요. 옮긴 개수를 돌려줘요. */
export function moveBoughtToFridge() {
  const got = S.shop.filter(s => s.done).map(s => s.name);
  if (!got.length) return 0;
  addToFridge(got.join(','));
  clearBought();
  return got.length;
}

export const shopText = () => S.shop.filter(s => !s.done).map(s => '- ' + s.name).join('\n') || '(살 것 없음)';
