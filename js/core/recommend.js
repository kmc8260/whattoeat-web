// 추천 로직 (화면과 저장에 의존하지 않는 순수 함수)
//
// 원본 콘솔 버전은 "입력한 재료를 전부 포함하는 요리"만 찾아서
// 재료를 많이 넣을수록 결과가 줄었어요. 여기서는 요리마다
// "필요한 재료 중 몇 개를 가졌는지"를 세서 일치율 순으로 정렬해요.

import { BASICS, SYN } from '../data/recipes.js';

/** 재료 이름을 비교용 대표 이름으로 바꿔요. (띄어쓰기 제거 + 동의어) */
export const norm = s => {
  const t = String(s).replace(/\s+/g, '').trim();
  return SYN[t] || t;
};

/** "계란, 밥 파" 같은 입력을 중복 없는 배열로 나눠요. */
export const split = s => [...new Set(String(s).split(/[,\s]+/).map(x => x.trim()).filter(Boolean))];

/** 가진 재료 집합. basics가 true면 기본 양념도 가진 것으로 봐요. */
export function ownedSet(fridge, basics) {
  const owned = new Set(fridge.map(norm));
  if (basics) BASICS.forEach(b => owned.add(b));
  return owned;
}

/** 기본 양념인지 (basics 옵션이 켜져 있을 때만 의미가 있어요) */
export const isBasic = name => BASICS.includes(norm(name));

/**
 * 레시피 하나의 점수를 매겨요.
 * @returns {{missing:string[], own:number, real:number, pct:number}}
 *   missing: 없는 재료, own: 가진 재료 수, real: 기본 양념을 뺀 냉장고 재료로 맞춘 수, pct: 일치율(%)
 */
export function score(recipe, owned, basics) {
  const need = recipe.ings.map(norm);
  const missing = need.filter(i => !owned.has(i));
  const own = need.length - missing.length;
  const real = need.filter(i => owned.has(i) && !(basics && BASICS.includes(i))).length;
  return { missing, own, real, pct: Math.round(own / need.length * 100) };
}

/**
 * 추천 결과를 세 묶음으로 나눠요.
 * ready: 지금 바로 / near: 1~2개만 사면 됨 / far: 더 필요 (상위 6개)
 * 냉장고 재료가 하나도 안 맞는 요리는 빼요.
 */
export function recommend(list, fridge, basics) {
  const owned = ownedSet(fridge, basics);
  const rows = list.map(r => ({ r, s: score(r, owned, basics) })).filter(x => x.s.real > 0);
  return {
    total: rows.length,
    ready: rows.filter(x => !x.s.missing.length)
      .sort((a, b) => b.s.real - a.s.real || a.r.min - b.r.min),
    near: rows.filter(x => x.s.missing.length && x.s.missing.length <= 2)
      .sort((a, b) => a.s.missing.length - b.s.missing.length || b.s.pct - a.s.pct),
    far: rows.filter(x => x.s.missing.length > 2)
      .sort((a, b) => b.s.pct - a.s.pct).slice(0, 6)
  };
}
