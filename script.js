(function(){
  var doc=document, root=doc.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* 1. Motion typography: split into characters, stagger on view */
  function splitChars(el){
    var i=0;
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType===3){
          var frag=doc.createDocumentFragment();
          Array.from(n.textContent).forEach(function(c){
            if(/\s/.test(c)&&c!==' '&&c!=='　'){frag.appendChild(doc.createTextNode(c));return;}
            var s=doc.createElement('span');s.className='ch';s.textContent=c;s.style.setProperty('--i',i++);s.setAttribute('aria-hidden','true');frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag,n);
        } else if(n.nodeType===1 && n.tagName!=='BR'){walk(n);}
      });
    })(el);
    el.setAttribute('aria-label',el.textContent.replace(/\s+/g,''));
    if(el.dataset.base) el.style.setProperty('--base',el.dataset.base+'ms');
  }
  var targets=doc.querySelectorAll('[data-split]');
  targets.forEach(function(el){var label=el.textContent;splitChars(el);el.setAttribute('aria-label',label.replace(/\s+/g,''));});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.25});
  doc.querySelectorAll('[data-split],.fade').forEach(function(el){io.observe(el);});
  setTimeout(function(){doc.querySelectorAll('.hero [data-split],.hero .fade').forEach(function(el){el.classList.add('in');});},150);

  /* 2. Hamburger menu */
  var burger=doc.getElementById('burger'), gnav=doc.getElementById('gnav');
  function setMenu(open){
    burger.setAttribute('aria-expanded',open);burger.setAttribute('aria-label',open?'メニューを閉じる':'メニューを開く');
    gnav.classList.toggle('open',open);doc.body.classList.toggle('lock',open);
  }
  burger.addEventListener('click',function(){setMenu(burger.getAttribute('aria-expanded')!=='true');});
  gnav.addEventListener('click',function(e){if(e.target.closest('a'))setMenu(false);});
  doc.addEventListener('keydown',function(e){if(e.key==='Escape'&&gnav.classList.contains('open')){setMenu(false);burger.focus();}});
  window.matchMedia('(min-width:1021px)').addEventListener('change',function(m){if(m.matches)setMenu(false);});

  /* 3. Parallax */
  var pEls=Array.prototype.slice.call(doc.querySelectorAll('[data-parallax]')), ticking=false;
  function parallax(){
    ticking=false;
    var vh=window.innerHeight;
    pEls.forEach(function(el){
      var box=el.parentElement.getBoundingClientRect();
      if(box.bottom<-100||box.top>vh+100)return;
      var off=(box.top+box.height/2-vh/2)*parseFloat(el.dataset.parallax);
      el.style.transform='translate3d(0,'+(-off).toFixed(1)+'px,0)';
    });
  }
  if(!reduce){
    window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(parallax);}},{passive:true});
    window.addEventListener('resize',parallax);parallax();
  }

  /* 4. Slideshow / carousel */
  if(doc.getElementById('track')){
  var track=doc.getElementById('track'), slides=track.children, dotsBox=doc.getElementById('dots');
  var prev=doc.querySelector('.arrow.prev'), next=doc.querySelector('.arrow.next'), slider=doc.getElementById('slider');
  var idx=0, timer=null;
  function per(){return parseInt(getComputedStyle(track).getPropertyValue('--per'))||1;}
  function maxIdx(){return Math.max(0,slides.length-per());}
  function buildDots(){
    dotsBox.innerHTML='';
    for(var i=0;i<=maxIdx();i++){(function(i){var b=doc.createElement('button');b.setAttribute('aria-label',(i+1)+'番目へ');b.addEventListener('click',function(){go(i);restart();});dotsBox.appendChild(b);})(i);}
  }
  function go(i){
    var m=maxIdx();idx=i>m?0:(i<0?m:i);
    var step=slides[0].getBoundingClientRect().width+16;
    track.style.transform='translateX('+(-idx*step)+'px)';
    Array.prototype.forEach.call(dotsBox.children,function(d,k){d.setAttribute('aria-current',k===idx);});
    Array.prototype.forEach.call(slides,function(s,k){s.setAttribute('aria-hidden',k<idx||k>=idx+per());});
  }
  function restart(){clearInterval(timer);if(!reduce)timer=setInterval(function(){go(idx+1);},4800);}
  prev.addEventListener('click',function(){go(idx-1);restart();});
  next.addEventListener('click',function(){go(idx+1);restart();});
  slider.addEventListener('mouseenter',function(){clearInterval(timer);});
  slider.addEventListener('mouseleave',restart);
  slider.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){go(idx-1);restart();}if(e.key==='ArrowRight'){go(idx+1);restart();}});
  var sx=null;
  slider.addEventListener('pointerdown',function(e){sx=e.clientX;});
  slider.addEventListener('pointerup',function(e){if(sx===null)return;var dx=e.clientX-sx;sx=null;if(Math.abs(dx)>50){go(dx<0?idx+1:idx-1);restart();}});
  var lastPer=per();
  window.addEventListener('resize',function(){if(per()!==lastPer){lastPer=per();buildDots();}go(Math.min(idx,maxIdx()));});
  buildDots();go(0);restart();

  }

  /* 5. Modal window */
  var dlg=doc.getElementById('modal'), lastFocus=null;
  var DATA={
    about:{eyebrow:'水鏡神社について',title:'水と杜が紡ぐ、千年の祈り',desc:'水鏡神社は、清らかな水が湧き出る地に創建されたと伝えられています。境内の池は風のない朝に空と社を映し、「水鏡」の名の由来となりました。',meta:[['創建','伝・千年前'],['社殿','拝殿・本殿・手水舎'],['見どころ','水鏡の池・千本鳥居']]},
    deity:{eyebrow:'ご祭神・ご利益',title:'水波能売神',desc:'水の恵みを司る神様です。田畑を潤し、人の心身を清める水の神として篤く信仰されてきました。',meta:[['ご利益','良縁成就・心願成就・厄除開運・心身清浄']]},
    events:{eyebrow:'年間行事',title:'年間行事のご案内',desc:'歳旦祭、桜花祭、夏越祈願祭、秋季大祭、大祓式を中心に、年間を通じて祭事を執り行います。日時は変更になる場合があります。',meta:[['お問い合わせ','社務所（午前9時〜午後4時30分）']]},
    access:{eyebrow:'アクセス',title:'水鏡神社へのご案内',desc:'熊本駅から市電・バスで約25分、お車の場合は熊本ICから約20分です。無料駐車場を30台分ご用意しています。',meta:[['所在地','熊本県熊本市 水鏡の杜 1-1'],['参拝時間','午前6時〜午後5時']]}
  };
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function openModal(btn){
    var kind=btn.dataset.modal, body=doc.getElementById('m-body'), img=btn.querySelector('img'), d, src='', alt='';
    if(kind==='goshuin'){
      d={eyebrow:'御朱印 / '+btn.dataset.season,title:btn.dataset.title,desc:btn.dataset.text,meta:[['初穂料',btn.dataset.fee.replace('初穂料 ','')],['授与時間','午前9時〜午後4時30分']]};
      src=img?img.src:'';alt=img?img.alt:'';
    } else if(kind==='detail'){
      d={eyebrow:btn.dataset.eyebrow||'',title:btn.dataset.title||'',desc:btn.dataset.text||'',meta:(btn.dataset.meta||'').split(';').filter(Boolean).map(function(r){return r.split('|');})};
      src=img?img.src:(btn.dataset.img||'');alt=img?img.alt:(btn.dataset.alt||'');
    } else {d=DATA[kind];}
    var mi=doc.getElementById('m-img');
    if(src){mi.src=src;mi.alt=alt;body.classList.remove('no-img');}else{mi.removeAttribute('src');body.classList.add('no-img');}
    doc.getElementById('m-eyebrow').textContent=d.eyebrow;
    doc.getElementById('m-title').textContent=d.title;
    doc.getElementById('m-desc').textContent=d.desc;
    doc.getElementById('m-meta').innerHTML=d.meta.map(function(r){return '<div><dt>'+esc(r[0])+'</dt><dd style="margin:0">'+esc(r[1])+'</dd></div>';}).join('');
    lastFocus=btn;
    if(dlg.showModal){dlg.showModal();}else{dlg.setAttribute('open','');}
    doc.body.classList.add('lock');
    doc.getElementById('m-close').focus();
  }
  function closeModal(){if(dlg.close){dlg.close();}else{dlg.removeAttribute('open');}}
  doc.addEventListener('click',function(e){var b=e.target.closest('[data-modal]');if(b)openModal(b);});
  doc.getElementById('m-close').addEventListener('click',closeModal);
  dlg.addEventListener('click',function(e){if(e.target===dlg)closeModal();});
  dlg.addEventListener('close',function(){doc.body.classList.remove('lock');if(lastFocus)lastFocus.focus();});

  /* 6. Accordion */
  doc.querySelectorAll('[data-accordion]').forEach(function(list){
    var btns=list.querySelectorAll('.acc-btn');
    btns.forEach(function(btn){
      var panel=btn.nextElementSibling;
      btn.addEventListener('click',function(){
        var open=btn.getAttribute('aria-expanded')==='true';
        btns.forEach(function(b){b.setAttribute('aria-expanded','false');b.nextElementSibling.dataset.open='false';});
        if(!open){btn.setAttribute('aria-expanded','true');panel.dataset.open='true';}
      });
    });
    var first=btns[0];first.setAttribute('aria-expanded','true');first.nextElementSibling.dataset.open='true';
  });
  /* 7. Filter tabs (gallery / events / news) */
  doc.querySelectorAll('.tabs[data-target]').forEach(function(group){
    var list=doc.getElementById(group.dataset.target);if(!list)return;
    var tabs=group.querySelectorAll('[data-filter]'), items=list.querySelectorAll('[data-key],[data-season-key]');
    var count=group.dataset.count?doc.getElementById(group.dataset.count):null, unit=group.dataset.unit||'点';
    function apply(key){
      var n=0;
      tabs.forEach(function(t){t.setAttribute('aria-pressed',t.dataset.filter===key);});
      items.forEach(function(c){
        var keys=(c.dataset.key||c.dataset.seasonKey||'').split(' ');
        var show=key==='all'||keys.indexOf(key)>-1;
        c.hidden=!show;if(show)n++;
      });
      if(count)count.textContent=n+unit+'を表示中';
    }
    tabs.forEach(function(t){t.addEventListener('click',function(){apply(t.dataset.filter);});});
    apply('all');
  });

  /* 8. Page-top reveal for generic [data-reveal] blocks */
  var rv=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');rv.unobserve(e.target);}});},{threshold:.12});
  doc.querySelectorAll('[data-reveal]').forEach(function(el){rv.observe(el);});
  /* 9. Next event (events.html) */
  var nx=doc.getElementById('next-event');
  if(nx){
    var now=new Date(), today=new Date(now.getFullYear(),now.getMonth(),now.getDate()), best=null;
    doc.querySelectorAll('[data-md]').forEach(function(r){
      var p=r.dataset.md.split('-'), dt=new Date(today.getFullYear(),+p[0]-1,+p[1]);
      if(dt<today)dt=new Date(today.getFullYear()+1,+p[0]-1,+p[1]);
      if(!best||dt<best.dt)best={dt:dt,row:r};
    });
    if(best){
      var days=Math.round((best.dt-today)/86400000);
      nx.querySelector('.nx-title').textContent=best.row.dataset.name;
      nx.querySelector('.nx-date').textContent=best.row.dataset.label;
      nx.querySelector('.nx-days').textContent=days===0?'本日です':'あと'+days+'日';
      nx.querySelector('a').setAttribute('href','#'+best.row.id);
      best.row.classList.add('is-next');
      nx.hidden=false;
    }
  }
})();