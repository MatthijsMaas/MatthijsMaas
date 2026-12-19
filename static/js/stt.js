// The Shorn Tech Tree page: mail link, filters, fold-outs. No dependencies.
(function () {
  var each = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };

  // The address is not in the page as a mailto link; it is assembled on click.
  each('a.stt-mail', function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      window.location.href = 'mailto:' + a.dataset.u + '@' + a.dataset.d + '?subject=' + encodeURIComponent('Shorn Tech Tree (public draft)');
    });
  });

  // ---- 10 Dec 2026: per entry, 'Copy citation' and 'Report an error'; margin notes beside an open entry ----
  (function () {
    var art = document.querySelector('article.stt'), mail = document.querySelector('.stt-info a.stt-mail');
    if (!art) return;
    var url = art.dataset.url || (location.origin + location.pathname);
    function caseOf(el) { return el.closest('.stt-case'); }
    function titleOf(c) { var t = c.querySelector('.stt-title'); return t ? t.textContent.trim() : c.id.toUpperCase(); }
    function today() { try { return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
    function citation(c) {
      return 'Maas, M. (2026). \u2018' + titleOf(c) + '\u2019 (' + c.id.toUpperCase() + '). In: ' + art.dataset.book +
        ', public draft v' + art.dataset.ver + '. ' + url + '#' + c.id + (today() ? ' (accessed ' + today() + ')' : '') + '.';
    }
    function copyText(t) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
      return new Promise(function (ok, fail) {
        var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); }
        document.body.removeChild(ta);
      });
    }
    each('.stt-acts', function (s) {
      if (!mail) { var r = s.querySelector('.stt-report'); if (r) r.parentNode.removeChild(r); }
      s.hidden = false;
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.stt-act');
      if (!b) return;
      var c = caseOf(b);
      if (!c) return;
      if (b.classList.contains('stt-cite')) {
        var label = b.textContent;
        copyText(citation(c)).then(function () { b.textContent = 'Copied'; b.classList.add('done'); },
                                   function () { window.prompt('Copy this citation:', citation(c)); })
          .then(function () { window.setTimeout(function () { b.textContent = label; b.classList.remove('done'); }, 1800); });
      } else if (b.classList.contains('stt-report') && mail) {
        var subj = 'Shorn Tech Tree: ' + c.id.toUpperCase() + ' (' + titleOf(c) + ')';
        var body = 'About this case: ' + url + '#' + c.id + '\n\nWhat is wrong or missing:\n\n';
        window.location.href = 'mailto:' + mail.dataset.u + '@' + mail.dataset.d + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
      }
    });
    // Margin notes: measure the margin column against the list's column; on where there is room for it
    var info = document.querySelector('.stt-info');
    function layoutNotes() {
      if (!info) return;
      var ref = null, all = document.querySelectorAll('.stt-part-main .stt-case');
      for (var i = 0; i < all.length && !ref; i++) if (all[i].getBoundingClientRect().width > 0) ref = all[i];
      if (!ref) return;
      var ir = info.getBoundingClientRect(), cr = ref.getBoundingClientRect(), gap = ir.left - cr.right;
      var on = gap > 12 && ir.width > 160 && ir.top < cr.top;
      art.classList.toggle('stt-notes', on);
      if (on) { art.style.setProperty('--stt-note-g', Math.round(gap) + 'px'); art.style.setProperty('--stt-note-w', Math.round(ir.width) + 'px'); }
    }
    layoutNotes();
    var tm = null;
    window.addEventListener('resize', function () { window.clearTimeout(tm); tm = window.setTimeout(layoutNotes, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutNotes);
  })();

  var cases = Array.prototype.slice.call(document.querySelectorAll('.stt-case'));
  if (!cases.length) return;
  var state = { cat: '', group: '', by: '', q: '', cause: '', fresh: false };
  var q = document.getElementById('stt-q');
  var qs = Array.prototype.slice.call(document.querySelectorAll('input.stt-q'));   // above the figure and above the list: one search
  var group = document.getElementById('stt-group');
  var by = document.getElementById('stt-by');
  var count = document.getElementById('stt-count');
  var cause = document.getElementById('stt-cause');
  // Entries in a category that is listed but not counted (Depressed innovation fields, 5 Dec 2026) are filtered and shown
  // like any other, and left out of every number of cases.
  function counts(c) { return !c.closest('.stt-cat-nocount'); }
  function nShown(root) { return Array.prototype.filter.call(root.querySelectorAll('.stt-case:not(.stt-hidden)'), counts).length; }
  var total = cases.filter(counts).length;
  // Parts (2 Dec 2026): the list is in four parts; parts II to IV are <details>, shut until the reader opens them.
  // Anything that points into a shut part opens it: a filter or search with matches there, a click in the figure or
  // the corner menu, a link to a case or category, 'Show these', 'Open all', printing. A part opened this way stays open.
  var parts = Array.prototype.slice.call(document.querySelectorAll('.stt-part'));
  // a category's section by its key; its id follows its shown name (#cat-delayed-invention), so links do not show older names
  function catSection(k) { return document.querySelector('section.stt-cat[data-cat="' + k + '"]'); }
  function openPartOf(el) {
    var p = el && el.closest ? el.closest('details.stt-part') : null;
    if (p && !p.open) { p.open = true; return true; }
    return false;
  }

  function plainQuotes(t) { return t.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"'); }

  // Search covers title, label and description, not the authorship line or the sites named under Sources. It does cover
  // what each source was called in the text (the link's title), so "Buchanan" still finds an entry whose citation of
  // Buchanan now shows only under Sources (16 Dec 2026).
  cases.forEach(function (c) {
    var s = c.querySelector('summary'), body = c.querySelector('.stt-body'), text = s ? s.textContent : '';
    if (body) {
      var copy = body.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('.stt-meta, .stt-sources, .stt-pic, .stt-pic-link'), function (m) { m.parentNode.removeChild(m); });
      text += ' ' + copy.textContent;
      Array.prototype.forEach.call(body.querySelectorAll('.stt-sources a[title]'), function (a) { text += ' ' + a.getAttribute('title'); });
    }
    c._text = plainQuotes(text.toLowerCase());
  });

  // 'Who wrote it' list, with the review filter in the same list (27 Nov)
  function byOk(c) {
    if (!state.by) return true;
    if (state.by === 'rev') return !!c.dataset.rev;
    if (state.by === 'norev') return !c.dataset.rev;
    return c.dataset.by === state.by;
  }

  // New since your last visit (27 Nov). The browser keeps, in its own storage and nowhere else, which edition of the
  // list the reader saw in their previous session (a session ends after 6 hours away). A case added or revised in a
  // later edition gets a dot: filled if added, a ring if revised. On a first visit, the last 14 days count instead.
  // Nothing at or before the launch (20 Nov 2026) is marked: the export leaves those stamps empty.
  var edition = (document.querySelector('article.stt') || {}).dataset ? document.querySelector('article.stt').dataset.edition : '';
  var since = '', sinceVisit = false;
  (function () {
    var now = Date.now(), v = null;
    try { v = JSON.parse(localStorage.getItem('stt-visits') || 'null'); } catch (e) { v = null; }
    if (!v || !v.t) v = { prev: '', cur: edition, t: now };
    else if (now - v.t > 6 * 3600 * 1000) v = { prev: v.cur || '', cur: edition, t: now };
    else v.cur = edition;
    try { localStorage.setItem('stt-visits', JSON.stringify(v)); } catch (e) {}
    if (v.prev) { since = v.prev; sinceVisit = true; }
    else since = new Date(now - 14 * 86400 * 1000).toISOString().slice(0, 16) + 'Z';
  })();
  var nFresh = 0, nAdded = 0, nRevised = 0, nTicked = 0;
  function day(stamp) { var d = new Date(stamp.slice(0, 10) + 'T12:00:00Z'); return d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]; }
  cases.forEach(function (c) {
    var a = c.dataset.added || '', ch = c.dataset.changed || '', dot = c.querySelector('summary .stt-newdot');
    var kind = a && a > since ? 'added' : (ch && ch > since ? 'revised' : '');
    // 'Reviewed by me' first shown since then (30 Nov 2026). A case added in the same period counts as added only.
    var rv = c.dataset.revat || '', ticked = kind !== 'added' && rv && rv > since;
    c._fresh = !!kind || !!ticked;
    if (c._fresh) nFresh++;
    if (kind === 'added') nAdded++; else if (kind === 'revised') nRevised++;
    if (ticked) nTicked++;
    if (!dot) return;
    dot.hidden = !kind;
    if (!kind) return;
    dot.classList.toggle('rev', kind === 'revised');
    var lbl = (kind === 'added' ? 'Added ' + day(a) : 'Revised ' + day(ch)) + (sinceVisit ? ', since your last visit' : '');
    dot.setAttribute('aria-label', lbl); dot.title = lbl;
  });
  if (!sinceVisit) Array.prototype.forEach.call(document.querySelectorAll('#stt-listkey .stt-key-when'), function (w) { w.textContent = 'in the last 14 days'; });
  var newline = document.getElementById('stt-newline');
  if (newline && (nFresh || sinceVisit)) {
    var nt = newline.querySelector('.stt-newtext'), nb = newline.querySelector('.stt-newonly');
    var when = sinceVisit ? 'since your last visit (' + day(since) + ')' : 'in the last 14 days';
    nt.textContent = nFresh ? freshPhrase() + ' ' + when + '.' : 'Nothing added, revised or newly reviewed ' + when + '.';
    if (!nFresh) { nb.hidden = true; newline.querySelector('.stt-newdot').hidden = true; }
    newline.hidden = false;
    nb.addEventListener('click', function () { state.fresh = !state.fresh; apply(); });
  }
  // "6 cases added, 8 revised and 7 newly reviewed": the parts that are not zero.
  function freshPhrase() {
    var parts = [[nAdded, 'added'], [nRevised, 'revised'], [nTicked, 'newly reviewed']].filter(function (x) { return x[0]; })
      .map(function (x, i) { return x[0] + (i ? '' : (x[0] === 1 ? ' case' : ' cases')) + ' ' + x[1]; });
    return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts.join('');
  }
  // The same count in the opening text (30 Nov 2026); its button turns the filter on and goes to the list.
  var sinceP = document.getElementById('stt-since');
  if (sinceP && (nFresh || sinceVisit)) {
    var lead = sinceVisit ? 'Since your last visit (' + day(since) + '): ' : 'In the last 14 days: ';
    sinceP.querySelector('.stt-sincetext').textContent = lead + (nFresh ? freshPhrase() : 'nothing added, revised or newly reviewed') + '.';
    var sb = sinceP.querySelector('.stt-sinceshow');
    if (!nFresh) { sb.hidden = true; sinceP.querySelector('.stt-newdot').hidden = true; }
    sinceP.hidden = false;
    sb.addEventListener('click', function () {
      state.fresh = true; apply();
      var t = newline || document.getElementById('stt-count');
      if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }
  function syncFresh() {
    var nb = newline && newline.querySelector('.stt-newonly');
    if (!nb) return;
    nb.setAttribute('aria-pressed', state.fresh ? 'true' : 'false');
    nb.textContent = state.fresh ? 'Show all cases' : 'Show only these';
  }

  // The figure follows the search and the 'who wrote it' and review filters (not the row and column picks, which it
  // shows itself): each dot is resized to the matching cases, on the same scale as the full figure, and empty rows fade.
  var cellN = {}, maxN = 0;
  cases.forEach(function (c) { var k = c.dataset.cat + '|' + c.dataset.group; cellN[k] = (cellN[k] || 0) + 1; });
  Object.keys(cellN).forEach(function (k) { if (cellN[k] > maxN) maxN = cellN[k]; });
  function dotSize(n) { return n ? Math.round(5 + 12 * Math.sqrt(n / maxN)) : 0; }
  var note = document.getElementById('stt-q-note');
  function shapeMatrix() {
    var on = !!(state.q || state.by || state.cause || state.fresh), n = {}, all = 0;
    cases.forEach(function (c) {
      if (byOk(c) && (!state.cause || c.dataset.cause === state.cause) && (!state.fresh || c._fresh) &&
          (!state.q || c._text.indexOf(state.q) !== -1)) {
        var k = c.dataset.cat + '|' + c.dataset.group; n[k] = (n[k] || 0) + 1; all++;
      }
    });
    each('.stt-matrix tr[data-cat]', function (r) {
      var tot = 0, num = r.querySelector('td.num');
      Array.prototype.forEach.call(r.querySelectorAll('td.cell'), function (td) {
        var k = r.dataset.cat + '|' + td.dataset.group, m = on ? (n[k] || 0) : (cellN[k] || 0), dot = td.querySelector('.dot');
        tot += m;
        if (dot) { var d = dotSize(m); dot.style.width = dot.style.height = d + 'px'; }
        td.classList.toggle('zero', on && !m && !!dot);
      });
      if (num) {
        if (num.dataset.n === undefined) num.dataset.n = num.textContent;
        num.textContent = on ? tot : num.dataset.n;
        num.classList.toggle('q', on);
      }
      r.classList.toggle('zero', on && !tot && !!num && num.dataset.n !== '0');
    });
    if (note) {
      note.hidden = !state.q;
      if (state.q) note.innerHTML = all ? all + (all === 1 ? ' case matches' : ' cases match') + ' · <a href="#stt-controls">show the list</a>' : 'No case matches';
    }
  }

  var onApply = [];   // functions to run after each filter change (the corner navigation's counts)
  function apply() {
    var shown = 0, shownNo = 0;   // shownNo: entries shown that are listed but not counted
    cases.forEach(function (c) {
      var ok = (!state.cat || c.dataset.cat === state.cat) &&
               (!state.group || c.dataset.group === state.group) &&
               byOk(c) && (!state.fresh || c._fresh) &&
               (!state.cause || c.dataset.cause === state.cause) &&
               (!state.q || c._text.indexOf(state.q) !== -1);
      c.classList.toggle('stt-hidden', !ok);
      if (ok) { if (counts(c)) shown++; else shownNo++; }
    });
    each('.stt-dom', function (h) {
      var el = h.nextElementSibling, any = false;
      while (el && el.classList.contains('stt-case')) { if (!el.classList.contains('stt-hidden')) any = true; el = el.nextElementSibling; }
      h.classList.toggle('stt-hidden', !any);
    });
    var filtering = !!(state.cat || state.group || state.by || state.q || state.cause || state.fresh);
    each('section.stt-cat', function (s) {
      // a category without cases shows its definition in the full list, and steps aside while a filter or search is on
      if (s.classList.contains('stt-cat-empty')) s.classList.toggle('stt-hidden', filtering);
      else s.classList.toggle('stt-hidden', !s.querySelector('.stt-case:not(.stt-hidden)'));
    });
    parts.forEach(function (p) {
      var n = p.querySelectorAll('.stt-case:not(.stt-hidden)').length, cnt = p.querySelector('.stt-partcount');
      p.classList.toggle('stt-hidden', !n);
      if (cnt) cnt.textContent = nShown(p) || (n ? '(' + n + ')' : 0);
      if (filtering && n && p.tagName === 'DETAILS') p.open = true;
    });
    // Groups inside an entry (19 Dec 2026) are shut. A search that matches words inside a group opens it; a group
    // opened this way shuts again once the search no longer matches it. A group opened by hand stays as it is.
    each('li.stt-group > details', function (g) {
      if (g._text === undefined) g._text = plainQuotes(g.textContent.toLowerCase());
      var hit = !!state.q && g._text.indexOf(state.q) !== -1;
      if (hit && !g.open) { g.open = true; g._bySearch = true; }
      else if (!hit && g._bySearch) { g.open = false; g._bySearch = false; }
    });
    shapeMatrix();
    each('.stt-matrix tr[data-cat]', function (r) { r.classList.toggle('on', r.dataset.cat === state.cat); });
    each('.stt-matrix button.stt-row', function (b) { b.classList.toggle('on', b.dataset.cat === state.cat); });
    each('.stt-matrix button.stt-col', function (b) { b.classList.toggle('on', b.dataset.group === state.group); });
    each('.stt-matrix td.cell', function (td) { td.classList.toggle('on', !!state.group && td.dataset.group === state.group); });
    if (group) group.value = state.group;
    count.textContent = !filtering ? total + ' cases' : 'Showing ' + shown + ' of ' + total + ' cases' +
      (shownNo ? ', and ' + shownNo + ' depressed innovation ' + (shownNo === 1 ? 'field' : 'fields') + ' (not counted)' : '');
    var cnote = document.querySelector('.stt-count-note');
    if (cnote) cnote.hidden = filtering;
    onApply.forEach(function (f) { f(); });
  }

  function showCategory(cat) {
    var s = cat && catSection(cat);
    if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  each('.stt-matrix button.stt-row', function (b) {
    b.addEventListener('click', function () {
      state.cat = state.cat === b.dataset.cat ? '' : b.dataset.cat;
      apply();
      showCategory(state.cat);
    });
  });
  each('.stt-matrix button.stt-col', function (b) {
    b.addEventListener('click', function () { state.group = state.group === b.dataset.group ? '' : b.dataset.group; apply(); });
  });
  each('.stt-matrix td.cell.has', function (td) {
    function pick() {
      var cat = td.parentNode.dataset.cat, g = td.dataset.group;
      var same = state.cat === cat && state.group === g;
      state.cat = same ? '' : cat;
      state.group = same ? '' : g;
      apply();
      showCategory(state.cat);
    }
    td.addEventListener('click', pick);
    td.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  qs.forEach(function (box) {
    box.addEventListener('input', function () {
      qs.forEach(function (other) { if (other !== box) other.value = box.value; });
      state.q = plainQuotes(box.value.trim().toLowerCase());
      apply();
    });
  });

  // 15 Dec 2026: list order (the master's) or chronological, within each domain list; undated cases last, in list order
  var order = document.getElementById('stt-order');
  if (order) {
    var domLists = [];
    each('.stt-dom', function (h) {
      var list = [], el = h.nextElementSibling;
      while (el && el.classList.contains('stt-case')) { list.push(el); el = el.nextElementSibling; }
      domLists.push({ h: h, list: list });
    });
    var setOrder = function (chrono) {
      domLists.forEach(function (dl) {
        var l = dl.list.slice();
        if (chrono) l.sort(function (a, b) {   // a stable sort: equal years keep list order
          var x = a.dataset.when, y = b.dataset.when;
          if (x === undefined || y === undefined) return (x === undefined) - (y === undefined);
          return Number(x) - Number(y);
        });
        var at = dl.h;
        l.forEach(function (c) { at.parentNode.insertBefore(c, at.nextSibling); at = c; });
      });
      var art = document.querySelector('article.stt');
      if (art) art.classList.toggle('stt-chrono', chrono);
      try { localStorage.setItem('stt-order', chrono ? 'when' : ''); } catch (e) {}
    };
    var saved = '';
    try { saved = localStorage.getItem('stt-order') || ''; } catch (e) {}
    if (saved === 'when') { order.value = 'when'; setOrder(true); }
    order.addEventListener('change', function () { setOrder(order.value === 'when'); });
  }
  if (group) group.addEventListener('change', function () { state.group = group.value; apply(); });
  if (by) by.addEventListener('change', function () { state.by = by.value; apply(); });
  if (cause) cause.addEventListener('change', function () { state.cause = cause.value; apply(); });
  var clear = document.getElementById('stt-clear');
  if (clear) clear.addEventListener('click', function () { state = { cat: '', group: '', by: '', q: '', cause: '' }; qs.forEach(function (box) { box.value = ''; }); if (by) by.value = ''; if (cause) cause.value = ''; apply(); });
  // A row of the figure without cases is a link to its definition in the list. That definition steps aside while a
  // filter or search is on, so the filters are cleared first.
  each('.stt-matrix a.stt-row-empty', function (a) {
    a.addEventListener('click', function () {
      var t = document.getElementById(a.getAttribute('href').slice(1));
      if (t && t.classList.contains('stt-hidden') && clear) clear.click();
    });
  });
  // Open all / Close all: the button above the list and the one in the corner bar share one state. They act on the
  // entries the filters show, and the label follows what is open, including entries opened or closed by hand.
  var foldBtns = Array.prototype.slice.call(document.querySelectorAll('.stt-fold-all'));
  function shownDetails() { return Array.prototype.slice.call(document.querySelectorAll('.stt-case:not(.stt-hidden) details')); }
  function allOpen(s) { return s.length > 0 && s.every(function (d) { return d.open; }); }
  function syncFold() {
    var label = allOpen(shownDetails()) ? 'Close all' : 'Open all';
    foldBtns.forEach(function (b) { if (b.textContent !== label) b.textContent = label; });
  }
  var foldPending = false;
  function syncFoldSoon() {
    if (foldPending) return;
    foldPending = true;
    window.requestAnimationFrame(function () { foldPending = false; syncFold(); });
  }
  foldBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var s = shownDetails(), open = !allOpen(s);
      // keep the entry at the top of the screen where it is (Safari does not anchor the scroll position itself)
      var anchor = null, before = 0;
      for (var i = 0; i < s.length; i++) {
        var r = s[i].getBoundingClientRect();
        if (r.bottom > 0) { anchor = s[i]; before = r.top; break; }
      }
      if (open) parts.forEach(function (p) { if (p.tagName === 'DETAILS' && !p.classList.contains('stt-hidden')) p.open = true; });
      s.forEach(function (d) { d.open = open; });
      if (anchor && b.closest('.stt-dock')) window.scrollBy(0, anchor.getBoundingClientRect().top - before);
      syncFold();
    });
  });
  document.addEventListener('toggle', syncFoldSoon, true);
  onApply.push(syncFold);
  onApply.push(syncFresh);
  // The changelog is folded; links to it (the 'Changelog' link in the margin, or #changelog in the address) open it
  var changelog = document.querySelector('#changelog details');
  function openChangelog() { if (changelog && location.hash === '#changelog') changelog.open = true; }
  window.addEventListener('hashchange', openChangelog);
  openChangelog();
  each('a[href="#changelog"]', function (a) { a.addEventListener('click', function () { if (changelog) changelog.open = true; }); });
  // Printing (or saving as PDF from the browser) shows every entry the filters show, then restores the page.
  var openedForPrint = [];
  // The header of a printed view (4 Dec): what the filters select, how many cases, and when it was printed.
  function describeView() {
    var bits = [], txt = function (el) { return el ? el.options[el.selectedIndex].text : ''; };
    if (state.cat) { var s_ = catSection(state.cat); if (s_) bits.push(s_.querySelector('h3').firstChild.textContent.trim()); }
    if (state.group) bits.push(txt(group));
    if (state.by) bits.push(txt(by));
    if (state.cause) bits.push(txt(cause));
    if (state.q) bits.push('search ‘' + state.q + '’');
    if (state.fresh) bits.push('added or revised recently');
    var n = nShown(document);
    return bits.length ? 'Selection: ' + bits.join(' · ') + ' (' + n + ' of ' + total + ' cases)' : 'All ' + n + ' cases';
  }
  var psel = document.getElementById('stt-psel'), pdate = document.getElementById('stt-pdate');
  var printBtn = document.getElementById('stt-print');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
  window.addEventListener('beforeprint', function () {
    if (psel) psel.textContent = describeView();
    if (pdate) { try { pdate.textContent = '; printed on ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) {} }
    openedForPrint = shownDetails().concat(parts.filter(function (p) { return p.tagName === 'DETAILS' && !p.classList.contains('stt-hidden'); }))
      .filter(function (d) { return !d.open; });
    openedForPrint.forEach(function (d) { d.open = true; });
  });
  window.addEventListener('afterprint', function () {
    openedForPrint.forEach(function (d) { d.open = false; });
    openedForPrint = [];
  });
  var review = document.getElementById('stt-review');
  if (review) review.addEventListener('click', function () {
    var on = document.body.classList.toggle('stt-review');
    review.setAttribute('aria-pressed', on ? 'true' : 'false');
    review.textContent = on ? 'Hide review status' : 'Show review status';
  });

  // Corner navigation: Top, previous/next category, and the current category, which opens a list of all categories.
  // It appears once the intro is out of view. Categories emptied by the filters are greyed out and skipped.
  // Light/dark switch in the corner bar: presses the site's own header button (baseof.html), which stores the choice
  each('.stt-dock-theme', function (b) {
    var site = document.getElementById('theme-toggle');
    function lbl() {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
        (!document.documentElement.getAttribute('data-theme') && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      b.title = dark ? 'Light mode' : 'Dark mode';
    }
    if (!site) { b.hidden = true; return; }
    b.addEventListener('click', function () { site.click(); lbl(); });
    lbl();
  });
  var dock = document.getElementById('stt-dock');
  if (dock) (function () {
    var panel = document.getElementById('stt-dock-panel');
    var toggle = dock.querySelector('.stt-dock-cur'), curName = dock.querySelector('.stt-dock-curname');
    var prev = dock.querySelector('.stt-dock-prev'), next = dock.querySelector('.stt-dock-next');
    var top = dock.querySelector('.stt-dock-top'), title = document.getElementById('stt-top');
    var intro = document.querySelector('figure.stt-fig') || document.querySelector('.stt-intro');   // 10 Dec: the figure, not the intro
    var sections = Array.prototype.slice.call(document.querySelectorAll('section.stt-cat'));
    var links = {};
    each('#stt-dock-panel a[data-cat]', function (a) { links[a.dataset.cat] = a; });
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cur = -1, ticking = false;
    // After a jump the target counts as the current category until the reader scrolls away from it. Short
    // (filtered) categories near the end of the page cannot reach the top of the window, so position alone misleads.
    var pinned = null, pinnedAt = 0, hold = reduce ? 0 : 1500;   // hold: time a smooth scroll may take
    dock.hidden = false;

    function visible() { return sections.filter(function (s) { return !s.classList.contains('stt-hidden'); }); }
    function go(s, focus) {
      if (!s) return;
      openPartOf(s);
      pinned = s; pinnedAt = Date.now();
      s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      window.setTimeout(onScroll, hold + 100);   // re-check once the scroll has had time to finish
      if (focus) { s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true }); }
      if (history.replaceState) history.replaceState(null, '', '#' + s.id);
    }
    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function update() {
      ticking = false;
      var on = !intro || intro.getBoundingClientRect().bottom < 0;
      dock.classList.toggle('on', on);
      if (!on && !panel.hidden) setOpen(false);
      var vh = window.innerHeight, vis = visible(), line = vh * 0.3, idx = -1;
      // a category inside a shut part has no box on the page: it is skipped here, and reached with next or the menu
      for (var i = 0; i < vis.length; i++) {
        if (!vis[i].getClientRects().length) continue;
        if (vis[i].getBoundingClientRect().top <= line) idx = i; else break;
      }
      var atBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 4;
      if (atBottom) {   // at the end of the page, the last category on screen is the current one
        for (var j = vis.length - 1; j > idx; j--) { if (vis[j].getClientRects().length && vis[j].getBoundingClientRect().top < vh * 0.85) { idx = j; break; } }
      }
      if (pinned) {
        var pi = vis.indexOf(pinned), r = pinned.getBoundingClientRect();
        var holds = pi >= 0 && (Date.now() - pinnedAt < hold || (r.top > -vh * 0.3 && r.top <= line) || (atBottom && r.top < vh));
        if (holds) idx = pi; else pinned = null;
      }
      cur = idx;
      var s = vis[idx], a = s && links[s.dataset.cat], name = a ? a.querySelector('.t').textContent : 'Categories';
      curName.textContent = name;
      toggle.setAttribute('aria-label', a ? 'Categories (current: ' + name + ')' : 'Categories');
      Object.keys(links).forEach(function (k) {
        if (a && links[k] === a) links[k].setAttribute('aria-current', 'location'); else links[k].removeAttribute('aria-current');
      });
      prev.disabled = idx <= 0;
      next.disabled = idx >= vis.length - 1;
    }
    function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    prev.addEventListener('click', function () { go(visible()[cur - 1]); });
    next.addEventListener('click', function () { go(visible()[cur + 1]); });
    top.addEventListener('click', function (e) {
      e.preventDefault();
      setOpen(false);
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      if (title) title.focus({ preventScroll: true });
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    });
    toggle.addEventListener('click', function () { setOpen(panel.hidden); });
    Object.keys(links).forEach(function (k) {
      links[k].addEventListener('click', function (e) {
        e.preventDefault();
        setOpen(false);
        go(catSection(k), true);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !dock.contains(e.target)) setOpen(false);
    });
    onApply.push(function () {
      sections.forEach(function (s) {
        var a = links[s.dataset.cat];
        if (!a) return;
        var n = s.querySelectorAll('.stt-case:not(.stt-hidden)').length;
        a.querySelector('.n').textContent = s.classList.contains('stt-cat-nocount') ? '(' + n + ')' : n;
        var reach = s.classList.contains('stt-cat-empty') ? !s.classList.contains('stt-hidden') : !!n;   // an empty category: reachable while its definition shows
        a.classList.toggle('none', !reach);
        if (reach) { a.removeAttribute('tabindex'); a.removeAttribute('aria-disabled'); }
        else { a.setAttribute('tabindex', '-1'); a.setAttribute('aria-disabled', 'true'); }
      });
      onScroll();
    });
    parts.forEach(function (p) { p.addEventListener('toggle', onScroll); });
    update();
  })();


  // 15 Dec 2026: an ID retired by a merge or split leads to the entry that now holds its content
  var RETIRED = {};
  try { var rj = document.getElementById('stt-retired'); if (rj) RETIRED = JSON.parse(rj.textContent) || {}; } catch (e) { RETIRED = {}; }
  function retiredTarget(id) {
    var r = RETIRED[id.toUpperCase()];
    if (!r || !r.to || !r.to.length) return null;
    var t = document.getElementById(r.to[0].toLowerCase());
    if (!t) return null;
    var note = document.createElement('p');
    note.className = 'stt-retired-note';
    var links = r.to.map(function (x) { return '<a href="#' + x.toLowerCase() + '">' + x + '</a>'; });
    note.innerHTML = r.to.length === 1
      ? 'You followed a link to ' + id.toUpperCase() + ', which is now part of this entry.'
      : 'You followed a link to ' + id.toUpperCase() + ', which was split: its parts are now ' +
        links.slice(0, -1).join(', ') + ' and ' + links[links.length - 1] + '.';
    var body = t.querySelector('details > summary');
    if (body && body.parentNode) body.parentNode.insertBefore(note, body.nextSibling);
    return t;
  }

  function openFromHash() {
    var id = (location.hash || '').slice(1);
    Array.prototype.forEach.call(document.querySelectorAll('.stt-retired-note'), function (n) { n.parentNode.removeChild(n); });
    if (/^(cat|part)-[a-z0-9-]+$/.test(id)) {   // a category or part: open the part it is in, then go there
      var t = document.getElementById(id);
      if (!t && /^cat-[a-z0-9-]+$/.test(id)) {   // an older link, by key (#cat-withered) or by a former name (#cat-inferior-leaps)
        t = catSection(id.slice(4)) || document.querySelector('section.stt-cat[data-old~="' + id.slice(4) + '"]');
        if (t) { openPartOf(t); try { history.replaceState(null, '', '#' + t.id); } catch (e) {} t.scrollIntoView({ block: 'start' }); }
        return;
      }
      if (t && (openPartOf(t) || (t.tagName === 'DETAILS' && !t.open && (t.open = true)))) t.scrollIntoView({ block: 'start' });
      return;
    }
    if (!/^stt-\d{4}$/.test(id)) return;
    var c = document.getElementById(id) || retiredTarget(id);
    if (!c) return;
    openPartOf(c);
    var d = c.querySelector('details');
    if (d) d.open = true;
    c.scrollIntoView({ block: 'center' });
  }
  window.addEventListener('hashchange', openFromHash);
  apply();
  openFromHash();

  // Category name in the left margin (1 Dec 2026): hidden while the category's own heading is on screen, and where
  // the section (after filtering) is shorter than the name.
  var rails = Array.prototype.slice.call(document.querySelectorAll('.stt-catrail'));
  function sizeRails() {
    rails.forEach(function (r) { var sp = r.firstElementChild; r.classList.toggle('short', r.clientHeight < sp.offsetHeight + 24); });
  }
  if (rails.length) {
    if ('IntersectionObserver' in window) {
      var headIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) { e.target.parentNode.classList.toggle('headseen', e.isIntersecting); });
      });
      Array.prototype.forEach.call(document.querySelectorAll('.stt-cat > .stt-cathead'), function (h) { headIO.observe(h); });
    }
    if ('ResizeObserver' in window) {
      var railRO = new ResizeObserver(sizeRails);
      rails.forEach(function (r) { railRO.observe(r); });
    } else { window.addEventListener('resize', sizeRails); }
    sizeRails();
  }

  // 14 Dec 2026: an entry's picture gets its address only when the entry is opened, so the page loads no pictures
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d.open || !d.querySelectorAll) return;
    Array.prototype.forEach.call(d.querySelectorAll('img[data-src]'), function (im) {
      im.src = im.getAttribute('data-src');
      im.removeAttribute('data-src');
    });
  }, true);
})();
