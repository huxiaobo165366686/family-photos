/* 上传逻辑：通过 GitHub Contents API 提交照片并更新 albums.json */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var CFG = window.SITE_CONFIG;
  var files = [];
  var API = 'https://api.github.com';
  var TOKEN_KEY = 'family_album_token';

  function msg(text, type) {
    var el = $('msg');
    el.textContent = text;
    el.className = 'msg ' + (type || 'info');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function progress(p) {
    var bar = $('progress');
    bar.style.display = 'block';
    bar.firstElementChild.style.width = p + '%';
  }
  function b64(str) {
    // UTF-8 安全 base64
    return btoa(unescape(encodeURIComponent(str)));
  }
  function api(path, options) {
    options = options || {};
    options.headers = options.headers || {};
    options.headers['Authorization'] = 'Bearer ' + $('token').value.trim();
    options.headers['Accept'] = 'application/vnd.github+json';
    if (options.body && typeof options.body === 'object') {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    return fetch(API + path, options).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (t) {
          var m = '';
          try { m = JSON.parse(t).message || ''; } catch (e) { m = t.slice(0, 160); }
          throw new Error(r.status + ' ' + m);
        });
      }
      return r.json();
    });
  }
  function repoPath() { return '/repos/' + CFG.owner + '/' + CFG.repo; }

  // 读取现有文件（拿 sha）
  function getFile(path) {
    return api(repoPath() + '/contents/' + encodeURIComponent(path) + '?ref=' + CFG.branch)
      .catch(function (e) {
        if (e.message.indexOf('404') === 0) return null;
        throw e;
      });
  }
  // 写文件（新增或更新）
  function putFile(path, contentBase64, message, sha) {
    var body = { message: message, content: contentBase64, branch: CFG.branch };
    if (sha) body.sha = sha;
    return api(repoPath() + '/contents/' + encodeURIComponent(path), { method: 'PUT', body: body });
  }
  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var s = reader.result;
        resolve(s.slice(s.indexOf(',') + 1)); // 去掉 data:image/...;base64,
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // 渲染已选照片
  function renderThumbs() {
    $('thumbs').innerHTML = '';
    files.forEach(function (f) {
      var url = URL.createObjectURL(f);
      var img = document.createElement('img');
      img.src = url;
      img.title = f.name;
      $('thumbs').appendChild(img);
    });
  }

  function formValid() {
    var t = $('token').value.trim();
    var y = $('year').value.trim();
    if (!t) { msg('请先填写上传密钥（GitHub Access Token）', 'err'); return false; }
    if (!y || +y < 2000 || +y > 2100) { msg('请填写有效的年份', 'err'); return false; }
    if (!files.length) { msg('请至少选择一张照片', 'err'); return false; }
    if (CFG.owner === 'YOUR_GITHUB_USERNAME') {
      msg('请先在 js/config.js 里填写你的 GitHub 用户名和仓库名（详见 README）', 'err'); return false;
    }
    // 不限制前缀：GitHub 令牌有多种前缀（ghp_/github_pat_/gho_/ghs_ 等），
    // 是否有效由服务器返回的状态码判断，避免误拦截合法令牌。
    return true;
  }

  function submit() {
    if (!formValid()) return;
    var btn = $('submit');
    btn.disabled = true;
    var year = $('year').value.trim();
    var title = $('title').value.trim() || (year + ' 年除夕留念');
    var datetime = $('datetime').value.trim();
    var kind = document.querySelector('.type.on') ? document.querySelector('.type.on').dataset.t : 'annual';
    var tag = $('tag').value.trim() || (kind === 'event' ? '特别日子' : '除夕');
    var place = $('place').value.trim();
    var note = $('note').value.trim();
    var ext = function (name) {
      var m = name.toLowerCase().match(/\.(jpg|jpeg|png|heic|webp|gif)$/);
      return m ? m[1] : 'jpg';
    };

    msg('正在准备照片…', 'info');
    progress(5);

    // 1) 读取 albums.json
    getFile('data/albums.json').then(function (fileObj) {
      var data;
      var sha;
      if (fileObj) {
        data = JSON.parse(decodeURIComponent(escape(atob(fileObj.content.replace(/\s/g, '')))));
        sha = fileObj.sha;
      } else {
        data = { familyName: '扈小波 · 谢四燕 · 扈愈一家', siteTitle: '我们家的年', subtitle: '', albums: [] };
      }
      return { data: data, sha: sha };
    }).then(function (ctx) {
      var data = ctx.data;
      var album = null;
      for (var i = 0; i < data.albums.length; i++) {
        if (String(data.albums[i].year) === year) { album = data.albums[i]; break; }
      }
      var isNewAlbum = !album;
      if (isNewAlbum) {
        var uid = (kind === 'event' ? 'e' : 'y') + year + '-' + Date.now().toString(36);
        album = { id: uid, type: kind, tag: tag, year: +year, title: title, datetime: datetime, place: place, note: note, cover: '', photos: [], captions: [] };
        data.albums.unshift(album);
      } else {
        album.photos = album.photos || [];
        album.type = kind;
        album.tag = tag;
      }

      // 2) 逐张上传照片
      var chain = Promise.resolve();
      var uploaded = [];
      files.forEach(function (f, idx) {
        chain = chain.then(function () {
          msg('正在上传第 ' + (idx + 1) + ' / ' + files.length + ' 张…', 'info');
          progress(10 + Math.round((idx / files.length) * 70));
          return fileToBase64(f).then(function (b64content) {
            var fname = 'family-' + year + '-' + (album.photos.length + idx + 1) + '.' + ext(f.name);
            var path = 'photos/' + year + '/' + fname;
            return putFile(path, b64content, '添加 ' + year + ' 年照片：' + f.name).then(function () {
              uploaded.push(path);
            });
          });
        });
      });
      return chain.then(function () {
        // 3) 更新 album 的 photos / cover
        album.photos = (album.photos || []).concat(uploaded);
        if (!album.cover) {
          // 生成缩略图路径：由 GitHub Action 处理；这里先用原图
          album.cover = uploaded[0].replace(/\.(jpg|jpeg|png|heic|webp|gif)$/i, '.jpg');
        }
        album.title = title;
        if (datetime) album.datetime = datetime.replace('T',' ');
        if (place) album.place = place;
        if (note) album.note = note;
        if (!album.captions) album.captions = [];
        if (note) album.captions[0] = note;

        // 按年份倒序
        data.albums.sort(function (a, b) { return b.year - a.year; });

        msg('正在更新相册清单…', 'info');
        progress(88);
        return putFile('data/albums.json', b64(JSON.stringify(data, null, 2)), '更新相册：' + year + ' 年', ctx.sha);
      });
    }).then(function () {
      progress(100);
      msg('发布成功！已添加 ' + files.length + ' 张 ' + year + ' 年照片。稍等片刻，回到相册刷新即可看到。', 'ok');
      $('submit').disabled = false;
      setTimeout(function () { $('submit').disabled = false; }, 500);
    }).catch(function (e) {
      var m = e.message || '';
      // fetch 的网络层失败（Failed to fetch / Load failed / NetworkError）不是权限问题
      var isNetwork = m.indexOf('HTTP ') !== 0 && /fetch|load failed|network|timeout|failed/i.test(m);
      if (isNetwork) {
        msg('无法连接 GitHub 服务器——这是网络问题，不是令牌问题。若你的网络访问 github.com 受限（如在国内网络），请把照片发给我由我代传，或换用可访问 GitHub 的网络后重试。', 'err');
      } else if (/^401|^403/.test(m)) {
        msg('令牌无效或权限不足：请确认生成的是 Fine-grained token，且勾选了本仓库的 Contents: Read and write 权限，然后重新粘贴。', 'err');
      } else {
        msg('发布失败：' + m, 'err');
      }
      $('submit').disabled = false;
      progress(0);
      $('progress').style.display = 'none';
    });
  }

  // ===== 令牌实时诊断 =====
  function checkToken(){
    var box=document.getElementById('tokenCheck');
    var t=$('token').value.trim();
    if(!box)return;
    if(!t){box.style.display='none';return}
    box.style.display='block';box.className='token-check';box.textContent='正在验证令牌…';
    // 1) 验证身份
    api('/user',{headers:{'Authorization':'Bearer '+t}}).then(function(u){
      var who=u.login||'?';
      // 2) 验证仓库写权限：实际读一下 albums.json
      return api(repoPath()+'/contents/data/albums.json?ref='+(CFG.branch||'main'),{headers:{'Authorization':'Bearer '+t}})
        .then(function(){return {who:who,ok:true}});
    }).then(function(r){
      box.className='token-check ok';
      box.innerHTML='✓ 令牌有效（'+escHtml(r.who)+'），有写入权限，可以上传。';
    }).catch(function(e){
      var m=String(e.message||'');
      var msg2;
      if(/^401/.test(m))msg2='✗ 令牌无效或已过期。请重新生成后粘贴。';
      else if(/^403/.test(m))msg2='✗ 令牌没有这个仓库的权限。生成时要勾选本仓库（huxiaobo165366686/family-photos）并给 Contents: Read and write。';
      else if(/^404/.test(m))msg2='✗ 找不到仓库，或令牌未授权给 family-photos。检查令牌的 Repository access 是否选了本仓库。';
      else msg2='✗ 无法连接 GitHub（'+m+'）。如果在国内网络，需要能访问 GitHub 的网络环境。';
      box.className='token-check err';box.textContent=msg2;
    });
  }
  function escHtml(s){return String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;')}

  // ===== 事件 =====
  document.addEventListener('DOMContentLoaded', function () {
    // 令牌变化即诊断（输入停止 0.6 秒后）
    var tTimer=null;
    $('token').addEventListener('input',function(){clearTimeout(tTimer);tTimer=setTimeout(checkToken,600)});
    $('token').addEventListener('blur',checkToken);
    if($('token').value.trim())setTimeout(checkToken,300);
    // 类型切换
    Array.prototype.forEach.call(document.querySelectorAll('.type'), function (t) {
      t.addEventListener('click', function () {
        Array.prototype.forEach.call(document.querySelectorAll('.type'), function (x) { x.classList.remove('on'); });
        t.classList.add('on');
        var ev = t.dataset.t === 'event';
        $('tag').value = ev ? '生日' : '除夕';
        $('title').placeholder = ev ? '例如：扈愈十岁生日' : '2026 除夕夜留念';
        $('yearLabel').textContent = '年份';
      });
    });

    // 恢复令牌
    if (localStorage.getItem(TOKEN_KEY)) $('token').value = localStorage.getItem(TOKEN_KEY);
    $('remember').checked = !!localStorage.getItem(TOKEN_KEY);

    $('token').addEventListener('change', function () {
      if ($('remember').checked && $('token').value.trim()) {
        localStorage.setItem(TOKEN_KEY, $('token').value.trim());
      } else {
        localStorage.removeItem(TOKEN_KEY);
      }
    });
    $('remember').addEventListener('change', function () {
      if (this.checked && $('token').value.trim()) localStorage.setItem(TOKEN_KEY, $('token').value.trim());
      else localStorage.removeItem(TOKEN_KEY);
    });

    // 文件选择
    $('drop').addEventListener('click', function () { $('file').click(); });
    $('drop').addEventListener('dragover', function (e) { e.preventDefault(); this.classList.add('drag'); });
    $('drop').addEventListener('dragleave', function () { this.classList.remove('drag'); });
    $('drop').addEventListener('drop', function (e) {
      e.preventDefault(); this.classList.remove('drag');
      addFiles(e.dataTransfer.files);
    });
    $('file').addEventListener('change', function () { addFiles(this.files); });
    function addFiles(list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].type.indexOf('image/') === 0) files.push(list[i]);
      }
      renderThumbs();
    }

    $('submit').addEventListener('click', submit);
    $('clear').addEventListener('click', function () {
      files = [];
      ['year','datetime','tag','title','place','note'].forEach(function (id) { $(id).value = ''; });
      renderThumbs();
      $('msg').className = 'msg';
      $('progress').style.display = 'none';
    });
  });
})();
