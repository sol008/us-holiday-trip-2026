(function () {
  const STORAGE_KEY = 'us_holiday_2026_likes_v1';

  function loadLikes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch {
      return new Set();
    }
  }

  function saveLikes(set) {
    try {
      const sorted = Array.from(set).sort((a, b) => Number(a) - Number(b));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    } catch {}
  }

  function parseSharedLikes() {
    const params = new URLSearchParams(window.location.search);
    const likedParam = params.get('liked');
    if (!likedParam) return new Set();
    const nums = likedParam.split(',').map(s => s.trim()).filter(s => /^\d+$/.test(s) && Number(s) >= 1 && Number(s) <= 30);
    return new Set(nums);
  }

  let likes = loadLikes();
  let sharedLikes = parseSharedLikes();

  function updateButton(btn, isLiked) {
    btn.setAttribute('aria-pressed', isLiked ? 'true' : 'false');
    const icon = btn.querySelector('.heart-icon');
    const label = btn.querySelector('.like-label');
    if (icon) icon.textContent = isLiked ? '♥' : '♡';
    if (label) {
      if (btn.dataset.style === 'hero') {
        label.textContent = isLiked ? 'Liked — In Shortlist' : 'Like this Destination';
      } else if (btn.dataset.style === 'compact') {
        label.textContent = '';
      } else {
        label.textContent = isLiked ? 'Liked' : 'Like';
      }
    }
  }

  function syncUI() {
    document.querySelectorAll('.like-btn[data-rank]').forEach(btn => {
      updateButton(btn, likes.has(String(btn.dataset.rank)));
    });

    document.querySelectorAll('.js-liked-count').forEach(el => {
      el.textContent = String(likes.size);
    });

    document.querySelectorAll('.dest-card[data-rank], #tableBody tr[data-rank]').forEach(el => {
      const r = String(el.dataset.rank);
      const isMine = likes.has(r);
      const isPartner = sharedLikes.has(r);
      el.dataset.liked = isMine ? '1' : '0';
      el.dataset.partner = isPartner ? '1' : '0';
      el.dataset.mutual = (isMine && isPartner) ? '1' : '0';
      el.classList.toggle('is-liked', isMine);
      el.classList.toggle('is-mutual', isMine && isPartner);

      const badge = el.querySelector('.js-partner-badge');
      if (badge) {
        if (isMine && isPartner) {
          badge.textContent = '💞 Mutual Match';
          badge.className = 'stat-pill badge-mutual js-partner-badge';
        } else if (isPartner) {
          badge.textContent = '💌 Shared Pick';
          badge.className = 'stat-pill good js-partner-badge';
        } else {
          badge.textContent = '';
          badge.className = 'stat-pill hidden js-partner-badge';
        }
      }
    });

    if (typeof window.__onLikesUpdated === 'function') {
      window.__onLikesUpdated(likes, sharedLikes);
    }
  }

  function toggleLike(rank) {
    const key = String(rank);
    if (likes.has(key)) likes.delete(key);
    else likes.add(key);
    saveLikes(likes);
    syncUI();
  }

  function clearLikes() {
    likes.clear();
    saveLikes(likes);
    syncUI();
  }

  function mergeSharedIntoLikes() {
    sharedLikes.forEach(r => likes.add(r));
    saveLikes(likes);
    syncUI();
  }

  function dismissShared() {
    sharedLikes = new Set();
    const url = new URL(window.location.href);
    url.searchParams.delete('liked');
    window.history.replaceState({}, '', url.toString());
    syncUI();
  }

  function getShareUrl() {
    const sorted = Array.from(likes).sort((a, b) => Number(a) - Number(b));
    const base = window.location.origin + window.location.pathname.replace(/destinations\/[^/]+$/, '');
    const normalized = base.endsWith('/') || base.endsWith('.html') ? base : base + '/';
    return sorted.length ? `${normalized}?liked=${sorted.join(',')}` : normalized;
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.like-btn[data-rank]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    toggleLike(btn.dataset.rank);
  });

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      likes = loadLikes();
      syncUI();
    }
  });

  // Auto-enhance large activity tables on destination pages with quick search + OPEN filter
  function initTableFilters() {
    document.querySelectorAll('.report-body .table-wrapper').forEach((wrap) => {
      const tbody = wrap.querySelector('tbody');
      if (!tbody || tbody.rows.length < 8) return;
      const toolbar = document.createElement('div');
      toolbar.className = 'table-toolbar';

      const input = document.createElement('input');
      input.type = 'search';
      input.placeholder = `Filter ${tbody.rows.length} rows…`;
      input.setAttribute('aria-label', 'Filter table rows');

      const lbl = document.createElement('label');
      lbl.className = 'toggle-label';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      lbl.appendChild(chk);
      lbl.appendChild(document.createTextNode(' OPEN only'));

      const count = document.createElement('span');
      count.style.cssText = 'font-size:0.8rem;color:var(--muted);font-weight:600;';
      count.textContent = `${tbody.rows.length} items`;

      const run = () => {
        const q = input.value.trim().toLowerCase();
        let shown = 0;
        Array.from(tbody.rows).forEach(row => {
          const text = row.textContent.toLowerCase();
          const hasOpen = !!row.querySelector('.st-open, .st-likely');
          const ok = (!q || text.includes(q)) && (!chk.checked || hasOpen);
          row.classList.toggle('hidden', !ok);
          if (ok) shown++;
        });
        count.textContent = `Showing ${shown} of ${tbody.rows.length}`;
      };
      input.addEventListener('input', run);
      chk.addEventListener('change', run);

      toolbar.appendChild(input);
      toolbar.appendChild(lbl);
      toolbar.appendChild(count);
      wrap.parentNode.insertBefore(toolbar, wrap);
    });
  }

  window.HolidayLikes = {
    getLikes: () => likes,
    getSharedLikes: () => sharedLikes,
    toggleLike,
    clearLikes,
    mergeSharedIntoLikes,
    dismissShared,
    getShareUrl,
    syncUI,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { syncUI(); initTableFilters(); });
  } else {
    syncUI();
    initTableFilters();
  }
})();
