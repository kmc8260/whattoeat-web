// 앱 시작점: 이벤트 연결과 첫 화면

import { S, connectCloud } from './core/store.js';
import * as act from './core/actions.js';
import { $, toast, runUndo } from './ui/dom.js';
import { render, view } from './ui/render.js';
import { openRecipe, openEdit, submitEdit, deleteRecipe, randomPick, updateSteps, currentId, clearCurrent } from './ui/dialogs.js';

/* ---------- 냉장고 영수증 ---------- */
$('fridgeForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('ingIn').value;
  if (!v.trim()) return;
  const n = act.addToFridge(v);
  $('ingIn').value = '';
  if (n) render(); else toast('이미 넣은 재료예요');
});
$('ingIn').addEventListener('keydown', e => {
  if (e.key === 'Backspace' && !e.target.value && S.fridge.length) { act.popFridge(); render(); }
});
$('basics').addEventListener('change', e => { act.setBasics(e.target.checked); render(); });
$('clearBtn').addEventListener('click', () => {
  const undo = act.clearFridge();
  render();
  toast('냉장고를 비웠어요', () => { undo(); render(); });
});

/* ---------- 상단 버튼, 필터 ---------- */
$('randomBtn').addEventListener('click', randomPick);
$('addBtn').addEventListener('click', () => openEdit());
$('q').addEventListener('input', render);
$('time').addEventListener('change', render);
$('toastUndo').addEventListener('click', runUndo);

/* ---------- 버튼 클릭 (이벤트 위임) ---------- */
const actions = {
  close: () => $('dlg').close(),
  add: () => openEdit(),
  favtoggle: () => { toggleFav(currentId); openRecipe(currentId); },
  edit: () => openEdit(currentId),
  del: () => deleteRecipe(currentId),
  toshop: () => {
    const n = act.addMissingToShop(currentId);
    render();
    toast(n ? `${n}개를 장보기 목록에 담았어요` : '이미 장보기 목록에 있어요');
  },
  copyshop: () => {
    navigator.clipboard?.writeText(act.shopText())
      .then(() => toast('장보기 목록을 복사했어요'), () => toast('복사가 막혀 있어요. 직접 선택해 복사해 주세요'));
  },
  tofridge: () => {
    const n = act.moveBoughtToFridge();
    render();
    toast(n ? `${n}개를 냉장고에 넣었어요` : '체크한 항목이 없어요');
  },
  clearshop: () => { act.clearBought(); render(); }
};

function toggleFav(id) {
  const on = act.toggleFav(id);
  render();
  toast(on ? '즐겨찾기에 추가했어요' : '즐겨찾기에서 뺐어요');
}

document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (d.tab) { view.tab = d.tab; render(); }
  else if (d.cat) { view.cat = d.cat; render(); }
  else if (d.rm) { act.removeFromFridge(+d.rm); render(); $('ingIn').focus(); }
  else if (d.sg) { if (act.addToFridge(d.sg)) render(); }
  else if (d.open) openRecipe(d.open);
  else if (d.fav) toggleFav(d.fav);
  else if (d.shopdel) { act.removeShopItem(+d.shopdel); render(); }
  else if (actions[d.act]) actions[d.act]();
});

document.addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.shop !== undefined) { act.setShopDone(+d.shop, e.target.checked); render(); }
  if (d.step !== undefined) updateSteps();
});

document.addEventListener('submit', e => {
  if (e.target.id === 'editForm') submitEdit(e);
  if (e.target.id === 'shopForm') {
    e.preventDefault();
    const v = $('shopIn').value.trim();
    if (!v) return;
    act.addShopItems(v);
    render();
    $('shopIn').focus();
  }
});

$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
$('dlg').addEventListener('close', clearCurrent);

/* ---------- 시작 ---------- */
const now = new Date();
const pad = n => String(n).padStart(2, '0');
$('today').textContent = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일`;
$('slipDate').textContent = `${now.getMonth() + 1}/${now.getDate()} ${pad(now.getHours())}:${pad(now.getMinutes())} 점검`;

render();
connectCloud(render).then(ok => { if (ok) $('sync').textContent = '내 계정에 저장됨'; });
