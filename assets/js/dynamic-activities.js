// Dynamic Student Activities, Tours & Events Gallery - Indian Central School
(function () {
  const grid = document.getElementById('activities-gallery-grid');
  const homeGrid = document.getElementById('home-activities-grid');
  const pillsContainer = document.getElementById('activities-filter-pills');
  const countText = document.getElementById('activities-count-text');

  if (!grid && !homeGrid) return;

  const BADGE_STYLE = {
    tours: 'text-blue-800 bg-blue-50 border-blue-200',
    exhibitions: 'text-purple-800 bg-purple-50 border-purple-200',
    cultural: 'text-rose-800 bg-rose-50 border-rose-200',
    sports: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    honors: 'text-amber-800 bg-amber-50 border-amber-200'
  };

  const CATEGORIES = [
    { id: 'all', label: 'All Moments' },
    { id: 'tours', label: 'Tours & Outreach' },
    { id: 'exhibitions', label: 'Exhibitions & Craft' },
    { id: 'cultural', label: 'Cultural & Stage' },
    { id: 'sports', label: 'Sports & Plantation' },
    { id: 'honors', label: 'Honors & Celebrations' }
  ];

  let allItems = [];
  let activeCat = 'all';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cardHtml(item) {
    const badgeCls = BADGE_STYLE[item.category] || 'text-amber-800 bg-amber-50 border-amber-200';
    const cropCls = item.crop || 'object-center';
    return `
      <div class="group bg-white rounded-2xl overflow-hidden border border-[#E6DFC9] hover:border-amber-400 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 flex flex-col justify-between">
        <div class="relative h-60 bg-slate-100 overflow-hidden cursor-pointer lightbox-trigger" data-img-src="${escapeHtml(item.image)}" data-caption="${escapeHtml(item.title + ' — ' + item.description)}">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" class="w-full h-full object-cover ${cropCls} group-hover:scale-105 transition duration-500" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition flex items-end justify-between p-3.5 text-white">
            <span class="text-[11px] font-semibold flex items-center gap-1.5">
              <i data-lucide="zoom-in" class="w-3.5 h-3.5"></i> Click to Enlarge
            </span>
          </div>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between space-y-2 bg-white border-t border-[#F0EAE1]">
          <div>
            <span class="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border ${badgeCls}">
              ${escapeHtml(item.categoryLabel || 'Activity')}
            </span>
            <h4 class="font-serif font-bold text-[15px] text-brand-navy mt-1.5 leading-snug group-hover:text-brand-blue transition">
              ${escapeHtml(item.title)}
            </h4>
            <p class="text-[11.5px] text-slate-600 mt-1 leading-relaxed">
              ${escapeHtml(item.description || '')}
            </p>
          </div>
        </div>
      </div>
    `;
  }

  function renderPills() {
    if (!pillsContainer) return;
    const counts = { all: allItems.length };
    allItems.forEach(item => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });

    pillsContainer.innerHTML = CATEGORIES.map(cat => {
      const isActive = activeCat === cat.id;
      const cls = isActive
        ? 'bg-brand-navy text-amber-300 border-brand-navy shadow-xs'
        : 'bg-[#FAF8F5] text-slate-700 hover:text-brand-navy hover:bg-[#EFE9DD] border-[#E6DFC9]';
      const countCls = isActive
        ? 'bg-amber-300/20 text-amber-200'
        : 'bg-brand-navy/8 text-slate-600';
      return `
        <button type="button" data-act-cat="${cat.id}" aria-pressed="${isActive ? 'true' : 'false'}" class="inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${cls}">
          <span>${escapeHtml(cat.label)}</span>
          <span class="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${countCls}">${counts[cat.id] || 0}</span>
        </button>
      `;
    }).join('');

    pillsContainer.querySelectorAll('[data-act-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.getAttribute('data-act-cat') || 'all';
        renderPills();
        renderFacilitiesGrid();
      });
    });
  }

  function renderFacilitiesGrid() {
    if (!grid) return;
    const list = activeCat === 'all'
      ? allItems
      : allItems.filter(item => item.category === activeCat);

    if (countText) {
      const label = (CATEGORIES.find(c => c.id === activeCat) || CATEGORIES[0]).label;
      countText.textContent = activeCat === 'all'
        ? `Showing ${list.length} Moments`
        : `Showing ${list.length} of ${allItems.length} Moments • ${label}`;
    }

    grid.innerHTML = list.map(cardHtml).join('');
    bindLightbox(grid);
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function renderHomeStrip() {
    if (!homeGrid) return;
    const featured = allItems.filter(item => item.featured).slice(0, 6);
    homeGrid.innerHTML = featured.map(cardHtml).join('');
    bindLightbox(homeGrid);
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // Ensure dynamically inserted cards work with the page's existing lightbox
  function bindLightbox(container) {
    const modal = document.getElementById('image-lightbox-modal');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    if (!modal || !lbImg) return;

    container.querySelectorAll('.lightbox-trigger').forEach(el => {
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

  async function init() {
    try {
      const res = await fetch('data/activities.json?_t=' + Date.now());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) return;
      allItems = data;
      renderPills();
      renderFacilitiesGrid();
      renderHomeStrip();
    } catch (e) {
      console.warn('Could not load activities.json:', e);
    }
  }

  init();
})();
