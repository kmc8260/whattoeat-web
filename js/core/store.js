// 상태와 저장
//
// 모든 데이터는 S 한 객체에 있어요.
// - 항상 브라우저 localStorage에 저장해요.
// - Claude 아티팩트로 열면 계정별 저장소(db)에도 저장해서 다른 기기에서도 이어져요.

import { BASE_RECIPES } from '../data/recipes.js';

const LS_KEY = 'whattoeat.v2';

/** 앱 상태 */
export const S = {
  fridge: ['김치', '밥', '계란', '스팸', '파'], // 냉장고 재료 (처음엔 예시)
  basics: true,   // 기본 양념은 있다고 치기
  favs: [],       // 즐겨찾기한 레시피 id
  shop: [],       // 장보기 [{name, for, done}]
  custom: {},     // 내 레시피 / 고친 기본 레시피 / 지운 기본 레시피 {id: {...} | {id, deleted:true}}
  demo: true      // 예시 재료가 들어 있는 상태인지
};

try {
  const saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
  if (saved) Object.assign(S, saved);
} catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }

/** 기본 레시피 + 내 레시피를 합친 목록 */
export function recipes() {
  const out = [];
  for (const r of BASE_RECIPES) {
    const c = S.custom[r.id];
    if (c && c.deleted) continue;
    out.push(c ? { ...r, ...c, base: true, edited: true } : r);
  }
  for (const id in S.custom) {
    const c = S.custom[id];
    if (!c.deleted && !BASE_RECIPES.some(b => b.id === id)) out.push({ base: false, ...c });
  }
  return out;
}

export const findRecipe = id => recipes().find(r => r.id === id);

/* ---------- 저장 ---------- */
let db = null, uid = null, prefsReady = false;

export function saveLocal() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* 무시 */ }
}

/** 즐겨찾기, 장보기, 기본 양념 설정 저장 */
export function savePrefs() {
  saveLocal();
  if (db && uid && prefsReady) {
    db.doc(`data/users/${uid}/prefs`).set({ favs: S.favs, shop: S.shop, basics: S.basics }).catch(() => {});
  }
}

/** 레시피 하나 저장 (S.custom[id]가 없으면 삭제) */
export function saveRecipe(id) {
  saveLocal();
  if (db && uid) {
    const c = S.custom[id];
    const ref = db.doc(`data/users/${uid}/lists/recipes/${id}`);
    (c ? ref.set(c) : ref.delete()).catch(() => {});
  }
}

/**
 * Claude 아티팩트의 계정별 저장소에 연결해요. 없으면 조용히 넘어가요.
 * @param {() => void} onLoad 불러오기가 끝나면 호출 (화면 다시 그리기)
 * @returns {Promise<boolean>} 연결 성공 여부
 */
export async function connectCloud(onLoad) {
  try {
    if (!window.claude?.use) return false;
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d || !u) return false;
    const id = await u.id();
    if (!id) return false;

    const [ps, rs] = await Promise.all([
      d.doc(`data/users/${id}/prefs`).get(),
      d.collection(`data/users/${id}/lists/recipes`).get()
    ]);
    db = d; uid = id;

    if (ps.exists) {
      const p = ps.data();
      S.favs = [...(p.favs || [])];
      S.shop = (p.shop || []).map(x => ({ ...x }));
      if (typeof p.basics === 'boolean') S.basics = p.basics;
      prefsReady = true;
    } else if (!ps.metadata?.fromCache) {
      prefsReady = true;
      if (S.favs.length || S.shop.length) savePrefs(); // 이 브라우저에서 쓰던 것 올리기
    }

    if (rs.docs.length) {
      S.custom = {};
      rs.docs.forEach(snap => { const v = snap.data(); S.custom[v.id || snap.id] = JSON.parse(JSON.stringify(v)); });
    } else if (!rs.metadata?.fromCache) {
      for (const k in S.custom) saveRecipe(k);
    }

    saveLocal();
    onLoad();
    return true;
  } catch (e) {
    return false; // 이 브라우저 저장으로 계속
  }
}
