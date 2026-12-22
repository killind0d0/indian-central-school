// Dynamic Achievements Loader & Unified Filter Engine - Indian Central School
(function () {
  const grid = document.getElementById('ach-cards-grid');
  const filterBtns = Array.from(document.querySelectorAll('.ach-pill, .ach-filter-btn'));
  if (!grid) return;

  const ACTIVE_CLS = ['active', 'bg-brand-navy', 'text-amber-300', 'border-brand-navy', 'shadow-xs'];
  const INACTIVE_CLS = ['bg-[#FAF8F5]', 'text-slate-700', 'hover:text-brand-navy', 'hover:bg-[#EFE9DD]', 'border-[#E6DFC9]'];

  filterBtns.forEach(btn => {
    if (!btn.dataset.baseLabel) {
      btn.dataset.baseLabel = btn.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
    }
    btn.setAttribute('type', 'button');
  });

  let allAchievements = [];
  let currentCategory = 'all';

  function matchesCategory(item, catKey) {
    if (catKey === 'all') return true;
    const cat = (item.category || '').toLowerCase().replace(/\s+/g, '');
    if (catKey === 'halloffame') return cat.includes('halloffame');
    if (catKey === 'principal' || catKey === 'principal-awards') {
      return cat.includes('leadership') || cat.includes('principal');
    }
    if (catKey === 'student' || catKey === 'student-awards') {
      return cat.includes('student') || cat.includes('trophy');
    }
    return false;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updatePills() {
    filterBtns.forEach(btn => {
      const catKey = btn.getAttribute('data-ach-cat') || 'all';
      const count = allAchievements.filter(a => matchesCategory(a, catKey)).length;
      const isActive = catKey === currentCategory;
      const base = btn.dataset.baseLabel || btn.textContent.trim();
      btn.textContent = `${base} (${count})`;
      if (isActive) {
        btn.classList.remove(...INACTIVE_CLS);
        btn.classList.add(...ACTIVE_CLS);
      } else {
        btn.classList.remove(...ACTIVE_CLS);
        btn.classList.add(...INACTIVE_CLS);
      }
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function bindLightbox() {
    const modal = document.getElementById('image-lightbox-modal');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    if (!modal || !lbImg) return;

    grid.querySelectorAll('.lightbox-trigger').forEach(el => {
      if (el.dataset.icsLbBound === '1') return;
      el.dataset.icsLbBound = '1';
      el.addEventListener('click', () => {
        lbImg.src = el.getAttribute('data-img-src') || '';
        if (lbCap) lbCap.textContent = el.getAttribute('data-caption') || '';
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.body.style.overflow = 'hidden';
      });
    });
  }

  function render() {
    const filtered = allAchievements.filter(a => matchesCategory(a, currentCategory));

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="col-span-full py-12 text-center text-slate-400 text-sm">No awards found in this category.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(a => {
      const dateLabel = a.date ? `<span class="text-[11px] text-slate-400 font-medium">${escapeHtml(a.date)}</span>` : '';
      return `
      <div class="achievement-card group bg-white rounded-2xl overflow-hidden border border-[#E6DFC9] hover:border-amber-400 hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
        <div class="relative h-64 bg-slate-100 overflow-hidden cursor-pointer lightbox-trigger" data-img-src="${escapeHtml(a.image)}" data-caption="${escapeHtml(a.title)}">
          <img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}" loading="lazy" class="w-full h-full object-cover object-top group-hover:scale-105 transition duration-500" onerror="this.src='assets/logo.png'" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition flex items-end justify-between p-4 text-white">
            <span class="text-xs font-semibold flex items-center gap-1.5"><i data-lucide="zoom-in" class="w-4 h-4"></i> Click to Enlarge</span>
            <span class="text-[11px] bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded">${escapeHtml(a.category || 'Award')}</span>
          </div>
        </div>
        <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                <i data-lucide="trophy" class="w-3 h-3 text-amber-600"></i> ${escapeHtml(a.category || 'Accolade')}
              </span>
              ${dateLabel}
            </div>
            <h3 class="font-serif text-base font-bold text-brand-navy group-hover:text-brand-blue transition leading-snug">
              ${escapeHtml(a.title)}
            </h3>
            <p class="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
              ${escapeHtml(a.description || '')}
            </p>
          </div>
        </div>
      </div>`;
    }).join('');

    bindLightbox();
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.getAttribute('data-ach-cat') || 'all';
      updatePills();
      render();
    });
  });

  async function loadAchievements() {
    try {
      const res = await fetch('data/achievements.json?_t=' + Date.now());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      allAchievements = await res.json();
      updatePills();
      render();
    } catch (e) {
      console.warn('Could not load dynamic achievements.json:', e);
    }
  }

  loadAchievements();
})();
