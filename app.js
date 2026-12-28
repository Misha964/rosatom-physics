/* ==========================================================================
   ОБЩИЙ ДВИЖОК УЧЕБНИКА v2
   Навигация, живой прогресс, авто-оглавление, режим конспекта, шаги задач, словарь
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'rosatom_physics_progress_v2';

  const GLOSSARY = {
    'потенциал': 'Энергия взаимодействия пробного заряда с источниками в расчёте на единицу заряда. φ = W/q₀ при выбранном нуле энергии. Единица — вольт (Дж/Кл).',
    'разность потенциалов': 'Напряжение U₁₂ = φ₁ − φ₂. В электростатике это работа поля на единицу заряда при переходе из точки 1 в точку 2.',
    'эквипотенциальная поверхность': 'Поверхность с одинаковым потенциалом во всех точках. Работа поля вдоль неё равна нулю. Ненулевое поле направлено по нормали к ней.',
    'потенциальное поле': 'Поле, работа которого определяется началом и концом пути. По любому замкнутому контуру работа равна нулю.',
    'электронвольт': 'Единица энергии. При ускорении напряжением 1 В электрон получает 1 эВ ≈ 1,602·10⁻¹⁹ Дж.',
    'квантование': 'Дискретность заряда: в природе заряд не может принимать произвольное дробное значение — он всегда равен целому числу элементарных зарядов e ≈ 1,6·10⁻¹⁹ Кл.',
    'поляризация': 'Смещение или поворот зарядов внутри молекул диэлектрика под действием внешнего электрического поля. Свободного перетекания тока при этом нет.',
    'суперпозиция': 'Принцип независимости: каждый источник создаёт силу или поле так, словно остальных нет; итоговое действие равно векторной сумме всех вкладов.',
    'пробный заряд': 'Воображаемый точечный положительный заряд q₀, настолько малый, что он сам не сдвигает и не меняет окружающие заряды-источники.',
    'напряжённость': 'Векторная характеристика точки пространства: E = F / q₀ — сила, действующая на каждый +1 кулон заряда в этой точке (Н/Кл или В/м).',
    'силовые линии': 'Воображаемые линии, касательная к которым в каждой точке совпадает с направлением поля E, а густота пропорциональна его модулю.',
    'плотность заряда': 'Сколько заряда приходится на единицу длины (λ, Кл/м), площади (σ, Кл/м²) или объёма (ρ, Кл/м³).',
    'поток': 'Скалярная мера того, сколько линий электрического поля пронизывает выбранную поверхность: Φ = E·S·cos β (для однородного поля).',
    'диполь': 'Пара равных по модулю и противоположных по знаку зарядов (+Q и −Q), находящихся на некотором расстоянии друг от друга.',
    'экстремум': 'Точка максимума (вершина горки) или минимума (дно ямы) функции, где касательная горизонтальна (производная равна нулю).'
  };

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
    } catch (e) {}
  }

  function getFlatLessons() {
    const list = [];
    if (!window.COURSE_DATA) return list;
    window.COURSE_DATA.weeks.forEach((w) => {
      w.lessons.forEach((l) => list.push({ ...l, weekTitle: w.title, weekBadge: w.badge }));
    });
    return list;
  }

  function syncProgressUI() {
    const progress = loadProgress();
    const readyLessons = getFlatLessons().filter((l) => l.ready);
    const doneCount = readyLessons.filter((l) => progress[l.id]).length;

    const badge = document.getElementById('nav-progress-badge');
    if (badge) badge.textContent = `Карта (${doneCount}/${readyLessons.length})`;

    document.querySelectorAll('[data-drawer-icon]').forEach((el) => {
      const id = el.getAttribute('data-drawer-icon');
      const isCurrent = id === (document.body.dataset.page || 'index');
      el.textContent = progress[id] ? '✓' : isCurrent ? '→' : '·';
      el.className = progress[id]
        ? 'mt-0.5 text-xs font-extrabold text-emerald-600 shrink-0 w-4 text-center'
        : isCurrent
          ? 'mt-0.5 text-xs font-extrabold text-ocean shrink-0 w-4 text-center'
          : 'mt-0.5 text-xs text-slate-400 shrink-0 w-4 text-center';
    });
  }

  function buildShell() {
    const pageId = document.body.dataset.page || 'index';
    const hasCompactMode = document.body.dataset.compactSupported === 'true';
    const progress = loadProgress();
    const flatLessons = getFlatLessons();
    const readyLessons = flatLessons.filter((l) => l.ready);
    const currentIdx = readyLessons.findIndex((l) => l.id === pageId);

    // 1. Полоска прогресса чтения
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    document.body.prepend(bar);

    window.addEventListener('scroll', () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
      bar.style.width = pct + '%';
    }, { passive: true });

    // 2. Верхняя навигация
    const nav = document.createElement('nav');
    nav.className = 'top-navbar text-white';
    const doneCount = readyLessons.filter((l) => progress[l.id]).length;
    nav.innerHTML = `
      <div class="max-w-[1120px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <button id="menu-open-btn" type="button" aria-label="Открыть оглавление курса"
            class="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <a href="index.html" class="font-bold text-sm sm:text-base tracking-tight truncate hover:text-sky-200 transition">
            Физика без магии
          </a>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${hasCompactMode ? `
            <button id="compact-toggle-btn" type="button" title="Скрыть длинные аналогии и оставить чистую теорию"
              class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 border border-white/15 transition">
              Режим конспекта
            </button>` : ''}
          <a href="math-toolkit.html"
            class="hidden sm:inline-flex items-center text-xs font-semibold px-3 py-1.5 rounded-lg transition ${pageId === 'math-toolkit' ? 'bg-white text-[#1B365D]' : 'bg-white/10 hover:bg-white/20 text-sky-100'}">
            Математика
          </a>
          <a id="nav-progress-badge" href="index.html"
            class="text-xs font-semibold px-3 py-1.5 rounded-lg transition ${pageId === 'index' ? 'bg-white/25 text-white border border-white/30' : 'bg-white/10 hover:bg-white/20 text-sky-100'}">
            Карта (${doneCount}/${readyLessons.length})
          </a>
        </div>
      </div>
    `;
    document.body.insertBefore(nav, bar.nextSibling);

    if (hasCompactMode) {
      const compactBtn = document.getElementById('compact-toggle-btn');
      function setCompact(on) {
        document.body.classList.toggle('compact-mode', on);
        compactBtn.textContent = on ? 'Полный учебник' : 'Режим конспекта';
        compactBtn.className = on
          ? 'text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 transition'
          : 'text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 border border-white/15 transition';
      }
      compactBtn.addEventListener('click', () => setCompact(!document.body.classList.contains('compact-mode')));
      document.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'exit-compact-btn') setCompact(false);
      });
    }

    // 3. Боковое оглавление курса (Drawer)
    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    const drawer = document.createElement('aside');
    drawer.className = 'sidebar-drawer';

    let weeksHtml = '';
    window.COURSE_DATA.weeks.forEach((week) => {
      let itemsHtml = '';
      week.lessons.forEach((l) => {
        const isCurrent = l.id === pageId;
        const isDone = !!progress[l.id];
        if (l.ready) {
          itemsHtml += `
            <a href="${l.file}" class="flex items-start gap-2 px-3 py-2 rounded-lg text-sm transition ${
              isCurrent
                ? 'bg-sky-50 text-[#1B365D] font-bold border border-sky-200'
                : 'text-slate-700 hover:bg-slate-100'
            }">
              <span data-drawer-icon="${l.id}" class="mt-0.5 text-xs font-extrabold ${isDone ? 'text-emerald-600' : isCurrent ? 'text-[#0077B6]' : 'text-slate-400'} shrink-0 w-4 text-center">${isDone ? '✓' : isCurrent ? '→' : '·'}</span>
              <span class="leading-snug">
                <span class="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">${l.short}</span>
                ${l.title}
              </span>
            </a>`;
        } else {
          itemsHtml += `
            <div class="flex items-start gap-2 px-3 py-1.5 rounded-lg text-xs text-slate-400 select-none">
              <span class="mt-0.5 shrink-0 w-4 text-center">·</span>
              <span class="leading-snug">${l.short} — ${l.title}</span>
            </div>`;
        }
      });

      weeksHtml += `
        <div class="mb-4">
          <div class="px-3 mb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
            ${week.badge} · ${week.title}
          </div>
          <div class="space-y-0.5">${itemsHtml}</div>
        </div>`;
    });

    drawer.innerHTML = `
      <div class="px-4 py-3.5 bg-[#162E50] text-white flex items-center justify-between">
        <div>
          <div class="font-bold text-sm">Содержание учебника</div>
          <div class="text-[11px] text-sky-200">Курс «Росатом» · 10 класс</div>
        </div>
        <button id="menu-close-btn" type="button" aria-label="Закрыть"
          class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-lg leading-none">×</button>
      </div>
      <div class="p-3 overflow-y-auto flex-1">
        <a href="index.html" class="flex items-center gap-2 px-3 py-2 mb-3 rounded-lg text-sm font-bold ${pageId === 'index' ? 'bg-[#1B365D] text-white' : 'bg-slate-100 text-[#1B365D] hover:bg-slate-200'} transition">
          Главная и карта курса
        </a>
        ${weeksHtml}
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    function openMenu() { backdrop.classList.add('open'); drawer.classList.add('open'); }
    function closeMenu() { backdrop.classList.remove('open'); drawer.classList.remove('open'); }

    document.getElementById('menu-open-btn').addEventListener('click', openMenu);
    document.getElementById('menu-close-btn').addEventListener('click', closeMenu);
    backdrop.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(); hidePopover(); } });

    // 4. Нижняя навигация главы
    const footerSlot = document.getElementById('lesson-footer-nav');
    if (footerSlot && currentIdx !== -1) {
      const prevLesson = currentIdx > 0 ? readyLessons[currentIdx - 1] : null;
      const nextLesson = currentIdx < readyLessons.length - 1 ? readyLessons[currentIdx + 1] : null;
      const isDone = !!progress[pageId];

      footerSlot.innerHTML = `
        <div class="chapter-card space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="text-sm font-extrabold text-[#1B365D]">Разобрался с этой главой?</div>
              <div class="text-xs text-slate-500">Отметка сохранится в браузере и сразу обновит карту курса.</div>
            </div>
            <button id="toggle-done-btn" type="button"
              class="px-4 py-2 rounded-lg text-sm font-bold transition shrink-0 ${
                isDone
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-100 hover:bg-emerald-50 text-[#1B365D] border border-slate-300'
              }">
              ${isDone ? '✓ Глава пройдена' : 'Отметить как пройденную'}
            </button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200">
            ${
              prevLesson
                ? `<a href="${prevLesson.file}" class="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 transition">
                    <span class="text-lg text-[#0077B6]">←</span>
                    <div class="min-w-0">
                      <div class="text-[11px] font-bold uppercase text-slate-400">Назад</div>
                      <div class="text-sm font-bold text-[#1B365D] truncate">${prevLesson.short}: ${prevLesson.title}</div>
                    </div>
                  </a>`
                : `<a href="index.html" class="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 transition">
                    <span class="text-lg text-[#0077B6]">←</span>
                    <div>
                      <div class="text-[11px] font-bold uppercase text-slate-400">К оглавлению</div>
                      <div class="text-sm font-bold text-[#1B365D]">Карта курса</div>
                    </div>
                  </a>`
            }
            ${
              nextLesson
                ? `<a href="${nextLesson.file}" class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#1B365D] hover:bg-[#0077B6] text-white transition">
                    <div class="min-w-0">
                      <div class="text-[11px] font-bold uppercase text-sky-200">Дальше</div>
                      <div class="text-sm font-bold truncate">${nextLesson.short}: ${nextLesson.title}</div>
                    </div>
                    <span class="text-lg shrink-0">→</span>
                  </a>`
                : `<a href="index.html" class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-100 hover:bg-sky-50 border border-slate-200 text-[#1B365D] transition">
                    <div>
                      <div class="text-[11px] font-bold uppercase text-slate-500">Дальше</div>
                      <div class="text-sm font-bold">Вернуться на карту курса</div>
                    </div>
                    <span class="text-lg shrink-0">→</span>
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
        doneBtn.textContent = nowDone ? '✓ Глава пройдена' : 'Отметить как пройденную';
        doneBtn.className = `px-4 py-2 rounded-lg text-sm font-bold transition shrink-0 ${
          nowDone
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-slate-100 hover:bg-emerald-50 text-[#1B365D] border border-slate-300'
        }`;
        syncProgressUI();
      });
    }
  }

  // 5. Автоматическое липкое оглавление главы справа
  function initChapterTOC() {
    const tocSlot = document.getElementById('chapter-toc');
    if (!tocSlot) return;
    const sections = Array.from(document.querySelectorAll('section[id][data-toc]'));
    if (!sections.length) return;

    const linksHtml = sections
      .map((s) => `<a href="#${s.id}" class="toc-link" data-toc-link="${s.id}">${s.getAttribute('data-toc')}</a>`)
      .join('');

    tocSlot.innerHTML = `
      <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5 pl-2">В этой главе</div>
      <div class="space-y-0.5">${linksHtml}</div>
    `;

    const linkMap = new Map();
    tocSlot.querySelectorAll('[data-toc-link]').forEach((a) => linkMap.set(a.getAttribute('data-toc-link'), a));

    function setActive(id) {
      linkMap.forEach((a, key) => a.classList.toggle('active', key === id));
    }
    setActive(sections[0].id);

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActive(entry.target.id);
          });
        },
        { rootMargin: '-18% 0px -68% 0px', threshold: 0 }
      );
      sections.forEach((s) => obs.observe(s));
    }
  }

  // 6. Спойлеры («Остановись и подумай» и «Строгий вывод»)
  function initSpoilers() {
    document.querySelectorAll('[data-spoiler-btn]').forEach((btn) => {
      const closedLabel = btn.getAttribute('data-label-closed') || btn.textContent.trim();
      const openLabel = btn.getAttribute('data-label-open') || 'Скрыть ▲';
      btn.addEventListener('click', () => {
        const box = document.getElementById(btn.getAttribute('data-spoiler-btn'));
        if (!box) return;
        const isOpen = box.classList.toggle('open');
        btn.textContent = isOpen ? openLabel : closedLabel;
      });
    });
  }

  // 7. Пошаговый разбор задач
  function initStepWalkthroughs() {
    document.querySelectorAll('[data-step-group]').forEach((group) => {
      const cards = Array.from(group.querySelectorAll('.step-card'));
      cards.forEach((card) => {
        const trigger = card.querySelector('.step-trigger');
        if (trigger) {
          trigger.addEventListener('click', () => card.classList.toggle('open'));
        }
      });

      const toggleAllBtn = group.querySelector('[data-steps-toggle-all]');
      if (toggleAllBtn) {
        toggleAllBtn.addEventListener('click', () => {
          const allOpen = cards.every((c) => c.classList.contains('open'));
          cards.forEach((c) => c.classList.toggle('open', !allOpen));
          toggleAllBtn.textContent = allOpen ? 'Открыть все шаги' : 'Свернуть все шаги';
        });
      }
    });
  }

  // 8. Мини-прогнозы «Угадай до клика»
  function initPredictQuizzes() {
    document.querySelectorAll('[data-predict]').forEach((box) => {
      const opts = Array.from(box.querySelectorAll('[data-predict-opt]'));
      const feedback = box.querySelector('[data-predict-feedback]');
      opts.forEach((btn) => {
        btn.addEventListener('click', () => {
          const isRight = btn.getAttribute('data-predict-opt') === 'correct';
          opts.forEach((o) => {
            o.classList.remove('is-correct', 'is-wrong');
            if (o.getAttribute('data-predict-opt') === 'correct') o.classList.add('is-correct');
          });
          if (!isRight) btn.classList.add('is-wrong');
          if (feedback) {
            feedback.classList.remove('hidden');
            feedback.innerHTML = (isRight ? '<strong class="text-emerald-700">Верно!</strong> ' : '<strong class="text-rose-700">Не совсем, но отличный тест!</strong> ') +
              (btn.getAttribute('data-explain') || box.getAttribute('data-explain') || '');
          }
        });
      });
    });
  }

  // 9. Чек-листы самостоятельных задач
  function initChecklists() {
    const pageId = document.body.dataset.page || 'index';
    const key = 'rosatom_checks_v2_' + pageId;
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

  // 10. Тултипы-словарь терминов
  let popoverEl = null;
  function hidePopover() {
    if (popoverEl) popoverEl.classList.remove('open');
  }
  function initTerms() {
    const btns = document.querySelectorAll('[data-term]');
    if (!btns.length) return;
    popoverEl = document.createElement('div');
    popoverEl.className = 'term-popover';
    document.body.appendChild(popoverEl);

    btns.forEach((btn) => {
      btn.classList.add('term-btn');
      btn.setAttribute('type', 'button');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = (btn.getAttribute('data-term') || '').toLowerCase();
        const text = GLOSSARY[key];
        if (!text) return;
        popoverEl.innerHTML = `<div class="font-bold text-sky-300 text-xs uppercase tracking-wider mb-1">${key}</div><div>${text}</div>`;
        popoverEl.classList.add('open');

        const rect = btn.getBoundingClientRect();
        const pw = popoverEl.offsetWidth;
        const ph = popoverEl.offsetHeight;
        let left = rect.left + rect.width / 2 - pw / 2;
        left = Math.max(12, Math.min(window.innerWidth - pw - 12, left));
        let top = rect.bottom + 8;
        if (top + ph > window.innerHeight - 12) top = rect.top - ph - 8;
        popoverEl.style.left = left + 'px';
        popoverEl.style.top = Math.max(12, top) + 'px';
      });
    });

    document.addEventListener('click', hidePopover);
    window.addEventListener('scroll', hidePopover, { passive: true });
  }

  window.COURSE_APP = { loadProgress, syncProgressUI };

  document.addEventListener('DOMContentLoaded', () => {
    buildShell();
    initChapterTOC();
    initSpoilers();
    initStepWalkthroughs();
    initPredictQuizzes();
    initChecklists();
    initTerms();
  });
})();
