import pathlib,json,hashlib,zipfile
root=pathlib.Path(__file__).resolve().parents[1]
corpus=root/'corpus'
shards=json.loads((corpus/'poem-shards.json').read_text())
poems=[p for fn in shards for p in json.loads((corpus/fn).read_text())]
source={p['id']:p for p in poems};existing=json.loads((corpus/'translations.json').read_text());seen={p['id'] for p in existing};added=[];rejected=[]
for file in sorted((root.parent/'machine-stage').glob('*batch*.json')):
 try:rows=json.loads(file.read_text())
 except Exception as e:rejected.append([file.name,str(e)]);continue
 if not isinstance(rows,list):continue
 for r in rows:
  i=r.get('id')
  if r.get('complete') is False or r.get('translation_status')=='abridged':continue
  if i in seen and not any(w.get('id')==i and w.get('translation_type')=='machine' for w in existing):continue
  p=source.get(i)
  if p and p.get('source_status')=='linked_original':continue
  if not p or not r.get('text','').strip() or not r.get('title_en','').strip() or r.get('source_sha256')!=hashlib.sha256(p['text'].encode()).hexdigest():
   rejected.append([file.name,i,'missing or mismatched source']);continue
  r['translator']='ChatGPT';r['translation_type']='machine';r['edition']='English machine translation for GENS';r['year']=2026;r['path']='en/machine-'+i+'.txt';r['category']=p['category'];r['source_url']=p['source_revision_url'];r['sha256']=hashlib.sha256(r['text'].encode()).hexdigest();r['fragment_as_published']=i in json.loads((corpus/'manifest.json').read_text()).get('fragments_as_published',[])
  if i in seen:
   for ix,w in enumerate(existing):
    if w.get('id')==i and w.get('translation_type')=='machine':existing[ix]=r;break
  else:added.append(r);seen.add(i)
tr=existing+added
(corpus/'translations.json').write_text(json.dumps(tr,ensure_ascii=False,separators=(',',':'))+'\n')
with zipfile.ZipFile(corpus/'gens-tekstovi.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for p in poems:
  if p.get('txt_path'):z.writestr(p['txt_path'],p['text'])
  if p.get('linked_translation_en'):z.writestr('en/abridged-'+p['id']+'.txt',p['linked_translation_en'])
 for r in tr:
  if r.get('path'):z.writestr(r['path'],r['text'])
 z.writestr('IZVORI.json',json.dumps([{k:v for k,v in p.items() if k!='text'} for p in poems],ensure_ascii=False,separators=(',',':')))
 z.writestr('TRANSLATIONS.json',json.dumps([{k:v for k,v in r.items() if k!='text'} for r in tr],ensure_ascii=False,separators=(',',':')))
with zipfile.ZipFile(corpus/'gens-tekstovi.zip') as z:assert z.testzip() is None
print(json.dumps({'poems':len(poems),'new_machine':len(added),'total_translated':len(seen),'renderings':len(tr),'rejected':rejected},ensure_ascii=False))
