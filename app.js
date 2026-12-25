'use strict';
const $=s=>document.querySelector(s),main=$('#main'),nav=$('#nav'),footer=$('#footer');
let poems=[],translations=[],entities=[],artworks=[],manifest={},sourceDetails={},mapData={},singerData={},cycleData={},singerOrigins={},byId=new Map(),trById=new Map(),allTrById=new Map(),entityById=new Map(),variantData={},variantById=new Map(),duplicateById=new Map(),entityPatch={},singerPatch={},archiveMap={},researchData={motifs:[],comparisons:[],glossary:[]},lexicon=[],indexedByPoem=new Map();
const state={lang:localStorage.getItem('gens-lang')||'sr-Cyrl',genre:localStorage.getItem('gens-genre')||'epic',query:'',source:'',volume:'',catalogueNo:'',sort:'catalogue',onlyTranslated:false,scope:'title',page:1,readMode:'sr',translationIndex:0,entityQuery:'',entityGenre:'',mapView:'balkans',cycle:'',lyricType:'',singer:'',entityCycle:'',entityLyricType:'',singerQuery:''};
if(!['sr-Cyrl','sr-Latn','en'].includes(state.lang))state.lang='sr-Cyrl';
if(!['epic','lyric'].includes(state.genre))state.genre='epic';
const cy='абвгдђежзијклљмнњопрстћуфхцчџш',la=['a','b','v','g','d','đ','e','ž','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','ć','u','f','h','c','č','dž','š'];
const translit=s=>String(s??'').replace(/[А-Яа-яЂђЈјЉљЊњЋћЏџ]/g,(c,i,t)=>{const k=cy.indexOf(c.toLowerCase());if(k<0)return c;const l=la[k];return c===c.toUpperCase()?(t[i+1]&&t[i+1]===t[i+1].toUpperCase()?l.toUpperCase():l[0].toUpperCase()+l.slice(1)):l;});
const norm=s=>translit(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'dj');
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const safe=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:'#'}catch{return '#'}};
const en=()=>state.lang==='en', sr=s=>state.lang==='sr-Latn'?translit(s):s, t=(a,b)=>en()?b:sr(a), fmt=n=>new Intl.NumberFormat(en()?'en-GB':'sr-RS').format(n);
const countLabel=(n,one,few,many,sing,plural)=>fmt(n)+' '+t(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many,n===1?sing:plural);
const poemCount=n=>countLabel(n,'песма','песме','песама','poem','poems');
const verseCount=n=>countLabel(n,'стих','стиха','стихова','line','lines');
const isFragment=p=>(manifest.fragments_as_published||[]).includes(p.id);
const yearDisplay=a=>en()?(a.year_en||a.year):sr(a.year_sr?(a.year_sr.replace('vek','век')):a.year)+( /^\d{4}$/.test(a.year)&&!en()?'.':'');
const label=(g)=>g==='epic'?t('Епска поезија','Epic poetry'):t('Лирска поезија','Lyric poetry');
const volLabel=n=>t('Књига '+n,'Volume '+n);
const art=id=>artworks.find(a=>a.id===id);
const pic=(id,cls='')=>{const a=art(id);if(!a)return '';const title=en()?a.title_en:state.lang==='sr-Latn'?a.title_sr:a.title_cyr,artist=en()||state.lang==='sr-Latn'?a.artist:a.artist_cyr;return '<figure class="picture '+cls+'"><img src="'+esc(a.path)+'" alt="'+esc(title)+'" width="'+a.width+'" height="'+a.height+'" loading="eager"><figcaption><strong>'+esc(title)+'</strong><br>'+esc(artist)+' · '+esc(yearDisplay(a))+' · <a href="#o-projektu/dizajn">'+t('Сазнајте више','Learn more')+'</a></figcaption></figure>'};
const path=()=>{let v=location.hash.replace(/^#/,'').split('/');return v.map(x=>{try{return decodeURIComponent(x)}catch{return x}})};
const machineLabel=()=>t('Машински превод','Machine translation');
const translationLabel=r=>r.translation_type==='machine'?machineLabel():r.translator||t("Преводилац није наведен","Translator unspecified");
const cycleFor=p=>cycleData.by_poem?.[typeof p==='string'?p:p.id];
const singerFor=p=>singerData.by_poem?.[typeof p==='string'?p:p.id]||[];
const singerName=s=>en()?s.name_en:sr(s.name_sr);
const cycleName=id=>{const l=cycleData.labels?.find(c=>c.id===id);return l?en()?l.label_en:sr(l.label_sr):''};
// Classification follows the printed lyrical section headings; related headings across volumes share one type.
const lyricTypes=[
 ['wedding','Сватовске песме','Wedding songs',/svatovsk/],
 ['toasts','Почаснице и припеви уз здравице','Toasts and ceremonial refrains',/pocasnic|zdravic/],
 ['laments','Нарицања за мртвима','Funeral laments',/naricanj/],
 ['feast','Свечарске песме','Feast-day songs',/svecarsk/],
 ['queens','Краљичке песме','Kraljice ritual songs',/kraljick/],
 ['dodola','Додолске песме','Dodola rainmaking songs',/dodolsk/],
 ['prporusa','Песме прпоруша','Prporuše rainmaking songs',/prporus/],
 ['kolede','Коледарске песме','Kolede carols',/koled/],
 ['christmas','Божићне песме','Christmas songs',/bozicn/],
 ['lent','Песме уз часни пост','Lenten songs',/casni post/],
 ['devotional','Побожне песме','Devotional songs',/pobozn/],
 ['blind','Слепачке песме','Blind singers’ songs',/slje pack|sljepack|slepack/],
 ['myth','Митолошке песме','Mythological songs',/mitologick|mitolosk/],
 ['spinning','Песме на прелу','Spinning-gathering songs',/prelu/],
 ['harvest','Жетелачке песме','Harvest songs',/zetelack/],
 ['dance','Играчке песме','Dance songs',/igrack/],
 ['ascension','Песме на Спасов дан','Ascension Day songs',/spasov dan/],
 ['babine','Песме на бабинама','Postnatal visit songs',/babinam/],
 ['lullaby','Успаванке','Lullabies',/uspavljuj/],
 ['children','Дечје песме','Children’s songs',/djetinj|detinj|decje/],
 ['love','Љубавне и друге женске песме','Love and other women’s songs',/ljubavne/],
 ['backa','Бачванске песме нашег времена','Contemporary songs from Bačka',/bacvansk/],
 ['appendix','Додатак','Appendix',/dodatak/],
 ['other','Остале лирске песме','Other lyric poems',/.*/]
];
const lyricBySection=new Map();
function lyricTypeFor(p){
 if(p?.category!=='lyric')return '';
 const section=p.section||'';
 if(!lyricBySection.has(section)){
  const text=norm(section);
  lyricBySection.set(section,lyricTypes.find(x=>x[3].test(text))?.[0]||'other');
 }
 return lyricBySection.get(section);
}
const lyricTypeName=id=>{const x=lyricTypes.find(row=>row[0]===id);return x?t(x[1],x[2]):''};
function lyricOptions(rows){const present=new Set(rows.map(lyricTypeFor));return lyricTypes.filter(x=>present.has(x[0])).map(x=>'<option value="'+x[0]+'">'+esc(lyricTypeName(x[0]))+'</option>').join('')}
function genreFilterOptions(lyric,rows=poems){return lyric?'<option value="">'+t('Сви типови','All lyric types')+'</option>'+lyricOptions(rows):'<option value="">'+t('Сви циклуси','All cycles')+'</option>'+((cycleData.labels||[]).map(c=>'<option value="'+c.id+'">'+esc(cycleName(c.id))+'</option>').join(''));}
const mentionCount=n=>countLabel(n,'помињање','помињања','помињања','mention','mentions');
const attributedCount=n=>countLabel(n,'приписана песма','приписане песме','приписаних песама','attributed poem','attributed poems');
const visibleMentionCount=e=>e.visible.reduce((sum,o)=>sum+Math.max(0,Number(o.count)||0),0);
const witnessKey=id=>byId.get(id)?.duplicate_of||id;const witnessCount=ids=>new Set(ids.filter(id=>byId.has(id)).map(witnessKey)).size;const singerPoemCount=s=>witnessCount(s.poem_ids);
const poemTitle=p=>en()?(trById.get(p.id)?.title_en||p.linked_title_en||p.title_sr):sourceCollection(p)==='sanu'&&p.language_code!=='SH'?p.title_sr:sr(p.title_sr);
const poemURL=p=>'#delo/'+encodeURIComponent(p.id);
function initializeVariants(){variantById.clear();duplicateById.clear();for(const g of variantData.groups||[]){if(!byId.has(g.canonical_id)||!g.variant_ids.every(id=>byId.has(id)))continue;for(const id of g.variant_ids)variantById.set(id,g)}for(const a of variantData.verified_duplicate_positions||[])if(byId.has(a.variant_id))duplicateById.set(a.id,a)}
function sourceCollection(p){return p.collection_id||'vuk'}
function collectionLabel(p){return p.collector_sr?t(p.collector_sr,p.collector_en||translit(p.collector_sr)):t('Вук Стефановић Караџић','Vuk Stefanović Karadžić')}
function sourcePosition(p,alias=null){const verified=variantData.verified_positions?.[p.id]||{};return {volume:alias?.volume||verified.volume||p.volume,year:alias?.edition_year||verified.edition_year||(sourceCollection(p)==='vuk'&&p.volume===5&&p.edition_year===1896?1898:p.edition_year),number:alias?.number??verified.number??p.number,sequence:p.sequence,appendix:!!verified.appendix||p.section==='Додатак',verified:!!alias||!!verified.number}}
function sourceLabel(p,alias=null){const pos=sourcePosition(p,alias);if(sourceCollection(p)==='sanu')return collectionLabel(p)+' · '+t('ФЗЕИ, бр.','IEFDD, no.')+' '+String(p.number).padStart(5,'0')+(p.archive_number_ambiguous?' · ID '+String(p.mysqlid||p.sequence):'');return collectionLabel(p)+' · '+(pos.year?pos.year+' · ':'')+t('књ.','vol.')+' '+pos.volume+' · '+(pos.appendix?t('додатак','appendix')+' · ':'')+(pos.number!=null?(pos.verified?t('бр.','no.'):t('каталошки број','catalogue no.'))+' '+pos.number:t('ред у каталогу','catalogue position')+' '+pos.sequence)}
function sourceEditionLabel(p){const d=variantData.verified_positions?.[p.id]||{};let edition=d.corrected_edition||p.edition||'';if(sourceCollection(p)==='vuk'&&p.volume===5&&p.edition_year===1896)edition=edition.replace(/1896\.?/g,'1898.');return edition}
function witnessYear(p){const bib=sourceDetails[p.id]?.source_bibliography||'';const years=bib.match(/\b(?:17|18|19|20)\d{2}\b/g);const year=years?.at(-1)||null;return sourceCollection(p)==='vuk'&&p.volume===5&&year==='1896'&&/књига пета/i.test(bib)?'1898':year}
function sourceYears(p,a=null){return [...new Set([sourcePosition(p,a).year,a?null:witnessYear(p),a||variantData.verified_positions?.[p.id]?.catalogue_corrected||(sourceCollection(p)==='vuk'&&p.volume===5&&p.edition_year===1896)?null:p.edition_year].filter(Boolean).map(String))]}
function sourceWitness(p){const d=sourceDetails[p.id]||{};const verified=variantData.verified_positions?.[p.id];const bib=verified?.source_bibliography||d.source_bibliography||sourceEditionLabel(p);return sourceCollection(p)==='vuk'&&p.volume===5&&/књига пета/i.test(bib)?bib.replace(/1896\.?/g,'1898.'):bib}
function sourceOptions(){const opts=new Map();for(const p of poems.filter(p=>p.category===state.genre)){const c=sourceCollection(p);opts.set(c,collectionLabel(p));for(const a of [null,...(variantData.verified_duplicate_positions||[]).filter(a=>a.variant_id===p.id)]){for(const year of sourceYears(p,a))opts.set(c+':'+year,collectionLabel(p)+' · '+year)}}return '<option value="">'+t('Сви извори','All sources')+'</option>'+[...opts].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')}
function sourceMatches(p){if(!state.source)return true;const key=sourceCollection(p);if(state.source===key)return true;return [null,...(variantData.verified_duplicate_positions||[]).filter(a=>a.variant_id===p.id)].some(a=>sourceYears(p,a).some(year=>state.source===key+':'+year))}
function volumeMatches(p){return !state.volume||String(sourcePosition(p).volume)===state.volume||(variantData.verified_duplicate_positions||[]).some(a=>a.variant_id===p.id&&String(a.volume)===state.volume)}
function canonicalId(p){return variantById.get(p.id)?.canonical_id||p.id}
// Work on original lines. A catalogue description is not a verse.
function verseSource(p){
 return !!p.text&&p.source_status!=='linked_original'&&!/^\s*(Запис је доступан у изворној бази|Песма из Вукове збирке|Песма је део епског предања|Песма о односима |Историјска јуначка |Песма о смрти Гуш)/i.test(p.text)
}
const meterCache=new WeakMap(),verseStats=new Map();
let meterChoice='',meterOrder='',longWords=false;
function measureLine(words){
 let n=0,cut4=false,cut5=false;
 for(const w of words){
  let size=0;
  for(let j=0;j<w.length;j++){
   const c=w[j],v='аеиоуaeiou';
   if(v.includes(c)||('рr'.includes(c)&&!v.includes(w[j-1])&&!v.includes(w[j+1])&&w!=='р'&&w!=='r'))size++;
  }
  n+=size;
  if(size&&n===4)cut4=true;
  if(size&&n===5)cut5=true;
 }
 if(n===10)return cut4?'10a':cut5?'10b':'10';
 if(n===8&&cut4)return '8a';
 return String(n);
}
function meterName(k){
 if(k==='10a')return t('Епски десетерац · 4 + 6','Epic decasyllable · 4 + 6');
 if(k==='10b')return t('Симетрични десетерац · 5 + 5','Symmetric decasyllable · 5 + 5');
 if(k==='8a')return t('Симетрични осмерац · 4 + 4','Symmetric octosyllable · 4 + 4');
 if(k==='unknown')return t('Без доступних стихова','No available lines');
 if(k==='mixed')return t('Мешовити стих','Mixed metre');
 const n=Number(k),word=['','','Двосложни стих','Тросложни стих','Четверац','Петерац','Шестерац','Седмерац','Осмерац','Деветерац','Десетерац','Једанаестерац','Дванаестерац','Тринаестерац','Четрнаестерац','Петнаестерац','Шеснаестерац'][n];
 const number=countLabel(n,'слог','слога','слогова','syllable','syllables');
 return (word&&!en()?sr(word)+' · ':'')+number+([8,10].includes(n)?t(' (остали)',' (other)'):'');
}
const meterCompare=(a,b)=>(parseInt(a)||1e4)-(parseInt(b)||1e4)||a.localeCompare(b);
function verseAnalysis(p,collect){
 if(meterCache.has(p)){
  const cached=meterCache.get(p);
  if(collect)for(const [terms,k,line,i] of cached.samples)collect(terms.split(' '),k,line,i,terms);
  return cached;
 }
 const samples=[];
 const counts=new Map(),first=new Map();let total=0;
 if(verseSource(p))p.text.split('\n').forEach((raw,i)=>{
  const line=raw.replace(/\[[^\]]*\]/g,' ').replace(/\s+/g,' ').trim();
  const words=meterWords(line);
  if(!words.length)return;
  const key=measureLine(words);if(key==='0')return;
  if(!first.has(key))first.set(key,i+1);total++;counts.set(key,(counts.get(key)||0)+1);
  const phrase=words.join(' ');
  samples.push([phrase,key,line,i+1]);
  if(collect)collect(words,key,line,i+1,phrase);
 });
 const ranked=[...counts].sort((a,b)=>b[1]-a[1]||meterCompare(a[0],b[0]));
 const dominant=!total?'unknown':ranked[0][1]===ranked[1]?.[1]?'mixed':ranked[0][0];
 const variation=total?1-ranked.reduce((s,[,n])=>s+(n/total)**2,0):0;
 const result={p,dominant,ranked,total,variation,first,samples};
 meterCache.set(p,result);return result;
}
function meterControls(stats=false){
 const types=[...new Set(poems.filter(p=>p.category===state.genre).map(p=>verseAnalysis(p).dominant))].sort(meterCompare);
 const optionMeter=(v,name,sel)=>'<option value="'+v+'" '+(sel===v?'selected':'')+'>'+esc(name)+'</option>';
 return '<div class="meter-tools"><label>'+t('Преовлађујући стих','Dominant metre')+'<select id="meter-choice">'+optionMeter('',t('Сви типови','All metres'),meterChoice)+types.map(k=>optionMeter(k,meterName(k),meterChoice)).join('')+'</select></label>'+(stats?'':('<label>'+t('Редослед','Order')+'<select id="meter-order">'+[['','Подразумевани','Default'],['up','Број слогова ↑','Syllables ↑'],['down','Број слогова ↓','Syllables ↓']].map(([v,s,e])=>optionMeter(v,t(s,e),meterOrder)).join('')+'</select></label><a href="#stihovi">'+t('Статистика стихова','Verse statistics')+' →</a>'))+'</div>';
}
function bindMeters(){
 if(!$('#meter-choice'))return;
 $('#meter-choice').onchange=e=>{meterChoice=e.target.value;state.page=1;listWorks()};
 $('#meter-order').onchange=e=>{meterOrder=e.target.value;state.sort='catalogue';updateSortIcon();state.page=1;listWorks()};
}
function arrangeMeters(rows){

 if(meterOrder)rows.sort((a,b)=>{
  const x=verseAnalysis(a).dominant,y=verseAnalysis(b).dominant;
  return +!parseInt(x)- +!parseInt(y)||(meterOrder==='up'?1:-1)*meterCompare(x,y);
 });
 return rows;
}
function corpusVerses(genre){
 const matches=filteredPoems();
 const selected=matches.filter(p=>!meterChoice||verseAnalysis(p).dominant===meterChoice);
 const local=groupRows(selected);
 const records=groupRows(selected.filter(verseSource));
 const signature=local.length+':'+records.map(p=>p.id).join('|');
 if(verseStats.get(genre)?.signature===signature)return verseStats.get(genre);
 const words=new Map(),meters=new Map(),lines=new Map(),works=[];
 const inc=(map,k)=>map.set(k,(map.get(k)||0)+1);
 let total=0,tokens=0;
 for(const p of records){
  const data=verseAnalysis(p,(terms,k,line,i,normalized)=>{
   total++;inc(meters,k);
   for(const w of terms){inc(words,w);tokens++}
   if(genre!=='epic')return;

   if(!lines.has(normalized))lines.set(normalized,{line,count:0,refs:[]});
   const row=lines.get(normalized);row.count++;
   if(row.refs.at(-1)?.[0]!==p)row.refs.push([p,i]);
  });
  if(data.total)works.push(data);
 }
 const desc=(a,b)=>b[1]-a[1];
 const out={works,signature,catalogue:local.length,n:works.length,total,tokens,words:[...words].sort(desc),meters:[...meters].sort(desc),
 lines:[...lines.values()].filter(x=>x.count>1).sort((a,b)=>b.count-a.count||b.refs.length-a.refs.length).slice(0,50),
 variance:works.filter(r=>r.total>=20).sort((a,b)=>b.variation-a.variation||b.total-a.total).slice(0,20)};
 verseStats.set(genre,out);return out;
}
const versePct=x=>new Intl.NumberFormat(en()?'en-GB':'sr-RS',{style:'percent',maximumFractionDigits:2}).format(x);
const verseText=s=>esc(en()?translit(s):sr(s));
function rankList(items,limit=10){
 if(!items.length)return '<p class="small">'+t('Нема резултата за овај избор.','No results for this selection.')+'</p>';
 const list=(arr,start)=>'<ol start="'+start+'">'+arr.join('')+'</ol>';
 return list(items.slice(0,limit),1)+(items.length>limit?'<details><summary>'+t('Прикажи још','Show more')+' · '+(items.length-limit)+'</summary>'+list(items.slice(limit),limit+1)+'</details>':'');
}
function showVerses(){
 const g=state.genre;
 main.innerHTML='<section class="verse-page"><div class="eyebrow">GENS</div><h1>'+t('Стихови','Verse')+'</h1><div class="verse-switch">'+['epic','lyric'].map(k=>'<button data-verse="'+k+'" aria-pressed="'+(k===g)+'">'+label(k)+'</button>').join('')+'</div><div id="catalogue">'+poemFilters()+'<div class="stat-tools">'+meterControls(true)+'<button id="clear-verse">'+t('Поништи филтере','Reset filters')+'</button></div></div><div id="verse-results"></div></section>';
 const host=$('#verse-results');let timer;
 const refresh=delay=>{
  clearTimeout(timer);
  const update=()=>{if(host.isConnected)drawVerses()};
  if(delay)timer=setTimeout(update,220);else update();
 };
 bindPoemFilters(refresh);
 $('#meter-choice').onchange=e=>{meterChoice=e.target.value;state.page=1;refresh()};
 $('#clear-verse').onclick=()=>{resetPoemFilters();showVerses()};
 main.querySelectorAll('[data-verse]').forEach(b=>b.onclick=()=>{
  if(state.genre===b.dataset.verse)return;
  resetPoemFilters();state.genre=b.dataset.verse;localStorage.setItem('gens-genre',state.genre);render()
 });
 drawVerses();
}
function drawVerses(){
 const g=state.genre,epic=g==='epic',s=corpusVerses(g);
 if(!s.total){
  $('#verse-results').innerHTML='<p class="verse-total" role="status">'+poemCount(s.catalogue)+' · '+t('Нема доступних стихова за овај избор.','No available lines for these filters.')+'</p>';return
 }
 const box=(h,body,full='')=>'<section class="verse-box '+full+'"><h2>'+h+'</h2>'+body+'</section>';
 const chart=box(t('Учесталост типова стиха','Metre frequencies'),metreRows(s));
 const words=box(t('Најчешће речи','Most frequent words'),'<label class="word-size"><input type="checkbox" id="word-size" '+(longWords?'checked':'')+'> '+t('Само речи од најмање 4 слова','Only words of 4 or more letters')+'</label><div id="word-list"></div>');
 const wordList=()=>rankList(s.words.filter(([word])=>!longWords||word.length>=4).slice(0,100).map(([word,n])=>'<li><b>'+fmt(n)+'</b>'+verseText(word)+'</li>'),10);
 const lines=epic?box(t('Најчешћи стихови','Most frequent lines'),rankList(s.lines.map(x=>'<li><details><summary><b>'+fmt(x.count)+'</b>'+verseText(x.line)+'</summary><p>'+poemCount(x.refs.length)+'</p>'+x.refs.map(([p,i])=>'<a href="'+poemURL(p)+'/'+i+'">'+esc(poemTitle(p))+' · '+t('стих ','line ')+i+' ↗</a>').join('')+'</details></li>'))):'';
 const varied=epic?box(t('Песме са највећом разноликошћу стиха','Poems with the most varied metres'),'<p>'+t('Удео парова различитог типа при два независна избора стиха. Укључене су песме са бар 20 стихова.','Chance that two independently sampled lines have different metres. Poems with at least 20 lines.')+'</p>'+rankList(s.variance.map(r=>'<li><b>'+versePct(r.variation)+'</b><a href="'+poemURL(r.p)+'">'+esc(poemTitle(r.p))+'</a><small>'+verseCount(r.total)+' · '+r.ranked.slice(0,2).map(([k,n])=>meterName(k)+' ('+fmt(n)+')').join(' · ')+'</small></li>'))):'';
 $('#verse-results').innerHTML='<p class="verse-total" aria-live="polite">'+t('Обухват','Coverage')+' · '+fmt(s.n)+' / '+poemCount(s.catalogue)+' · '+verseCount(s.total)+' · '+countLabel(s.tokens,'реч','речи','речи','word','words')+'</p><details class="verse-method"><summary>'+t('Како су бројани стихови и речи?','How are lines and words counted?')+'</summary><p>'+t('По један доступан изворни текст по групи песама која испуњава филтере (предност има главна варијанта ако испуњава услове), без описа и превода. Сва понављања се рачунају, укључујући припеве. Занемарују се величина слова и интерпункција. Падежни облици се броје засебно.','One available original per poem group matching the selected filters (the canonical version is preferred if it matches). Descriptions and translations are excluded. Repeats and refrains count. Case and punctuation are ignored, inflected forms count separately.')+'</p><p>'+t('Тип стиха је процена према броју самогласника, слоготворном р и границама речи. Граница после четвртог слога указује на могућу цезуру 4 + 6 или 4 + 4. Изговор, акценат и припев могу променити резултат. У каталогу је наведен најчешћи тип, а при изједначењу мешовити стих.','Metre is estimated from vowels, syllabic r and word boundaries. A break after four syllables suggests 4 + 6 or 4 + 4. Pronunciation, stress and refrains may affect results. The catalogue uses the most frequent type and marks ties as mixed.')+'</p></details><div class="verse-grid">'+chart+words+lines+varied+'</div>';
 bindMetreRows(s);
 $('#word-list').innerHTML=wordList();$('#word-size').onchange=e=>{longWords=e.target.checked;$('#word-list').innerHTML=wordList()};
}
const verseLengths=new WeakMap();
function availableVerseCount(p){if(verseLengths.has(p))return verseLengths.get(p);const n=!verseSource(p)?null:p.text.split('\n').filter(line=>/[\p{L}\p{N}]/u.test(line)).length;const count=n>0?n:null;verseLengths.set(p,count);return count}
function lengthLabel(p){const n=availableVerseCount(p);return n===null?t('Број стихова није утврђен','Verse count not verified'):verseCount(n)}
function lengthSortName(mode){return mode==='longest'?t('Најдуже прво','Longest first'):mode==='shortest'?t('Најкраће прво','Shortest first'):t('Каталошки редослед','Catalogue order')}
function lengthSortControl(){return '<label class="length-sort-control" for="length-sort"><span id="length-sort-icon" aria-hidden="true"></span><select id="length-sort" aria-label="'+esc(t('Редослед по дужини','Sort by length'))+'">'+['catalogue','longest','shortest'].map(mode=>'<option value="'+mode+'" '+(state.sort===mode?'selected':'')+'>'+esc(lengthSortName(mode))+'</option>').join('')+'</select></label><span id="length-sort-status" class="sort-sr-only" role="status" aria-live="polite"></span>'}
function updateSortIcon(){const b=$('#length-sort'),icon=$('#length-sort-icon');if(!b||!icon)return;const mode=state.sort;const help=t('Број стихова у приказаном изворном запису; одломци према сачуваним стиховима, непотврђене дужине на крају.','Verse count in the displayed original witness; fragments use surviving verses, unverified lengths appear last.');b.title=help;b.value=mode;b.dataset.sortMode=mode;const arrow=mode==='shortest'?'<path d="M19 19V5m-4 4 4-4 4 4"/>':mode==='longest'?'<path d="M19 5v14m-4-4 4 4 4-4"/>':'<path d="M18 6v12m-3-9 3-3 3 3m-6 6 3 3 3-3"/>';icon.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h10M3 12h7M3 18h4"/>'+arrow+'</svg>';const status=$('#length-sort-status');if(status)status.textContent=lengthSortName(mode)}
function sortWorkRows(rows){if(state.sort==='catalogue')return rows;const dir=state.sort==='longest'?-1:1;return [...rows].sort((a,b)=>{const x=availableVerseCount(a),y=availableVerseCount(b);if(x===null&&y!==null)return 1;if(y===null&&x!==null)return -1;return (x===null?0:(x-y)*dir)||a.id.localeCompare(b.id,'en',{numeric:true})})}
function groupRows(rows){const groups=new Map();for(const p of rows){const id=canonicalId(p);if(!groups.has(id)||p.id===id)groups.set(id,p)}return [...groups.values()]}
function relatedSongs(p){return (variantData.related||[]).filter(r=>r.from_id===p.id||r.to_id===p.id).map(r=>{const other=byId.get(r.from_id===p.id?r.to_id:r.from_id);return other?'<div class="related-source"><strong>'+t('Повезана песма','Related song')+':</strong> <a href="'+poemURL(other)+'">'+esc(poemTitle(other))+'</a> · '+esc(t(r.relation_sr,r.relation_en))+' <a href="'+safe(r.source_url)+'" target="_blank" rel="noopener">'+esc(t(r.source_sr,r.source_en))+' ↗</a></div>':''}).join('')}
function attributionInfo(p){const a=variantData.attributions?.[p.id];return (a?'<div class="related-source"><strong>'+t('Ауторство','Authorship')+': '+esc(t(a.name_sr,a.name_en))+'</strong> · '+esc(t(a.note_sr,a.note_en))+' <a href="'+safe(a.source_url)+'" target="_blank" rel="noopener">'+esc(t(a.source_sr,a.source_en))+' ↗</a></div>':'')+(p.collection_scope_sr?'<small>'+esc(t(p.collection_scope_sr,p.collection_scope_en))+'</small>':'')+(p.printed_number_note_sr?'<small>'+esc(t(p.printed_number_note_sr,p.printed_number_note_en))+'</small>':'')+(p.title_kind==='incipit'?'<small>'+t('Извор нема посебан наслов; приказан је почетни стих.','The source gives no separate title; the incipit is used.')+'</small>':'')+(p.source_mark?'<small>'+t('Ознака у извору:','Mark in the source:')+' '+esc(p.source_mark)+'</small>':'')}
function sourceTop(p){const d=sourceDetails[p.id]||{},pos=sourcePosition(p);if(sourceCollection(p)==='sanu')return '<div class="reader-source"><strong>'+esc(sourceLabel(p))+'</strong><div>'+esc(en()?p.edition_en:sr(p.edition))+'</div><a href="'+safe(p.source_url)+'" target="_blank" rel="noopener">'+t('Изворни запис','Original record')+' ↗</a>'+sourceMetadataPanel(p)+'</div>';return '<div class="reader-source"><strong>'+esc(sourceLabel(p))+'</strong><div>'+esc(en()?translit(sourceWitness(p)):sr(sourceWitness(p)))+'</div>'+(!pos.verified?'<small>'+t('Каталошки број означава место записа у каталогу. Број у штампаном издању није независно потврђен.','Catalogue number/order; printed numbering has not been independently verified.')+'</small>':'')+'<a href="'+safe(p.source_revision_url||p.source_url)+'" target="_blank" rel="noopener">'+t('Извор текста','Text source')+' ↗</a>'+((variantData.verified_duplicate_positions||[]).filter(a=>a.variant_id===p.id&&!a.alias_only).map(a=>'<div class="duplicate-source"><a href="'+safe(a.source_url)+'" target="_blank" rel="noopener">'+esc(sourceLabel(p,a))+' ↗</a> · '+t('Исти текст','Same text')+'</div>').join(''))+((variantData.verified_positions?.[p.id]?.witness_url&&variantData.verified_positions[p.id].witness_url!==(p.source_revision_url||p.source_url))?'<div><a href="'+safe(variantData.verified_positions[p.id].witness_url)+'" target="_blank" rel="noopener">'+t('Потврђено штампано издање','Verified printed edition')+' ↗</a></div>':'') +creditLine(p)+attributionInfo(p)+relatedSongs(p)+historicalMetadataPanel(p)+'</div>'}
function variantChooser(p){const g=variantById.get(p.id);if(!g||g.variant_ids.length<2)return '';return '<label class="variant-chooser"><strong>'+t('Варијанта песме','Poem variant')+'</strong><select id="poem-variant" aria-label="'+t('Изаберите варијанту песме','Choose poem variant')+'">'+g.variant_ids.map((id,i)=>{const q=byId.get(id);return '<option value="'+esc(id)+'" '+(p.id===id?'selected':'')+'>'+esc((i+1)+'. '+poemTitle(q)+' — '+sourceLabel(q))+'</option>'}).join('')+'</select></label>'}
function wireVariantChooser(){const selector=$('#poem-variant');if(selector)selector.onchange=e=>{location.hash='#delo/'+encodeURIComponent(e.target.value)}}
const firstLine=p=>p.text.split('\n').find(x=>x.trim())||'';
function paintNav(route){const portal=$('#portal-return');if(portal)portal.textContent=t('← Српска књижевност','← Serbian Literature');nav.innerHTML=[['dela','Дела','Works'],['stihovi','Стихови','Verse'],['likovi','Ликови','Characters'],['mesta','Места','Places'],['pevaci','Певачи','Singers'],['sakupljaci','Сакупљачи','Collectors'],['recnik','Речник','Glossary'],['pretraga','Претрага','Search'],['o-projektu','О пројекту','About']].map(([r,s,e])=>'<a href="#'+r+'" class="'+((route===r||route==='delo'&&r==='dela'||route==='lik'&&r==='likovi'||route==='mesto'&&r==='mesta'||route==='pevac'&&r==='pevaci'||route==='sakupljac'&&r==='sakupljaci')?'active':'')+'">'+t(s,e)+'</a>').join('');document.querySelectorAll('[data-lang]').forEach(b=>{b.classList.toggle('active',b.dataset.lang===state.lang);b.setAttribute('aria-pressed',b.dataset.lang===state.lang)});document.documentElement.lang=state.lang;document.title='Gens — '+t('Српска и сродна јужнословенска усмена поезија','Serbian and related South Slavic oral poetry');$('.skip').textContent=t('Пређи на садржај','Skip to content')}
function renderFooter(route){const img=art(route==='likovi'||route==='lik'?'jug-bogdan':route==='mesta'||route==='mesto'?'car-dusan-dubrovnik':route==='o-projektu'?'anastas-guslar':route==='pretraga'?'suncobran':state.genre==='lyric'?'vocnjak':'knezeva-vecera-nm');footer.innerHTML=(img?'<div class="footer-art"><img src="'+esc(img.path)+'" alt="'+esc(en()?img.title_en:sr(img.title_cyr))+'" loading="lazy"></div>':'')+'<div class="footer-inner"><div class="footer-brandgroup"><a class="brand" href="#dela">GENS<span>✦</span></a><span>'+t('Српска и сродна јужнословенска усмена поезија','Serbian and related South Slavic oral poetry')+'</span><a class="portal-footer-link" href="https://serbian-literature.github.io/">'+t('← Српска књижевност','← Serbian Literature')+'</a></div><a href="#o-projektu/dizajn">'+t('Сликарство и извори','Art and sources')+' ↗</a></div>'}
function workCard(p){const g=variantById.get(p.id),primary=byId.get(canonicalId(p))||p,tr=trById.get(p.id),line=p.linked_summary_en&&en()?p.linked_summary_en:en()&&tr?tr.text?.split('\n').find(x=>x.trim()):firstLine(p);return '<a class="card" href="'+poemURL(p)+'"><div class="meta">'+esc(sourceLabel(p))+(witnessYear(p)&&witnessYear(p)!==String(sourcePosition(p).year)?' · '+t('препис','witness')+' '+witnessYear(p):'')+(p.category==='lyric'?' · '+esc(lyricTypeName(lyricTypeFor(p))):cycleFor(p)?' · '+esc(cycleName(cycleFor(p).cycle)):'')+'</div>'+'<h3>'+esc(poemTitle(primary))+'</h3>'+creditLine(p)+(p.id!==primary.id&&poemTitle(p)!==poemTitle(primary)?'<div class="small">'+esc(poemTitle(p))+'</div>':'')+(g&&g.variant_ids.length>1?'<div class="variant-count">'+fmt(g.variant_ids.length)+' '+t('варијанте','variants')+'</div>':'')+''+(verseSource(p)?'<div class="verse-tag">'+meterName(verseAnalysis(p).dominant)+'</div>':'')+'<div class="line">'+esc(en()?tr||p.linked_summary_en?line:translit(line):sr(line))+'</div><div class="card-bottom"><span>'+(p.source_status==='linked_original'?t('Изворни текст у архиви','Original in archive')+' · '+lengthLabel(p):lengthLabel(p))+'</span>'+(isFragment(p)?'<span class="badge">'+t('Одломак','Fragment')+'</span>':'')+(tr?'<span class="badge">'+t('Превод','English')+'</span>':p.linked_translation_en?'<span class="badge">'+t('Скраћени превод','Abridged translation')+'</span>':'')+'<span>→</span></div></a>'}
function frieze(ids){return '<div class="art-frieze" aria-hidden="true">'+ids.map((id,i)=>'<div class="art-strip art-strip-'+i+'" style="background-image:url(&quot;'+esc(art(id)?.path||'')+'&quot;)"></div>').join('')+'</div>'}
function hero(){return '<section class="hero"><div><div class="eyebrow">'+t('Књижевност усменог предања','A library of oral tradition')+'</div><h1>GENS</h1><div class="ornament">✦</div><h2>'+t('Српска и сродна јужнословенска усмена поезија','Serbian and related South Slavic oral poetry')+'</h2><p>'+t('Епске и лирске песме из збирки Вука Стефановића Караџића, Симе Милутиновића Сарајлије, Богољуба Петрановића, Валтазара Богишића и Етнографског института САНУ. Читајте стихове, откривајте јунаке и места усменог предања и упоредите песме са доступним енглеским преводима.','Epic and lyric poetry from the collections of Vuk Stefanović Karadžić, Sima Milutinović Sarajlija, Bogoljub Petranović, Valtazar Bogišić and the Institute of Ethnography SASA. Read the verses, explore the characters and places of the oral tradition, and compare poems with available English translations.')+'</p></div>'+pic(state.genre==='lyric'?'pletilja':'guslar')+'</section>'+frieze(state.genre==='lyric'?['vocnjak','deca-dud','ostrvo-ljubavi']:['car-dusan-dubrovnik','knezeva-vecera-nm','boj-kosovo'])}
function genreButton(g,img){return '<button class="genre" data-genre="'+g+'" aria-pressed="'+(state.genre===g)+'"><img src="'+esc(art(img)?.path||'')+'" alt=""><div><h3>'+label(g)+'</h3></div></button>'}
// The archive names informants independently of the Vuk singer authority list.
// Keep joint credits together and do not infer identities from collectors or titles.
const confirmedAdditionalInformants=new Set(['Стана М. Ћулибрк','Мара И. Грбић','Јела Несторовић','Вукица Ковачевић','Руја Мићић','Софија Солдо','Часлав Лазаревић','Ана Јосић','Тонка Панић']);
function recordedCredits(p){
 if(p.id==='vuk-5-665')return ['Симана Пиштеље']; // First note to Несретни сватови.
 const raw=(p.source_metadata?.['Казивач']||'').trim();
 if(!raw){const s=(p.source_metadata?.['Казивач према извору']||'').trim();return s?[s]:[]}
 const segments=raw.split(';'),head=s=>s.split(',')[0].replace(/\s+/g,' ').trim().replace(/\.$/,'');
 const first=head(segments[0]);
 const directSplits={
  'Бригадирке Кикиндско-кнежевачке бригаде: Зора Трепић':['Зора Трепић'],
  'Стана Јапунџић и Милица Шкрбић':['Стана Јапунџић','Милица Шкрбић'],
  'Дара Аџић и Стоја':['Дара Аџић','Стоја']
 };
 const names=[...(directSplits[first]||[first]),...segments.slice(1).map(head).filter(n=>confirmedAdditionalInformants.has(n))];
 if(first==='Рацковић Ружа'&&segments[0].includes('Петровић Јованка, Ђукић Савка'))names.push('Петровић Јованка','Ђукић Савка');
 return [...new Set(names.filter(Boolean))];
}
function recordedCredit(p){return recordedCredits(p).join('; ')}
function lyricCredit(p){return p.category==='lyric'?recordedCredit(p):''}
function creditLabel(s){return en()?translit(s):sr(s)}
function creditLine(p){
 const names=recordedCredits(p);
 return names.length?'<div class="small narrator">'+(names.length>1?t('Казивачи','Informants'):t('Казивач','Informant'))+' · '+esc(names.map(creditLabel).join('; '))+'</div>':'';
}
function performerMatches(p){
 return !state.singer||(state.singer.startsWith('record:')?recordedCredits(p).includes(state.singer.slice(7)):singerFor(p).some(x=>x.singer_id===state.singer));
}
function refreshPerformers(){
 const select=$('#singer-filter'),lyric=state.genre==='lyric',options=new Map();
 const epicNames=new Map((singerData.singers||[]).map(s=>[s.id,singerName(s)]));
 for(const p of poems){
  if(p.category!==state.genre||!sourceMatches(p)||!volumeMatches(p))continue;
  if(lyric){
   if(state.lyricType&&lyricTypeFor(p)!==state.lyricType)continue;
   for(const key of recordedCredits(p))options.set('record:'+key,creditLabel(key));
  }else{
   if(state.cycle&&cycleFor(p)?.cycle!==state.cycle)continue;
   const known=singerFor(p);for(const {singer_id:id} of known)if(epicNames.has(id))options.set(id,epicNames.get(id));
   if(!known.length)for(const key of recordedCredits(p))options.set('record:'+key,creditLabel(key));
  }
 }
 if(!options.has(state.singer))state.singer='';
 const collator=new Intl.Collator(en()?'en':state.lang);
 select.hidden=!options.size;
 select.setAttribute('aria-label',lyric?t('Казивач према запису','Informant as recorded'):t('Певач или казивач','Singer or informant'));
 select.innerHTML='<option value="">'+(lyric?t('Сви казивачи','All informants'):t('Сви певачи и казивачи','All singers and informants'))+'</option>'+[...options].sort((a,b)=>collator.compare(a[1],b[1])).map(([key,title])=>'<option value="'+esc(key)+'">'+esc(title)+'</option>').join('');
 select.value=state.singer;
}
function positionMatches(p,no,volume='',year=''){
 return [null,...(variantData.verified_duplicate_positions||[]).filter(a=>a.variant_id===p.id)].some(alias=>{
  const pos=sourcePosition(p,alias);
  return (!volume||String(pos.volume)===volume)&&(!year||sourceYears(p,alias).includes(year))&&Number(pos.number??pos.sequence)===Number(no);
 });
}
function catalogueReference(q){
 const text=norm(q.trim());
 const pair=text.match(/^(?:(?:vuk(?: stefanovic)? karadzic|vuk)\s*[·,]?\s*)?(?:(\d{4})\s*[·,]\s*)?(?:knj(?:iga)?\.?|vol\.?)?\s*(\d)\s*(?:[\/:·,]|\s)\s*(?:(?:kat(?:aloski)?\.?\s*)?(?:br(?:oj)?\.?|no\.?)\s*)?(\d+)$/);
 return pair?{year:pair[1],volume:pair[2],number:pair[3]}:null;
}

function pathways(items){
 return '<div class="start-paths">'+items.map(([link,a,b,c,d])=>'<a href="'+link+'"><strong>'+t(a,b)+' ↗</strong>'+t(c,d)+'</a>').join('')+'</div>';
}
function gensScope(ep,ly){
 const available=translations.filter(x=>byId.has(x.id||x.source_id)&&x.text),n=available.length,m=available.filter(x=>x.translation_type==='machine').length,h=available.filter(x=>x.translation_type!=='machine'&&x.translator&&x.edition&&x.year).length,r=available.filter(x=>x.human_reviewed===true||x.reviewed===true).length;
 const pct=x=>new Intl.NumberFormat(en()?'en':'sr',{style:'percent',maximumFractionDigits:1}).format(x/(n||1));
 const overlap=ep+ly-groupRows(poems).length;
 return '<section class="archive-context"><p>'+t('Српска усмена традиција и сродни јужнословенски записи. Укључујемо целе збирке и варијанте ради поређења. Богишићеви записи обухватају више традиција.','Serbian oral tradition and related South Slavic records. Collections and variants are included for comparison. Bogišić’s records span multiple traditions.')+'</p><details><summary>'+t('Преводи са машинском ознаком','Translations marked as machine-generated')+' · '+fmt(m)+' / '+fmt(n)+' ('+pct(m)+') · '+t('Потврђена људска ревизија','Documented human review')+' '+pct(r)+'</summary><p>'+t('Број потпуних превода горе означава изворне записе са бар једним целовитим преводом, а проценти се односе на појединачне целовите преводе. Један запис може имати више превода. Скраћени преводи нису урачунати.','The complete translation count above refers to witnesses with at least one complete version, while percentages refer to individual complete translations. A witness may have multiple translations. Abridged translations are excluded.')+' '+t('Именовани историјски преводи','Named historical translations')+' · '+fmt(h)+' / '+fmt(n)+' ('+pct(h)+'). '+t('Нула документованих људских ревизија не значи да прегледа није било.','Zero documented human reviews does not establish that no review took place.')+'</p></details><p>'+t('У обе жанровске групе јавља се '+overlap+' заједничких група варијаната. У укупном збиру свака се броји једном.','The two genres share '+overlap+' variant groups. Each group counts once in the total.')+'</p>'+
 pathways([['#lik/knez-lazar','Косовски циклус','Kosovo cycle','Пратите Лазара од песме до песме.','Follow Lazar from one song to another.'],['#lik/marko-kraljevic','Марко Краљевић','Marko Kraljević','Упоредите обраћања јунаку у стиховима.','Compare ways of addressing the hero.'],['#delo/vuk-2-029','Женидбе с препрекама','Wedding trials','Како Милош помаже цару на путу по невесту?','How does Miloš help the emperor win his bride?']])+'</section>';
}
function guideIndex(r){
 const notes={likovi:['Преглед обухвата изабране ликове. Имена тражимо у различитим падежима и проверавамо контекст. Имењаци и посредни помени остају извор грешке. Епски лик није биографија историјске особе.','Selected characters indexed by name forms and context. Namesakes and indirect references remain uncertain. Epic characters are distinct from historical persons.'],mesta:['Места се издвајају из стихова. Карта обухвата само лоциране називе. Место радње и место бележења могу се разликовати.','Names come from verses. Only located places appear on the map. The setting may differ from the recording site.'],pevaci:['Именик обухвата документоване атрибуције из Вукових збирки. Казивачи теренских записа доступни су у филтеру лирских песама.','This directory covers documented Vuk attributions. Field informants appear in the lyric filter.'],sakupljaci:['Имена преузимамо из издања и архивских описа. Подаци о приређивачу не потврђују ко је забележио сваки стих.','Names follow editions and archive descriptions. An editor need not have recorded every verse.']};
 if(notes[r])main.querySelector('h1')?.insertAdjacentHTML('afterend','<p class="small">'+t(...notes[r])+'</p>');
}
function resetPoemFilters(){
 Object.assign(state,{query:'',source:'',volume:'',catalogueNo:'',cycle:'',lyricType:'',singer:'',onlyTranslated:false,scope:'title',page:1,sort:'catalogue'});
 meterChoice='';meterOrder='';longWords=false;
}
function bindPoemFilters(refresh){
 adjustVolume();refreshPerformers();
 const change=(fn,delay=false)=>e=>{fn(e.target);state.page=1;refresh(delay)};
 $('#catalogue-no').oninput=change(el=>state.catalogueNo=el.value.trim(),true);
 $('#scope').value=state.scope;
 $('#scope').onchange=change(el=>state.scope=el.value);
 $('#source-filter').value=state.source;
 $('#source-filter').onchange=change(el=>{state.source=el.value;adjustVolume();refreshPerformers()});
 $('#cycle-filter').value=state.genre==='lyric'?state.lyricType:state.cycle;
 $('#cycle-filter').onchange=change(el=>{state[state.genre==='lyric'?'lyricType':'cycle']=el.value;refreshPerformers()});
 $('#singer-filter').onchange=change(el=>state.singer=el.value);
 $('#search').oninput=change(el=>state.query=el.value,true);
 $('#volume').onchange=change(el=>{state.volume=el.value;refreshPerformers()});
 $('#translated').onchange=change(el=>state.onlyTranslated=el.checked);
}
function metreRows(s){
 return '<p class="small">'+t('Изаберите тип стиха да видите у којим се песмама јавља.','Select a metre to see which poems contain it.')+'</p>'+s.meters.map(([k,n],i)=>
 (i===8?'<details><summary>'+t('Остали типови','Other metres')+'</summary>':'')+
 '<details class="meter-group" data-metre="'+k+'"><summary class="meter-row"><span>'+meterName(k)+'</span><span class="meter-track"><i style="width:'+100*n/s.meters[0][1]+'%"></i></span><b>'+fmt(n)+' · '+versePct(n/s.total)+'</b></summary><div class="meter-poems"></div></details>').join('')+(s.meters.length>8?'</details>':'');
}
function bindMetreRows(s){
 main.querySelectorAll('[data-metre]').forEach(el=>el.ontoggle=()=>{
  const host=el.querySelector('.meter-poems');
  if(!el.open||host.childElementCount)return;
  const key=el.dataset.metre;
  const matches=s.works.filter(w=>w.first.has(key)).map(w=>({p:w.p,i:w.first.get(key),n:w.ranked.find(([k])=>k===key)[1]})).sort((a,b)=>b.n-a.n||poemTitle(a.p).localeCompare(poemTitle(b.p),state.lang));
  const more=document.createElement('button');more.type='button';
  host.innerHTML='<p>'+poemCount(matches.length)+' · '+t('Веза води до првог примера.','Links open the first example.')+'</p><div></div>';
  let limit=0;
  function append(){
   const batch=matches.slice(limit,limit+12);
   host.querySelector('div').insertAdjacentHTML('beforeend',batch.map(({p,i,n})=>'<a href="'+poemURL(p)+'/'+i+'"><strong>'+esc(poemTitle(p))+' ↗</strong><span>'+verseCount(n)+'</span><small>'+esc(sourceLabel(p))+'</small><q>'+verseText(verseLines(p)[i-1])+'</q></a>').join(''));
   limit+=batch.length;
   more.textContent=t('Прикажи још','Show more')+' · '+fmt(matches.length-limit);
   if(limit===matches.length)more.remove();
  }
  host.append(more);more.onclick=()=>{const start=limit;append();host.querySelector('div').children[start]?.focus({preventScroll:true})};append();
 });
}

function poemFilters(){return '<div class="controls poem-controls"><div class="poem-query"><input id="search" type="search" placeholder="'+t('Претражите песме…','Search poems…')+'" aria-label="'+t('Претрага','Search')+'" value="'+esc(state.query)+'"><select id="scope" aria-label="'+t('Област претраге','Search field')+'"><option value="title">'+t('Наслов','Title')+'</option><option value="text">'+t('Наслов и стихови','Title and verses')+'</option></select></div>'+'<select hidden id="volume"  aria-label="'+t('Књига','Volume')+'"><option value="">'+t('Све књиге','All volumes')+'</option>'+[...new Set(poems.filter(p=>p.category===state.genre&&sourceCollection(p)==='vuk').map(p=>sourcePosition(p).volume))].sort((a,b)=>a-b).map(n=>'<option value="'+n+'">'+esc(volLabel(n))+'</option>').join('')+'</select><input id="catalogue-no" hidden type="search" inputmode="numeric" pattern="[0-9]*" placeholder="'+t('Број песме','Poem number')+'" aria-label="'+t('Број песме у књизи','Poem number within volume')+'"><select id="source-filter"  aria-label="'+t('Извор','Source')+'">'+sourceOptions()+'</select><select id="cycle-filter" aria-label="'+(state.genre==='lyric'?t('Тип лирске песме','Lyric type'):t('Циклус','Cycle'))+'">'+genreFilterOptions(state.genre==='lyric')+'</select><select id="singer-filter" hidden></select><label><input type="checkbox" id="translated" '+(state.onlyTranslated?'checked':'')+'> '+t('С преводом','With translation')+'</label></div>'}
function showWorks(){const ep=groupRows(poems.filter(p=>p.category==='epic')).length,ly=groupRows(poems.filter(p=>p.category==='lyric')).length;main.innerHTML=hero()+'<div class="genres">'+genreButton('epic','kosovka')+genreButton('lyric','devojka-kanarinac')+'</div><div class="stats">'+[[groupRows(poems).length,t('Песме','Poems')],[poems.length,t('Текстови и варијанте','Texts and variants')],[ep,t('Епске','Epic')],[ly,t('Лирске','Lyric')],[trById.size,t('Потпуни преводи','Complete translations')]].map(([n,l])=>'<div class="stat"><strong>'+fmt(n)+'</strong><small>'+l+'</small></div>').join('')+'</div>'+gensScope(ep,ly)+'<section id="catalogue"><div class="section-head"><h2>'+label(state.genre)+'</h2><span class="small" id="work-count"></span></div>'+poemFilters()+'<div class="catalogue-sort">'+meterControls()+lengthSortControl()+'</div><div id="work-list" class="works"></div><div id="pagination" class="pagination"></div></section>'+homeGallery();
bindPoemFilters(listWorks);bindMeters();updateSortIcon();$('#length-sort').onchange=e=>{const mode=e.target.value;if(!['catalogue','longest','shortest'].includes(mode))return;meterOrder='';if($('#meter-order'))$('#meter-order').value='';state.sort=mode;state.page=1;updateSortIcon();listWorks()};document.querySelectorAll('[data-genre]').forEach(b=>b.onclick=()=>{state.genre=b.dataset.genre;localStorage.setItem('gens-genre',state.genre);resetPoemFilters();render();$('#catalogue').scrollIntoView({block:'start',behavior:'smooth'})});listWorks()}
const queryText=new WeakMap();
function searchPoemText(p){
 let item=queryText.get(p);
 if(!item){item={title:norm(p.title_sr+' '+(trById.get(p.id)?.title_en||p.linked_title_en||''))};queryText.set(p,item)}
 if(state.scope!=='text')return item.title;
 return item.full??=item.title+' '+norm(p.text+' '+(trById.get(p.id)?.text||p.linked_translation_en||''));
}
function filteredPoems(){const q=norm(state.query.trim()),ref=catalogueReference(q);let rows=poems.filter(p=>p.category===state.genre&&volumeMatches(p)&&sourceMatches(p)&&(!state.onlyTranslated||trById.has(p.id)||p.linked_translation_en)&&(state.genre==='lyric'?(!state.lyricType||lyricTypeFor(p)===state.lyricType):(!state.cycle||cycleFor(p)?.cycle===state.cycle))&&performerMatches(p)&&(!state.catalogueNo||positionMatches(p,state.catalogueNo,state.volume,state.source.split(':')[1]))).filter(p=>ref?sourceCollection(p)==='vuk'&&positionMatches(p,ref.number,ref.volume,ref.year):!q||searchPoemText(p).includes(q));return rows}
function listWorks(){const rows=arrangeMeters(sortWorkRows(groupRows(filteredPoems().filter(p=>!meterChoice||verseAnalysis(p).dominant===meterChoice))));const size=36,pages=Math.max(1,Math.ceil(rows.length/size));state.page=Math.min(state.page,pages);$('#work-count').textContent=poemCount(rows.length);$('#work-list').innerHTML=rows.slice((state.page-1)*size,state.page*size).map(workCard).join('')||'<div class="empty">'+t('Нема песама које одговарају претрази.','No poems match your search.')+'</div>';$('#pagination').innerHTML='<button id="prev" '+(state.page<=1?'disabled':'')+'>← '+t('Претходна','Previous')+'</button><span class="small">'+state.page+' / '+pages+'</span><button id="next" '+(state.page>=pages?'disabled':'')+'>'+t('Следећа','Next')+' →</button>';$('#prev').onclick=()=>{state.page--;listWorks();$('#catalogue').scrollIntoView({behavior:'smooth'})};$('#next').onclick=()=>{state.page++;listWorks();$('#catalogue').scrollIntoView({behavior:'smooth'})}}
function entityName(e){return en()?e.name_en:sr(e.name_sr)}
function entityLink(e){return '#'+(e.kind==='character'?'lik':'mesto')+'/'+encodeURIComponent(e.id)}
const mapInstances={};
function mapPanel(kind='place'){
 const singer=kind==='singer',label=singer?t('Карта места записивања','Map of recording locations'):t('Карта места','Map of places');
 const note=singer?t('Приказана су само документована места записивања. Величина ознаке зависи од броја приписаних песама. Изаберите ознаку за извор и песме.','Only documented recording locations are shown. Marker size reflects the number of attributed poems. Select a marker for sources and poems.'):t('Превуците карту, приближите је покретом два прста или точкићем миша и изаберите ознаку за повезане песме. Величина ознаке зависи од броја помињања у стиховима.','Drag to move the map, pinch or scroll to zoom, and select a marker for related poems. Marker size reflects mentions in the verses.');
 return '<section class="map-panel"><div class="map-top"><div><h2>'+label+'</h2><p class="small">'+note+'</p></div></div><div id="'+kind+'-map-canvas" class="map-canvas"></div><div id="'+kind+'-map-selection" class="map-selection" aria-live="polite"></div><div class="map-legend"><span>● '+t('Насеље','Settlement')+'</span><span>◇ '+t('Приближни регион','Approximate region')+'</span>'+(singer?'<span class="map-residence-key">● '+t('Место записивања','Place of recording')+'</span>':'')+'<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a><a href="https://www.geonames.org/export/" target="_blank" rel="noopener">GeoNames</a></div></section>';
}
function mapOptions(kind,initial,onSelect){
 return {key:kind,initial,countLabel:kind==='singer'?attributedCount:mentionCount,english:en(),translit:sr,label:kind==='singer'?t('Интерактивна карта места записивања','Interactive map of recording locations'):t('Интерактивна карта места из песама','Interactive map of places in the poems'),labels:{zoomIn:t('Приближи карту','Zoom in'),zoomOut:t('Удаљи карту','Zoom out'),reset:t('Врати почетни приказ','Reset view')},onSelect};
}
function redrawMap(rows){
 const geo=mapData.maps?.all,node=$('#place-map-canvas'),selection=$('#place-map-selection');if(!geo||!node||!window.GensMap)return;
 const ids=new Map(rows.map(e=>[e.id,e]));
 const markers=Object.entries(geo.markers).filter(([id])=>ids.has(id)).map(([id,xy])=>{const e=ids.get(id),name=entityName(e),point=mapData.points[id];const count=visibleMentionCount(e);return {id,xy,name,shortLabel:name,label:name,count,poemCount:e.visible.length,approx:!!point?.approx,major:count>=40,href:entityLink(e),source:point?.source_url};});
 mapInstances.place?.destroy();selection.innerHTML='';
 mapInstances.place=window.GensMap.mount(node,geo,markers,mapOptions('place',{x:211,y:165,width:400},group=>{selection.innerHTML=group.map(m=>'<article class="map-info-card"><div><strong>'+esc(m.name)+'</strong><div class="small">'+esc(mentionCount(m.count)+' · '+poemCount(m.poemCount))+'</div></div><a class="map-info-link" href="'+m.href+'">'+t('Отвори место','Open place')+' →</a></article>').join('')}));
}
function singerRelationship(o){const labels={origin:['Порекло','Place of origin'],birthplace:['Родно место','Birthplace'],residence:['Место боравка','Place of residence'],childhood_residence:['Место одрастања','Childhood residence'],recording:['Место записивања','Place of recording'],recording_place:['Место записивања','Place of recording'],associated_place:['Документовано место','Documented place'],family_origin:['Породично порекло','Family origin']};const pair=labels[o.relationship]||['Документовано место','Documented place'];return t(o.relationship_sr||pair[0],o.relationship_en||pair[1]);}
function singerOriginRows(rows){
 const allowed=new Map(rows.map(s=>[s.id,s])),data=Array.isArray(singerOrigins)?singerOrigins:(singerOrigins.points||[]);
 return data.filter(x=>['recording','recording_place'].includes(x.relationship)&&allowed.has(x.singer_id)&&Number.isFinite(x.lat)&&Number.isFinite(x.lon)).map(x=>({...x,singer:allowed.get(x.singer_id)}));
}
function entityIndex(kind){const character=kind==='character';const title=character?t('Ликови','Characters'):t('Места','Places');main.innerHTML='<section class="page-hero '+(character?'':'places-heading')+'"><div><div class="eyebrow">GENS · '+t('Индекс','Index')+'</div><h1>'+title+'</h1><div class="ornament">✦</div><p>'+ (character?t('Јунаци и именовани ликови из објављених песама. Избор од 33 одреднице није исцрпан. Изаберите лик да видите стихове и песме у којима се помиње.','Heroes and named figures in the published poems. The 33 entries are a selection, not an exhaustive index. Select a character to find the verses and poems in which they occur.'):t('Градови, предели и реке у народној поезији. Изаберите место за стихове у којима је забележено.','Cities, landscapes and rivers of the oral tradition. Select a place to see the verses in which it appears.'))+'</p></div>'+(character?pic('marko'):'')+'</section>'+(character?frieze(['marko','jug-bogdan','banovic-strahinja']):mapPanel())+'<div class="controls"><input type="search" id="entity-search" placeholder="'+t('Претражите индекс…','Search index…')+'" aria-label="'+t('Претражите индекс','Search index')+'" value="'+esc(state.entityQuery)+'"><select id="entity-genre"><option value="">'+t('Све песме','All poems')+'</option><option value="epic">'+label('epic')+'</option><option value="lyric">'+label('lyric')+'</option></select>'+(character?'<select id="entity-cycle" aria-label="'+(state.entityGenre==='lyric'?t('Тип лирске песме','Lyric type'):t('Циклус','Cycle'))+'">'+genreFilterOptions(state.entityGenre==='lyric',poems.filter(p=>entities.some(e=>e.kind==='character'&&e.occurrences.some(o=>o.id===p.id))))+'</select>':'')+'</div><div class="entity-grid" id="entity-list"></div><p class="small">'+t('Индекс се заснива на препознатим облицима имена у стиховима; историјски и песнички идентитети се не поистовећују аутоматски.','The index uses attested name forms in the verses; historical and poetic identities are not automatically equated.')+'</p>';$('#entity-search').oninput=e=>{state.entityQuery=e.target.value;listEntities(kind)};$('#entity-genre').value=state.entityGenre;if($('#entity-cycle')){$('#entity-cycle').value=state.entityGenre==='lyric'?state.entityLyricType:state.entityCycle;$('#entity-cycle').onchange=e=>{if(state.entityGenre==='lyric')state.entityLyricType=e.target.value;else state.entityCycle=e.target.value;listEntities(kind)}};$('#entity-genre').onchange=e=>{state.entityGenre=e.target.value;state.entityCycle='';state.entityLyricType='';if(kind==='character')entityIndex(kind);else listEntities(kind)};listEntities(kind)}
function listEntities(kind){const q=norm(state.entityQuery);const rows=entities.filter(e=>e.kind===kind&&(!q||(kind==='character'?characterMatches(e,q):norm(e.name_sr+' '+e.name_en+' '+e.aliases.join(' ')).includes(q)))).map(e=>({...e,visible:e.occurrences.filter(o=>(!state.entityGenre||byId.get(o.id)?.category===state.entityGenre)&&(kind!=='character'||(state.entityGenre==='lyric'?(!state.entityLyricType||lyricTypeFor(byId.get(o.id))===state.entityLyricType):(!state.entityCycle||cycleFor(o.id)?.cycle===state.entityCycle))))})).filter(e=>e.visible.length).sort((a,b)=>entityName(a).localeCompare(entityName(b),en()?'en':'sr'));if(kind==='place')redrawMap(rows);$('#entity-list').innerHTML=rows.map(e=>'<a class="card entity-card" href="'+entityLink(e)+'"><h3>'+esc(entityName(e))+'</h3><p>'+(kind==='character'?t('Записи','Records')+' '+fmt(e.visible.length):poemCount(e.visible.length))+' · →</p></a>').join('')||'<div class="empty">'+t('Нема резултата.','No results.')+'</div>'}
function entityDetail(kind,id){const e=entityById.get(id);if(!e||e.kind!==kind){main.innerHTML='<div class="empty">'+t('Нема записа.','Entry not found.')+'</div>';return}if(kind==='character'&&e.expressions)return characterPage(e);const name=entityName(e);main.innerHTML='<section class="page-hero"><div><a class="back" href="#'+(kind==='character'?'likovi':'mesta')+'">← '+t('Назад на индекс','Back to index')+'</a><h1>'+esc(name)+'</h1><p>'+poemCount(e.occurrences.length)+' '+t('са забележеним облицима имена','with attested name forms')+'</p><div class="ornament">✦</div></div>'+pic(e.art|| (kind==='character'?'jug-bogdan':'boj-kosovo'))+'</section>'+'<div class="section-head"><h2>'+t('Песме и стихови','Poems and verses')+'</h2></div>'+e.occurrences.map(o=>{const p=byId.get(o.id);return p?'<a class="evidence" href="'+poemURL(p)+(o.line?'/'+o.line:'')+'"><div class="meta small">'+label(p.category)+' · '+(sourceCollection(p)==='sanu'?esc(originalLanguage(p)):volLabel(sourcePosition(p).volume))+'</div><h3>'+esc(poemTitle(p))+'</h3><q>'+esc(sr(o.quote))+'</q><small>'+t('Отвори песму','Open poem')+' →</small></a>':''}).join('')}
// Research views use original line numbers, including intervening stanza breaks.
const cues=[
 ['Женидба','Marriage',/zenidb|ozeni|prositi|svatov|nevjest|nevest/],
 ['Двобој','Duel',/megdan|mejdan|dvoboj/],
 ['Клетва','Curse',/kletv|prokle|zaklinj/],
 ['Сан','Dream',/san usni|usnio|usnila|sanja[oh]|sanak/],
 ['Вила','Fairy',/\bvil[aeuo]\b|vilenic|vila sa/]
];
function glossWord(w){return translit(w).toLowerCase().normalize('NFD').replace(/[\u0300\u0301\u0304\u030f\u0311]/g,'').normalize('NFC')}
function annotatedLine(l,p){
 if(p?.language_label_sr&&!/\bSH\b/.test(p.language_label_sr))return esc(l);
 return l.split(/(\p{L}+)/u).map(w=>{
 const g=lexicon.find(x=>x.re.test(glossWord(w)));
 return !g?esc(w):'<button type="button" class="lexeme" data-gloss="'+esc(t(g.def_sr,g.def_en))+'" data-lemma="'+esc(g.lat)+'" aria-expanded="false">'+esc(w)+'</button>';
 }).join('');
}
function motifTitle(m){return esc(m.system+' '+m.code)+' · '+esc(t(m.sr,m.en))}
function motifEvidence(m,r){return m.system==='Krstić'?(r.direct?t('Запис наведен у научном коментару','Witness named in scholarly commentary'):t('Уредничко поређење са цитираном одредницом','Editorial comparison with a cited entry')):r.parallel?t('Уредничка аналогија','Editorial analogue'):t('Уредничка веза са провереном одредницом','Editorial mapping to checked entry')}
function motifCite(m){return '<a href="'+esc(safe(m.source))+'" target="_blank" rel="noopener">'+(m.system==='Krstić'?t('Научни коментар · Крстић 1984, стр. ','Scholarly citation · Krstić 1984, p. ')+esc(m.page):t('Препис Томпсоновог индекса','Transcribed Thompson index'))+' ↗</a>'}
function indexedFor(p,n){return (indexedByPoem.get(p.id)||[]).filter(x=>n===undefined||n>=x.start&&n<=x.end)}
function motifPanel(p){
 const rows=indexedFor(p);if(!rows.length)return '';
 return '<details class="research"><summary>'+t('Мотиви према индексима','Indexed motifs')+' · '+new Set(rows.map(x=>x.m.code)).size+'</summary><p>'+t('Појединачно проверене везе, не потпун индекс песме.','Individually checked links, not an exhaustive index of the poem.')+'</p>'+rows.map(r=>'<div class="motif-entry"><h4>'+motifTitle(r.m)+'</h4><p><a href="'+verseURL(p,r.start)+'">'+t('Стихови','Lines')+' '+r.start+'–'+r.end+'</a> · '+esc(motifEvidence(r.m,r))+'</p><p class="small">'+motifCite(r.m)+'</p></div>').join('')+'</details>';
}
function showGlossary(id){
 main.innerHTML='<section class="gens-search"><h1>'+t('Речник','Glossary')+'</h1><p class="search-description">'+t('Историјски, регионални и обредни изрази у стиховима. Објашњења су кратке уредничке парафразе наведених речничких извора.','Historical, regional and ceremonial words in the verses. Definitions are concise editorial paraphrases of the cited dictionaries.')+'</p><label>'+t('Претражи речник','Search glossary')+'<input type="search" id="gloss-search"></label><div id="gloss-list"></div></section>';
 const input=$('#gloss-search'),list=$('#gloss-list');input.value=id?decodeURIComponent(id):'';
 const draw=()=>{const q=norm(input.value);const entries=lexicon.filter(g=>!q||norm(g.sr+' '+g.lat+' '+g.def_sr+' '+g.def_en).includes(q)).sort((a,b)=>a.sr.localeCompare(b.sr,'sr'));list.innerHTML='<p>'+entries.length+' '+t('одредница','entries')+'</p><div class="grid">'+entries.map(g=>{const p=byId.get(g.example.id),r=p&&lineRows(p).find(r=>r.n===g.example.line);return '<article class="card"><h3>'+esc(t(g.sr,g.lat))+'</h3><p>'+esc(t(g.def_sr,g.def_en))+'</p>'+(r?'<p><a href="'+verseURL(p,r.n)+'">'+esc(sr(r.s))+'</a><br><small>'+esc(poemTitle(p))+' · '+esc(p.id)+' · '+r.n+'</small></p>':'')+'<p class="small"><a href="'+esc(safe(g.source.url))+'" target="_blank" rel="noopener">'+esc(t(g.source.sr,g.source.en))+' ↗</a></p></article>'}).join('')+'</div>'};input.oninput=draw;draw();
}
function renderScholarlyComparison(a,b,c){
 return '<p>'+t('Уреднички поравнате епизоде према смислу стихова. Границе су бројеви редова у сваком изворном запису.','Editorial episode alignment by narrative content. Boundaries are original witness line numbers.')+'</p><div class="collation">'+[a,b].map(p=>'<div><b>'+esc(poemTitle(p))+'</b><br>'+esc(p.id)+' · '+esc(sourceLabel(p))+'<br>'+esc(witnesses(p).join(', '))+'</div>').join('')+'</div>'+c.episodes.map(e=>'<h4>'+esc(t(e.sr,e.en))+'</h4><p class="small">'+esc(t(e.note_sr,e.note_en))+'</p><div class="collation">'+[a,b].map((p,k)=>{const range=e.ranges[p.id],other=new Set(lineRows(k?a:b).map(r=>characterQuery(r.s)));return '<div>'+(range?'<p class="small"><a href="'+verseURL(p,range[0])+'">'+range.join('–')+'</a></p>'+lineRows(p).filter(r=>r.n>=range[0]&&r.n<=range[1]).map(r=>'<a class="'+(other.has(characterQuery(r.s))?'':'changed')+'" href="'+verseURL(p,r.n)+'">'+r.n+' '+esc(sr(r.s))+'</a>').join(''):'—')+'</div>'}).join('')+'</div>').join('');
}
function witnesses(p,raw=false){
 const credits=recordedCredits(p);
 const named=singerFor(p).map(x=>singerData.singers.find(s=>s.id===x.singer_id)).filter(Boolean).map(s=>raw?s.name_sr:singerName(s));
 return named.length?named:credits.map(credit=>raw?credit:en()?translit(credit):sr(credit));
}
const recordSite=p=>p.source_metadata?.['Место и време бележења']||'';
const verseURL=(p,n)=>location.origin+location.pathname+'#delo/'+p.id+(n?'/'+n:'');
function lineRows(p){return (p.text||'').trim().split('\n').map((s,i)=>({n:i+1,s})).filter(x=>x.s.trim())}
function meterWords(line){return String(line||'').replace(/\[[^\]]*\]/g,' ').normalize('NFD').replace(/[\u0300\u0301\u0304\u030f\u0311]/g,'').normalize('NFC').toLowerCase().replace(/[’'‘ʼ]/gu,'').match(/\p{L}+/gu)||[]}
function syllables(s){return parseInt(measureLine(meterWords(s)),10)||0}
function downloadStudy(name,content,type){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function verseCSV(rows){
 const cell=x=>'"'+String(x??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
 return '\uFEFF'+[['id','title','line','text','estimated_syllables','estimated_metre_code','performer','recording','cycle','source','url','annotation_provenance','indexed_motifs','motif_citations'],...rows.map(([p,r])=>[p.id,p.title_sr,r.n,r.s,syllables(r.s),measureLine(meterWords(r.s)),witnesses(p,true).join(' / '),recordSite(p),cycleFor(p)?.cycle,p.source_url,verseURL(p,r.n),'Metre estimate: computational, unreviewed',indexedFor(p,r.n).map(x=>x.m.system+' '+x.m.code).join(' / '),[...new Set(indexedFor(p,r.n).map(x=>x.m.source))].join(' / ')])].map(a=>a.map(cell).join(',')).join('\r\n');
}
function verseXML(p){
 const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const collector=collectorPerson(p),cn=collector?.sr||p.collector_sr||p.source_metadata?.['Сакупљач']||'';
 const details=sourceDetails[p.id]||{},pos=sourcePosition(p);
 const extra=[['recording',recordSite(p)],['informantAsRecorded',p.source_metadata?.['Казивач']||p.source_metadata?.['Казивач према извору']],['sourceNumber',pos.number],['editionYear',pos.year],['recordingMethod',p.source_metadata?.['Начин бележења']],['firstPublication',p.source_metadata?.['Прво објављивање']],['sourceProvenance',p.source_provenance_en||p.source_provenance_sr],['bibliography',details.source_bibliography||p.source_bibliography]].filter(([,v])=>v!==null&&v!==undefined&&v!=='');
 return '<?xml version="1.0" encoding="UTF-8"?>\n<TEI xmlns="http://www.tei-c.org/ns/1.0"><teiHeader><fileDesc><titleStmt><title>'+e(p.title_sr)+'</title>'+witnesses(p,true).map(s=>'<respStmt><resp>Performer or informant</resp><name>'+e(s)+'</name></respStmt>').join('')+(cn?'<respStmt><resp>Collector</resp><name>'+e(cn)+'</name></respStmt>':'')+'</titleStmt><publicationStmt><publisher>Gens</publisher><idno type="URI">'+e(verseURL(p))+'</idno>'+(p.license_url?'<availability><licence target="'+e(p.license_url)+'">'+e(p.license||p.license_url)+'</licence></availability>':'')+'</publicationStmt><sourceDesc><bibl><title>'+e(sourceEditionLabel(p))+'</title><ref target="'+e(p.source_revision_url||p.source_url)+'">Source witness</ref>'+extra.map(([k,v])=>'<note type="'+k+'">'+e(v)+'</note>').join('')+'</bibl></sourceDesc></fileDesc><encodingDesc><projectDesc><p>Source verses in Gens reading text. Line identifiers follow the displayed original transcription. Unknown source fields are not inferred. This export is not a critical edition.</p></projectDesc></encodingDesc></teiHeader><text><body><lg>'+lineRows(p).map(r=>'\n<l n="'+r.n+'" xml:id="L'+r.n+'">'+e(r.s)+'</l>').join('')+'\n</lg></body></text></TEI>';
}
function namedIn(p){return entities.filter(e=>e.occurrences?.some(o=>o.id===p.id))}
function entityRefs(p,other){
 const ids=new Set(other?namedIn(other).map(e=>e.id):[]);
 return namedIn(p).map(e=>'<a class="'+(other&&!ids.has(e.id)?'distinct':'')+'" href="#'+(e.kind==='character'?'lik':'mesto')+'/'+e.id+'">'+esc(entityName(e))+'</a>').join(' · ')||'—';
}
const saints={'vuk-2-001':[1,10,35,52,60,79],'vuk-2-002':[1,4,null,20,34,76]};
function comparePoems(a,b){
 const c=researchData.comparisons.find(c=>c.ids.includes(a.id)&&c.ids.includes(b.id));if(c)return renderScholarlyComparison(a,b,c);
 const aligned=saints[a.id]&&saints[b.id];
 const labels=aligned?[t('Скуп','Assembly'),t('Извештај о безакоњу','Report of wrongdoing'),t('Илијин предлог','Elijah’s proposal'),t('Подела дарова','Division of gifts'),t('Казна','Punishment'),t('Покајање','Repentance')]:[t('Почетак','Opening'),t('Средина','Middle'),t('Крај','Ending')];
 const columns=[a,b].map((p,k)=>{
 const rows=lineRows(p),cuts=aligned?saints[p.id]:[1,rows[Math.ceil(rows.length/3)]?.n,rows[Math.ceil(2*rows.length/3)]?.n];
 const other=new Set(lineRows(k?a:b).map(r=>characterQuery(r.s)));
 return ['<b>'+esc(p.title_sr)+'</b> · '+esc(p.id)+'<br>'+esc(witnesses(p).join(', ')||'—')+'<br>'+entityRefs(p,k?a:b),...cuts.map((start,i)=>!start?'—':rows.filter(r=>r.n>=start&&r.n<(cuts.slice(i+1).find(Boolean)||Infinity)).map(r=>'<a class="'+(other.has(characterQuery(r.s))?'':'changed')+'" href="'+verseURL(p,r.n)+'">'+r.n+' '+esc(sr(r.s))+'</a>').join(''))];
 });
 return '<p>'+(aligned?t('У запису vuk-2-001 Марија извештава Илију, у vuk-2-002 Илија одговара Марији. Оба завршавају покајањем. Ово је пример тематске поделе, а не стручно проверено поравнање епизода.','In vuk-2-001 Mary reports to Elijah; in vuk-2-002 Elijah answers Mary. Both end in repentance. This is a sample thematic division, not expert-verified episode alignment.'):t('Аутоматска подела на трећине, без утврђених граница епизода.','Automatic thirds. Episodes have not been identified.'))+' '+t('Обојена су имена из само једног индекса песме и стихови без подударног стиха у другој варијанти.','Colour marks names indexed in one version only and lines without an equivalent after normalisation.')+'</p>'+['',...labels].map((l,i)=>'<h4>'+l+'</h4><div class="collation">'+columns.map(c=>'<div>'+c[i]+'</div>').join('')+'</div>').join('');
}
function researchPanel(p){
 const rows=lineRows(p),meter=new Map(),repeat=new Map();
 for(const r of rows){const m=syllables(r.s);meter.set(m,1+(meter.get(m)||0));const s=characterQuery(r.s);if(s)repeat.set(s,[...(repeat.get(s)||[]),r])}
 const best=[...meter].sort((a,b)=>b[1]-a[1])[0],unknown=t('непознато','unknown'),collector=collectorPerson(p);
 const variants=(variantById.get(p.id)?.variant_ids||[]).filter(id=>id!==p.id&&byId.get(id)?.text);
 const link=r=>'<a href="'+verseURL(p,r.n)+'">'+r.n+'</a>';
 return motifPanel(p)+'<details class="research"><summary>'+t('Запис, облик и мотиви','Record, form and motifs')+' · CSV / TEI-XML</summary><p>'+t('Подаци из издања и каталога; непознате вредности нису допуњаване претпоставкама.','Edition and catalogue data; unknown values are not inferred.')+'</p><dl>'+[
 [t('Певач или казивач','Performer'),witnesses(p).join(', ')],[t('Сакупљач','Collector'),collector?t(collector.sr,collector.en||translit(collector.sr)):p.id.startsWith('vuk-')?collectionLabel(p):''],[t('Место и време записа','Recording place and date'),recordSite(p)],[t('Начин бележења','Recording method'),p.source_metadata?.['Начин бележења']],[t('Издање','Edition'),sourceEditionLabel(p)],[t('Прво објављивање','First publication'),p.source_metadata?.['Прво објављивање']],[t('Измене','Revisions'),p.source_provenance_sr],[t('Жанр','Genre'),p.category==='epic'?t('Епска','Epic'):t('Лирска','Lyric')],[t('Циклус','Cycle'),cycleName(cycleFor(p)?.cycle)]
 ].map(([l,v])=>'<dt>'+l+'</dt><dd>'+esc(v||unknown)+'</dd>').join('')+'</dl><p>'+t('Ликови и поменута места (рачунарски индекс; не нужно место радње или историјска личност)','Characters and mentioned places (computational index; not necessarily the setting or an historical person)')+' · '+entityRefs(p)+'</p><p>'+t('Рачунарска процена без стручне провере. Броје се самогласници и могуће слоготворно р. Понављање може бити рефрен. Предлози мотива су засновани на кључним речима, без стручне провере; нису одреднице Крстићевог или Томпсоновог индекса.','Unreviewed estimates count vowels and possible syllabic r. Repetition may signal a refrain. Motif suggestions are unreviewed keyword matches, not Krstić or Thompson index entries.')+'</p><p>'+rows.length+t(' стихова',' lines')+(best?' · '+best[0]+t(' слогова у ',' syllables in ')+best[1]+'/'+rows.length:'')+'</p>'+[...repeat.values()].filter(rs=>rs.length>1).slice(0,5).map(rs=>'<p>'+esc(sr(rs[0].s))+' · '+rs.map(link).join(', ')+'</p>').join('')+cues.map(([s,e,re])=>{const hits=rows.filter(r=>re.test(characterQuery(r.s)));return hits.length?'<p>'+t(s,e)+' · '+hits.map(link).join(', ')+'</p>':''}).join('')+'<p><a href="'+verseURL(p)+'">'+t('Стална адреса','Permalink')+'</a> · '+t('Број стиха води до стиха.','Line numbers are permalinks.')+'</p><button id="vcsv">↓ CSV</button> <button id="vxml">↓ TEI-XML</button></details>'+(variants.length?'<details class="research" id="collate"><summary>'+t('Упореди варијанте','Compare variants')+'</summary><select aria-label="'+t('Варијанта','Version')+'">'+variants.map(id=>'<option value="'+id+'">'+esc(byId.get(id).title_sr)+' · '+id+'</option>').join('')+'</select><div id="collated"></div></details>':'');
}
function bindStudy(p){
 if(!$('#vcsv'))return;
 $('#vcsv').onclick=()=>downloadStudy(p.id+'.csv',verseCSV(lineRows(p).map(r=>[p,r])),'text/csv');
 $('#vxml').onclick=()=>downloadStudy(p.id+'.xml',verseXML(p),'application/xml');
 const box=$('#collate'),sel=$('#collate select');
 if(box){sel.onchange=()=>$('#collated').innerHTML=comparePoems(p,byId.get(sel.value||sel.firstElementChild.value));box.ontoggle=()=>{if(box.open)sel.onchange()}}
 document.querySelectorAll('.lexeme').forEach(b=>b.onclick=()=>{
 if(b.getAttribute('aria-expanded')==='true'){b.nextElementSibling.remove();b.setAttribute('aria-expanded','false');return}
 const note=document.createElement('span');note.className='gloss';note.textContent=' ('+b.dataset.gloss+' · ';const l=document.createElement('a');l.href='#recnik/'+encodeURIComponent(b.dataset.lemma);l.textContent=t('Речник и извор','Glossary and source');note.append(l,') ');b.after(note);b.setAttribute('aria-expanded','true');
 });
}
function studySearch(){
 return '<details class="research"><summary>'+t('Формуле и мотиви у стиховима','Verse formulas and motifs')+'</summary><p>'+t('Претражују се доступни изворни стихови свих варијанти. Проверене индексне одреднице су одвојене од рачунарских предлога на основу кључних речи. Сличан стих има најмање 70% заједничких речи у односу на дужи скуп различитих речи.','Search original lines across available variants. Checked index entries are separate from keyword-based computational suggestions. Similar lines share at least 70% of the larger set of distinct words.')+'</p><p class="small">'+researchData.motifs.length+' '+t('индексних одредница','index entries')+' · '+researchData.motifs.reduce((n,m)=>n+m.rows.length,0)+' '+t('опсега стихова','line ranges')+' · <a href="corpus/research-annotations.json">JSON</a> · <a href="'+researchData.sources.K+'">Krstić 1984</a> · <a href="'+researchData.sources.T+'">Thompson</a></p><form id="study-form">'+[
 ['formula','Стих или део стиха','Line or phrase'],['performer','Певач или казивач','Performer or informant'],['recorded','Место записа','Recording place']
 ].map(([id,s,e])=>'<label>'+t(s,e)+'<input id="'+id+'"></label>').join('')+'<label>'+t('Мотив','Motif')+'<select id="motif"><option value="">—</option>'+['Krstić','Thompson'].map(sys=>'<optgroup label="'+sys+'">'+researchData.motifs.filter(m=>m.system===sys).map(m=>'<option value="code:'+researchData.motifs.indexOf(m)+'">'+motifTitle(m)+'</option>').join('')+'</optgroup>').join('')+'<optgroup label="'+t('Рачунарски предлози','Computational suggestions')+'">'+cues.map(([s,e],i)=>'<option value="'+i+'">'+t(s,e)+'</option>').join('')+'</optgroup>'+'</select></label><label>'+t('Циклус','Cycle')+'<select id="study-cycle">'+genreFilterOptions(false)+'</select></label><label><input type="checkbox" id="similar"> '+t('Слични стихови','Similar lines')+'</label><button>'+t('Нађи стихове','Find lines')+'</button></form><div id="study-hits" aria-live="polite"></div></details>';
}
function bindFormulas(){
 const form=$('#study-form'),hits=$('#study-hits');
 form.onsubmit=async e=>{
 e.preventDefault();
 const q=characterQuery($('#formula').value),tokens=new Set(q.split(' ')),similar=$('#similar').checked,m=$('#motif').value,place=characterQuery($('#recorded').value),singer=characterQuery($('#performer').value),cycle=$('#study-cycle').value;
 if(!q&&!m){hits.textContent=t('Унесите стих или изаберите мотив.','Enter a phrase or choose a motif.');return}
 const results=[],run=Symbol();form.run=run;hits.textContent=t('Претрага…','Searching…');
 let step=0;
 for(const p of poems){
 if(++step%120===0){await new Promise(r=>setTimeout(r,0));if(form.run!==run||!form.isConnected)return}
 if(!verseSource(p)||cycle&&cycleFor(p)?.cycle!==cycle||place&&!characterQuery(recordSite(p)).includes(place)||singer&&!characterQuery(witnesses(p).join(' ')).includes(singer))continue;
 for(const r of lineRows(p)){
 const s=characterQuery(r.s);
 if(!s||m&&(m.startsWith('code:')?!indexedFor(p,r.n).some(x=>x.m===researchData.motifs[Number(m.slice(5))]):!cues[m][2].test(s)))continue;
 if(q&&similar){const b=new Set(s.split(' '));if([...tokens].filter(x=>b.has(x)).length<.7*Math.max(b.size,tokens.size))continue}
 else if(q&&!(' '+s+' ').includes(' '+q+' '))continue;
 results.push([p,r]);
 }
 }
 if(form.run!==run)return;
 let limit=40;
 function display(){
 hits.innerHTML='<p>'+t('Број стихова','Lines found')+' · '+results.length+(results.length?' <button id="results-csv">↓ CSV</button>':'')+'</p>'+results.slice(0,limit).map(([p,r])=>'<p><a href="'+verseURL(p,r.n)+'">'+esc(sr(r.s))+'</a><br><small>'+esc([poemTitle(p),p.id,r.n,...witnesses(p),recordSite(p),cycleName(cycleFor(p)?.cycle)].filter(Boolean).join(' · '))+'</small></p>').join('')+(limit<results.length?'<button id="more-lines">'+t('Још стихова','More lines')+'</button>':'');
 if(results.length)$('#results-csv').onclick=()=>downloadStudy('gens.csv',verseCSV(results),'text/csv');
 if($('#more-lines'))$('#more-lines').onclick=()=>{limit+=40;display()};
 }
 display();
 };
}

function verse(text,lang,highlight=null,separators=[],poem=null){return '<div class="verse" lang="'+lang+'">'+String(text??'').trim().split('\n').map((l,i)=>l.trim()===''?'<div class="stanza"></div>':'<span class="vline '+(String(highlight)===String(i+1)?'highlight':'')+'" id="'+lang+'-line-'+(i+1)+'">'+(poem?'<a class="line-no" href="'+verseURL(poem,i+1)+'">'+(i+1)+'</a>'+annotatedLine(l,poem):'<span class="line-no" aria-hidden="true">'+(i+1)+'</span>'+esc(l))+'</span>'+(separators.includes(i+1)?'<div class="stanza"></div>':'')).join('')+'</div>'}
function makeNotes(notes,lang){if(!notes?.length)return '';return '<aside class="notes"><h3>'+t('Напомене из издања','Edition notes')+'</h3>'+notes.map((n,i)=>'<p><strong>'+esc(n.number??i+1)+'.</strong> '+esc(typeof n==='string'?n:lang==='sr'?sr(n.text):n.text)+'</p>').join('')+'</aside>'}
function showReader(id,line){const alias=duplicateById.get(id);if(alias)id=alias.variant_id;const p=byId.get(id);if(!p){main.innerHTML='<div class="empty">'+t('Песма није пронађена.','Poem not found.')+'</div>';return}if(state.genre!==p.category)resetPoemFilters();state.genre=p.category;document.body.classList.toggle('lyric',p.category==='lyric');if(p.source_status==='linked_original'){main.innerHTML='<div class="reader-header"><a class="back" href="#dela">← '+t('Списак песама','All poems')+'</a><div class="eyebrow">'+label(p.category)+' · '+(sourceCollection(p)==='sanu'?esc(originalLanguage(p)):volLabel(sourcePosition(p).volume))+'</div><h1>'+esc(poemTitle(p))+'</h1>'+variantChooser(p)+sourceTop(p)+'</div><section class="source-panel"><h3>'+t('О песми','About this poem')+'</h3><p>'+esc(en()?p.linked_summary_en:sr(p.linked_summary_sr))+'</p><p class="small">'+(p.linked_translation_en?t('Делимичан машински превод (ChatGPT); изостављени одломци су означени.','Abridged machine translation (ChatGPT); omitted passages are marked.'):t('Ово је кратак опис. Целовит текст песме налази се у наведеном издању.','This is a brief description. The full original poem is available in the cited edition.'))+'</p><p><a href="'+safe(p.source_url)+'" target="_blank" rel="noopener">'+t('Прочитајте текст у дигиталном издању','Read the text in the digital edition')+'</a></p><p>'+esc(en()?translit(sourceEditionLabel(p)):sr(sourceEditionLabel(p)))+'</p></section>'+(p.linked_translation_en?'<article class="pane"><h3 class="pane-lang">English · '+t('Скраћени машински превод','Abridged machine translation')+'</h3>'+verse(p.linked_translation_en,'en')+'</article><section class="download-panel"><h3>'+t('Преузимање текста','Download text')+'</h3><div class="download-buttons"><button id="download-partial">↓ '+t('Скраћени енглески превод','Abridged English translation')+' <small>.txt</small></button></div></section>':'');wireVariantChooser();if($('#download-partial'))$('#download-partial').onclick=()=>{const u=URL.createObjectURL(new Blob([p.linked_translation_en],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='abridged-'+p.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};return;}const choices=allTrById.get(id)||[];const tr=choices[Math.min(state.translationIndex,Math.max(0,choices.length-1))];if(!tr)state.readMode='sr';const text=state.lang==='sr-Latn'&&!(sourceCollection(p)==='sanu'&&p.language_code!=='SH')?translit(p.text):p.text;const showSR=state.readMode!=='en',showEN=tr&&state.readMode!=='sr';const modeBtn=(m,l)=>'<button data-read="'+m+'" aria-pressed="'+(state.readMode===m)+'">'+l+'</button>';const srTxt=p.txt_path;const enTxt=tr?.text;const details=sourceDetails[p.id]||{};const matches=entities.filter(e=>e.occurrences.some(o=>o.id===id));main.innerHTML='<div class="reader-header"><a class="back" href="#dela">← '+t('Списак песама','All poems')+'</a><div class="eyebrow">'+label(p.category)+' · '+(sourceCollection(p)==='sanu'?esc(originalLanguage(p)):volLabel(sourcePosition(p).volume))+'</div><h1>'+esc(poemTitle(p))+'</h1>'+(tr?'<h2>'+esc(en()?(sourceCollection(p)==='sanu'&&p.language_code!=='SH'?p.title_sr:translit(p.title_sr)):tr.title_en)+'</h2>':'') +variantChooser(p)+sourceTop(p)+researchPanel(p)+'<div class="readtools">'+modeBtn('sr',sourceCollection(p)==='sanu'?esc(originalLanguage(p)):sr('Српски'))+(tr?modeBtn('en','English')+modeBtn('split',t('Упоредно читање','Parallel reading')):'')+(choices.length>1?'<label class="small">'+t('Издање превода','Translation edition')+' <select id="translation-choice" aria-label="'+t('Издање превода','Translation edition')+'">'+choices.map((r,i)=>'<option value="'+i+'" '+(i===state.translationIndex?'selected':'')+'>'+esc(translationLabel(r))+(r.year?' · '+esc(r.year):'')+'</option>').join('')+'</select></label>':'')+'</div>'+(isFragment(p)?'<p class="small">'+t('Одломак, у облику у ком је објављен у изворној збирци.','A fragment, as published in the original collection.')+'</p>':'')+(tr?'':'<p class="small">'+t('Енглески превод још није идентификован у збирци.','An English translation has not yet been identified in the collection.')+'</p>')+'</div><div class="reader '+(state.readMode==='split'?'split':'')+'">'+(showSR?'<article class="pane">'+(state.readMode==='split'?'<h3 class="pane-lang">'+esc(sourceCollection(p)==='sanu'?originalLanguage(p):'Српски')+'</h3>':'')+verse(text,sourceCollection(p)==='sanu'&&p.language_code!=='SH'?(p.language_code||'').toLowerCase():state.lang==='sr-Latn'?'sr-Latn':'sr-Cyrl',line,p.source_original_stanza_separators||[],p)+'</article>':'')+(showEN?'<article class="pane"><h3 class="pane-lang">English · '+esc(translationLabel(tr)||'')+'</h3>'+verse(tr.text,'en',null,p.source_original_stanza_separators||[])+'</article>':'')+'</div><section class="download-panel"><h3>'+t('Преузимање текста','Download text')+'</h3><div class="download-buttons">'+(srTxt?'<button data-download="sr"><span aria-hidden="true">↓</span> '+(sourceCollection(p)==='sanu'?t('Изворни текст','Original text'):t('Српски текст','Serbian text'))+' <small>.txt</small></button>':'')+(p.sr_original?'<button data-download="original">↓ '+t('Изворни правопис','Original orthography')+' <small>.txt</small></button>':'')+(enTxt?'<button data-download="en"><span aria-hidden="true">↓</span> '+t('Енглески превод','English translation')+' <small>.txt</small></button>':'')+'</div></section>'+(showSR?makeNotes(p.notes,'sr'):'')+(showEN?makeNotes(tr.notes,'en'):'')+'<section class="source-panel"><h3>'+t('Извор','Source')+'</h3><p>'+esc(en()?translit(sourceEditionLabel(p)):sr(sourceEditionLabel(p)))+'</p>'+(p.source_provenance_sr?'<p class="small">'+esc(en()?p.source_provenance_en:sr(p.source_provenance_sr))+(p.errata_url?' · <a href="'+safe(p.errata_url)+'" target="_blank" rel="noopener">'+t('Штампане исправке','Printed errata')+' ↗</a>':'')+'</p>':'')+(details.origin?'<p>'+esc(en()?translit(details.origin):sr(details.origin))+'</p>':'')+(details.source_bibliography?'<p class="small">'+esc(en()?translit(details.source_bibliography):sr(details.source_bibliography))+'</p>':'')+'<p><a href="'+safe(p.source_url)+'" target="_blank" rel="noopener">'+(p.source_url.includes('wikisource.org')?t('Викизворник: текст песме','Wikisource: poem text'):(sourceCollection(p)==='sanu'?t('Запис у бази','Database record'):t('Факсимил издања','Edition facsimile')))+'</a> · <a href="'+safe(p.source_revision_url||p.source_url)+'" target="_blank" rel="noopener">'+(p.source_url.includes('wikisource.org')?t('Трајна верзија','Permanent revision'):t('Изворна страница','Original page'))+'</a> · <a href="'+safe(p.volume_url||p.source_url)+'" target="_blank" rel="noopener">'+(sourceCollection(p)==='sanu'?t('Изворна збирка','Source collection'):t('Садржај књиге','Volume contents'))+'</a></p>'+(p.source_url.includes('wikisource.org')?'<p class="small">'+t('Приређивање преписа: сарадници Викизворника,','Transcription contributions: Wikisource contributors,')+' <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p>':sourceCollection(p)==='sanu'?'':'<p class="small">'+t('Препис према наведеном штампаном издању.','Transcription from the cited printed edition.')+'</p>')+''+(tr?'<h3>'+t('Енглески превод','English translation')+'</h3><p>'+esc(translationLabel(tr))+' · '+esc(tr.edition)+(tr.year?' ('+esc(tr.year)+')':'')+'</p><p><a href="'+safe(tr.source_url)+'" target="_blank" rel="noopener">'+(tr.translation_type==='machine'?t('Изворни текст','Original text'):t('Извор превода','Translation source'))+'</a>'+(tr.edition_url?' · <a href="'+safe(tr.edition_url)+'" target="_blank" rel="noopener">'+t('Цело издање','Complete edition')+'</a>':'')+'</p>'+(tr.fragment_as_published?'<p class="small">'+t('Фрагмент како је објављен у изворном издању.','Fragment as published in the source edition.')+'</p>':''):'')+(cycleFor(p)?'<h3>'+t('Циклус','Cycle')+'</h3><p>'+esc(cycleName(cycleFor(p).cycle))+' · '+esc(en()?cycleFor(p).subcycle_en:sr(cycleFor(p).subcycle_sr))+' · <a href="'+safe(cycleFor(p).source_url)+'" target="_blank" rel="noopener">'+t('Извор класификације','Classification source')+'</a></p>':'')+(singerFor(p).length?'<h3>'+t('Певач','Performer')+'</h3>'+singerFor(p).map(x=>{const s=singerData.singers?.find(y=>y.id===x.singer_id);return s?'<p><a href="#pevac/'+encodeURIComponent(s.id)+'">'+esc(singerName(s))+'</a> · <a href="'+safe(x.source_url)+'" target="_blank" rel="noopener">'+t('Извор атрибуције','Attribution source')+'</a></p>':''}).join(''):'')+(matches.length?'<h3>'+t('Ликови и места','Characters and places')+'</h3><div class="chips">'+matches.map(e=>'<a href="'+entityLink(e)+'">'+esc(entityName(e))+'</a>').join('')+'</div>':'')+'</section>';
wireVariantChooser();bindStudy(p);document.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>{const row=b.dataset.download==='en'?tr:p;const blob=new Blob([b.dataset.download==='original'?p.sr_original:row.text],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(b.dataset.download==='original'?'original-'+p.id+'.txt':row.path||row.txt_path||(b.dataset.download==='en'?'en-':'')+p.id+'.txt').split('/').pop();a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});document.querySelectorAll('[data-read]').forEach(b=>b.onclick=()=>{state.readMode=b.dataset.read;showReader(id,line)});if($('#translation-choice'))$('#translation-choice').onchange=e=>{state.translationIndex=Number(e.target.value);showReader(id,line)};if(line)setTimeout(()=>document.querySelector('.vline.highlight')?.scrollIntoView({block:'center'}),60)}
function singerIndex(){main.innerHTML='<section class="page-hero"><div><div class="eyebrow">GENS · '+t('Усмено предање','Oral tradition')+'</div><h1>'+t('Певачи','Singers')+'</h1><p>'+t('Певачи и казивачи од којих је Вук забележио песме, према његовим изричитим атрибуцијама и провереним изворима.','The singers and reciters from whom Vuk recorded poems, according to explicit attributions and verified sources.')+'</p><p class="small">'+esc(en()?singerData.methodology_en:sr(singerData.methodology_sr))+'</p></div>'+pic('guslar')+'</section>'+frieze(['anastas-guslar','hajduk-veljko','jug-bogdan'])+'<div class="controls"><input id="singer-search" type="search" aria-label="'+t('Претражи певаче','Search singers')+'" placeholder="'+t('Претражите певаче…','Search singers…')+'" value="'+esc(state.singerQuery)+'"></div><div class="entity-grid" id="singer-list"></div>';$('#singer-search').oninput=e=>{state.singerQuery=e.target.value;singerList()};singerList()}
const profilePortraits=[
{key:'vuk',names:['Vuk Stefanović Karadžić','Vuk Karadžić'],years:'1787–1864',src:'art/portraits/vuk.jpg',url:'https://commons.wikimedia.org/wiki/File:Vuk_Karad%C5%BEi%C4%87,_Aksentije_Marodi%C4%87_(1863).jpg',creditSr:'Аксентије Мародић, портрет (1863); Музеј Вука и Доситеја, Народни музеј Србије.',creditEn:'Aksentije Marodić, portrait (1863); Museum of Vuk and Dositej, National Museum of Serbia.'},
{key:'sima',names:['Sima Milutinović Sarajlija','Sima Milutinović'],years:'1791–1847',src:'art/portraits/sima.jpg',url:'https://commons.wikimedia.org/wiki/File:Sima_Milutinovic_Sarajlija.jpg',creditSr:'Катарина Ивановић, портрет Симе Милутиновића Сарајлије; Народни музеј Србије.',creditEn:'Katarina Ivanović, portrait of Sima Milutinović Sarajlija; National Museum of Serbia.'},
{key:'bogisic',names:['Valtazar Bogišić'],years:'1834–1908',src:'art/portraits/bogisic.jpg',url:'https://commons.wikimedia.org/wiki/File:ValtazarBogisic.jpg',creditSr:'Фотографија пре 1900; Српска академија наука и уметности.',creditEn:'Photograph before 1900; Serbian Academy of Sciences and Arts.'},
{key:'filip-visnjic',names:['Filip Višnjić'],years:'1767–1834',src:'art/portraits/filip.jpg',url:'https://commons.wikimedia.org/wiki/File:Filip_Vi%C5%A1nji%C4%87_%D0%97%D0%BD%D0%B0%D0%BC%D0%B5%D0%BD%D0%B8%D1%82%D0%B8_%D0%A1%D1%80%D0%B1%D0%B8_XIX._%D0%B2%D0%B5%D0%BA%D0%B0.jpg',creditSr:'Посмртна илустрација, Знаменити Срби XIX века (1901); Wikimedia Commons.',creditEn:'Posthumous illustration, Notable Serbs of the Nineteenth Century (1901); Wikimedia Commons.'}
];
const profilePortrait=name=>profilePortraits.find(p=>p.names.some(n=>norm(n)===norm(name)));
const portraitCredit=p=>'<a class="portrait-credit" href="'+safe(p.url)+'" target="_blank" rel="noopener">'+esc(t(p.creditSr,p.creditEn))+' ↗</a>';
const profileCard=(name,link,count,p)=>'<article class="person-card card entity-card'+(p?' has-portrait':'')+'"><a class="person-card-main" href="'+link+'">'+(p?'<img loading="lazy" src="'+esc(p.src)+'" alt="'+esc(name)+'">':'')+'<div><h3>'+esc(name)+'</h3>'+(p?'<span class="person-years">'+esc(p.years)+'</span>':'')+'<p>'+poemCount(count)+' · →</p></div></a>'+(p?portraitCredit(p):'')+'</article>';
const profilePicture=(p,name)=>p?'<figure class="profile-picture"><img src="'+esc(p.src)+'" alt="'+esc(name)+'"><figcaption>'+portraitCredit(p)+'</figcaption></figure>':'';

function singerList(){const rows=(singerData.singers||[]).filter(s=>s.poem_ids.some(id=>byId.has(id))&&norm(s.name_sr+' '+s.name_en).includes(norm(state.singerQuery))).sort((a,b)=>singerPoemCount(b)-singerPoemCount(a)||singerName(a).localeCompare(singerName(b),en()?'en':'sr'));$('#singer-list').innerHTML=rows.map(s=>profileCard(singerName(s),'#pevac/'+encodeURIComponent(s.id),singerPoemCount(s),profilePortrait(s.name_en))).join('')||'<div class="empty">'+t('Нема резултата.','No results.')+'</div>'}
function singerDetail(id){const s=(singerData.singers||[]).find(x=>x.id===id);if(!s){main.innerHTML='<div class="empty">'+t('Нема записа.','Entry not found.')+'</div>';return}const list=[...new Map(s.poem_ids.map(i=>byId.get(i)).filter(Boolean).map(p=>[witnessKey(p.id),byId.get(witnessKey(p.id))||p])).values()];const origins=singerOriginRows([s]);const portrait=profilePortrait(s.name_en);main.innerHTML='<section class="page-hero"><div><a class="back" href="#pevaci">← '+t('Сви певачи','All singers')+'</a><h1>'+esc(singerName(s))+'</h1>'+(portrait?'<p class="person-years">'+esc(portrait.years)+'</p>':'')+'<p>'+poemCount(list.length)+' '+t('са потврђеном атрибуцијом','with verified attribution')+'</p>'+origins.map(o=>'<p class="small">'+esc(en()?o.place_en:sr(o.place_sr))+' · '+esc(singerRelationship(o))+' · <a href="'+safe(o.source_url)+'" target="_blank" rel="noopener">'+t('Извор','Source')+' ↗</a></p>').join('')+'<p><a class="small" href="'+safe(s.source_url)+'" target="_blank" rel="noopener">'+t('Извор','Source')+' ↗</a></p></div>'+profilePicture(portrait,singerName(s))+'</section><div class="works">'+list.map(workCard).join('')+'</div>'}
async function downloadCompleteCollection(){const button=$('#download-all'),status=$('#download-all-state');if(button.disabled)return;button.disabled=true;status.textContent=t('Припрема архиве…','Preparing archive…');try{const a=await GensArchive.build(poems,translations,manifest,sourceDetails,p=>{status.textContent=t('Припрема архиве…','Preparing archive…')+' '+Math.round(p*100)+'%'});const url=URL.createObjectURL(a.blob),link=document.createElement('a');link.href=url;link.download='gens-complete-collection.zip';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent=t('Архива је спремна.','Archive ready.')}catch(e){console.error(e);status.textContent=t('Преузимање није успело. Покушајте поново.','Download failed. Please try again.')}finally{button.disabled=false}}

function about(){const editions=[...new Map(poems.map(p=>[sourceCollection(p)+':'+p.volume,p])).values()].sort((a,b)=>sourceCollection(a).localeCompare(sourceCollection(b))||a.volume-b.volume);
 const counts=manifest.by_collection||{};
 const byCollection=[['vuk','Вук Стефановић Караџић','Vuk Stefanović Karadžić'],['sima','Сима Милутиновић Сарајлија','Sima Milutinović Sarajlija'],['petranovic','Богољуб Петрановић','Bogoljub Petranović'],['bogisic','Валтазар Богишић','Valtazar Bogišić'],['sanu','Етнографски институт САНУ','Institute of Ethnography SASA']];
 main.innerHTML='<div class="gens-about"><h1>'+t('О пројекту','About Gens')+'</h1><section class="project-intro"></section><section id="katalog" class="about-card project-data"><h2>'+t('Каталог','Catalogue')+'</h2><p class="catalogue-stats"><strong>'+fmt(groupRows(poems).length)+'</strong> '+t('песама','poems')+' · <strong>'+fmt(poems.length)+'</strong> '+t('текстова и варијанти','texts and variants')+' · <strong>'+fmt(trById.size)+'</strong> '+t('потпуних превода','complete translations')+'</p><p>'+t('Истоветни текстови и утврђене варијанте обједињени су у каталогу, али је сваки изворни запис сачуван. Записи доступни само у изворном издању имају директну везу ка њему. Скраћени преводи јасно су означени у одговарајућим текстовима.','Identical texts and confirmed variants are grouped in the catalogue, while every source witness is preserved. Records available only in the original edition link directly to it. Abridged translations are clearly marked in the corresponding texts.')+'</p><p class="small">'+fmt((manifest.fragments_as_published||[]).length)+' '+t('фрагмената у облику у којем су изворно објављени','fragments as originally published')+' · '+fmt((manifest.abridged_translations||[]).length)+' '+t('скраћених превода','abridged translations')+' · '+fmt((manifest.source_only||[]).length)+' '+t('записа са везом ка извору','source-linked entries')+'.</p><p><a href="https://github.com/serbian-literature/gens" target="_blank" rel="noopener">'+t('Изворни код пројекта','Project source code')+'</a> · <a href="#pretraga">'+t('Претрага и библиографски извоз','Search and bibliographic export')+'</a></p><p class="archive-download"><button type="button" id="download-all">↓ '+t('Преузмите целокупну збирку (ZIP)','Download the complete collection (ZIP)')+'</button><span id="download-all-state" role="status" aria-live="polite"></span></p><p class="small">'+t('Архива садржи доступне изворне текстове, енглеске преводе и библиографске податке са лиценцама.','The archive contains available original texts, English translations and bibliographic metadata with licences.')+'</p></section><section class="about-card collection-sources" id="izvori"><div><h2>'+t('Формирање корпуса','Corpus selection')+'</h2><p>'+t('Корпус се формира према изворним штампаним збиркама и архивским записима. Чувају се изворно нумерисање, варијанте и припадност збирци; Богишићеви старији приморски записи представљају више јужнословенских традиција, а не искључиво једну националну традицију.','The corpus is drawn from original printed collections and archival records. Original numbering, variants and collection provenance are retained; Bogišić’s older coastal records represent several South Slavic traditions, rather than a single national tradition.')+'</p><p>'+t('Седам побожних записа код Петрановића приписано је Илији Дивјановићу према Новаку Килибарди.','Seven devotional entries in Petranović’s collection are attributed to Ilija Divjanović by Novak Kilibarda.')+' <a href="https://www.rastko.rs/rastko-bl/umetnost/knjizevnost/bpetranovic/nkilibarda-bpetranovic_l.html" target="_blank" rel="noopener">'+t('Извор','Source')+' ↗</a>.</p></div><div><h3>'+t('Извори и збирке','Sources and collections')+'</h3><div class="collection-source-list">'+byCollection.map(([id,ss,ee])=>'<section><h4>'+esc(t(ss,ee))+' <small>('+fmt(counts[id]||0)+')</small></h4>'+editions.filter(p=>sourceCollection(p)===id).map(p=>'<p><a href="'+safe(p.volume_url)+'" target="_blank" rel="noopener">'+esc(en()?translit(sourceEditionLabel(p)):sr(sourceEditionLabel(p)))+' ↗</a></p>').join('')+'</section>').join('')+'</div></div><div class="sanu-citation"><h3>'+t('Етнографски институт САНУ','Institute of Ethnography SASA')+'</h3><p>'+fmt(manifest.by_collection?.sanu||0)+' / '+fmt(manifest.sanu_source_index_total||3619)+' '+t('архивских записа о песмама у каталогу.','archival song records in the catalogue.')+' '+fmt((manifest.sanu_nonpoem_records||[]).length)+' '+t('других записа (загонетке, питалица и слоган) није урачунато у песме.','other entries (riddles, a question and a slogan) are excluded from poem counts.')+' <a href="corpus/sanu-nonpoem-index.json">'+t('Списак осталих записа','Other archival entries')+'</a> · <a href="corpus/sanu-archive-number-map.json">'+t('Мапа бројева','Number index')+'</a>.</p><p>'+t('Трубарац Матић, Ђорђина (ур.), Дигитална база фолклорне збирке Етнографског института САНУ, Београд, 2022–. Записи садрже различите језике и традиције. Материјал се користи у некомерцијалне сврхе, у складу са лиценцом.','Trubarac Matić, Đorđina (ed.), Institute of Ethnography SASA Folklore Digital Database, Belgrade, 2022–. The records cover different languages and traditions. Material is used for noncommercial purposes, in accordance with the licence.')+' <a href="https://folklornazbirka.ei.sanu.ac.rs/lppesme/index.php" target="_blank" rel="noopener">'+t('Извор','Source')+' ↗</a> · <a href="https://creativecommons.org/licenses/by-nc/3.0/rs/" target="_blank" rel="noopener">CC BY-NC 3.0 RS</a>.</p></div></section><section class="about-card" id="prevodi"><h2>'+t('Енглески преводи','English translations')+'</h2><p>'+t('Преводи су машински, осим када је наведен преводилац и историјско издање. Подаци о људској ревизији посебно се евидентирају.','Translations are machine translations, except where a named translator and historical edition are given. Documented human review is recorded separately.')+'</p>'+[...new Map(translations.filter(r=>byId.has(r.id||r.source_id)&&r.translation_type!=='machine').map(r=>[r.edition,r])).values()].map(r=>'<p><a href="'+safe(r.edition_url||r.source_url)+'" target="_blank" rel="noopener">'+esc(r.edition)+'</a> · '+esc(r.translator)+' ('+esc(r.year)+')</p>').join('')+'</section><section class="about-card" id="dizajn"><h2>'+t('Дизајн','Design')+'</h2><h3>'+t('Сликарство','Painting')+'</h3><p>'+t('Епски део користи мотиве јуначких песама и усменог предања, а лирски мотиве љубави, природе и свакодневице.','The epic section uses motifs of heroic poetry and oral tradition, while the lyric section draws on love, nature and daily life.')+'</p><div class="artist-directory">'+artistDirectory()+'</div><h3>'+t('Типографија','Typography')+'</h3><p><a href="https://fonts.google.com/specimen/Old+Standard+TT" target="_blank" rel="noopener">Old Standard TT</a> · '+t('насловни фонт','heading typeface')+'. <a href="https://fonts.google.com/specimen/Lora" target="_blank" rel="noopener">Lora</a> · '+t('текст','body text')+'. <a href="https://openfontlicense.org/" target="_blank" rel="noopener">SIL Open Font License</a>.</p><div class="type-sample"><span>GENS</span><p>'+t('Српска и сродна јужнословенска усмена поезија','Serbian and related South Slavic oral poetry')+'</p></div><h3>'+t('Картографија','Cartography')+'</h3><p><a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> · <a href="https://www.geonames.org/export/" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0). '+t('Области и историјски називи означени су приближним референтним тачкама.','Regions and historical names use approximate reference points.')+'</p></section></div>';projectIntro(local=>'<p>'+local('Gens је један од саставних делова пројекта дигитализације и представљања српске књижевности у свету. Посвећен је српској народној поезији, епској и лирској, и њеним старијим штампаним и архивским изворима.','Gens is a component of the project to digitise and present Serbian literature to the world. It is dedicated to Serbian and related South Slavic oral poetry, epic and lyric, and its historical printed and archival sources.')+'</p><p>'+local('Збирка обухвата песме и њихове варијанте, са изворним текстовима и енглеским преводима. Поред читања, омогућава преглед ликова, места и изворних података о певачима и сакупљачима.','The collection includes poems and their variants, with original texts and English translations. Readers can also explore characters, places, singers and collectors.')+' <a href="#dela">'+local('Дела','Works')+'</a> · <a href="#likovi">'+local('Ликови','Characters')+'</a> · <a href="#mesta">'+local('Места','Places')+'</a> · <a href="#pevaci">'+local('Певачи','Singers')+'</a> · <a href="#sakupljaci">'+local('Сакупљачи','Collectors')+'</a>.</p><p>'+local('Песме се могу претраживати према наслову и стиховима, извору и језику. Библиографски подаци се могу преузети за даља истраживања.','Poems can be searched by title and verses, source and language. Bibliographic metadata can be downloaded for further research.')+' <a href="#pretraga">'+local('Претрага и библиографски извоз','Search and bibliographic export')+'</a>.</p>',pic('anastas-guslar','about-art-figure'),local=>local('Варијанта је засебан запис исте песме. Два записа могу се разликовати у речима, броју стихова или редоследу догађаја.','A variant is a separate record of the same poem. Its wording, length or order of events may differ.'));$('#download-all').onclick=downloadCompleteCollection}

function artworkCredit(a){const source=esc(en()?(a.credit_en||a.credit):sr(a.credit_sr||a.credit));const cc=a.license?.startsWith('CC BY')?' · <a href="'+safe(a.license_url)+'" target="_blank" rel="noopener">'+esc(a.license)+'</a>':'';return source+cc}
function artworkTitle(a){return en()?a.title_en:sr(a.title_cyr||a.title_sr)}
function artworkArtist(a){return en()||state.lang==='sr-Latn'?a.artist:a.artist_cyr||a.artist}
function homeGallery(){return '<section class="home-gallery" aria-labelledby="gallery-heading"><div class="section-head"><h2 id="gallery-heading">'+t('Сликарство','Painting')+'</h2><a class="small" href="#o-projektu/dizajn">'+t('Извори и дизајн','Sources and design')+' ↗</a></div><div class="gallery-grid">'+artworks.map(a=>'<figure class="gallery-item"><a class="gallery-image" href="'+safe(a.source_url)+'" target="_blank" rel="noopener"><img src="'+esc(a.path)+'" alt="'+esc(artworkTitle(a))+'" width="'+Number(a.width)+'" height="'+Number(a.height)+'" loading="lazy" decoding="async"></a><figcaption><a href="'+safe(a.source_url)+'" target="_blank" rel="noopener"><strong>'+esc(artworkTitle(a))+'</strong></a><span>'+esc(artworkArtist(a))+' · '+esc(yearDisplay(a))+'</span><small>'+artworkCredit(a)+'</small></figcaption></figure>').join('')+'</div></section>'}
function artistDirectory(){const groups=new Map();for(const a of artworks){const key=a.artist_cyr||a.artist;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a)}const cols=[[],[],[]],weights=[0,0,0];for(const rows of [...groups.values()].sort((a,b)=>b.length-a.length||artworkArtist(a[0]).localeCompare(artworkArtist(b[0])))){const i=weights.indexOf(Math.min(...weights));cols[i].push(rows);weights[i]+=rows.length+1.5}return cols.map(col=>'<div class="artist-column">'+col.sort((x,y)=>artworkArtist(x[0]).localeCompare(artworkArtist(y[0]),en()?'en':'sr')).map(rows=>'<section class="artist-entry"><h4>'+esc(artworkArtist(rows[0]))+'</h4><ul>'+rows.map(a=>'<li><a href="'+safe(a.source_url)+'" target="_blank" rel="noopener">'+esc(artworkTitle(a))+' ('+esc(yearDisplay(a))+')</a><small>'+artworkCredit(a)+'</small></li>').join('')+'</ul></section>').join('')+'</div>').join('')}
function originalLanguage(p){return en()?p.language_label_en||'Original':sr(p.language_label_sr||'Изворни језик')}
function collectorPerson(p){if(p.collector_person_sr){const s=p.collector_person_sr.trim().replace(/^[:：]+\s*/,'').replace(/\./g,' ').replace(/\s+/g,' ').replace(/a/g,'а');if(/^Јованка Големовић Лазаревић$/i.test(s))return {sr:'Јованка Големовић Лазаревић',en:'Jovanka Golemović Lazarević'};if(/^Недељка Гвозденовић?$/i.test(s))return {sr:'Недељка Гвозденовић',en:'Nedeljka Gvozdenović'};if(/^Михаило Поповић$/i.test(s))return {sr:'Михаило Поповић',en:'Mihailo Popović'};return {sr:p.collector_person_sr,en:p.collector_person_en||translit(p.collector_person_sr)}};if(sourceCollection(p)==='sanu')return null;return {sr:p.collector_sr||'Вук Стефановић Караџић',en:p.collector_en||'Vuk Stefanović Karadžić'}}
function collectorKey(s){return s.sr.trim().toLowerCase()}
function collectorRows(){const map=new Map();for(const p of poems){const s=collectorPerson(p);if(!s||!s.sr)continue;const k=collectorKey(s);if(!map.has(k))map.set(k,{...s,key:k,poems:[]});map.get(k).poems.push(p)}return [...map.values()].map(c=>({...c,count:witnessCount(c.poems.map(p=>p.id))})).sort((a,b)=>b.count-a.count||(en()?a.en.localeCompare(b.en,'en'):a.sr.localeCompare(b.sr,'sr')))}
function collectorLink(s){return '#sakupljac/'+encodeURIComponent(collectorKey(s))}
function archiveVariantLink(n){const candidates=archiveMap.by_archive_number?.[String(Number(n))]||[];if(!candidates.length)return '<span title="'+esc(t('Број није у изворном списку','Number absent from source index'))+'">'+Number(n)+'</span>';return candidates.map(mid=>{const id='sanu-'+String(mid).padStart(5,'0'),target=byId.has(id)?'#delo/'+id:'https://folklornazbirka.ei.sanu.ac.rs/lppesme/jednaPesma24.php?mysqlid='+mid+'&hits=3619&menu=1';return '<a href="'+safeArchiveLink(target)+'" '+(byId.has(id)?'':'target="_blank" rel="noopener"')+'>'+Number(n)+(candidates.length>1?' ('+mid+')':'')+'</a>'}).join(' / ')}
function safeArchiveLink(s){return s.startsWith('#delo/')?esc(s):safe(s)}
function sourceVariantNumbers(p){const n=new Set(p.source_variant_numbers||[]),note=p.source_metadata?.['Напомена приређивача']||'';for(const m of note.matchAll(/В\.\s*варијант(?:е|у)\s+(?:бр\.\s*)?([\d,\s]+)/gi)){for(const q of m[1].matchAll(/\d+/g))n.add(Number(q[0]))}return [...n].sort((a,b)=>a-b)}
function sourceMetadataPanel(p){const meta=p.source_metadata||{}, english=p.source_metadata_en||{};const labels={'Сакупљач':'Collector','Казивач':'Narrator / performer','Место и време бележења':'Place and date recorded','Напомена приређивача':'Editor’s note','Напомене сакупљача':'Collector’s notes','Напомена сакупљача':'Collector’s note'};const c=collectorPerson(p);return '<dl class="source-metadata"><dt>'+t('Језик извора','Source language')+'</dt><dd>'+esc(originalLanguage(p))+'</dd>'+Object.entries(meta).map(([key,value])=>'<dt>'+esc(en()?labels[key]||translit(key):sr(key))+'</dt><dd>'+(key==='Сакупљач'&&c?'<a href="'+collectorLink(c)+'">'+esc(en()?c.en:sr(c.sr))+'</a>':esc(en()?(english[key]||translit(value)):sr(value)))+'</dd>').join('')+'</dl>'+(p.identified_text_author?'<p class="small">'+t('Аутор изворне песме:','Author of the underlying song:')+' '+esc(en()?p.identified_text_author:sr(p.identified_text_author_sr))+' · <a href="'+safe(p.identified_text_author_source_url)+'" target="_blank" rel="noopener">'+t('Извор','Source')+' ↗</a> · <a href="'+safe(p.rights_evidence_url)+'" target="_blank" rel="noopener">'+t('Библиографски подаци','Bibliographic evidence')+' ↗</a></p>':'')+(p.authored_variant?'<p class="small">'+t('Ауторство / варијанта:','Authorship / variant:')+' '+esc(p.authored_variant.author||'')+' · <a href="'+safe(p.authored_variant.source_url)+'" target="_blank" rel="noopener">'+t('Изворни запис','Source record')+' '+esc(p.authored_variant.source_number)+' ↗</a></p>':'')+'<p class="small">'+esc(en()?p.source_credit_en:sr(p.source_credit))+' · <a href="'+safe(p.license_url)+'" target="_blank" rel="noopener">'+esc(p.license)+'</a> · '+t('Некомерцијална употреба; енглески превод је адаптација изворног преписа.','Noncommercial use; English translation is an adaptation of the source transcription.')+'</p>'+(sourceVariantNumbers(p).length?'<div class="small">'+t('Варијанте наведене у извору:','Variants cited by the source:')+' '+sourceVariantNumbers(p).map(n=>{return archiveVariantLink(n)}).join(' · ')+'</div>':'')}
function historicalMetadataPanel(p){const c=collectorPerson(p);if(!c)return '';const m=p.source_metadata||{};return '<dl class="source-metadata"><dt>'+t('Сакупљач','Collector')+'</dt><dd><a href="'+collectorLink(c)+'">'+esc(en()?c.en:sr(c.sr))+'</a></dd>'+Object.entries(m).filter(([k])=>k!=='Сакупљач').map(([k,val])=>'<dt>'+esc(en()?k==='Казивач према извору'?'Narrator / performer as recorded':k==='Ознака извора'?'Source mark':translit(k):sr(k))+'</dt><dd>'+esc(en()?translit(val):sr(val))+'</dd>').join('')+'</dl>'}
function collectorIndex(){const rows=collectorRows();main.innerHTML='<section class="page-hero"><div><div class="eyebrow">GENS · '+t('Извори','Sources')+'</div><h1>'+t('Сакупљачи','Collectors')+'</h1><p>'+t('Сакупљачи именовани у изворним збиркама и архивским записима.','Collectors named in the original collections and archival records.')+'</p></div>'+pic('anastas-guslar')+'</section><div class="controls"><input id="collector-search" type="search" placeholder="'+t('Претражите сакупљаче…','Search collectors…')+'" aria-label="'+t('Претрага сакупљача','Search collectors')+'"></div><div id="collector-list" class="entity-grid"></div>';const draw=()=>{const q=norm($('#collector-search').value);$('#collector-list').innerHTML=rows.filter(x=>!q||norm(x.sr+' '+x.en).includes(q)).map(c=>profileCard(en()?c.en:sr(c.sr),collectorLink(c),c.count,profilePortrait(c.en))).join('')};$('#collector-search').oninput=draw;draw()}
function collectorDetail(id){const c=collectorRows().find(x=>x.key===id);if(!c){main.innerHTML='<div class="empty">'+t('Нема записа.','Entry not found.')+'</div>';return}const portrait=profilePortrait(c.en);main.innerHTML='<section class="page-hero"><div><a class="back" href="#sakupljaci">← '+t('Сви сакупљачи','All collectors')+'</a><h1>'+esc(en()?c.en:sr(c.sr))+'</h1>'+(portrait?'<p class="person-years">'+esc(portrait.years)+'</p>':'')+'<p>'+poemCount(c.count)+'</p></div>'+profilePicture(portrait,en()?c.en:sr(c.sr))+'</section><div class="works">'+[...new Map(c.poems.map(p=>[witnessKey(p.id),byId.get(witnessKey(p.id))||p])).values()].map(workCard).join('')+'</div>'}

const globalSearchState={query:'',scope:'all',genre:'',language:'',source:'',page:1};let globalSearchCache=null,globalSearchTimer,globalSearchMatches=[];
const searchLanguageCode=p=>sourceCollection(p)==='sanu'?(p.language_code||'unknown'):'SH';
function globalSearchEntries(){if(globalSearchCache)return globalSearchCache;globalSearchCache=poems.map(p=>{const tr=trById.get(p.id);return {p,title:norm(p.title_sr+' '+(tr?.title_en||p.linked_title_en||'')),verses:p.source_status==='linked_original'?'':norm(p.text+' '+(tr?.text||'')),meta:norm(sourceLabel(p)+' '+sourceEditionLabel(p)+' '+(collectorPerson(p)?.sr||'')+' '+(collectorPerson(p)?.en||'')+' '+(p.source_metadata?.['Казивач']||lyricCredit(p))+' '+(p.section||'')+' '+(p.category==='epic'?cycleName(cycleFor(p)?.cycle):lyricTypeName(lyricTypeFor(p))))}});return globalSearchCache}
function searchMatches(q,scope='all',genre='',language='',source=''){const ref=scope==='all'&&catalogueReference(q);if(ref)return poems.filter(p=>(!genre||p.category===genre)&&(!language||searchLanguageCode(p)===language)&&(!source||source==='vuk')&&sourceCollection(p)==='vuk'&&positionMatches(p,ref.number,ref.volume,ref.year));const words=norm(q).trim().split(/\s+/).filter(Boolean);if(!words.length)return [];return globalSearchEntries().filter(r=>(!genre||r.p.category===genre)&&(!language||searchLanguageCode(r.p)===language)&&(!source||sourceCollection(r.p)===source)&&words.every(w=>scope==='title'?r.title.includes(w):scope==='verse'?r.verses.includes(w):r.title.includes(w)||r.verses.includes(w)||r.meta.includes(w))).sort((a,b)=>Number(words.every(w=>b.title.includes(w)))-Number(words.every(w=>a.title.includes(w)))||a.p.id.localeCompare(b.p.id)).map(r=>r.p)}
function bibliographicRecord(p){const pos=sourcePosition(p),tr=trById.get(p.id),person=collectorPerson(p),performers=singerFor(p).map(a=>singerData.singers.find(s=>s.id===a.singer_id)?.name_sr).filter(Boolean),d=sourceDetails[p.id]||{},source=p.source_url||'',url='https://serbian-literature.github.io/gens/#delo/'+encodeURIComponent(p.id);return {id:p.id,title:p.title_sr,title_en:tr?.title_en||p.linked_title_en||'',collection:sourceCollection(p),collector:person?.sr||p.collector_sr||'',collector_en:person?.en||p.collector_en||'',informant:p.source_metadata?.['Казивач']||p.source_metadata?.['Казивач према извору']||recordedCredit(p)||performers.join('; '),edition:sourceEditionLabel(p),year:pos.year||'',volume:pos.volume||'',printed_number:pos.number??'',database_id:p.mysqlid??'',pages:p.printed_page_start?(p.printed_page_start+(p.printed_page_end&&p.printed_page_end!==p.printed_page_start?'–'+p.printed_page_end:'')):'',language:p.language_label_en||'Serbian',source_url:source,source_revision_url:p.source_revision_url||source,persistent_url:url,canonical_id:canonicalId(p),translation:tr?(tr.translation_type==='machine'?'Machine translation (ChatGPT)':tr.translator||'English translation'):(p.linked_translation_en?'Abridged machine translation':'No hosted English translation'),provenance:(d.source_bibliography||p.source_bibliography||sourceEditionLabel(p))+(p.source_provenance_en?' · '+p.source_provenance_en:''),license:p.license||'',author:p.identified_text_author||''}}
const BIB_KEYS=['id','title','title_en','collection','collector','collector_en','informant','edition','year','volume','printed_number','database_id','pages','language','source_url','source_revision_url','persistent_url','canonical_id','translation','provenance','license','author'];
const csvCell=x=>{let s=String(x??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
const bibCell=x=>String(x??'').replace(/\\/g,'\\textbackslash{}').replace(/([{}])/g,'\\$1').replace(/\r?\n/g,' ');
function exportBibliography(rows,format){const data=rows.map(bibliographicRecord);
 if(format==='csv')return '\ufeff'+BIB_KEYS.map(csvCell).join(',')+'\r\n'+data.map(r=>BIB_KEYS.map(k=>csvCell(r[k])).join(',')).join('\r\n')+'\r\n';
 if(format==='bib')return data.map(r=>'@incollection{gens_'+r.id.replace(/[^a-z0-9]/gi,'_')+',\n'+Object.entries({title:r.title,author:r.author,editor:r.collector,booktitle:r.edition,year:r.year,volume:r.volume,number:r.printed_number,pages:r.pages,language:r.language,url:r.persistent_url,note:[r.informant&&'Informant: '+r.informant,'Source: '+r.source_url,r.provenance,r.translation,r.license].filter(Boolean).join('; ')}).filter(([,v])=>v!==''&&v!=null).map(([k,v])=>'  '+k+' = {'+bibCell(v)+'}').join(',\n')+'\n}').join('\n\n')+'\n';
 const ris=x=>String(x??'').replace(/\r?\n/g,' ');return data.map(r=>[['TY','CHAP'],['ID',r.id],['TI',r.title],['T2',r.edition],['AU',r.author],['ED',r.collector],['PY',r.year],['VL',r.volume],['IS',r.printed_number],['SP',r.pages],['LA',r.language],['UR',r.persistent_url],['N1',[r.informant&&'Informant: '+r.informant,'Source: '+r.source_url,r.provenance,r.translation,r.license].filter(Boolean).join('; ')],['ER','']].filter(([k,v])=>v!==''||k==='ER').map(([k,v])=>k+'  - '+ris(v)).join('\r\n')).join('\r\n\r\n')+'\r\n'}
function downloadBibliography(format){if(!globalSearchMatches.length)return;const ext=format==='bib'?'bib':format,blob=new Blob([exportBibliography(globalSearchMatches,format)],{type:format==='csv'?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gens-bibliography.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function globalSourceOptions(){const opts=new Map();for(const p of poems)opts.set(sourceCollection(p),collectionLabel(p));return '<option value="">'+t('Сви извори','All sources')+'</option>'+[...opts].sort((a,b)=>a[1].localeCompare(b[1])).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')}
function showSearch(){const st=globalSearchState;main.innerHTML='<section class="gens-search"><div class="search-intro"><div><div class="eyebrow">GENS · '+t('АРХИВ · ИСТРАЖИВАЊЕ','ARCHIVE · RESEARCH')+'</div><h1>'+t('Претрага','Search')+'</h1><p class="search-description">'+t('Претражите епске и лирске песме, њихове стихове, енглеске преводе и изворне податке.','Search epic and lyric poems, their verses, English translations and source metadata.')+'</p><form class="full-search-form" id="global-search-form"><label for="global-search-query">'+t('Претрага целе збирке','Search entire collection')+'</label><div class="full-search-input"><input id="global-search-query" type="search" placeholder="'+t('Унесите реч или израз…','Enter a word or phrase…')+'" value="'+esc(st.query)+'"><button class="search-primary" type="submit">'+t('Претражи','Search')+'</button></div><div class="search-filters"><label>'+t('Област претраге','Search field')+'<select id="global-search-scope"><option value="all">'+t('Сви подаци','All fields')+'</option><option value="title">'+t('Наслов','Title')+'</option><option value="verse">'+t('Стихови и преводи','Verses and translations')+'</option></select></label><label>'+t('Врста поезије','Genre')+'<select id="global-search-genre"><option value="">'+t('Све песме','All poems')+'</option><option value="epic">'+label('epic')+'</option><option value="lyric">'+label('lyric')+'</option></select></label><label>'+t('Језик изворног текста','Original text language')+'<select id="global-search-language"><option value="">'+t('Сви језици','All languages')+'</option><option value="SH">'+t('Српски / српскохрватски','Serbian / Serbo-Croatian')+'</option><option value="MK">'+t('Македонски','Macedonian')+'</option><option value="BG">'+t('Бугарски','Bulgarian')+'</option><option value="SL">'+t('Словеначки','Slovenian')+'</option><option value="unknown">'+t('Није наведено','Not specified')+'</option></select></label><label>'+t('Извор','Source')+'<select id="global-search-source">'+globalSourceOptions()+'</select></label></div><p class="small">'+t('У Вуковој збирци број означава место песме у књизи. За књигу 2 и песму 1 унесите 2/1 у претрагу свих поља.','In the Vuk collection the number identifies a poem within a volume. Enter 2/1 in all fields to find volume 2, poem 1.')+'</p></form></div>'+pic('devojka-kanarinac','search-art')+'</div>'+studySearch()+'<div id="global-search-summary" class="search-summary small" aria-live="polite"></div><section class="search-export-panel" id="global-search-export" hidden><h2>'+t('Библиографски извоз','Bibliographic export')+'</h2><p class="small" id="global-export-count"></p><div class="search-export-buttons"><button type="button" data-bib-format="csv">CSV</button><button type="button" data-bib-format="bib">BibTeX</button><button type="button" data-bib-format="ris">RIS</button></div><p class="small">'+t('Извоз садржи библиографске податке свих пронађених изворних записа и варијанти, без текстова песама.','Export includes bibliographic metadata of all matching source witnesses and variants, without poem texts.')+'</p></section><div id="global-search-results" class="works"></div><div id="global-search-pagination" class="pagination"></div></section>';
 bindFormulas();const input=$('#global-search-query'),scope=$('#global-search-scope'),genre=$('#global-search-genre'),language=$('#global-search-language'),source=$('#global-search-source');scope.value=st.scope;genre.value=st.genre;language.value=st.language;source.value=st.source;
 const draw=()=>{const q=st.query.trim(),summary=$('#global-search-summary'),results=$('#global-search-results'),paging=$('#global-search-pagination'),exportPanel=$('#global-search-export');if(q.length<2){summary.textContent=t('Унесите најмање два знака.','Enter at least two characters.');results.innerHTML='';paging.innerHTML='';exportPanel.hidden=true;globalSearchMatches=[];return}
 globalSearchMatches=searchMatches(q,st.scope,st.genre,st.language,st.source);const rows=groupRows(globalSearchMatches),per=48,pages=Math.max(1,Math.ceil(rows.length/per));st.page=Math.max(1,Math.min(pages,st.page));summary.textContent=poemCount(rows.length);results.innerHTML=rows.slice((st.page-1)*per,st.page*per).map(workCard).join('')||'<div class="empty">'+t('Нема резултата.','No results.')+'</div>';exportPanel.hidden=!globalSearchMatches.length;$('#global-export-count').textContent=fmt(globalSearchMatches.length)+' '+t('изворних записа и варијанти','source witnesses and variants');paging.innerHTML=pages>1?'<button id="global-prev" '+(st.page===1?'disabled':'')+' aria-label="'+t('Претходна страница','Previous page')+'">←</button><span>'+fmt(st.page)+' / '+fmt(pages)+'</span><button id="global-next" '+(st.page===pages?'disabled':'')+' aria-label="'+t('Следећа страница','Next page')+'">→</button>':'';if(pages>1){$('#global-prev').onclick=()=>{st.page--;draw()};$('#global-next').onclick=()=>{st.page++;draw()}}};
 const sync=()=>{st.query=input.value;st.scope=scope.value;st.genre=genre.value;st.language=language.value;st.source=source.value;st.page=1;draw()};input.oninput=()=>{clearTimeout(globalSearchTimer);globalSearchTimer=setTimeout(()=>{if(path()[0]==='pretraga')sync()},220)};scope.onchange=sync;genre.onchange=sync;language.onchange=sync;source.onchange=sync;$('#global-search-form').onsubmit=e=>{e.preventDefault();clearTimeout(globalSearchTimer);sync()};document.querySelectorAll('[data-bib-format]').forEach(b=>b.onclick=()=>downloadBibliography(b.dataset.bibFormat));draw();
}
function render(){const [route='dela',id,line]=path();const r=route||'dela';document.body.classList.toggle('lyric',state.genre==='lyric');paintNav(r);if(r==='dela')showWorks();else if(r==='stihovi')showVerses();else if(r==='delo')showReader(id,line);else if(r==='likovi')entityIndex('character');else if(r==='mesta')entityIndex('place');else if(r==='lik')entityDetail('character',id);else if(r==='mesto')entityDetail('place',id);else if(r==='pevaci')singerIndex();else if(r==='pevac')singerDetail(id);else if(r==='sakupljaci')collectorIndex();else if(r==='sakupljac')collectorDetail(id);else if(r==='recnik')showGlossary(id);else if(r==='pretraga')showSearch();else if(r==='o-projektu')about();else showWorks();guideIndex(r);renderFooter(r);if(r==='o-projektu'&&id==='dizajn')setTimeout(()=>$('#dizajn')?.scrollIntoView(),50)}
window.addEventListener('hashchange',()=>{state.readMode='sr';state.translationIndex=0;state.entityQuery='';state.entityGenre='';state.entityCycle='';state.entityLyricType='';state.singerQuery='';render();if(!path()[2]&&!(path()[0]==='o-projektu'&&path()[1]==='dizajn'))window.scrollTo(0,0)});document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{state.lang=b.dataset.lang;localStorage.setItem('gens-lang',state.lang);render()});
async function getJSON(path,required=false){try{const r=await fetch(path+(path==='corpus/research-annotations.json'?'?v=45':path==='corpus/character-lines.json'?'?v=44':'?v=43'));if(!r.ok)throw Error(r.status);return await r.json()}catch(e){if(required)throw e;return []}}
async function start(){try{let characterIndex;[poems,translations,entities,artworks,manifest,sourceDetails,mapData,singerData,cycleData,singerOrigins,variantData,entityPatch,singerPatch,archiveMap,characterIndex,researchData]=await Promise.all([getJSON('corpus/poem-shards.json',true).then(files=>Promise.all(files.map(file=>getJSON('corpus/'+file,true)))).then(parts=>parts.flat()),Promise.all([getJSON('corpus/translations.json',true),getJSON('corpus/translations-recovery-01.json',true),getJSON('corpus/translations-recovery-02.json',true),getJSON('corpus/translations-recovery-03.json',true),getJSON('corpus/translations-recovery-04.json',true),getJSON('corpus/translations-recovery-05.json',true),getJSON('corpus/translations-recovery-06.json',true),getJSON('corpus/translations-recovery-07.json',true),getJSON('corpus/translations-recovery-08.json',true),getJSON('corpus/translations-recovery-09.json',true),getJSON('corpus/translations-recovery-10.json',true),getJSON('corpus/translations-recovery-11.json',true),getJSON('corpus/translations-recovery-12.json',true),getJSON('corpus/translations-recovery-13.json',true),getJSON('corpus/translations-recovery-14.json',true),getJSON('corpus/translations-recovery-15.json',true),getJSON('corpus/translations-recovery-15b.json',true),getJSON('corpus/translations-recovery-16.json',true),getJSON('corpus/translations-recovery-16b.json',true),getJSON('corpus/translations-recovery-17.json',true),getJSON('corpus/translations-recovery-17b.json',true),getJSON('corpus/translations-recovery-18.json',true),getJSON('corpus/translations-recovery-18b.json',true),getJSON('corpus/translations-recovery-18c.json',true),getJSON('corpus/translations-recovery-19.json',true),getJSON('corpus/translations-recovery-19b.json',true),getJSON('corpus/translations-recovery-20.json',true),getJSON('corpus/translations-recovery-20b.json',true),getJSON('corpus/translations-recovery-21.json',true),getJSON('corpus/translations-recovery-14b.json',true),getJSON('corpus/translations-recovery-14c.json',true),getJSON('corpus/translations-recovery-13b.json',true),getJSON('corpus/translations-recovery-13c.json',true),getJSON('corpus/translations-recovery-13d.json',true)]).then(x=>x.flat()),getJSON('corpus/entities.json'),getJSON('corpus/artworks.json'),getJSON('corpus/manifest.json'),Promise.all([getJSON('corpus/source-details.json'),getJSON('corpus/source-details-recovery-01.json',true),getJSON('corpus/source-details-recovery-02.json',true),getJSON('corpus/source-details-recovery-03.json',true),getJSON('corpus/source-details-recovery-04.json',true),getJSON('corpus/source-details-recovery-05.json',true),getJSON('corpus/source-details-recovery-06.json',true),getJSON('corpus/source-details-recovery-07.json',true),getJSON('corpus/source-details-recovery-08.json',true),getJSON('corpus/source-details-recovery-09.json',true),getJSON('corpus/source-details-recovery-10.json',true),getJSON('corpus/source-details-recovery-11.json',true),getJSON('corpus/source-details-recovery-12.json',true),getJSON('corpus/source-details-recovery-13.json',true),getJSON('corpus/source-details-recovery-14.json',true),getJSON('corpus/source-details-recovery-15.json',true),getJSON('corpus/source-details-recovery-15b.json',true),getJSON('corpus/source-details-recovery-16.json',true),getJSON('corpus/source-details-recovery-16b.json',true),getJSON('corpus/source-details-recovery-17.json',true),getJSON('corpus/source-details-recovery-17b.json',true),getJSON('corpus/source-details-recovery-18.json',true),getJSON('corpus/source-details-recovery-18b.json',true),getJSON('corpus/source-details-recovery-18c.json',true),getJSON('corpus/source-details-recovery-19.json',true),getJSON('corpus/source-details-recovery-19b.json',true),getJSON('corpus/source-details-recovery-20.json',true),getJSON('corpus/source-details-recovery-20b.json',true),getJSON('corpus/source-details-recovery-21.json',true),getJSON('corpus/source-details-recovery-14b.json',true),getJSON('corpus/source-details-recovery-14c.json',true),getJSON('corpus/source-details-recovery-13b.json',true),getJSON('corpus/source-details-recovery-13c.json',true),getJSON('corpus/source-details-recovery-13d.json',true)]).then(x=>Object.assign({},...x)),getJSON('corpus/places-map.json'),getJSON('corpus/singers.json'),getJSON('corpus/cycles.json'),getJSON('corpus/singer-origins.json'),getJSON('corpus/variant-groups.json',true),Promise.all([getJSON('corpus/entities-recovery-03.json',true),getJSON('corpus/entities-recovery-04.json',true),getJSON('corpus/entities-recovery-05.json',true),getJSON('corpus/entities-recovery-06.json',true),getJSON('corpus/entities-recovery-07.json',true),getJSON('corpus/entities-recovery-08.json',true),getJSON('corpus/entities-recovery-09.json',true),getJSON('corpus/entities-recovery-10.json',true),getJSON('corpus/entities-recovery-11.json',true),getJSON('corpus/entities-recovery-12.json',true),getJSON('corpus/entities-recovery-13.json',true),getJSON('corpus/entities-recovery-14.json',true),getJSON('corpus/entities-recovery-15.json',true),getJSON('corpus/entities-recovery-16.json',true),getJSON('corpus/entities-recovery-17.json',true),getJSON('corpus/entities-recovery-18.json',true),getJSON('corpus/entities-recovery-19.json',true),getJSON('corpus/entities-recovery-20.json',true),getJSON('corpus/entities-recovery-21.json',true)]).then(patches=>{const merged={};for(const patch of patches)for(const [id,rows] of Object.entries(patch))merged[id]=[...(merged[id]||[]),...rows];return merged}),getJSON('corpus/singers-recovery-03.json',true),getJSON('corpus/sanu-archive-number-map.json',true),getJSON('corpus/character-lines.json'),getJSON('corpus/research-annotations.json',true)]);lexicon=researchData.glossary.map(g=>({...g,re:new RegExp('^(?:'+g.pat+')$','u')}));for(const m of researchData.motifs)for(const row of m.rows){const list=indexedByPoem.get(row.id)||[];list.push({m,...row});indexedByPoem.set(row.id,list)}poems=poems.filter(p=>p.id&&p.title_sr&&p.text&&['epic','lyric'].includes(p.category));byId=new Map(poems.map(p=>[p.id,p]));initializeVariants();for(const e of entities){const add=(entityPatch[e.id]||[]).filter(o=>byId.has(o.id)&&!e.occurrences.some(x=>x.id===o.id));e.occurrences.push(...add);e.poems=e.occurrences.length}for(const [id,attrs] of Object.entries(singerPatch)){if(!byId.has(id))continue;singerData.by_poem[id]=attrs;for(const a of attrs){const singer=singerData.singers.find(x=>x.id===a.singer_id);if(singer&&!singer.poem_ids.includes(id))singer.poem_ids.push(id)}}singerData.counts.poems=Object.keys(singerData.by_poem).length;trById=new Map();allTrById=new Map();for(const tr of translations){const i=tr.id||tr.source_id;if(byId.has(i)&&tr.text){if(!trById.has(i))trById.set(i,tr);if(!allTrById.has(i))allTrById.set(i,[]);allTrById.get(i).push(tr)}}indexCharacters(characterIndex);entityById=new Map(entities.map(e=>[e.id,e]));render()}catch(err){main.innerHTML='<div class="empty">'+t('Збирка тренутно није доступна. Покушајте поново.','The collection is temporarily unavailable. Please reload.')+'</div>';console.error(err)}}
// The highlighted words demonstrate the same actions as the reader.
function projectIntro(copy,picture,footnote){
 function column(english){
  const local=(a,b)=>english?b:sr(a);
  return copy(local)+'<p>'+local('Испробајте ','Try ')+'<button type="button" class="sample-split">'+local('упоредно читање','side-by-side reading')+'</button>'+local(' и отворите ',' and open the ')+'<button type="button" class="sample-note" aria-expanded="false">'+local('фусноту','footnote')+'</button><span class="sample-tip" hidden role="note">'+esc(footnote(local))+'</span>.</p>';
 }
 const el=$('.project-intro');
 function show(split){
  el.classList.toggle('reading-both',split);
  el.innerHTML=split?'<button class="sample-back" type="button">'+t('Врати се на нормални приказ','Return to normal view')+'</button><div class="parallel-description">'+[false,true].map(english=>'<section lang="'+(english?'en':sr('С')==='С'?'sr-Cyrl':'sr-Latn')+'"><h2>'+(english?'English':sr('Српски'))+'</h2>'+column(english)+'</section>').join('')+'</div>':'<div class="project-description">'+column(en())+'</div>'+picture;
  for(const button of el.querySelectorAll('.sample-split,.sample-back'))button.onclick=()=>{show(!split);el.querySelector(split?'.sample-split':'.sample-back')?.focus({preventScroll:true});el.scrollIntoView({block:'start'})};
  for(const button of el.querySelectorAll('.sample-note')){
   const tip=button.nextElementSibling;
   const display=open=>{
    tip.hidden=!open;button.setAttribute('aria-expanded',open);
    if(open){
     const r=button.getBoundingClientRect();
     tip.style.left=Math.max(10,Math.min(innerWidth-tip.offsetWidth-10,r.left))+'px';
     tip.style.top=(r.top>tip.offsetHeight+12?r.top-tip.offsetHeight-6:r.bottom+6)+'px';
    }
   };
   button.onmouseenter=()=>{if(matchMedia('(hover:hover)').matches)display(true)};
   button.onmouseleave=()=>{if(document.activeElement!==button)display(false)};
   button.onfocus=()=>{if(button.matches(':focus-visible'))display(true)};
   button.onclick=()=>{const pinned=button.dataset.pinned==='1';button.dataset.pinned=pinned?'0':'1';display(!pinned)};
   button.onblur=()=>{button.dataset.pinned='0';display(false)};
   button.onkeydown=e=>{if(e.key==='Escape')button.blur()};
  }
 }
 show(false);
}
function adjustVolume(){
 const visible=state.source.split(':')[0]==='vuk';
 $('#volume').hidden=!visible;
 if(!visible){state.volume='';state.catalogueNo=''}
 $('#catalogue-no').hidden=!visible;
 $('#catalogue-no').value=state.catalogueNo;
 $('#volume').value=state.volume;
}
// The offsets are one-based in the original, including stanza breaks. Zero denotes a title.
const verseCache=new Map();
function verseLines(p){
 if(!verseCache.has(p.id))verseCache.set(p.id,p.text.split(/\r?\n/));
 return verseCache.get(p.id);
}
function indexCharacters(index){
 for(const e of entities){
  const d=e.kind==='character'&&index[e.id];
  if(!d)continue;
  if(e.id==='knez-lazar'){
   const song=byId.get('vuk-2-032');
   if(song){d.lines[song.id]=[...new Set([...(d.lines[song.id]||[]),...verseLines(song).flatMap((v,i)=>/(?:^|[^А-Яа-я])Лаз[оау](?![а-я])/u.test(v)?[i+1]:[])])].sort((a,b)=>a-b);d.forms=[...d.forms,'Лазо','Лаза','Лазу']}
  }
  const replaced=new Set([...Object.keys(d.lines),...d.exclude]);
  const extra=e.occurrences.filter(o=>!replaced.has(o.id));
  e.occurrences=Object.entries(d.lines).flatMap(([id,positions])=>{
   const p=byId.get(id);
   if(!p)return [];
   const lines=positions.filter(n=>n>0&&verseLines(p)[n-1]?.trim());
   if(!lines.length&&!positions.includes(0))return [];
   return [{id,lines,line:lines[0]||0,count:lines.length,title_match:positions.includes(0),quote:lines.length?verseLines(p)[lines[0]-1]:p.title_sr}];
  }).concat(extra);
  e.poems=e.occurrences.length;
  e.expressions=d.expressions;
  e.nameForms=[...d.forms,...e.aliases];
  e.aliases=[...new Set([...e.aliases,...d.forms,...d.expressions.map(x=>x.label)])];
 }
}
function characterQuery(s){return norm(s).replace(/[^a-z0-9]+/g,' ').trim()}
function characterMatches(e,q){
 const key=characterQuery(q);
 if(!key)return true;
 if(characterQuery([e.name_sr,e.name_en,...e.aliases].join(' ')).includes(key))return true;
 return e.occurrences.some(o=>o.lines?.some(j=>{
  const line=characterQuery(verseLines(byId.get(o.id))[j-1]);
  return line.includes(key)&&e.aliases.some(a=>line.includes(characterQuery(a))&&characterQuery(a).split(' ').some(w=>w.length>2&&key.includes(w)));
 }));
}
// Match the attested inflections in the original script before transliterating.
const epithetForms={
 'дели':'дели','соко':'соко(?:л[аеу])?', 'славни':'слав(?:ан|н[а-я]*)',
 'српски':'српск[а-я]*','српска':'српска|златна','стари':'стар(?:ац|ц[ау]|[аиу]|о[гм][ае]?)?',
 'Косовка':'косовк[аои]', 'проклети':'проклет[а-я]*','силан':'сил(?:ан|н[а-я]*)',
 'нејаки':'нејак[а-я]*','крилати':'крилат[а-я]*','дијете':"дијете|дјете|д[’‘ʼ' ]јете|дете|дите|ђете",
 'млади':'млад[а-я]*','Црни':'црн[а-я]*','од':'од Србије глав[аеио]'
};
function nameHighlight(text,e){
 if(!e)return esc(sr(text));
 if(!e.namePattern){
  const forms=[...new Set([e.name_sr,e.name_en,...e.nameForms].filter(Boolean).flatMap(s=>[s,translit(s)]))].sort((a,b)=>b.length-a.length);
  const pattern=forms.map(x=>x.trim().split(/[\s‐‑–—-]+/u).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('[\\s‐‑–—-]+')).filter(Boolean).join('|');
  e.namePattern=new RegExp('(?<!\\p{L})('+pattern+')(?!\\p{L})','giu');
 }
 return String(text||'').split(e.namePattern).map((piece,i)=>i%2?'<mark class="name-hit">'+esc(sr(piece))+'</mark>':esc(sr(piece))).join('');
}
function markedExpression(text,label,heading=false,e){
 if(!heading&&!label)return nameHighlight(text,e);
 const display=s=>esc(heading&&en()?translit(s):sr(s));
 const pattern=label&&epithetForms[label.split(' ')[0]];
 if(!pattern)return heading?display(text):nameHighlight(text,e);
 const parts=text.split(new RegExp('(?<!\\p{L})('+pattern+')(?!\\p{L})','giu'));
 return parts.map((part,i)=>i%2?'<mark class="epithet-word">'+display(part)+'</mark>':heading?display(part):nameHighlight(part,e)).join('');
}
function verseLink(p,span,label,e){
 const [a,b]=Array.isArray(span)?span:[span,span];
 const quote=verseLines(p).slice(a-1,b).map(l=>markedExpression(l,label,false,e)).join('<br>');
 return '<a class="verse-proof" href="'+poemURL(p)+'/'+a+'"><span>'+a+(b===a?'':'–'+b)+'</span><span>'+quote+'</span><span aria-hidden="true">↗</span></a>';
}
function proofBlock(id,spans,label,e){
 const p=byId.get(id);
 return '<div class="proof-block"><a href="'+poemURL(p)+'">'+esc(poemTitle(p))+'</a> <small>'+esc(sourceLabel(p))+'</small>'+spans.map(span=>verseLink(p,span,label,e)).join('')+'</div>';
}
function evidenceList(groups,e){
 return groups.map(({label,hits,size,kind})=>'<details><summary>'+markedExpression(label,kind==='epithet'?label:null,true)+' · '+poemCount(size)+'</summary>'+hits.map(([id,spans])=>proofBlock(id,spans,kind==='epithet'?label:null,e)).join('')+'</details>').join('');
}
function epithetPanel(e){
 const groups=(e.expressions||[]).map(x=>{
  const hits=Object.entries(x.hits).filter(([id])=>byId.has(id));
  const size=new Set(hits.map(([id])=>canonicalId(byId.get(id)))).size;
  return {...x,hits,size};
 }).sort((a,b)=>b.size-a.size);
 const epithets=groups.filter(x=>x.kind==='epithet'&&x.size>1);
 const other=groups.filter(x=>x.kind==='formula'&&x.size>1);
 const variants=groups.filter(x=>x.size===1&&x.hits.length>1);
 const shared=['omer','merima','hasan-aga','hasanaginica'].includes(e.id);
 return '<section class="epithets"><div class="expression-card"><h2>'+t('Стални епитети','Recurring epithets')+'</h2><p class="small">'+t('Епитет описује лик. Сталан је ако се јавља у бар две различите песме.','An epithet describes a character. It must occur in at least two distinct poems to count as recurring.')+'</p>'+
 (shared?'<p class="small">'+t('Ова одредница окупља појаве истог имена. У различитим песмама оно може означавати различите ликове.','This entry groups occurrences of a name that can refer to different characters in different poems.')+'</p>':'')+
 (evidenceList(epithets,e)||'<p>'+t('У доступним стиховима засад није потврђен исти опис у две различите песме.','No description has yet been confirmed in two distinct poems in the available texts.')+'</p>')+
 '</div>'+(other.length?'<div class="expression-card"><h3>'+t('Други устаљени изрази уз име','Other recurring name formulas')+'</h3><p class="small">'+t('Овде су издвојени називи звања, сродства и порекла, надимци као део имена, као и устаљена обраћања.','Titles, kinship terms, places of origin, established bynames and recurring forms of address appear here.')+'</p>'+evidenceList(other,e)+'</div>':'')+
 (variants.length?'<div class="expression-card"><h3>'+t('Понавља се у варијантама једне песме','Repeated in variants of a single poem')+'</h3>'+evidenceList(variants,e)+'</div>':'')+
 '<div class="char-key"><mark class="name-hit">'+t('Име','Name')+'</mark> <mark class="epithet-word">'+t('Епитет','Epithet')+'</mark></div><details class="index-method"><summary>'+t('Како читати потврде · литература','Reading the evidence · references')+'</summary><p>'+t('Преглед обухвата облике пре и после имена и изразе који се настављају у следећем стиху. Број уз израз односи се на песме, а испод су наведени појединачни записи. Наслов сам по себи није потврда епитета. Одреднице су рачунарски издвојене и у појединим случајевима проверене према стиховима, али индекс није исцрпан нити у целости стручно прегледан.','The index includes expressions before and after the name and across verse breaks. Counts refer to poems. Each separate version is cited below the expression. Titles alone do not establish an epithet. Entries are computationally selected and some have been checked against the verses; this is not an exhaustive or fully expert-reviewed index.')+'</p><ul><li><a href="https://www.folkloristika.org/pdf/9-1-2024/4.%204.%20Jelisavcic%20Karanovic.pdf">'+sr('М. Јелисавчић Карановић, „Каталог Тешанових јунака“')+'</a> (2024)</li><li><a href="https://doiserbia.nb.rs/phd/fulltext/BG20130513PERIC.pdf">'+sr('Д. Перић, Поетика времена српских усмених епских песама предвуковског бележења и Вукових збирки')+'</a></li></ul></details></section>';
}
function characterPage(e){
 const rows=e.occurrences.filter(o=>byId.has(o.id));
 const positions=o=>o.lines||(o.line?[o.line]:[]);
 const totalLines=rows.reduce((sum,o)=>sum+positions(o).length,0);
 const count=new Set(rows.map(o=>canonicalId(byId.get(o.id)))).size;
 const counts=[[count,t('Песме','Poems')],[rows.length,t('Записи','Records')],[totalLines,t('Стихови са именом','Lines with the name')]];
 const genres=[...new Set(rows.map(o=>byId.get(o.id).category))];
 main.innerHTML='<article class="character-page"><header class="page-hero"><div><a class="back" href="#likovi">← '+t('Ликови','Characters')+'</a><h1>'+esc(entityName(e))+'</h1><div class="character-stats">'+counts.map(([n,k])=>'<div><strong>'+fmt(n)+'</strong><span>'+k+'</span></div>').join('')+'</div></div>'+pic(e.art||'jug-bogdan')+'</header>'+epithetPanel(e)+
 '<section class="mentions-section"><h2>'+t('Песме и стихови','Poems and verses')+'</h2><div class="character-tools"><input type="search" id="character-search" aria-label="'+t('Наслов песме','Poem title')+'" placeholder="'+t('Пронађите песму…','Find a poem…')+'">'+
 (genres.length>1?'<select id="character-genre" aria-label="'+t('Врста поезије','Genre')+'"><option value="">'+t('Сва поезија','All poetry')+'</option>'+genres.map(g=>'<option value="'+g+'">'+label(g)+'</option>').join('')+'</select>':'')+
 '<select id="character-order" aria-label="'+t('Редослед записа','Record order')+'"><option value="many">'+t('Највише стихова са именом','Most lines with name')+'</option><option value="title">'+t('По наслову','By title')+'</option><option value="catalogue">'+t('По каталогу','Catalogue order')+'</option></select></div><div class="character-verses"></div><button type="button" class="character-more"></button></section></article>';
 const grid=$('.character-verses'),more=$('.character-more');
 function draw(){
  const q=norm($('#character-search').value||'').trim(),g=$('#character-genre')?.value,order=$('#character-order').value;
  const list=rows.filter(o=>{const p=byId.get(o.id);return (!g||p.category===g)&&(!q||norm(p.title_sr+' '+poemTitle(p)).includes(q))});
  if(order==='many')list.sort((a,b)=>positions(b).length-positions(a).length);
  if(order==='title')list.sort((a,b)=>poemTitle(byId.get(a.id)).localeCompare(poemTitle(byId.get(b.id)),state.lang));
  grid.innerHTML=list.length?'':'<p>'+t('Нема резултата.','No results.')+'</p>';
  let shown=0;
  function append(){
   for(const o of list.slice(shown,shown+12)){
    const p=byId.get(o.id),lines=positions(o),el=document.createElement('details');
    el.innerHTML='<summary><span class="char-kicker">'+label(p.category)+' · '+(lines.length?verseCount(lines.length):t('Само у наслову','Title only'))+'</span><strong>'+nameHighlight(poemTitle(p),e)+'</strong><small>'+esc(sourceLabel(p))+'</small>'+
     (lines.length?'<q>'+nameHighlight(verseLines(p)[lines[0]-1]||o.quote,e)+'</q>':'')+
     '<span class="char-action"><span>'+(lines.length?t('Погледај стихове','View lines'):t('Погледај запис','View record'))+'</span><span>'+t('Затвори','Close')+'</span></span></summary>'+
     '<a class="title-hit" href="'+poemURL(p)+'">'+(o.title_match?t('Помен у наслову','Mention in title'):t('Цела песма','Full poem'))+' ↗</a><div class="line-hits"></div>';
    grid.append(el);
    el.ontoggle=()=>{
     const box=el.querySelector('.line-hits');
     if(el.open&&!box.childElementCount)box.innerHTML=lines.map(j=>verseLink(p,j,null,e)).join('');
    };
    shown++;
   }
   more.hidden=shown===list.length;
   more.textContent=t('Прикажи још','Show more')+' · '+fmt(list.length-shown);
  }
  more.onclick=append;append();
 }
 $('#character-order').value='many';
 $('#character-search').oninput=draw;
 if($('#character-genre'))$('#character-genre').onchange=draw;
 $('#character-order').onchange=draw;
 draw();
}

start();
