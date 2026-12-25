'use strict';

/* Local, dependency-free orthographic globe. Geographic imagery is projected
   onto a sphere; routes and pins share the same 3D coordinate transforms. */
(() => {
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const START_LON = 57 * RAD;
  const cityData = [
    ['Москва',55.76,37.62,3],['Санкт-Петербург',59.93,30.34,2],['Энгельс',51.50,46.12,3],
    ['Казань',55.79,49.12,2],['Екатеринбург',56.84,60.61,3],['Новосибирск',55.03,82.92,3],
    ['Владивосток',43.12,131.89,3],['Красноярск',56.01,92.87,2],['Иркутск',52.29,104.28,2],
    ['Хабаровск',48.48,135.07,2],['Омск',54.99,73.37,1],['Уфа',54.74,55.97,1],
    ['Пермь',58.01,56.25,1],['Ростов-на-Дону',47.24,39.70,2],['Краснодар',45.04,38.98,1],
    ['Самара',53.20,50.15,1],['Мурманск',68.97,33.08,1],['Якутск',62.04,129.73,1],
    ['Минск',53.90,27.56,2],['Астана',51.17,71.43,2],['Алматы',43.24,76.89,2],
    ['Ташкент',41.31,69.28,2],['Бишкек',42.87,74.59,1],['Баку',40.41,49.87,2],
    ['Ереван',40.18,44.50,1],['Душанбе',38.56,68.79,1],
    ['Пекин',39.90,116.41,0],['Шанхай',31.23,121.47,0],['Токио',35.68,139.69,0],
    ['Дели',28.61,77.21,0],['Дубай',25.20,55.27,0],['Стамбул',41.01,28.98,0],
    ['Берлин',52.52,13.41,0],['Париж',48.86,2.35,0],['Лондон',51.51,-0.13,0],
    ['Мадрид',40.42,-3.70,0],['Каир',30.04,31.24,0],['Найроби',-1.29,36.82,0],
    ['Кейптаун',-33.92,18.42,0],['Нью-Йорк',40.71,-74.00,0],['Торонто',43.65,-79.38,0],
    ['Чикаго',41.88,-87.63,0],['Лос-Анджелес',34.05,-118.24,0],['Мехико',19.43,-99.13,0],
    ['Сан-Паулу',-23.55,-46.63,0],['Буэнос-Айрес',-34.60,-58.38,0],
    ['Сантьяго',-33.45,-70.67,0],['Сингапур',1.35,103.82,0],['Сидней',-33.87,151.21,0],
    ['Сеул',37.57,126.98,0],['Анкоридж',61.22,-149.90,0],['Ванкувер',49.28,-123.12,0],
    ['Гонолулу',21.31,-157.86,0],['Окленд',-36.85,174.76,0],['Перт',-31.95,115.86,0]
  ];
  const cities = cityData.map(([name,lat,lon,priority]) => {
    lat *= RAD; lon *= RAD;
    return {name,lat,lon,priority,x:Math.cos(lat)*Math.cos(lon),y:Math.cos(lat)*Math.sin(lon),z:Math.sin(lat)};
  });
  const cityByName = new Map(cities.map(c => [c.name,c]));
  const initialPairs = [
    ['Москва','Санкт-Петербург'],['Москва','Екатеринбург'],['Москва','Новосибирск'],
    ['Москва','Владивосток'],['Энгельс','Минск'],['Энгельс','Алматы'],
    ['Екатеринбург','Ташкент'],['Новосибирск','Иркутск'],['Баку','Казань']
  ];
  const rand = a => a[Math.floor(Math.random()*a.length)];
  const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function setup(stage) {
    const canvas = stage.querySelector('canvas'), ctx = canvas.getContext('2d');
    if (!ctx || !window.IL77_EARTH_TEXTURE) return;
    const compact = stage.hasAttribute('data-compact');
    const world = stage.hasAttribute('data-world');
    const showCountries = stage.hasAttribute('data-countries');
    const countries = {
      'Москва':'Россия', 'Энгельс':'Россия', 'Владивосток':'Россия',
      'Санкт-Петербург':'Россия', 'Казань':'Россия', 'Екатеринбург':'Россия',
      'Новосибирск':'Россия', 'Иркутск':'Россия', 'Якутск':'Россия', 'Хабаровск':'Россия',
      'Пекин':'Китай', 'Шанхай':'Китай', 'Берлин':'Германия', 'Дубай':'ОАЭ',
      'Каир':'Египет', 'Найроби':'Кения', 'Кейптаун':'ЮАР', 'Дели':'Индия',
      'Сингапур':'Сингапур', 'Токио':'Япония', 'Сидней':'Австралия',
      'Гонолулу':'США', 'Анкоридж':'США', 'Окленд':'Новая Зеландия',
      'Лос-Анджелес':'США', 'Нью-Йорк':'США', 'Ванкувер':'Канада', 'Чикаго':'США',
      'Мехико':'Мексика', 'Лондон':'Великобритания', 'Сан-Паулу':'Бразилия',
      'Буэнос-Айрес':'Аргентина', 'Мадрид':'Испания'
    };
    const tilt = (world ? 23 : 39) * RAD;
    const cp = Math.cos(tilt), sp = Math.sin(tilt);
    const card = stage.closest('[data-globe-card]') || stage;
    const toggle = card.querySelector('[data-globe-toggle]');
    const reset = card.querySelector('[data-globe-reset]');
    const raster = document.createElement('canvas'), rasterCtx = raster.getContext('2d', {alpha:true});
    const source = document.createElement('canvas'), sourceCtx = source.getContext('2d',{willReadFrequently:true});
    if (!rasterCtx || !sourceCtx) return;
    const texture = new Image();
    let tex, tw, th, image, records, coords;
    let width=0,height=0,cx=0,cy=0,radius=0,dpr=1,size=0;
    let lon=START_LON, paused=motion.matches, visible=true, dragging=false, pointerX=0;
    let routes=[], raf=0,last=0,clock=0,nextRoute=2.3,frameStamp=0;
    let ready=false, destroyed=false;

    function point(v, c, s) {
      const along=v.x*c+v.y*s, across=v.y*c-v.x*s;
      const x=across, y=v.z*cp-along*sp, z=v.z*sp+along*cp;
      return {x:cx+x*radius,y:cy-y*radius,z,vis:z>0 || x*x+y*y>1.004};
    }
    function route(a,b,created) {
      const dot=clamp(a.x*b.x+a.y*b.y+a.z*b.z,-1,1);
      const omega=Math.acos(dot);
      if (omega<.04 || omega>Math.PI-.03) return null;
      const sin=Math.sin(omega), height=world ? .045+Math.min(.105,omega*.09) : .07+Math.min(.19,omega*.19), samples=[];
      for(let j=0;j<=42;j++){
        const t=j/42,k1=Math.sin((1-t)*omega)/sin,k2=Math.sin(t*omega)/sin;
        const h=1+Math.sin(Math.PI*t)*height;
        samples.push({x:(a.x*k1+b.x*k2)*h,y:(a.y*k1+b.y*k2)*h,z:(a.z*k1+b.z*k2)*h});
      }
      return {a,b,samples,created,lifetime:12+Math.random()*8,speed:.22+Math.random()*.16};
    }
    // Fixed corridors around the entire sphere stay visible even when rotated while paused.
    const corridors = [
      ['Санкт-Петербург','Москва'],['Москва','Энгельс'],['Энгельс','Казань'],
      ['Казань','Екатеринбург'],['Екатеринбург','Новосибирск'],['Новосибирск','Иркутск'],
      ['Иркутск','Якутск'],['Иркутск','Хабаровск'],['Хабаровск','Владивосток'],
      ['Москва','Пекин'],['Москва','Берлин'],['Энгельс','Дубай'],['Берлин','Каир'],
      ['Каир','Найроби'],['Найроби','Кейптаун'],['Дубай','Найроби'],['Дубай','Дели'],
      ['Дели','Шанхай'],['Пекин','Владивосток'],['Шанхай','Сингапур'],
      ['Сингапур','Сидней'],['Токио','Гонолулу'],['Пекин','Анкоридж'],
      ['Сидней','Окленд'],['Окленд','Гонолулу'],['Гонолулу','Лос-Анджелес'],
      ['Анкоридж','Ванкувер'],['Ванкувер','Чикаго'],['Лос-Анджелес','Мехико'],
      ['Лос-Анджелес','Нью-Йорк'],['Нью-Йорк','Лондон'],['Мехико','Сан-Паулу'],
      ['Нью-Йорк','Сан-Паулу'],['Сан-Паулу','Буэнос-Айрес'],['Сан-Паулу','Кейптаун'],
      ['Мадрид','Сан-Паулу'],['Лондон','Мадрид'],['Мадрид','Каир']
    ];
    const hubs = new Set(['Москва','Новосибирск','Владивосток','Энгельс','Якутск','Пекин','Найроби','Каир','Шанхай','Токио','Сидней',
      'Лос-Анджелес','Нью-Йорк','Сан-Паулу','Лондон','Гонолулу','Сингапур','Кейптаун']);
    function seedRoutes(){
      if(world){
        routes=corridors.map(([a,b],i)=>{
          const arc=route(cityByName.get(a),cityByName.get(b),-2-i*.23);
          arc.lifetime=Infinity;
          return arc;
        });
        nextRoute=Infinity;
        return;
      }
      routes=initialPairs.map(([a,b],i)=>route(cityByName.get(a),cityByName.get(b),-2-i*.23)).filter(Boolean);
      nextRoute=2.2;
    }
    seedRoutes();
    function addRoute(c,s){
      const regional=cities.filter(v=>v.priority>0 && point(v,c,s).z>.24);
      const pool=regional.length>=5?regional:cities.filter(v=>point(v,c,s).z>.12);
      if(pool.length<2)return;
      const a=rand(pool);
      const eligible=pool.filter(b=>b!==a && !routes.some(r=>(r.a===a&&r.b===b)||(r.a===b&&r.b===a)) &&
        a.x*b.x+a.y*b.y+a.z*b.z<.992);
      if(!eligible.length)return;
      const item=route(a,rand(eligible),clock);
      if(item)routes.push(item);
      if(routes.length>10)routes.splice(0,routes.length-10);
    }

    function resize(){
      const rect=stage.getBoundingClientRect();
      width=Math.max(1,rect.width);height=Math.max(1,rect.height);
      dpr=Math.min(window.devicePixelRatio || 1,1.8);
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      cx=width/2;cy=height*(world ? .50 : compact?.52:.50);
      radius=Math.min(width,height)*(world ? .428 : compact?.465:.458);
      // The textured sphere is rendered at an adaptive raster size, not a stretched flat map.
      size=Math.min(compact?500:760,Math.max(180,Math.round(radius*2*(dpr>1?1.15:1))));
      raster.width=raster.height=size;
      image=rasterCtx.createImageData(size,size);
      records=[];const R=size/2;
      for(let y=0;y<size;y++){
        const ny=(R-y-.5)/R;
        for(let x=0;x<size;x++){
          const nx=(x+.5-R)/R,r2=nx*nx+ny*ny;
          if(r2>=1)continue;
          const nz=Math.sqrt(1-r2);
          const lat=Math.asin(clamp(ny*cp+nz*sp,-1,1));
          const u=Math.atan2(nx,nz*cp-ny*sp)/TAU+.5;
          const row=clamp(Math.round((.5-lat/Math.PI)*(th-1)),0,th-1)*tw;
          const column=Math.round(u*(tw-1));
          const shade=clamp(.75+.23*(-.37*nx+.52*ny+.79*nz),.55,1.08);
          const rim=Math.pow(1-nz,3);
          const alpha=clamp((1-Math.sqrt(r2))*R,0,1)*255;
          records.push((y*size+x)*4,row,column,Math.round(shade*256),Math.round(17*rim),Math.round(44*rim),Math.round(86*rim),Math.round(alpha));
        }
      }
      coords=new Int32Array(records);records=null;
      render();
    }

    function renderSphere(){
      const data=image.data,shift=Math.round((((lon/TAU)%1+1)%1)*tw);
      for(let k=0;k<coords.length;k+=8){
        const i=coords[k], col=coords[k+2]+shift, j=(coords[k+1]+(col>=tw?col-tw:col))*4, shade=coords[k+3];
        data[i]=(tex[j]*shade>>8)+coords[k+4];
        data[i+1]=(tex[j+1]*shade>>8)+coords[k+5];
        data[i+2]=(tex[j+2]*shade>>8)+coords[k+6];
        data[i+3]=coords[k+7];
      }
      rasterCtx.putImageData(image,0,0);
      // Atmosphere, outer glow, and a subtle orbital outline.
      const halo=ctx.createRadialGradient(cx,cy,radius*.92,cx,cy,radius*1.14);
      halo.addColorStop(0,'rgba(24,70,126,0)');
      halo.addColorStop(.38,'rgba(74,145,226,.21)');
      halo.addColorStop(.67,'rgba(24,88,176,.08)');
      halo.addColorStop(1,'rgba(10,45,95,0)');
      ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
      ctx.drawImage(raster,cx-radius,cy-radius,radius*2,radius*2);
      const edge=ctx.createLinearGradient(cx-radius,cy-radius,cx+radius,cy+radius);
      edge.addColorStop(0,'rgba(146,205,255,.62)');
      edge.addColorStop(.34,'rgba(87,151,226,.27)');
      edge.addColorStop(.7,'rgba(34,83,145,.13)');
      edge.addColorStop(1,'rgba(84,127,183,.30)');
      ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.strokeStyle=edge;ctx.lineWidth=1.25;ctx.stroke();
    }

    function drawGrid(c,s){
      // Geographic graticule: follows the same projection, only the front side is visible.
      ctx.strokeStyle='rgba(134,177,225,.09)';ctx.lineWidth=.68;
      const line=(lat,lon,isParallel)=>{
        ctx.beginPath();let started=false;
        for(let i=0;i<=72;i++){
          const a=isParallel?lat:(-90+i*2.5)*RAD,b=isParallel?(-180+i*5)*RAD:lon;
          const v={x:Math.cos(a)*Math.cos(b),y:Math.cos(a)*Math.sin(b),z:Math.sin(a)};
          const p=point(v,c,s);
          if(p.z<=0){started=false;continue;}
          if(!started){ctx.moveTo(p.x,p.y);started=true;}else ctx.lineTo(p.x,p.y);
        }
        ctx.stroke();
      };
      for(let a=-60;a<=60;a+=30)line(a*RAD,0,true);
      for(let b=-180;b<180;b+=30)line(0,b*RAD,false);
    }

    function pathFor(r,c,s,limit){
      ctx.beginPath();let start=false;
      for(let i=0;i<=limit;i++){
        const p=point(r.samples[i],c,s);
        if(!p.vis){start=false;continue;}
        if(!start){ctx.moveTo(p.x,p.y);start=true;}else ctx.lineTo(p.x,p.y);
      }
    }
    function glowDot(p,r,alpha=1){
      const grad=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*5.2);
      grad.addColorStop(0,'rgba(255,235,174,'+alpha+')');
      grad.addColorStop(.25,'rgba(242,179,73,'+(alpha*.68)+')');
      grad.addColorStop(1,'rgba(230,150,50,0)');
      ctx.fillStyle=grad;ctx.beginPath();ctx.arc(p.x,p.y,r*5.2,0,TAU);ctx.fill();
      ctx.fillStyle='rgba(255,242,202,'+alpha+')';ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fill();
    }
    function drawRoutes(c,s){
      const active=new Set();
      for(const r of routes){
        if(world && Math.max(point(r.a,c,s).z,point(r.b,c,s).z)<.08)continue;
        const age=clock-r.created;
        const alpha=clamp(age/.75,0,1)*clamp((r.lifetime-age)/1.8,0,1);
        if(alpha<=0)continue;
        const end=Math.min(r.samples.length-1,Math.floor(clamp(age/1.05,0,1)*(r.samples.length-1)));
        if(end<1)continue;
        active.add(r.a);active.add(r.b);
        ctx.lineCap='round';ctx.lineJoin='round';
        pathFor(r,c,s,end);
        ctx.strokeStyle='rgba(213,148,52,'+(alpha*.14)+')';ctx.lineWidth=6.5;ctx.stroke();
        ctx.strokeStyle='rgba(242,185,85,'+(alpha*.45)+')';ctx.lineWidth=2.4;ctx.stroke();
        ctx.strokeStyle='rgba(255,217,143,'+(alpha*.90)+')';ctx.lineWidth=.95;ctx.stroke();
        const index=Math.min(end,Math.floor(((age*r.speed)%1)*(r.samples.length-1)));
        const p=point(r.samples[index],c,s);
        if(p.vis)glowDot(p,compact?1.7:2.1,alpha);
      }
      const pins=cities.map(city=>({city,p:point(city,c,s)})).filter(({p})=>p.z>.06);
      for(const {city,p} of pins){
        const marked=active.has(city), brightness=clamp(p.z*.85+.18,0,1);
        if(marked){
          glowDot(p,compact?2.1:2.8,brightness);
          const pulse=(clock*.58+city.lon)%1;
          ctx.beginPath();ctx.arc(p.x,p.y,4+Math.abs(pulse)*8,0,TAU);
          ctx.strokeStyle='rgba(243,192,103,'+((1-Math.abs(pulse))*.43*brightness)+')';
          ctx.lineWidth=.9;ctx.stroke();
        }else if(world || city.priority>0){
          ctx.fillStyle='rgba(247,188,100,'+(brightness*.52)+')';
          ctx.beginPath();ctx.arc(p.x,p.y,1.3,0,TAU);ctx.fill();
        }
      }
      // Label collision suppression prevents city names piling up at the horizon.
      const labels=pins.filter(({city,p})=>active.has(city)&&p.z>.25)
        .sort((a,b)=>world
          ? (Number(hubs.has(b.city.name))-Number(hubs.has(a.city.name))) + b.p.z-a.p.z
          : (b.city.priority*2+b.p.z)-(a.city.priority*2+a.p.z));
      ctx.font=(compact?'600 10px':showCountries && width<500?'600 11px':'600 12px')+' Manrope, Arial, sans-serif';
      ctx.textBaseline='middle';
      const placed=[];
      // Reserve space for both domestic and international labels on the Eurasian view.
      const domestic = item => countries[item.city.name] === 'Россия';
      const russian = labels.filter(domestic);
      // Cycle the regional labels as the globe turns, keeping the initial view stable on pause.
      if(world && russian.length){
        const offset=Math.floor(clock/7)%russian.length;
        russian.push(...russian.splice(0,offset));
      }
      const abroad = labels.filter(item=>!domestic(item));
      const limit = width<500 ? 3 : compact ? 4 : 5;
      const max = world ? (width<500 ? 6 : 7) + Math.min(limit-1, Math.max(0,russian.length-1)) : compact?5:(width<500?5:9);
      let shownRussian=0;
      for(const {city,p} of (world ? russian.concat(abroad) : labels)){
        const isRussian=countries[city.name]==='Россия';
        if(world && isRussian && shownRussian>=limit)continue;
        if(placed.length>=max)break;
        const country=showCountries && countries[city.name]!==city.name ? countries[city.name] : '';
        const w=Math.max(ctx.measureText(city.name).width,ctx.measureText(country).width)+14;
        const h=country ? 36 : compact ? 20 : 24;
        const candidates=[[p.x+8,p.y-h-5],[p.x-w-8,p.y-h-5],[p.x+8,p.y+6],[p.x-w-8,p.y+6]];
        const pos=candidates.find(([x,y])=>x>=2&&y>=2&&x+w<=width-2&&y+h<=height-2&&
          !placed.some(q=>x<q.x+q.w+5&&x+w+5>q.x&&y<q.y+q.h+4&&y+h+4>q.y));
        if(!pos)continue;
        const [x,y]=pos;
        placed.push({x,y,w,h});
        if(isRussian)shownRussian++;
        ctx.strokeStyle='rgba(239,197,128,.40)';ctx.lineWidth=.8;
        ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(x<p.x?x+w:x,y<p.y?y+h:y);ctx.stroke();
        ctx.beginPath();
        if(ctx.roundRect)ctx.roundRect(x,y,w,h,4);else ctx.rect(x,y,w,h);
        ctx.fillStyle='rgba(5,13,26,.89)';ctx.fill();ctx.strokeStyle='rgba(227,179,95,.32)';ctx.stroke();
        ctx.fillStyle='#f9e6bd';ctx.fillText(city.name,x+7,y+(country ? 11 : h/2+.5));
        if(country){
          ctx.fillStyle='#bad1ea';
          ctx.fillText(country,x+7,y+25);
        }
      }
    }

    function render(){
      if(!image||!coords||destroyed)return;
      ctx.clearRect(0,0,width,height);
      const c=Math.cos(lon),s=Math.sin(lon);
      renderSphere();drawGrid(c,s);drawRoutes(c,s);
    }
    function frame(ts){
      raf=0;if(!ready||destroyed||!visible||document.hidden||paused||dragging){last=0;return;}
      if(last===0)last=ts;
      const dt=Math.min(.09,(ts-last)/1000);
      if(ts-frameStamp>=33){
        clock+=dt;lon=(lon+dt*.085)%TAU;last=ts;frameStamp=ts;
        routes=routes.filter(r=>clock-r.created<r.lifetime);
        if(clock>=nextRoute){addRoute(Math.cos(lon),Math.sin(lon));nextRoute=clock+2.25+Math.random()*1.15;}
        render();
      }
      raf=requestAnimationFrame(frame);
    }
    function schedule(){if(ready&&!raf&&visible&&!document.hidden&&!paused&&!dragging)raf=requestAnimationFrame(frame);}
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
    function setPaused(next){
      paused=next;stop();
      if(toggle){
        toggle.setAttribute('aria-pressed',String(paused));
        toggle.textContent=paused?'Запустить вращение':'Пауза';
        toggle.classList.toggle('is-paused',paused);
      }
      if(!paused)schedule();else render();
    }
    if(toggle)toggle.addEventListener('click',()=>setPaused(!paused));
    if(reset)reset.addEventListener('click',()=>{
      lon=START_LON;clock=0;seedRoutes();last=0;render();
    });
    canvas.addEventListener('pointerdown',e=>{
      if(!ready||e.button!==0)return;
      dragging=true;pointerX=e.clientX;stop();
      canvas.setPointerCapture?.(e.pointerId);
      stage.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove',e=>{
      if(!dragging)return;
      lon-= (e.clientX-pointerX)*.006;pointerX=e.clientX;render();
    });
    function release(){if(!dragging)return;dragging=false;stage.classList.remove('is-dragging');schedule();}
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
    canvas.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();lon+=(e.key==='ArrowLeft'?-.13:.13);render();
      }
    });
    document.addEventListener('visibilitychange',()=>{stop();schedule();});
    motion.addEventListener?.('change',e=>setPaused(e.matches));
    const observe=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;stop();schedule();
    },{rootMargin:'60px'}):null;
    observe?.observe(stage);
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{if(ready)resize();}):null;
    observer?.observe(stage);
    window.addEventListener('resize',()=>{if(ready&&!observer)resize();});
    window.addEventListener('pagehide',()=>{stop();});
    window.addEventListener('pageshow',()=>{schedule();});
    texture.onload=()=>{
      try{
        tw=texture.naturalWidth;th=texture.naturalHeight;
        source.width=tw;source.height=th;sourceCtx.drawImage(texture,0,0);
        tex=sourceCtx.getImageData(0,0,tw,th).data;
        ready=true;resize();stage.classList.add('is-ready');
        if(toggle)toggle.hidden=false;if(reset)reset.hidden=false;
        setPaused(paused);
      }catch(error){ready=false;destroyed=true;stage.classList.remove('is-ready');console.warn('Globe poster fallback:',error);}
    };
    texture.src=window.IL77_EARTH_TEXTURE;
  }
  document.querySelectorAll('[data-globe]').forEach(setup);
})();
