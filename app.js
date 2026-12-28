/* ==========================================================================
   ОБЩИЙ ДВИЖОК УЧЕБНИКА (Навигация, Боковое меню, Прогресс, Спойлеры)
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'rosatom_physics_progress_v1';

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveProgress(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      /* игнорируем при приватном режиме */
    }
  }

  function getFlatLessons() {
    const list = [];
    if (!window.COURSE_DATA) return list;
    window.COURSE_DATA.weeks.forEach((w) => {
      w.lessons.forEach((l) => list.push({ ...l, weekTitle: w.title, weekBadge: w.badge }));
    });
    return list;
  }

  function buildShell() {
    const pageId = document.body.dataset.page || 'index';
    const progress = loadProgress();
    const flatLessons = getFlatLessons();
    const readyLessons = flatLessons.filter((l) => l.ready);
    const currentIdx = readyLessons.findIndex((l) => l.id === pageId);

    // 1. Полоска прогресса чтения вверху экрана
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.id = 'reading-progress';
    document.body.prepend(bar);

    window.addEventListener('scroll', () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
      bar.style.width = pct + '%';
    }, { passive: true });

    // 2. Верхняя закреплённая навигация
    const nav = document.createElement('div');
    nav.className = 'top-navbar text-white';
    const doneCount = readyLessons.filter((l) => progress[l.id]).length;
    nav.innerHTML = `
      <div class="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <button id="menu-open-btn" type="button" aria-label="Открыть содержание"
            class="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <a href="index.html" class="font-extrabold text-sm sm:text-base tracking-tight truncate hover:text-sky-200 transition">
            ⚡ Физика без магии
          </a>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <a href="math-toolkit.html"
            class="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl transition ${pageId === 'math-toolkit' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-sky-100'}">
            <span>📐 Математика на пальцах</span>
          </a>
          <a href="index.html"
            class="text-xs font-semibold px-3 py-1.5 rounded-xl transition ${pageId === 'index' ? 'bg-sky-400/25 text-white border border-sky-300/40' : 'bg-white/10 hover:bg-white/20 text-sky-100'}">
            Карта (${doneCount}/${readyLessons.length})
          </a>
        </div>
      </div>
    `;
    document.body.insertBefore(nav, bar.nextSibling);

    // 3. Боковое выдвижное оглавление курса (Drawer)
    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    backdrop.id = 'sidebar-backdrop';

    const drawer = document.createElement('aside');
    drawer.className = 'sidebar-drawer';
    drawer.id = 'sidebar-drawer';

    let weeksHtml = '';
    window.COURSE_DATA.weeks.forEach((week) => {
      let itemsHtml = '';
      week.lessons.forEach((l) => {
        const isCurrent = l.id === pageId;
        const isDone = !!progress[l.id];
        if (l.ready) {
          itemsHtml += `
            <a href="${l.file}" class="flex items-start gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${
              isCurrent
                ? 'bg-sky-50 text-navy font-bold border border-sky-200'
                : 'text-slate-700 hover:bg-slate-100'
            }">
              <span class="mt-0.5 text-xs shrink-0">${isDone ? '✅' : isCurrent ? '👉' : '📘'}</span>
              <span class="leading-snug">
                <span class="text-[11px] uppercase tracking-wider text-ocean font-bold block">${l.short}</span>
                ${l.title}
              </span>
            </a>`;
        } else {
          itemsHtml += `
            <div class="flex items-start gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-400 select-none">
              <span class="mt-0.5 shrink-0">🔒</span>
              <span class="leading-snug">
                <span class="text-[10px] uppercase tracking-wider font-bold block">${l.short} • скоро</span>
                ${l.title}
              </span>
            </div>`;
        }
      });

      weeksHtml += `
        <div class="mb-4">
          <div class="px-3 mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
            ${week.badge} • ${week.title}
          </div>
          <div class="space-y-1">${itemsHtml}</div>
        </div>`;
    });

    drawer.innerHTML = `
      <div class="px-4 py-3.5 bg-navy text-white flex items-center justify-between">
        <div>
          <div class="font-extrabold text-sm">Содержание учебника</div>
          <div class="text-[11px] text-sky-200">Курс «Росатом» • 30 дней</div>
        </div>
        <button id="menu-close-btn" type="button" aria-label="Закрыть"
          class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-lg leading-none">×</button>
      </div>
      <div class="p-3 overflow-y-auto flex-1">
        <a href="index.html" class="flex items-center gap-2 px-3 py-2.5 mb-3 rounded-xl text-sm font-bold ${pageId === 'index' ? 'bg-navy text-white' : 'bg-slate-100 text-navy hover:bg-slate-200'} transition">
          <span>🗺️</span> Главная и карта курса
        </a>
        ${weeksHtml}
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    function openMenu() {
      backdrop.classList.add('open');
      drawer.classList.add('open');
    }
    function closeMenu() {
      backdrop.classList.remove('open');
      drawer.classList.remove('open');
    }

    document.getElementById('menu-open-btn').addEventListener('click', openMenu);
    document.getElementById('menu-close-btn').addEventListener('click', closeMenu);
    backdrop.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });

    // 4. Нижняя панель завершения главы + переходы «Предыдущая / Следующая»
    const footerSlot = document.getElementById('lesson-footer-nav');
    if (footerSlot && currentIdx !== -1) {
      const prevLesson = currentIdx > 0 ? readyLessons[currentIdx - 1] : null;
      const nextLesson = currentIdx < readyLessons.length - 1 ? readyLessons[currentIdx + 1] : null;
      const isDone = !!progress[pageId];

      footerSlot.innerHTML = `
        <div class="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="text-sm font-extrabold text-navy">Разобрался с этой главой?</div>
              <div class="text-xs text-slate-500">Отметь прогресс — галочка сохранится в этом браузере на карте курса.</div>
            </div>
            <button id="toggle-done-btn" type="button"
              class="px-4 py-2.5 rounded-xl text-sm font-bold transition shadow-sm shrink-0 ${
                isDone
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-100 hover:bg-emerald-50 text-navy border border-slate-300'
              }">
              ${isDone ? '✅ Глава пройдена!' : '☐ Отметить как пройденную'}
            </button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200">
            ${
              prevLesson
                ? `<a href="${prevLesson.file}" class="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 transition">
                    <span class="text-xl text-ocean">←</span>
                    <div class="min-w-0">
                      <div class="text-[11px] font-bold uppercase text-slate-400">Предыдущая глава</div>
                      <div class="text-sm font-bold text-navy truncate">${prevLesson.short}: ${prevLesson.title}</div>
                    </div>
                  </a>`
                : `<a href="index.html" class="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 transition">
                    <span class="text-xl text-ocean">🗺️</span>
                    <div>
                      <div class="text-[11px] font-bold uppercase text-slate-400">К оглавлению</div>
                      <div class="text-sm font-bold text-navy">Карта всего курса</div>
                    </div>
                  </a>`
            }
            ${
              nextLesson
                ? `<a href="${nextLesson.file}" class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-navy hover:bg-ocean text-white transition shadow-sm">
                    <div class="min-w-0">
                      <div class="text-[11px] font-bold uppercase text-sky-200">Дальше по курсу</div>
                      <div class="text-sm font-bold truncate">${nextLesson.short}: ${nextLesson.title}</div>
                    </div>
                    <span class="text-xl shrink-0">→</span>
                  </a>`
                : `<a href="index.html" class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-100 hover:bg-sky-50 border border-slate-200 text-navy transition">
                    <div>
                      <div class="text-[11px] font-bold uppercase text-slate-500">Дальше</div>
                      <div class="text-sm font-bold">Вернуться на карту курса (День 3 скоро!)</div>
                    </div>
                    <span class="text-xl shrink-0">→</span>
                  </a>`
            }
          </div>
        </div>
      `;

      const doneBtn = document.getElementById('toggle-done-btn');
      doneBtn.addEventListener('click', () => {
        const cur = loadProgress();
        cur[pageId] = !cur[pageId];
        saveProgress(cur);
        const nowDone = !!cur[pageId];
        doneBtn.textContent = nowDone ? '✅ Глава пройдена!' : '☐ Отметить как пройденную';
        doneBtn.className = `px-4 py-2.5 rounded-xl text-sm font-bold transition shadow-sm shrink-0 ${
          nowDone
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-slate-100 hover:bg-emerald-50 text-navy border border-slate-300'
        }`;
      });
    }
  }

  // 5. Интерактивные кнопки «Показать ответ» для вопросов «Остановись и подумай»
  function initSpoilers() {
    document.querySelectorAll('[data-spoiler-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-spoiler-btn');
        const box = document.getElementById(targetId);
        if (!box) return;
        const isOpen = box.classList.toggle('open');
        btn.textContent = isOpen ? 'Скрыть разбор ▲' : 'Проверить себя (показать ответ) ▼';
      });
    });
  }

  // 6. Сохранение галочек в чек-листах самостоятельных задач
  function initChecklists() {
    const pageId = document.body.dataset.page || 'index';
    const key = 'rosatom_checks_' + pageId;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}

    document.querySelectorAll('input[data-check-id]').forEach((cb) => {
      const id = cb.getAttribute('data-check-id');
      if (saved[id]) cb.checked = true;
      cb.addEventListener('change', () => {
        saved[id] = cb.checked;
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
      });
    });
  }

  // Экспортируем утилиту для главной страницы
  window.COURSE_APP = { loadProgress };

  document.addEventListener('DOMContentLoaded', () => {
    buildShell();
    initSpoilers();
    initChecklists();
  });
})();
