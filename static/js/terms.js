// Explains the six network terms where they first appear on a page.
// The first mention in running text becomes a button that opens a definition.
(function () {
  'use strict';
  var data = document.getElementById('glossary-data');
  var main = document.getElementById('main-content');
  if (!data || !main) return;
  var terms = JSON.parse(data.textContent);

  var SKIP = 'a,button,summary,code,pre,h1,h2,h3,h4,label,table,figure,.hero-copy,.hero-glass,.jj,[data-no-terms]';
  var walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  var nodes = [];
  while (walker.nextNode()) {
    var el = walker.currentNode.parentElement;
    if (el && el.closest('p,li,dd') && !el.closest(SKIP)) nodes.push(walker.currentNode);
  }

  terms.forEach(function (t) {
    var re = new RegExp('\\b' + t.key + 's?\\b');
    for (var i = 0; i < nodes.length; i++) {
      var m = re.exec(nodes[i].nodeValue);
      if (!m) continue;
      var rest = nodes[i].splitText(m.index);
      var after = rest.splitText(m[0].length);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'term';
      b.setAttribute('aria-expanded', 'false');
      b.textContent = m[0];
      b.dataset.text = t.text;
      b.dataset.key = t.key;
      rest.parentNode.replaceChild(b, rest);
      nodes.splice(i + 1, 0, after);
      break;
    }
  });

  var tip = document.createElement('div');
  tip.className = 'term-tip';
  tip.id = 'term-tip';
  tip.setAttribute('role', 'status');
  tip.hidden = true;
  document.body.appendChild(tip);
  var open = null;

  function close() {
    if (!open) return;
    open.setAttribute('aria-expanded', 'false');
    open.removeAttribute('aria-describedby');
    open = null;
    tip.hidden = true;
  }
  function show(b) {
    close();
    open = b;
    b.setAttribute('aria-expanded', 'true');
    b.setAttribute('aria-describedby', 'term-tip');
    tip.innerHTML = '';
    var s = document.createElement('strong'); s.textContent = b.dataset.key; tip.appendChild(s);
    tip.appendChild(document.createTextNode(b.dataset.text));
    tip.hidden = false;
    var r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 12));
    var above = r.top - h - 10 > 120;
    tip.style.left = left + window.scrollX + 'px';
    tip.style.top = window.scrollY + (above ? r.top - h - 10 : r.bottom + 10) + 'px';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.term');
    if (b) { if (open === b) close(); else show(b); } else if (!e.target.closest('.term-tip')) close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  if (window.matchMedia('(hover: hover)').matches) {
    main.addEventListener('mouseover', function (e) { var b = e.target.closest('.term'); if (b && open !== b) show(b); });
    main.addEventListener('mouseout', function (e) { if (e.target.closest('.term')) close(); });
  }
})();
