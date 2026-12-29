/* Quick reading controls for deep-linked excerpts and independently selectable translation comparison. */
function mountReaderTools(p,versions,repaint,kind,line){
 if(!versions?.length)return;
 const container=document.createElement('aside');container.className='gens-reader-quick';container.setAttribute('aria-label',t('Алати за читање','Reading tools'));
 container.innerHTML='<button type="button" data-quick="translate" title="'+esc(t('Превод','Translation'))+'" aria-label="'+esc(t('Превод','Translation'))+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 5h12M9 2v3m-4 4c2 5 5 8 9 10m0-14c-1 6-5 11-11 14m12-4 3-7 3 7m-5-2h4m-6 6 4-11 4 11"/></svg></button><button type="button" data-quick="parallel" title="'+esc(t('Упоредно читање','Parallel reading'))+'" aria-label="'+esc(t('Упоредно читање','Parallel reading'))+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16M6 8h3m-3 4h3m6-4h3m-3 4h3"/></svg></button>';
 const reader=kind==='tale'?main.querySelector('.tale-reader'):main;reader.append(container);
 container.querySelector('[data-quick=translate]').onclick=()=>{state.readMode=state.readMode==='en'?'sr':'en';repaint()};
 container.querySelector('[data-quick=parallel]').onclick=()=>{if(versions.length>1)openTranslationCompare(p,versions,kind,line);else{state.readMode=kind==='tale'?'both':'split';repaint()}};
}
function openTranslationCompare(p,versions,kind,line){
 const rows=[{text:p.text,title:t('Српски · изворни текст','Serbian · original')},...versions.map((r,i)=>({text:r.text,title:'English · '+translationLabel(r)+(r.year?' · '+r.year:'')+' ('+(i+1)+')'}))];
 const dialog=document.createElement('dialog');dialog.className='gens-compare-dialog';dialog.setAttribute('aria-label',t('Упоредно читање','Parallel reading'));
 const options=rows.map((r,i)=>'<option value="'+i+'">'+esc(r.title)+'</option>').join('');
 dialog.innerHTML='<div class="gens-compare-top"><h2>'+t('Упоредно читање','Parallel reading')+'</h2><button type="button" aria-label="'+esc(t('Затвори','Close'))+'">×</button></div><div class="gens-compare-columns"><section><label>'+t('Леви текст','Left text')+'<select>'+options+'</select></label><div class="gens-compare-text" tabindex="0"></div></section><section><label>'+t('Десни текст','Right text')+'<select>'+options+'</select></label><div class="gens-compare-text" tabindex="0"></div></section></div>';
 document.body.append(dialog);dialog.showModal();const selects=[...dialog.querySelectorAll('select')],panes=[...dialog.querySelectorAll('.gens-compare-text')];selects[0].value='0';selects[1].value=String(Math.min(versions.length,1+Number(state.translationIndex||0)));
 const draw=i=>{const value=Number(selects[i].value),txt=rows[value].text;panes[i].lang=value?'en':state.lang==='sr-Latn'?'sr-Latn':'sr-Cyrl';panes[i].textContent=value?txt:sr(txt);if(line){const count=txt.split('\n').length;panes[i].scrollTop=Math.max(0,(Number(line)-1)/Math.max(1,count-1)*(panes[i].scrollHeight-panes[i].clientHeight))}};
 selects.forEach((s,i)=>s.onchange=()=>draw(i));draw(0);draw(1);let lock=false;
 panes.forEach((pane,i)=>pane.addEventListener('scroll',()=>{if(lock)return;lock=true;const max=pane.scrollHeight-pane.clientHeight,other=panes[1-i];other.scrollTop=max?pane.scrollTop/max*(other.scrollHeight-other.clientHeight):0;requestAnimationFrame(()=>lock=false)}));
 dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});
}
/* Split context preview from maps, registers and verse analysis; full text remains an explicit link. */
function openRecordContext(p,line,kind){
 const dialog=document.createElement('dialog');dialog.className='gens-compare-dialog gens-context-dialog';
 const source=p.text.trim().split(kind==='tale'?/\n\s*\n/:/\n/), n=Math.max(1,Math.min(source.length,Number(line)||1)),lo=Math.max(1,n-4),hi=Math.min(source.length,n+4);
 const display=source.slice(lo-1,hi).map((x,i)=>'<p class="'+(lo+i===n?'context-active':'')+'"><small>'+String(lo+i)+'</small> '+esc(sr(x))+'</p>').join('');
 const links=poemURL(p)+'/'+n;
 dialog.innerHTML='<div class="gens-compare-top"><h2>'+t('Контекст одломка','Excerpt context')+'</h2><button type="button" aria-label="'+esc(t('Затвори','Close'))+'">×</button></div><div class="gens-context-columns"><section><h3>'+esc(poemTitle(p))+'</h3><p>'+esc(label(p.category))+' · '+esc(sourceLabel(p))+'</p><p>'+esc(en()?p.edition_en||p.edition:sr(p.edition))+'</p><a class="map-info-link" href="'+links+'" target="_blank" rel="noopener">'+t('Отвори цело дело','Open the full work')+' ↗</a><p><a href="'+safe(p.source_url)+'" target="_blank" rel="noopener">'+t('Извор','Source')+' ↗</a></p></section><section><h3>'+t('Српски · околни текст','Serbian · surrounding text')+'</h3><div class="gens-context-text">'+display+'</div></section></div>';
 document.body.append(dialog);dialog.showModal();dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||typeof path!=='function')return;
 const route=path()[0];if(!['stihovi','reci-izrazi','likovi','lik','mesta','mesto','pretraga','motivi','recnik','pevaci','pevac','sakupljaci','sakupljac'].includes(route))return;
 const a=e.target.closest('a[href]');if(!a||a.closest('.gens-context-dialog'))return;
 let h;try{const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname!==location.pathname)return;h=u.hash.match(/^#(delo|pripovetka)\/([^/]+)\/(\d+)$/)}catch{return}
 if(!h)return;const p=byId.get(decodeURIComponent(h[2]));if(!p||p.source_status==='linked_original'||!p.text)return;
 e.preventDefault();e.stopImmediatePropagation();openRecordContext(p,Number(h[3]),h[1]==='pripovetka'?'tale':'poem');
},true);
function bindMapDetailPanel(selection,ids){
 selection.querySelectorAll('.map-info-link').forEach(link=>link.addEventListener('click',e=>{
 if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const h=link.getAttribute('href')?.match(/^#mesto\/(.+)$/);if(!h)return;const item=ids.get(decodeURIComponent(h[1]));if(!item)return;
 e.preventDefault();e.stopPropagation();const previous=selection.innerHTML,occ=(item.visible||[]).filter(o=>byId.has(o.id));let page=1;
 const draw=()=>{const total=Math.max(1,Math.ceil(occ.length/30));selection.innerHTML='<div class="map-detail-head"><button type="button" class="map-detail-back">← '+t('Назад','Back')+'</button><h3>'+esc(entityName(item))+'</h3><p class="small">'+recordCount(occ.length)+'</p></div>'+detelicNoteSlot(item)+'<div class="map-records">'+occ.slice((page-1)*30,page*30).map(o=>{const p=byId.get(o.id);return '<a class="map-verse-link" href="'+poemURL(p)+(o.line?'/'+o.line:'')+'"><q>'+nameHighlight(o.quote,item)+'</q><strong>'+esc(poemTitle(p))+'</strong><small>'+esc(sourceLabel(p))+'</small></a>'}).join('')+'</div><div class="pagination"><button type="button" class="map-prev" '+(page===1?'disabled':'')+'>←</button><span>'+page+' / '+total+'</span><button type="button" class="map-next" '+(page===total?'disabled':'')+'>→</button></div><a class="small" href="'+entityLink(item)+'" target="_blank" rel="noopener">'+t('Цео регистар места','Full place register')+' ↗</a>';selection.querySelector('.map-detail-back').onclick=()=>{selection.innerHTML=previous;bindMapDetailPanel(selection,ids);hydrateDetelicNotes(selection)};selection.querySelector('.map-prev').onclick=()=>{page--;draw()};selection.querySelector('.map-next').onclick=()=>{page++;draw()};hydrateDetelicNotes(selection);selection.scrollTop=0};draw()
 },true))
}
