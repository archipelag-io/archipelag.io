// Isometric scenes that explain the network.
// Markup: <canvas class="island-vignette" data-island-scene="routing">. Changing
// the attribute crossfades to another scene. A scene is a set of nodes plus a
// timeline of steps, so every animation tells one short story and loops.
(function () {
  'use strict';

  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('motion-off');

  // ---------- Scenes ----------
  // node: id: [x, y, kind, label?, tone?], x and y in unscaled pixels on screen;
  //       neighbours sit at least 120 px apart so labels have room
  // step: { go: 'a>b', token, tone, t, lift } | { work: id, t } | { off: id, t } | { hold: 1, t }
  //       `dim` lists nodes shown as unavailable during the step
  var SCENES = {
    routing: {
      nodes: { you: [0, 0, 'person', 'You', 'pink'], near: [140, 14, 'chip', 'Your region', 'yellow'], far: [320, -22, 'chip', 'Far away', 'wire'] },
      dim: ['far'],
      steps: [{ go: 'you>near', token: '?', tone: 'pink', t: 1.3 }, { work: 'near', t: 1.2 }, { go: 'near>you', token: '✓', tone: 'yellow', t: 1.3 }, { hold: 1, t: 0.8 }]
    },
    security: {
      nodes: { cargo: [0, -32, 'cube', 'Approved', 'wire'], bad: [104, 44, 'cube', 'Unknown', 'pink'], island: [264, -14, 'shield', 'Sandboxed', 'yellow'] },
      steps: [{ go: 'cargo>island', token: '✓', tone: 'wire', t: 1.4 }, { work: 'island', t: 1.1 }, { go: 'bad>island', token: '✕', tone: 'pink', t: 1.6, bounce: 1 }, { hold: 1, t: 0.7 }]
    },
    exchange: {
      nodes: { you: [0, 0, 'person', 'Budget', 'pink'], island: [180, 10, 'chip', 'Asking price', 'yellow'] },
      steps: [{ go: 'you>island', token: '?', tone: 'pink', t: 1.2 }, { work: 'island', t: 1 }, { go: 'you>island', token: 'CR', tone: 'yellow', t: 1.3 }, { hold: 1, t: 0.8 }]
    },
    earning: {
      nodes: { job: [0, -8, 'person', 'Job', 'pink'], island: [140, 12, 'chip', 'Your Island', 'yellow'], credits: [280, -8, 'coins', 'Virtual credits', 'yellow'] },
      steps: [{ go: 'job>island', token: '?', tone: 'pink', t: 1.2 }, { work: 'island', t: 1.2 }, { go: 'island>credits', token: 'CR', tone: 'yellow', t: 1.2 }, { work: 'credits', t: 0.7 }, { hold: 1, t: 0.5 }]
    },
    cargo: {
      nodes: { reg: [0, 0, 'stack', 'Registry', 'wire'], island: [180, 10, 'chip', 'Island', 'yellow'] },
      steps: [{ work: 'reg', t: 0.9 }, { go: 'reg>island', token: '✓', tone: 'wire', t: 1.4 }, { work: 'island', t: 1.3 }, { hold: 1, t: 0.6 }]
    },
    // One catalog for computers of every size
    catalog: {
      nodes: { reg: [0, 6, 'stack', 'Catalog', 'wire'], a: [135, -16, 'phone', 'Phone', 'yellow'], b: [265, 22, 'desk', 'Laptop', 'yellow'], c: [400, -10, 'tower', 'Workstation', 'yellow'] },
      steps: [{ go: 'reg>a', token: '✓', tone: 'wire', t: 1.1 }, { work: 'a', t: 0.7 }, { go: 'reg>b', token: '✓', tone: 'wire', t: 1.1 }, { work: 'b', t: 0.7 }, { go: 'reg>c', token: '✓', tone: 'wire', t: 1.4 }, { work: 'c', t: 0.7 }, { hold: 1, t: 0.5 }]
    },
    // A program sends a file to a tool and gets the result back
    code: {
      nodes: { app: [0, 0, 'desk', 'Your code', 'pink'], tool: [170, 12, 'cube', 'Tool', 'yellow'] },
      steps: [{ go: 'app>tool', token: '{}', tone: 'pink', t: 1.2 }, { work: 'tool', t: 1.2 }, { go: 'tool>app', token: '✓', tone: 'yellow', t: 1.2 }, { hold: 1, t: 0.6 }]
    },
    architecture: {
      nodes: { you: [0, 10, 'person', 'Consumer', 'pink'], coord: [140, -6, 'tower', 'Coordinator', 'wire'], nats: [280, 10, 'relay', 'NATS', 'wire'], a: [420, -24, 'chip', 'Islands', 'yellow'], b: [520, 34, 'chip', '', 'yellow'] },
      steps: [{ go: 'you>coord', token: '?', tone: 'pink', t: 1 }, { work: 'coord', t: 0.7 }, { go: 'coord>nats', token: '?', tone: 'wire', t: 0.9 }, { go: 'nats>a', token: '?', tone: 'wire', t: 0.9 }, { work: 'a', t: 1 }, { go: 'a>nats', token: '✓', tone: 'yellow', t: 0.8 }, { go: 'nats>coord', token: '✓', tone: 'yellow', t: 0.8 }, { go: 'coord>you', token: '✓', tone: 'yellow', t: 0.9 }, { hold: 1, t: 0.6 }]
    },
    // The problem: hardware nearby idles while requests travel
    distance: {
      nodes: { you: [0, 6, 'person', 'You', 'pink'], a: [150, 56, 'desk', '', 'wire'], b: [132, -40, 'desk', 'Idle nearby', 'wire'], dc: [380, 6, 'datacenter', 'Distant data center', 'wire'] },
      steps: [{ go: 'you>dc', token: '?', tone: 'pink', t: 2.4, lift: 1.4 }, { work: 'dc', t: 0.6 }, { go: 'dc>you', token: '✓', tone: 'wire', t: 2.4, lift: 1.4 }, { hold: 1, t: 0.8 }]
    },
    idle: {
      nodes: { a: [0, 0, 'desk', 'Gaming PC', 'yellow'], b: [120, 34, 'desk', 'Server', 'yellow'], c: [240, 0, 'phone', 'Phone', 'yellow'], d: [360, 34, 'desk', 'Mac', 'yellow'] },
      steps: [{ work: 'a', t: 1 }, { work: 'b', t: 1 }, { work: 'd', t: 1 }, { work: 'c', t: 1 }]
    },
    placement: {
      nodes: { you: [0, 10, 'person', 'Job', 'pink'], coord: [130, 10, 'tower', 'Coordinator', 'wire'], a: [275, 74, 'chip', 'Best match', 'yellow'], b: [405, 18, 'chip', 'Busy', 'wire'], c: [275, -48, 'chip', 'Too small', 'wire'] },
      dim: ['b', 'c'],
      steps: [{ go: 'you>coord', token: '?', tone: 'pink', t: 1.1 }, { work: 'coord', t: 1.1 }, { go: 'coord>a', token: '?', tone: 'wire', t: 1.2 }, { work: 'a', t: 1.2 }, { hold: 1, t: 0.6 }]
    },
    streaming: {
      nodes: { island: [0, 0, 'chip', 'Island', 'yellow'], coord: [145, 10, 'tower', 'Coordinator', 'wire'], you: [290, 0, 'person', 'You', 'pink'] },
      steps: [{ stream: ['island', 'coord', 'you'], tone: 'yellow', t: 5 }]
    },
    failover: {
      nodes: { you: [0, 10, 'person', 'Your Job', 'pink'], coord: [140, 10, 'tower', 'Coordinator', 'wire'], a: [300, -46, 'chip', 'Goes offline', 'wire'], b: [300, 66, 'chip', 'Takes over', 'yellow'] },
      steps: [{ go: 'you>coord', token: '?', tone: 'pink', t: 0.9 }, { go: 'coord>a', token: '?', tone: 'wire', t: 1 }, { off: 'a', t: 1.3 }, { go: 'coord>b', token: '?', tone: 'wire', t: 1.1, dim: ['a'] }, { work: 'b', t: 1.1, dim: ['a'] }, { go: 'b>coord', token: '✓', tone: 'yellow', t: 0.9, dim: ['a'] }, { go: 'coord>you', token: '✓', tone: 'yellow', t: 0.9, dim: ['a'] }, { hold: 1, t: 0.5, dim: ['a'] }]
    },
    mobile: {
      nodes: { relay: [0, 0, 'relay', 'Coordinator', 'wire'], phone: [170, 8, 'phone', 'Phone Island', 'yellow'] },
      steps: [{ go: 'relay>phone', token: '?', tone: 'pink', t: 1.2 }, { work: 'phone', t: 1.2 }, { go: 'phone>relay', token: '✓', tone: 'yellow', t: 1.2 }, { hold: 1, t: 0.5 }]
    },
    beacon: {
      nodes: { palm: [0, 6, 'palm', '', 'wire'], relay: [125, 0, 'relay', 'Open channel', 'wire'], house: [250, 8, 'desk', '', 'wire'] },
      steps: [{ work: 'relay', t: 1.6 }, { hold: 1, t: 0.4 }]
    },
    compute: {
      nodes: { b: [0, 0, 'cube', 'Docker', 'wire'], a: [165, 8, 'desk', 'Computer', 'yellow'] },
      steps: [{ go: 'b>a', token: '✓', tone: 'wire', t: 1.3 }, { work: 'a', t: 1.2 }, { hold: 1, t: 0.6 }]
    },
    lost: {
      nodes: { a: [1, 1, 'palm', 'No route', 'pink'] },
      steps: [{ work: 'a', t: 2 }, { hold: 1, t: 0.6 }]
    },
    solo: { nodes: { a: [1, 1, 'palm', '', 'wire'] }, steps: [{ hold: 1, t: 1 }] }
  };

  // Screen pixels to grid units
  Object.keys(SCENES).forEach(function (k) {
    var nodes = SCENES[k].nodes;
    Object.keys(nodes).forEach(function (id) {
      var n = nodes[id], X = n[0] / 34, Y = n[1] / 17;
      n[0] = (X + Y) / 2; n[1] = (Y - X) / 2;
    });
  });

  // ---------- Colour ----------
  function parse(value, fallback) {
    var m = value.trim().match(/^#([0-9a-f]{6})$/i);
    if (m) { var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    m = value.match(/(\d+)\D+(\d+)\D+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : fallback;
  }
  function palette() {
    var s = getComputedStyle(root);
    var light = root.classList.contains('light');
    return {
      light: light,
      wire: parse(s.getPropertyValue('--accent'), [0, 255, 221]),
      // The light theme's pure yellow and pink are too pale to read on white
      yellow: light ? [176, 120, 0] : parse(s.getPropertyValue('--accent-yellow'), [255, 240, 51]),
      pink: light ? [200, 40, 125] : parse(s.getPropertyValue('--accent-pink'), [255, 92, 184]),
      bg: light ? [255, 255, 255] : [14, 17, 18],
      text: light ? [23, 23, 23] : [245, 245, 245],
      mute: light ? [120, 126, 128] : [120, 130, 132]
    };
  }
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')'; }
  function mix(a, b, k) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * k); }); }
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- Geometry ----------
  var TX = 34, TY = 17, SLAB = 0.34, HALF = 0.72;
  function iso(v, x, y, z) {
    return { x: v.ox + (x - y) * TX * v.s, y: v.oy + (x + y) * TY * v.s - (z || 0) * 30 * v.s };
  }

  // Scale and centre a scene so nodes, icons and labels fit the canvas
  function view(scene, w, h) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    Object.keys(scene.nodes).forEach(function (k) {
      var n = scene.nodes[k], px = (n[0] - n[1]) * TX, py = (n[0] + n[1]) * TY;
      x0 = Math.min(x0, px - 62); x1 = Math.max(x1, px + 62);
      y0 = Math.min(y0, py - 66); y1 = Math.max(y1, py + 36);
    });
    var label = 22;
    var s = clamp(Math.min((w - 20) / (x1 - x0), (h - 16 - label) / (y1 - y0)), 0.45, 1.7);
    return { s: s, ox: w / 2 - (x0 + x1) / 2 * s, oy: h / 2 + label / 2 - (y0 + y1) / 2 * s };
  }

  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.closePath();
    ctx.lineJoin = 'round';
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  // A solid box: lit top, darker sides
  function box(ctx, v, x, y, z, rx, ry, hgt, tone, c, a) {
    var k = c.light ? [0.1, 0.22, 0.32] : [0.26, 0.15, 0.08];
    var p = function (dx, dy, dz) { return iso(v, x + dx, y + dy, z + dz); };
    var line = rgb(tone, 0.85 * a);
    poly(ctx, [p(-rx, ry, hgt), p(rx, ry, hgt), p(rx, ry, 0), p(-rx, ry, 0)], rgb(mix(c.bg, tone, k[1]), a), line);
    poly(ctx, [p(rx, -ry, hgt), p(rx, ry, hgt), p(rx, ry, 0), p(rx, -ry, 0)], rgb(mix(c.bg, tone, k[2]), a), line);
    poly(ctx, [p(-rx, -ry, hgt), p(rx, -ry, hgt), p(rx, ry, hgt), p(-rx, ry, hgt)], rgb(mix(c.bg, tone, k[0]), a), line);
  }

  // An upright sign on a short stem
  function sign(ctx, v, n, tone, c, a, draw) {
    var base = iso(v, n[0], n[1], SLAB), r = 13 * v.s, cy = base.y - 30 * v.s;
    ctx.strokeStyle = rgb(tone, a); ctx.lineWidth = 1.4 * v.s;
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(base.x, cy + r); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(base.x - r, cy - r, r * 2, r * 2, 5 * v.s);
    ctx.fillStyle = rgb(mix(c.bg, tone, c.light ? 0.06 : 0.12), a); ctx.fill(); ctx.stroke();
    draw(base.x, cy, r);
  }
  function glyph(ctx, text, x, y, size, color) {
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + size + 'px Satoshi, system-ui, sans-serif';
    ctx.fillText(text, x, y + size * 0.04);
  }

  var KINDS = {
    person: function (ctx, v, n, t, c, a) {
      sign(ctx, v, n, t, c, a, function (x, y, r) {
        ctx.beginPath(); ctx.arc(x, y - r * 0.28, r * 0.28, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y + r * 0.66, r * 0.52, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      });
    },
    chip: function (ctx, v, n, t, c, a) {
      sign(ctx, v, n, t, c, a, function (x, y, r) {
        glyph(ctx, 'AI', x, y, r * 0.95, rgb(t, a));
        ctx.beginPath();
        [-0.45, 0, 0.45].forEach(function (d) {
          ctx.moveTo(x + d * r, y - r); ctx.lineTo(x + d * r, y - r * 1.28);
        });
        ctx.stroke();
      });
    },
    shield: function (ctx, v, n, t, c, a) {
      KINDS.chip(ctx, v, n, t, c, a);
      var b = iso(v, n[0], n[1], SLAB), r = 25 * v.s, y = b.y - 30 * v.s;
      ctx.strokeStyle = rgb(c.wire, 0.9 * a); ctx.fillStyle = rgb(c.wire, 0.1 * a); ctx.lineWidth = 1.5 * v.s;
      ctx.beginPath();
      ctx.moveTo(b.x, y - r); ctx.quadraticCurveTo(b.x + r * 0.6, y - r * 0.75, b.x + r * 0.95, y - r * 0.7);
      ctx.quadraticCurveTo(b.x + r, y + r * 0.5, b.x, y + r * 1.05);
      ctx.quadraticCurveTo(b.x - r, y + r * 0.5, b.x - r * 0.95, y - r * 0.7);
      ctx.quadraticCurveTo(b.x - r * 0.6, y - r * 0.75, b.x, y - r); ctx.closePath(); ctx.fill(); ctx.stroke();
    },
    cube: function (ctx, v, n, t, c, a) { box(ctx, v, n[0], n[1], SLAB, 0.36, 0.36, 0.62, t, c, a); },
    stack: function (ctx, v, n, t, c, a) {
      box(ctx, v, n[0] - 0.3, n[1] - 0.3, SLAB, 0.26, 0.26, 0.45, t, c, a);
      box(ctx, v, n[0] + 0.32, n[1] - 0.3, SLAB, 0.26, 0.26, 0.45, t, c, a);
      box(ctx, v, n[0] - 0.3, n[1] + 0.32, SLAB, 0.26, 0.26, 0.45, t, c, a);
      box(ctx, v, n[0] - 0.02, n[1] - 0.02, SLAB + 0.45, 0.26, 0.26, 0.45, t, c, a);
    },
    coins: function (ctx, v, n, t, c, a) {
      var b = iso(v, n[0], n[1], SLAB), r = 13 * v.s;
      for (var i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(b.x, b.y - i * 6 * v.s, r, r * 0.5, 0, 0, 7);
        ctx.fillStyle = rgb(mix(c.bg, t, 0.2), a); ctx.fill(); ctx.strokeStyle = rgb(t, a); ctx.lineWidth = 1.2 * v.s; ctx.stroke();
      }
    },
    tower: function (ctx, v, n, t, c, a, time) {
      box(ctx, v, n[0], n[1], SLAB, 0.34, 0.34, 0.9, t, c, a);
      box(ctx, v, n[0], n[1], SLAB + 0.9, 0.2, 0.2, 0.5, t, c, a);
      lamp(ctx, v, n, 1.75, t, a, time);
    },
    relay: function (ctx, v, n, t, c, a, time) {
      var top = iso(v, n[0], n[1], 1.5);
      ctx.strokeStyle = rgb(t, a); ctx.lineWidth = 1.5 * v.s; ctx.beginPath();
      [[-0.32, 0], [0.32, 0], [0, 0.32]].forEach(function (d) {
        var f = iso(v, n[0] + d[0], n[1] + d[1], SLAB); ctx.moveTo(f.x, f.y); ctx.lineTo(top.x, top.y);
      });
      ctx.stroke(); lamp(ctx, v, n, 1.55, t, a, time);
    },
    desk: function (ctx, v, n, t, c, a) {
      box(ctx, v, n[0], n[1], SLAB, 0.42, 0.42, 0.12, t, c, a);
      box(ctx, v, n[0] - 0.1, n[1] - 0.05, SLAB + 0.12, 0.2, 0.28, 0.68, t, c, a);
    },
    datacenter: function (ctx, v, n, t, c, a) {
      [[-0.42, -0.42], [0.2, -0.42], [-0.42, 0.2], [0.2, 0.2]].forEach(function (d, i) {
        box(ctx, v, n[0] + d[0] + 0.1, n[1] + d[1] + 0.1, SLAB, 0.24, 0.24, i === 0 ? 1.7 : 1.35, t, c, a);
      });
    },
    phone: function (ctx, v, n, t, c, a) {
      var b = iso(v, n[0], n[1], SLAB), w = 10 * v.s, h = 18 * v.s, y = b.y - 24 * v.s;
      ctx.beginPath(); ctx.roundRect(b.x - w, y - h, w * 2, h * 2, 5 * v.s);
      ctx.fillStyle = rgb(mix(c.bg, t, 0.14), a); ctx.fill(); ctx.strokeStyle = rgb(t, a); ctx.lineWidth = 1.5 * v.s; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.x - w * 0.35, y + h * 0.78); ctx.lineTo(b.x + w * 0.35, y + h * 0.78); ctx.stroke();
      glyph(ctx, 'AI', b.x, y - h * 0.08, 9 * v.s, rgb(t, a));
    },
    palm: function (ctx, v, n, t, c, a, time) {
      var b = iso(v, n[0], n[1], SLAB), sway = Math.sin(time * 1.1) * 1.6 * v.s;
      var tx = b.x + 4 * v.s + sway, ty = b.y - 30 * v.s;
      ctx.strokeStyle = rgb(t, a); ctx.lineWidth = 2 * v.s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo(b.x + 1 * v.s, b.y - 18 * v.s, tx, ty); ctx.stroke();
      ctx.lineWidth = 1.5 * v.s;
      [[-17, 2], [-13, -8], [0, -13], [13, -8], [17, 2]].forEach(function (d) {
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + d[0] * 0.6 * v.s, ty + (d[1] - 7) * v.s, tx + d[0] * v.s + sway, ty + d[1] * v.s); ctx.stroke();
      });
    }
  };
  function lamp(ctx, v, n, z, t, a, time) {
    var p = iso(v, n[0], n[1], z), glow = 0.65 + 0.35 * Math.sin(time * 2.2);
    ctx.fillStyle = rgb(t, 0.22 * a * glow); ctx.beginPath(); ctx.arc(p.x, p.y, 8 * v.s, 0, 7); ctx.fill();
    ctx.fillStyle = rgb(t, a); ctx.beginPath(); ctx.arc(p.x, p.y, 3 * v.s, 0, 7); ctx.fill();
  }

  function ring(ctx, v, n, p, tone, a) {
    var r = HALF * (1 + p * 0.45), q = function (dx, dy) { return iso(v, n[0] + dx, n[1] + dy, 0); };
    poly(ctx, [q(-r, -r), q(r, -r), q(r, r), q(-r, r)], null, rgb(tone, (1 - p) * 0.7 * a), 1.4 * v.s);
  }

  // Ground route between two islands, drawn under them
  function route(ctx, v, a, b, color) {
    var p = iso(v, a[0], a[1], 0), q = iso(v, b[0], b[1], 0);
    ctx.save(); ctx.setLineDash([2 * v.s, 6 * v.s]); ctx.lineCap = 'round';
    ctx.strokeStyle = color; ctx.lineWidth = 1.6 * v.s;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.restore();
  }

  // Position along an arc that starts and ends above the islands' icons
  function arcPoint(v, a, b, p, lift) {
    var d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    var z = 1.25 + Math.sin(Math.PI * p) * Math.min(0.9, d * 0.18) * (lift || 1);
    return iso(v, a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, z);
  }
  function token(ctx, v, a, b, p, st, c) {
    var tone = c[st.tone || 'wire'], e = ease(p), fade = clamp(Math.min(p / 0.12, (1 - p) / 0.12), 0, 1);
    var blocked = st.bounce && p > 0.62;
    if (st.bounce) { e = p < 0.62 ? ease(p / 0.62) * 0.66 : 0.66 - ease((p - 0.62) / 0.38) * 0.22; fade = clamp(Math.min(p / 0.1, (1 - p) / 0.25), 0, 1); }
    for (var i = 6; i > 0; i--) {
      var back = e - i * 0.022;
      if (back <= 0 || blocked) continue;
      var tp = arcPoint(v, a, b, back, st.lift);
      ctx.fillStyle = rgb(tone, 0.3 * (1 - i / 7) * fade);
      ctx.beginPath(); ctx.arc(tp.x, tp.y, (7 - i * 0.8) * v.s, 0, 7); ctx.fill();
    }
    var s = iso(v, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, 0);
    ctx.fillStyle = 'rgba(0,0,0,' + (c.light ? 0.1 : 0.35) * fade + ')';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 9 * v.s, 4.5 * v.s, 0, 0, 7); ctx.fill();
    var pt = arcPoint(v, a, b, e, st.lift), r = 11 * v.s;
    ctx.globalAlpha *= fade;
    ctx.fillStyle = rgb(tone); ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, 7); ctx.fill();
    glyph(ctx, st.token, pt.x, pt.y, (st.token.length > 1 ? 9 : 13) * v.s, c.light ? '#fff' : '#0a0a0a');
    ctx.globalAlpha /= fade || 1;
  }

  function labels(ctx, list, w, h, c) {
    ctx.font = '500 12px Satoshi, system-ui, sans-serif';
    var placed = [];
    list.forEach(function (l) {
      var tw = Math.ceil(ctx.measureText(l.text).width) + 16, th = 22;
      var x = clamp(l.x - tw / 2, 4, w - tw - 4), y = clamp(l.y - th, 4, h - th - 4);
      placed.forEach(function (o) {
        if (x < o.x + o.w + 4 && x + tw + 4 > o.x && y < o.y + th + 3 && y + th + 3 > o.y) {
          // A small sideways nudge reads better than a jump upwards
          var right = o.x + o.w + 5, left = o.x - tw - 5;
          if (right - x < 28 && right + tw < w - 4) x = right;
          else if (x - left < 28 && left > 4) x = left;
          else { var up = o.y - th - 4; y = up >= 4 ? up : o.y + th + 4; }
        }
      });
      placed.push({ x: x, y: y, w: tw });
      ctx.globalAlpha = l.a;
      ctx.beginPath(); ctx.roundRect(x, y, tw, th, 6);
      ctx.fillStyle = rgb(c.bg, 0.92); ctx.fill();
      ctx.strokeStyle = rgb(l.tone, 0.5); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = rgb(l.tone === c.mute ? c.mute : c.text); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(l.text, x + tw / 2, y + th / 2 + 0.5);
    });
    ctx.globalAlpha = 1;
  }

  // Where in the loop are we?
  function at(scene, time) {
    var total = scene.steps.reduce(function (s, st) { return s + st.t; }, 0), t = time % total, i = 0;
    while (t > scene.steps[i].t) { t -= scene.steps[i].t; i++; }
    return { step: scene.steps[i], p: t / scene.steps[i].t };
  }

  function draw(st, time) {
    var ctx = st.ctx, w = st.w, h = st.h, scene = SCENES[st.name], c = st.colors;
    if (!w || !h || !scene) return;
    var v = view(scene, w, h), now = still ? { step: scene.steps[0], p: 0.5 } : at(scene, time - st.t0);
    var step = now.step, p = now.p, nodes = scene.nodes;
    var fade = still ? 1 : clamp((time - st.t0) / 0.35, 0, 1);
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    st.canvas.style.opacity = fade < 1 ? fade : '';

    // Routes used by this scene, once per pair
    var seen = {};
    scene.steps.forEach(function (s) {
      var pairs = s.go ? [s.go.split('>')] : s.stream ? s.stream.slice(1).map(function (b, i) { return [s.stream[i], b]; }) : [];
      pairs.forEach(function (pr) {
        var key = pr.slice().sort().join();
        if (seen[key]) return; seen[key] = 1;
        route(ctx, v, nodes[pr[0]], nodes[pr[1]], rgb(c.wire, c.light ? 0.55 : 0.4));
      });
    });

    var dim = (scene.dim || []).concat(step.dim || []);
    var order = Object.keys(nodes).sort(function (a, b) { return nodes[a][0] + nodes[a][1] - nodes[b][0] - nodes[b][1]; });
    var list = [];
    order.forEach(function (id) {
      var n = nodes[id], off = dim.indexOf(id) >= 0, a = off ? 0.42 : 1, tone = off ? c.mute : c[n[4] || 'wire'];
      if (step.off === id) { a = 1 - 0.58 * ease(p); tone = mix(tone, c.mute, ease(p)); }
      if (step.work === id) { ring(ctx, v, n, p, tone, 1); ring(ctx, v, n, (p + 0.5) % 1, tone, 1); }
      var bob = !still && step.work === id ? Math.sin(p * Math.PI) * 0.06 : 0;
      var m = n.slice(); if (bob) { m[0] -= bob; m[1] -= bob; }
      // Opaque underlay so routes never show through a dimmed island
      box(ctx, v, m[0], m[1], 0, HALF, HALF, SLAB, mix(c.bg, tone, a), c, 1);
      KINDS[n[2]](ctx, v, m, mix(c.bg, tone, a), c, 1, still ? 0 : time);
      if (n[3]) {
        var top = iso(v, m[0], m[1], SLAB);
        list.push({ text: n[3], x: top.x, y: top.y - (n[2] === 'datacenter' ? 72 : n[2] === 'desk' ? 42 : n[2] === 'cube' || n[2] === 'coins' ? 36 : 50) * v.s, tone: off || step.off === id && p > 0.5 ? c.mute : tone, a: off ? 0.9 : 1 });
      }
    });

    if (step.go) { var ab = step.go.split('>'); token(ctx, v, nodes[ab[0]], nodes[ab[1]], p, step, c); }
    if (step.stream) {
      var chain = step.stream, segs = chain.length - 1, count = 6;
      for (var i = 0; i < count; i++) {
        var q = (p * 2 + i / count) % 1, seg = Math.min(segs - 1, Math.floor(q * segs)), lp = q * segs - seg;
        var f = clamp(Math.min(q / 0.08, (1 - q) / 0.08), 0, 1);
        var pt = arcPoint(v, nodes[chain[seg]], nodes[chain[seg + 1]], lp, 0.6);
        ctx.fillStyle = rgb(c[step.tone], f); ctx.beginPath(); ctx.roundRect(pt.x - 8 * v.s, pt.y - 4 * v.s, 16 * v.s, 8 * v.s, 4 * v.s); ctx.fill();
      }
    }
    labels(ctx, list, w, h, c);
  }

  // ---------- Lifecycle ----------
  var states = [], raf = 0, clock = 0, last = 0;
  function size(st) {
    var r = st.canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    // Layout size, unaffected by reveal transforms
    var w = st.canvas.clientWidth || r.width, h = st.canvas.clientHeight || r.height;
    st.canvas.width = Math.max(1, Math.round(w * dpr)); st.canvas.height = Math.max(1, Math.round(h * dpr));
    st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); st.w = w; st.h = h;
  }
  function frame(now) {
    raf = 0;
    clock += Math.min(0.1, (now - (last || now)) / 1000); last = now;
    var live = false;
    states.forEach(function (st) { if (st.visible) { live = true; draw(st, clock); } });
    if (live && !still) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  Array.prototype.forEach.call(document.querySelectorAll('canvas[data-island-scene]'), function (canvas) {
    var name = canvas.getAttribute('data-island-scene');
    if (!SCENES[name]) return;
    var st = { canvas: canvas, ctx: canvas.getContext('2d'), name: name, colors: palette(), visible: false, t0: -0.4, w: 0, h: 0 };
    states.push(st); size(st); draw(st, 0);
    new ResizeObserver(function () { size(st); draw(st, clock); }).observe(canvas);
    new IntersectionObserver(function (e) { st.visible = e[0].isIntersecting; if (st.visible) kick(); }).observe(canvas);
    new MutationObserver(function () {
      var next = canvas.getAttribute('data-island-scene');
      if (!SCENES[next] || next === st.name) return;
      st.name = next; st.t0 = clock; draw(st, clock); kick();
    }).observe(canvas, { attributes: true, attributeFilter: ['data-island-scene'] });
  });
  function redraw() { states.forEach(function (st) { st.colors = palette(); draw(st, clock); }); }
  new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ['class'] });
  // Labels are measured, so redraw once the brand font is in
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
})();
