// 화면 공통 도구

export const $ = id => document.getElementById(id);

/** 사용자가 쓴 글자를 HTML에 넣기 전에 안전하게 바꿔요. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 알림 (되돌리기 지원) ---------- */
let timer, undoFn = null;

export function toast(msg, onUndo) {
  $('toastMsg').textContent = msg;
  undoFn = onUndo || null;
  $('toastUndo').hidden = !onUndo;
  $('toast').classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => $('toast').classList.remove('on'), onUndo ? 6000 : 2400);
}

export function runUndo() {
  if (undoFn) undoFn();
  undoFn = null;
  $('toast').classList.remove('on');
}
