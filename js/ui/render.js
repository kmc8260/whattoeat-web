// 메인 화면 그리기: 냉장고 영수증, 탭, 메뉴판 목록, 장보기

import { CATEGORIES, SUGG } from '../data/recipes.js';
import { S, recipes } from '../core/store.js';
import { norm, ownedSet, score, isBasic, recommend } from '../core/recommend.js';
import { $, esc } from './dom.js';

/** 화면 상태 (저장하지 않아요) */
export const view = { tab: 'rec', cat: '전체' };

const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3.2 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.6 0 5.6 3.7 4 6.9C19 15.6 12 20 12 20z"/></svg>';

/** 메뉴판 한 줄. sc(점수)가 있으면 없는 재료에 형광펜, 도장 표시 */
function item(r, sc) {
  const owned = ownedSet(S.fridge, S.basics);
  const fav = S.favs.includes(r.id);
  const shown = r.ings.filter(i => !(S.basics && isBasic(i)));
  const ing = shown.map(i => owned.has(norm(i)) || !sc ? `<s>${esc(i)}</s>` : `<mark>${esc(i)}</mark>`).join(', ');
  let extra = '';
  if (sc && !sc.missing.length) extra = '<span class="stamp">바로 OK</span>';
  else if (sc && sc.missing.length <= 2) extra = `<div class="need">${esc(sc.missing.join(', '))}만 사면 돼요</div>`;
  const tag = r.base ? (r.edited ? '<span class="mine">고쳐 씀</span>' : '') : '<span class="mine">내 레시피</span>';
  return `<article class="item">
    <button class="open" data-open="${esc(r.id)}">
      <div class="ln"><h3>${esc(r.name)}</h3><i></i><b>${esc(r.min)}분</b></div>
      <div class="sub">${esc(r.cat)} · ${esc(r.lv)} · ${esc(r.serv)}인분${sc ? ` · 재료 ${sc.own}/${r.ings.length}` : ''}${tag}</div>
      <div class="ing">${ing}</div>
      ${extra}
    </button>
    <button class="fav" data-fav="${esc(r.id)}" aria-pressed="${fav}" aria-label="${esc(r.name)} 즐겨찾기">${heart}</button>
  </article>`;
}

/** 검색어, 조리 시간, 분류 필터 */
function filtered(list) {
  const q = $('q').value.trim(), t = +$('time').value, nq = norm(q);
  return list.filter(r => (view.cat === '전체' || r.cat === view.cat) && (!t || r.min <= t) &&
    (!q || r.name.includes(q) || r.ings.some(i => norm(i).includes(nq)) || r.opt.some(i => norm(i).includes(nq))));
}

const blank = (t, d, btn) => `<div class="blank"><h3>${t}</h3><p>${d}</p>${btn || ''}</div>`;
const sec = (title, note, small, body) =>
  `<section class="sec"><div class="h"><h2>${title}</h2>${note ? `<span class="pen">${note}</span>` : ''}<small>${small}</small></div>${body}</section>`;
const menu = (rows) => `<div class="menu">${rows.join('')}</div>`;

/* ---------- 탭별 화면 ---------- */
function recView(all) {
  if (!S.fridge.length) return blank('냉장고 목록이 비었어요', '왼쪽 영수증에 가진 재료를 적어 주세요. 그 재료로 만들 수 있는 요리를 여기에 적어 드릴게요.');
  const { total, ready, near, far } = recommend(filtered(all), S.fridge, S.basics);
  if (!total) return blank('조건에 맞는 요리가 없어요', '분류나 시간 조건을 풀어 보세요.');
  let html = sec('지금 바로', ready.length ? '이건 된다!' : '', `${ready.length}개`,
    ready.length ? menu(ready.map(x => item(x.r, x.s))) : blank('딱 맞는 요리는 아직 없어요', '아래에서 한두 개만 사면 되는 요리를 보세요.'));
  if (near.length) html += sec('장 보고 나서', '형광펜 친 것만 사 오기', `${near.length}개`, menu(near.map(x => item(x.r, x.s))));
  if (far.length) html += sec('언젠가는', '', '재료가 좀 더 필요해요', menu(far.map(x => item(x.r, x.s))));
  return html;
}

