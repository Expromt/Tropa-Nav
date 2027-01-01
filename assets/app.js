/* Трёхпозиционная тема: light / system / dark.
   system — по prefers-color-scheme. Сохраняется в localStorage. */
(function(){
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch(e){}
  var theme = (stored === 'light' || stored === 'dark' || stored === 'system') ? stored : 'system';

  function applyTheme(){
    var html = document.documentElement;
    if (theme === 'system') {
      html.removeAttribute('data-theme');
    } else {
      html.setAttribute('data-theme', theme);
    }
    // подсветить активную кнопку
    var btns = document.querySelectorAll('.theme-opt');
    for (var i=0;i<btns.length;i++){
      var on = btns[i].getAttribute('data-theme') === theme;
      btns[i].classList.toggle('active', on);
    }
    try { localStorage.setItem('theme', theme); } catch(e){}
  }

  var btns = document.querySelectorAll('.theme-opt');
  for (var i=0;i<btns.length;i++){
    btns[i].addEventListener('click', function(){
      theme = this.getAttribute('data-theme');
      applyTheme();
    });
  }
  applyTheme();
})();

/* График давления: плавный canvas по реальным значениям (data-values) */
(function(){
  var dayBase = (window.PRESSURE_DATA && window.PRESSURE_DATA.base) || {7:752,8:754,9:756,10:764,11:770,12:771,13:766,14:758,15:763,16:765,17:768};
  // запасной вариант для старых страниц без data-values
  function dayPts(d){
    var p = dayBase[d]; if(p===undefined) p=760;
    var amp=2.0, out=[];
    for(var k=0;k<4;k++){
      out.push(p + amp*Math.sin((d*4+k)*0.9+1.2) + (2-k)*0.3);
    }
    return out;
  }
  var canvases = document.querySelectorAll('canvas.press-chart');
  function render(cv){
    var rawValues = cv.getAttribute('data-values');
    var vals;
    if (rawValues !== null) {
      vals = rawValues.split(',').map(function(s){ return Number(s.trim()); });
      if (vals.length !== 8 || vals.some(function(v){ return !isFinite(v); })) return;
    } else {
      var daysAttr = cv.getAttribute('data-days');
      if (!daysAttr) return;
      var days = daysAttr.split(',').map(Number);
      var prev=dayPts(days[1]), next=dayPts(days[3]), cur=dayPts(days[2]);
      vals=[prev[2],prev[3]].concat(cur, [next[0],next[1]]);
    }

    var labelsRaw = cv.getAttribute('data-labels');
    var dayLabels;
    if (labelsRaw !== null) {
      dayLabels = labelsRaw.split('|').map(function(s){ return s.trim(); });
      if (dayLabels.length !== 3 || dayLabels.some(function(s){ return !s || s.indexOf('_____') !== -1; })) return;
    } else {
      var daysAttr2 = cv.getAttribute('data-days');
      if (!daysAttr2) return;
      var days2 = daysAttr2.split(',').map(Number);
      var dateNames = (window.PRESSURE_DATA && window.PRESSURE_DATA.dayNames) || {7:'Пн',8:'Вт',9:'Ср',10:'Чт',11:'Пт',12:'Сб',13:'Вс',14:'Пн',15:'Вт',16:'Ср',17:'Чт'};
      dayLabels = [days2[1], days2[2], days2[3]].map(function(d){ return (dateNames[d]||'') + ', ' + d; });
    }

    var timesRaw = cv.getAttribute('data-times');
    var timeLbl = timesRaw !== null ? timesRaw.split('|').map(function(s){ return s.trim(); }) : ['00:00','08:00','16:00','24:00'];
    if (timeLbl.length !== 4 || timeLbl.some(function(s){ return !s || s.indexOf('_____') !== -1; })) return;
    var valsMin=Math.min.apply(null,vals);
    var valsMax=Math.max.apply(null,vals);
    var valsSpan=valsMax-valsMin;
    var valsPad=valsSpan===0 ? 1 : (valsSpan===1 ? 0.5 : Math.max(1, Math.ceil(valsSpan*0.25)));
    var ylo=valsMin-valsPad;
    var yhi=valsMax+valsPad;
    if(yhi<=ylo) yhi=ylo+2;
    var yRange=yhi-ylo;
    var tickStep=1;
    var stepCandidates=[1,2,5,10,20,40,80];
    for(var si=0;si<stepCandidates.length;si++){
      tickStep=stepCandidates[si];
      if(tickStep>=yRange/6) break;
    }
    var dpr=window.devicePixelRatio||1;
    var w=cv.clientWidth||360, h=cv.clientHeight||180;
    cv.width=w*dpr; cv.height=h*dpr;
    var ctx=cv.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    var padL=30,padR=12,padT=16,padB=48;
    var plotW=w-padL-padR, plotH=h-padT-padB;
    function X(i){ return padL + (plotW/(vals.length-1))*i; }
    function Y(v){ return padT + plotH*(1-(v-ylo)/(yhi-ylo)); }
    // сетка горизонтальная + вертикальные подписи шкалы, прижатые к графику
    ctx.strokeStyle='rgba(115,80,34,0.12)'; ctx.lineWidth=1;
    var firstTick=Math.ceil(ylo/tickStep)*tickStep;
    for(var g=firstTick; g<=yhi+1e-6; g+=tickStep){
      var gy=Math.round(Y(g));
      ctx.beginPath(); ctx.moveTo(X(0),gy); ctx.lineTo(X(vals.length-1),gy); ctx.stroke();
      // вертикальная цифра (поворот 90°), прижата к графику
      ctx.save();
      ctx.translate(padL-7, gy);
      ctx.rotate(-Math.PI/2);
      ctx.font='400 10px Manrope, sans-serif'; ctx.fillStyle='#7c7060'; ctx.textAlign='center';
      ctx.fillText(String(Math.round(g)), 0, 0);
      ctx.restore();
    }
    // вертикальные сетки времени
    ctx.strokeStyle='rgba(115,80,34,0.10)';
    for(var k=0;k<4;k++){
      var xi=X(2+k);
      ctx.beginPath(); ctx.moveTo(xi,padT); ctx.lineTo(xi,padT+plotH); ctx.stroke();
    }
    // подсветка центрального дня
    var cx0=X(2), cx1=X(5);
    ctx.fillStyle='#b28552'; ctx.globalAlpha=0.06;
    ctx.fillRect(cx0,padT,cx1-cx0,plotH); ctx.globalAlpha=1;
    // заливка под линией (совпадает с линией)
    ctx.beginPath();
    ctx.moveTo(X(0),padT+plotH);
    for(var i=0;i<vals.length;i++) ctx.lineTo(X(i),Y(vals[i]));
    ctx.lineTo(X(vals.length-1),padT+plotH); ctx.closePath();
    ctx.fillStyle='#b28552'; ctx.globalAlpha=0.14; ctx.fill(); ctx.globalAlpha=1;
    // линия — прямые отрезки (точно по точкам)
    ctx.beginPath();
    for(var j=0;j<vals.length;j++){ j?ctx.lineTo(X(j),Y(vals[j])):ctx.moveTo(X(j),Y(vals[j])); }
    ctx.strokeStyle='#b28552'; ctx.lineWidth=2; ctx.lineJoin='round'; ctx.lineCap='round'; ctx.stroke();
    // оси
    ctx.strokeStyle='#c9bfae'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(padL,padT); ctx.lineTo(padL,padT+plotH); ctx.lineTo(X(vals.length-1),padT+plotH); ctx.stroke();
    // точки
    for(var t=0;t<vals.length;t++){
      var isCenter=t>=2&&t<=5;
      ctx.beginPath(); ctx.arc(X(t),Y(vals[t]),isCenter?3:2,0,Math.PI*2);
      ctx.fillStyle=isCenter?'#b28552':'#7c7060'; ctx.fill();
    }
    // подписи времени под центральными точками
    ctx.fillStyle='#7c7060'; ctx.font='400 10px Manrope, sans-serif'; ctx.textAlign='center';
    for(var ti=0;ti<4;ti++) ctx.fillText(timeLbl[ti], X(2+ti), padT+plotH+14);
    // подписи дней: «Ср, 9», текущий день в круглой плашке, цвет как в табах дней
    var dayPos=[(X(0)+X(1))/2, (X(2)+X(5))/2, (X(6)+X(7))/2];
    var dayY=padT+plotH+30;
    for(var di=0;di<3;di++){
      var label=dayLabels[di];
      var isCenterDay=(di===1);
      ctx.font='600 11px Manrope, sans-serif';
      if(isCenterDay){
        var tw=ctx.measureText(label).width;
        // бледно-бежевая плашка, тёмный текст (как активный таб блока дней)
        ctx.fillStyle='#f1e6d5';
        // скруглённый прямоугольник-пилюля
        var bx=dayPos[di]-tw/2-8, by=dayY-11, bw=tw+16, bh=19, r=9;
        ctx.beginPath();
        ctx.moveTo(bx+r,by);
        ctx.arcTo(bx+bw,by,bx+bw,by+bh,r);
        ctx.arcTo(bx+bw,by+bh,bx,by+bh,r);
        ctx.arcTo(bx,by+bh,bx,by,r);
        ctx.arcTo(bx,by,bx+bw,by,r);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle='#735022';
        ctx.textAlign='center';
        ctx.fillText(label, dayPos[di], dayY+3);
      } else {
        ctx.fillStyle='#7c7060'; ctx.textAlign='center';
        ctx.fillText(label, dayPos[di], dayY+3);
      }
    }
    // Заголовок оси Y — вертикально, слева от значений с зазором
    ctx.save();
    ctx.translate(padL-22, padT+plotH/2);
    ctx.rotate(-Math.PI/2);
    ctx.font='400 11px Manrope, sans-serif'; ctx.fillStyle='#7c7060'; ctx.textAlign='center';
    ctx.fillText('мм рт.ст.', 0, 0);
    ctx.restore();
  }
  function renderAll(){ canvases.forEach(function(c){ if(c.clientWidth>0) render(c); }); }
  renderAll();
  var t; window.addEventListener('resize', function(){ clearTimeout(t); t=setTimeout(renderAll,150); });
})();

