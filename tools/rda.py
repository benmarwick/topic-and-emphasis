"""A small reader for R's .rda files (XDR serialisation, versions 2 and 3): enough for data frames and lists of vectors."""
import gzip, bz2, lzma, struct
def _open(path):
    b=open(path,'rb').read()
    for f in (gzip.decompress,bz2.decompress,lzma.decompress):
        try: return f(b)
        except Exception: pass
    return b
class R:
    def __init__(s,b): s.b=b;s.i=0;s.refs=[]
    def int(s): v=struct.unpack_from('>i',s.b,s.i)[0];s.i+=4;return v
    def length(s):
        n=s.int()
        if n==-1: hi=s.int();lo=s.int();n=(hi<<32)+lo
        return n
    def item(s):
        fl=s.int();t=fl&0xFF;has_attr=bool(fl&0x200);has_tag=bool(fl&0x400)
        if t==254: return None
        if t in (253,242,241,251,250): return {'_env':t}
        if t==255:
            ix=fl>>8
            if ix==0: ix=s.int()
            return s.refs[ix-1]
        if t==1:
            v=s.item();sym=('sym',v);s.refs.append(sym);return sym
        if t in (2,6,5,17):   # pairlist and its kin: (tag, value) pairs
            out=[]
            while True:
                attr=s.item() if has_attr else None
                tag=s.item() if has_tag else None
                car=s.item();out.append((tag[1] if tag else None,car))
                fl=s.int();t2=fl&0xFF
                if t2==254: break
                if t2 not in (2,6,5,17): s.i-=4;out.append((None,s.item()));break
                has_attr=bool(fl&0x200);has_tag=bool(fl&0x400)
            return out
        if t==9:
            n=s.int()
            if n==-1: return None
            v=s.b[s.i:s.i+n].decode('utf8','replace');s.i+=n;return v
        if t in (10,13):
            n=s.length();v=list(struct.unpack_from('>%di'%n,s.b,s.i));s.i+=4*n;v=[None if x==-2147483648 else x for x in v]
        elif t==14:
            n=s.length();v=list(struct.unpack_from('>%dd'%n,s.b,s.i));s.i+=8*n
        elif t==16:
            n=s.length();v=[s.item() for _ in range(n)]
        elif t in (19,20):
            n=s.length();v=[s.item() for _ in range(n)]
        elif t==238:   # ALTREP: (info, state, attributes)
            info=s.item();state=s.item();attr=s.item()
            cls=info[0][1][1] if info and isinstance(info[0][1],tuple) else ''
            if 'compact_intseq' in str(cls) or 'compact_realseq' in str(cls):
                n,a,st=state['v'] if isinstance(state,dict) else state;v=[a+k*st for k in range(int(n))];v=[int(x) for x in v] if 'int' in str(cls) else v
            elif isinstance(state,dict) and isinstance(state.get('v'),list) and state['v'] and isinstance(state['v'][0],dict): v=state['v'][0]['v']
            elif isinstance(state,list) and state and isinstance(state[0],tuple): v=state[0][1]['v'] if isinstance(state[0][1],dict) else state[0][1]
            else: v=state['v'] if isinstance(state,dict) else state
            return {'v':v,'a':dict((k,x) for k,x in (attr or []))}
        elif t==22:   # external pointer (data.table's self-reference): protected value and tag, nothing to keep
            e={'_ptr':1};s.refs.append(e);s.item();s.item()
            if has_attr: s.item()
            return e
        elif t==4:   # environment: skip its parts
            s.int();e={'_env':4};s.refs.append(e);[s.item() for _ in range(4)];return e
        else: raise ValueError('type %d at %d'%(t,s.i))
        a={}
        if has_attr:
            for k,x in (s.item() or []): a[k]=x
        return {'v':v,'a':a}
def load(path):
    b=_open(path);assert b[:5] in (b'RDX2\n',b'RDX3\n'),b[:6]
    r=R(b);r.i=5;assert b[r.i:r.i+2]==b'X\n';r.i+=2
    ver=r.int();r.int();r.int()
    if ver==3: n=r.int();r.i+=n
    top=r.item();return {k:v for k,v in top}
def frame(o):
    """A data frame as a dict of columns (factors as their labels)."""
    names=o['a']['names']['v'];out={}
    for nm,c in zip(names,o['v']):
        v=c['v'];lv=c.get('a',{}).get('levels')
        out[nm]=[lv['v'][x-1] if x else None for x in v] if lv else v
    return out
