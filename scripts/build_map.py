import json,zipfile,math
from pathlib import Path
with zipfile.ZipFile('cities500.zip') as z:
 cities={}
 for b in z.open('cities500.txt'):
  f=b.decode().rstrip('\n').split('\t');cities[f[0]]={'lat':float(f[4]),'lon':float(f[5]),'source_url':'https://www.geonames.org/'+f[0]+'/', 'approx':False}
ids={'prizren':'786712','skadar':'3184081','carigrad':'745044','beograd':'792680','smederevo':'785756','krusevac':'788975','prilep':'786735','senj':'3191055','dubrovnik':'3201047','sarajevo':'3191281','mostar':'3194828','travnik':'3188924','novi-pazar':'787595','pec':'787157','djakovica':'791646','dečani':'791580','jerusalem':'281184','buda':'3054643','bec':'2761369','venecija':'3164603','solun':'734077','cetinj':'3202641','kotor':'3197538','budva':'3203106','trebinje':'3188893','niksic':'3194494','uzice':'3188434','valjevo':'3188402','sabac':'3191376','rudnik':'786203','pljevlja':'3193161'}
points={i:cities[j] for i,j in ids.items()}
# Regions and rivers use intentionally approximate representative points, not borders or precise locations.
representatives={'kosovo':(42.65,21.12),'bosna':(44.1,17.8),'hercegovina':(43.15,17.72),'crna-gora':(42.78,19.25),'srbija':(44.1,20.9),'dunav':(45.43,19.43),'sava':(44.89,19.22),'drina':(44.05,19.34),'morava':(43.65,21.26),'bojana':(41.98,19.34),'sveta-gora':(40.16,24.31),'avala':(44.69,20.51),'romanija':(43.95,18.72),'hilandar':(40.34,24.12)}
for i,(lat,lon) in representatives.items():points[i]={'lat':lat,'lon':lon,'approx':True,'source_url':'https://www.naturalearthdata.com/'}
points['buda']['approx']=True
land=json.load(open('land.geojson'));rivers=json.load(open('rivers.geojson'))
# Clip rings to fixed geographic bounds. All shapes from Natural Earth 1:50m physical data.
def clip_axis(ring,axis,value,keep_greater):
 if not ring:return []
 out=[]
 def inside(p):return p[axis]>=value if keep_greater else p[axis]<=value
 def cross(a,b):
  frac=(value-a[axis])/(b[axis]-a[axis])
  return [a[0]+frac*(b[0]-a[0]),a[1]+frac*(b[1]-a[1])]
 prev=ring[-1]
 for curr in ring:
  pi,ci=inside(prev),inside(curr)
  if ci and not pi:out.append(cross(prev,curr))
  if ci:out.append(curr)
  if pi and not ci:out.append(cross(prev,curr))
  prev=curr
 return out
def clip(ring,b):
 for ax,v,greater in [(0,b[0],True),(0,b[2],False),(1,b[1],True),(1,b[3],False)]:ring=clip_axis(ring,ax,v,greater)
 return ring
polys=[]
for f in land['features']:
 g=f['geometry'];polys.extend([g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else [])
lines=[]
for f in rivers['features']:
 g=f['geometry'];lines.extend([g['coordinates']] if g['type']=='LineString' else g['coordinates'] if g['type']=='MultiLineString' else [])
def make(b,labels):
 lon0,lat0,lon1,lat1=b;H=555;W=round(H*(lon1-lon0)*math.cos(math.radians((lat0+lat1)/2))/(lat1-lat0))
 def proj(p):return [(p[0]-lon0)/(lon1-lon0)*W,(lat1-p[1])/(lat1-lat0)*H]
 def path(points,close=False):
  ps=[]
  for p in points:
   x,y=proj(p);p=(round(x,1),round(y,1))
   if not ps or (abs(p[0]-ps[-1][0])+abs(p[1]-ps[-1][1]))>.75:ps.append(p)
  if len(ps)<(3 if close else 2):return ''
  st='M'+' '.join(f'{x:.1f},{y:.1f}' for x,y in ps)+('Z' if close else '')
  return st
 landpaths=[]
 for poly in polys:
  r=clip(poly[0],b)
  if len(r)>2:
   p=path(r,True)
   if p:landpaths.append(p+''.join(path(clip(h,b),True) for h in poly[1:]))
 riverpaths=[]
 for l in lines:
  # join contiguous segments that pass the frame; svg clipPath finishes clipping.
  active=[]
  for pt in l:
   if lon0-1<=pt[0]<=lon1+1 and lat0-1<=pt[1]<=lat1+1:
    active.append(pt)
   elif len(active)>=2:
    p=path(active);active=[] 
    if p:riverpaths.append(p)
   else:active=[]
  if len(active)>=2:
   p=path(active)
   if p:riverpaths.append(p)
 markers={}
 for i,p in points.items():
  if lon0<=p['lon']<=lon1 and lat0<=p['lat']<=lat1:
   x,y=proj([p['lon'],p['lat']]);markers[i]=[round(x,1),round(y,1)]
 return {'viewBox':f'0 0 {W} {H}','land':landpaths,'rivers':riverpaths,'markers':markers,'labels':[{'name_sr':sr,'name_en':en,'xy':proj([lon,lat])} for sr,en,lat,lon in labels]}
maps={'balkans':make((11.5,39,30.4,49),[('Јадранско море','Adriatic Sea',42.5,15.0),('Егејско море','Aegean Sea',40.1,24.8),('Црно море','Black Sea',44.5,29.6)]),'central':make((16.2,41.2,23.5,45.9),[('Јадранско море','Adriatic Sea',42,17.1)]),'all':make((10.8,29.9,37.0,50.2),[('Средоземно море','Mediterranean Sea',34.5,18.8),('Црно море','Black Sea',43.5,33.4)])}
out={'maps':maps,'points':points,'sources':[{'name':'Natural Earth 1:50m physical vector: land and rivers','url':'https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/'},{'name':'GeoNames cities500 (CC BY 4.0)','url':'https://www.geonames.org/export/'}],'legend':'Modern reference map, without political borders; regions, rivers and historic Buda shown at approximate representative points.'}
Path('../site/corpus/places-map.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print('map sizes',[(k,len(v['land']),len(v['rivers']),len(v['markers'])) for k,v in maps.items()]);print('bytes',Path('../site/corpus/places-map.json').stat().st_size)
