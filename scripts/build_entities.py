import json,re,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
poems=json.loads((root/'corpus/poems.json').read_text())
entities=json.loads((root/'corpus/entity-lexicon.json').read_text())
out=[]
for e in entities:
    rx=re.compile(r'(?<!\w)(?:'+ '|'.join(re.escape(a) for a in sorted(e['aliases'],key=len,reverse=True))+r')(?!\w)',re.I)
    found=[]
    for p in poems:
        title_hit=bool(rx.search(p['title_sr']))
        lines=[(i+1,line) for i,line in enumerate(p['text'].strip('\n').split('\n')) if rx.search(line)]
        if lines or title_hit:
            found.append({'id':p['id'],'count':len(lines),'line':lines[0][0] if lines else None,'quote':lines[0][1] if lines else p['title_sr'],'title_match':title_hit})
    if found:out.append({**e,'occurrences':found,'poems':len(found)})
(root/'corpus/entities.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print('Entities:',len(out),'matches:',sum(x['poems'] for x in out))