function allView(all) {
  const list = filtered(all).sort((a, b) => (a.base - b.base) || a.name.localeCompare(b.name, 'ko'));
  return list.length ? menu(list.map(r => item(r)))
    : blank('찾는 레시피가 없어요', '검색어를 바꾸거나 직접 적어 보세요.', '<button class="btn pri" data-act="add">+ 레시피 적기</button>');
}

function favView(all) {
  const owned = ownedSet(S.fridge, S.basics);
  const list = filtered(all.filter(r => S.favs.includes(r.id)));
  return list.length ? menu(list.map(r => item(r, S.fridge.length ? score(r, owned, S.basics) : null)))
    : blank('즐겨찾기한 요리가 없어요', '메뉴 옆 하트를 누르면 여기에 모여요.');
}

function shopView(left) {
  const rows = S.shop.map((s, i) => `<li class="${s.done ? 'done' : ''}">
      <input type="checkbox" id="sh${i}" data-shop="${i}" ${s.done ? 'checked' : ''}>
      <span><label for="sh${i}">${esc(s.name)}</label> ${s.for ? `<small>${esc(s.for)}용</small>` : ''}</span>
      <button class="x" data-shopdel="${i}" aria-label="${esc(s.name)} 지우기">×</button></li>`).join('');
  const body = `<form id="shopForm"><input id="shopIn" placeholder="살 것 적기 (예: 우유)" aria-label="장보기 항목 추가"><button type="submit">추가</button></form>
    ${S.shop.length ? `<ul>${rows}</ul>
      <div class="mact"><button class="btn pri" data-act="copyshop">목록 복사</button><button class="btn" data-act="tofridge">산 것 냉장고에 넣기</button><button class="btn warn" data-act="clearshop">산 것 지우기</button></div>`
      : blank('살 게 없어요', '레시피 카드에서 \'없는 재료 장보기에 담기\'를 누르면 여기에 적혀요.')}`;
  return `<div class="shop">${sec('장보기', '', `${left}개 남음`, body)}</div>`;
}

/* ---------- 냉장고 영수증 ---------- */
function renderFridge() {
  $('chips').innerHTML = S.fridge.length
    ? S.fridge.map((f, i) => `<li><span>${esc(f)}</span><button type="button" data-rm="${i}" aria-label="${esc(f)} 빼기">×</button></li>`).join('')
    : '<li class="none">아직 적은 재료가 없어요</li>';
  const owned = new Set(S.fridge.map(norm));
  const s = SUGG.filter(x => !owned.has(x)).slice(0, 10);
  $('sugg').innerHTML = (S.demo && S.fridge.length ? '<span class="pen note">↑ 예시로 적어 둔 재료예요</span>' : '') +
    (s.length ? '자주 쓰는 것: ' + s.map(x => `<button type="button" data-sg="${x}">${x}</button>`).join(' ') : '');
  $('fcount').textContent = S.fridge.length + '가지';
  $('basics').checked = S.basics;
}

/** 화면 전체를 현재 상태로 다시 그려요. */
export function render() {
  const all = recipes();
  const left = S.shop.filter(s => !s.done).length;
  $('nAll').textContent = all.length;
  $('nFav').textContent = S.favs.filter(id => all.some(r => r.id === id)).length || '';
  $('nShop').textContent = left || '';
  $('filterBar').hidden = view.tab === 'shop';
  document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === view.tab));
  $('cats').innerHTML = ['전체', ...CATEGORIES].map(c => `<button type="button" data-cat="${c}" aria-pressed="${c === view.cat}">${c}</button>`).join('');
  renderFridge();
  const views = { rec: recView, all: allView, fav: favView, shop: () => shopView(left) };
  $('view').innerHTML = views[view.tab](all);
}
