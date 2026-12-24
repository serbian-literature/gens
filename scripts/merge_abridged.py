import json,pathlib,hashlib
root=pathlib.Path(__file__).resolve().parents[1]/'corpus'
master={x['id']:x for x in json.load(open(root/'poems.json'))}
partial={}
for f in (root.parent.parent/'machine-stage').glob('*abridged*.json'):
 for x in json.load(open(f)):
  assert x['source_sha256']==hashlib.sha256(master[x['id']]['text'].encode()).hexdigest() and x.get('complete') is False and '[Passage omitted]' in x['text']
  partial[x['id']]=x
ids=set(partial)
changed=[]
for fn in json.loads((root/'poem-shards.json').read_text()):
 f=root/fn;a=json.loads(f.read_text());dirty=False
 for p in a:
  if p['id'] not in ids:continue
  x=partial[p['id']]
  if p.get('linked_summary_sr') is None:
   sr='Песма из Вукове збирке. Изворни текст је доступан преко наведеног дигиталног издања.'
   en='A poem from Vuk’s collection. Its original text is available in the linked digital edition.'
   p.update({'text':sr,'linked_summary_sr':sr,'linked_summary_en':en,'linked_title_en':x['title_en'],'source_status':'linked_original','notes':[],'txt_path':None,'lines':None})
   p.pop('verse_sha256',None)
  p.update({'linked_translation_en':x['text'],'linked_translation_status':'abridged','linked_translation_credit':'ChatGPT','translation_status':'abridged_only'})
  dirty=True
 if dirty:f.write_text(json.dumps(a,ensure_ascii=False,separators=(',',':'))+'\n');changed.append(str(f))
ent=root/'entities.json';a=json.loads(ent.read_text())
for e in a:
 e['occurrences']=[o for o in e['occurrences'] if o.get('id') not in ids]
 e['poems']=len(e['occurrences']) if isinstance(e['poems'],int) else [j for j in e['poems'] if j not in ids]
ent.write_text(json.dumps([e for e in a if e['occurrences']],ensure_ascii=False,separators=(',',':'))+'\n')
p=root/'manifest.json';m=json.loads(p.read_text());m['linked_originals']=sorted(set(m.get('linked_originals',[]))|ids);m['abridged_translations']=sorted(ids);p.write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n')
print('changed',changed,'linked',len(m['linked_originals']),'partial',len(ids),sorted(ids))
