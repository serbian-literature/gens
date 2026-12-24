import json,pathlib,hashlib,zipfile,re,unicodedata
root=pathlib.Path(__file__).resolve().parents[1]; c=root/'corpus'; s=root.parent/'recovery-stage'
load=lambda f:json.loads(f.read_text())
def dump(path,obj):path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
sha=lambda t: hashlib.sha256(t.encode()).hexdigest()
norm=lambda t: re.sub(r'\W+','',unicodedata.normalize('NFC',t).casefold())
shards=load(c/'poem-shards.json')
base=[p for f in shards if f!='poems-recovery-01.json' for p in load(c/f)]
ids={p['id'] for p in base}
seen={norm(p['text']):p['id'] for p in base}
recover=[]; trans=[]; details={}; rejected=[]; fragments=[]
p5=load(s/'vol5/poems.json');t5={r['id']:r for r in load(s/'vol5/translations.json')}
if (s/'vol5-next/poems.json').exists():
 p5+=load(s/'vol5-next/poems.json');t5.update({r['id']:r for r in load(s/'vol5-next/translations.json')})
volurls={p['volume']:p['volume_url'] for p in base}
for file in sorted((s/'vol1').glob('recovery-batch*.json')):
 for r in load(file):
  p={k:v for k,v in r.items() if k not in ('text_sr','text_en','title_en','translator','translation_type','source_sha256','transcription_status','pdf_pages')}
  p.update(text=r['text_sr'],lines=sum(bool(l.strip()) for l in r['text_sr'].splitlines()),source_revision_url=r['scan_page_urls'][0],source_exists=True,volume_url=volurls[1],txt_path='sr/'+r['id']+'.txt',translation_status='complete')
  notes=[{**n,'text':n['text_en']} for n in p['notes'] if n.get('text_en')]
  tr={'id':r['id'],'title_en':r['title_en'],'title_sr':r['title_sr'],'text':r['text_en'],'source_sha256':r['source_sha256'],'notes':notes}
  recover.append(p);trans.append(tr)
recover.extend(p5);trans.extend(t5[i['id']] for i in p5)
accepted=[];translations=[]
for p,r in zip(recover,trans):
 i=p['id'];assert i==r['id']
 if i in ids or norm(p['text']) in seen:
  rejected.append([i,'already represented',seen.get(norm(p['text']))]);continue
 assert sha(p['text'])==r['source_sha256']==p['verse_sha256'],i
 assert len([q for q in p['text'].splitlines() if q.strip()])==len([q for q in r['text'].splitlines() if q.strip()]),i
 ids.add(i);seen[norm(p['text'])]=i
 isfrag=bool(p.get('fragment_as_published')) or 'fragment' in p.get('source_status','').lower() and p['lines']<=3
 if isfrag:fragments.append(i)
 r.update(translator='ChatGPT',translation_type='machine',translation_status='complete',edition='English machine translation for GENS',year=2026,path='en/machine-'+i+'.txt',category=p['category'],source_url=p['source_revision_url'],sha256=sha(r['text']),fragment_as_published=isfrag,words=len(r['text'].split()),line_count=len([l for l in r['text'].splitlines() if l.strip()]))
 accepted.append(p);translations.append(r)
 details[i]={'origin':p.get('origin',''),'source_bibliography':p['source_bibliography'],'other_catalogue_positions':[],'edition_positions_unverified':[]}
dump(c/'poems-recovery-01.json',accepted);dump(c/'translations-recovery-01.json',translations);dump(c/'source-details-recovery-01.json',details)
if 'poems-recovery-01.json' not in shards:shards.append('poems-recovery-01.json')
dump(c/'poem-shards.json',shards)
m=load(c/'manifest.json');allp=base+accepted;m['total']=len(allp);m['counts']={k:sum(p['category']==k for p in allp) for k in ('lyric','epic')};m['verses']=sum(p.get('lines') or 0 for p in allp);m['by_volume']={str(i):sum(p['volume']==i for p in allp) for i in range(1,10)}
m['recovered_print_records']=len(accepted);m['completeness']='Initial Wikisource corpus expanded with complete poems transcribed directly from the 1891 and 1898 printed facsimiles; missing or conflicting source positions continue to be documented. No poem counted without actual verse.'
m['fragments_as_published']=sorted(set(m['fragments_as_published']+fragments));dump(c/'manifest.json',m)
# Preserve existing evaluated occurrences; extend only for recovered texts.
entities=load(c/'entities.json');lex={x['id']:x for x in load(c/'entity-lexicon.json')}
for e in entities:
 a=lex.get(e['id'],{}).get('aliases',e.get('aliases',[]))
 if not a:continue
 rx=re.compile(r'(?<!\w)(?:'+'|'.join(re.escape(b) for b in sorted(a,key=len,reverse=True))+r')(?!\w)',re.I)
 e['occurrences']=[o for o in e['occurrences'] if o['id'] not in details]
 for p in accepted:
  title=bool(rx.search(p['title_sr']));lines=[(i+1,l) for i,l in enumerate(p['text'].strip('\n').split('\n')) if rx.search(l)]
  if lines or title:e['occurrences'].append({'id':p['id'],'count':len(lines),'line':lines[0][0] if lines else None,'quote':lines[0][1] if lines else p['title_sr'],'title_match':title})
 e['poems']=len(e['occurrences'])
dump(c/'entities.json',entities)
with zipfile.ZipFile(c/'gens-dopuna-01.zip','w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for p,r in zip(accepted,translations):z.writestr(p['txt_path'],p['text']);z.writestr(r['path'],r['text'])
 z.writestr('IZVORI.json',json.dumps([{k:v for k,v in p.items() if k!='text'} for p in accepted],ensure_ascii=False))
 z.writestr('TRANSLATIONS.json',json.dumps([{k:v for k,v in r.items() if k!='text'} for r in translations],ensure_ascii=False))
with zipfile.ZipFile(c/'gens-dopuna-01.zip') as z:assert z.testzip() is None
print('accepted',len(accepted),'rejected',rejected,'fragments',fragments,'counts',m['counts'])
