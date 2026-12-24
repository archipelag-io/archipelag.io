// Cargo catalog: search, filters, sorting, shareable URLs and per-Cargo details.
//
// Filters live in the URL (?q=&format=&use=&fits=&sort=) and an open Cargo in
// the hash (#gguf-qwen3.5-9b), so any view of the catalog can be linked to.
(function () {
  'use strict';

  var API_BASE = 'https://app.archipelag.io/api/v1';

  var searchInput = document.getElementById('cargo-search');
  var fitsSelect = document.getElementById('cargo-fits');
  var sortSelect = document.getElementById('cargo-sort');
  var formatBtns = document.querySelectorAll('[data-filter-format]');
  var categoryBtns = document.querySelectorAll('[data-filter-category]');
  var list = document.getElementById('cargo-grid');
  var countEl = document.getElementById('cargo-count');
  var emptyState = document.getElementById('cargo-empty');
  var clearBtn = document.getElementById('cargo-clear');
  if (!list || !searchInput) return;

  var rows = Array.prototype.slice.call(list.querySelectorAll('.cargo-row'));

  var state = { q: '', format: 'all', category: 'all', fits: '', sort: '' };

  function normalize(str) {
    return (str || '').toLowerCase().replace(/[^a-z0-9.]/g, ' ');
  }

  // --- URL state -----------------------------------------------------------

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    state.q = params.get('q') || '';
    state.format = params.get('format') || 'all';
    state.category = params.get('use') || 'all';
    state.fits = params.get('fits') || '';
    state.sort = params.get('sort') || '';

    // Names from before the page took the registry's categories, still in links
    if (state.category === 'llm') {
      state.category = 'all';
      if (state.format === 'all') state.format = 'gguf';
    } else if (state.category === 'text') {
      state.category = 'nlp';
    } else if (state.category === 'image') {
      state.category = 'generative';
    }
    // A category without a button would show an empty list
    var known = Array.prototype.some.call(categoryBtns, function (b) {
      return b.dataset.filterCategory === state.category;
    });
    if (!known) state.category = 'all';
  }

  function writeUrl() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.format !== 'all') params.set('format', state.format);
    if (state.category !== 'all') params.set('use', state.category);
    if (state.fits) params.set('fits', state.fits);
    if (state.sort) params.set('sort', state.sort);
    var query = params.toString();
    var url = window.location.pathname + (query ? '?' + query : '') + window.location.hash;
    try { window.history.replaceState(null, '', url); } catch (e) { /* file:// previews */ }
  }

  function syncControls() {
    searchInput.value = state.q;
    if (fitsSelect) fitsSelect.value = state.fits;
    if (sortSelect) sortSelect.value = state.sort;
    formatBtns.forEach(function (b) {
      b.classList.toggle('active', b.dataset.filterFormat === state.format);
    });
    categoryBtns.forEach(function (b) {
      b.classList.toggle('active', b.dataset.filterCategory === state.category);
    });
  }

  // --- Filter and sort -----------------------------------------------------

  function matches(row) {
    var d = row.dataset;
    if (state.format !== 'all' && d.format !== state.format) return false;
    if (state.category !== 'all' && d.category !== state.category) return false;
    if (state.fits && Number(d.memory) > Number(state.fits)) return false;
    var query = normalize(state.q).trim();
    if (!query) return true;
    var haystack = normalize(d.search);
    return query.split(/\s+/).every(function (term) { return haystack.indexOf(term) !== -1; });
  }

  var comparators = {
    '': function (a, b) { return a.dataset.index - b.dataset.index; },
    name: function (a, b) { return a.dataset.name.localeCompare(b.dataset.name); },
    small: function (a, b) { return a.dataset.memory - b.dataset.memory || comparators.name(a, b); },
    large: function (a, b) { return b.dataset.memory - a.dataset.memory || comparators.name(a, b); },
    // Cargos without a first-seen date predate the record and sort last
    new: function (a, b) {
      return (b.dataset.added || '').localeCompare(a.dataset.added || '') || comparators[''](a, b);
    }
  };

  function render() {
    var sorted = rows.slice().sort(comparators[state.sort] || comparators['']);
    var visible = 0;
    sorted.forEach(function (row) {
      var show = matches(row);
      row.hidden = !show;
      if (show) visible++;
      list.appendChild(row); // re-append in sorted order
    });
    countEl.textContent = visible;
    emptyState.style.display = visible === 0 ? '' : 'none';
    list.style.display = visible === 0 ? 'none' : '';
  }

  function update() {
    render();
    writeUrl();
  }

  // --- Details -------------------------------------------------------------

  function snippet(row) {
    var slug = row.dataset.slug;
    var lines = [];
    if (row.dataset.api === 'chat') {
      lines.push('curl ' + API_BASE + '/chat/completions \\');
      lines.push('  -H "Authorization: Bearer $ARCHIPELAG_API_KEY" \\');
      lines.push('  -H "Content-Type: application/json" \\');
      lines.push("  -d '{\"model\": \"" + slug + "\", \"messages\": [{\"role\": \"user\", \"content\": \"Hello!\"}]}'");
    } else {
      var input = row.dataset.format === 'diffusers' ? '{"prompt": "a lighthouse on a small island at dusk"}' : '{}';
      lines.push('# Input fields depend on the Cargo; its page in the app lists them.');
      lines.push('curl ' + API_BASE + '/jobs \\');
      lines.push('  -H "Authorization: Bearer $ARCHIPELAG_API_KEY" \\');
      lines.push('  -H "Content-Type: application/json" \\');
      lines.push("  -d '{\"workload\": \"" + slug + "\", \"input\": " + input + "}'");
    }
    return lines.join('\n');
  }

  function setOpen(row, open) {
    var head = row.querySelector('.cargo-row-head');
    var detail = row.querySelector('.cargo-detail');
    if (open) {
      var code = detail.querySelector('.cargo-snippet code');
      if (code && !code.textContent) code.textContent = snippet(row);
    }
    detail.hidden = !open;
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
    row.classList.toggle('open', open);
  }

  function setHash(slug) {
    var url = window.location.pathname + window.location.search + (slug ? '#' + slug : '');
    try { window.history.replaceState(null, '', url); } catch (e) { /* ignore */ }
  }

  list.addEventListener('click', function (e) {
    var head = e.target.closest('.cargo-row-head');
    if (head) {
      var row = head.closest('.cargo-row');
      var open = head.getAttribute('aria-expanded') !== 'true';
      setOpen(row, open);
      setHash(open ? row.dataset.slug : '');
      return;
    }
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      var r = copyBtn.closest('.cargo-row');
      var text = copyBtn.dataset.copy === 'link'
        ? window.location.origin + window.location.pathname + '#' + r.dataset.slug
        : snippet(r);
      copy(text, copyBtn);
    }
  });

  function copy(text, btn) {
    var label = btn.textContent;
    function done(ok) {
      btn.textContent = ok ? 'Copied' : 'Copy failed';
      setTimeout(function () { btn.textContent = label; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      done(false);
    }
  }

  // Open the Cargo named in the hash, showing it even if filters would hide it
  function openFromHash() {
    var slug = decodeURIComponent(window.location.hash.slice(1));
    if (!slug) return;
    var row = document.getElementById(slug);
    if (!row || !row.classList.contains('cargo-row')) return;
    if (!matches(row)) {
      state = { q: '', format: 'all', category: 'all', fits: '', sort: state.sort };
      syncControls();
      update();
    }
    setOpen(row, true);
    row.scrollIntoView({ block: 'start' });
    row.querySelector('.cargo-row-head').focus({ preventScroll: true });
  }

  // --- Controls ------------------------------------------------------------

  var searchTimer;
  searchInput.addEventListener('input', function () {
    state.q = this.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(update, 80);
  });

  formatBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.format = this.dataset.filterFormat;
      syncControls();
      update();
    });
  });

  categoryBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.category = this.dataset.filterCategory;
      syncControls();
      update();
    });
  });

  if (fitsSelect) fitsSelect.addEventListener('change', function () { state.fits = this.value; update(); });
  if (sortSelect) sortSelect.addEventListener('change', function () { state.sort = this.value; update(); });

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      state = { q: '', format: 'all', category: 'all', fits: '', sort: state.sort };
      syncControls();
      update();
    });
  }

  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) {
      e.preventDefault();
      searchInput.focus();
    }
    if (e.key === 'Escape' && document.activeElement === searchInput) {
      state.q = '';
      searchInput.value = '';
      searchInput.blur();
      update();
    }
  });

  window.addEventListener('hashchange', openFromHash);

  // Mark Cargos that joined the catalog in the last 60 days
  var NEW_DAYS = 60;
  var cutoff = new Date(Date.now() - NEW_DAYS * 86400000).toISOString().slice(0, 10);
  rows.forEach(function (row) {
    if (row.dataset.added && row.dataset.added >= cutoff) {
      var badge = document.createElement('span');
      badge.className = 'cargo-badge badge-new';
      badge.textContent = 'New';
      var title = row.querySelector('.cargo-row-title');
      title.insertBefore(badge, title.querySelector('.badge-official'));
      row.dataset.search += ' new';
    }
  });

  readUrl();
  syncControls();
  render();
  openFromHash();
})();
