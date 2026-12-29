/* GENS source-witness adapter. Data remains in the original TXT/JSON corpus.
   Reliability attaches only to the exact digital text, never to a title or collection. */

/* Second source-evidence pass: original corpus and stored text versions stay immutable. */
const gpBooks={
 '1:1891':['https://pretraziva.rs/pregled/srpske-narodne-pjesme-1-razlicne-zenske-pjesme','Биоград','Штампарија Краљевине Србије'],
 '2:1845':['https://digital.bms.rs/ebiblioteka/publications/view/1397','Беч','Штампарија Јерменског манастира'],
 '2:1895':['https://pretraziva.rs/pregled/srpske-narodne-pjesme-2-pjesme-junacke-najstarije','Биоград','Штампарија Краљевине Србије'],
 '3:1846':['https://digital.bms.rs/ebiblioteka/publications/view/1156','Беч','Штампарија Јерменског манастира'],
 '3:1894':['https://pretraziva.rs/pregled/srpske-narodne-pjesme-3-pjesme-junacke-srednjijeh-vremena','Биоград','Штампарија Краљевине Србије'],
 '4:1896':['https://pretraziva.rs/pregled/srpske-narodne-pjesme-4-pjesme-junacke-novijih-vremena-o-vojevanju-za-slobodu','Биоград','Штампарија Краљевине Србије'],
 '5:1898':['https://pretraziva.rs/pregled/srpske-narodne-pjesme-5-razlicne-zenske-pjesme','Биоград','Државна штампарија Краљевине Србије','Љубомир Стојановић'],
 '6:1899':['https://pretraziva.rs/browse/srpske-narodne-pjesme-6-pjesme-junacke-najstarije-i-srednjijeh-vremena','Биоград','Штампарија Краљевине Србије','Љубомир Стојановић'],
 '7:1900':['https://pretraziva.rs/pregled/srpske-narodne-pjesme-7-pjesme-junacke-srednjijeh-vremena','Биоград','Штампарија Краљевине Србије','Љубомир Стојановић']
};
const gpHistoricalTales={1821:['https://digital.bms.rs/ebiblioteka/publications/view/657','Р19Ср II 350.1','138714119'],1853:['https://digital.bms.rs/ebiblioteka/publications/view/1256','Р19Ср II 359.1','130491143']};
const gpRecovery={'vuk-5-042':'f4e9386bde532c16e03b8b9e2ef2aa773b6e6d10','vuk-1-192':'60a415680d007d97f2ff5b48a999f9d9cfb4d3e8','vuk-5-655':'ebcbbd32d0eabf49ffe7c11e381c742a7b94997a'};
function gpVolumeEvidence(p,alias=null){
 const c=sourceCollection(p),pos=sourcePosition(p,alias);
 if(c==='vuk')return gpBooks[pos.volume+':'+pos.year]||null;
 if(c==='vuk-tales')return gpHistoricalTales[p.edition_year]||null;
 return null;
}
function gpRecorded(p){
 const m=p.source_metadata||{},raw=String(m['Место и време бележења']||m['Време бележења']||'');
 let z=raw.match(/^\s*(\d{1,2})\s*\.\s*(\d{1,2})\.?\s*((?:18|19|20)\d{2})\.?\s*/u);
 if(z){let [,d,mm,y]=z,q=new Date(Date.UTC(+y,+mm-1,+d));if(q.getUTCDate()===+d&&q.getUTCMonth()===+mm-1)return {date:y+'-'+mm.padStart(2,'0')+'-'+d.padStart(2,'0'),place:raw.slice(z[0].length).replace(/^(?:године,?\s*|[-–,]\s*)/u,'').trim()||null}}
 z=raw.match(/^\s*[Аа]вгуста\s+((?:18|19|20)\d{2})\.\s*(.*)$/u);if(z)return {date:z[1]+'-08',place:z[2].replace(/^године,?\s*/u,'').trim()||null};
 z=raw.match(/^\s*(\d{1,2})\.\s*октобар\s+((?:18|19|20)\d{2})\.\s*(.*)$/u);if(z&&+z[1]>=1&&+z[1]<=31)return {date:z[2]+'-10-'+z[1].padStart(2,'0'),place:z[3].trim()||null};
 let place=m['Место бележења']||m['Место']||null;
 if(!place&&raw&&sourceCollection(p)==='zlatanovic'&&!/\d/.test(raw))place=raw;
 if(!place&&sourceCollection(p)==='sanu')place=raw.match(/(?:на\s+)?градилишт[уеe]\s+ауто[-– ]?пута.*$/iu)?.[0]||null;
 const note=String(m['Напомена о бележењу']||''),years=[...new Set(note.match(/\b(?:18|19|20)\d{2}\b/g)||[])];
 return {date:years.length===1&&/(?:записао|записала|писао|писала|записив|записа|казивао|казивала)/iu.test(note)?years[0]:null,place}
}
function gpEvidence(p,alias,pos,n,info){
 const c=sourceCollection(p),m=p.source_metadata||{},book=gpVolumeEvidence(p,alias),wiki=/wikisource\.org/i.test(p.source_url||''),r=gpRecorded(p),loc=value=>value?(en()?translit(value):sr(value)):null;
 let e={sourceWorkTitle:alias?.title_sr||(p.title_kind==='incipit'?null:p.title_sr),collection:c==='sanu'?t('Фолклорна збирка Етнографског института САНУ','Institute of Ethnography SASA folklore collection'):p.edition||null,volume:['sanu','vila','zlatanovic'].includes(c)?null:pos.volume??null,unitNumber:n??null};
 if(alias){info[t('Обухват везе до факсимила','Facsimile link scope')]=t('Засебан потврђени изворни положај.','Separate verified source position.');return e}
 if(book&&c==='vuk'){e.publicationPlace=loc(book[1]);e.printer=loc(book[2]);e.printEditor=loc(book[3]);}
 if(book)info[t('Обухват везе до факсимила','Facsimile link scope')]=gpSpecificFacsimile(p)?t('Снимак конкретног записа. Цела књига: ','Item-specific image. Complete volume: ')+book[0]:c==='vuk-tales'?t('Историјско издање за поређење; није штампани предложак електронског преписа из 1988.','Historical edition for comparison; not the 1988 printed base of the electronic transcription.'):t('Снимак целе књиге; конкретна страна није независно проверена.','Complete-volume scan; the specific item page has not been independently verified.');
 e.recordingDate=r.date;e.recordingLocation=loc(r.place);
 e.collector=loc(m['Сакупљач']||p.collector_person_sr||(['vuk','vuk-tales'].includes(c)?'Вук Стефановић Караџић':!['vila','sanu'].includes(c)?p.collector_sr:null));
 e.recorder=loc(m['Записивач']||m['записивач']||m['казивач и записивач']||m['Забележио']);
 e.performer=loc(m['Казивач']||m['казивач']||m['Казивач према извору']||m['казивач и записивач']);
 if(!e.performer&&['vuk','vuk-tales'].includes(c)){let people=singerFor(p).map(a=>singerData.singers?.find(s=>s.id===a.singer_id)).filter(Boolean);if(people.length)e.performer=people.map(s=>en()?s.name_en:sr(s.name_sr)).join('; ')}
 if(c==='sanu'){
  e.publisher=t('Етнографски институт САНУ','Institute of Ethnography SASA');e.publicationPlace=t('Београд','Belgrade');e.editor=t('Ђорђина Трубарац Матић','Đorđina Trubarac Matić');
  e.editionTitle=t('Дигитална база фолклорне збирке Етнографског института САНУ, 2022–, ISSN 2956-0632','Institute of Ethnography SASA Folklore Digital Database, 2022–, ISSN 2956-0632');e.sourceTitle=e.editionTitle;
  let id=String(p.source_url||'').match(/[?&]mysqlid=(\d+)/)?.[1];if(id)info[t('Идентификатор дигиталне јединице (mysqlid)','Digital record identifier (mysqlid)')]=id;
  if(p.archive_number!=null||p.source_number!=null)e.unitNumber=String(p.archive_number??p.source_number)+(p.archive_number_ambiguous?' · '+t('број није јединствен','non-unique archive number'):'');
  if(!r.date&&m['Место и време бележења'])info[t('Датум није безбедно нормализовати; изворни запис','Date cannot safely be normalized; source wording')]=m['Место и време бележења'];
 }
 if(c==='vuk-tales'&&/rastko\.rs/i.test(p.source_url||'')){
  e.editionTitle=t('Сабрана дела Вука Караџића, књ. III: Српске народне приповијетке, Просвета, Београд, 1988; прир. Мирослав Пантић','Collected Works of Vuk Karadžić, vol. III: Serbian Folk Tales, Prosveta, Belgrade, 1988; ed. Miroslav Pantić');e.sourceTitle=e.editionTitle;e.editionYear=1988;e.publisher='Просвета / Prosveta';e.publicationPlace=t('Београд','Belgrade');e.printEditor=t('Мирослав Пантић','Miroslav Pantić');e.editor=t('Зоран Стефановић','Zoran Stefanović');e.versionDate='2001-04-11';e.unitNumber=p.number??null;
  info[t('Извор података о штампаном предлошку и електронској редакцији','Printed base and electronic-edition credit source')]='https://www.rastko.rs/knjizevnost/usmena/vkaradzic-price/index_c.html';
  info[t('Дигитализација','Digitization')]=t('Ненад Петровић','Nenad Petrović');info[t('Коректура електронског преписа','Electronic-transcription proofreaders')]=t('Ненад Петровић и Саша Шекарић','Nenad Petrović and Saša Šekarić');info[t('Интернет издање','Internet edition')]='2001-04-11';info[t('Историјско издање','Historical edition')]=p.edition||String(p.edition_year);
  if(book)info[t('Сигнатура историјског издања у БМС (не штампани предложак преписа)','BMS shelfmark of historical edition (not the transcription’s printed base)')]=book[1]+' · COBISS '+book[2];
  if(p.edition_year===1870)info[t('Импресум историјског издања из 1870.','Historical 1870 imprint')]=t('Беч, Ана — удова В. С. Караџића; друго умножено издање.','Vienna, Ana — widow of V. S. Karadžić; second reissued edition.')+' · https://www.rastko.rs/knjizevnost/vuk/vkaradzic-price_3.html';
 }
 if(c==='vuk'&&wiki&&((p.volume===3&&p.edition_year===1846)||(p.volume===4&&p.edition_year===1862))){
  let y=p.volume===3?1988:1986;e.editionTitle=t('Сабрана дела Вука Караџића, Српске народне пјесме, књ. '+p.volume+', Просвета, Београд, '+y+' (према заглављу индекса Викизворника)','Collected Works of Vuk Karadžić, Serbian Folk Songs, vol. '+p.volume+', Prosveta, Belgrade, '+y+' (as stated by the Wikisource index)');e.sourceTitle=e.editionTitle;e.editionYear=y;e.publisher='Просвета / Prosveta';e.publicationPlace=t('Београд','Belgrade');e.printer=null;info[t('Историјско издање (непосредни штампани предложак није доказан)','Historical publication (direct printed base is not established)')]=p.edition;info[t('Извор податка о издању','Edition statement source')]=p.volume_url;
  if(book)info[t('Обухват везе до факсимила','Facsimile link scope')]=t('Снимак историјског издања; није доказ да је текст преписан из њега.','Historical edition scan; not proof of direct transcription from it.');
 }
 if(c==='vuk'&&p.volume===5&&p.edition_year===1896){
  e.sourceTitle=t('Викизворник, књ. V (заглавље 1896; државно издање у библиотечком каталогу: 1898; непосредни штампани предложак није доказан)','Wikisource, vol. V (heading: 1896; state edition in library catalogue: 1898; immediate printed base not established)');
  e.editionTitle=null;e.editionYear=null;e.publicationPlace=null;e.printer=null;e.printEditor=null;info[t('Историјско издање за поређење (не утврђени предложак)','Historical edition for comparison (not established as printed base)')]=t('Српске народне пјесме, књ. V, Биоград, Државна штампарија Краљевине Србије, 1898; прир. Љубомир Стојановић.','Serbian Folk Songs, vol. V, Biograd, State Printing House of the Kingdom of Serbia, 1898; ed. Ljubomir Stojanović.');
  info[t('Обухват везе до факсимила','Facsimile link scope')]=t('Државно издање из 1898. за поређење; заглавље индекса Викизворника наводи 1896.','The 1898 state edition is provided for comparison; the Wikisource index heading gives 1896.');
  info[t('Потврда године државног издања','State edition year verification')]='https://pretraziva.rs/pregled/srpske-narodne-pjesme-5-razlicne-zenske-pjesme';
 }
 if(c==='petranovic'){e.publicationPlace=t('Сарајево','Sarajevo');e.printer=t('Босанско-вилајетска штампарија','Bosnian Vilayet Printing House');}
 if(c==='bogisic'){e.publicationPlace=t('Биоград','Biograd');e.printer=t('Државна штампарија','State Printing House');}
 if(c==='sima'){e.publicationPlace=t('Лајпциг','Leipzig');e.printer=t('Берн. Таухниц јуниор','Bernhard Tauchnitz junior');}
 if(c==='zlatanovic'){e.publicationPlace=t('Лесковац','Leskovac');e.publisher=t('Раднички универзитет „Коста Стаменковић“','Kosta Stamenković Workers’ University');}
 if(c==='vrcevic-tales'){e.publisher=t('Српско учено друштво','Serbian Learned Society');e.printer=t('Државна штампарија','State Printing House');e.publicationPlace=t('Биоград','Biograd');}
 if(c==='vila'&&p.source_bibliography?.includes('1985')){e.printEditor=t('Миодраг Матицки','Miodrag Maticki');e.editionTitle=t('Миодраг Матицки, Народне песме у Вили, 1985. (штампани предложак према библиографији Викизворника)','Miodrag Maticki, Folk Songs in Vila, 1985 (printed base according to Wikisource bibliography)');info[t('Првобитна публикација','Original publication')]=p.edition;}
 if(p.source_edition_year)e.editionYear=p.source_edition_year;
 if(p.id==='vuk-5-655'){e.publicationPlace=t('Беч','Vienna');e.publisher=t('Ана, удова В. С. Караџића','Ana, widow of V. S. Karadžić');}
 if(gpRecovery[p.id])info[t('Документација обнављања изворног текста','Original-text recovery documentation')]='https://github.com/serbian-literature/gens/commit/'+gpRecovery[p.id];
 return e
}

