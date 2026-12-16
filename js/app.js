/* 我们家的年 — 时光档案（明亮版） */
(function () {
  'use strict';

  var state = { data: null, flat: [], index: 0, filter: 'all' };
  var TOKEN_KEY = 'family_album_token';
  var API = 'https://api.github.com';

  function resolveSrc(p) { return (window.__INLINE_PHOTOS || {})[p] || p; }
  function esc(s) { return String(s == null ? '' : s).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function token() { return (localStorage.getItem(TOKEN_KEY) || '').trim(); }
  function cfg() { return window.SITE_CONFIG || {}; }

  function fmtStamp(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
    return m ? (m[1] + '.' + m[2] + '.' + m[3] + '  ' + m[4] + ':' + m[5] + ':' + m[6]) : esc(s || '');
  }
  function sortKey(a) { return a.datetime || (a.year + '-01-01 00:00:00'); }

  // 实时时钟
  function startClock() {
    function tick() {
      var d = new Date();
      document.getElementById('liveClock').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      document.getElementById('liveDate').textContent = d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
    }
    tick(); setInterval(tick, 1000);
  }

  // 按生日和照片日期精确算周岁
  function ageAt(birthDate, yyyyMMdd) {
    if (!birthDate) return null;
    var b = String(birthDate).split('-');
    if (b.length < 3 || !yyyyMMdd) return null;
    var p = String(yyyyMMdd).split('-');
    if (p.length < 3) return null;
    var age = (+p[0]) - (+b[0]);
    if ((+p[1]) < (+b[1]) || ((+p[1]) === (+b[1]) && (+p[2]) < (+b[2]))) age--;
    return age;
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function renderPeople() {
    var ms = state.data.members || [];
    var today = todayStr();
    document.getElementById('peopleGrid').innerHTML = ms.map(function (m) {
      var age = ageAt(m.birthDate, today);
      if (age == null) age = new Date().getFullYear() - m.birthYear;
      var bd = String(m.birthDate || '').split('-');
      return '<div class="person">' +
        '<div class="person-name">' + esc(m.name) + '</div>' +
        '<div class="person-meta">' + esc(m.relation) + ' <i>·</i> ' + (bd.length === 3 ? bd[0] + '.' + bd[1] + '.' + bd[2] : m.birthYear) + ' 生</div>' +
        '<div class="person-age"><b>' + age + '</b><span>岁</span></div>' +
        '</div>';
    }).join('');
  }

  function renderBoard() {
    var list = state.data.albums.slice().sort(function (a, b) { return sortKey(b).localeCompare(sortKey(a)); });
    var years = list.map(function (a) { return a.year; });
    var first = Math.min.apply(null, years), last = Math.max.apply(null, years);
    var photos = list.reduce(function (n, a) { return n + (a.photos ? a.photos.length : 1); }, 0);
    document.getElementById('firstYear').textContent = first;
    document.getElementById('firstNote').textContent = '年起，一年一张';
    document.getElementById('countMoments').textContent = list.length;
    document.getElementById('countPhotos').textContent = photos;
    document.getElementById('spanYears').textContent = last - first;
    document.getElementById('spanRange').textContent = first + ' — ' + last;
    document.getElementById('footSpan').textContent = first + '–' + last;
    document.getElementById('proDesc').textContent = state.data.subtitle || '';
    document.title = (state.data.siteTitle || '我们家的年') + ' · ' + (state.data.familyName || '');

    // 年份刻度（去重）
    var seen = {}, uniq = [];
    state.data.albums.slice().sort(function (a, b) { return a.year - b.year; }).forEach(function (a) {
      if (!seen[a.year]) { seen[a.year] = 1; uniq.push(a.year); }
    });
    document.getElementById('ticks').innerHTML = uniq.map(function (y, i) {
      return '<a class="tick' + (i === 0 || i === uniq.length - 1 ? ' edge' : '') + '" href="#year-' + y + '"><i></i><span>' + y + '</span></a>';
    }).join('');
  }

  function render() {
    var list = state.data.albums.slice().sort(function (a, b) { return sortKey(b).localeCompare(sortKey(a)); });
    if (state.filter !== 'all') list = list.filter(function (a) { return (a.type || 'annual') === state.filter; });

    var flat = [], mem = state.data.members || [];
    var html = list.map(function (a) {
      var photos = a.photos && a.photos.length ? a.photos : [a.cover];
      var caps = a.captions || [];
      var type = a.type || 'annual';
      var start = flat.length;
      photos.forEach(function (p, i) {
        flat.push({ src: resolveSrc(p), year: a.year,
          cap: (a.title || '') + (a.datetime ? '　' + fmtStamp(a.datetime) : '') });
      });
      var photoDate = (a.datetime || '').slice(0, 10);
      var agesHtml = mem.map(function (m) {
        var age = ageAt(m.birthDate, photoDate);
        if (age == null) age = a.year - m.birthYear;
        return '<div class="age"><b>' + age + '<small>岁</small></b><span>' + esc(m.name) + '</span></div>';
      }).join('');
      var shots = photos.map(function (p, i) {
        var cap = caps[i] != null ? caps[i] : '';
        return '<div class="shot" data-id="' + esc(a.id || a.year) + '" data-i="' + i + '">' +
          '<div class="shot-photo" data-index="' + (start + i) + '">' +
            '<img src="' + resolveSrc(p) + '" alt="' + esc(a.title || '') + '" loading="lazy" />' +
            (photos.length > 1 ? '<span class="badge">' + (i + 1) + '/' + photos.length + '</span>' : '') +
          '</div>' +
          '<div class="cap-view' + (cap ? '' : ' empty') + '" title="点击写说明">' +
            '<span class="cap-text">' + esc(cap) + '</span>' +
            '<span class="cap-pen">✎</span>' +
          '</div>' +
          '<div class="cap-edit">' +
            '<input class="cap-in" type="text" value="' + esc(cap) + '" placeholder="这张照片说明（可不填）" />' +
            '<button class="cap-save" type="button">保存</button>' +
            '<button class="cap-cancel" type="button">取消</button>' +
            '<span class="cap-msg"></span>' +
          '</div>' +
        '</div>';
      }).join('');
      var yearNote = a.note || '';
      return '<article class="node' + (type === 'event' ? ' event' : '') + '" id="year-' + esc(a.id || a.year) + '">' +
          '<span class="node-dot"></span>' +
          '<div class="node-head"><h3 class="node-year">' + a.year + '</h3>' +
            '<span class="kind-tag">' + esc(a.tag || (type === 'event' ? '特别日子' : '除夕')) + '</span></div>' +
          '<div class="node-time">' +
            (a.datetime ? '<span class="stamp">' + fmtStamp(a.datetime) + '</span>' : '') +
            (a.datetime && a.place ? '<span class="sep"></span>' : '') +
            (a.place ? '<span>' + esc(a.place) + '</span>' : '') +
          '</div>' +
          '<h4 class="node-title">' + esc(a.title || (a.year + ' 年全家福')) + '</h4>' +
          '<div class="shots">' + shots + '</div>' +
          '<div class="yearnote' + (yearNote ? '' : ' empty') + '" data-id="' + esc(a.id || a.year) + '" title="点击写备注">' +
            '<div class="yn-view"><span class="yn-text">' + esc(yearNote) + '</span><span class="cap-pen">✎</span></div>' +
            '<div class="yn-edit">' +
              '<textarea class="yn-in" placeholder="这一年的备注（可不填）">' + esc(yearNote) + '</textarea>' +
              '<div class="yn-actions"><button class="yn-save" type="button">保存</button><button class="yn-cancel" type="button">取消</button><span class="cap-msg"></span></div>' +
            '</div>' +
          '</div>' +
          '<div class="ages"><span class="age-label">那年</span>' + agesHtml + '</div>' +
        '</article>';
    }).join('');
    document.getElementById('timeline').innerHTML = html;
    state.flat = flat;

    Array.prototype.forEach.call(document.querySelectorAll('.shot-photo'), function (el) {
      el.addEventListener('click', function () { open(parseInt(el.dataset.index, 10)); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.cap-view'), function (v) {
      v.addEventListener('click', function () {
        var shot = v.parentNode;
        shot.classList.add('editing');
        shot.querySelector('.cap-in').focus();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.cap-cancel'), function (btn) {
      btn.addEventListener('click', function () { btn.closest('.shot').classList.remove('editing'); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.cap-save'), function (btn) {
      btn.addEventListener('click', function () { saveCaption(btn); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.cap-in'), function (inp) {
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') saveCaption(inp.parentNode.querySelector('.cap-save')); });
    });
    // 年度备注
    Array.prototype.forEach.call(document.querySelectorAll('.yn-view'), function (v) {
      v.addEventListener('click', function () {
        var box = v.parentNode; box.classList.add('editing'); box.querySelector('.yn-in').focus();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.yn-cancel'), function (btn) {
      btn.addEventListener('click', function () { btn.closest('.yearnote').classList.remove('editing'); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.yn-save'), function (btn) {
      btn.addEventListener('click', function () { saveYearNote(btn); });
    });
  }

  /* ---------- 保存照片说明到 GitHub ---------- */
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function ghApi(path, opt) {
    opt = opt || {};
    opt.headers = opt.headers || {};
    opt.headers['Authorization'] = 'Bearer ' + token();
    opt.headers['Accept'] = 'application/vnd.github+json';
    if (opt.body && typeof opt.body === 'object') {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(opt.body);
    }
    return fetch(API + path, opt).then(function (r) {
      if (!r.ok) return r.text().then(function (t) {
        var m = ''; try { m = JSON.parse(t).message || ''; } catch (e) { m = t.slice(0, 120); }
        throw new Error(r.status + ' ' + m);
      });
      return r.json();
    });
  }
  function repoBase() { return '/repos/' + cfg().owner + '/' + cfg().repo; }

  function saveCaption(btn) {
    var shot = btn.closest('.shot');
    var id = shot.dataset.id, idx = parseInt(shot.dataset.i, 10);
    var text = shot.querySelector('.cap-in').value.trim();
    var msg = shot.querySelector('.cap-msg');
    var tk = token();
    if (!tk) { openKey(); msg.textContent = '请先填密钥'; msg.className = 'cap-msg err'; return; }
    if (cfg().owner === 'YOUR_GITHUB_USERNAME') { msg.textContent = '配置错误'; msg.className = 'cap-msg err'; return; }

    btn.disabled = true; msg.textContent = '保存中…'; msg.className = 'cap-msg';
    var path = 'data/albums.json';
    ghApi(repoBase() + '/contents/' + path + '?ref=' + (cfg().branch || 'main'))
      .then(function (fileObj) {
        var data = JSON.parse(decodeURIComponent(escape(atob(fileObj.content.replace(/\s/g, '')))));
        var found = null;
        data.albums.forEach(function (a) { if (String(a.id || a.year) === String(id)) found = a; });
        if (!found) throw new Error('没找到这张照片所属的相册');
        if (!found.captions) found.captions = (found.photos || []).map(function () { return ''; });
        while (found.captions.length <= idx) found.captions.push('');
        found.captions[idx] = text;
        return ghApi(repoBase() + '/contents/' + path, {
          method: 'PUT',
          body: { message: '更新照片说明：' + id + ' #' + (idx + 1),
                  content: b64(JSON.stringify(data, null, 2)),
                  sha: fileObj.sha, branch: cfg().branch || 'main' }
        });
      })
      .then(function () {
        // 更新可见文字并退出编辑
        var view = shot.querySelector('.cap-view');
        view.querySelector('.cap-text').textContent = text;
        view.classList.toggle('empty', !text);
        shot.classList.remove('editing');
        // 同步到本地数据
        state.data.albums.forEach(function (a) {
          if (String(a.id || a.year) === String(id)) {
            if (!a.captions) a.captions = [];
            while (a.captions.length <= idx) a.captions.push('');
            a.captions[idx] = text;
          }
        });
        setTimeout(function () { msg.textContent = ''; }, 2500);
      })
      .catch(function (e) {
        msg.textContent = '失败：' + e.message; msg.className = 'cap-msg err';
      })
      .finally(function () { btn.disabled = false; });
  }

  // 读取 albums.json，交给 mutate 修改后写回
  function writeAlbum(id, message, mutate) {
    var path = 'data/albums.json';
    return ghApi(repoBase() + '/contents/' + path + '?ref=' + (cfg().branch || 'main'))
      .then(function (fileObj) {
        var data = JSON.parse(decodeURIComponent(escape(atob(fileObj.content.replace(/\s/g, '')))));
        var found = null;
        data.albums.forEach(function (a) { if (String(a.id || a.year) === String(id)) found = a; });
        if (!found) throw new Error('没找到对应记录');
        mutate(found);
        return ghApi(repoBase() + '/contents/' + path, {
          method: 'PUT',
          body: { message: message, content: b64(JSON.stringify(data, null, 2)),
                  sha: fileObj.sha, branch: cfg().branch || 'main' }
        });
      });
  }

  function saveYearNote(btn) {
    var box = btn.closest('.yearnote');
    var id = box.dataset.id;
    var text = box.querySelector('.yn-in').value.trim();
    var msg = box.querySelector('.cap-msg');
    if (!token()) { openKey(); msg.textContent = '请先填密钥'; msg.className = 'cap-msg err'; return; }
    btn.disabled = true; msg.textContent = '保存中…'; msg.className = 'cap-msg';
    writeAlbum(id, '更新年度备注：' + id, function (a) { a.note = text; })
      .then(function () {
        var view = box.querySelector('.yn-view');
        view.querySelector('.yn-text').textContent = text;
        box.classList.toggle('empty', !text);
        box.classList.remove('editing');
        state.data.albums.forEach(function (a) { if (String(a.id || a.year) === String(id)) a.note = text; });
        setTimeout(function () { msg.textContent = ''; }, 2500);
      })
      .catch(function (e) { msg.textContent = '失败：' + e.message; msg.className = 'cap-msg err'; })
      .finally(function () { btn.disabled = false; });
  }

  /* ---------- 灯箱 ---------- */
  function open(i) { if (!state.flat.length) return; state.index = i;
    document.getElementById('lightbox').classList.add('open'); document.body.style.overflow = 'hidden'; show(); }
  function close() { document.getElementById('lightbox').classList.remove('open'); document.body.style.overflow = ''; }
  function show() { var it = state.flat[state.index];
    document.getElementById('lbImg').src = it.src;
    document.getElementById('lbYear').textContent = it.year;
    document.getElementById('lbCap').textContent = it.cap;
    document.getElementById('lbCount').textContent = (state.index + 1) + ' / ' + state.flat.length; }
  function step(d) { state.index = (state.index + d + state.flat.length) % state.flat.length; show(); }

  /* ---------- 密钥弹窗 ---------- */
  function openKey() {
    document.getElementById('keyInput').value = token();
    document.getElementById('keyModal').classList.add('open');
  }
  function closeKey() { document.getElementById('keyModal').classList.remove('open'); }

  document.addEventListener('DOMContentLoaded', function () {
    startClock();
    var kb = document.getElementById('keyBtn');
    if (token()) kb.classList.add('set'), kb.textContent = '密钥 ✓';

    document.getElementById('keyBtn').addEventListener('click', openKey);
    document.getElementById('keyCancel').addEventListener('click', closeKey);
    document.getElementById('keyModal').addEventListener('click', function (e) { if (e.target.id === 'keyModal') closeKey(); });
    document.getElementById('keySave').addEventListener('click', function () {
      var v = document.getElementById('keyInput').value.trim();
      if (v) localStorage.setItem(TOKEN_KEY, v); else localStorage.removeItem(TOKEN_KEY);
      kb.classList.toggle('set', !!v); kb.textContent = v ? '密钥 ✓' : '密钥';
      closeKey();
    });

    Array.prototype.forEach.call(document.querySelectorAll('.f'), function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(document.querySelectorAll('.f'), function (x) { x.classList.remove('active'); });
        b.classList.add('active'); state.filter = b.dataset.f; render();
      });
    });

    fetch('data/albums.json?t=' + Date.now())
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) { state.data = data; renderPeople(); renderBoard(); render(); })
      .catch(function (e) { document.getElementById('timeline').innerHTML = '<p class="loading">时间轴加载失败：' + e.message + '</p>'; });

    document.getElementById('lbClose').addEventListener('click', close);
    document.getElementById('lbPrev').addEventListener('click', function () { step(-1); });
    document.getElementById('lbNext').addEventListener('click', function () { step(1); });
    document.getElementById('lightbox').addEventListener('click', function (e) { if (e.target.id === 'lightbox') close(); });
    document.addEventListener('keydown', function (e) {
      if (document.getElementById('lightbox').classList.contains('open')) {
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
      } else if (e.key === 'Escape') closeKey();
    });
  });
})();
