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
