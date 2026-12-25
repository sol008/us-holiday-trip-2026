(() => {
  const CHECK_KEY = 'florida_trip_2026_checklist_v1';
  const STAR_KEY = 'florida_trip_2026_saved_acts_v1';

  const loadSet = (key) => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || '[]');
      return new Set(Array.isArray(raw) ? raw.map(String) : []);
    } catch { return new Set(); }
  };
  const saveSet = (key, set) => {
    try { localStorage.setItem(key, JSON.stringify(Array.from(set))); } catch {}
  };

  let checked = loadSet(CHECK_KEY);
  let starred = loadSet(STAR_KEY);

  // 1. Tabs
  function initTabs() {
    const tabs = Array.from(document.querySelectorAll('.report-tab[data-tab]'));
    const panels = Array.from(document.querySelectorAll('.tab-panel[data-tab]'));
    if (!tabs.length) return;

    function activate(tabId, pushHash) {
      tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.tab === tabId ? 'true' : 'false'));
      panels.forEach(p => {
        const hide = p.dataset.tab !== tabId;
        p.classList.toggle('hidden', hide);
        p.hidden = hide;
      });
      if (pushHash) history.replaceState(null, '', '#' + tabId);
    }

    tabs.forEach(t => t.addEventListener('click', () => {
      activate(t.dataset.tab, true);
      const bar = document.querySelector('.report-tabs-bar');
      if (bar && bar.getBoundingClientRect().top < 60) {
        window.scrollTo({ top: bar.offsetTop - 58, behavior: 'smooth' });
      }
    }));

    document.querySelectorAll('.js-jump-tab[data-jump-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rawTarget = btn.dataset.jumpTab;
        const target = rawTarget === 'spirit' ? 'activities' : rawTarget;
        if (tabs.some(t => t.dataset.tab === target)) {
          activate(target, true);
          if (btn.dataset.jumpSec) {
            const secBtn = document.querySelector(`.act-sec-pill[data-act-sec="${btn.dataset.jumpSec}"]`);
            if (secBtn) secBtn.click();
          }
          if (btn.dataset.jumpWsec) {
            const wBtn = document.querySelector(`.wx-sec-pill[data-wx-sec="${btn.dataset.jumpWsec}"]`);
            if (wBtn) wBtn.click();
          }
          if (btn.dataset.jumpAnchor) {
            const anc = document.getElementById(btn.dataset.jumpAnchor);
            if (anc) {
              history.replaceState(null, '', '#' + btn.dataset.jumpAnchor);
              setTimeout(() => anc.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
              return;
            }
          }
          const bar = document.querySelector('.report-tabs-bar');
          if (bar) window.scrollTo({ top: bar.offsetTop - 58, behavior: 'smooth' });
        }
      });
    });

    const rawHash = location.hash.replace('#', '');
    if (rawHash === 'movies') {
      activate('activities', false);
      setTimeout(() => {
        const mb = document.querySelector('.act-sec-pill[data-act-sec="movies"]');
        if (mb) mb.click();
      }, 0);
    } else if (rawHash === 'shopping') {
      activate('weather', false);
      setTimeout(() => {
        const sb = document.querySelector('.wx-sec-pill[data-wx-sec="shopping"]');
        if (sb) sb.click();
      }, 0);
    } else if (rawHash === 'dec25-route-bites') {
      activate('holidays', false);
      setTimeout(() => {
        const anc = document.getElementById('dec25-route-bites');
        if (anc) anc.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else {
      const hash = rawHash === 'spirit' ? 'activities' : rawHash;
      if (tabs.some(t => t.dataset.tab === hash)) activate(hash, false);
    }
  }

  // 1b. Things To Do & Weather/Shopping Sub-Section Filter Pills
  function initActSectionFilter() {
    const pills = Array.from(document.querySelectorAll('.act-sec-pill[data-act-sec]'));
    const secs = Array.from(document.querySelectorAll('[data-act-sec-card]'));
    if (pills.length && secs.length) {
      pills.forEach(pill => {
        pill.addEventListener('click', () => {
          pills.forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          const target = pill.dataset.actSec;
          secs.forEach(s => {
            const hide = target !== 'all' && s.dataset.actSecCard !== target;
            s.classList.toggle('hidden', hide);
            s.hidden = hide;
          });
        });
      });
    }
    const wpills = Array.from(document.querySelectorAll('.wx-sec-pill[data-wx-sec]'));
    const wsecs = Array.from(document.querySelectorAll('[data-wx-sec-card]'));
    if (wpills.length && wsecs.length) {
      wpills.forEach(pill => {
        pill.addEventListener('click', () => {
          wpills.forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          const target = pill.dataset.wxSec;
          wsecs.forEach(s => {
            const hide = target !== 'all' && s.dataset.wxSecCard !== target;
            s.classList.toggle('hidden', hide);
            s.hidden = hide;
          });
        });
      });
    }
  }

  // 2. Day-by-Day Filter Pills
  function initDayFilter() {
    const pills = Array.from(document.querySelectorAll('.day-pill[data-day]'));
    const cards = Array.from(document.querySelectorAll('.itin-day-card[data-day]'));
    if (!pills.length) return;
    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        const target = pill.dataset.day;
        cards.forEach(c => {
          const hide = target !== 'all' && c.dataset.day !== target;
          c.classList.toggle('hidden', hide);
          c.hidden = hide;
        });
      });
    });
  }

  // 3. Interactive Booking Checklist
  function initChecklist() {
    const boxes = Array.from(document.querySelectorAll('.js-check-item[data-check-id]'));
    const fill = document.getElementById('checkProgressFill');
    const txt = document.getElementById('checkProgressText');
    const topBadge = document.getElementById('topbarCheckBadge');
    const resetBtn = document.getElementById('btnResetChecklist');

    function sync() {
      let done = 0;
      boxes.forEach(cb => {
        const isDone = checked.has(cb.dataset.checkId);
        cb.checked = isDone;
        const row = cb.closest('.check-row');
        if (row) row.classList.toggle('checked', isDone);
        if (isDone) done++;
      });
      const pct = boxes.length ? Math.round((done / boxes.length) * 100) : 0;
      if (fill) fill.style.width = pct + '%';
      if (txt) txt.textContent = `${done} of ${boxes.length} completed (${pct}%)`;
      if (topBadge) topBadge.textContent = `${done}/${boxes.length}`;
    }

    boxes.forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) checked.add(cb.dataset.checkId);
        else checked.delete(cb.dataset.checkId);
        saveSet(CHECK_KEY, checked);
        sync();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Reset all checklist checkboxes?')) {
          checked.clear();
          saveSet(CHECK_KEY, checked);
          sync();
        }
      });
    }
    sync();
  }

  // 4. Master Things To Do Table (City + Category + OPEN + Saved + Search + Star buttons)
  function initActivitiesTable() {
    const tbody = document.getElementById('masterActBody');
    if (!tbody) return;
    const rows = Array.from(tbody.rows);
    const searchInput = document.getElementById('actSearch');
    const citySelect = document.getElementById('actCity');
    const catSelect = document.getElementById('actCategory');
    const chkOpen = document.getElementById('actOpenOnly');
    const chkSaved = document.getElementById('actSavedOnly');
    const countEl = document.getElementById('actMatchCount');
    const savedCountEls = document.querySelectorAll('.js-saved-act-count');

    // Populate unique categories
    const cats = new Set();
    rows.forEach(r => {
      const catCell = r.cells[3];
      if (catCell && catCell.textContent.trim()) cats.add(catCell.textContent.trim());
    });
    Array.from(cats).sort().forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.toLowerCase();
      opt.textContent = c;
      catSelect.appendChild(opt);
    });

    function syncStars() {
      rows.forEach(r => {
        const id = r.dataset.actId;
        const isStar = starred.has(id);
        const btn = r.querySelector('.act-star-btn');
        if (btn) {
          btn.classList.toggle('starred', isStar);
          btn.setAttribute('aria-pressed', isStar ? 'true' : 'false');
          btn.textContent = isStar ? '♥' : '♡';
        }
      });
      savedCountEls.forEach(el => { el.textContent = String(starred.size); });
    }

    function apply() {
      const q = (searchInput.value || '').trim().toLowerCase();
      const city = citySelect.value;
      const cat = catSelect.value;
      const openOnly = chkOpen.checked;
      const savedOnly = chkSaved.checked;
      let shown = 0;

      rows.forEach(r => {
        const txt = r.textContent.toLowerCase();
        const rCity = r.dataset.city || '';
        const rCat = r.cells[3] ? r.cells[3].textContent.trim().toLowerCase() : '';
        const hasOpen = !!r.querySelector('.st-open, .st-likely');
        const isStar = starred.has(r.dataset.actId);

        const ok = (!q || txt.includes(q))
          && (!city || rCity === city)
          && (!cat || rCat === cat)
          && (!openOnly || hasOpen)
          && (!savedOnly || isStar);

        r.classList.toggle('hidden', !ok);
        r.hidden = !ok;
        if (ok) shown++;
      });
      countEl.textContent = `Showing ${shown} of ${rows.length}`;
    }

    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('.act-star-btn[data-act-id]');
      if (!btn) return;
      const id = btn.dataset.actId;
      if (starred.has(id)) starred.delete(id);
      else starred.add(id);
      saveSet(STAR_KEY, starred);
      syncStars();
      apply();
    });

    [searchInput, citySelect, catSelect, chkOpen, chkSaved].forEach(el => {
      el.addEventListener('input', apply);
      el.addEventListener('change', apply);
    });

    // URL hash/query sharing for saved activities (?saved=id1,id2)
    const shareBtn = document.getElementById('btnShareSavedActs');
    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        const u = new URL(location.href);
        if (starred.size > 0) u.searchParams.set('saved', Array.from(starred).join(','));
        else u.searchParams.delete('saved');
        u.hash = 'activities';
        try {
          await navigator.clipboard.writeText(u.toString());
          const orig = shareBtn.textContent;
          shareBtn.textContent = '✓ Link Copied!';
          setTimeout(() => { shareBtn.textContent = orig; }, 2000);
        } catch {
          window.prompt('Copy link:', u.toString());
        }
      });
    }

    // Merge ?saved=... on load if present
    try {
      const sp = new URLSearchParams(location.search).get('saved');
      if (sp) {
        sp.split(',').map(s => s.trim()).filter(Boolean).forEach(id => starred.add(id));
        saveSet(STAR_KEY, starred);
      }
    } catch {}

    syncStars();
    apply();
  }

  // 5. GTA 6 Real-Life Florida Mapping Filter, Search & Gameplay Lightbox
  function initGtaSection() {
    const regPills = Array.from(document.querySelectorAll('.gta-reg-pill[data-gta-reg]'));
    const secs = Array.from(document.querySelectorAll('.gta-region-sec[data-gta-sec]'));
    const cards = Array.from(document.querySelectorAll('.gta-card[data-gta-card-reg]'));
    const searchInput = document.getElementById('gtaSearchInput');
    const countEl = document.getElementById('gtaMatchCount');
    let activeReg = 'all';

    function applyGtaFilter() {
      if (!cards.length) return;
      const q = ((searchInput && searchInput.value) || '').trim().toLowerCase();
      let shown = 0;
      cards.forEach(c => {
        const regOk = activeReg === 'all' || c.dataset.gtaCardReg === activeReg;
        const txtOk = !q || c.textContent.toLowerCase().includes(q);
        const ok = regOk && txtOk;
        c.classList.toggle('hidden', !ok);
        c.hidden = !ok;
        if (ok) shown++;
      });
      secs.forEach(s => {
        const anyVis = Array.from(s.querySelectorAll('.gta-card')).some(c => !c.hidden);
        s.classList.toggle('hidden', !anyVis);
        s.hidden = !anyVis;
      });
      if (countEl) countEl.textContent = `Showing ${shown} of ${cards.length} locations`;
    }

    regPills.forEach(p => {
      p.addEventListener('click', () => {
        regPills.forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        activeReg = p.dataset.gtaReg;
        applyGtaFilter();
      });
    });
    if (searchInput) {
      searchInput.addEventListener('input', applyGtaFilter);
      searchInput.addEventListener('change', applyGtaFilter);
    }

    const dlg = document.getElementById('gtaLightbox');
    const lbImg = document.getElementById('gtaLbImg');
    const lbTitle = document.getElementById('gtaLbTitle');
    const lbBadge = document.getElementById('gtaLbGtaBadge');
    const lbDesc = document.getElementById('gtaLbDesc');
    const lbMap = document.getElementById('gtaLbMapLink');
    const lbClose = document.getElementById('gtaLbClose');

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.js-gta-zoom[data-img]');
      if (!btn || !dlg) return;
      if (lbImg) {
        lbImg.src = btn.dataset.img || '';
        lbImg.alt = btn.dataset.title || 'GTA 6 gameplay screenshot';
      }
      if (lbTitle) lbTitle.textContent = btn.dataset.title || '';
      if (lbBadge) lbBadge.textContent = btn.dataset.gta || '';
      if (lbDesc) lbDesc.textContent = btn.dataset.desc || '';
      if (lbMap) lbMap.href = btn.dataset.map || '#';
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    });

    if (lbClose && dlg) {
      lbClose.addEventListener('click', () => dlg.close());
    }
    if (dlg) {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    }
  }

  const boot = () => {
    initTabs();
    initActSectionFilter();
    initDayFilter();
    initChecklist();
    initActivitiesTable();
    initGtaSection();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
