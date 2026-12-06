/* Чек-листы и расходы для Password Generator 95. Без внешних библиотек. */
(() => {
  'use strict';
  if (window.UtilityApps95) return;
  const KEY = 'passgen.utilities95.v1';
  const categories = ['Продукты', 'Транспорт', 'Дом', 'Здоровье', 'Подписки', 'Развлечения', 'Другое'];
  const empty = () => ({ version: 1, lists: [], expenses: [] });
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const money = cents => (cents/100).toLocaleString('ru-RU', {style:'currency', currency:'RUB'});
  function dateOK(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(value+'T12:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value && value >= '1900-01-01' && value <= '9999-12-31';
  }
  function amountToCents(value) {
    const s = String(value).trim().replace(',', '.');
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
    const [whole, fraction=''] = s.split('.');
    const result = Number(whole)*100 + Number(fraction.padEnd(2,'0'));
    return result > 0 && result <= 999999999 ? result : null;
  }
  function validate(raw) {
    if (!raw || raw.version !== 1 || !Array.isArray(raw.lists) || !Array.isArray(raw.expenses) || raw.lists.length > 100 || raw.expenses.length > 10000) throw new Error('Неверный формат или слишком много записей.');
    const ids = new Set();
    const id = value => {
      if (typeof value !== 'string' || !value || value.length > 100 || ids.has(value)) throw new Error('Повреждены идентификаторы.');
      ids.add(value); return value;
    };
    const text = (value, max, required=false) => {
      if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error('Повреждено текстовое поле.');
      return value;
    };
    let count = 0;
    const lists = raw.lists.map(list => {
      if (!list || !Array.isArray(list.items)) throw new Error('Повреждён список.');
      count += list.items.length;
      if (count > 10000) throw new Error('Слишком много пунктов.');
      return {id:id(list.id), name:text(list.name,80,true), items:list.items.map(item => {
        if (!item || typeof item.done !== 'boolean') throw new Error('Повреждён пункт.');
        return {id:id(item.id), text:text(item.text,200,true), done:item.done};
      })};
    });
    const expenses = raw.expenses.map(e => {
      if (!e || !Number.isSafeInteger(e.cents) || e.cents <= 0 || e.cents > 999999999 || !dateOK(e.date)) throw new Error('Повреждён расход.');
      return {id:id(e.id), cents:e.cents, date:e.date, category:text(e.category,40,true), note:text(e.note,160)};
    });
    return {version:1, lists, expenses};
  }
  let state = empty(), locked = false, loadError = '';
  try { const raw = localStorage.getItem(KEY); if (raw !== null) state = validate(JSON.parse(raw)); }
  catch (error) { locked = true; loadError = 'Данные не прочитаны и не перезаписаны. Можно восстановить исправную копию. '+error.message; }
  let view = 'lists', selected = state.lists[0]?.id || '', month = today().slice(0,7), filter = '', editing = '', originFocus = null;
  function commit(change) {
    if (locked) { alert(loadError || 'Хранилище недоступно.'); return false; }
    try {
      const next = JSON.parse(JSON.stringify(state));
      change(next);
      const clean = validate(next);
      localStorage.setItem(KEY, JSON.stringify(clean));
      state = clean; return true;
    } catch (error) { alert('Изменения не сохранены. '+error.message); return false; }
  }
  const style = document.createElement('style');
  style.textContent = `
    .u95[hidden]{display:none!important}
    .u95{position:fixed;inset:0;z-index:65;display:flex;align-items:center;justify-content:center;padding:max(8px,env(safe-area-inset-top)) 8px max(44px,env(safe-area-inset-bottom)) 8px;background:rgba(0,0,0,.15);font:13px "Segoe UI",Tahoma,sans-serif}
    .u95-window{width:min(760px,100%);max-height:100%;display:flex;flex-direction:column;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;padding:3px;box-shadow:3px 3px 0 #0005;color:#111;min-width:0}
    .u95-title{display:flex;align-items:center;gap:8px;padding:4px 5px;background:#000080;color:#fff;font-weight:bold}.u95-title strong{flex:1}
    .u95 button,.u95 input,.u95 select{font:inherit}
    .u95 button{background:#c0c0c0;color:#111;padding:6px 10px;border:2px solid;border-color:#fff #505050 #505050 #fff;cursor:pointer;min-height:32px}
    .u95 button:active{border-color:#505050 #fff #fff #505050}.u95 button:disabled{color:#777;cursor:default}
    .u95 button:focus-visible,.u95 input:focus-visible,.u95 select:focus-visible{outline:2px solid #000080;outline-offset:1px}
    .u95 input,.u95 select{background:#fff;color:#111;padding:7px;min-height:35px;border:2px solid;border-color:#808080 #fff #fff #808080;min-width:0;max-width:100%;user-select:text;-webkit-user-select:text}
    .u95 input[type=checkbox]{width:20px;height:20px;min-height:20px;flex:none}
    .u95-toolbar,.u95-line{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.u95-toolbar{padding:7px 3px;border-bottom:1px solid #808080}
    .u95-body{padding:10px 6px;overflow:auto;min-height:0}.u95-line{margin-bottom:10px}.u95-grow{flex:1;min-width:120px}
    .u95-paper{background:#fff;border:2px solid;border-color:#808080 #fff #fff #808080;padding:8px;margin:9px 0}
    .u95-row{display:flex;gap:8px;align-items:center;padding:8px 2px;border-bottom:1px solid #ddd}.u95-row:last-child{border-bottom:0}
    .u95-row label{display:flex;align-items:center;gap:9px;flex:1;min-width:0}.u95-wrap{overflow-wrap:anywhere;min-width:0}
    .u95-done{text-decoration:line-through;color:#777}.u95-muted{color:#555;line-height:1.5}.u95-empty{padding:22px 8px;text-align:center;color:#555}
    .u95-summary{font-size:26px;font-weight:bold;margin:4px 0 8px;color:#000080}.u95-status{padding:6px;border:1px solid;border-color:#808080 #fff #fff #808080;color:#444;line-height:1.4}
    .u95-form{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0}.u95-form label{display:flex;flex-direction:column;gap:4px;min-width:0}.u95-wide{grid-column:1/-1}
    .u95-bar{height:12px;background:#ddd;border:1px solid #888;margin:8px 0}.u95-bar span{display:block;height:100%;background:#008080}.u95-warning{background:#fff2c6;padding:8px;margin-bottom:10px}
    .u95-launch{font:inherit;border:0;padding:0;background:none}.u95-launch .u95-icon{display:block;font-size:34px;margin-bottom:4px}
    @media(max-width:480px){.u95{padding-left:3px;padding-right:3px}.u95-row{flex-wrap:wrap}.u95-row label{flex-basis:100%}.u95-form{grid-template-columns:1fr}.u95 button{padding:6px 8px}}
  `;
  document.head.append(style);
  const root = document.createElement('section');
  root.className = 'u95'; root.hidden = true;
  root.setAttribute('role','dialog'); root.setAttribute('aria-modal','true'); root.setAttribute('aria-labelledby','u95-title');
  root.innerHTML = `<div class="u95-window"><div class="u95-title"><strong id="u95-title"></strong><button type="button" data-do="close" aria-label="Закрыть">✕</button></div><div class="u95-toolbar"><button type="button" data-do="lists">☑ Чек-листы</button><button type="button" data-do="expenses">₽ Расходы</button><button type="button" data-do="export">Сохранить копию</button><button type="button" data-do="import">Восстановить</button></div><div class="u95-body" id="u95-body"></div><div class="u95-status">Данные хранятся в этом браузере на этом устройстве. Очистка данных сайта удалит записи. Сохраняйте копии.</div><input id="u95-file" type="file" accept=".json,application/json" hidden></div>`;
  document.body.append(root);
  const body = root.querySelector('#u95-body'), fileInput = root.querySelector('#u95-file');
  const button = (action,text,id='') => `<button type="button" data-do="${action}" data-id="${esc(id)}">${text}</button>`;
  function render() {
    root.querySelector('#u95-title').textContent = view === 'lists' ? '☑ Чек-листы' : '₽ Расходы';
    root.querySelector('[data-do="lists"]').setAttribute('aria-pressed',String(view === 'lists'));
    root.querySelector('[data-do="expenses"]').setAttribute('aria-pressed',String(view === 'expenses'));
    if (locked) { body.innerHTML = `<div class="u95-warning">${esc(loadError)}</div>`; return; }
    if (view === 'lists') renderLists(); else renderExpenses();
  }
  function renderLists() {
    if (!state.lists.some(l => l.id === selected)) selected = state.lists[0]?.id || '';
    const list = state.lists.find(l => l.id === selected);
    let html = `<div class="u95-line"><select id="u95-list" class="u95-grow" aria-label="Выбрать список">${state.lists.map(l => `<option value="${esc(l.id)}" ${l.id === selected ? 'selected':''}>${esc(l.name)}</option>`).join('')}</select>${button('new-list','+ Список')}${list ? button('rename-list','Переименовать')+button('delete-list','Удалить список'):''}</div>`;
    if (!list) { body.innerHTML = html+'<div class="u95-empty">Создайте первый список: покупки, дела или вещи в поездку.</div>'; return; }
    const done = list.items.filter(i => i.done).length;
    const percent = list.items.length ? Math.round(done/list.items.length*100):0;
    html += `<div>Выполнено: <b>${done} из ${list.items.length}</b> · ${percent}%</div><div class="u95-bar" role="progressbar" aria-label="Выполнение списка" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div><form id="u95-add-item" class="u95-line"><input name="text" class="u95-grow" aria-label="Новый пункт" placeholder="Что нужно сделать?" maxlength="200" required><button type="submit">Добавить</button></form><div class="u95-paper">${list.items.length ? list.items.map(i => `<div class="u95-row"><label><input type="checkbox" data-item="${esc(i.id)}" ${i.done?'checked':''}><span class="u95-wrap ${i.done?'u95-done':''}">${esc(i.text)}</span></label>${button('edit-item','Изменить',i.id)}${button('delete-item','Удалить',i.id)}</div>`).join(''):'<div class="u95-empty">Пока нет пунктов.</div>'}</div><div class="u95-line">${button('reset-list','Снять все галочки')}${button('clear-done','Удалить выполненное')}</div>`;
    body.innerHTML = html;
  }
  function renderExpenses() {
    const current = state.expenses.filter(e => e.date.slice(0,7) === month);
    const total = current.reduce((sum,e) => sum+e.cents,0);
    const shown = current.filter(e => !filter || e.category === filter).sort((a,b) => b.date.localeCompare(a.date));
    const sums = Object.create(null);
    current.forEach(e => { sums[e.category] = (sums[e.category] || 0)+e.cents; });
    const allCategories = [...new Set([...categories,...state.expenses.map(e => e.category)])];
    const entry = state.expenses.find(e => e.id === editing);
    const options = chosen => allCategories.map(c => `<option value="${esc(c)}" ${c === chosen?'selected':''}>${esc(c)}</option>`).join('');
    body.innerHTML = `<div class="u95-line"><label for="u95-month">Месяц:</label><input id="u95-month" type="month" value="${esc(month)}" min="1900-01" max="9999-12"></div><div class="u95-muted">Всего за выбранный месяц</div><div class="u95-summary">${money(total)}</div><div class="u95-muted">Записей: ${current.length}</div>
      <form id="u95-expense" class="u95-form"><label>Сумма, ₽<input name="amount" inputmode="decimal" placeholder="Например, 350,50" maxlength="10" value="${entry?(entry.cents/100).toFixed(2):''}" required></label><label>Дата<input name="date" type="date" min="1900-01-01" max="9999-12-31" value="${entry?esc(entry.date):today()}" required></label><label>Категория<select name="category">${options(entry?.category || categories[0])}</select></label><label>Комментарий<input name="note" maxlength="160" placeholder="Необязательно" value="${esc(entry?.note || '')}"></label><div class="u95-line u95-wide"><button type="submit">${entry?'Сохранить изменения':'+ Добавить расход'}</button>${entry?button('cancel-edit','Отмена'):''}</div></form>
      <div class="u95-paper"><b>По категориям за месяц</b>${Object.entries(sums).sort((a,b) => b[1]-a[1]).map(([category,sum]) => `<div class="u95-row"><span class="u95-grow u95-wrap">${esc(category)}</span><b>${money(sum)}</b></div>`).join('') || '<div class="u95-empty">Пока нет расходов.</div>'}</div>
      <div class="u95-line"><label for="u95-category">Показать:</label><select id="u95-category" class="u95-grow"><option value="">Все категории</option>${options(filter)}</select></div><div class="u95-muted">Сумма показанных записей: <b>${money(shown.reduce((sum,e) => sum+e.cents,0))}</b></div><div class="u95-paper">${shown.map(e => `<div class="u95-row"><div class="u95-grow u95-wrap"><b>${money(e.cents)}</b> · ${esc(e.category)}<div class="u95-muted">${e.date.split('-').reverse().join('.')}</div>${e.note?`<div>${esc(e.note)}</div>`:''}</div>${button('edit-expense','Изменить',e.id)}${button('delete-expense','Удалить',e.id)}</div>`).join('') || '<div class="u95-empty">Нет записей за этот период.</div>'}</div>`;
  }
  function open(which) { originFocus = document.activeElement; view = which; editing = ''; root.hidden = false; render(); root.querySelector('[data-do="close"]').focus(); }
  function close() { root.hidden = true; if (originFocus && document.contains(originFocus)) originFocus.focus(); }
  function exportData() {
    if (locked) { alert('Данные не прочитаны. Не буду создавать пустую копию.'); return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = `win95-checklists-expenses-${today()}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),30000);
  }
  root.addEventListener('submit', event => {
    event.preventDefault(); const form = event.target, data = new FormData(form);
    if (form.id === 'u95-add-item') {
      const text = String(data.get('text') || '').trim(); if (!text) return;
      if (commit(next => { const list = next.lists.find(l => l.id === selected); if (!list) throw new Error('Список больше не существует.'); list.items.push({id:uid(),text,done:false}); })) { render(); body.querySelector('[name="text"]').focus(); }
    }
    if (form.id === 'u95-expense') {
      const cents = amountToCents(data.get('amount')), date = String(data.get('date'));
      if (cents === null) { alert('Введите сумму от 0,01 до 9 999 999,99 ₽. Не больше двух знаков после запятой.'); return; }
      if (!dateOK(date)) { alert('Проверьте дату.'); return; }
      const record = {id:editing || uid(),cents,date,category:String(data.get('category')),note:String(data.get('note') || '').trim()};
      if (commit(next => { if (editing) { const i = next.expenses.findIndex(e => e.id === editing); if (i < 0) throw new Error('Запись больше не существует.'); next.expenses[i] = record; } else next.expenses.push(record); })) { month = date.slice(0,7); filter = ''; editing = ''; render(); }
    }
  });
  root.addEventListener('change', event => {
    const t = event.target;
    if (t.id === 'u95-list') { selected = t.value; render(); }
    if (t.id === 'u95-month' && /^\d{4}-\d{2}$/.test(t.value)) { month = t.value; render(); }
    if (t.id === 'u95-category') { filter = t.value; render(); }
    if (t.dataset.item) { commit(next => { const item = next.lists.find(l => l.id === selected)?.items.find(i => i.id === t.dataset.item); if (!item) throw new Error('Пункт больше не существует.'); item.done = t.checked; }); render(); }
  });
  root.addEventListener('click', event => {
    const t = event.target.closest('[data-do]'); if (!t) return;
    const action = t.dataset.do, id = t.dataset.id;
    if (action === 'close') { close(); return; }
    if (action === 'lists' || action === 'expenses') { view = action; editing = ''; render(); return; }
    if (action === 'export') { exportData(); return; }
    if (action === 'import') { fileInput.click(); return; }
    if (locked) return;
    const list = state.lists.find(l => l.id === selected);
    if (action === 'new-list') {
      const name = prompt('Название нового списка, до 80 символов:'); if (!name?.trim()) return;
      if (name.trim().length > 80) { alert('Название слишком длинное.'); return; }
      const id = uid(); if (commit(next => next.lists.push({id,name:name.trim(),items:[]}))) selected = id;
    }
    if (action === 'rename-list' && list) {
      const name = prompt('Новое название:',list.name); if (!name?.trim()) return;
      if (name.trim().length > 80) { alert('Максимум 80 символов.'); return; }
      commit(next => { next.lists.find(l => l.id === selected).name = name.trim(); });
    }
    if (action === 'delete-list' && list) { if (!confirm(`Удалить список «${list.name}» и все его пункты?`)) return; commit(next => { next.lists = next.lists.filter(l => l.id !== selected); }); }
    if (action === 'edit-item' && list) {
      const item = list.items.find(i => i.id === id); if (!item) return;
      const text = prompt('Изменить пункт:',item.text); if (!text?.trim()) return;
      if (text.trim().length > 200) { alert('Максимум 200 символов.'); return; }
      commit(next => { next.lists.find(l => l.id === selected).items.find(i => i.id === id).text = text.trim(); });
    }
    if (action === 'delete-item' && list) { if (!confirm('Удалить этот пункт?')) return; commit(next => { const l = next.lists.find(l => l.id === selected); l.items = l.items.filter(i => i.id !== id); }); }
    if (action === 'reset-list' && list) { if (!confirm('Снять все отметки выполнения в этом списке?')) return; commit(next => next.lists.find(l => l.id === selected).items.forEach(i => { i.done = false; })); }
    if (action === 'clear-done' && list) { if (!confirm('Удалить выполненные пункты этого списка?')) return; commit(next => { const l = next.lists.find(l => l.id === selected); l.items = l.items.filter(i => !i.done); }); }
    if (action === 'edit-expense') editing = id;
    if (action === 'cancel-edit') editing = '';
    if (action === 'delete-expense') { if (!confirm('Удалить этот расход?')) return; if (commit(next => { next.expenses = next.expenses.filter(e => e.id !== id); }) && editing === id) editing = ''; }
    render(); if (action === 'edit-expense') body.querySelector('[name="amount"]').focus();
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0]; fileInput.value = ''; if (!file) return;
    if (file.size > 2*1024*1024) { alert('Копия слишком большая. Максимум 2 МБ.'); return; }
    try {
      const imported = validate(JSON.parse(await file.text()));
      if (!confirm(`В копии списков: ${imported.lists.length}, расходов: ${imported.expenses.length}.\n\nВосстановление заменит текущие чек-листы и расходы. Продолжить?`)) return;
      localStorage.setItem(KEY,JSON.stringify(imported)); state = imported; locked = false; loadError = ''; selected = state.lists[0]?.id || ''; editing = ''; filter = ''; render(); alert('Данные восстановлены.');
    } catch (error) { alert('Не удалось восстановить копию. Текущие данные сохранены. '+error.message); }
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
    if (event.key === 'Tab') {
      const focusable = [...root.querySelectorAll('button:not(:disabled),input:not([hidden]),select')].filter(el => el.getClientRects().length);
      const first = focusable[0], last = focusable[focusable.length-1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('storage', event => {
    if (event.storageArea !== localStorage || (event.key !== KEY && event.key !== null)) return;
    try { const raw = localStorage.getItem(KEY); state = raw === null ? empty():validate(JSON.parse(raw)); locked = false; loadError = ''; }
    catch (error) { locked = true; loadError = 'Данные изменились в другой вкладке и не читаются. '+error.message; }
    editing = ''; if (!root.hidden) { render(); alert('Данные обновились в другой вкладке. Несохранённые поля сброшены.'); }
  });
  [{type:'lists',icon:'☑',label:'Чек-листы',offset:240},{type:'expenses',icon:'₽',label:'Расходы',offset:320}].forEach(app => {
    const desktop = document.querySelector('.desktop');
    if (desktop) {
      const launch = document.createElement('button'); launch.type = 'button'; launch.className = 'desk-icon u95-launch'; launch.style.top = `calc(max(10px, env(safe-area-inset-top)) + ${app.offset}px)`; launch.setAttribute('aria-label',app.label); launch.innerHTML = `<span class="u95-icon">${app.icon}</span><span>${app.label}</span>`; launch.addEventListener('click',() => open(app.type)); desktop.append(launch);
    }
    const menu = document.querySelector('.start-menu');
    if (menu) {
      const item = document.createElement('div'); item.className = 'menu-item'; item.tabIndex = 0; item.setAttribute('role','button'); item.textContent = `${app.icon} ${app.label}`;
      const activate = event => { event.stopPropagation(); document.querySelectorAll('[data-menu].open').forEach(el => el.classList.remove('open')); open(app.type); };
      item.addEventListener('click',activate); item.addEventListener('keydown',event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(event); } }); menu.insertBefore(item,menu.querySelector('.menu-sep'));
    }
  });
  const previousBack = window.onAndroidBack;
  window.onAndroidBack = function(...args) { if (!root.hidden) { close(); return true; } return typeof previousBack === 'function' ? previousBack.apply(this,args):false; };
  window.UtilityApps95 = {openLists:() => open('lists'),openExpenses:() => open('expenses'),close};
})();
