// Dynamic Faculty Loader & Unified Filter/Search Engine - Indian Central School
(function () {
  const grid = document.getElementById('faculty-cards-grid');
  const countText = document.getElementById('faculty-count-text');
  const searchInput = document.getElementById('faculty-search-input');
  const emptyState = document.getElementById('faculty-empty-state');
  const resetBtn = document.getElementById('faculty-reset-filter');
  const filterBtns = Array.from(
    document.querySelectorAll('.faculty-pill, .faculty-filter-btn')
  );

  if (!grid) return;

  const CATEGORY_META = {
    all: {
      label: 'All Staff',
      badge: 'bg-slate-100 text-slate-800 border-slate-200',
      icon: 'users',
      avatar: 'from-brand-navy to-brand-blue text-amber-300'
    },
    senior: {
      label: 'Secondary & Mentors (9th–10th)',
      badge: 'bg-blue-50 text-blue-800 border-blue-200',
      icon: 'graduation-cap',
      avatar: 'from-brand-navy to-blue-800 text-amber-300'
    },
    junior: {
      label: 'Junior & Pre-Primary Wing',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: 'book-open',
      avatar: 'from-emerald-800 to-teal-700 text-emerald-100'
    },
    sports: {
      label: 'Sports, NCC & Scouts',
      badge: 'bg-amber-50 text-amber-900 border-amber-200',
      icon: 'trophy',
      avatar: 'from-amber-700 to-amber-600 text-amber-50'
    },
    admin: {
      label: 'Admin, Accounts & Arts',
      badge: 'bg-slate-100 text-slate-800 border-slate-300',
      icon: 'briefcase',
      avatar: 'from-slate-800 to-brand-navy text-amber-200'
    }
  };

  const ACTIVE_PILL_CLASSES = [
    'active',
    'bg-brand-navy',
    'text-amber-300',
    'border-brand-navy',
    'shadow-xs'
  ];
  const INACTIVE_PILL_CLASSES = [
    'bg-[#FAF8F5]',
    'text-slate-700',
    'hover:text-brand-navy',
    'hover:bg-[#EFE9DD]',
    'border-[#E6DFC9]'
  ];

  // Remember each button's clean base label (without trailing count)
  filterBtns.forEach(btn => {
    if (!btn.dataset.baseLabel) {
      btn.dataset.baseLabel = btn.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
    }
    btn.setAttribute('type', 'button');
  });

  let allFaculty = [];
  let currentCategory = 'all';
  let currentQuery = '';

  function getBtnCategory(btn) {
    return (btn.getAttribute('data-cat') || btn.getAttribute('data-category') || 'all').toLowerCase();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Fallback parser so filtering still works offline if fetch fails
  function readStaticCards() {
    const cards = Array.from(grid.querySelectorAll('.faculty-card'));
    return cards.map((card, idx) => {
      const name = (card.querySelector('h3')?.textContent || '').trim();
      const role = (card.querySelector('p')?.textContent || '').trim();
      const badgeEl = card.querySelector('span');
      const subject = (badgeEl?.textContent || '').trim();
      const qualEl = card.querySelectorAll('.border-t span')[1];
      const qualification = (qualEl?.textContent || '').trim();
      const img = card.querySelector('img')?.getAttribute('src') || '';
      const initials = (
        card.querySelector('.rounded-xl > span')?.textContent ||
        name.slice(0, 2).toUpperCase()
      ).trim();
      return {
        id: 'static-' + idx,
        name,
        role,
        subject,
        category: (card.getAttribute('data-category') || 'senior').toLowerCase(),
        qualification,
        image: img,
        initials
      };
    });
  }

  function updatePillCounts() {
    const counts = { all: allFaculty.length };
    allFaculty.forEach(f => {
      const cat = (f.category || 'senior').toLowerCase();
      counts[cat] = (counts[cat] || 0) + 1;
    });

    filterBtns.forEach(btn => {
      const cat = getBtnCategory(btn);
      const count = counts[cat] || 0;
      const base = btn.dataset.baseLabel || btn.textContent.trim();
      const isActive = cat === currentCategory;
      const badgeCls = isActive
        ? 'bg-amber-300/20 text-amber-200'
        : 'bg-brand-navy/8 text-slate-600';
      btn.innerHTML =
        `<span>${escapeHtml(base)}</span>` +
        `<span class="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${badgeCls}">${count}</span>`;
      btn.classList.add('inline-flex', 'items-center');
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function updatePillStyles() {
    filterBtns.forEach(btn => {
      const cat = getBtnCategory(btn);
      const isActive = cat === currentCategory;
      if (isActive) {
        btn.classList.remove(...INACTIVE_PILL_CLASSES);
        btn.classList.add(...ACTIVE_PILL_CLASSES);
      } else {
        btn.classList.remove(...ACTIVE_PILL_CLASSES);
        btn.classList.add(...INACTIVE_PILL_CLASSES);
      }
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function filterData() {
    return allFaculty.filter(f => {
      const cat = (f.category || 'senior').toLowerCase();
      const matchesCat = currentCategory === 'all' || cat === currentCategory;
      const text = `${f.name || ''} ${f.subject || ''} ${f.role || ''} ${f.qualification || ''}`.toLowerCase();
      const matchesSearch = !currentQuery || text.includes(currentQuery);
      return matchesCat && matchesSearch;
    });
  }

  function render() {
    const list = filterData();
    const total = allFaculty.length;
    const activeMeta = CATEGORY_META[currentCategory] || CATEGORY_META.all;

    if (countText) {
      const memberWord = list.length === 1 ? 'Member' : 'Members';
      if (currentCategory === 'all' && !currentQuery) {
        countText.textContent = `Showing ${list.length} ${memberWord}`;
      } else if (currentCategory !== 'all') {
        countText.textContent = `Showing ${list.length} of ${total} Members • ${activeMeta.label}`;
      } else {
        countText.textContent = `Showing ${list.length} of ${total} Members`;
      }
    }

    if (list.length === 0) {
      grid.innerHTML = '';
      grid.classList.add('hidden');
      if (emptyState) {
        emptyState.classList.remove('hidden');
      }
      return;
    }

    grid.classList.remove('hidden');
    if (emptyState) {
      emptyState.classList.add('hidden');
    }

    grid.innerHTML = list.map(f => {
      const cat = (f.category || 'senior').toLowerCase();
      const meta = CATEGORY_META[cat] || CATEGORY_META.senior;
      const initials = escapeHtml(f.initials || (f.name || 'IC').slice(0, 2).toUpperCase());
      const searchStr = escapeHtml(
        `${f.name || ''} ${f.subject || ''} ${f.role || ''} ${f.qualification || ''}`
      ).toLowerCase();

      return `
      <div class="faculty-card group bg-white rounded-2xl p-5 border border-[#E6DFC9] hover:border-amber-400 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 flex flex-col justify-between" data-category="${escapeHtml(cat)}" data-search="${searchStr}">
        <div>
          <div class="flex items-start gap-3.5 mb-3.5">
            <div class="w-13 h-13 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 border border-[#E6DFC9] bg-gradient-to-br ${meta.avatar} flex items-center justify-center font-serif font-black text-lg shadow-inner group-hover:scale-105 transition relative">
              ${f.image ? `<img src="${escapeHtml(f.image)}" alt="${escapeHtml(f.name)}" class="w-full h-full object-cover hidden" onload="this.classList.remove('hidden');" onerror="this.remove();" />` : ''}
              <span>${initials}</span>
            </div>
            <div class="min-w-0 flex-1 space-y-0.5">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badge} max-w-full">
                <i data-lucide="${meta.icon}" class="w-2.5 h-2.5 shrink-0"></i>
                <span class="truncate">${escapeHtml(f.subject || 'Faculty')}</span>
              </span>
              <h3 class="font-serif text-[15px] sm:text-base font-bold text-brand-navy group-hover:text-brand-blue transition truncate" title="${escapeHtml(f.name || '')}">
                ${escapeHtml(f.name || '')}
              </h3>
              <p class="text-[11.5px] font-medium text-slate-600 line-clamp-1" title="${escapeHtml(f.role || '')}">
                ${escapeHtml(f.role || 'Teacher')}
              </p>
            </div>
          </div>
          <div class="border-t border-[#F0EAE1] pt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span class="text-slate-400 font-medium shrink-0">Qualification</span>
            <span class="font-semibold text-brand-navy text-right line-clamp-1" title="${escapeHtml(f.qualification || '')}">${escapeHtml(f.qualification || 'Certified')}</span>
          </div>
        </div>
      </div>`;
    }).join('');

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function applyFilter() {
    updatePillStyles();
    updatePillCounts();
    render();
  }

  function resetAll() {
    currentCategory = 'all';
    currentQuery = '';
    if (searchInput) searchInput.value = '';
    applyFilter();
  }

  // Bind filter pills immediately (works for both live JSON & static fallback)
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = getBtnCategory(btn);
      applyFilter();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', e => {
      currentQuery = e.target.value.toLowerCase().trim();
      render();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetAll);
  }

  // Seed with static DOM immediately so filtering works before fetch completes or offline
  allFaculty = readStaticCards();
  updatePillStyles();
  updatePillCounts();

  async function loadFaculty() {
    try {
      const res = await fetch('data/faculty.json?_t=' + Date.now());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        allFaculty = data;
      }
      applyFilter();
    } catch (e) {
      console.warn('Could not load dynamic faculty.json, using static faculty list:', e);
      applyFilter();
    }
  }

  loadFaculty();
})();
