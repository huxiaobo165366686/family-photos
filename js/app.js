/* 照片为主 */
(function(){
  'use strict';
  var TOKEN_KEY='family_album_token', API='https://api.github.com';
  var state={data:null,flat:[],index:0};
  function $(s){return document.querySelector(s)}
  function esc(s){return String(s==null?'':s).replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function pad(n){return n<10?'0'+n:''+n}
  function cfg(){return window.SITE_CONFIG||{}}
  function token(){return (localStorage.getItem(TOKEN_KEY)||'').trim()}
  function resolveSrc(p){return (window.__INLINE_PHOTOS||{})[p]||p}
  function fmtStamp(s){var m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);return m?(m[1]+'.'+m[2]+'.'+m[3]+' '+m[4]+':'+m[5]+':'+m[6]):esc(s||'')}
  function ageAt(b,p){if(!b||!p)return null;var a=String(b).split('-'),d=String(p).split('-');if(a.length<3||d.length<3)return null;var n=(+d[0])-(+a[0]);if((+d[1])<(+a[1])||((+d[1])===(+a[1])&&(+d[2])<(+a[2])))n--;return n}

  function clock(){
    function tick(){var d=new Date();document.getElementById('spClock').textContent=d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())}
    tick();setInterval(tick,1000);
  }
  function compactInfo(data){
    var years=data.albums.map(function(a){return a.year});
    var photos=data.albums.reduce(function(n,a){return n+(a.photos?a.photos.length:1)},0);
    document.getElementById('spYears').textContent=Math.max.apply(null,years)-Math.min.apply(null,years);
    document.getElementById('spPhotos').textContent=photos;
    // 家庭：小小一行
    var today=new Date().getFullYear();
    document.getElementById('family').innerHTML=(data.members||[]).map(function(m){
      var g=ageAt(m.birthDate,today+'-12-31');if(g==null)g=today-m.birthYear;
      return '<span>'+esc(m.name)+' <b>'+g+'</b>岁</span>';
    }).join('');
    // 年份刻度
    var seen={},u=[];
    data.albums.slice().sort(function(a,b){return a.year-b.year}).forEach(function(a){if(!seen[a.year]){seen[a.year]=1;u.push(a.year)}});
    document.getElementById('ticks').innerHTML=u.map(function(y){return '<a class="tick" href="#y'+y+'">'+y+'</a>'}).join('');
  }

  function render(){
    var data=state.data;
    document.getElementById('introSub').textContent=data.subtitle||'';
    document.title=(data.siteTitle||'我们的时间')+' · '+(data.familyName||'');
    compactInfo(data);
    var list=data.albums.slice().sort(function(a,b){return (b.datetime||b.year+'').localeCompare(a.datetime||a.year+'')});
    if(state.filter&&state.filter!=='all')list=list.filter(function(a){return (a.type||'annual')===state.filter});
    var flat=[],mem=data.members||[];
    document.getElementById('gallery').innerHTML=list.map(function(a){
      var photos=a.photos&&a.photos.length?a.photos:[a.cover];
      var caps=a.captions||[],start=flat.length;
      photos.forEach(function(p){flat.push({src:resolveSrc(p),year:a.year,text:(a.title||'')+(a.note?'　'+a.note:'')})});
      var photoDate=(a.datetime||'').slice(0,10);
      var ages=mem.map(function(m){var g=ageAt(m.birthDate,photoDate);if(g==null)g=a.year-m.birthYear;return '<b>'+g+'岁</b> '+esc(m.name)}).join('　·　');
      return '<article class="item" id="y'+a.year+'">'+
        '<div class="photo" data-index="'+start+'"><img src="'+resolveSrc(a.cover)+'" alt="'+esc(a.title||'')+'" loading="lazy" />'+
        (photos.length>1?'<span class="badge">'+photos.length+' 张</span>':'')+'</div>'+
        '<div class="cap">'+
          '<div class="cap-top"><span class="cap-year">'+a.year+'</span>'+
            '<span class="cap-tag">'+esc(a.tag||'合影')+'</span>'+
            (a.datetime?'<span class="cap-date">'+fmtStamp(a.datetime)+'</span>':'')+
            (a.place?'<span class="cap-place">'+esc(a.place)+'</span>':'')+'</div>'+
          (ages?'<div class="cap-ages">'+ages+'</div>':'')+
          '<div class="cap-fields">'+
            '<input class="cap-in'+((caps[0]||'')?' filled':'')+'" data-id="'+esc(a.id||a.year)+'" data-i="0" type="text" value="'+esc(caps[0]||'')+'" placeholder="这张照片说明（可不填）" />'+
            '<textarea class="yn-in'+((a.note||'')?' filled':'')+'" data-id="'+esc(a.id||a.year)+'" placeholder="这一年的备注（可不填）">'+esc(a.note||'')+'</textarea>'+
          '</div><span class="field-state"></span>'+
        '</div></article>';
    }).join('');
    state.flat=flat;
    Array.prototype.forEach.call(document.querySelectorAll('.photo'),function(el){el.addEventListener('click',function(){open(parseInt(el.dataset.index,10))})});
    Array.prototype.forEach.call(document.querySelectorAll('.cap-in'),function(inp){bindAutoSave(inp,function(v){
      var shot=inp,id=inp.dataset.id,i=parseInt(inp.dataset.i,10);
      return writeAlbum(id,'更新照片说明',function(a){if(!a.captions)a.captions=[];while(a.captions.length<=i)a.captions.push('');a.captions[i]=v}).then(function(){sync(id,function(a){if(!a.captions)a.captions=[];a.captions[i]=v})});
    })});
    Array.prototype.forEach.call(document.querySelectorAll('.yn-in'),function(inp){bindAutoSave(inp,function(v){
      var id=inp.dataset.id;
      return writeAlbum(id,'更新年度备注',function(a){a.note=v}).then(function(){sync(id,function(a){a.note=v})});
    })});
  }
  function sync(id,fn){state.data.albums.forEach(function(a){if(String(a.id||a.year)===String(id))fn(a)})}

  function b64(s){return btoa(unescape(encodeURIComponent(s)))}
  function ghApi(path,opt){opt=opt||{};opt.headers=opt.headers||{};opt.headers['Authorization']='Bearer '+token();opt.headers['Accept']='application/vnd.github+json';if(opt.body&&typeof opt.body==='object'){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(opt.body)}return fetch(API+path,opt).then(function(r){if(!r.ok)return r.text().then(function(t){var m='';try{m=JSON.parse(t).message||''}catch(e){m=t.slice(0,100)}throw new Error(r.status+' '+m)});return r.json()})}
  function repoBase(){return '/repos/'+cfg().owner+'/'+cfg().repo}
  function writeAlbum(id,message,mutate){
    if(!token()){var t=window.prompt('请先输入 GitHub 令牌（用于保存说明）：');if(t)localStorage.setItem(TOKEN_KEY,t.trim());else return Promise.reject(new Error('未设置令牌'))}
    return ghApi(repoBase()+'/contents/data/albums.json?ref='+(cfg().branch||'main')).then(function(f){
      var d=JSON.parse(decodeURIComponent(escape(atob(f.content.replace(/\s/g,'')))));var a=null;
      d.albums.forEach(function(x){if(String(x.id||x.year)===String(id))a=x});if(!a)throw new Error('未找到记录');mutate(a);
      return ghApi(repoBase()+'/contents/data/albums.json',{method:'PUT',body:{message:message,content:b64(JSON.stringify(d,null,2)),sha:f.sha,branch:cfg().branch||'main'}});
    });
  }
  function setState(inp,text,err){var s=inp.closest('.cap').querySelector('.field-state');if(!s)return;s.textContent=text||'';s.className='field-state'+(err?' err':'');if(text&&!err)setTimeout(function(){s.textContent=''},1800)}
  function fitArea(inp){if(inp.tagName==='TEXTAREA'&&inp.classList.contains('filled')){inp.style.height='auto';inp.style.height=inp.scrollHeight+'px'}}
  function bindAutoSave(inp,saver){var orig=inp.value,timer=null;fitArea(inp);
    function commit(){clearTimeout(timer);var v=inp.value.trim();if(v===orig)return;setState(inp,'保存中…');saver(v).then(function(){
      orig=v;setState(inp,'已保存 ✓');
      if(v)inp.classList.add('filled');else inp.classList.remove('filled');
      fitArea(inp);
    }).catch(function(e){setState(inp,'失败：'+e.message,true)})}
    inp.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(commit,900);if(inp.tagName==='TEXTAREA'&&inp.classList.contains('filled')){inp.style.height='auto';inp.style.height=inp.scrollHeight+'px'}});
    inp.addEventListener('blur',commit);
  }

  function open(i){if(!state.flat.length)return;state.index=i;document.getElementById('lightbox').classList.add('open');document.body.style.overflow='hidden';show()}
  function close(){document.getElementById('lightbox').classList.remove('open');document.body.style.overflow=''}
  function show(){var it=state.flat[state.index];document.getElementById('lbImg').src=it.src;document.getElementById('lbYear').textContent=it.year;document.getElementById('lbText').textContent=it.text;document.getElementById('lbCount').textContent=(state.index+1)+' / '+state.flat.length}
  function step(d){state.index=(state.index+d+state.flat.length)%state.flat.length;show()}

  document.addEventListener('DOMContentLoaded',function(){
    clock();
    Array.prototype.forEach.call(document.querySelectorAll('.f'),function(b){b.addEventListener('click',function(){
      Array.prototype.forEach.call(document.querySelectorAll('.f'),function(x){x.classList.remove('active')});b.classList.add('active');state.filter=b.dataset.f;render();
    })});
    fetch('data/albums.json?t='+Date.now()).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(function(d){state.data=d;render()}).catch(function(e){document.getElementById('gallery').innerHTML='<p style="text-align:center;padding:60px">加载失败：'+e.message+'</p>'});
    document.getElementById('lbClose').addEventListener('click',close);
    document.getElementById('lbPrev').addEventListener('click',function(){step(-1)});
    document.getElementById('lbNext').addEventListener('click',function(){step(1)});
    document.getElementById('lightbox').addEventListener('click',function(e){if(e.target.id==='lightbox')close()});
    document.addEventListener('keydown',function(e){if(!document.getElementById('lightbox').classList.contains('open'))return;if(e.key==='Escape')close();if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
  });
})();
