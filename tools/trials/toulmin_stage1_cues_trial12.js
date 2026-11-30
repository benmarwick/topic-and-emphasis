// A kept copy of the cue code of the Toulmin layout as it was reworked after trial 11, the code that trial 12 ran.
// It is here so that the trial can be run again whatever the page now does: node tools/trials/toulmin_stage1_trial.js --cues THIS-FILE ...
// The page does not load this file. Do not edit it: tests/trials.test.js checks the sha256 of the block below (d8280a26d4040213...).
/*TOULMIN-START*/
const TLRT='\u0000rt';
/* [name, the word that joins it to the claim, the question it answers] */
const TOUL={g:['Grounds','what you have to go on','What do you have to go on? The data, observations or sources that the claim starts from.'],
 w:['Warrant','since','What lets you move from these grounds to this claim? The general rule that makes the grounds count as support.'],
 b:['Backing','on account of','Why should a reader accept that warrant? The theory, method or body of work behind it.'],
 r:['Rebuttal','unless','Under what condition does the claim fail? The exception, or the objection a doubtful reader would raise.']};
const TLMETA=new Set('argue suggest show find found report state note claim indicate demonstrate reveal conclude propose observe highlight examine investigate explore explain describe contend maintain assert study studies paper article work research author authors critic critics supporter supporters opponent opponents result results finding findings analysis analyses method methods data table figure section case cases example examples'.split(' '));
const TLNUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten'],TLORD=['first','second','third','fourth','fifth','sixth','seventh','eighth'];
const toulNum=n=>TLNUM[n]||String(n),toulOrd=i=>TLORD[i]||'remaining one',toulCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function toulKey(id,sig){if(!sig)return id;let h=2166136261;const s=String(sig).replace(/\s+/g,' ').trim();for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return id+':'+(h>>>0).toString(36);}
function toulNorm(w){let s=String(w||'').toLowerCase().replace(/[’']s$/,'');s=s.replace(/([bcdfghjklmnpqrstvwxz])ilit(?:y|ies)$/,'$1l');
  if(s.length>5&&/al$/.test(s)){const b=s.slice(0,-2);if(E.wordTier(b)<=3)s=b;}
  const vb=E.verbBase(s);return E.stem(vb!==s?vb:s);}
function toulStems(items){const out=new Map();items.forEach(x=>{const st=x.st;if(!st)return;st.cw.forEach(c=>{const raw=st.T[c.i].l;if(TLMETA.has(raw)||TLMETA.has(c.k))return;
  [c.k,toulNorm(raw)].forEach(k=>{if(k&&k.length>2&&!TLMETA.has(k)&&!out.has(k))out.set(k,raw);});});});return out;}
function toulShared(mA,mB){const hits=[];for(const [ka,wa] of mA)for(const [kb] of mB){const n=Math.min(ka.length,kb.length);let p=0;while(p<n&&ka[p]===kb[p])p++;
  if(ka===kb||(n>=5&&p>=5&&p>=0.8*n)){if(!hits.includes(wa))hits.push(wa);break;}}return hits;}
function toulGroundCue(st){const fig=numSpans(st).length>0||/\b(?:doubled|tripled|quadrupled|halved|half|quarter|third|fifth|tenth|percent|percentage)\b/i.test(st.text),
  src=!!(st.cite||st.T.some(t=>t.cite)),obs=!!(st.sig&&(st.sig.result||st.sig.method))||/\b(?:measured|observed|recorded|interviewed|surveyed|sampled|collected|counted|coded|tested|compared|examined|analyzed|analysed|found|showed|revealed|detected|rose|fell|increased|decreased|declined|grew|dropped)\b/i.test(st.text);
  return{ok:fig||src||obs,fig,src,obs};}
function toulWarrantCue(st){const W=st.T.filter(t=>t.w&&!t.cite),hasAux=W.some(t=>/^(is|are|am|has|have|do|does|can|cannot|may|might|will|would|should|must|ought)$/.test(t.l)),
  hasPres=st.tense==='present'||hasAux||W.some((t,i)=>{if(i===0)return false;const prev=W[i-1].l;if(prev==='to')return false;const vb=E.verbBase(t.l);
    if(vb!==t.l&&/s$/.test(t.l)&&!/ss$/.test(t.l)&&E.wordTier(vb)<=3&&!/^(the|a|an|this|that|these|those|our|their|its|of|in|on|at|for|with|from|by)$/.test(prev))return true;
    return vb===t.l&&/s$/.test(prev)&&!/^(is|was|has|as|this)$/.test(prev)&&/^(mean|lead|make|keep|give|take|show|allow|help|cause|reduce|increase|protect|prevent|produce|require|imply|reflect|count|matter|tend|work|fail|depend)$/.test(t.l);}),
  fig=numSpans(st).length>0||/\b(?:doubled|tripled|quadrupled|halved)\b/i.test(st.text),cite=!!(st.cite||st.T.some(t=>t.cite)),
  study=/\b(?:we|our (?:study|survey|sample|data|interviews|results|findings)|in this (?:study|paper))\b/i.test(st.text),past=st.tense==='past'&&!hasPres;
  return{general:!fig&&!cite&&!study&&!past,fig,cite,study,past};}
function toulRebutCue(st){const t=st.text,con=!!((st.conn||[]).some(c=>c.type==='con')||(st.sig&&(st.sig.limit||st.sig.contrast||st.sig.gap))),
  word=/\b(?:unless|except|provided|assuming|only (?:if|when|where|in|among|for)|although|though|even (?:if|though|when)|while|whereas|despite|notwithstanding|admittedly|granted|critics?|objections?|opponents?|skeptics?|sceptics?|counter\w*|limitations?|limited|caveats?|drawbacks?|fails?|cannot)\b/i.test(t),
  doubt=/\b(?:could|might|may|would|object(?:s|ed)?|worr(?:y|ies|ied)|doubt\w*|disput\w*|challeng\w*|disagree\w*)\b/i.test(t)||/\b(?:say|says|argue|argues|claim|claims|contend|contends|insist|insists|reply|replies|warn|warns) that\b/i.test(t),
  neg=/\b(?:not|no|never|without|none|neither|nor|nothing|nobody)\b|n[’']t\b/i.test(t),ok=con||word||doubt||neg,bm=ok?null:t.match(/\b(?:if|when|where)\b/i);
  return{ok,con:con||word,doubt,neg,bare:bm?bm[0].toLowerCase():''};}
const TLQUAL=/\b(?:usually|typically|often|generally|normally|ordinarily|commonly|mostly|largely|mainly|chiefly|sometimes|occasionally|rarely|seldom|almost|nearly|in (?:most|many|some) cases|in general|on average|for the most part|as a rule|by and large)\b/gi;
function toulQuals(st){const out=(st.marks.hedge||[]).filter(m=>m.cls==='hl hb-olive').map(m=>st.text.slice(m.a,m.b));let m;TLQUAL.lastIndex=0;while((m=TLQUAL.exec(st.text)))out.push(m[0]);return[...new Set(out)];}
function toulCheck(A,T,claim){const S=(A&&A.sents)||[],ix=new Map(S.map(s=>[s.text.trim(),s.i])),cl=String(claim||'').trim();
  if(!T._an)Object.defineProperty(T,'_an',{value:new Map(),enumerable:false,writable:true,configurable:true});
  const cache=T._an,parseOne=raw=>{const s=String(raw||'').trim();if(!s)return null;const i=ix.get(s);if(i!=null)return{text:s,i,st:S[i]};
    let st=cache.get(s);if(!st){if(cache.size>200)cache.clear();st=E.analyze(/[.!?]$/.test(s)?s:s+'.',{}).sents[0];if(st)cache.set(s,st);}return st?{text:s,i:null,st}:null;};
  const cItem=cl?parseOne(cl):null,hq=cItem?toulQuals(cItem.st):[];
  Object.defineProperty(T,'_c',{value:{claim:cl,hq},enumerable:false,writable:true,configurable:true});
  const gRaw=(T.g||[]).slice(),wRaw=(T.w||[]).concat(T.wt&&T.wt.trim()? [T.wt.trim()]:[]),bRaw=(T.b||[]).concat(T.bt&&T.bt.trim()?[T.bt.trim()]:[]),
    rRaw=(T.r||[]).concat(T.rt&&T.rt.trim()?[T.rt.trim()]:[]),rKeys=(T.r||[]).concat(T.rt&&T.rt.trim()?[TLRT]:[]),
    qWords=(T.qt&&T.qt.trim()?[T.qt.trim()]:[]).concat(hq),qHas=qWords.length>0,
    filled=[!!cl,gRaw.length>0,wRaw.length>0,bRaw.length>0,qHas,rRaw.length>0],nf=filled.filter(Boolean).length,checks=[],chk=T.chk||{},
    add=(id,el,kind,sig,seen,q)=>{const key=toulKey(id,sig);checks.push({id,el,kind,key,seen,q:q||'',why:kind==='ask'?(chk[key]||''):''});};
  if(!cItem){add('c:miss','Claim','miss','','No claim stated yet.','Write your claim in the box above. The layout is built round it.');return{nf,hq,qHas,checks,open:0};}
  const gItems=gRaw.map(parseOne).filter(Boolean),wItems=wRaw.map(parseOne).filter(Boolean),bItems=bRaw.map(parseOne).filter(Boolean),rItems=rRaw.map(parseOne).filter(Boolean),
    cStems=toulStems([cItem]),gStems=toulStems(gItems),wStems=toulStems(wItems),bStems=toulStems(bItems),wcAll=wItems.length?toulShared(wStems,cStems):[];
  if(!gItems.length)add('g:miss','Grounds','miss','','No grounds yet.','Which sentences give the reader what you have to go on?');
  else{const n=gItems.length,gc=gItems.map(x=>toulGroundCue(x.st)),k=gc.filter(c=>c.ok).length;
    if(k<n){const miss=n-k,mi=gc.findIndex(c=>!c.ok);
      add('g:cue','Grounds','ask',gRaw.join('\n'),n===1?'Your grounds sentence names no figure, source or observation.':k===0?'None of your '+toulNum(n)+' grounds names a figure, a source or an observation.':toulCap(toulNum(k))+' of your '+toulNum(n)+' grounds '+(k===1?'names':'name')+' a figure, a source or an observation.',
        n===1?'What in it would a doubtful reader accept as evidence?':k===0?'What in them would a doubtful reader accept as evidence?':'What would a doubtful reader accept in '+(miss===1?(n===2?'the other':'the '+toulOrd(mi)):'the other '+toulNum(miss))+'?');}
    const offG=cStems.size?gItems.filter(x=>{const gs=toulStems([x]);return gs.size>0&&!toulShared(gs,cStems).length&&!(wcAll.length&&toulShared(gs,wStems).length);}):[];
    if(offG.length)add('g:join','Grounds','ask',cl+'\n'+gRaw.join('\n')+'\n'+wRaw.join('\n'),offG.length===n?(n===1?'Your grounds sentence shares no content term with your claim.':'None of your '+toulNum(n)+' grounds shares a content term with your claim.'):toulCap(toulNum(offG.length))+' of your '+toulNum(n)+' grounds '+(offG.length===1?'shares':'share')+' no content term with your claim.','Do these grounds bear on this claim, or on a neighbouring one?');
    if(k===n&&!offG.length){const sh=toulShared(gStems,cStems);add('g:ok','Grounds','ok','',(n===1?'One ground names':'All '+toulNum(n)+' grounds name')+' a figure, a source or an observation'+(sh.length?' (sharing “'+sh.slice(0,3).join('”, “')+'” with your claim).':'.'));}}
  if(!wItems.length){if(gItems.length)add('w:miss','Warrant','miss','','The grounds are named and the warrant is not.','Since …? What general rule lets you move from these grounds to this claim?');}
  else{const wc=wItems.map(x=>toulWarrantCue(x.st)),ev=[];
    if(wc.some(c=>c.fig))ev.push('names a figure of its own');if(wc.some(c=>c.cite))ev.push('cites a source');if(wc.some(c=>c.study))ev.push('refers to this study’s data');if(wc.some(c=>c.past))ev.push('is in the past tense');
    const wg=gStems.size?toulShared(wStems,gStems):[];let wAsk=false;
    if(ev.length){wAsk=true;add('w:evid','Warrant','ask',wRaw.join('\n'),'Your warrant '+ev.join(' and ')+'.','Is this warrant a general rule, or a second piece of evidence?');}
    if(!wAsk&&wStems.size&&wItems.some(x=>/^\s*(?:if|when|whenever)\b.*\bthen\b/i.test(x.text))){const u=new Map([...gStems,...cStems]),nov=[...wStems.keys()].filter(k=>!toulShared(new Map([[k,k]]),u).length);
      if(!nov.length){wAsk=true;add('w:taut','Warrant','ask',cl+'\n'+gRaw.join('\n')+'\n'+wRaw.join('\n'),'Your warrant repeats only the terms of your grounds and claim inside “if … then …”.','What general principle makes the claim follow from the grounds?');}}
    if(!wAsk){const noG=gStems.size>0&&!wg.length,noC=cStems.size>0&&!wcAll.length,lead='Present-tense rule with no figure of its own';
      if(wStems.size&&(noG||noC))add('w:join','Warrant','note','',lead+'. It shares no content term with your '+(noG&&noC?'grounds or your claim':noG?'grounds':'claim')+'. That can happen in a sound layout.',noG?'What in your grounds does this rule apply to?':'Does the warrant join the two, or leave the step to the claim unsaid?');
      else add('w:ok','Warrant','ok','',lead+(wg.length&&wcAll.length?', joining “'+wg.slice(0,2).join('”, “')+'” in your grounds to “'+wcAll.slice(0,2).join('”, “')+'” in your claim.':'.'));}}
  {const gH=gItems.filter(x=>(x.st.hedgeN||0)>0).length,cStr=(cItem.st.marks.claims||[]).filter(m=>m.f!=null).length+(cItem.st.boostN||0);
    if(!qHas)add(gH>0||cStr>0?'q:over':'q:none','Qualifier','ask',cl+'\n'+(T.qt||'')+'\n'+gRaw.join('\n'),gH>0?toulCap(toulNum(gH))+' of your '+toulNum(gItems.length)+' grounds '+(gH===1?'has':'have')+' a hedge, while your claim has no qualifier.':cStr>0?'Your claim has no qualifier and uses causal, certain or universal wording.':'Neither your claim nor the qualifier box names a hedge or scope limit.','Is the claim qualified as far as the grounds allow, and no further?');
    else add('q:ok','Qualifier','ok','','Qualifier named (“'+qWords.slice(0,3).join('”, “')+'”)'+(gItems.length?'; '+toulNum(gH)+' of '+toulNum(gItems.length)+' grounds '+(gH===1?'has':'have')+' a hedge.':'.'));}
  if(!bItems.length){if(wItems.length)add('b:miss','Backing','info','','No backing named.','Would a reader in your field accept the warrant on its own, or ask what theory, method or work supports it?');}
  else{const bCue=bItems.filter(x=>!!(x.st.cite||x.st.T.some(t=>t.cite))||/\b(?:theory|model|method|principle|law|framework|literature|studies|work|standard|regression|design)\b/i.test(x.text)).length,bw=wStems.size?toulShared(bStems,wStems):[],
      lead=toulCap(toulNum(bCue))+' of '+toulNum(bItems.length)+' backing '+(bItems.length===1?'sentence names':'sentences name')+' a source, theory or method';
    if(wStems.size&&bStems.size&&!bw.length)add('b:join','Backing','note','',lead+'. Your backing shares no content term with your warrant. That can happen in a sound layout.','Does it back the warrant, or give another ground for the claim?');
    else add('b:ok','Backing','ok','',lead+(bw.length?' (sharing “'+bw.slice(0,2).join('”, “')+'” with the warrant).':'.'));}
  if(!rItems.length)add('r:miss','Rebuttal','miss','','No exception or objection is named.','Unless …? Under what condition does the claim fail, or what would a doubtful reader object?');
  else{const rc=rItems.map(x=>toulRebutCue(x.st)),ra=T.ra||{},n=rItems.length,same=rItems.some(x=>x.text.toLowerCase()===cl.toLowerCase()),
      plain=rItems.filter((x,idx)=>!rc[idx].ok).length,bare=(rc.find(c=>!c.ok&&c.bare)||{}).bare||'',eg=' (such as “critics”, “might”, “unless” or “not”).';
    let rAsk=false;
    if(same||plain){rAsk=true;add('r:rest','Rebuttal','ask',cl+'\n'+rRaw.join('\n'),
      same?(n===1?'Your rebuttal is the same sentence as your claim.':'One of your '+toulNum(n)+' rebuttals is the same sentence as your claim.'):
        (n===1?'Your rebuttal has no word of objection, doubt, exception or denial':plain===n?'None of your '+toulNum(n)+' rebuttals has a word of objection, doubt, exception or denial':toulCap(toulNum(plain))+' of your '+toulNum(n)+' rebuttals '+(plain===1?'has':'have')+' no word of objection, doubt, exception or denial')+eg+
        (bare?' It gives a condition (“'+bare+'”), and a condition can be one under which the claim holds.':''),
      'Does the rebuttal name a condition under which the claim fails, or restate the claim?');}
    const unMissing=rKeys.filter(k=>!ra[k]).length,unGone=rKeys.filter(k=>ra[k]&&ix.size>0&&ix.get(ra[k])==null&&!S.some(s=>s.text.trim()===ra[k])).length,totUn=unMissing+unGone;
    if(totUn>0){rAsk=true;add('r:ans','Rebuttal','ask',rRaw.join('\n')+'\n'+JSON.stringify(ra),rKeys.length===1?(unGone?'The sentence named as the answer is no longer in the draft.':'The rebuttal has no answer named in the draft.'):toulCap(toulNum(totUn))+' of your '+toulNum(rKeys.length)+' rebuttals '+(totUn===1?'has':'have')+' no answer named in the draft.','Where do you answer this?');}
    rKeys.forEach(rk=>{const ansTxt=ra[rk];if(!ansTxt)return;const ai=ix.get(ansTxt),ri=rk===TLRT?null:ix.get(rk);if(ai==null||ri==null)return;
      if(ai<ri){rAsk=true;add('r:order','Rebuttal','ask',rk+'\n'+ansTxt,'Sentence '+(ai+1)+' comes before the rebuttal in sentence '+(ri+1)+'.','Where do you answer this after raising the objection?');}
      else if(ai===ri&&!/\b(?:although|though|even though|while|whereas|despite|granted|admittedly)\b/i.test(rk)){rAsk=true;add('r:same','Rebuttal','ask',rk,'You named sentence '+(ri+1)+' as both the rebuttal and its answer, with no concession clause inside it.','Where do you answer this?');}});
    if(!rAsk)add('r:ok','Rebuttal','ok','',(n===1?'Your rebuttal has':'All '+toulNum(n)+' rebuttals have')+' a word of objection, doubt, exception or denial, and an answer named in the draft.');}
  {const allP=[].concat(T.g||[],T.w||[],T.b||[],T.r||[]),dups=[...new Set(allP)].filter(t=>['g','w','b','r'].filter(k=>(T[k]||[]).includes(t)).length>1);
    if(dups.length)add('x:dup','Layout','ask',dups.join('\n'),'One sentence appears in two parts of the layout.','Are those two parts doing different jobs, or stating the same thing twice?');}
  return{nf,hq,qHas,checks,open:checks.filter(c=>c.kind==='ask'&&!c.why).length};}
function toulRecord(A,T,claim){const S=(A&&A.sents)||[],ix=new Map(S.map(s=>[s.text.trim(),s.i])),cl=String(claim||'').trim(),C=toulCheck(A,T,cl),hq=C.hq,ra=T.ra||{},
  ln=t=>{const i=ix.get(t);return '  - '+(i!=null?'[sentence '+(i+1)+'] ':'')+t;},an=k=>ra[k]?'\n      answered in '+(ix.get(ra[k])!=null?'[sentence '+(ix.get(ra[k])+1)+'] ':'')+ra[k]:'\n      (no answer named)',
  part=(k,tk,name)=>{const a=(T[k]||[]).map(t=>ln(t)+(k==='r'?an(t):''));if(tk&&T[tk]&&T[tk].trim())a.push('  - (in my words) '+T[tk].trim()+(k==='r'?an(TLRT):''));return name+':\n'+(a.length?a.join('\n'):'  (not filled)');},
  obsLines=C.checks.map(c=>'  - '+c.el+': '+c.seen+(c.q?' '+c.q:'')+(c.kind==='ask'?'\n      Writer’s response: '+(c.why||'(open)'):''));
  return ['Claim: '+(cl||'(none yet)'),'Qualifier: '+((T.qt&&T.qt.trim())||hq.join(', ')||'(none)'),part('g',null,'Grounds (what you have to go on)'),part('w','wt','Warrant (since)'),part('b','bt','Backing (on account of)'),part('r','rt','Rebuttal (unless)'),'What the page’s cues saw:\n'+(obsLines.length?obsLines.join('\n'):'  (none)')].join('\n\n');}
/*TOULMIN-END*/
