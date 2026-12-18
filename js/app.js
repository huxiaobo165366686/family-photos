/* 照片为主 */
(function(){
  'use strict';
  var TOKEN_KEY='family_album_token', API='https://api.github.com';
  var state={data:null,flat:[],index:0,filter:'all',person:'',tag:'',growIdx:0,growTimer:null,growMode:'play',messages:[]};
  function $(s){return document.querySelector(s)}
  function esc(s){return String(s==null?'':s).replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function pad(n){return n<10?'0'+n:''+n}
  function cfg(){var c=window.SITE_CONFIG||{};return (c.owner&&c.owner!=='YOUR_GITHUB_USERNAME')?c:{owner:'huxiaobo165366686',repo:'family-photos',branch:'main'}}
  function nowClock(){
    var els=[document.getElementById('spClock'),document.getElementById('nowClock')].filter(Boolean);
    if(!els.length)return;
    function tick(){
      var d=new Date(),s=d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
      els.forEach(function(e){e.textContent=s});
    }
    tick();setInterval(tick,1000);
  }
  function token(){return (localStorage.getItem(TOKEN_KEY)||'').trim()}
  function resolveSrc(p){return (window.__INLINE_PHOTOS||{})[p]||p}
  function fmtStamp(s){var m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);return m?(m[1]+'.'+m[2]+'.'+m[3]+' '+m[4]+':'+m[5]+':'+m[6]):esc(s||'')}
  function ageAt(b,p){if(!b||!p)return null;var a=String(b).split('-'),d=String(p).split('-');if(a.length<3||d.length<3)return null;var n=(+d[0])-(+a[0]);if((+d[1])<(+a[1])||((+d[1])===(+a[1])&&(+d[2])<(+a[2])))n--;return n}

  function compactInfo(data){
    var years=data.albums.map(function(a){return a.year});
    var photos=data.albums.reduce(function(n,a){return n+(a.photos?a.photos.length:1)},0);
    document.getElementById('spYears').textContent=Math.max.apply(null,years)-Math.min.apply(null,years);
    document.getElementById('spPhotos').textContent=photos;
    // 家庭：小小一行
    // 年份刻度
    var seen={},u=[];
    data.albums.slice().sort(function(a,b){return a.year-b.year}).forEach(function(a){if(!seen[a.year]){seen[a.year]=1;u.push(a.year)}});
    document.getElementById('ticks').innerHTML=u.map(function(y){return '<a class="tick" href="#y'+y+'">'+y+'</a>'}).join('');
    // 人物 / 标签下拉
    var ps=document.getElementById('personFilter'),ts=document.getElementById('tagFilter');
    var curP=ps.value,curT=ts.value;
    ps.innerHTML='<option value="">全部人物</option>'+(data.members||[]).map(function(m){return '<option value="'+esc(m.name)+'">'+esc(m.name)+'</option>'}).join('');
    var tags={};(data.albums||[]).forEach(function(a){if(a.tag)tags[a.tag]=1});
    ts.innerHTML='<option value="">全部标签</option>'+Object.keys(tags).map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'</option>'}).join('');
    ps.value=curP||'';ts.value=curT||'';
    renderToday();
  }
  function renderToday(){
    var d=new Date(),md=pad(d.getMonth()+1)+'-'+pad(d.getDate());
    var hit=null;
    state.data.albums.forEach(function(a){var m=String(a.datetime||'').match(/^\d{4}-(\d{2})-(\d{2})/);if(m&&m[1]+'-'+m[2]===md)hit=a});
    var box=document.getElementById('todayBox');
    if(!hit){box.style.display='none';return}
    box.style.display='';
    document.getElementById('todayText').textContent=hit.year+' 年的今天 · '+esc(hit.title||'')+(hit.note?'　'+esc(hit.note):'');
    document.getElementById('todayImg').src=resolveSrc(hit.cover);
    document.getElementById('todayImg').onclick=function(){var idx=-1;state.flat.forEach(function(it,i){if(it.src===resolveSrc(hit.cover))idx=i});if(idx>=0)open(idx)};
  }

  function render(){
    var data=state.data;
    document.getElementById('introSub').textContent=data.subtitle||'';
    document.title=data.siteTitle||'我们的时间';
    compactInfo(data);
    var list=data.albums.slice().sort(function(a,b){return (b.datetime||b.year+'').localeCompare(a.datetime||a.year+'')});
    if(state.filter&&state.filter!=='all')list=list.filter(function(a){return (a.type||'annual')===state.filter});
    if(state.person)list=list.filter(function(){return true}); // 所有照片都含全家人
    if(state.tag)list=list.filter(function(a){return (a.tag||'')===state.tag});
    var flat=[],mem=data.members||[];
    document.getElementById('gallery').innerHTML=list.map(function(a){
      var photos=a.photos&&a.photos.length?a.photos:[a.cover];
      var caps=a.captions||[],start=flat.length;
      photos.forEach(function(p){flat.push({src:resolveSrc(p),year:a.year,text:(a.title||'')+(a.note?'　'+a.note:'')})});
      var photoDate=(a.datetime||'').slice(0,10);
      var ages=mem.map(function(m){var g=ageAt(m.birthDate,photoDate);if(g==null)g=a.year-m.birthYear;if(g<0)return null;return '<b>'+g+'岁</b> '+esc(m.name)}).filter(Boolean).join('　·　');
      return '<article class="item card" id="y'+a.year+'">'+
        '<div class="card-head">'+
          '<span class="cap-year">'+a.year+'</span>'+
          '<span class="cap-tag">'+esc(a.tag||'合影')+'</span>'+
          '<span class="card-title">'+esc(a.title||'')+'</span>'+
        '</div>'+
        '<div class="photo" data-index="'+start+'"><img src="'+resolveSrc(a.cover)+'" alt="'+esc(a.title||'')+'" loading="lazy" />'+
        (photos.length>1?'<span class="badge">'+photos.length+' 张</span>':'')+'</div>'+
        '<div class="cap">'+
          '<div class="cap-top">'+
            (a.datetime?'<span class="cap-date">'+fmtStamp(a.datetime)+'</span>':'')+
            (a.place?'<span class="cap-place">'+esc(a.place)+'</span>':'')+
            (ages?'<span class="cap-ages">'+ages+'</span>':'')+
          '</div>'+
          '<div class="cap-fields">'+
            '<input class="cap-in'+((a.note||caps[0])?' filled':'')+'" data-id="'+esc(a.id||a.year)+'" data-i="0" type="text" value="'+esc(a.note||caps[0]||'')+'" placeholder="写点说明（可不填）" />'+
          '</div><span class="field-state"></span>'+
        '</div></article>';
    }).join('');
    state.flat=flat;
    // 年份高亮：滚动时点亮当前年份，并滚动到可视
    var ticks=document.querySelectorAll('.tick'),cards=document.querySelectorAll('.item');
    function markYear(){
      var cur=null,min=9999;
      Array.prototype.forEach.call(cards,function(c){
        var r=c.getBoundingClientRect();
        if(r.bottom<80)return;
        var d=Math.abs(r.top-100);
        if(d<min){min=d;cur=c.id.replace('y','')}
      });
      if(!cur&&cards.length)cur=cards[0].id.replace('year-','');
      Array.prototype.forEach.call(ticks,function(t){t.classList.toggle('on',t.dataset.year===cur)});
    }
    Array.prototype.forEach.call(ticks,function(t){t.dataset.year=t.getAttribute('href').replace('#y','')});
    markYear();
    if(!state._spy){state._spy=true;window.addEventListener('scroll',function(){var t=document.querySelectorAll('.tick');if(t.length)markYear()},{passive:true})}
    Array.prototype.forEach.call(document.querySelectorAll('.photo'),function(el){el.addEventListener('click',function(){open(parseInt(el.dataset.index,10))})});
    Array.prototype.forEach.call(document.querySelectorAll('.cap-in'),function(inp){bindAutoSave(inp,function(v){
      var id=inp.dataset.id,i=parseInt(inp.dataset.i,10);
      return writeAlbum(id,'更新照片说明',function(a){
        a.note=v;
        if(!a.captions)a.captions=[];
        while(a.captions.length<=i)a.captions.push('');
        a.captions[i]=v;
      }).then(function(){sync(id,function(a){a.note=v;if(!a.captions)a.captions=[];while(a.captions.length<=i)a.captions.push('');a.captions[i]=v})});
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

  /* ========== 留言板：只追加，不覆盖 ========== */
  function fmtNow(){var d=new Date();return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
  function renderBoard(){
    var list=document.getElementById('boardList');if(!list)return;
    var msgs=state.messages.slice().sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))});
    if(!msgs.length){list.innerHTML='<p style="font-size:12px;color:var(--ink-3)">还没有留言。写下第一条吧。</p>';return}
    list.innerHTML=msgs.map(function(m){
      var photo='';
      if(m.level==='photo'&&m.photo){
        photo='<div class="m-photo" data-src="'+esc(m.photo)+'">📷 '+esc(m.photoLabel||'一张照片')+' · 点击查看</div>';
      }
      return '<div class="msg-item">'+
        '<div class="m-meta"><b>'+esc(m.author||'家人')+'</b> · '+esc(m.date||'')+
          '<span class="m-tag">'+(m.level==='photo'?'照片':'相册')+'</span></div>'+
        photo+
        '<div class="m-text">'+esc(m.text||'')+'</div></div>';
    }).join('');
    Array.prototype.forEach.call(list.querySelectorAll('.m-photo'),function(el){el.addEventListener('click',function(){
      var src=el.dataset.src;
      var idx=-1;state.flat.forEach(function(it,i){if(it.src===src)idx=i});
      if(idx>=0)open(idx);
    })});
  }
  function addMessage(level,photoIdx,authorId,textId,stateId){
    var author=$(authorId).value.trim(),text=$(textId).value.trim(),st=$(stateId);
    if(!text){st.textContent='写点内容再提交';st.className='field-state err';return}
    if(!token()){var t=window.prompt('写留言需要 GitHub 令牌，请输入：');if(t)localStorage.setItem(TOKEN_KEY,t.trim());else{st.textContent='未设置令牌';st.className='field-state err';return}}
    st.textContent='保存中…';st.className='field-state';
    var entry={id:'m'+Date.now(),level:level,author:author||'家人',date:fmtNow(),text:text};
    if(level==='photo'&&photoIdx!=null&&state.flat[photoIdx]){
      entry.photo=state.flat[photoIdx].src;entry.photoLabel=state.flat[photoIdx].year+' 年的照片';
    }
    writeMessages(entry).then(function(){
      state.messages.push(entry);renderBoard();
      $(textId).value='';st.textContent='已保存 ✓';st.className='field-state';
      setTimeout(function(){st.textContent=''},2000);
      if(level==='photo')document.getElementById('lbMsgForm').style.display='none';
    }).catch(function(e){st.textContent='失败：'+e.message;st.className='field-state err'});
  }
  function writeMessages(entry){
    return ghApi(repoBase()+'/contents/data/messages.json?ref='+(cfg().branch||'main')).then(function(f){
      var d=JSON.parse(decodeURIComponent(escape(atob(f.content.replace(/\s/g,'')))));
      if(!d.messages)d.messages=[];
      d.messages.push(entry); // 只追加，不改旧的
      return ghApi(repoBase()+'/contents/data/messages.json',{method:'PUT',body:{
        message:'追加留言：'+(entry.author||'家人'),content:b64(JSON.stringify(d,null,2)),sha:f.sha,branch:cfg().branch||'main'
      }});
    });
  }
  /* 回看提示：每年随机翻一张老照片 */
  function initReviewTip(){
    var box=document.getElementById('reviewTip');if(!box||!state.flat.length)return;
    var d=new Date(),key='review_'+d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate());
    var cached=localStorage.getItem(key);
    var old=state.flat.filter(function(it){return /^20(0|1)\d/.test(String(it.year))});
    if(!old.length)old=state.flat.slice(0,Math.max(0,state.flat.length-2));
    if(!old.length)return;
    var pick=cached!=null?(+cached%old.length):Math.floor(Math.random()*old.length);
    if(cached==null)localStorage.setItem(key,String(pick));
    var it=old[pick];
    document.getElementById('rtImg').src=it.src;
    document.getElementById('rtText').textContent='翻到 '+it.year+' 年的一张老照片。现在的你，看到它想到什么？写一句吧。';
    box.style.display='';
    document.getElementById('rtGo').onclick=function(){box.style.display='none';open(state.flat.indexOf(it));document.getElementById('photoMsgBtn').click()};
  }

  document.addEventListener('DOMContentLoaded',function(){
    nowClock();
    Array.prototype.forEach.call(document.querySelectorAll('.f'),function(b){b.addEventListener('click',function(){
      Array.prototype.forEach.call(document.querySelectorAll('.f'),function(x){x.classList.remove('active')});b.classList.add('active');state.filter=b.dataset.f;render();
    })});
    Promise.all([
      fetch('data/albums.json?t='+Date.now()).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}),
      fetch('data/messages.json?t='+Date.now()).then(function(r){return r.ok?r.json():{messages:[]}})
    ]).then(function(res){state.data=res[0];state.messages=(res[1].messages||[]);render();initGrow();renderBoard();initReviewTip()}).catch(function(e){document.getElementById('gallery').innerHTML='<p style="text-align:center;padding:60px">加载失败：'+e.message+'</p>'});
    document.getElementById('personFilter').addEventListener('change',function(){state.person=this.value;render()});
    document.getElementById('tagFilter').addEventListener('change',function(){state.tag=this.value;render()});
    document.getElementById('playBtn').addEventListener('click',togglePlay);
    document.getElementById('modeBtn').addEventListener('click',toggleGrowMode);
    document.getElementById('speakBtn').addEventListener('click',speak);
    document.getElementById('editBtn').addEventListener('click',openEdit);
    document.getElementById('deleteBtn').addEventListener('click',doDelete);
    document.getElementById('edCancel').addEventListener('click',function(){document.getElementById('editModal').classList.remove('open')});
    document.getElementById('edSave').addEventListener('click',saveEdit);
    // 留言板
    document.getElementById('msgDate').value=fmtNow();
    document.getElementById('msgAdd').addEventListener('click',function(){addMessage('album',null,'#msgAuthor','#msgText','#msgState')});
    document.getElementById('photoMsgBtn').addEventListener('click',function(){
      var f=document.getElementById('lbMsgForm');f.style.display=f.style.display==='none'?'block':'none';
      if(f.style.display==='block')document.getElementById('lbMsgAuthor').focus();
    });
    document.getElementById('lbMsgCancel').addEventListener('click',function(){document.getElementById('lbMsgForm').style.display='none'});
    document.getElementById('lbMsgAdd').addEventListener('click',function(){addMessage('photo',state.index,'#lbMsgAuthor','#lbMsgText','#lbMsgState')});
    document.getElementById('lbClose').addEventListener('click',close);
    document.getElementById('lbPrev').addEventListener('click',function(){step(-1)});
    document.getElementById('lbNext').addEventListener('click',function(){step(1)});
    document.getElementById('lightbox').addEventListener('click',function(e){if(e.target.id==='lightbox')close()});
    document.addEventListener('keydown',function(e){if(!document.getElementById('lightbox').classList.contains('open'))return;if(e.key==='Escape')close();if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
  });

  /* ========== 慢慢长大：自动播放 / 并排对比 ========== */
  function initGrow(){state.growIdx=0;drawGrow()}
  // 全部照片（含特别日子）按时间从早到晚，才看得出慢慢长大
  function growItems(){return state.data.albums.slice().sort(function(a,b){return (a.datetime||a.year+'').localeCompare(b.datetime||b.year+'')})}
  function drawGrow(){
    var stage=document.getElementById('growStage'),strip=document.getElementById('growStrip');
    var list=growItems();
    if(!list.length){stage.innerHTML='<p style="font-size:12px;color:var(--ink-3)">暂无年度合影</p>';strip.innerHTML='';return}
    if(state.growMode==='grid'){
      stage.innerHTML='<div class="grow-grid">'+list.map(function(a,i){
        return '<div class="g" data-g="'+i+'"><img src="'+resolveSrc(a.cover)+'" alt="'+esc(a.year)+'" loading="lazy" /><span>'+a.year+'</span></div>';
      }).join('')+'</div>';
      Array.prototype.forEach.call(stage.querySelectorAll('.g'),function(g){g.addEventListener('click',function(){var a=list[+g.dataset.g];showGrowPhoto(a)})});
    }else{
      var a=list[state.growIdx%list.length];
      var mem=state.data.members||[],photoDate=(a.datetime||'').slice(0,10);
      var ages=mem.map(function(m){var g=ageAt(m.birthDate,photoDate);if(g==null)g=a.year-m.birthYear;if(g<0)return null;return esc(m.name)+' '+g+'岁'}).filter(Boolean).join(' · ');
      var src=resolveSrc(a.cover);
      if(state.autoFlip && state.prevGrowSrc && state.prevGrowSrc!==src){
        // 卷起来：新照片在底层，旧照片被卷轴从右往左卷走
        stage.innerHTML='<div class="big soft" id="growBig">'+
          '<img class="soft-under" src="'+state.prevGrowSrc+'" alt="" />'+
          '<img class="soft-in" src="'+src+'" alt="'+a.year+'" />'+
          '<span class="lbl">'+a.year+'　'+ages+'</span></div>';
      }else{
        stage.innerHTML='<div class="big" id="growBig"><img src="'+src+'" alt="'+a.year+'" /><span class="lbl">'+a.year+'　'+ages+'</span></div>';
      }
      document.getElementById('growBig').addEventListener('click',function(){showGrowPhoto(a)});
      state.prevGrowSrc=src;
      state.autoFlip=false;
    }
    // 播放条：每个年份只显示一次，点击跳到该年第一张
    var curYear=list[state.growIdx%list.length].year,seen={},years=[];
    list.forEach(function(a,i){if(!seen[a.year]){seen[a.year]=i;years.push({year:a.year,i:i})}});
    strip.innerHTML=years.map(function(y){return '<button data-g="'+y.i+'" class="'+(y.year===curYear?'on':'')+'">'+y.year+'</button>'}).join('');
    Array.prototype.forEach.call(strip.querySelectorAll('button'),function(b){b.addEventListener('click',function(){state.growIdx=+b.dataset.g;drawGrow()})});
  }
  function showGrowPhoto(a){var idx=-1;state.flat.forEach(function(it,i){if(it.src===resolveSrc(a.cover))idx=i});if(idx>=0)open(idx)}
  function togglePlay(){
    var btn=document.getElementById('playBtn');
    if(state.growTimer){clearInterval(state.growTimer);state.growTimer=null;btn.textContent='▶ 自动播放';btn.classList.remove('on')}
    else{
      if(state.growMode==='grid'){state.growMode='play';document.getElementById('modeBtn').textContent='并排对比';document.getElementById('modeBtn').classList.remove('on')}
      state.growTimer=setInterval(function(){var n=growItems().length;if(!n)return;state.growIdx=(state.growIdx+1)%n;state.autoFlip=true;drawGrow()},2600);
      btn.textContent='❚❚ 暂停';btn.classList.add('on');
    }
  }
  function toggleGrowMode(){
    var b=document.getElementById('modeBtn');
    if(state.growTimer){clearInterval(state.growTimer);state.growTimer=null;document.getElementById('playBtn').textContent='▶ 自动播放';document.getElementById('playBtn').classList.remove('on')}
    state.growMode=(state.growMode==='grid'?'play':'grid');
    b.textContent=(state.growMode==='grid'?'返回播放':'并排对比');
    b.classList.toggle('on',state.growMode==='grid');
    drawGrow();
  }

  /* ========== 朗读说明 ========== */
  function speak(){
    var it=state.flat[state.index];if(!it)return;
    if(!('speechSynthesis' in window)){alert('当前浏览器不支持语音朗读');return}
    window.speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(it.text||it.year+' 年全家福');
    u.lang='zh-CN';u.rate=.9;window.speechSynthesis.speak(u);
  }

  /* ========== 编辑 / 删除 ========== */
  function currentAlbum(){var it=state.flat[state.index],found=null;
    state.data.albums.forEach(function(a){(a.photos||[]).forEach(function(p){if(resolveSrc(p)===it.src)found=a})});return found}
  function openEdit(){
    if(!token()){var t=window.prompt('请先输入 GitHub 令牌：');if(t)localStorage.setItem(TOKEN_KEY,t.trim());else return}
    var a=currentAlbum();if(!a)return;
    document.getElementById('edTitle').value=a.title||'';
    document.getElementById('edDatetime').value=String(a.datetime||'').replace(' ','T').slice(0,19);
    document.getElementById('edPlace').value=a.place||'';
    document.getElementById('edTag').value=a.tag||'';
    document.getElementById('edNote').value=a.note||'';
    document.getElementById('editModal').dataset.id=a.id||a.year;
    document.getElementById('editModal').classList.add('open');
  }
  function saveEdit(){
    var m=document.getElementById('editModal'),id=m.dataset.id;
    var title=document.getElementById('edTitle').value.trim();
    var dt=document.getElementById('edDatetime').value.trim().replace('T',' ');
    var place=document.getElementById('edPlace').value.trim();
    var tag=document.getElementById('edTag').value.trim();
    var note=document.getElementById('edNote').value.trim();
    var bs=m.querySelectorAll('.mbtn');Array.prototype.forEach.call(bs,function(b){b.disabled=true});
    writeAlbum(id,'编辑记录：'+id,function(a){a.title=title;a.datetime=dt;a.place=place;a.tag=tag;a.note=note;if(!a.captions)a.captions=[];a.captions[0]=note})
      .then(function(){sync(id,function(a){a.title=title;a.datetime=dt;a.place=place;a.tag=tag;a.note=note;if(!a.captions)a.captions=[];a.captions[0]=note});m.classList.remove('open');render();show()})
      .catch(function(e){alert('保存失败：'+e.message)})
      .finally(function(){Array.prototype.forEach.call(bs,function(b){b.disabled=false})});
  }
  function doDelete(){
    var a=currentAlbum();if(!a)return;
    if(!confirm('确定删除「'+(a.title||a.year)+'」这条记录及其所有照片吗？此操作不可撤销。'))return;
    if(!token()){var t=window.prompt('请先输入 GitHub 令牌：');if(t)localStorage.setItem(TOKEN_KEY,t.trim());else return}
    var id=String(a.id||a.year);
    var photos=(a.photos||[]).slice();
    var tasks=photos.map(function(p){
      return ghApi(repoBase()+'/contents/'+encodeURIComponent(p)+'?ref='+(cfg().branch||'main'))
        .then(function(f){return ghApi(repoBase()+'/contents/'+encodeURIComponent(p),{method:'DELETE',body:{message:'删除照片：'+id,sha:f.sha,branch:cfg().branch||'main'}})})
        .catch(function(){});
    });
    Promise.all(tasks).then(function(){
      return ghApi(repoBase()+'/contents/data/albums.json?ref='+(cfg().branch||'main')).then(function(f){
        var d=JSON.parse(decodeURIComponent(escape(atob(f.content.replace(/\s/g,'')))));
        d.albums=d.albums.filter(function(x){return String(x.id||x.year)!==id});
        return ghApi(repoBase()+'/contents/data/albums.json',{method:'PUT',body:{message:'删除记录：'+id,content:b64(JSON.stringify(d,null,2)),sha:f.sha,branch:cfg().branch||'main'}});
      });
    }).then(function(){
      state.data.albums=state.data.albums.filter(function(x){return String(x.id||x.year)!==id});
      close();render();initGrow();alert('已删除');
    }).catch(function(e){alert('删除失败：'+e.message)});
  }

})();
