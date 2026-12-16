/* 我们家的年 — 时间档案逻辑 */
(function () {
  'use strict';

  var state = { data: null, flat: [], index: 0 };

  function resolveSrc(p) { return (window.__INLINE_PHOTOS || {})[p] || p; }
  function esc(s) { return String(s == null ? '' : s).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function members() { return (state.data && state.data.members) || []; }

  // 秒级时间戳 → 显示
  function fmtStamp(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
    return m ? (m[1] + '.' + m[2] + '.' + m[3] + '  ' + m[4] + ':' + m[5] + ':' + m[6]) : esc(s || '');
  }
  function dateOf(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : ''; }

  // 实时时钟
  function startClock() {
    function tick() {
      var d = new Date();
      document.getElementById('liveClock').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      document.getElementById('liveDate').textContent = d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
    }
    tick();
    setInterval(tick, 1000);
  }

  function renderPeople() {
    var now = new Date().getFullYear();
    document.getElementById('peopleGrid').innerHTML = members().map(function (m) {
      var age = now - m.birthYear;
      var life = Math.min(100, Math.max(2, age / 90 * 100)); // 示意进度
      return '' +
        '<div class="person">' +
          '<div class="person-rel">' + esc(m.relation) + '</div>' +
          '<div class="person-name">' + esc(m.name) + '</div>' +
          '<div class="person-born">生于 ' + m.birthYear + '</div>' +
          '<div class="person-age"><b>' + age + '</b><span>岁 · ' + now + ' 年</span></div>' +
          '<div class="person-track"><i style="width:' + life + '%"></i></div>' +
          '<div class="person-note">' + m.birthYear + ' → ' + now + '</div>' +
        '</div>';
    }).join('');
  }

  function render() {
    var data = state.data;
    var years = data.albums.map(function (a) { return a.year; });
    var first = Math.min.apply(null, years), last = Math.max.apply(null, years);
    document.getElementById('proDesc').textContent = data.subtitle || '';
    document.getElementById('spanYears').textContent = last - first + 1;
    document.getElementById('spanRange').textContent = first + ' — ' + last;
    var total = data.albums.reduce(function (n, a) { return n + (a.photos ? a.photos.length : 1); }, 0);
    document.getElementById('spanPhotos').textContent = total;
    document.getElementById('footSpan').textContent = first + '–' + last;
    document.title = (data.siteTitle || '我们家的年') + ' · ' + (data.familyName || '');

    // 顶部刻度
    document.getElementById('ticks').innerHTML = data.albums.map(function (a, i) {
      var edge = (i === 0 || i === data.albums.length - 1) ? ' edge' : '';
      return '<a class="tick' + edge + '" href="#year-' + a.year + '"><i></i><span>' + a.year + '</span></a>';
    }).join('');

    // 时间轴
    var flat = [];
    var mem = members();
    var html = data.albums.map(function (a) {
      var photos = a.photos && a.photos.length ? a.photos : [a.cover];
      var start = flat.length;
      photos.forEach(function (p) {
        flat.push({ src: resolveSrc(p), year: a.year,
          cap: (a.title || (a.year + ' 年全家福')) + (a.datetime ? '　' + fmtStamp(a.datetime) : '') });
      });
      var agesHtml = mem.map(function (m) {
        return '<div class="age"><b>' + (a.year - m.birthYear) + '<small>岁</small></b><span>' + esc(m.name) + '</span></div>';
      }).join('');
      return '' +
        '<article class="node" id="year-' + a.year + '">' +
          '<span class="node-dot"></span>' +
          '<h3 class="node-year">' + a.year + '</h3>' +
          '<div class="node-time">' +
            (a.datetime ? '<span class="stamp">' + fmtStamp(a.datetime) + '</span>' : '') +
            (a.datetime && a.place ? '<span class="sep"></span>' : '') +
            (a.place ? '<span class="place">' + esc(a.place) + '</span>' : '') +
          '</div>' +
          '<a class="node-photo" data-index="' + start + '">' +
            '<img src="' + resolveSrc(a.cover) + '" alt="' + esc(a.title || '') + '" loading="lazy" />' +
            (photos.length > 1 ? '<span class="badge">' + photos.length + ' 帧</span>' : '') +
          '</a>' +
          '<h4 class="node-title">' + esc(a.title || (a.year + ' 年全家福')) + '</h4>' +
          (a.note ? '<p class="node-note">' + esc(a.note) + '</p>' : '') +
          '<div class="ages"><span class="age-label">那年</span>' + agesHtml + '</div>' +
        '</article>';
    }).join('');
    document.getElementById('timeline').innerHTML = html;
    state.flat = flat;

    Array.prototype.forEach.call(document.querySelectorAll('.node-photo'), function (el) {
      el.addEventListener('click', function () { open(parseInt(el.dataset.index, 10)); });
    });
  }

  function open(i) {
    if (!state.flat.length) return;
    state.index = i;
    document.getElementById('lightbox').classList.add('open');
    document.body.style.overflow = 'hidden';
    show();
  }
  function close() {
    document.getElementById('lightbox').classList.remove('open');
    document.body.style.overflow = '';
  }
  function show() {
    var it = state.flat[state.index];
    document.getElementById('lbImg').src = it.src;
    document.getElementById('lbYear').textContent = it.year;
    document.getElementById('lbCap').textContent = it.cap;
    document.getElementById('lbCount').textContent = (state.index + 1) + ' / ' + state.flat.length;
  }
  function step(d) { state.index = (state.index + d + state.flat.length) % state.flat.length; show(); }

  document.addEventListener('DOMContentLoaded', function () {
    startClock();
    fetch('data/albums.json?t=' + Date.now())
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) { state.data = data; renderPeople(); render(); })
      .catch(function (e) {
        document.getElementById('timeline').innerHTML = '<p class="loading">时间轴加载失败：' + e.message + '</p>';
      });
    document.getElementById('lbClose').addEventListener('click', close);
    document.getElementById('lbPrev').addEventListener('click', function () { step(-1); });
    document.getElementById('lbNext').addEventListener('click', function () { step(1); });
    document.getElementById('lightbox').addEventListener('click', function (e) { if (e.target.id === 'lightbox') close(); });
    document.addEventListener('keydown', function (e) {
      if (!document.getElementById('lightbox').classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  });
})();
