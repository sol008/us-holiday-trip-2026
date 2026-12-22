(function () {
  const LIKES_KEY = 'us_holiday_2026_likes_v2';
  const DISLIKES_KEY = 'us_holiday_2026_dislikes_v2';
  const LEGACY_RANK_TO_SLUG = {
    '1': 'texas-san-antonio-austin-hill-country-fredericksburg-johnson',
    '2': 'washington-dc-philadelphia-baltimore-short-train-from-nyc',
    '3': 'las-vegas-red-rock-valley-of-fire-hoover-dam-death-valley',
    '4': 'florida-miami-keys-gulf-coast-orlando',
    '5': 'road-trip-ideas-from-nyc-multi-stop-combos-e-g-vegas-utah-pa',
    '6': 'oahu-hawaii-honolulu-waikiki-north-shore',
    '7': 'southern-california-los-angeles-san-diego-palm-springs-joshu',
    '8': 'new-orleans-louisiana',
    '9': 'new-york-city-holiday-staycation-for-nyc-area-couple',
    '10': 'arizona-phoenix-scottsdale-sedona-grand-canyon-tucson',
    '11': 'charleston-sc-savannah-ga-hilton-head-asheville-nc-biltmore-',
    '12': 'nashville-gatlinburg-pigeon-forge-great-smoky-mountains',
    '13': 'new-england-winter-vermont-stowe-woodstock-white-mountains-n',
    '14': 'chicago-illinois',
    '15': 'alaska-fairbanks-chena-hot-springs-anchorage-girdwood',
    '16': 'big-sky-whitefish-montana-sun-valley-idaho-glacier-np-winter',
    '17': 'colorado-ski-towns-aspen-vail-breckenridge-telluride-steambo',
    '18': 'jackson-hole-wyoming-yellowstone-winter-snowcoach-old-faithf',
    '19': 'lake-tahoe-mammoth-lakes-california-nevada',
    '20': 'maui-hawaii',
    '21': 'florida-miami-keys-gulf-coast-orlando',
    '22': 'florida-miami-keys-gulf-coast-orlando',
    '23': 'puerto-rico-san-juan-vieques-bioluminescent-bay-el-yunque-cu',
    '24': 'san-francisco-napa-sonoma-big-sur-monterey-carmel',
    '25': 'new-mexico-santa-fe-taos-albuquerque',
    '26': 'pacific-northwest-seattle-leavenworth-bavarian-christmas-vil',
    '27': 'us-virgin-islands-st-thomas-st-john-st-croix',
    '28': 'utah-park-city-salt-lake-city-zion-bryce-arches-winter',
    '29': 'big-island-hawaii',
    '30': 'kauai-hawaii',
  };

  function loadSet(key, legacyKey) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        const arr = JSON.parse(raw);
        return new Set(Array.isArray(arr) ? arr.map(String) : []);
      }
      if (legacyKey) {
        const oldRaw = localStorage.getItem(legacyKey);
        if (oldRaw) {
          const oldArr = JSON.parse(oldRaw);
          const migrated = new Set();
          if (Array.isArray(oldArr)) {
            oldArr.forEach(r => {
              const slug = LEGACY_RANK_TO_SLUG[String(r)];
              if (slug) migrated.add(slug);
            });
          }
          localStorage.setItem(key, JSON.stringify(Array.from(migrated)));
          return migrated;
        }
      }
      return new Set();
    } catch {
      return new Set();
    }
  }

  function saveSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(set).sort()));
    } catch {}
  }

  function parseSharedLikes() {
    const params = new URLSearchParams(window.location.search);
    const likedParam = params.get('liked');
    if (!likedParam) return new Set();
    const out = new Set();
    likedParam.split(',').map(s => s.trim()).filter(Boolean).forEach(tok => {
      if (/^\d+$/.test(tok)) {
        const mapped = LEGACY_RANK_TO_SLUG[tok];
        if (mapped) out.add(mapped);
      } else {
        out.add(tok);
      }
    });
    return out;
  }

  let likes = loadSet(LIKES_KEY, 'us_holiday_2026_likes_v1');
  let dislikes = loadSet(DISLIKES_KEY, 'us_holiday_2026_dislikes_v1');
  likes.forEach(s => dislikes.delete(s));
  let sharedLikes = parseSharedLikes();
  let toastTimer = null;

  function showUndoToast(labelText, slug) {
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
      dislikes.delete(String(slug));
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
    document.querySelectorAll('.like-btn[data-slug]').forEach(btn => {
      updateLikeButton(btn, likes.has(String(btn.dataset.slug)));
    });
    document.querySelectorAll('.dislike-btn[data-slug]').forEach(btn => {
      updateDislikeButton(btn, dislikes.has(String(btn.dataset.slug)));
    });
    document.querySelectorAll('.js-liked-count').forEach(el => { el.textContent = String(likes.size); });
    document.querySelectorAll('.js-disliked-count').forEach(el => { el.textContent = String(dislikes.size); });
    document.querySelectorAll('.pick-card[data-slug]').forEach(el => {
      const hidePick = dislikes.has(String(el.dataset.slug));
      el.classList.toggle('hidden', hidePick);
      el.hidden = hidePick;
    });

    const showHiddenChk = document.getElementById('chkShowHidden');
    const showHidden = !!(showHiddenChk && showHiddenChk.checked);

    document.querySelectorAll('.dest-card[data-slug], #tableBody tr[data-slug]').forEach(el => {
      const s = String(el.dataset.slug);
      const isMine = likes.has(s);
      const isDisliked = dislikes.has(s);
      const isPartner = sharedLikes.has(s);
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

  function toggleLike(slug) {
    const key = String(slug);
    if (likes.has(key)) likes.delete(key);
    else {
      likes.add(key);
      if (dislikes.has(key)) { dislikes.delete(key); saveSet(DISLIKES_KEY, dislikes); }
    }
    saveSet(LIKES_KEY, likes);
    syncUI();
  }

  function toggleDislike(slug, name) {
    const key = String(slug);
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
    sharedLikes.forEach(s => { likes.add(s); dislikes.delete(s); });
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
    const sorted = Array.from(likes).sort();
    const base = window.location.origin + window.location.pathname.replace(/destinations\/[^/]+$/, '');
    const normalized = base.endsWith('/') || base.endsWith('.html') ? base : base + '/';
    return sorted.length ? `${normalized}?liked=${sorted.join(',')}` : normalized;
  }

  document.addEventListener('click', (e) => {
    const likeBtn = e.target.closest('.like-btn[data-slug]');
    if (likeBtn) { e.preventDefault(); e.stopPropagation(); toggleLike(likeBtn.dataset.slug); return; }
    const dislikeBtn = e.target.closest('.dislike-btn[data-slug]');
    if (dislikeBtn) { e.preventDefault(); e.stopPropagation(); toggleDislike(dislikeBtn.dataset.slug, dislikeBtn.dataset.name || ''); }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === LIKES_KEY || e.key === DISLIKES_KEY) {
      likes = loadSet(LIKES_KEY);
      dislikes = loadSet(DISLIKES_KEY);
      syncUI();
    }
  });

  function initReportTabs() {
    const tabs = Array.from(document.querySelectorAll('.report-tab[data-tab]'));
    if (!tabs.length) return;
    const panels = Array.from(document.querySelectorAll('.tab-panel[data-tab]'));

    function activate(tabId, updateHash) {
      tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.tab === tabId ? 'true' : 'false'));
      panels.forEach(p => {
        const hide = p.dataset.tab !== tabId;
        p.classList.toggle('hidden', hide);
        p.hidden = hide;
      });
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

  // Interactive Search + Region + Category + OPEN Filter on Large Activity Tables
  function initTableFilters() {
    document.querySelectorAll('.section-card .table-wrapper').forEach((wrap) => {
      const tbody = wrap.querySelector('tbody');
      const headers = Array.from(wrap.querySelectorAll('thead th')).map(th => th.textContent.trim().toLowerCase());
      if (!tbody || tbody.rows.length < 7) return;

      const regColIdx = headers.findIndex(h => h.includes('region'));
      const catColIdx = headers.findIndex(h => h.includes('category'));
      const toolbar = document.createElement('div');
      toolbar.className = 'table-toolbar';

      const input = document.createElement('input');
      input.type = 'search';
      input.placeholder = `Search ${tbody.rows.length} items…`;
      input.setAttribute('aria-label', 'Filter table items');

      const buildSelect = (colIdx, allLabel, ariaLabel) => {
        if (colIdx < 0) return null;
        const vals = new Set();
        Array.from(tbody.rows).forEach(r => {
          const cell = r.cells[colIdx];
          if (cell && cell.textContent.trim()) vals.add(cell.textContent.trim());
        });
        if (vals.size <= 1) return null;
        const sel = document.createElement('select');
        sel.setAttribute('aria-label', ariaLabel);
        const allOpt = document.createElement('option');
        allOpt.value = '';
        allOpt.textContent = allLabel;
        sel.appendChild(allOpt);
        Array.from(vals).sort().forEach(v => {
          const opt = document.createElement('option');
          opt.value = v.toLowerCase();
          opt.textContent = v;
          sel.appendChild(opt);
        });
        return sel;
      };

      const regSelect = buildSelect(regColIdx, 'All Regions', 'Filter by region');
      const catSelect = buildSelect(catColIdx, 'All Categories', 'Filter by category');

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
        const reg = regSelect ? regSelect.value : '';
        const cat = catSelect ? catSelect.value : '';
        let shown = 0;
        Array.from(tbody.rows).forEach(row => {
          const text = row.textContent.toLowerCase();
          const hasOpen = !!row.querySelector('.st-open, .st-likely');
          const regOk = !reg || (row.cells[regColIdx] && row.cells[regColIdx].textContent.trim().toLowerCase() === reg);
          const catOk = !cat || (row.cells[catColIdx] && row.cells[catColIdx].textContent.trim().toLowerCase() === cat);
          const ok = (!q || text.includes(q)) && regOk && catOk && (!chk.checked || hasOpen);
          row.classList.toggle('hidden', !ok);
          row.hidden = !ok;
          if (ok) shown++;
        });
        count.textContent = `Showing ${shown} of ${tbody.rows.length}`;
      };

      input.addEventListener('input', run);
      chk.addEventListener('change', run);
      if (regSelect) regSelect.addEventListener('change', run);
      if (catSelect) catSelect.addEventListener('change', run);

      toolbar.appendChild(input);
      if (regSelect) toolbar.appendChild(regSelect);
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
