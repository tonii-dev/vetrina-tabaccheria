import json,sys
from collections import defaultdict
lotto_path, se_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
W=['BA','CA','FI','GE','MI','NA','PA','RM','TO','VE','RN']
rows=[l.split('\t') for l in open(lotto_path).read().strip().split('\n')]
draws=defaultdict(dict)
for r in rows: draws[r[0]][r[1]]=list(map(int,r[2:7]))
dates=sorted(draws)
WIN=1000
win=dates[-WIN:]; pre=dates[:-WIN]
# baseline ritardo at window start (draws of that wheel since last appearance), and max storico over full history
base={w:[0]*91 for w in W}; mx={w:[0]*91 for w in W}
last={w:{} for w in W}; cnt={w:0 for w in W}
def step(dt):
    for w in W:
        if w not in draws[dt]: continue
        ns=draws[dt][w]
        for n in ns:
            if n in last[w]:
                gap=cnt[w]-last[w][n]-1+0  # draws missed in between
                mx[w][n]=max(mx[w][n],gap)
            last[w][n]=cnt[w]
        cnt[w]+=1
for dt in pre: step(dt)
for w in W:
    for n in range(1,91):
        base[w][n]= cnt[w]-last[w][n]-1+1 if n in last[w] else cnt[w]  # number of draws since last appearance
        # cnt-1 is index of last draw; ritardo = (cnt-1) - last = draws after last appearance
        base[w][n]= (cnt[w]-1-last[w][n]) if n in last[w] else cnt[w]
for dt in win: step(dt)
enc=[]
for dt in win:
    s=dt.replace('/','')
    for w in W:
        ns=draws[dt].get(w,[0]*5)
        s+=''.join('%02d'%n for n in ns)
    enc.append(s)
se=json.load(open(se_path))['estrazioni']
se.sort(key=lambda e:e['data'])
seenc=[]
for e in se:
    seenc.append(e['data'].replace('-','')+'%03d'%e['concorso']+''.join('%02d'%n for n in e['numeri'])+'%02d%02d'%(e['jolly'],e['superstar']))
# SE max storico (6 main) over 2006+
last={};mxse=[0]*91
for i,e in enumerate(se):
    for n in e['numeri']:
        if n in last: mxse[n]=max(mxse[n],i-last[n]-1)
        last[n]=i
seed={'wheels':W,'lotto':','.join(enc),'lottoBase':{w:base[w][1:] for w in W},'lottoMax':{w:mx[w][1:] for w in W},
      'se':','.join(seenc),'seMax':mxse[1:],'seedDate':dates[-1].replace('/','-'),
      'jackpot':62100000}
open(out,'w').write('export default '+json.dumps(seed,separators=(',',':'))+';\n')
print('ok',len(win),len(se),win[0],dates[-1])
