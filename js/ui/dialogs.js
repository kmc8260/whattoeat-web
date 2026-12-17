// 팝업 창: 레시피 카드, 레시피 적기/고치기, 랜덤 뽑기

import { CATEGORIES } from '../data/recipes.js';
import { S, recipes, findRecipe, saveRecipe, savePrefs } from '../core/store.js';
import { norm, split, ownedSet, score } from '../core/recommend.js';
import { $, esc, toast } from './dom.js';
import { render } from './render.js';

const dlg = () => $('dlg');
const show = () => { if (!dlg().open) dlg().showModal(); };

/** 지금 열려 있는 레시피 id */
export let currentId = null;
export function clearCurrent() { currentId = null; }

/* ---------- 레시피 카드 ---------- */
export function openRecipe(id) {
  const r = findRecipe(id);
  if (!r) return;
  currentId = id;
  const owned = ownedSet(S.fridge, S.basics), sc = score(r, owned, S.basics);
  const fav = S.favs.includes(id);
  const li = (i, opt) => {
    const ok = owned.has(norm(i));
    return `<li class="${ok ? 'ok' : (opt ? '' : 'no')}">${ok || opt ? esc(i) : `<mark>${esc(i)}</mark>`}${opt ? '<small>(있으면)</small>' : ''}</li>`;
  };
  dlg().innerHTML = `<div class="card">
      <button class="close" data-act="close" aria-label="닫기">×</button>
      <div class="hd"><h2>${esc(r.name)}</h2><p>${esc(r.cat)} · ${esc(r.min)}분 · ${esc(r.lv)} · ${esc(r.serv)}인분 · 재료 ${sc.own}/${r.ings.length} 있음</p></div>
      <h3>재료</h3><ul>${r.ings.map(i => li(i)).join('')}${r.opt.map(i => li(i, true)).join('')}</ul>
      <h3>만드는 법 <span class="pen" id="prog"></span></h3>
      <ol>${r.steps.map((s, i) => `<li><input type="checkbox" id="st${i}" data-step><label for="st${i}">${esc(s)}</label></li>`).join('')}</ol>
      <div class="mact">
        <button class="btn pri" data-act="favtoggle">${fav ? '즐겨찾기 빼기' : '즐겨찾기'}</button>
        ${sc.missing.length ? `<button class="btn" data-act="toshop">없는 재료 ${sc.missing.length}개 장보기에 담기</button>` : ''}
        <button class="btn" data-act="edit">고치기</button>
        <button class="btn warn" data-act="del">지우기</button>
      </div>
    </div>`;
  show();
}

/** 조리 단계 체크 진행도 */
export function updateSteps() {
  const boxes = [...document.querySelectorAll('[data-step]')];
  const k = boxes.filter(x => x.checked).length;
  const doneAll = k === boxes.length;
  $('prog').textContent = k ? (doneAll ? '다 했다!' : `${k}/${boxes.length} 했음`) : '';
  if (doneAll) toast('완성! 맛있게 드세요');
}

/* ---------- 레시피 적기 / 고치기 ---------- */
const options = (list, cur) => list.map(c => `<option ${cur === c ? 'selected' : ''}>${c}</option>`).join('');

export function openEdit(id) {
  const r = id ? findRecipe(id) : null;
  dlg().innerHTML = `<form class="edit" id="editForm" novalidate>
    <h2>${r ? '레시피 고치기' : '새 레시피 적기'}</h2>
    <label>요리 이름<input id="eName" required maxlength="30" value="${esc(r?.name)}" placeholder="예: 버터 간장 계란밥"></label>
    <div class="row">
      <label>분류<select id="eCat">${options(CATEGORIES, r?.cat)}</select></label>
      <label>조리 시간(분)<input id="eMin" type="number" min="1" max="600" inputmode="numeric" value="${esc(r?.min ?? 15)}"></label>
      <label>인분<input id="eServ" type="number" min="1" max="20" inputmode="numeric" value="${esc(r?.serv ?? 1)}"></label>
      <label>난이도<select id="eLv">${options(['쉬움', '보통', '어려움'], r?.lv)}</select></label>
    </div>
    <label>필요한 재료 <span class="hint">쉼표나 띄어쓰기로 구분 (예: 계란, 밥, 버터, 간장)</span><input id="eIngs" value="${esc(r?.ings.join(', '))}"></label>
    <label>있으면 좋은 재료 <span class="hint">선택, 추천 계산에는 안 들어가요</span><input id="eOpt" value="${esc(r?.opt.join(', '))}"></label>
    <label>조리 순서 <span class="hint">한 줄에 한 단계씩</span><textarea id="eSteps">${esc(r?.steps.join('\n'))}</textarea></label>
    <div class="err" id="eErr"></div>
    <div class="mact"><button class="btn pri" type="submit">저장</button><button class="btn" type="button" data-act="close">취소</button></div>
  </form>`;
  dlg().dataset.edit = id || '';
  show();
  $('eName').focus();
}

