/* 我们家的年 — 相册逻辑 */
(function () {
  'use strict';

  var state = { albums: [], flat: [], index: 0 };

  // 把内联数据键解析成实际可显示的 src
  function resolveSrc(p) {
    var map = window.__INLINE_PHOTOS || {};
    return map[p] || p;
  }

  function fmtMeta(a) {
    var parts = [];
    if (a.date) parts.push(a.date);
    if (a.place) parts.push(a.place);
    return parts.join('  ·  ');
  }

  function render() {
    var data = state.albums;
    var listEl = document.getElementById('albumList');
    var strip = document.getElementById('yearStrip');
    if (!listEl) return;

    // 顶部信息
    document.getElementById('heroSub').textContent = data.familyName || '';
    var years = data.albums.map(function (a) { return a.year; });
    var latest = Math.max.apply(null, years);
    var earliest = Math.min.apply(null, years);
    document.getElementById('heroLatestYear').textContent = latest;
    document.getElementById('statYears').textContent = years.length;
    document.getElementById('statPhotos').textContent = data.albums.reduce(function (n, a) { return n + (a.photos ? a.photos.length : 1); }, 0);
    document.getElementById('statSpan').textContent = latest - earliest;

    // 年份导航
    strip.innerHTML = data.albums.map(function (a) {
      return '<a href="#year-' + a.year + '" data-year="' + a.year + '">' + a.year + '</a>';
    }).join('');

    // 时间线
    var flat = [];
    var html = data.albums.map(function (a) {
      var photos = a.photos && a.photos.length ? a.photos : [a.cover];
      var startIndex = flat.length;
      photos.forEach(function (p) {
        flat.push({ src: resolveSrc(p), caption: a.title + (fmtMeta(a) ? '  ·  ' + fmtMeta(a) : '') });
      });
      var meta = fmtMeta(a);
      return '' +
        '<article class="album" id="year-' + a.year + '">' +
          '<div class="photo-card" data-index="' + startIndex + '">' +
            '<img src="' + resolveSrc(a.cover) + '" alt="' + a.title + '" loading="lazy" />' +
            (photos.length > 1 ? '<span class="count">' + photos.length + ' 张</span>' : '') +
          '</div>' +
          '<div class="node"></div>' +
          '<div class="album-info">' +
            '<h3 class="album-year">' + a.year + '</h3>' +
            '<p class="album-title">' + (a.title || (a.year + ' 年全家福')) + '</p>' +
            (meta ? '<p class="album-meta">' + meta + '</p>' : '') +
            (a.note ? '<div class="album-note"><span class="note-label">备注说明</span>' + a.note.replace(/</g,'&lt;').replace(/\n/g,'<br/>') + '</div>' : '') +
          '</div>' +
        '</article>';
    }).join('');
    listEl.innerHTML = html;
    state.flat = flat;

    // 照片点击 → 灯箱
    Array.prototype.forEach.call(document.querySelectorAll('.photo-card'), function (card) {
      card.addEventListener('click', function () { openLightbox(parseInt(card.dataset.index, 10)); });
    });

    // 年份高亮
    var links = strip.querySelectorAll('a');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            Array.prototype.forEach.call(links, function (l) {
              l.classList.toggle('active', l.dataset.year === e.target.id.replace('year-', ''));
            });
          }
        });
      }, { rootMargin: '-30% 0px -60% 0px' });
      Array.prototype.forEach.call(document.querySelectorAll('.album'), function (el) { io.observe(el); });
    }
  }

  function openLightbox(i) {
    if (!state.flat.length) return;
    state.index = i;
    document.getElementById('lightbox').classList.add('open');
    document.body.style.overflow = 'hidden';
    show();
  }
  function closeLightbox() {
    document.getElementById('lightbox').classList.remove('open');
    document.body.style.overflow = '';
  }
  function show() {
    var item = state.flat[state.index];
    document.getElementById('lbImg').src = item.src;
    document.getElementById('lbCap').textContent = item.caption;
  }
  function step(d) {
    state.index = (state.index + d + state.flat.length) % state.flat.length;
    show();
  }

  document.addEventListener('DOMContentLoaded', function () {
    fetch('data/albums.json?t=' + Date.now())
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) { state.albums = data; render(); })
      .catch(function (e) {
        document.getElementById('albumList').innerHTML = '<p class="loading">相册加载失败：' + e.message + '</p>';
      });

    document.getElementById('lbClose').addEventListener('click', closeLightbox);
    document.getElementById('lbPrev').addEventListener('click', function () { step(-1); });
    document.getElementById('lbNext').addEventListener('click', function () { step(1); });
    document.getElementById('lightbox').addEventListener('click', function (e) {
      if (e.target.id === 'lightbox') closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (!document.getElementById('lightbox').classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  });
})();