const gpFiltersState={home:{},poems:{},tales:{},search:{}};
const gpLocales=(a,b)=>t(a,b);
const gpStatus=p=>p.source_status==='linked_original'?'external':p.text&&p.txt_path?'local':p.source_url?'external':'bibliographic';
function hashText(s){const e=encodeURIComponent(s),b=[];for(let i=0;i<e.length;i++){if(e[i]==='%'){b.push(parseInt(e.slice(i+1,i+3),16));i+=2}else b.push(e.charCodeAt(i))}const len=b.length*8;b.push(128);while(b.length%64!==56)b.push(0);const hi=Math.floor(len/4294967296),lo=len>>>0;for(let n of [hi,lo])for(let shift of [24,16,8,0])b.push((n>>>shift)&255);const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2],rot=(n,x)=>(n>>>x)|(n<<(32-x)),w=new Uint32Array(64);for(let i=0;i<b.length;i+=64){for(let j=0;j<16;j++)w[j]=((b[i+j*4]<<24)|(b[i+j*4+1]<<16)|(b[i+j*4+2]<<8)|b[i+j*4+3])>>>0;for(let j=16;j<64;j++){let s0=rot(w[j-15],7)^rot(w[j-15],18)^(w[j-15]>>>3),s1=rot(w[j-2],17)^rot(w[j-2],19)^(w[j-2]>>>10);w[j]=(w[j-16]+s0+w[j-7]+s1)>>>0}let [a,c,d,f,g,k,m,o]=H;for(let j=0;j<64;j++){let S1=rot(g,6)^rot(g,11)^rot(g,25),ch=(g&k)^(~g&m),t1=(o+S1+ch+K[j]+w[j])>>>0,S0=rot(a,2)^rot(a,13)^rot(a,22),maj=(a&c)^(a&d)^(c&d),t2=(S0+maj)>>>0;o=m;m=k;k=g;g=(f+t1)>>>0;f=d;d=c;c=a;a=(t1+t2)>>>0}for(let j=0;j<8;j++)H[j]=(H[j]+[a,c,d,f,g,k,m,o][j])>>>0}return H.map(n=>n.toString(16).padStart(8,'0')).join('')}
const gpSnapshot=window.GensPhilologySnapshot||{pMap:{},trMap:{},diplomatic:{},sourceCommit:null};
const gpSnapshotURL=x=>x&&gpSnapshot.sourceCommit?'https://github.com/serbian-literature/gens/blob/'+gpSnapshot.sourceCommit+'/corpus/'+x[0]:null;
function gpVersion(raw,key,isTranslation=false){if(typeof raw!=='string'||!raw)return {};let x=(isTranslation?gpSnapshot.trMap:gpSnapshot.pMap)[key],hash=hashText(raw),versionId='sha256:'+hash;return {versionId,versionURL:x&&x[1]===hash?gpSnapshotURL(x):null,versions:x&&x[1]&&x[1]!==hash?[{versionId:'sha256:'+x[1],url:gpSnapshotURL(x),note:'Initial immutable corpus snapshot; current text differs.'}]:[]}}
const gpComplete=p=>{
 if(gpStatus(p)!=='local')return 'unchecked';
 if(isFragment(p)||p.historical_fragment)return 'fragment';
 if(p.source_collation_method==='chatgpt-visual-facsimile-collation'&&p.source_collation_status==='complete-per-printed-edition'&&p.source_collation_sha256===hashText(p.text))return 'complete';
 const q=p.source_status||'';
 if(/possibly incomplete|incomplete|omitted material/i.test(q))return 'incomplete';
 if(/Complete poem manually collated against printed facsimile|Complete verse transcribed directly from the 1898 printed facsimile|Complete verse transcribed and visually collated|Complete surviving printed verse|full 1226-line original textual witness|Original 1878 edition: verse manually transcribed and visually checked|complete direct reading of 1898 printed facsimile|complete 1866 first-edition printed source|Complete independent numbered 1837 witness/i.test(q))return 'complete';
 return 'unchecked';
};
function gpMethod(p){
 const u=p.source_revision_url||p.source_url||'';
 if(gpStatus(p)!=='local')return null;
 if(p.source_collation_method==='chatgpt-visual-facsimile-collation'&&p.source_collation_status==='complete-per-printed-edition'&&p.source_collation_sha256===hashText(p.text))return gpLocales('Препис сравњен са штампаним извором (ChatGPT).','Transcription visually collated with the printed source (ChatGPT).');
 if(/wikisource\.org/i.test(u))return gpLocales('Електронски препис Викизворника; преузет у GENS.','Wikisource electronic transcription imported into GENS.');
 if(sourceCollection(p)==='sanu'&&p.source_status==='licensed archival transcription')return gpLocales('Лиценцирани електронски архивски препис Етнографског института САНУ.','Licensed electronic archival transcription from the Institute of Ethnography SASA.');
 if(/rastko\.rs/i.test(u))return gpLocales('Електронски препис Пројекта Растко; преузет у GENS.','Project Rastko electronic transcription imported into GENS.');
 if(gpRecovery[p.id])return p.source_status||gpLocales('Препис обновљен према штампаном факсимилу; документовано у Git историји корпуса.','Transcription restored from the printed facsimile; documented in corpus Git history.');
 if(/transcrib|transcrip|reading|collat/i.test(p.source_status||''))return p.source_status;
 return null;
}
const gpLevel=p=>gpStatus(p)==='local'&&gpMethod(p)&&p.source_url?'I':'unknown';
const gpOrth=p=>p.source_orthography||(/normaliz(?:es|ed)|modern Cyrillic/i.test(p.source_status||'')?'modernized':null);
const gpSpecificFacsimile=p=>{
 let v=variantData.verified_positions?.[p.id]||{};
 const urls=[...(Array.isArray(p.scan_page_urls)?p.scan_page_urls:[]),p.scan_pdf_url,p.scan_record_url,v.witness_url,p.source_revision_url,p.source_url].filter(x=>typeof x==='string');
 return urls.find(u=>/digital\.bms\.rs\/.*(?:publications|pageFlip)|archive\.org\/details\/[^/]+\/page\/|archive\.org\/download\/.*\.pdf|books\.google\.com\/books.*(?:pg=|id=)|\.pdf(?:[#?]|$)|\.jpg(?:[#?]|$)/i.test(u))||null
};
const gpFacsimile=p=>gpSpecificFacsimile(p)||gpVolumeEvidence(p)?.[0]||null;
function gpLanguage(p){return p.language_code||p.language_label_sr||(sourceCollection(p)==='vuk'||sourceCollection(p)==='vuk-tales'?'sr':null)}
function gpTrOrigin(r){return r.translation_type==='machine'||/ChatGPT|OpenAI/i.test(r.translator||'')?'machine':r.translation_type==='historical'||r.translator&&r.match_status==='verified'?'human':r.translation_type==='combined'?'mixed':'unknown'}
function gpTranslationComplete(r,p){if(p.source_collation_method==='chatgpt-visual-facsimile-collation'&&gpComplete(p)==='complete'&&r.translation_method==='direct-chatgpt'&&r.human_review===false&&r.translation_status==='complete'&&r.source_sha256===hashText(p.text)&&r.sha256===hashText(r.text))return 'complete';if(r.fragment_as_published||r.historical_fragment||r.complete_printed_fragment)return 'fragment';if(r.translation_status==='abridged'||r.linked_translation_status==='abridged')return 'incomplete';if(/complete.*(?:rendering|translation)|all.*(?:lines|verses)/i.test(r.evidence||'')&&r.match_status==='verified')return 'complete';return 'unchecked'}
const gpShortTranslation=new WeakMap();
function gpTranslationRows(p){
 if(typeof isShortForm==='function'&&isShortForm(p)&&p.text_en){if(!gpShortTranslation.has(p))gpShortTranslation.set(p,[{id:p.id,translation_id:"existing-en",title_en:p.title_en,translator:p.translator||"ChatGPT",translation_type:"machine",translation_status:p.translation_status||"complete",text:p.text_en,source_sha256:p.source_sha256,source_url:p.source_url}]);return gpShortTranslation.get(p)}
 const a=p.category==='tale'?(taleAllTrById.get(p.id)||[]):(allTrById.get(p.id)||[]);
 if(p.linked_translation_en)return [...a,{id:p.id,translation_id:'abridged',title_en:p.linked_title_en,translator:p.linked_translation_credit,translation_type:'machine',translation_status:'abridged',text:p.linked_translation_en,edition:gpLocales('Скраћени енглески превод','Abridged English translation'),source_url:p.source_url}];
 return a
}
function gpTranslationRecord(p,r,i){
 const code=r.translation_id||r.path||r.txt_path||('translation-'+i);
 const id='gens:'+p.id+':translation:'+code;
 const sourceHash=/^[0-9a-f]{64}$/i.test(r.source_sha256||'')?'sha256:'+r.source_sha256:null;
 const origin=gpTrOrigin(r);
 const info={};
 if(r.evidence)info[gpLocales('Доказ везе са изворником','Evidence of the match')]=r.evidence;
 if(r.translation_note_sr||r.translation_note_en)info[gpLocales('Напомена о преводу','Translation note')]=t(r.translation_note_sr||r.translation_note_en,r.translation_note_en||r.translation_note_sr);
 if(r.translation_alignment)info[gpLocales('Начин повезивања','Alignment method')]=r.translation_alignment;
 if(r.sha256)info[gpLocales('Забележени хеш превода (постојећи метаподатак)','Previously recorded translation hash')]=r.sha256;
 if(r.source_sha256)info[gpLocales('Забележени хеш предлошка (постојећи метаподатак)','Previously recorded source hash')]=r.source_sha256;
 if(sourceHash&&gpStatus(p)==='local'&&sourceHash!=='sha256:'+hashText(p.text))info[gpLocales('Поновна провера превода','Translation recheck')]=gpLocales('Забележени хеш предлошка разликује се од садашњег преписа. Потребна је поновна провера везе.','The recorded source hash differs from the current transcription. The association needs to be rechecked.');
 if(!sourceHash)info[gpLocales('Верзија предлошка','Source version')]=gpLocales('Није документована тачна дигитална верзија предлошка.','The exact digital source version is not documented.');
 if(r.fragment_as_published)info[gpLocales('Обухват','Scope')]=gpLocales('Одломак како је објављен у издању.','Fragment as published in the edition.');
 return {...gpVersion(r.text,p.id+':'+String(code),true),section:'GENS',recordId:id,translationId:id,workId:'gens:'+canonicalId(p),sourceId:id+':source',textId:id+':text',title:r.title_en||p.title_sr,author:r.translator?(r.translator+' ('+gpLocales('преводилац / систем','translator / system')+')'):null,translator:r.translator||null,sourceTitle:r.edition||null,editionTitle:origin==='human'?r.edition||null:null,sourceType:origin==='human'?gpLocales('Историјски превод, електронски препис','Historical translation, electronic transcription'):origin==='machine'?gpLocales('Машински превод дигиталног текста','Machine translation of digital text'):null,sourceURL:r.source_url||null,sourceVersionId:sourceHash,needsRecheck:!!(sourceHash&&gpStatus(p)==='local'&&sourceHash!=='sha256:'+hashText(p.text)),sourceLanguage:gpLanguage(p),targetLanguage:'en',language:'en',script:'Latn',editionYear:r.year||null,sourceRights:r.license||null,status:'local',level:origin!=='unknown'&&r.text&&r.source_url?'I':'unknown',method:origin==='machine'?gpLocales('Машински превод; тачан систем је наведен ако је документован.','Machine translation; the system is stated if documented.'):origin==='human'?gpLocales('Електронски препис историјског енглеског превода.','Electronic transcription of a historical English translation.'):null,translationOrigin:origin,reviewStatus:'unknown',completeness:gpTranslationComplete(r,p),coverage:gpTranslationComplete(r,p)!=='unchecked'?(r.evidence||r.translation_note_en||r.translation_status||gpLocales('Одломак према издању','Fragment per edition')):null,orthography:null,sourceData:info,text:r.text||null,verification:[]}
}
function gpTranslationState(p){
 if(p.linked_translation_en||p.linked_translation_status==='abridged')return 'abridged';
 const a=gpTranslationRows(p);if(!a.length)return 'none';
 if(a.some(r=>gpTrOrigin(r)==='machine')&&a.some(r=>gpTrOrigin(r)==='human'))return 'both';
 if(a.some(r=>gpTrOrigin(r)==='machine'))return 'machine';
 if(a.some(r=>gpTrOrigin(r)==='human'))return 'human';
 return 'unknown';
}
function gpRecord(p,alias=null){
 const pos=sourcePosition(p,alias),details=sourceDetails[p.id]||{},meta=p.source_metadata||{},eng=p.source_metadata_en||{},collection=sourceCollection(p),attr=variantData.attributions?.[p.id];
 const info={};
 for(const [key,val] of Object.entries(meta)){if(val==null||String(val).trim()==='')continue;const labels={'Сакупљач':'Collector','Казивач':'Narrator / performer','казивач':'Narrator','записивач':'Recorder','Записивач':'Recorder','Место и време бележења':'Place and date recorded','Време бележења':'Date recorded','Место бележења':'Place recorded','Напомена о бележењу':'Recording note','Извор података о казивању':'Source for narration metadata','Напомена приређивача':'Editor’s note'};info[en()?(labels[key]||translit(key)):sr(key)]=en()?(eng[key]||val):val}
 if(!alias){const who=witnesses(p).join(', '),site=recordSite(p);if(who)info[gpLocales('Певач или казивач','Performer')]=who;if(site)info[gpLocales('Место и време записа','Recording place and date')]=site;if(p.section)info[gpLocales('Одељак издања','Edition section')]=p.section;}
 if(!alias&&p.detelic_citations?.length){const pages=[...new Map(p.detelic_citations.filter(c=>c.printed_page&&/^https:\/\/dais\.sanu\.ac\.rs\//.test(c.url||'')).map(c=>[c.printed_page,c])).values()].sort((a,b)=>a.printed_page-b.printed_page);const c=p.detelic_source_reference||{};const links=pages.slice(0,12).map(x=>({name:gpLocales('Стр. ','p. ')+x.printed_page,source:x.url}));if(pages.length>12)links.push({name:gpLocales('Сва библиографска позивања (TSV)','All bibliographic references (TSV)'),source:new URL('corpus/detelic-bibliographic-references.tsv',location.href).href});if(links.length)info[p.detelic_citation_status==='printed_reference_verified_but_primary_position_mismatch'?gpLocales('Неусаглашено упућивање у Детелићкином лексикону','Unresolved citation in Detelić’s lexicon'):gpLocales('Епски градови · Мирјана Детелић','Epic Towns · Mirjana Detelić')]=links;if(c.detelic_edition_year)info[gpLocales('Број и издање према Детелић (библиографска веза)','Number and edition according to Detelić (bibliographic link)')]=[c.detelic_volume?gpLocales('Том ','Vol. ')+c.detelic_volume:'',gpLocales('бр. ','no. ')+c.detelic_number,c.detelic_edition_year].filter(Boolean).join(' · ');if(c.facsimile)info[gpLocales('Факсимил потврђеног изворног положаја','Facsimile of verified source position')]=[{name:gpLocales('Стр. ','p. ')+c.facsimile_page,source:c.facsimile}];if(c.numbering_source_url)info[gpLocales('Извор нумерације','Numbering source')]=c.numbering_source_url;if(c.external_scholarly_reader_url&&/^https:\/\//.test(c.external_scholarly_reader_url))info[gpLocales('Научни дигитални запис','Scholarly digital record')]=c.external_scholarly_reader_url;if(p.prior_source_url)info[gpLocales('Претходна веза ка извору','Previous source link')]=p.prior_source_url;}
 if(p.errata_url)info[gpLocales('Штампане исправке','Printed errata')]=p.errata_url;if(p.volume_url)info[gpLocales('Садржај изворне књиге','Contents of original volume')]=p.volume_url;const cycle=cycleFor(p);if(cycle)info[gpLocales('Циклус и извор класификације','Cycle and classification source')]=[{name:cycleName(cycle.cycle)+' · '+t(cycle.subcycle_sr,cycle.subcycle_en),source:cycle.source_url}];
 const collector=collectorPerson(p);
 if(collector&&!alias)info[gpLocales('Сакупљач / приређивач према метаподацима','Collector / editor in catalogued metadata')]=en()?collector.en:collector.sr;
 const singers=!alias?singerFor(p).map(a=>{let s=singerData.singers?.find(x=>x.id===a.singer_id);return s?{name:en()?s.name_en:s.name_sr,source:a.source_reference||a.source_url||null}:null}).filter(Boolean):[];
 if(singers.length)info[gpLocales('Документовани казивачи и певачи','Documented narrators and performers')]=singers;
 if(details.origin&&!alias)info[gpLocales('Податак о пореклу из каталога','Provenance as stated in catalogue')]=details.origin;
 if(p.source_bibliography||details.source_bibliography)info[gpLocales('Библиографски опис из метаподатака','Bibliographic statement in metadata')]=p.source_bibliography||details.source_bibliography;
 if(p.source_status&&p.source_status!=='linked_original')info[gpLocales('Постојећа белешка о поступку (није нова стручна потврда)','Existing process note (not new scholarly approval)')]=en()?p.source_status_en||p.source_status:sr(p.source_status);
 if(p.source_provenance_sr||p.source_provenance_en)info[gpLocales('Порекло преписа','Transcription provenance')]=t(p.source_provenance_sr||p.source_provenance_en,p.source_provenance_en||p.source_provenance_sr);
 if(p.source_credit)info[gpLocales('Атрибуција извора','Source attribution')]=en()?p.source_credit_en||p.source_credit:p.source_credit;
 if(p.source_rights_basis)info[gpLocales('Основа права','Rights basis')]=p.source_rights_basis;
 if(p.source_catalogue_position_basis)info[gpLocales('Основа каталошког броја','Catalogue numbering basis')]=p.source_catalogue_position_basis;
 if(p.verse_sha256)info[gpLocales('Забележени хеш преписа (постојећи метаподатак)','Previously recorded transcription hash')]=p.verse_sha256;
 if(p.sr_original_sha256)info[gpLocales('Забележени хеш дипломатског слоја','Recorded hash of diplomatic layer')]=p.sr_original_sha256;
 if(p.sr_original)info[gpLocales('Дипломатски слој','Diplomatic layer')]=gpLocales('Засебно очуван у изворном запису и доступан за TXT преузимање.','Preserved separately in the original record and available for TXT download.');
 if(p.corpus_note)info[gpLocales('Напомена о корпусу','Corpus note')]=p.corpus_note;
 if(p.printed_number_note_sr)info[gpLocales('Напомена о штампаном броју','Printed numbering note')]=t(p.printed_number_note_sr,p.printed_number_note_en||p.printed_number_note_sr);
 if(p.title_kind==='incipit')info[gpLocales('Наслов','Title')]=gpLocales('Почетни стих уместо засебног изворног наслова.','Incipit in place of a separate source title.');
 if(p.edition_year)info[gpLocales('Година издања у каталогу (не година записивања)','Edition year in the catalogue (not recording year)')]=String(p.edition_year);
 if(p.source_edition_year)info[gpLocales('Година извора','Source year')]=String(p.source_edition_year);
 if(p.catalogue_edition_year)info[gpLocales('Каталошко издање','Catalogue edition')]=String(p.catalogue_edition_year);
 if(p.license_url)info[gpLocales('Веза до лиценце','Licence link')]=p.license_url;
 if(p.source_transcription_license)info[gpLocales('Права на препис','Transcription rights')]=p.source_transcription_license;
 if(alias){info[gpLocales('Одвојени изворни положај','Separate source position')]=gpLocales('Овај положај је потврђен у издању, али нема засебну локалну транскрипцију. На страници се чита повезани запис, чији је картон приказан посебно.','This position is verified in the edition, but no separate local transcription is stored. The related reading on this page has its own card.')}
 const id='gens:'+String(alias?.id||p.id);const status=alias?'external':gpStatus(p);
 const bib=alias?'':p.source_bibliography||details.source_bibliography||p.edition||'';const citedPages=[...new Set([...bib.matchAll(/(?:стр\.|str\.|pp?\.)\s*(\d+(?:\s*[–-]\s*\d+)?)/giu)].map(m=>m[1]))];const page=alias?(alias.printed_pages||alias.printed_page||alias.source_page||null):p.printed_pages||p.printed_page||(p.printed_page_start!=null?String(p.printed_page_start)+(p.printed_page_end!=null&&p.printed_page_end!==p.printed_page_start?'–'+p.printed_page_end:''):null)||p.source_page||(citedPages.length===1?citedPages[0]:null);
 const numbered=[...new Set([...bib.matchAll(/(?:бр\.|[Nn]o\.)\s*(\d+)/giu)].map(m=>m[1]))];
 const sourceNumber=alias?.number??p.printed_number??p.source_number??(pos.verified?pos.number:null)??((p.category==='tale'||['petranovic','bogisic','sima'].includes(collection))?p.number:null)??(numbered.length===1?Number(numbered[0]):null);
 if(sourceNumber!=null)info[gpLocales('Број јединице у извору','Source item number')]=String(sourceNumber);
 else if(p.sequence!=null)info[gpLocales('Редослед у каталогу, не потврђени штампани број','Catalogue order, not verified printed number')]=String(p.sequence);
 if(pos.volume!=null)info[gpLocales('Књига / том','Volume')]=String(pos.volume);
 const revision=p.source_revision_url&&/oldid=|Special:PermanentLink/i.test(p.source_revision_url)?p.source_revision_url:null;
 const inst=/digital\.bms\.rs/.test(p.source_url||'')?'Библиотека Матице српске':collection==='sanu'?'Етнографски институт САНУ':/wikisource\.org/.test(p.source_url||'')?'Викизворник':/rastko\.rs/.test(p.source_url||'')?'Пројекат Растко':/archive\.org/.test(p.source_url||'')?'Internet Archive':null;
 const edition=alias?gpLocales('Потврђени положај у издању','Verified edition position')+' · '+String(alias.edition_year||'')+' · '+gpLocales('том','volume')+' '+String(alias.volume||''):(collection==='vila'?(p.source_bibliography||sourceEditionLabel(p)):sourceEditionLabel(p)||p.edition);
 const lang=gpLanguage(p);const statusNote=p.source_status||'';const printedReview=p.source_collation_method==='chatgpt-visual-facsimile-collation'&&gpComplete(p)==='complete'?gpLocales(p.source_collation_scope_sr,p.source_collation_scope_en):/collat|visually checked|checked against numbered poem headings/i.test(statusNote)?statusNote:(p.source_provenance_sr||p.source_provenance_en)&&/not collated|није сравњен/i.test((p.source_provenance_en||'')+' '+(p.source_provenance_sr||''))?gpLocales('Није сравњено са факсимилом (према постојећим метаподацима).','Not collated against the facsimile (existing metadata).'):null;const sourceType=alias?gpLocales('Штампани извор, спољни снимак','Printed source, external facsimile'):collection==='sanu'?gpLocales('Електронски архивски запис','Electronic archival record'):/wikisource\.org|rastko\.rs/i.test(p.source_url||'')?gpLocales('Електронски препис','Electronic transcription'):gpFacsimile(p)?gpLocales('Штампано издање са везом до снимка','Printed edition with facsimile link'):null;const accessed=bib.match(/(?:Приступ|Accessed)\s*:\s*(\d{1,2}\.\s*\d{1,2}\.\s*\d{4}\.?)/i)?.[1]||null;
 const ev=gpEvidence(p,alias,pos,sourceNumber,info);
 const srcTitle=alias?.title_sr||p.title_sr,author=en()?(attr?.name_en||p.identified_text_author):(attr?.name_sr||p.identified_text_author_sr||p.identified_text_author);
 return {...(status==='local'?gpVersion(p.text,p.id):{}),section:'GENS',recordId:id,workId:'gens:'+canonicalId(p),sourceId:id+':source',textId:status==='local'?id+':text':null,title:srcTitle,author:author||null,sourceTitle:edition||null,editionTitle:alias?edition:(collection==='sanu'?null:(p.source_bibliography||details.source_bibliography||sourceEditionLabel(p)||null)),sourceType,sourceCollation:alias?null:printedReview,accessed:alias?null:accessed,sourceURL:alias?.source_url||p.source_url||null,sourceRevision:alias?null:revision,facsimileURL:alias?.source_url||gpFacsimile(p),sourcePage:Array.isArray(page)?page.join(', '):(page||null),editionYear:alias?.edition_year||(collection==='vila'&&/1985/.test(p.source_bibliography||'')?1985:(pos.year||null)),originatingDate:null,firstPublicationDate:null,sourceInstitution:inst,signature:null,sourceRights:p.license||p.source_transcription_license||(/wikisource\.org/.test(p.source_url||'')?'CC BY-SA (Wikisource text contributions)':null),status,completeness:alias?'unchecked':gpComplete(p),level:alias?'unknown':gpLevel(p),method:alias?null:gpMethod(p),coverage:!alias&&gpComplete(p)!=='unchecked'?(p.source_collation_method==='chatgpt-visual-facsimile-collation'?gpLocales(p.source_collation_scope_sr,p.source_collation_scope_en):statusNote)||gpLocales('Одломак како је објављен у изворној збирци','Fragment as published in source collection'):null,gaps:!alias&&gpComplete(p)==='fragment'?statusNote||gpLocales('Одломак у изворном издању; није реконструисан.','Fragment in original edition; not reconstructed.'):null,treatment:alias?null:gpOrth(p)?statusNote:null,script:!alias&&status==='local'&&p.text?(/\p{Script=Cyrillic}/u.test(p.text)?'Cyrl':/\p{Script=Latin}/u.test(p.text)?'Latn':null):null,language:lang,orthography:alias?null:gpOrth(p),editor:!alias&&/wikisource\.org/.test(p.source_url||'')?gpLocales('Сарадници Викизворника (изворни електронски препис)','Wikisource contributors (source transcription)'):null,sourceData:info,verification:[],...ev,text:status==='local'?p.text:null,translations:alias?[]:gpTranslationRows(p).map((r,i)=>gpTranslationRecord(p,r,i))}
}
function gpPermalink(p,line,alias=null,translationIndex=null){return new URL('#'+(p.category==='tale'?'pripovetka':typeof isShortForm==='function'&&isShortForm(p)?'kratka-forma':'delo')+'/'+encodeURIComponent(alias?.id||p.id)+(line!=null?'/'+encodeURIComponent(line):translationIndex!=null?'/0':'')+(translationIndex!=null?'/en/'+translationIndex:''),location.href).href}
function gpMount(p,line,selected=null,mode='sr',alias=null){
 if(!window.Philology||!p)return;
 const title=main.querySelector('.reader-header h2')||main.querySelector('.reader-header h1');if(!title)return;
 const shell=document.createElement('div');shell.className='gens-philology-reader';title.insertAdjacentElement('afterend',shell);
 const anchorNumber=node=>{const el=node?.closest?.('.vline,.tale-prose p');const m=el?.id?.match(/(\d+)$/);return m?Number(m[1]):(line?Number(line):null)};const create=(record,view,translationId,permalink)=>{const n=document.createElement('div');shell.append(n);window.Philology.mount(n,record,{lang:state.lang,view,translationId,anchor:node=>{const num=anchorNumber(node);return num?(p.category==='tale'?t('Пасус','Paragraph'):t('Стих','Line'))+' '+num:''},permalink})};
 const r=gpRecord(p);
 if(alias)create(gpRecord(p,alias),'original',undefined,node=>gpPermalink(p,anchorNumber(node),alias));
 if(mode!=='en'||!selected||gpStatus(p)==='external')create(r,'original',undefined,node=>gpPermalink(p,anchorNumber(node)));
 if(selected){const arr=gpTranslationRows(p),i=arr.indexOf(selected);const chosen=i<0?(selected.translation_id==='abridged'?r.translations.at(-1):null):r.translations[i];if(chosen)create(r,'translation',chosen.translationId,node=>gpPermalink(p,anchorNumber(node),alias,Math.max(0,i)))}
 const linked=(variantData.verified_duplicate_positions||[]).filter(q=>q.variant_id===p.id&&q.alias_only&&q.id!==alias?.id);if(linked.length){let d=document.createElement('div');d.className='gens-philology-versions';d.textContent=t('Други потврђени изворни положаји (засебни картони): ','Other verified source positions (separate cards): ');for(const q of linked){const a=document.createElement('a');a.href='#delo/'+encodeURIComponent(q.id);a.textContent=sourceLabel(p,q)+' ↗';d.append(a,document.createTextNode(' · '))}shell.append(d)}
}
function gpFilterUI(scope){
 const st=gpFiltersState[scope];const opts=[['level','Степен провере','Reliability',[['I','I — Дигитализован текст','I — Digitized text'],['unknown','Неутврђен статус','Undetermined'],['external','Само спољни извор','External source only'],['bibliographic','Само библиографски запис','Bibliographic record only']]],['completeness','Потпуност','Completeness',[['complete','Целовит према издању','Complete per edition'],['incomplete','Непотпун','Incomplete'],['fragment','Одломак / фрагмент','Excerpt / fragment'],['unchecked','Није проверена','Unchecked']]],['facsimile','Снимак','Facsimile',[['yes','Са везом до снимка','Image link available'],['no','Без утврђене везе','No identified image link']]],['ortho','Правопис','Orthography',[['modernized','Модернизован','Modernized'],['unknown','Није утврђено','Undetermined']]],['translation','Превод','Translation',[['machine','Машински','Machine'],['human','Људски','Human'],['both','Обе врсте','Both types'],['abridged','Скраћени','Abridged'],['none','Нема превода','Unavailable'],['unknown','Порекло неутврђено','Origin undetermined']]]];
 return '<div class="gens-philology-filters" aria-label="'+esc(t('Филолошки филтери','Philological filters'))+'">'+opts.map(([key,s,e,values])=>'<label>'+t(s,e)+'<select data-gp-filter="'+key+'" data-gp-scope="'+scope+'"><option value="">'+t('Све','All')+'</option>'+values.map(([v,c,d])=>'<option value="'+v+'" '+(st[key]===v?'selected':'')+'>'+t(c,d)+'</option>').join('')+'</select></label>').join('')+'</div>'
}
function gpBind(scope,draw){main.querySelectorAll('[data-gp-scope="'+scope+'"]').forEach(el=>el.onchange=()=>{gpFiltersState[scope][el.dataset.gpFilter]=el.value;draw()})}
function gpMatches(p,scope){const s=gpFiltersState[scope],availability=gpStatus(p),grade=availability==='local'?gpLevel(p):availability,translation=gpTranslationState(p);return (!s.level||s.level===grade)&&(!s.completeness||s.completeness===gpComplete(p))&&(!s.facsimile||s.facsimile===(gpFacsimile(p)?'yes':'no'))&&(!s.ortho||s.ortho===(gpOrth(p)||'unknown'))&&(!s.translation||s.translation===translation||translation==='both'&&['machine','human'].includes(s.translation))}
function gpCardTag(p){const availability=gpStatus(p),g=availability==='external'?t('Само спољни извор','External source only'):availability==='bibliographic'?t('Само библиографски запис','Bibliographic record only'):gpLevel(p)==='I'?t('I — Дигитализован текст','I — Digitized text'):t('Статус провере није утврђен','Review status undetermined'),c={complete:t('Целовит према издању','Complete per edition'),fragment:t('Одломак','Fragment'),incomplete:t('Непотпун','Incomplete'),unchecked:t('Потпуност није проверена','Completeness unchecked')}[gpComplete(p)];return '<div class="gens-philology-tags"><span>'+esc(g)+'</span><span>'+esc(c)+'</span>'+(gpFacsimile(p)?'<span>'+t('Снимак','Facsimile')+'</span>':'')+'</div>'}

const gpUseLat=()=>state.gpTranslit??state.lang==='sr-Latn';
function gpScriptToggle(p){return /[А-Яа-яЉЊЋЂЏљњћђџ]/u.test(p.text||'')&&!(sourceCollection(p)==='sanu'&&p.language_code!=='SH')?'<button id="gens-script-view" type="button" aria-pressed="'+gpUseLat()+'">'+(gpUseLat()?t('Изворно писмо','Original script'):t('Латинична транслитерација','Latin-script transliteration'))+'</button>':''}
function gpBindScript(draw){const b=main.querySelector('#gens-script-view');if(b)b.onclick=()=>{state.gpTranslit=!gpUseLat();draw()}}