/* Плавающая кнопка «наверх»: показывается, как только блок «О рыбалке в регионе»
   начинает появляться внизу окна (его верх вошёл во вьюпорт). Если в инфоблок
   перешли по ссылке на рыбу, кнопка возвращает на исходную позицию прокрутки;
   в противном случае — прокручивает страницу наверх. */
(function(){
  var btn = document.getElementById('backTop');
  if (!btn) return;
  var mark = document.getElementById('orybalke');
  var savedScroll = null;

  function update(){
    var show = false;
    if (mark) {
      var r = mark.getBoundingClientRect();
      show = r.top <= window.innerHeight;
    } else {
      show = (window.scrollY || document.documentElement.scrollTop) > window.innerHeight;
    }
    btn.classList.toggle('visible', show);
  }

  btn.addEventListener('click', function(){
    if (savedScroll != null) {
      window.scrollTo(0, savedScroll);
      savedScroll = null;
      history.replaceState(null, '', location.pathname + location.search);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  // Клик по ссылке на рыбу: запомнить исходную позицию прокрутки
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a.fish-link');
    if (!a) return;
    var top = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    savedScroll = top;
  });

  var tt;
  window.addEventListener('scroll', function(){ clearTimeout(tt); tt = setTimeout(update, 60); }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* Поиск/фильтр городов в меню: фильтрует пункты по вхождению подстроки
   без учёта регистра; крестик очищает поле и сбрасывает фильтр.
   Подгорода (menu-subcity) сгруппированы под своим региональным центром:
   если найден подгород, показывается и его центр. */
(function(){
  var input = document.getElementById('citySearch');
  var clearBtn = document.getElementById('citySearchClear');
  if (!input) return;
  var menu = input.closest('.menu');
  if (!menu) return;
  var list = menu.querySelector('.menu-list') || menu;
  var links = Array.prototype.slice.call(list.querySelectorAll('a'));

  var groups = [];
  var cur = null;
  links.forEach(function(a){
    if (a.classList.contains('menu-subcity') && cur) {
      cur.children.push(a);
    } else {
      cur = { center: a, children: [] };
      groups.push(cur);
    }
  });

  function toggle(el, show){
    if (show) { el.removeAttribute('hidden'); } else { el.setAttribute('hidden', ''); }
  }

  function filter(){
    var q = input.value.trim().toLocaleLowerCase('ru');
    groups.forEach(function(g){
      var centerMatch = !q || g.center.textContent.toLocaleLowerCase('ru').indexOf(q) > -1;
      var matched = g.children.filter(function(c){
        return !q || c.textContent.toLocaleLowerCase('ru').indexOf(q) > -1;
      });
      toggle(g.center, centerMatch || matched.length > 0);
      g.children.forEach(function(c){
        toggle(c, !q || matched.indexOf(c) > -1);
      });
    });
    if (clearBtn) { clearBtn.hidden = input.value.length === 0; }
  }

  input.addEventListener('input', filter);

  if (clearBtn) {
    clearBtn.addEventListener('click', function(){
      input.value = '';
      filter();
      input.focus();
    });
  }

  filter();
})();
