import json,sys,os,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
B=os.path.dirname(os.path.abspath(__file__)); S=json.load(open(B+'/script.json'))
k=Kokoro(B+'/kokoro/kokoro-v1.0.onnx',B+'/kokoro/voices-v1.0.bin')
voice=sys.argv[1] if len(sys.argv)>1 else S['voice']; only=sys.argv[2:] 
LEAD=0.6; t=LEAD; tl=[]; parts=[np.zeros(int(LEAD*24000),dtype='float32')]
for ln in S['lines']:
    if only and ln['id'] not in only: continue
    a,sr=k.create(ln['text'],voice=voice,speed=S['speed'],lang=S.get('lang','en-gb')); assert sr==24000
    a=np.trim_zeros(np.where(np.abs(a)<1e-3,0,a).astype('float32')) if False else a.astype('float32')
    d=len(a)/sr; tl.append({'id':ln['id'],'shot':ln['shot'],'text':ln['text'],'start':round(t,3),'end':round(t+d,3)})
    parts+= [a,np.zeros(int(ln['after']*sr),dtype='float32')]; t+=d+ln['after']
out=B+'/voice/'+('test_'+voice if only else 'voice')
sf.write(out+'.wav',np.concatenate(parts),24000)
if not only: json.dump({'duration':round(t,3),'lines':tl},open(B+'/voice/timeline.json','w'),indent=1)
print(voice,'total',round(t,1),'s'); [print(x['id'],x['start'],round(x['end']-x['start'],1)) for x in tl]
