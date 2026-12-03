// How it works: reading depth, and the illustration that follows the chapter in view.
(function () {
  'use strict';
  var root = document.documentElement;
  var story = document.querySelector('[data-story]');
  var group = document.querySelector('.depth');

  function read() { try { return localStorage.getItem('depth'); } catch (e) { return null; } }
  function set(depth, save) {
    // Keep the chapter being read in place while text lengths change
    var anchor = current, before = anchor && anchor.getBoundingClientRect().top;
    root.setAttribute('data-depth', depth);
    Array.prototype.forEach.call(group.querySelectorAll('[data-depth-to]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-depth-to') === depth));
    });
    if (save) {
      try { localStorage.setItem('depth', depth); } catch (e) { /* private mode */ }
      if (anchor && window.scrollY > 300) window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
    }
  }

  var canvas = story.querySelector('.story-canvas');
  var chapters = Array.prototype.slice.call(story.querySelectorAll('.story-chapter'));
  var dots = Array.prototype.slice.call(story.querySelectorAll('.story-dots a'));
  var current = null;

  function update() {
    var wide = window.innerWidth >= 900;
    var line = wide ? window.innerHeight * 0.45 : story.querySelector('.story-stage').getBoundingClientRect().bottom + 120;
    var now = chapters[0];
    chapters.forEach(function (c) { if (c.getBoundingClientRect().top <= line) now = c; });
    if (now === current) return;
    current = now;
    canvas.setAttribute('data-island-scene', now.getAttribute('data-scene'));
    canvas.setAttribute('aria-label', 'Illustration: ' + now.querySelector('h2').textContent);
    chapters.forEach(function (c, i) {
      c.classList.toggle('is-current', c === now);
      if (c === now) {
        dots[i].setAttribute('aria-current', 'step');
        var list = dots[i].closest('ol');
        list.scrollTo({ left: dots[i].offsetLeft - list.clientWidth / 2 + dots[i].offsetWidth / 2, behavior: 'smooth' });
      } else dots[i].removeAttribute('aria-current');
    });
  }

  var queued = false;
  window.addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }, { passive: true });
  window.addEventListener('resize', update);

  group.hidden = false;
  group.addEventListener('click', function (e) {
    var b = e.target.closest('[data-depth-to]');
    if (b) set(b.getAttribute('data-depth-to'), true);
  });
  var asked = new URLSearchParams(location.search).get('depth');
  set((asked || read()) === 'tech' ? 'tech' : 'plain', false);
  root.classList.add('has-story');
  update();
})();
