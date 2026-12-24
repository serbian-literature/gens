/* Offline, interactive SVG map. Geometry: Natural Earth; point provenance is in the catalogue. */
(() => {
  const NS='http://www.w3.org/2000/svg';
  const create=(tag,attrs={})=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
  const cameras=new Map();
  function mount(node,geo,markers,options={}) {
    if(!node||!geo)return;
    const [, ,W,H]=geo.viewBox.split(' ').map(Number),key=options.key||'map';
    const bounds=geo.bounds||{x:0,y:0,width:W,height:H};
    let preferred=options.initial||{x:W*.39,y:H*.32,width:Math.min(W,390)};
    let camera=cameras.get(key)||{...preferred};
    let selected=null;
    node.innerHTML='';
    const shell=document.createElement('div');shell.className='map-viewport';node.append(shell);
    const svg=create('svg',{class:'interactive-svg',role:'group','aria-label':options.label||'Interactive map',tabindex:'0'});
    shell.append(svg);
    // Singer map opens on all documented towns, regardless of viewport aspect.
    if(options.key==='singer' && markers.length){
      const xs=markers.map(m=>m.xy[0]),ys=markers.map(m=>m.xy[1]);
      const bounds=svg.getBoundingClientRect(),aspect=Math.max(.4,bounds.width/Math.max(1,bounds.height));
      preferred={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2,width:Math.max(140,Math.max(...xs)-Math.min(...xs)+25,(Math.max(...ys)-Math.min(...ys)+28)*aspect)};
      if(!cameras.has(key))camera={...preferred};
    }
    const background=create('rect',{...bounds,class:'map-water'});svg.append(background);
    const layer=create('g');svg.append(layer);
    for(const d of geo.land)layer.append(create('path',{d,class:'map-land','fill-rule':'evenodd','vector-effect':'non-scaling-stroke'}));
    for(const d of geo.rivers)layer.append(create('path',{d,class:'map-river','vector-effect':'non-scaling-stroke'}));
    const seaLabels=[];
    for(const l of geo.labels){const el=create('text',{class:'map-sea',x:l.xy[0],y:l.xy[1]});el.textContent=options.english?l.name_en:options.translit(l.name_sr);layer.append(el);seaLabels.push(el);}
    const markerLayer=create('g');svg.append(markerLayer);
    const points=[];
    const grouped=new Map();
    for(const m of markers){
      // Coincident settlements/regions are grouped without inventing offset coordinates.
      const k=[Math.round(m.xy[0]*2)/2,Math.round(m.xy[1]*2)/2].join(',');
      if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(m);
    }
    // Use one count per record in each coincident group; a singer can have several source-location records at the same point.
    const groupCount=group=>[...new Map(group.map(m=>[m.id,Math.max(0,Number(m.count)||0)])).values()].reduce((a,b)=>a+b,0);
    const maxCount=Math.max(1,...[...grouped.values()].map(groupCount));
    for(const group of [...grouped.values()].sort((a,b)=>groupCount(a)-groupCount(b))){
      const m=group[0],count=groupCount(group),radius=Math.max(3.2,16*Math.sqrt(count/maxCount));
      const countText=options.countLabel?options.countLabel(count):String(count);
      const anchor=create('g',{class:'interactive-marker'+(group.every(x=>x.residence)?' residence-marker':''),tabindex:'0',role:'button','aria-label':group.map(x=>x.label).join('; ')+' — '+countText,'data-count':count,'data-radius':radius});
      anchor.setAttribute('transform',`translate(${m.xy[0]} ${m.xy[1]})`);
      const glyph=create('g',{class:'marker-glyph'});
      const title=create('title');title.textContent=[...new Set(group.map(x=>x.shortLabel||x.placeLabel||x.name))].join(' / ');anchor.append(title,glyph);
      const hit=create('circle',{r:Math.max(13,radius+4),class:'marker-hit',fill:'transparent'});glyph.append(hit);
      const approximate=group.every(x=>x.approx);const dot=approximate?create('path',{class:'map-region-dot','vector-effect':'non-scaling-stroke'}):create('circle',{r:radius,class:'map-dot','vector-effect':'non-scaling-stroke'});glyph.append(dot);
      const label=create('text',{x:Math.max(radius+4,9),y:-Math.max(radius*.65,8),class:'interactive-map-label'});
      label.textContent=m.shortLabel||m.placeLabel||m.name;
      glyph.append(label);markerLayer.append(anchor);points.push({anchor,glyph,label,hit,dot,approximate,count,xy:m.xy,group,major:group.some(x=>x.major)});
      const select=()=>{selected=group;apply();options.onSelect?.(group);};
      anchor.addEventListener('click',e=>{if(suppressClick){e.preventDefault();return;}e.stopPropagation();select()});
      anchor.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select()}});
    }
    const controls=document.createElement('div');controls.className='map-zoom-controls';
    for(const [label,name,action] of [['+',options.labels.zoomIn,()=>zoom(1/1.42)],['−',options.labels.zoomOut,()=>zoom(1.42)],['⌂',options.labels.reset,()=>{camera={...preferred};apply()}]]){
      const b=document.createElement('button');b.type='button';b.textContent=label;b.title=name;b.setAttribute('aria-label',name);b.addEventListener('click',action);controls.append(b);
    }
    shell.append(controls);
    const scale=document.createElement('div');scale.className='map-scale';shell.append(scale);
    function size(){const r=svg.getBoundingClientRect();return {w:Math.max(1,r.width),h:Math.max(1,r.height),aspect:Math.max(.4,r.width/Math.max(1,r.height))};}
    function constraints(){
      const {aspect}=size(),maxWidth=Math.min(bounds.width,bounds.height*aspect),minWidth=32;
      camera.width=Math.max(minWidth,Math.min(maxWidth,camera.width));
      const ch=camera.width/aspect;
      // A little map margin is left on large viewports; panning stays within the geographic frame.
      camera.x=Math.max(bounds.x+camera.width/2,Math.min(bounds.x+bounds.width-camera.width/2,camera.x));
      camera.y=Math.max(bounds.y+ch/2,Math.min(bounds.y+bounds.height-ch/2,camera.y));
      return {w:camera.width,h:ch};
    }
    function updateSelection(){points.forEach(o=>o.anchor.classList.toggle('selected',selected===o.group));}
    function apply(){
      const d=constraints(),r=size();svg.setAttribute('viewBox',`${camera.x-d.w/2} ${camera.y-d.h/2} ${d.w} ${d.h}`);
      const unitsPerPx=d.w/r.w;
      // Layout in CSS pixels: shrink proportional symbols on small screens and avoid overlapping labels.
      const compact=r.w<650,overview=d.w>550,shrink=Math.max(.38,Math.min(1,400/d.w)),maxRadius=(compact?9:16)*shrink,minRadius=Math.max(1.3,(compact?2.8:3.2)*shrink),font=compact?10:11;
      shell.classList.toggle('map-overview',overview);
      const screenPoints=points.map(o=>{
        const radius=Math.max(minRadius,maxRadius*Math.sqrt(o.count/maxCount)),rr=o.approximate?radius*1.2:radius;
        o.anchor.setAttribute('data-radius',String(radius));o.glyph.setAttribute('transform',`scale(${unitsPerPx})`);
        o.hit.setAttribute('r',String(Math.max(overview?(compact?7:6):13,rr+(overview?2:4))));
        if(o.approximate)o.dot.setAttribute('d',`M0 -${rr} L${rr} 0 L0 ${rr} L-${rr} 0 Z`);else o.dot.setAttribute('r',String(radius));
        // Names alone in the map; counts remain available in the details panel and accessible labels.
        o.label.style.fontSize=font+'px';o.label.classList.remove('label-visible');
        return {o,rr,x:(o.xy[0]-camera.x+d.w/2)/unitsPerPx,y:(o.xy[1]-camera.y+d.h/2)/unitsPerPx};
      }).filter(p=>p.x>-20&&p.y>-20&&p.x<r.w+20&&p.y<r.h+20);
      const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
      const blocked=[{x:r.w-55,y:0,w:55,h:145},{x:0,y:r.h-30,w:132,h:30}];
      const taken=[...blocked];
      const visibleLimit=overview?(compact?5:9):compact?(d.w<90?14:8):(d.w<170?34:20);
      const candidates=screenPoints.filter(p=>p.o.major||selected===p.o.group||d.w<170)
        .sort((a,b)=>Number(selected===b.o.group)-Number(selected===a.o.group)||Number(b.o.major)-Number(a.o.major)||b.o.count-a.o.count);
      let shown=0;
      for(const p of candidates){
        const {o,x,y,rr}=p,isSelected=selected===o.group;if(shown>=visibleLimit&&!isSelected)continue;
        const width=Math.max(18,o.label.textContent.length*font*.58+8),height=font+5,gap=rr+5;
        const layouts=[{dx:gap,dy:-5,anchor:'start',left:x+gap,top:y-5-height},
          {dx:-gap,dy:-5,anchor:'end',left:x-gap-width,top:y-5-height},
          {dx:0,dy:-gap,anchor:'middle',left:x-width/2,top:y-gap-height},
          {dx:0,dy:gap+font,anchor:'middle',left:x-width/2,top:y+gap+font-height}];
        const fits=l=>l.left>=4&&l.top>=4&&l.left+width<=r.w-4&&l.top+height<=r.h-4;
        const box=l=>({x:l.left-3,y:l.top-2,w:width+6,h:height+4});
        const avoidsDots=l=>!screenPoints.some(q=>q!==p&&overlaps(box(l),{x:q.x-q.rr-2,y:q.y-q.rr-2,w:2*q.rr+4,h:2*q.rr+4}));
        let chosen=layouts.find(l=>fits(l)&&!taken.some(b=>overlaps(box(l),b))&&avoidsDots(l));
        if(!chosen&&isSelected)chosen=layouts.find(l=>fits(l)&&!blocked.some(b=>overlaps(box(l),b)));
        if(!chosen)continue;o.label.setAttribute('x',chosen.dx);o.label.setAttribute('y',chosen.dy);o.label.setAttribute('text-anchor',chosen.anchor);o.label.classList.add('label-visible');taken.push(box(chosen));shown++;
      }
      seaLabels.forEach(l=>l.setAttribute('font-size',String(Math.max(4,unitsPerPx*10))));
      const kmPerMapUnit=4.1;const targetKm=100*unitsPerPx*kmPerMapUnit;const nice=[10,25,50,100,200,500,1000,2000].find(x=>x>=targetKm)||2000;
      scale.textContent=`≈ ${nice} km`;scale.style.minWidth=`${Math.max(30,Math.min(120,nice/(unitsPerPx*kmPerMapUnit)))}px`;
      cameras.set(key,{...camera});updateSelection();
      controls.children[0].disabled=camera.width<=32.1;
      controls.children[1].disabled=camera.width>=Math.min(bounds.width,bounds.height*r.aspect)-.1;
    }
    function zoom(factor,clientX,clientY){
      const r=svg.getBoundingClientRect(),dim=constraints(),a=clientX==null?.5:(clientX-r.left)/r.width,b=clientY==null?.5:(clientY-r.top)/r.height;
      const wx=camera.x+(a-.5)*dim.w,wy=camera.y+(b-.5)*dim.h;
      camera.width*=factor;const d=constraints();
      camera.x=wx-(a-.5)*d.w;camera.y=wy-(b-.5)*d.h;apply();
    }
    let suppressClick=false;const active=new Map();
    let baseline=null;
    function baselineFromPointers(){
      const list=[...active.values()];
      if(list.length>=2){const [a,b]=list;baseline={type:'pinch',distance:Math.hypot(a.x-b.x,a.y-b.y),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};}
      else if(list.length===1){baseline={type:'drag',x:list[0].x,y:list[0].y};}
      else baseline=null;
    }
    svg.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;
      if(!active.size)suppressClick=false;active.set(e.pointerId,{x:e.clientX,y:e.clientY});baselineFromPointers();
      if(!e.target.closest('.interactive-marker')||active.size>1){svg.setPointerCapture(e.pointerId);}
      shell.classList.add('dragging');
    });
    svg.addEventListener('pointermove',e=>{
      if(!active.has(e.pointerId)||!baseline)return;
      active.set(e.pointerId,{x:e.clientX,y:e.clientY});const list=[...active.values()];
      if(list.length>=2&&baseline.type==='pinch'){
        const [a,b]=list,dist=Math.hypot(a.x-b.x,a.y-b.y),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        if(baseline.distance>0&&dist>0){const d=constraints(),r=size();camera.x-=(mid.x-baseline.mid.x)*d.w/r.w;camera.y-=(mid.y-baseline.mid.y)*d.h/r.h;zoom(baseline.distance/dist,mid.x,mid.y);suppressClick=true;}
        baseline={type:'pinch',distance:dist,mid};
      }else if(list.length===1&&baseline.type==='drag'){
        const dx=e.clientX-baseline.x,dy=e.clientY-baseline.y;
        if(suppressClick||Math.hypot(dx,dy)>4){if(!svg.hasPointerCapture(e.pointerId))svg.setPointerCapture(e.pointerId);suppressClick=true;const d=constraints(),r=size();camera.x-=dx*d.w/r.w;camera.y-=dy*d.h/r.h;apply();baseline={type:'drag',x:e.clientX,y:e.clientY};}
      }
    });
    function end(e){active.delete(e.pointerId);if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);baselineFromPointers();if(!active.size)shell.classList.remove('dragging');}
    svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
    svg.addEventListener('pointerleave',e=>{if(active.has(e.pointerId)&&!svg.hasPointerCapture(e.pointerId))end(e)});
    svg.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.max(-1,Math.min(1,e.deltaY*.002))),e.clientX,e.clientY)},{passive:false});
    svg.addEventListener('keydown',e=>{const d=constraints(),step=d.w*.12;let handled=true;switch(e.key){case '+':case '=':zoom(.72);break;case '-':case '_':zoom(1.4);break;case 'Home':camera={...preferred};apply();break;case 'ArrowLeft':camera.x-=step;apply();break;case 'ArrowRight':camera.x+=step;apply();break;case 'ArrowUp':camera.y-=step;apply();break;case 'ArrowDown':camera.y+=step;apply();break;default:handled=false;}if(handled)e.preventDefault()});
    apply();
    const observer=new ResizeObserver(()=>apply());observer.observe(svg);setTimeout(()=>{if(!svg.isConnected)observer.disconnect()},0);
    return {zoom,reset(){camera={...preferred};apply()},destroy(){observer.disconnect()}};
  }
  window.GensMap={mount};
})();
