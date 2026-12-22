(function () {
  const LIKES_KEY = 'us_holiday_2026_likes_v1';
  const DISLIKES_KEY = 'us_holiday_2026_dislikes_v1';

  function loadSet(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch {
      return new Set();
    }
  }

  function saveSet(key, set) {
    try {
      const sorted = Array.from(set).sort((a, b) => Number(a) - Number(b));
      localStorage.setItem(key, JSON.stringify(sorted));
    } catch {}
  }

  function parseSharedLikes() {
    const params = new URLSearchParams(window.location.search);
    const likedParam = params.get('liked');
    if (!likedParam) return new Set();
    const nums = likedParam.split(',').map(s => s.trim()).filter(s => /^\d+$/.test(s) && Number(s) >= 1 && Number(s) <= 30);
    return new Set(nums);
  }

  let likes = loadSet(LIKES_KEY);
  let dislikes = loadSet(DISLIKES_KEY);
  let sharedLikes = parseSharedLikes();
  let toastTimer = null;

  function showUndoToast(labelText, rank) {
    let toast = document.getElementById('undoToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'undoToast';
      toast.className = 'undo-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.innerHTML = '';
    const msg = document.createElement('span');
    msg.textContent = labelText;
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.textContent = 'Undo';
    undoBtn.addEventListener('click', () => {
      dislikes.delete(String(rank));
      saveSet(DISLIKES_KEY, dislikes);
      toast.classList.add('hidden');
      syncUI();
    });
    toast.appendChild(msg);
    toast.appendChild(undoBtn);
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 4500);
  }

  function updateLikeButton(btn, isLiked) {
    btn.setAttribute('aria-pressed', isLiked ? 'true' : 'false');
    const icon = btn.querySelector('.heart-icon');
    const label = btn.querySelector('.like-label');
    if (icon) icon.textContent = isLiked ? '♥' : '♡';
    if (label) {
      if (btn.dataset.style === 'hero') label.textContent = isLiked ? 'Liked — In Shortlist' : 'Like this Destination';
      else if (btn.dataset.style === 'compact') label.textContent = '';
      else label.textContent = isLiked ? 'Liked' : 'Like';
    }
  }

  function updateDislikeButton(btn, isDisliked) {
    btn.setAttribute('aria-pressed', isDisliked ? 'true' : 'false');
    const label = btn.querySelector('.dislike-label');
    if (label) {
      if (btn.dataset.style === 'hero') label.textContent = isDisliked ? 'Hidden (Disliked)' : 'Dislike & Hide';
      else if (btn.dataset.style === 'compact') label.textContent = '';
      else label.textContent = isDisliked ? 'Hidden' : 'Hide';
    }
  }

  function syncUI() {
    document.querySelectorAll('.like-btn[data-rank]').forEach(btn => {
      updateLikeButton(btn, likes.has(String(btn.dataset.rank)));
    });
    document.querySelectorAll('.dislike-btn[data-rank]').forEach(btn => {
      updateDislikeButton(btn, dislikes.has(String(btn.dataset.rank)));
    });
    document.querySelectorAll('.js-liked-count').forEach(el => { el.textContent = String(likes.size); });
    document.querySelectorAll('.js-disliked-count').forEach(el => { el.textContent = String(dislikes.size); });
    document.querySelectorAll('.pick-card[data-rank]').forEach(el => {
      const hidePick = dislikes.has(String(el.dataset.rank));
      el.classList.toggle('hidden', hidePick);
      el.hidden = hidePick;
    });

    const showHiddenChk = document.getElementById('chkShowHidden');
    const showHidden = !!(showHiddenChk && showHiddenChk.checked);

    document.querySelectorAll('.dest-card[data-rank], #tableBody tr[data-rank]').forEach(el => {
      const r = String(el.dataset.rank);
      const isMine = likes.has(r);
      const isDisliked = dislikes.has(r);
      const isPartner = sharedLikes.has(r);
      el.dataset.liked = isMine ? '1' : '0';
      el.dataset.disliked = isDisliked ? '1' : '0';
      el.dataset.partner = isPartner ? '1' : '0';
      el.dataset.mutual = (isMine && isPartner) ? '1' : '0';
      el.classList.toggle('is-liked', isMine);
      el.classList.toggle('is-disliked', isDisliked);
      el.classList.toggle('is-mutual', isMine && isPartner);
      if (isDisliked && !showHidden) {
        el.classList.add('hidden');
        el.hidden = true;
      }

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
      window.__onLikesUpdated(likes, sharedLikes, dislikes);
    }
  }

  function toggleLike(rank) {
    const key = String(rank);
    if (likes.has(key)) likes.delete(key);
    else {
      likes.add(key);
      if (dislikes.has(key)) { dislikes.delete(key); saveSet(DISLIKES_KEY, dislikes); }
    }
    saveSet(LIKES_KEY, likes);
    syncUI();
  }

  function toggleDislike(rank, name) {
    const key = String(rank);
    let nowHidden = false;
    if (dislikes.has(key)) dislikes.delete(key);
    else {
      dislikes.add(key);
      nowHidden = true;
      if (likes.has(key)) { likes.delete(key); saveSet(LIKES_KEY, likes); }
    }
    saveSet(DISLIKES_KEY, dislikes);
    syncUI();
    if (nowHidden) showUndoToast(`Hidden ${name ? `"${name}"` : 'destination'}`, key);
  }

  function clearLikes() { likes.clear(); saveSet(LIKES_KEY, likes); syncUI(); }
  function clearDislikes() { dislikes.clear(); saveSet(DISLIKES_KEY, dislikes); syncUI(); }
  function mergeSharedIntoLikes() {
    sharedLikes.forEach(r => { likes.add(r); dislikes.delete(r); });
    saveSet(LIKES_KEY, likes);
    saveSet(DISLIKES_KEY, dislikes);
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
    const likeBtn = e.target.closest('.like-btn[data-rank]');
    if (likeBtn) { e.preventDefault(); e.stopPropagation(); toggleLike(likeBtn.dataset.rank); return; }
    const dislikeBtn = e.target.closest('.dislike-btn[data-rank]');
    if (dislikeBtn) { e.preventDefault(); e.stopPropagation(); toggleDislike(dislikeBtn.dataset.rank, dislikeBtn.dataset.name || ''); }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === LIKES_KEY || e.key === DISLIKES_KEY) {
      likes = loadSet(LIKES_KEY);
      dislikes = loadSet(DISLIKES_KEY);
      syncUI();
    }
  });

  // Destination Page Tabs
  function initReportTabs() {
    const tabs = Array.from(document.querySelectorAll('.report-tab[data-tab]'));
    if (!tabs.length) return;
    const panels = Array.from(document.querySelectorAll('.tab-panel[data-tab]'));

    function activate(tabId, updateHash) {
      tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.tab === tabId ? 'true' : 'false'));
      panels.forEach(p => p.classList.toggle('hidden', p.dataset.tab !== tabId));
      if (updateHash) history.replaceState(null, '', '#' + tabId);
    }

    tabs.forEach(t => {
      t.addEventListener('click', () => {
        activate(t.dataset.tab, true);
        const bar = document.querySelector('.report-tabs-bar');
        if (bar && bar.getBoundingClientRect().top < 60) {
          window.scrollTo({ top: bar.offsetTop - 58, behavior: 'smooth' });
        }
      });
    });

    const initialHash = location.hash.replace('#', '');
    if (tabs.some(t => t.dataset.tab === initialHash)) {
      activate(initialHash, false);
    }

    document.querySelectorAll('.js-jump-tab[data-jump-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.jumpTab;
        if (tabs.some(t => t.dataset.tab === target)) {
          activate(target, true);
          const bar = document.querySelector('.report-tabs-bar');
          if (bar) window.scrollTo({ top: bar.offsetTop - 58, behavior: 'smooth' });
        }
      });
    });
  }

  // Interactive Search + Category + OPEN Filter on Large Activity Tables
  function initTableFilters() {
    document.querySelectorAll('.section-card .table-wrapper').forEach((wrap) => {
      const tbody = wrap.querySelector('tbody');
      const headers = Array.from(wrap.querySelectorAll('thead th')).map(th => th.textContent.trim().toLowerCase());
      if (!tbody || tbody.rows.length < 7) return;

      const catColIdx = headers.findIndex(h => h.includes('category'));
      const toolbar = document.createElement('div');
      toolbar.className = 'table-toolbar';

      const input = document.createElement('input');
      input.type = 'search';
      input.placeholder = `Search ${tbody.rows.length} items…`;
      input.setAttribute('aria-label', 'Filter table items');

      let catSelect = null;
      if (catColIdx >= 0) {
        const cats = new Set();
        Array.from(tbody.rows).forEach(r => {
          const cell = r.cells[catColIdx];
          if (cell && cell.textContent.trim()) cats.add(cell.textContent.trim());
        });
        if (cats.size > 1) {
          catSelect = document.createElement('select');
          catSelect.setAttribute('aria-label', 'Filter by category');
          const allOpt = document.createElement('option');
          allOpt.value = '';
          allOpt.textContent = 'All Categories';
          catSelect.appendChild(allOpt);
          Array.from(cats).sort().forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.toLowerCase();
            opt.textContent = c;
            catSelect.appendChild(opt);
          });
        }
      }

      const lbl = document.createElement('label');
      lbl.className = 'toggle-label';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      lbl.appendChild(chk);
      lbl.appendChild(document.createTextNode(' ✅ OPEN only'));

      const count = document.createElement('span');
      count.style.cssText = 'font-size:0.8rem;color:var(--muted);font-weight:600;margin-left:auto;';
      count.textContent = `${tbody.rows.length} items`;

      const run = () => {
        const q = input.value.trim().toLowerCase();
        const cat = catSelect ? catSelect.value : '';
        let shown = 0;
        Array.from(tbody.rows).forEach(row => {
          const text = row.textContent.toLowerCase();
          const hasOpen = !!row.querySelector('.st-open, .st-likely');
          const catOk = !cat || (row.cells[catColIdx] && row.cells[catColIdx].textContent.trim().toLowerCase() === cat);
          const ok = (!q || text.includes(q)) && catOk && (!chk.checked || hasOpen);
          row.classList.toggle('hidden', !ok);
          if (ok) shown++;
        });
        count.textContent = `Showing ${shown} of ${tbody.rows.length}`;
      };

      input.addEventListener('input', run);
      chk.addEventListener('change', run);
      if (catSelect) catSelect.addEventListener('change', run);

      toolbar.appendChild(input);
      if (catSelect) toolbar.appendChild(catSelect);
      toolbar.appendChild(lbl);
      toolbar.appendChild(count);
      wrap.parentNode.insertBefore(toolbar, wrap);
    });
  }

  window.HolidayLikes = {
    getLikes: () => likes,
    getDislikes: () => dislikes,
    getSharedLikes: () => sharedLikes,
    toggleLike,
    toggleDislike,
    clearLikes,
    clearDislikes,
    mergeSharedIntoLikes,
    dismissShared,
    getShareUrl,
    syncUI,
  };

  const boot = () => { syncUI(); initReportTabs(); initTableFilters(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
