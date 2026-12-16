// Code blocks: a language label and a Copy button on every highlighted block.
// Wraps <pre class="giallo"> in .codeblock; blocks that already carry the
// markup (.codeblock with a .code-copy button) are only wired up.
(function () {
  var LABELS = { shellscript: 'shell', sh: 'shell', bash: 'shell', js: 'javascript', ts: 'typescript', plain: 'text' };

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(area);
    });
  }

  function wire(button, getText) {
    var timer;
    button.addEventListener('click', function () {
      copyText(getText()).then(function () {
        button.textContent = 'Copied';
        button.classList.add('is-copied');
        clearTimeout(timer);
        timer = setTimeout(function () {
          button.textContent = 'Copy';
          button.classList.remove('is-copied');
        }, 1500);
      }, function () {
        button.textContent = 'Press Ctrl+C';
      });
    });
  }

  function codeOf(block) {
    // The visible <pre> (tabbed snippets hide the others)
    var pres = block.querySelectorAll('pre');
    for (var i = 0; i < pres.length; i++) {
      if (!pres[i].closest('[hidden]')) return pres[i].querySelector('code') || pres[i];
    }
    return pres[0];
  }

  // Tabbed snippets: one tab list, one panel per language, arrow keys move between tabs
  document.querySelectorAll('[data-code-tabs]').forEach(function (block) {
    var tabs = Array.prototype.slice.call(block.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (next === null) return;
        e.preventDefault();
        select(tabs[(next + tabs.length) % tabs.length], true);
      });
    });
  });

  document.querySelectorAll('.codeblock').forEach(function (block) {
    var button = block.querySelector('.code-copy');
    if (button) wire(button, function () { return codeOf(block).textContent.replace(/\n$/, ''); });
  });

  document.querySelectorAll('pre.giallo').forEach(function (pre) {
    if (pre.closest('.codeblock')) return;
    var code = pre.querySelector('code');
    var lang = (code && code.getAttribute('data-lang')) || 'text';
    var wrap = document.createElement('div');
    wrap.className = 'codeblock';
    var head = document.createElement('div');
    head.className = 'codeblock-head';
    var label = document.createElement('span');
    label.className = 'codeblock-lang';
    label.textContent = LABELS[lang] || lang;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.textContent = 'Copy';
    button.setAttribute('aria-live', 'polite');
    head.appendChild(label);
    head.appendChild(button);
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(head);
    wrap.appendChild(pre);
    wire(button, function () { return (code || pre).textContent.replace(/\n$/, ''); });
  });
})();