export function submitEdit(e) {
  e.preventDefault();
  const err = msg => { $('eErr').textContent = msg; };
  const editing = dlg().dataset.edit;
  const name = $('eName').value.trim();
  const ings = split($('eIngs').value);
  const steps = $('eSteps').value.split('\n').map(x => x.trim()).filter(Boolean);
  if (!name) return err('요리 이름을 입력해 주세요.');
  if (!ings.length) return err('재료를 하나 이상 입력해 주세요.');
  if (!steps.length) return err('조리 순서를 한 줄 이상 입력해 주세요.');
  if (recipes().some(r => r.name === name && r.id !== editing)) return err('같은 이름의 레시피가 이미 있어요.');

  const id = editing || ('my-' + Date.now().toString(36));
  S.custom[id] = {
    id, name, cat: $('eCat').value, lv: $('eLv').value,
    min: Math.max(1, +$('eMin').value || 15), serv: Math.max(1, +$('eServ').value || 1),
    ings, opt: split($('eOpt').value), steps, updated: Date.now()
  };
  saveRecipe(id); render(); openRecipe(id); toast('레시피를 저장했어요');
}

/** 지우기 (기본 레시피는 숨김 표시, 내 레시피는 삭제). 되돌리기 가능 */
export function deleteRecipe(id) {
  const r = findRecipe(id);
  if (!r) return;
  const prev = S.custom[id] ? JSON.parse(JSON.stringify(S.custom[id])) : undefined;
  const wasFav = S.favs.includes(id);
  if (r.base) S.custom[id] = { id, deleted: true }; else delete S.custom[id];
  S.favs = S.favs.filter(x => x !== id);
  saveRecipe(id); savePrefs(); dlg().close(); render();
  toast(`'${r.name}' 삭제됨`, () => {
    if (prev) S.custom[id] = prev; else delete S.custom[id];
    if (wasFav) S.favs.push(id);
    saveRecipe(id); savePrefs(); render();
  });
}

/* ---------- 아무거나 골라줘 ---------- */
export function randomPick() {
  const owned = ownedSet(S.fridge, S.basics);
  let pool = recipes();
  const ready = S.fridge.length ? pool.filter(r => !score(r, owned, S.basics).missing.length) : [];
  if (ready.length) pool = ready;
  dlg().innerHTML = `<div class="pick"><button class="close" data-act="close" aria-label="닫기">×</button>
    <p>${ready.length ? '지금 만들 수 있는 요리 중에서' : '전체 레시피 중에서'} 고르는 중…</p>
    <div class="wheel" id="wheel">…</div>
    <div class="mact" id="pickAct" hidden><button class="btn pri" id="pickGo">레시피 보기</button><button class="btn" id="pickAgain">다시 뽑기</button></div></div>`;
  show();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let n = reduce ? 1 : 14, pick;
  const spin = () => {
    pick = pool[Math.floor(Math.random() * pool.length)];
    $('wheel').textContent = pick.name;
    if (--n > 0) return setTimeout(spin, 60 + (14 - n) * 12);
    $('pickAct').hidden = false;
    $('pickGo').onclick = () => openRecipe(pick.id);
    $('pickAgain').onclick = randomPick;
  };
  spin();
}
