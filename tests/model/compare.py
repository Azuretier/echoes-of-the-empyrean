"""Validate asynchronous texture order and prove 2 GLB builds equivalent."""
import json,struct,hashlib,sys
from pathlib import Path
def split(path):
 b=Path(path).read_bytes()
 u=lambda n:struct.unpack_from('<I',b,n)[0]
 assert b[:4]==b'glTF' and u(4)==2 and u(8)==len(b) and b[16:20]==b'JSON'
 n=u(12);assert b[24+n:28+n]==b'BIN\0' and u(n+20)==len(b)-28-n
 m=json.loads(b[20:20+n])
 data=b[28+n:]
 views=m.pop('bufferViews')
 ids=[]
 for view in views:
  begin=view.pop('byteOffset',0);end=begin+view['byteLength']
  assert view['buffer']==0 and end<=len(data)
  view['sha256']=hashlib.sha256(data[begin:end]).hexdigest()
  ids.append((begin,end))
 assert ids[0][0]==0 and ids[-1][1]==len(data) and all(i[1]==j[0] for i,j in zip(ids,ids[1:]))
 images=set()
 for img in m['images']:
  i=img.pop('bufferView');images.add(i)
  assert img['mimeType']=='image/png'
  img.update(views[i])
 assert images==set(range(len(views)-len(images),len(views)))
 assert not any(ac.get('bufferView',-1) in images for ac in m['accessors'])
 m['bufferViews']=views[:len(views)-len(images)]
 print(path,len(m['bufferViews']),len(images),hashlib.sha256(json.dumps(m,sort_keys=True).encode()).hexdigest())
 return m
a,b=map(split,sys.argv[1:])
assert a==b
print('All glTF properties, image indices with their PNG bytes, and all non-image buffer views match')
