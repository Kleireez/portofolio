(function(){
  'use strict';
  var root=document.documentElement,
      mm=window.matchMedia,
      reduce=!!(mm&&mm('(prefers-reduced-motion: reduce)').matches),
      finePointer=!!(mm&&mm('(hover: hover) and (pointer: fine)').matches),
      canHover=!!(mm&&mm('(hover: hover)').matches),
      POOL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=?<>/';

  function rnd(a,b){return a+Math.random()*(b-a);}
  function docTop(el){var y=0;while(el){y+=el.offsetTop||0;el=el.offsetParent;}return y;}
  function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
  function mix(target,fixed){
    var o='',i,c;
    for(i=0;i<target.length;i++){c=target.charAt(i);o+=(i<fixed||c===' '||c==='\u00A0')?c:POOL.charAt(Math.floor(Math.random()*POOL.length));}
    return o;
  }

  if(!root.getAttribute('data-theme'))root.setAttribute('data-theme',store('theme')||'dark');
  var light=root.getAttribute('data-theme')==='light';
  var themeSubs=[],relayoutSubs=[],scrollRawSubs=[],scrollRafSubs=[],resizeSubs=[];
  function onTheme(fn){themeSubs.push(fn);}
  function onRelayout(fn){relayoutSubs.push(fn);}
  function onScrollRaw(fn){scrollRawSubs.push(fn);}
  function onScrollRaf(fn){scrollRafSubs.push(fn);}
  function onResize(fn){resizeSubs.push(fn);}
  function relayout(){for(var i=0;i<relayoutSubs.length;i++)relayoutSubs[i]();}

  new MutationObserver(function(){
    light=root.getAttribute('data-theme')==='light';
    for(var i=0;i<themeSubs.length;i++)themeSubs[i](light);
  }).observe(root,{attributes:true,attributeFilter:['data-theme']});

  /* Tunggu stylesheet Google Fonts (#kfonts) aktif ke media="all" baru tunggu document.fonts.ready */
  var fontCbs=[],fontsDone=false;
  function finishFonts(){if(fontsDone)return;fontsDone=true;for(var i=0;i<fontCbs.length;i++)fontCbs[i]();}
  function onFontsReady(fn){if(fontsDone)fn();else fontCbs.push(fn);}
  (function(){
    var fl=document.getElementById('kfonts');
    var waitFaces=function(){
      if(document.fonts&&document.fonts.ready)document.fonts.ready.then(finishFonts,finishFonts);
      else finishFonts();
    };
    if(window.__kFontsCss||!fl||fl.media==='all')waitFaces();
    else{fl.addEventListener('load',waitFaces,{once:true});fl.addEventListener('error',finishFonts,{once:true});}
    setTimeout(finishFonts,1800);
  })();
  onFontsReady(relayout);

  /* Pipeline scroll & resize terpusat */
  var scrollTick=false,lastScrollTime=0;
  function flushScroll(){
    scrollTick=false;
    for(var i=0;i<scrollRafSubs.length;i++)scrollRafSubs[i]();
  }
  addEventListener('scroll',function(){
    lastScrollTime=performance.now();
    for(var i=0;i<scrollRawSubs.length;i++)scrollRawSubs[i]();
    if(!scrollTick){scrollTick=true;requestAnimationFrame(flushScroll);}
  },{passive:true});
  addEventListener('resize',function(){
    relayout();
    for(var i=0;i<resizeSubs.length;i++)resizeSubs[i]();
  });
  addEventListener('load',relayout);

  /* ===== 1. Tema & transisi mosaic ===== */
  window.__FOOL={src:'assets/the-fool.webp'};
  var themeBtn=document.getElementById('theme'),themeBusy=false;
  function mosaic(next,apply){
    /* Mosaic: kotak-kotak berputar & membesar menutupi seluruh halaman dalam gelombang dari pojok kanan atas ke pojok kiri bawah, digambar di satu canvas agar ringan. */
    var W=innerWidth,H=innerHeight,small=W<760,c=small?6:12,cs=W/c,rows=Math.ceil(H/cs),
        dpr=Math.min(window.devicePixelRatio||1,1.5),
        toLight=next==='light',nextBg=toLight?'#F4F5FC':'#0A0B1F',accent=toLight?'#2B3FD6':'#F2B63D',
        ox=W,oy=0,SPREAD=380,DUR=340,L=70,HOLD=100,end=SPREAD+L+DUR,total=end+HOLD+end,
        wrap=document.createElement('div'),cv=document.createElement('canvas'),cells=[],maxD=1,x,y,t0=0,swapped=false;
    wrap.className='ktheme-ov';wrap.setAttribute('aria-hidden','true');
    wrap.style.cssText='position:fixed;inset:0;z-index:9999;overflow:hidden;pointer-events:all';
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';
    wrap.appendChild(cv);document.body.appendChild(wrap);
    var ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
    for(y=0;y<rows;y++)for(x=0;x<c;x++){
      var cxm=x*cs+cs/2,cym=y*cs+cs/2,d=Math.hypot(cxm-ox,cym-oy);
      if(d>maxD)maxD=d;
      cells.push({cx:cxm,cy:cym,d:d});
    }
    var sz=Math.ceil(cs)+1.5,hs=sz/2;
    function ease(p){return p<=0?0:p>=1?1:(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2);}
    function pass(el,out,col,lag){
      ctx.fillStyle=col;
      for(var k=0;k<cells.length;k++){
        var cl=cells[k],dl=cl.d/maxD*SPREAD+lag,p=ease((el-dl)/DUR);
        var s=out?1-p:p;if(s<=.002)continue;
        var ang=out?p*1.5708:(p-1)*1.5708;
        if(s>=.998){ctx.fillRect(cl.cx-hs,cl.cy-hs,sz,sz);continue;}
        ctx.save();ctx.translate(cl.cx,cl.cy);ctx.rotate(ang);ctx.scale(s,s);ctx.fillRect(-hs,-hs,sz,sz);ctx.restore();
      }
    }
    function frame(now){
      if(!t0)t0=now;
      var t=now-t0;ctx.clearRect(0,0,W,H);
      if(!swapped&&t>=end){swapped=true;apply();}
      if(t<end+HOLD){pass(t,false,accent,0);pass(t,false,nextBg,L);}
      else{var te=t-(end+HOLD);pass(te,true,accent,L);pass(te,true,nextBg,0);}
      if(t<total)requestAnimationFrame(frame);
      else{wrap.remove();themeBusy=false;}
    }
    requestAnimationFrame(frame);
  }
  if(themeBtn){
    themeBtn.addEventListener('click',function(){
      if(!reduce){
        themeBtn.classList.remove('kt-press');void themeBtn.offsetWidth;themeBtn.classList.add('kt-press');
        setTimeout(function(){themeBtn.classList.remove('kt-press');},420);
      }
      var next=root.getAttribute('data-theme')==='dark'?'light':'dark';
      function apply(){root.setAttribute('data-theme',next);store('theme',next);}
      if(reduce||themeBusy){if(!themeBusy)apply();return;}
      themeBusy=true;
      mosaic(next,apply);
    });
    onTheme(function(){
      if(reduce)return;
      themeBtn.classList.add('kt-hold');
      var t0=performance.now(),go=function(){
        if(document.querySelector('.ktheme-ov')&&performance.now()-t0<4000){setTimeout(go,60);return;}
        requestAnimationFrame(function(){requestAnimationFrame(function(){themeBtn.classList.remove('kt-hold');});});
      };
      setTimeout(go,260);
    });
  }

  /* ===== 2. Judul hero berganti (#word) & kursor ===== */
  var hero=document.getElementById('home');
  (function(){
    var el=document.getElementById('word'),caret=document.querySelector('.handle .caret');
    if(!el||reduce)return;
    var words=['kleireez','Egi Frizi','Web Dev'],i=0,wCache={},gap=0;
    el.style.cssText='position:relative;display:inline-block;white-space:nowrap;vertical-align:bottom';
    function widthOf(t){
      if(wCache[t])return wCache[t];
      var p=document.createElement('span');
      p.style.cssText='position:absolute;visibility:hidden;white-space:nowrap';
      p.textContent=t;el.parentNode.appendChild(p);
      var w=p.getBoundingClientRect().width;p.remove();return (wCache[t]=w);
    }
    function initCaret(){
      if(!caret)return;
      var r1=el.getBoundingClientRect(),r2=caret.getBoundingClientRect();
      wCache[el.textContent]=r1.width;gap=Math.max(2,r2.left-r1.right);
      caret.style.cssText='position:absolute;left:0;bottom:.13em;margin-left:0;will-change:transform;transform:translate3d('+(r1.width+gap).toFixed(1)+'px,0,0);transition:transform .6s cubic-bezier(.65,0,.35,1)';
    }
    initCaret();
    onRelayout(function(){
      wCache={};
      for(var w=0;w<words.length;w++)widthOf(words[w]);
      if(caret)caret.style.transform='translate3d('+(widthOf(el.textContent)+(gap||4)).toFixed(1)+'px,0,0)';
    });
    function morph(to,done){
      var from=el.textContent,N=5,anims=[];
      if(!el.animate){el.textContent=to;done();return;}
      if(caret)caret.style.transform='translate3d('+(widthOf(to)+(gap||4)).toFixed(1)+'px,0,0)';
      el.innerHTML='';
      var base=document.createElement('span');
      base.textContent=from;base.style.visibility='hidden';el.appendChild(base);
      function layer(text,k){
        var d=document.createElement('span'),
            top=k?(k*100/N)+'%':'-30%',
            bot=k<N-1?((N-1-k)*100/N)+'%':'-30%';
        d.className='lyr';d.textContent=text;d.setAttribute('aria-hidden','true');
        d.style.clipPath='inset('+top+' -10% '+bot+' -10%)';
        el.appendChild(d);return d;
      }
      for(var k=0;k<N;k++){
        var dir=k%2?1:-1,amt=0.18+0.08*k;
        anims.push(layer(from,k).animate(
          [{transform:'translateX(0)',opacity:1},{transform:'translateX('+(dir*amt)+'em)',opacity:0}],
          {duration:420,delay:k*40,easing:'cubic-bezier(.7,0,.84,0)',fill:'both'}));
        anims.push(layer(to,k).animate(
          [{transform:'translateX('+(-dir*amt)+'em)',opacity:0},{transform:'translateX(0)',opacity:1}],
          {duration:480,delay:260+k*40,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'}));
      }
      Promise.all(anims.map(function(a){return a.finished;})).then(function(){el.textContent=to;done();});
    }
    function next(){
      if(document.hidden||window.__kIntroOn()||(hero&&hero.hasAttribute('data-koff'))){setTimeout(next,1600);return;}
      i=(i+1)%words.length;
      morph(words[i],function(){setTimeout(next,i===0?3200:2200);});
    }
    setTimeout(next,3200);
  })();

  /* ===== 3. Kartu project 3D tilt & drag ikon tech stack ===== */
  if(canHover&&!reduce){
    var activeRect=null,activeCard=null;
    var dropCardRect=function(){activeRect=null;};
    onScrollRaw(dropCardRect);onRelayout(dropCardRect);
    document.querySelectorAll('.card').forEach(function(c){
      var t=c.querySelector('.tilt'),ex=0,ey=0,raf=0;
      function upd(){
        raf=0;
        var r=(activeCard===c&&activeRect)||(activeCard=c,activeRect=c.getBoundingClientRect()),
            px=ex-r.left,py=ey-r.top,x=px/r.width,y=py/r.height;
        c.classList.add('hot');
        t.style.setProperty('--ry',((x-.5)*16).toFixed(2)+'deg');
        t.style.setProperty('--rx',((.5-y)*16).toFixed(2)+'deg');
        t.style.setProperty('--gx',px.toFixed(1)+'px');
        t.style.setProperty('--gy',py.toFixed(1)+'px');
      }
      c.addEventListener('pointerenter',function(){activeCard=c;activeRect=c.getBoundingClientRect();},{passive:true});
      c.addEventListener('pointermove',function(e){ex=e.clientX;ey=e.clientY;if(!raf)raf=requestAnimationFrame(upd);},{passive:true});
      c.addEventListener('pointerleave',function(){
        if(raf){cancelAnimationFrame(raf);raf=0;}
        if(activeCard===c)activeRect=null;
        c.classList.remove('hot');
        t.style.setProperty('--rx','0deg');t.style.setProperty('--ry','0deg');
      });
    });
  }

  (function(){
    var field=document.querySelector('.field');
    if(!field)return;
    var z=10;
    function tapTile(t){
      if(window.__kSfx)window.__kSfx('click');
      if(reduce)return;
      t.classList.remove('ktap');void t.offsetWidth;t.classList.add('ktap');
      clearTimeout(t.__kt);t.__kt=setTimeout(function(){t.classList.remove('ktap');},460);
    }
    field.querySelectorAll('.tile').forEach(function(t){
      var sx=0,sy=0,ox=0,oy=0,on=false,moved=false;
      t.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();tapTile(t);}});
      if(!finePointer){
        t.addEventListener('click',function(){tapTile(t);});
        return;
      }
      t.addEventListener('pointerdown',function(e){
        if(e.button!==0)return;
        on=true;moved=false;sx=e.clientX;sy=e.clientY;
        ox=parseFloat(t.style.getPropertyValue('--dx'))||0;
        oy=parseFloat(t.style.getPropertyValue('--dy'))||0;
        t.setPointerCapture(e.pointerId);
        t.classList.add('drag');t.style.zIndex=++z;
      });
      t.addEventListener('pointermove',function(e){
        if(!on)return;
        var dx=e.clientX-sx,dy=e.clientY-sy;
        if(dx*dx+dy*dy>25)moved=true;
        t.style.setProperty('--dx',(ox+dx)+'px');
        t.style.setProperty('--dy',(oy+dy)+'px');
      });
      function end(up){
        if(!on)return;
        on=false;t.classList.remove('drag');
        if(up&&!moved)tapTile(t);
      }
      t.addEventListener('pointerup',function(){end(true);});
      t.addEventListener('pointercancel',function(){end(false);});
    });
  })();

  /* Parallax vertikal gambar di dalam bingkai .shot kartu proyek (tanpa getBoundingClientRect saat scroll) */
  if(!reduce&&'IntersectionObserver' in window){
    var shots=[],vh=innerHeight;
    document.querySelectorAll('.card .shot').forEach(function(el){
      var img=el.querySelector('img');
      if(img)shots.push({el:el,img:img,cy:0,vis:false});
    });
    if(shots.length){
      var updShots=function(){
        var sy=scrollY,span=Math.max(200,vh*.65);
        for(var i=0;i<shots.length;i++){
          var s=shots[i];if(!s.vis)continue;
          var n=Math.max(-1,Math.min(1,((s.cy-sy)-vh/2)/span));
          s.img.style.setProperty('--sy',(n*8.5).toFixed(1)+'px');
        }
      };
      var measShots=function(){
        vh=innerHeight;
        for(var i=0;i<shots.length;i++){var s=shots[i];s.cy=docTop(s.el)+s.el.offsetHeight/2;}
        updShots();
      };
      var shotIo=new IntersectionObserver(function(es){
        es.forEach(function(e){for(var i=0;i<shots.length;i++)if(shots[i].el===e.target)shots[i].vis=e.isIntersecting;});
        updShots();
      },{rootMargin:'120px 0px'});
      shots.forEach(function(s){shotIo.observe(s.el);});
      onScrollRaf(updShots);
      onRelayout(measShots);
      measShots();
    }
  }

  /* ===== 4. Scroll spy, pil penanda menu, tombol ke atas ===== */
  (function(){
    var nav=document.querySelector('header nav'),
        links=[].slice.call(document.querySelectorAll('nav a')),
        ids=['home','projects','tech-stack','achievements','certificates','about','contact'],
        map={certificates:'achievements',contact:'about'},tops=[],lastCur='';
    var pill=null,placed=false;
    if(nav){
      pill=document.createElement('i');pill.className='kpill';pill.setAttribute('aria-hidden','true');
      nav.insertBefore(pill,nav.firstChild);
    }
    function updPill(){
      if(!nav||!pill)return;
      var a=nav.querySelector('a[aria-current]');
      if(!a){pill.style.opacity='0';return;}
      pill.style.opacity='';
      pill.style.width=a.offsetWidth+'px';pill.style.height=a.offsetHeight+'px';
      pill.style.transform='translate('+a.offsetLeft+'px,'+a.offsetTop+'px)';
      if(!placed){placed=true;requestAnimationFrame(function(){requestAnimationFrame(function(){nav.classList.add('kp-on');});});}
    }
    function spy(){
      var y=scrollY+innerHeight*.35,cur='home',i;
      for(i=0;i<tops.length;i++)if(tops[i].top<=y)cur=tops[i].id;
      cur=map[cur]||cur;
      if(cur===lastCur)return;
      var changed=lastCur!=='';
      lastCur=cur;
      links.forEach(function(a){
        if(a.getAttribute('href')==='#'+cur){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','page');}
        else if(a.hasAttribute('aria-current'))a.removeAttribute('aria-current');
      });
      updPill();
      if(changed&&window.__kSfx)window.__kSfx('nav');
    }
    function measure(){
      tops=ids.map(function(id){var el=document.getElementById(id);return el?{id:id,top:docTop(el)}:null;}).filter(Boolean);
      spy();updPill();
    }
    onScrollRaf(spy);
    onRelayout(measure);
    measure();
  })();

  (function(){
    var b=document.getElementById('to-top'),shown=false;
    if(!b)return;
    function toggle(){var s=scrollY>600;if(s!==shown){shown=s;b.classList.toggle('show',s);}}
    onScrollRaw(toggle);toggle();
    b.addEventListener('click',function(){scrollTo({top:0,behavior:reduce?'auto':'smooth'});});
  })();

  /* ===== 5. Canvas latar gabungan (#kbg): konstelasi bintang + kabut abu-abu ===== */
  var pulse=0;
  window.__kPulse=function(){pulse=1;};
  (function(){
    var cv=document.getElementById('kbg');
    if(!cv)return;
    var cx=cv.getContext('2d'),
        dpr=Math.min(window.__kLite?1:1.25,window.devicePixelRatio||1),
        SC=window.__kLite?.28:.35,
        fogCv=document.createElement('canvas'),fogCx=fogCv.getContext('2d'),
        W=0,H=0,FW=1,FH=1,blobs=[],fogStars=[],stars=[],
        running=true,last=0,lastFog=-999,
        mx=-999,my=-999,lastMove=0,ptype='mouse',active=false,LINK=140,CLINK=175,
        px=[],py=[],NB=10,bk=[],spr={},stSpr={};
    for(var q=0;q<NB;q++)bk.push([]);

    function blobSprite(rgb){
      if(spr[rgb])return spr[rgb];
      var c=document.createElement('canvas'),s=192,g2=c.getContext('2d'),g;c.width=c.height=s;
      g=g2.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(1,'rgba('+rgb+',0)');
      g2.fillStyle=g;g2.fillRect(0,0,s,s);return (spr[rgb]=c);
    }
    function starSprite(rgb){
      if(stSpr[rgb])return stSpr[rgb];
      var c=document.createElement('canvas'),s=32,m=16,r=7.5,g=c.getContext('2d');c.width=c.height=s;
      g.fillStyle='rgb('+rgb+')';
      g.beginPath();g.moveTo(m,m-r*1.8);g.lineTo(m+r*.45,m-r*.45);g.lineTo(m+r*1.8,m);g.lineTo(m+r*.45,m+r*.45);
      g.lineTo(m,m+r*1.8);g.lineTo(m-r*.45,m+r*.45);g.lineTo(m-r*1.8,m);g.lineTo(m-r*.45,m-r*.45);g.closePath();g.fill();
      return (stSpr[rgb]=c);
    }
    function init(){
      W=innerWidth;H=innerHeight;
      cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cx.setTransform(dpr,0,0,dpr,0,0);
      FW=Math.max(1,Math.round(W*SC));FH=Math.max(1,Math.round(H*SC));fogCv.width=FW;fogCv.height=FH;
      var nb=W<760?7:11,nf=W<760?14:26,nc=Math.max(24,Math.min(62,Math.round(W*H/25000))),i;
      blobs=[];
      for(i=0;i<nb;i++)blobs.push({x:rnd(0,FW),y:rnd(0,FH),r:rnd(.22,.45)*Math.max(FW,FH),vx:rnd(6,16)*(i%2?1:-1),vy:rnd(-3,3),ph:rnd(0,6.28),a:rnd(.55,1)});
      fogStars=[];
      for(i=0;i<nf;i++)fogStars.push({x:rnd(0,FW),y:rnd(0,FH),s:rnd(1.4,3.2),ph:rnd(0,6.28),sp:rnd(.6,1.6)});
      LINK=W<760?95:140;CLINK=W<760?130:175;stars=[];
      for(i=0;i<nc;i++){var d=rnd(.35,1);stars.push({x:rnd(0,W),y:rnd(0,H),vx:rnd(-9,9)*d,vy:rnd(-7,7)*d,d:d,r:rnd(1.1,2.3)*(.6+d*.6),ph:rnd(0,6.28)});}
      lastFog=-999;
    }
    function renderFog(t,dt){
      var k=1+pulse*3,rgb=light?'86,98,178':'158,164,214',base=light?.10:.13,j,b,a,sp=blobSprite(rgb);
      fogCx.clearRect(0,0,FW,FH);
      for(j=0;j<blobs.length;j++){
        b=blobs[j];b.x+=b.vx*dt*k*SC;b.y+=(b.vy+Math.sin(t/4000+b.ph)*4)*dt*SC;
        if(b.x>FW+b.r)b.x=-b.r;else if(b.x<-b.r)b.x=FW+b.r;
        if(b.y>FH+b.r*.5)b.y=-b.r*.5;else if(b.y<-b.r*.5)b.y=FH+b.r*.5;
        a=base*b.a*(1+pulse*.9)*(.8+.2*Math.sin(t/3000+b.ph));
        fogCx.globalAlpha=Math.min(1,a);fogCx.drawImage(sp,b.x-b.r,b.y-b.r,b.r*2,b.r*2);
      }
      /* percikan emas / biru kecil yang berkelip pelan */
      var stImg=starSprite(light?'43,63,214':'242,182,61');
      for(j=0;j<fogStars.length;j++){
        var st=fogStars[j],tw=.5+.5*Math.sin(t/1000*st.sp+st.ph),d=st.s*4.26;a=(light?.35:.55)*tw*tw;
        if(a<.01)continue;
        fogCx.globalAlpha=a;fogCx.drawImage(stImg,st.x-d/2,st.y-d/2,d,d);
      }
      fogCx.globalAlpha=1;
    }
    function draw(t,dt){
      var sy=window.scrollY||0,
          constOp=Math.max(.35,1-sy/(H*1.8)),
          fogOp=Math.max(.4,1-sy/(H*1.4)),
          lc=light?'43,63,214':'160,170,232',sc=light?'43,63,214':'242,182,61',
          A=light?.17:.24,i,j,a,b,dx,dy,dd,L2=LINK*LINK,str=0,n=stars.length;

      if(t-lastFog>=(pulse>0?28:55)||lastFog<0){
        var fdt=lastFog<0?0:Math.min(.09,(t-lastFog)/1000);
        lastFog=t;renderFog(t,fdt);
      }
      cx.clearRect(0,0,W,H);
      cx.globalAlpha=constOp;
      if(active)str=ptype==='touch'?Math.max(0,1-(t-lastMove)/2200):1;
      for(i=0;i<n;i++){
        a=stars[i];
        if(dt){a.x+=a.vx*dt;a.y+=a.vy*dt;if(a.x<-10)a.x=W+10;else if(a.x>W+10)a.x=-10;if(a.y<-10)a.y=H+10;else if(a.y>H+10)a.y=-10;}
        px[i]=a.x;py[i]=((a.y-sy*a.d*.12)%H+H)%H;
      }
      for(b=0;b<NB;b++)bk[b].length=0;
      for(i=0;i<n;i++){
        for(j=i+1;j<n;j++){
          dx=px[i]-px[j];dy=py[i]-py[j];dd=dx*dx+dy*dy;
          if(dd<L2){b=Math.min(NB-1,((1-Math.sqrt(dd)/LINK)*NB)|0);bk[b].push(i,j);}
        }
      }
      cx.lineWidth=1;
      for(b=0;b<NB;b++){
        var L=bk[b];if(!L.length)continue;
        cx.strokeStyle='rgba('+lc+','+((b+.5)/NB*A).toFixed(3)+')';cx.beginPath();
        for(j=0;j<L.length;j+=2){cx.moveTo(px[L[j]],py[L[j]]);cx.lineTo(px[L[j+1]],py[L[j+1]]);}
        cx.stroke();
      }
      for(i=0;i<n;i++){
        a=stars[i];var near=0;
        if(str>0){dx=px[i]-mx;dy=py[i]-my;dd=dx*dx+dy*dy;
          if(dd<CLINK*CLINK){dd=Math.sqrt(dd);near=(1-dd/CLINK)*str;cx.strokeStyle='rgba('+sc+','+(near*.55).toFixed(3)+')';cx.lineWidth=1.1;cx.beginPath();cx.moveTo(px[i],py[i]);cx.lineTo(mx,my);cx.stroke();}}
        var tw=.6+.4*Math.sin(t/900+a.ph);
        cx.fillStyle='rgba('+sc+','+Math.min(1,(.5*tw+near*.5)).toFixed(2)+')';
        cx.beginPath();cx.arc(px[i],py[i],a.r*(1+near*.9),0,6.2832);cx.fill();
        if(near>.35){cx.fillStyle='rgba('+sc+','+(near*.12).toFixed(2)+')';cx.beginPath();cx.arc(px[i],py[i],a.r*5,0,6.2832);cx.fill();}
      }
      if(str>0){
        cx.strokeStyle='rgba('+sc+','+(.55*str).toFixed(2)+')';cx.lineWidth=1.2;cx.beginPath();cx.arc(mx,my,5,0,6.2832);cx.stroke();
        cx.fillStyle='rgba('+sc+','+(.8*str).toFixed(2)+')';cx.beginPath();cx.arc(mx,my,1.6,0,6.2832);cx.fill();
      }
      cx.globalAlpha=fogOp;
      cx.drawImage(fogCv,0,0,W,H);
      cx.globalAlpha=1;
    }
    function frame(now){
      if(!running)return;
      var gap=(active&&now-lastMove<900)?(window.__kLite?32:18):(pulse>0||now-lastScrollTime<300?30:44);
      if(window.__kSkip(now,last,gap)){requestAnimationFrame(frame);return;}
      var dt=Math.min(.06,(now-last)/1000||0);last=now;
      if(pulse>0)pulse=Math.max(0,pulse-dt*.5);
      draw(now,dt);requestAnimationFrame(frame);
    }
    init();
    var lw=innerWidth,lh=innerHeight;
    onResize(function(){
      if(innerWidth===lw&&Math.abs(innerHeight-lh)<160)return;
      lw=innerWidth;lh=innerHeight;init();if(reduce)draw(0,0);
    });
    onTheme(function(){lastFog=-999;if(reduce)draw(0,0);});
    if(!reduce){
      addEventListener('pointermove',function(e){mx=e.clientX;my=e.clientY;lastMove=performance.now();ptype=e.pointerType||'mouse';active=true;},{passive:true});
      document.documentElement.addEventListener('mouseleave',function(){active=false;});
      document.addEventListener('visibilitychange',function(){
        if(document.hidden){running=false;}else if(!running){running=true;last=performance.now();requestAnimationFrame(frame);}
      });
      requestAnimationFrame(frame);
    }else draw(0,0);
  })();

  /* ===== 6. Scroll reveal, progress bar Pac-Man, jejak percikan kursor ===== */
  if(!reduce&&'IntersectionObserver' in window){
    try{
      var els=[];
      Array.prototype.forEach.call(document.querySelectorAll('main > section'),function(sec){
        Array.prototype.forEach.call(sec.children,function(ch){
          if(ch.classList.contains('grid'))Array.prototype.forEach.call(ch.children,function(c){els.push(c);});
          else els.push(ch);
        });
      });
      els.forEach(function(e){e.classList.add('kr');});
      root.classList.add('kjs');
      var revIo=new IntersectionObserver(function(entries){
        var n=0;
        entries.forEach(function(en){
          if(!en.isIntersecting)return;
          en.target.style.animationDelay=(n++*90)+'ms';
          en.target.classList.add('in');revIo.unobserve(en.target);
        });
      },{threshold:.1,rootMargin:'0px 0px -6% 0px'});
      els.forEach(function(e){revIo.observe(e);});
      setTimeout(function(){els.forEach(function(e){e.classList.add('in');});},3000);

      /* Kipas kartu sertifikat (.kfan) & kilau satu kali banner Finalist (.kglint) */
      var fxTargets=[['.certs','kfan'],['.banner','kglint']].map(function(p){
        var el=document.querySelector(p[0]);return el?{el:el,cls:p[1]}:null;
      }).filter(Boolean);
      if(fxTargets.length){
        var fxIo=new IntersectionObserver(function(es){
          es.forEach(function(en){
            if(!en.isIntersecting)return;
            for(var i=0;i<fxTargets.length;i++)if(fxTargets[i].el===en.target)en.target.classList.add(fxTargets[i].cls);
            fxIo.unobserve(en.target);
          });
        },{threshold:.2,rootMargin:'0px 0px -6% 0px'});
        fxTargets.forEach(function(f){fxIo.observe(f.el);});
        setTimeout(function(){fxTargets.forEach(function(f){f.el.classList.add(f.cls);});},3500);
      }
    }catch(err){root.classList.remove('kjs');}
  }

  (function(){
    var bar=document.getElementById('kprog'),pac=document.getElementById('kpac');
    if(!bar||!pac)return;
    var lastY=0,maxH=1,vw=innerWidth,movT=0,isBack=false;
    function prog(){
      var y=scrollY,p=Math.min(1,Math.max(0,y/maxH)),px=p*(vw-24);
      bar.style.setProperty('--sx',((px+12)/vw).toFixed(4));
      bar.style.setProperty('--px',px.toFixed(1)+'px');
      bar.style.setProperty('--dx',(px+28).toFixed(1)+'px');
      if(y>lastY+1&&isBack){isBack=false;pac.classList.remove('back');}
      else if(y<lastY-1&&!isBack){isBack=true;pac.classList.add('back');}
      lastY=y;
    }
    function measProg(){vw=Math.max(24,innerWidth);maxH=Math.max(1,document.documentElement.scrollHeight-innerHeight);prog();}
    onScrollRaw(function(){bar.classList.add('mov');clearTimeout(movT);movT=setTimeout(function(){bar.classList.remove('mov');},200);});
    onScrollRaf(prog);
    onRelayout(measProg);
    if('ResizeObserver' in window)new ResizeObserver(measProg).observe(document.body);
    measProg();
  })();

  (function(){
    var cv=document.getElementById('kspark');
    if(!cv||reduce||!finePointer)return;
    var cx=cv.getContext('2d'),dpr=Math.min(1.5,devicePixelRatio||1),parts=[],lx=-99,ly=-99,run=false,lastT=0;
    function fit(){cv.width=Math.round(innerWidth*dpr);cv.height=Math.round(innerHeight*dpr);cx.setTransform(dpr,0,0,dpr,0,0);}
    fit();onResize(fit);
    function star(x,y,r){
      cx.beginPath();cx.moveTo(x,y-r*1.8);cx.lineTo(x+r*.45,y-r*.45);cx.lineTo(x+r*1.8,y);cx.lineTo(x+r*.45,y+r*.45);
      cx.lineTo(x,y+r*1.8);cx.lineTo(x-r*.45,y+r*.45);cx.lineTo(x-r*1.8,y);cx.lineTo(x-r*.45,y-r*.45);cx.closePath();cx.fill();
    }
    function loop(now){
      var dt=Math.min(.05,(now-lastT)/1000||0);lastT=now;
      cx.clearRect(0,0,innerWidth,innerHeight);
      var col=light?'43,63,214':'242,182,61',k;
      for(k=parts.length-1;k>=0;k--){
        var q=parts[k];q.life-=dt;
        if(q.life<=0){parts.splice(k,1);continue;}
        q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=40*dt;
        var a=Math.min(1,q.life/q.max*1.6);
        cx.fillStyle='rgba('+col+','+(a*.9).toFixed(3)+')';
        star(q.x,q.y,q.r*(.5+.5*a));
      }
      if(parts.length)requestAnimationFrame(loop);
      else{run=false;cx.clearRect(0,0,innerWidth,innerHeight);cv.style.display='none';}
    }
    addEventListener('mousemove',function(e){
      var dx=e.clientX-lx,dy=e.clientY-ly;
      if(dx*dx+dy*dy<26*26)return;
      lx=e.clientX;ly=e.clientY;
      var m=1+(Math.random()<.4?1:0),j;
      for(j=0;j<m;j++)parts.push({x:lx+(Math.random()-.5)*10,y:ly+(Math.random()-.5)*10,vx:(Math.random()-.5)*36,vy:-10+Math.random()*16,r:1.1+Math.random()*1.7,life:.75,max:.75});
      if(parts.length>70)parts.splice(0,parts.length-70);
      if(!run){run=true;cv.style.display='block';lastT=performance.now();requestAnimationFrame(loop);}
    },{passive:true});
  })();

  /* ===== 7. Intro konstelasi "egi.", parallax avatar, kejutan kartu The Fool ===== */
  (function(){
    var stage=document.querySelector('.stage'),av=document.querySelector('.avatar'),intro=document.getElementById('kintro');
    if(intro){
      if(reduce)intro.remove();
      else{
        var cv=document.getElementById('kicv'),sub=document.getElementById('kisub'),cx=cv.getContext('2d'),
            dpr=Math.min(window.__kLite?1.25:1.5,window.devicePixelRatio||1),W=innerWidth,H=innerHeight,
            loaded=document.readyState==='complete',exiting=false,pts=[],links=[],t0=0,exitT=0,subOn=false,colPre='rgba(242,182,61,';
        if(!loaded)addEventListener('load',function(){loaded=true;});
        var toPre=function(hex){
          var h=(hex||'').replace('#','');if(h.length===3)h=h.replace(/(.)/g,'$1$1');
          var n=parseInt(h,16);if(isNaN(n)||h.length!==6)return 'rgba(242,182,61,';
          return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+',';
        };
        var startExit=function(){
          if(exiting)return;exiting=true;exitT=performance.now();
          intro.classList.add('out');
          if(hero){hero.classList.add('kheroin');setTimeout(function(){hero.classList.remove('kheroin');},1400);}
          setTimeout(function(){if(intro.parentNode)intro.remove();},1500);
        };
        var build=function(){
          W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cx.setTransform(dpr,0,0,dpr,0,0);
          var cs=getComputedStyle(root);
          colPre=toPre((cs.getPropertyValue(light?'--hi':'--gold')||'').trim()||(light?'#2B3FD6':'#F2B63D'));
          var off=document.createElement('canvas'),oc=off.getContext('2d'),fam='"Bricolage Grotesque","DM Sans",system-ui,sans-serif',txt='egi.';
          oc.font='800 100px '+fam;
          var tw=oc.measureText(txt).width||200,fs=100*Math.min(W*.72,760)/tw,
              ow=Math.max(40,Math.min(W,Math.ceil(fs*4.2))),oh=Math.max(40,Math.min(H,Math.ceil(fs*1.35))),
              ox=(W-ow)/2,oy=H/2-fs*.72,base=H/2+fs*.2;
          off.width=ow;off.height=oh;
          oc.font='800 '+fs+'px '+fam;oc.textAlign='center';oc.textBaseline='alphabetic';
          oc.fillStyle='#000';oc.fillText(txt,ow/2,base-oy);
          var data=oc.getImageData(0,0,ow,oh).data,step,cand,x,y;
          var sample=function(st){
            var out=[],row=0,hs=st*.866;
            for(y=0,row=0;y<oh;y+=hs,row++){
              for(x=((row%2)?st/2:0);x<ow;x+=st){
                var ix=x|0,iy=y|0;
                if(data[(iy*ow+ix)*4+3]>128)out.push([ox+x,oy+y]);
              }
            }
            return out;
          };
          for(step=Math.max(5,Math.floor(fs/24));step<40;step+=1){cand=sample(step);if(cand.length<=420)break;}
          pts=cand.map(function(q){
            var ang=Math.random()*6.2832,dist=Math.max(W,H)*(.45+Math.random()*.4);
            return {tx:q[0],ty:q[1],sx:W/2+Math.cos(ang)*dist,sy:H/2+Math.sin(ang)*dist,d:Math.random()*380,
                    sw:20+Math.random()*60,sa:Math.random()*6.2832,r:Math.max(1.6,step*.23),ph:Math.random()*6.2832,
                    vx:(Math.random()-.5)*W*.5,vy:(Math.random()-.5)*H*.5,x:0,y:0};
          });
          links=[];var L=step*1.2,i,j,dx,dy;
          for(i=0;i<pts.length;i++)for(j=i+1;j<pts.length;j++){dx=pts[i].tx-pts[j].tx;dy=pts[i].ty-pts[j].ty;if(dx*dx+dy*dy<=L*L)links.push([i,j]);}
          sub.style.top=Math.min(H-40,base+fs*.26+14)+'px';
        };
        var frame=function(now){
          if(!intro.parentNode)return;
          if(!t0)t0=now;
          var t=now-t0,i,p,e,eo,exitP=exiting?Math.min(1,(now-exitT)/650):0,sw;
          cx.clearRect(0,0,W,H);
          for(i=0;i<pts.length;i++){
            p=pts[i];e=Math.max(0,Math.min(1,(t-p.d)/820));eo=1-Math.pow(1-e,3);sw=(1-eo)*p.sw;
            p.x=p.sx+(p.tx-p.sx)*eo+Math.cos(p.sa)*sw;p.y=p.sy+(p.ty-p.sy)*eo+Math.sin(p.sa)*sw;
            if(exitP>0){p.x+=p.vx*exitP*exitP;p.y+=p.vy*exitP*exitP;}
            p.e=eo;
          }
          var ready=Math.max(0,Math.min(1,(t-850)/450))*(1-exitP);
          if(ready>0){
            cx.strokeStyle=colPre+(.38*ready).toFixed(3)+')';cx.lineWidth=1.1;cx.beginPath();
            for(i=0;i<links.length;i++){var a=pts[links[i][0]],b=pts[links[i][1]];cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);}
            cx.stroke();
          }
          var band=-.25*W+Math.max(0,(t-1050)/480)*1.5*W,inBand=t>1050&&t<1700,ib=[[],[],[],[],[],[],[],[]],b,BL,rr;
          for(i=0;i<pts.length;i++){
            p=pts[i];
            var hi=inBand?Math.max(0,1-Math.abs(p.tx-band)/90):0,
                al=Math.min(1,(.55+.3*Math.sin(t/260+p.ph))*Math.min(1,p.e*1.4+.1)*(1-exitP)+hi*.6);
            if(al<=0.02)continue;
            rr=p.r*(1+hi*.9);
            b=Math.min(7,(al*8)|0);ib[b].push(p.x,p.y,rr);
            if(hi>.3){cx.fillStyle=colPre+(hi*.16).toFixed(2)+')';cx.beginPath();cx.arc(p.x,p.y,p.r*4,0,6.2832);cx.fill();}
          }
          for(b=0;b<8;b++){
            BL=ib[b];if(!BL.length)continue;
            cx.fillStyle=colPre+((b+.6)/8).toFixed(2)+')';cx.beginPath();
            for(i=0;i<BL.length;i+=3){cx.moveTo(BL[i]+BL[i+2],BL[i+1]);cx.arc(BL[i],BL[i+1],BL[i+2],0,6.2832);}
            cx.fill();
          }
          if(!subOn&&t>1000&&!exiting){subOn=true;sub.style.opacity='1';}
          if(!exiting&&t>1550&&loaded)startExit();
          requestAnimationFrame(frame);
        };
        var started=false,go=function(){if(started)return;started=true;build();requestAnimationFrame(frame);};
        onFontsReady(function(){
          if(document.fonts&&document.fonts.load)document.fonts.load('800 100px "Bricolage Grotesque"').then(go,go);
          else go();
        });
        setTimeout(go,900);
        intro.addEventListener('click',startExit);
        setTimeout(startExit,3800);
      }
    }

    if(!reduce&&stage&&hero&&finePointer){
      var raf=false,mx=0,my=0,sRect=null;
      var dropS=function(){sRect=null;};
      onScrollRaw(dropS);onRelayout(dropS);
      var apply=function(){stage.style.setProperty('--mx',mx.toFixed(3));stage.style.setProperty('--my',my.toFixed(3));raf=false;};
      hero.addEventListener('pointermove',function(e){
        var r=sRect||(sRect=stage.getBoundingClientRect());
        mx=Math.max(-1,Math.min(1,(e.clientX-(r.left+r.width/2))/Math.max(260,r.width*1.1)));
        my=Math.max(-1,Math.min(1,(e.clientY-(r.top+r.height/2))/Math.max(260,r.height*1.1)));
        if(!raf){raf=true;requestAnimationFrame(apply);}
      },{passive:true});
      hero.addEventListener('pointerleave',function(){mx=0;my=0;if(!raf){raf=true;requestAnimationFrame(apply);}});
    }

    if(av){
      var hits=[],open=false;
      /* panaskan gambar kartu begitu avatar pertama kali diklik */
      av.addEventListener('click',function(){try{var i=new Image();i.decoding='async';i.src=window.__FOOL.src;window.__kFoolWarm=i;}catch(e){}},{once:true});
      var show=function(){
        if(open||!window.__FOOL)return;open=true;
        window.__kPulse();if(window.__kSfx)window.__kSfx('mystic');
        var IW=1152,IH=2586,CH=Math.round(Math.min(innerHeight*.78,innerWidth*.86*IH/IW)),CW=Math.round(CH*IW/IH),
            ov=document.createElement('div'),im=document.createElement('img'),closed=false;
        ov.className='kdlg';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','The Fool');
        im.src=window.__FOOL.src;im.alt='The Fool tarot card';im.width=CW;im.height=CH;im.style.cssText='width:'+CW+'px;height:'+CH+'px';
        ov.appendChild(im);document.body.appendChild(ov);
        ov.animate([{opacity:0},{opacity:1}],{duration:300,fill:'forwards'});
        if(!reduce)im.animate([
          {opacity:0,transform:'translateY(60px) rotateY(90deg) scale(.8)'},
          {opacity:1,transform:'translateY(0) rotateY(0deg) scale(1)'}
        ],{duration:750,easing:'cubic-bezier(.2,.9,.3,1.12)',fill:'both'});
        var close=function(){
          if(closed)return;closed=true;removeEventListener('keydown',key);
          var o=ov.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});
          o.onfinish=function(){ov.remove();open=false;if(window.__kSfx)window.__kSfx('mysticEnd');};
        };
        var key=function(e){if(e.key==='Escape')close();};
        ov.addEventListener('click',close);addEventListener('keydown',key);
        setTimeout(close,4200);
      };
      av.addEventListener('click',function(){
        var now=Date.now();hits.push(now);
        hits=hits.filter(function(t){return now-t<2200;});
        if(hits.length>=5){hits=[];show();}
      });
    }
  })();

  /* ===== 8. Judul section acak saat masuk layar ===== */
  if(!reduce&&'IntersectionObserver' in window){
    var scramble=function(el){
      var txt=el.textContent,len=txt.length,t0=performance.now(),lastS=0,dur=Math.min(1100,450+len*38);
      el.setAttribute('aria-label',txt);el.classList.add('kscr');
      if(window.__kSfx)window.__kSfx('scramble');
      (function step(now){
        var p=Math.min(1,(now-t0)/dur);
        if(p<1){
          if(now-lastS>=32){lastS=now;el.textContent=mix(txt,Math.floor(p*p*len));}
          requestAnimationFrame(step);
        }else{el.textContent=txt;el.classList.remove('kscr');}
      })(t0);
    };
    var hs=[].filter.call(document.querySelectorAll('main section h2, .cta-body h2'),function(h){return h.childNodes.length===1&&h.firstChild.nodeType===3;});
    var scrIo=new IntersectionObserver(function(entries){
      entries.forEach(function(en){if(en.isIntersecting){scrIo.unobserve(en.target);scramble(en.target);}});
    },{threshold:.1,rootMargin:'0px 0px -6% 0px'});
    hs.forEach(function(h){scrIo.observe(h);});
  }

  /* ===== 9. Jam saku di footer ===== */
  (function(){
    var h=document.getElementById('kwh'),m=document.getElementById('kwm'),sc=document.getElementById('kws'),w=document.getElementById('kwatch');
    if(!h||!m||!sc||!w)return;
    var ah=0,am=0,as=0,spin=false,wasOff=false;
    function mono(prev,real){var n=Math.round((prev-real)/360),a=real+360*n;if(a<prev-.001)a+=360;return a;}
    function set(el,a){el.style.transform='rotate('+a.toFixed(2)+'deg)';}
    function tick(first){
      var d=new Date(),sec=d.getSeconds(),min=d.getMinutes(),hr=d.getHours()%12;
      var rh=hr*30+min*.5,rm=min*6+sec*.1,rs=sec*6;
      ah=first?rh:mono(ah,rh);am=first?rm:mono(am,rm);
      if(!spin)as=first?rs:mono(as,rs);
      set(h,ah);set(m,am);if(!spin)set(sc,as);
      if(sec===0||first)w.setAttribute('aria-label','Pocket watch showing '+String(d.getHours()).padStart(2,'0')+':'+String(min).padStart(2,'0'));
    }
    function snap(){
      [h,m,sc].forEach(function(e){e.style.transition='none';});
      tick(true);void w.offsetWidth;
      [h,m,sc].forEach(function(e){e.style.transition='';});
    }
    snap();
    (function loop(){
      var off=document.hidden||w.hasAttribute('data-koff');
      if(off)wasOff=true;else{if(wasOff){wasOff=false;snap();}else tick(false);}
      setTimeout(loop,1000-(Date.now()%1000)+8);
    })();
    w.addEventListener('click',function(){
      if(spin)return;spin=true;
      window.__kPulse();
      as+=720;sc.style.transition='transform 1.4s cubic-bezier(.2,.8,.2,1)';set(sc,as);
      setTimeout(function(){
        sc.style.transition='';spin=false;
        var d=new Date();as=mono(as,d.getSeconds()*6);set(sc,as);
      },1500);
    });
  })();

  /* ===== 10. Pemilih warna aksen ===== */
  (function(){
    var ACC={
      violet:{dark:{a:'#B794F6',h:'#CDBBFA',o:'#1B1440'},light:{a:'#6D3FD6',h:'#6D3FD6',o:'#FFFFFF'}},
      emerald:{dark:{a:'#4ADE9A',h:'#8CF0C2',o:'#06281A'},light:{a:'#0E9F6E',h:'#0E9F6E',o:'#FFFFFF'}},
      rose:{dark:{a:'#FF7AA8',h:'#FFB3CE',o:'#3A0A1F'},light:{a:'#D6336C',h:'#D6336C',o:'#FFFFFF'}}
    };
    var dots=[].slice.call(document.querySelectorAll('.kdot')),curAcc=store('kacc')||'auto';
    if(curAcc!=='auto'&&!ACC[curAcc])curAcc='auto';
    function paint(){
      var vars=['--acc','--hi','--gold','--on-acc','--on-gold'];
      if(curAcc==='auto')vars.forEach(function(v){root.style.removeProperty(v);});
      else{
        var c=ACC[curAcc][light?'light':'dark'];
        root.style.setProperty('--acc',c.a);root.style.setProperty('--hi',c.h);root.style.setProperty('--gold',c.a);
        root.style.setProperty('--on-acc',c.o);root.style.setProperty('--on-gold',c.o);
      }
      dots.forEach(function(d){d.setAttribute('aria-pressed',d.getAttribute('data-a')===curAcc?'true':'false');});
    }
    function drop(el){
      if(reduce)return;
      var r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,
          R=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))),d=document.createElement('div'),
          col=getComputedStyle(root).getPropertyValue('--acc').trim()||'#F2B63D';
      d.className='kdrop';
      d.style.cssText='left:'+(x-R)+'px;top:'+(y-R)+'px;width:'+(2*R)+'px;height:'+(2*R)+'px;background:radial-gradient(circle,transparent 55%,'+col+' 100%);opacity:0';
      document.body.appendChild(d);
      var an=d.animate([{transform:'scale(0)',opacity:.55},{transform:'scale(1)',opacity:0}],{duration:900,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'});
      an.onfinish=function(){d.remove();};
    }
    dots.forEach(function(d){
      d.addEventListener('click',function(){
        var a=d.getAttribute('data-a');if(a===curAcc)return;
        curAcc=a;store('kacc',a);paint();drop(d);
      });
    });
    paint();
    onTheme(paint);
  })();

  /* ===== 11. Header kaca & tulisan raksasa "kleireez" ===== */
  (function(){
    var hdr=document.querySelector('header.top');
    if(hdr){
      var lastY=window.scrollY,isS=false,isH=false;
      var measure=function(){isH=false;hdr.classList.remove('kh-h');root.style.setProperty('--kh',hdr.offsetHeight+'px');};
      var upd=function(){
        var y=window.scrollY,s=y>24;
        if(s!==isS){isS=s;hdr.classList.toggle('kh-s',s);}
        var dy=y-lastY;
        if(Math.abs(dy)<6)return;
        if(dy>0&&y>260&&!isH&&!hdr.matches(':focus-within')){isH=true;hdr.classList.add('kh-h');}
        else if((dy<0||y<=120)&&isH){isH=false;hdr.classList.remove('kh-h');}
        lastY=y;
      };
      measure();upd();
      onRelayout(measure);
      onScrollRaf(upd);
      hdr.addEventListener('focusin',function(){isH=false;hdr.classList.remove('kh-h');});
    }

    var bands=[],mainEl=document.querySelector('main');
    if(mainEl){
      [['tech-stack',1],['about',-1]].forEach(function(cfg){
        var sec=document.getElementById(cfg[0]);if(!sec)return;
        var b=document.createElement('div'),in_=document.createElement('div'),k;
        b.className='kgiant';b.setAttribute('aria-hidden','true');
        for(k=0;k<9;k++){var sp=document.createElement('span');sp.textContent='kleireez';in_.appendChild(sp);}
        b.appendChild(in_);sec.parentNode.insertBefore(b,sec);
        bands.push({el:b,inner:in_,dir:cfg[1],vis:false,cy:0});
      });
      if(!reduce&&bands.length&&'IntersectionObserver' in window){
        var vh=innerHeight;
        var mv=function(){
          var sy=scrollY;
          for(var i=0;i<bands.length;i++){
            var b=bands[i];if(!b.vis)continue;
            var p=(b.cy-sy)-vh/2;
            b.inner.style.transform='translate3d('+(p*.7*b.dir).toFixed(1)+'px,0,0)';
          }
        };
        var measBands=function(){
          vh=innerHeight;
          bands.forEach(function(b){b.cy=docTop(b.el)+b.el.offsetHeight/2;});
          mv();
        };
        var bio=new IntersectionObserver(function(es){
          es.forEach(function(e){for(var i=0;i<bands.length;i++)if(bands[i].el===e.target)bands[i].vis=e.isIntersecting;});
          mv();
        },{rootMargin:'120px 0px'});
        bands.forEach(function(b){bio.observe(b.el);});
        onScrollRaf(mv);
        onRelayout(measBands);
        measBands();
      }
    }
  })();

  /* ===== 12. Suara Web Audio ===== */
  (function(){
    var SOUND_DEFAULT='sfx',ORDER=['off','sfx','full'];
    var state=store('ksound');if(ORDER.indexOf(state)<0)state=SOUND_DEFAULT;
    var btn=document.getElementById('ksound'),AC=null,master,sfx,amb,noiseBuf,ambNodes=null,last={};
    if(!btn)return;

    function ensure(){
      if(AC)return AC;
      var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
      try{AC=new C();}catch(e){return null;}
      var comp=AC.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=6;
      master=AC.createGain();master.gain.value=.55;
      sfx=AC.createGain();sfx.gain.value=1;
      amb=AC.createGain();amb.gain.value=0;
      sfx.connect(master);amb.connect(master);master.connect(comp);comp.connect(AC.destination);
      /* Buffer noise 0.35 detik cukup karena src.loop=true; 5.7x lebih ringan saat inisialisasi */
      var n=Math.round(AC.sampleRate*.35),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0),i;
      for(i=0;i<n;i++)d[i]=Math.random()*2-1;
      noiseBuf=b;
      return AC;
    }
    function wake(){
      var a=ensure();
      if(a&&a.state!=='running'){try{var p=a.resume();if(p&&p.catch)p.catch(function(){});}catch(e){}}
      return a;
    }
    function live(){return state!=='off'&&AC&&AC.state==='running';}
    function gate(key,ms){var n=performance.now();if(last[key]&&n-last[key]<ms)return false;last[key]=n;return true;}

    function env(g,t,a,d,v){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
    function tone(o){
      var t=AC.currentTime+(o.t||0),d=o.d||.15,a=o.a||.004,osc=AC.createOscillator(),g=AC.createGain();
      osc.type=o.type||'sine';osc.frequency.setValueAtTime(o.f,t);
      if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+d);
      env(g,t,a,d,o.v||.1);osc.connect(g);
      if(o.lp){var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;g.connect(f);f.connect(sfx);}else g.connect(sfx);
      osc.start(t);osc.stop(t+a+d+.05);
    }
    function noise(o){
      var t=AC.currentTime+(o.t||0),src=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
      src.buffer=noiseBuf;src.loop=true;f.type=o.ft||'bandpass';f.Q.value=o.q||1.1;
      f.frequency.setValueAtTime(o.f1,t);f.frequency.exponentialRampToValueAtTime(o.f2,t+o.d);
      env(g,t,o.a||.02,o.d,o.v||.1);src.connect(f);f.connect(g);g.connect(sfx);
      src.start(t,Math.random()*.3);src.stop(t+(o.a||.02)+o.d+.1);
    }
    function bell(f,v,t,len){
      var P=[[1,1],[2.76,.45],[5.4,.22],[8.93,.1]],k;len=len||1.4;
      for(k=0;k<P.length;k++)tone({f:f*P[k][0],d:len/(1+k*.8),v:(v||.08)*P[k][1],a:.003,t:t||0});
    }
    function tick(v){v=v||.07;noise({f1:3500,f2:7000,d:.03,v:v,ft:'highpass',q:.7,a:.002});tone({f:1800,to:900,d:.035,v:v*.7,a:.002});}

    var S={
      click:function(){if(gate('click',40))tick(.08);},
      hover:function(){if(gate('hover',90))tone({f:2400,to:2000,d:.04,v:.025,a:.002});},
      nav:function(){if(gate('nav',200))tone({f:660,to:660,d:.28,v:.05,type:'triangle',lp:2400});},
      theme:function(toLight){
        if(toLight)noise({f1:300,f2:3600,d:.85,v:.11,q:.9,a:.12});
        else noise({f1:3600,f2:260,d:.85,v:.11,q:.9,a:.12});
      },
      themeSwap:function(isLight){
        if(isLight){[1046.5,1318.5,1568,2093].forEach(function(f,i){bell(f,.07,i*.065,1.1);});}
        else{bell(392,.09,0,1.6);bell(293.7,.08,.12,1.8);tone({f:90,to:45,d:.55,v:.22,a:.01});}
      },
      dot:function(i){var N=[523.3,659.3,784,880][i%4]||523.3;bell(N,.07,0,1.1);tone({f:N*2,to:N*4,d:.18,v:.03,t:.02});},
      avatar:function(n){var N=[392,440,523.3,587.3,659.3][Math.min(n,5)-1]||392;tone({f:N,d:.35,v:.09,type:'triangle',lp:2600});tone({f:N*2,d:.2,v:.03});},
      mystic:function(){
        noise({f1:250,f2:3200,d:1,v:.1,q:.8,a:.3});tone({f:180,to:720,d:1,v:.06,type:'triangle',a:.2,lp:1500});
        bell(293.7,.09,.95,2.4);bell(440,.07,1.0,2.4);bell(587.3,.07,1.05,2.4);
      },
      mysticEnd:function(){tone({f:520,to:200,d:.5,v:.06,type:'triangle',lp:1500});},
      watch:function(){
        var T=[0,.07,.15,.24,.34,.46,.6,.78,1,1.25],k;
        for(k=0;k<T.length;k++){(function(tt,kk){tone({f:kk%2?760:1020,to:kk%2?520:700,d:.05,v:.09,t:tt,a:.002,type:'square',lp:3200});})(T[k],k);}
        noise({f1:700,f2:2800,d:1.3,v:.04,q:1.4,a:.1});bell(1318.5,.06,1.4,1.2);
      },
      scramble:function(){var k;for(k=0;k<7;k++)tone({f:1500+Math.random()*2200,d:.03,v:.03,t:k*.055,a:.002,type:'square',lp:4000});},
      toTop:function(){tone({f:300,to:900,d:.3,v:.07,type:'triangle',lp:2500});},
      waka:function(up){if(gate('waka',110))tone({f:up?280:560,to:up?560:280,d:.1,v:.026,type:'square',lp:1800,a:.004});},
      toggle:function(mode){
        if(mode==='off')tone({f:660,to:330,d:.22,v:.07,type:'triangle'});
        else{tone({f:520,d:.12,v:.07,type:'triangle'});tone({f:780,d:.2,v:.07,type:'triangle',t:.09});if(mode==='full')tone({f:1040,d:.26,v:.06,type:'triangle',t:.18});}
      }
    };
    function play(name,arg){if(!live())return;try{S[name](arg);}catch(e){}}
    window.__kSfx=play;

    function ambOn(){
      if(ambNodes||!AC)return;
      var t=AC.currentTime,lp=AC.createBiquadFilter();
      lp.type='lowpass';lp.frequency.value=light?900:420;lp.connect(amb);
      var oscs=[[55,'sine',.5],[82.41,'sine',.35],[110.2,'triangle',.16],[164.8,'sine',.1]].map(function(c){
        var o=AC.createOscillator(),g=AC.createGain();o.type=c[1];o.frequency.value=c[0];g.gain.value=c[2];o.connect(g);g.connect(lp);o.start();return o;
      });
      var lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.07;lg.gain.value=150;lfo.connect(lg);lg.connect(lp.frequency);lfo.start();
      var ns=AC.createBufferSource(),nf=AC.createBiquadFilter(),ng=AC.createGain(),l2=AC.createOscillator(),l2g=AC.createGain();
      ns.buffer=noiseBuf;ns.loop=true;nf.type='bandpass';nf.frequency.value=520;nf.Q.value=.8;ng.gain.value=.16;
      l2.frequency.value=.11;l2g.gain.value=.12;l2.connect(l2g);l2g.connect(ng.gain);l2.start();
      ns.connect(nf);nf.connect(ng);ng.connect(lp);ns.start();
      amb.gain.cancelScheduledValues(t);amb.gain.setValueAtTime(amb.gain.value,t);amb.gain.linearRampToValueAtTime(.16,t+3);
      ambNodes={oscs:oscs,lfo:lfo,l2:l2,ns:ns,lp:lp};
    }
    function ambOff(){
      if(!ambNodes||!AC)return;
      var t=AC.currentTime,n=ambNodes;ambNodes=null;
      amb.gain.cancelScheduledValues(t);amb.gain.setValueAtTime(amb.gain.value,t);amb.gain.linearRampToValueAtTime(0,t+1.2);
      setTimeout(function(){try{n.oscs.forEach(function(o){o.stop();});n.lfo.stop();n.l2.stop();n.ns.stop();}catch(e){}},1500);
    }

    var LABEL={off:'Sound: off. Click to change',sfx:'Sound: effects on. Click to change',full:'Sound: effects and ambience on. Click to change'};
    function paintBtn(){btn.setAttribute('data-state',state);btn.setAttribute('aria-label',LABEL[state]);btn.title=LABEL[state];}
    function setState(n){
      state=n;store('ksound',n);paintBtn();
      if(!AC)return;
      if(n==='full')ambOn();else ambOff();
    }
    paintBtn();
    btn.addEventListener('click',function(){
      var a=wake();if(!a)return;
      var next=ORDER[(ORDER.indexOf(state)+1)%ORDER.length];
      if(next==='off'){if(live())try{S.toggle('off');}catch(e){}setState('off');}
      else{
        setState(next);
        var go=function(){try{S.toggle(next);}catch(e){}};
        if(a.state==='running')go();else{var p=a.resume();if(p&&p.then)p.then(go).catch(function(){});}
      }
    });

    /* Lepas listener pembuka audio begitu AudioContext sudah running agar tidak jalan di tiap ketukan berikutnya */
    var armed=false;
    function unlock(){
      if(state==='off')return;
      var a=wake();
      if(state==='full'&&a&&!ambNodes)ambOn();
      if(a&&a.state==='running')disarm();
    }
    function arm(){
      if(armed)return;armed=true;
      document.addEventListener('pointerdown',unlock,true);
      document.addEventListener('keydown',unlock,true);
    }
    function disarm(){
      if(!armed)return;armed=false;
      document.removeEventListener('pointerdown',unlock,true);
      document.removeEventListener('keydown',unlock,true);
    }
    arm();
    document.addEventListener('visibilitychange',function(){
      if(!AC)return;
      if(document.hidden){try{AC.suspend();}catch(e){}}
      else if(state!=='off'){var a=wake();if(!a||a.state!=='running')arm();}
    });

    var avN=0,avT=0;
    document.addEventListener('click',function(e){
      var t=e.target;if(!t||!t.closest)return;
      if(t.closest('#ksound'))return;
      if(state!=='off'&&(!AC||AC.state!=='running'))unlock();
      if(t.closest('#theme')){play('theme',!light);return;}
      var dot=t.closest('.kdot');if(dot){play('dot',[].indexOf.call(document.querySelectorAll('.kdot'),dot));return;}
      if(t.closest('#kwatch')){play('watch');return;}
      if(t.closest('.avatar')){
        var now=Date.now();avN=(now-avT<2200)?avN+1:1;avT=now;play('avatar',avN);return;
      }
      if(t.closest('.to-top')){play('toTop');return;}
      if(t.closest('a,button,[role="button"]'))play('click');
    },true);

    var lastHover=null;
    document.addEventListener('pointerover',function(e){
      if(e.pointerType&&e.pointerType!=='mouse')return;
      var t=e.target;if(!t||!t.closest)return;
      var el=t.closest('nav a,.card,.pill,.kdot,#theme,.to-top,#ksound');
      if(el&&el!==lastHover){lastHover=el;play('hover');}else if(!el)lastHover=null;
    },true);

    onTheme(function(isL){
      play('themeSwap',isL);
      if(ambNodes&&AC)ambNodes.lp.frequency.setTargetAtTime(isL?900:420,AC.currentTime,1.2);
    });

    var ly=window.scrollY,acc=0,up=false;
    onScrollRaw(function(){
      var y=window.scrollY;acc+=Math.abs(y-ly);ly=y;
      if(acc>240){acc=0;up=!up;play('waka',up);}
    });
  })();

  /* ===== 13. Mata di foto profil, dwibahasa EN/ID, peran berganti ===== */
  (function(){
    var eyes=document.getElementById('keyes');
    if(eyes){
      var eyeEls=[].slice.call(eyes.querySelectorAll('.keye')),pups=[].slice.call(eyes.querySelectorAll('b')),
          px=0,py=0,lastMove=-9999,seen=true,centers=null;
      var dropC=function(){centers=null;};
      onScrollRaw(dropC);onRelayout(dropC);
      var getCenters=function(){
        if(centers)return centers;
        centers=eyeEls.map(function(e){var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
        return centers;
      };
      var aim=function(){
        var now=performance.now(),track=now-lastMove<3500,cs=track?getCenters():null;
        for(var i=0;i<pups.length;i++){
          var tx,ty;
          if(track){tx=px-cs[i][0];ty=py-cs[i][1];}
          else{var t=now/1500+i*.6;tx=Math.cos(t)*90;ty=Math.sin(t*.8)*60;}
          var d=Math.hypot(tx,ty)||1,m=Math.min(5.5,d/12);
          pups[i].style.transform='translate('+(tx/d*m).toFixed(2)+'px,'+(ty/d*m).toFixed(2)+'px)';
        }
      };
      var eRaf=0;
      addEventListener('pointermove',function(e){px=e.clientX;py=e.clientY;lastMove=performance.now();if(seen&&!eRaf)eRaf=requestAnimationFrame(function(){eRaf=0;aim();});},{passive:true});
      if('IntersectionObserver' in window)new IntersectionObserver(function(es){seen=es[0].isIntersecting;centers=null;}).observe(eyes);
      if(!reduce){
        setInterval(function(){if(seen&&!document.hidden&&!window.__kIntroOn()&&performance.now()-lastMove>3500)aim();},180);
        var blink=function(){if(seen&&!document.hidden&&!window.__kIntroOn()){eyes.classList.add('bl');setTimeout(function(){eyes.classList.remove('bl');},140);}setTimeout(blink,2600+Math.random()*3600);};
        setTimeout(blink,2400);
      }
      aim();
    }

    var DICT={
      'Home':'Beranda','Projects':'Proyek','Achievements':'Prestasi','Awards':'Piala','About':'Tentang','Contact':'Kontak',
      "Hi, I'm Egi":'Halo, aku Egi',
      'Informatics Engineering student (semester 3) who learns and builds web apps, one project at a time.':'Mahasiswa Teknik Informatika (semester 3) yang belajar dan membangun aplikasi web, satu proyek demi satu proyek.',
      'View projects':'Lihat proyek',
      "Websites and apps I've built.":'Website dan aplikasi yang pernah kubuat.',
      'Web App':'Aplikasi Web','Desktop App':'Aplikasi Desktop','Mobile App':'Aplikasi Mobile','Code':'Kode',
      'Calculates how many matches you still need to win to reach a target win rate, with three modes: target WR, win/lose, and lose streak.':'Menghitung berapa pertandingan lagi yang harus dimenangkan untuk mencapai target win rate, dengan tiga mode: target WR, menang/kalah, dan lose streak.',
      'Monitors air quality and hotspots across Riau using data from public APIs, showing the air quality index and activity recommendations per city.':'Memantau kualitas udara dan titik panas di seluruh Riau memakai data dari API publik, menampilkan indeks kualitas udara dan rekomendasi aktivitas per kota.',
      'An administration information system that helps organizations manage their data and activities: members, finances, and documents, with role-based access.':'Sistem informasi administrasi yang membantu organisasi mengelola data dan kegiatannya: anggota, keuangan, dan dokumen, dengan akses berbasis peran.',
      'A pharmacy sales and medicine data system covering stock, suppliers, purchases, sales, and reports, with a dashboard that flags medicines close to expiry.':'Sistem penjualan apotek dan data obat yang mencakup stok, pemasok, pembelian, penjualan, dan laporan, dengan dashboard yang menandai obat yang mendekati kedaluwarsa.',
      'A Flutter comic reader with a clean, modular architecture (Riverpod, Drift, GoRouter). It manages a multi-source catalog (local CBZ archives and the MangaDex API), an offline download queue, and a vertical/horizontal reader that remembers your exact scroll position.':'Pembaca komik Flutter berarsitektur clean/modular (Riverpod, Drift, GoRouter). Mengelola katalog multi-sumber (arsip CBZ lokal dan MangaDex API), antrean unduhan offline, serta reader vertikal/horizontal yang menyimpan posisi gulir dengan presisi.',
      'Tools and technologies I use to build things.':'Alat dan teknologi yang kupakai untuk membangun sesuatu.',
      'Focused on web development, and the list keeps growing as I learn.':'Berfokus pada web development, dan daftarnya terus bertambah seiring aku belajar.',
      'Try dragging the icons.':'Coba geser ikon-ikonnya.',
      "Competitions I've taken part in.":'Kompetisi yang pernah kuikuti.',
      'Finalist':'Finalis',
      'FESTRA 2026: Website Development Competition':'FESTRA 2026: Kompetisi Pengembangan Website',
      'A web development competition for university students across Riau Province, part of Festival Elektro Informatika (FESTRA) 2026 by the Electrical Engineering Department, Universitas Riau. The theme was \u201CBuilding Intelligent Web Solutions for Future Society\u201D, and we made it to the finalist round.':'Kompetisi pengembangan web untuk mahasiswa se-Provinsi Riau, bagian dari Festival Elektro Informatika (FESTRA) 2026 oleh Jurusan Teknik Elektro, Universitas Riau. Temanya \u201CBuilding Intelligent Web Solutions for Future Society\u201D, dan kami berhasil masuk babak final.',
      'Province Level (Riau)':'Tingkat Provinsi (Riau)','Team':'Tim','Certificate coming soon':'Sertifikat segera hadir',
      'Certificates':'Sertifikat',
      "Certificates from the communities and competitions I've joined.":'Sertifikat dari komunitas dan kompetisi yang pernah kuikuti.',
      'Official member of IMPHNEN, a programmer community in Riau \u00B7 November 2026':'Anggota resmi IMPHNEN, komunitas programmer di Riau \u00B7 November 2026',
      'About me':'Tentang saya',
      "Hi, I'm Egi. I study Informatics Engineering and I'm currently focused on learning web development: from laying out the interface to building features that actually work.":'Halo, aku Egi. Aku kuliah Teknik Informatika dan sekarang berfokus belajar web development: dari menata antarmuka sampai membangun fitur yang benar-benar berfungsi.',
      'I like learning by building things hands-on. All the projects above were made while I was learning, and the code is available on GitHub.':'Aku suka belajar dengan langsung membuat sesuatu. Semua proyek di atas dibuat selagi aku belajar, dan kodenya tersedia di GitHub.',
      "Right now I'm taking part in competitions and hunting for new ones to join, so I can test my skills and earn certificates along the way. I'm also open to internships or web projects with a team.":'Saat ini aku aktif mengikuti kompetisi dan mencari yang baru untuk diikuti, supaya bisa menguji kemampuanku dan mendapat sertifikat di sepanjang jalan. Aku juga terbuka untuk magang atau proyek web bersama tim.',
      'Education':'Pendidikan','Informatics Engineering, semester 3':'Teknik Informatika, semester 3','Focus':'Fokus','Currently':'Saat ini',
      'Joining competitions & earning certificates':'Mengikuti kompetisi & meraih sertifikat',
      '2025 \u2013 Present':'2025 \u2013 Sekarang','Informatics Engineering':'Teknik Informatika',
      "Applied Bachelor's degree \u00B7 Politeknik Caltex Riau":'Sarjana Terapan \u00B7 Politeknik Caltex Riau',
      'Computer & Network Engineering':'Teknik Komputer & Jaringan',
      'Vocational high school \u00B7 SMKN 2 Pinggir \u00B7 Graduated 2023':'SMK \u00B7 SMKN 2 Pinggir \u00B7 Lulus 2023',
      'Have something in mind?':'Punya sesuatu di pikiran?',
      'A project, an internship, or just a hello.':'Proyek, magang, atau sekadar menyapa.',
      'Main navigation':'Navigasi utama','Toggle light/dark theme':'Ganti tema terang/gelap','Back to top':'Kembali ke atas','Accent color':'Warna aksen',
      'Screenshot of the Mobile Legends WR Calculator':'Tangkapan layar Mobile Legends WR Calculator',
      'Screenshot of the SiagaNapas home page':'Tangkapan layar halaman utama SiagaNapas',
      'Screenshot of the RUANA dashboard':'Tangkapan layar dashboard RUANA',
      'Screenshot of the KleiHon splash screen: a gold card with a top hat and monocle':'Tangkapan layar splash screen KleiHon: kartu emas dengan topi tinggi dan monokel',
      'Screenshot of the Pharmacy System dashboard':'Tangkapan layar dashboard Pharmacy System',
      'IMPHNEN official member certificate, opens verification page':'Sertifikat anggota resmi IMPHNEN, membuka halaman verifikasi',
      'IMPHNEN official member certificate awarded to Egi Frizi Manda, joined 8 November 2026':'Sertifikat anggota resmi IMPHNEN atas nama Egi Frizi Manda, bergabung 8 November 2026',
      "Egi's profile picture: a character in a blue hoodie with golden eyes":'Foto profil Egi: karakter berhoodie biru dengan mata keemasan'
    };
    var REV={},k;for(k in DICT){if(Object.prototype.hasOwnProperty.call(DICT,k))REV[DICT[k]]=k;}
    var lang=store('klang')==='id'?'id':'en',langBtn=document.getElementById('klang'),token=0;
    var LABEL={en:'Language: English. Click to switch to Indonesian',id:'Bahasa: Indonesia. Klik untuk beralih ke Inggris'};
    function paintBtn(){if(langBtn){langBtn.setAttribute('data-lang',lang);langBtn.setAttribute('aria-label',LABEL[lang]);}}
    function inView(n){
      var el=n.parentNode;if(!el||!el.getBoundingClientRect)return false;
      var r=el.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.bottom>-60&&r.top<innerHeight+60;
    }
    function apply(to,animate){
      var map=to==='id'?DICT:REV,jobs=[],tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),raw,tr,out;
      var texts=[];while(tw.nextNode())texts.push(tw.currentNode);
      texts.forEach(function(n){
        var p=n.parentNode;if(!p||/^(SCRIPT|STYLE|CANVAS|NOSCRIPT)$/.test(p.nodeName))return;
        raw=n.nodeValue;tr=raw.trim();if(!tr)return;
        out=map[tr];if(out===undefined||out===tr)return;
        var lead=raw.match(/^\s*/)[0],trail=raw.match(/\s*$/)[0],full=lead+out+trail;
        if(animate&&!reduce&&inView(n))jobs.push({n:n,t:out,lead:lead,trail:trail,full:full});else n.nodeValue=full;
      });
      [].forEach.call(document.querySelectorAll('[alt],[aria-label],[title]'),function(el){
        ['alt','aria-label','title'].forEach(function(a){var v=el.getAttribute(a);if(v&&map[v]!==undefined)el.setAttribute(a,map[v]);});
      });
      root.setAttribute('lang',to);
      var my=++token,t0=performance.now(),lastS=0;
      if(jobs.length){
        (function step(now){
          if(my!==token){jobs.forEach(function(j){j.n.nodeValue=j.full;});return;}
          var done=true,upd=now-lastS>=32;if(upd)lastS=now;
          jobs.forEach(function(j){
            var dur=Math.min(900,380+j.t.length*5),p=Math.min(1,(now-t0)/dur);
            if(p<1){done=false;if(upd)j.n.nodeValue=j.lead+mix(j.t,Math.floor(p*p*j.t.length))+j.trail;}else j.n.nodeValue=j.full;
          });
          if(!done)requestAnimationFrame(step);else relayout();
        })(t0);
      }
      setTimeout(relayout,60);
      renderRole(animate);
    }

    var ROLES={
      en:['Informatics Engineering student','Web development learner','FESTRA 2026 finalist','IMPHNEN community member'],
      id:['Mahasiswa Teknik Informatika','Pembelajar web development','Finalis FESTRA 2026','Anggota komunitas IMPHNEN']
    };
    var roleEl=document.getElementById('role-t'),ri=0,roleTok=0;
    function renderRole(animate){
      if(!roleEl)return;
      var target=ROLES[lang][ri%ROLES[lang].length],my=++roleTok;
      if(!animate||reduce){roleEl.textContent=target;return;}
      var t0=performance.now(),lastS=0,dur=620;
      (function step(now){
        if(my!==roleTok)return;
        var p=Math.min(1,(now-t0)/dur);
        if(p<1){
          if(now-lastS>=32){lastS=now;roleEl.textContent=mix(target,Math.floor(p*p*target.length));}
          requestAnimationFrame(step);
        }else roleEl.textContent=target;
      })(t0);
    }
    if(roleEl&&!reduce){
      setInterval(function(){if(document.hidden||window.__kIntroOn()||(hero&&hero.hasAttribute('data-koff')))return;ri=(ri+1)%ROLES[lang].length;renderRole(true);},3200);
    }

    paintBtn();
    if(lang==='id')apply('id',false);
    if(langBtn)langBtn.addEventListener('click',function(){
      lang=lang==='en'?'id':'en';store('klang',lang);paintBtn();apply(lang,true);
    });
  })();

  /* ===== 14. Jeda animasi CSS tak berujung saat elemen di luar layar ===== */
  if('IntersectionObserver' in window){
    var offIo=new IntersectionObserver(function(es){es.forEach(function(e){e.target.toggleAttribute('data-koff',!e.isIntersecting);});},{rootMargin:'120px 0px'});
    ['home','kwatch'].forEach(function(id){var el=document.getElementById(id);if(el)offIo.observe(el);});
  }
})();
