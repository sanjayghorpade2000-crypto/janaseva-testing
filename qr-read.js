// Conservative offline QR reader for clear, flat, high-contrast QR images.
// Uses existing QR encoder primitives for format and parity verification.
// Unsupported formats, damage, perspective and ambiguous results are rejected.
(()=>{'use strict';
const tools=()=>window.NammaQR.decoderTools;
function decodeMatrix(m){
 const n=m.length,v=(n-17)/4;if(!Number.isInteger(v)||v<1||v>40||m.some(r=>r.length!==n))return null;
 const {util,blocks,poly}=tools();let a=0,b=0;
 for(let i=0;i<15;i++){if(m[i<6?i:i<8?i+1:n-15+i][8])a|=1<<i;if(m[8][i<8?n-i-1:i===8?7:14-i])b|=1<<i;}
 // Require matching exact format information on both copies; never guess.
 if(a!==b)return null;let f=-1;for(let i=0;i<32;i++)if(util.getBCHTypeInfo(i)===a)f=i;if(f<0)return null;
 const level=f>>3,mask=f&7,qr=new window.NammaQR(v,level);qr.dataCache=[];qr.mapData=()=>{};qr.makeImpl(false,mask);
 const reserved=qr.modules;let mismatches=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(reserved[y][x]!==null&&reserved[y][x]!==m[y][x])mismatches++;
 if(mismatches>4)return null;
 const rs=blocks.getRSBlocks(v,level),total=rs.reduce((a,x)=>a+x.totalCount,0),bytes=[];let bit=0,byte=0,up=true;
 for(let col=n-1;col>0;col-=2){if(col===6)col--;for(let i=0;i<n;i++){let y=up?n-1-i:i;for(let x of [col,col-1])if(reserved[y][x]===null){byte=(byte<<1)|Number(m[y][x]!==util.getMask(mask,y,x));if(++bit===8){bytes.push(byte);bit=byte=0;}}}up=!up;}
 if(bytes.length<total)return null;
 let d=rs.map(x=>Array(x.dataCount)),e=rs.map(x=>Array(x.totalCount-x.dataCount)),pos=0;
 for(let i=0;i<Math.max(...d.map(x=>x.length));i++)for(let x of d)if(i<x.length)x[i]=bytes[pos++];
 for(let i=0;i<Math.max(...e.map(x=>x.length));i++)for(let x of e)if(i<x.length)x[i]=bytes[pos++];
 // Check all Reed-Solomon parity bytes, rather than returning corrupted text.
 for(let i=0;i<rs.length;i++){let p=new poly(d[i],e[i].length).mod(util.getErrorCorrectPolynomial(e[i].length)),actual=Array(e[i].length).fill(0);for(let j=0;j<p.getLength();j++)actual[actual.length-p.getLength()+j]=p.get(j)||0;if(actual.some((b,j)=>b!==e[i][j]))return null;}
 let data=d.flat(),offset=0,out='';const read=k=>{if(offset+k>data.length*8)throw Error('QR bounds');let x=0;while(k--){x=x*2+((data[offset>>3]>>(7-offset%8))&1);offset++}return x;};
 const group=v<10?0:v<27?1:2,alpha='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
 try{while(offset+4<=data.length*8){let mode=read(4);if(mode===0)break;if(mode===7){let eci=read(8);if(eci!==26&&eci!==3)return null;continue}if(![1,2,4].includes(mode))return null;
 let len=read(({1:[10,12,14],2:[9,11,13],4:[8,16,16]})[mode][group]);if(len>10000)return null;
 if(mode===4){let raw=[];while(len--)raw.push(read(8));try{out+=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw))}catch{out+=String.fromCharCode(...raw)}}
 if(mode===1){while(len>=3){let a=read(10);if(a>999)return null;out+=String(a).padStart(3,'0');len-=3}if(len){let a=read(len===1?4:7);if(a>=10**len)return null;out+=String(a).padStart(len,'0')}}
 if(mode===2){while(len>=2){let a=read(11);if(a>=2025)return null;out+=alpha[Math.floor(a/45)]+alpha[a%45];len-=2}if(len){let a=read(6);if(a>=45)return null;out+=alpha[a]}}
 }}catch{return null}
 return out&&out.length<=12000?out:null;
}
function imageData(img){const w=img.width,h=img.height,rgba=img.data;if(w<30||h<30||w*h>3500000)return null;
 let gray=new Uint8Array(w*h),hist=new Uint32Array(256);for(let i=0;i<gray.length;i++){let j=i*4,g=Math.round((rgba[j]*299+rgba[j+1]*587+rgba[j+2]*114)/1000);if(rgba[j+3]<128)g=255;gray[i]=g;hist[g]++}
 let sum=hist.reduce((a,n,i)=>a+n*i,0),weight=0,part=0,best=-1,threshold=127;
 for(let t=0;t<255;t++){weight+=hist[t];part+=hist[t]*t;if(!weight||weight===gray.length)continue;let diff=part/weight-(sum-part)/(gray.length-weight),score=weight*(gray.length-weight)*diff*diff;if(score>best){best=score;threshold=t}}
 if(best<=0)return null;
 const dark=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&gray[y*w+x]<=threshold;
 const ratios=r=>{let s=r.reduce((a,b)=>a+b,0)/7;return s>=1.5&&r.every((n,i)=>Math.abs(n-s*(i===2?3:1))<s*(i===2?1.25:.72))?s:0};
 function cross(x,y,s){x=Math.round(x);if(!dark(x,y))return null;let a=y,b=y;while(a>0&&dark(x,a-1))a--;while(b+1<h&&dark(x,b+1))b++;let c=a-1,d=b+1;while(c>=0&&!dark(x,c))c--;while(d<h&&!dark(x,d))d++;let e=c,f=d;while(e>=0&&dark(x,e))e--;while(f<h&&dark(x,f))f++;if(c<0||d>=h)return null;let p=ratios([c-e,a-c-1,b-a+1,d-b-1,f-d]);return p&&Math.abs(p-s)<Math.max(2,s*.65)?{y:(a+b)/2,s:(p+s)/2}:null;}
 let found=[];
 for(let y=0;y<h;y+=Math.max(1,Math.floor(h/550))){let last=dark(0,y),start=0,runs=[];for(let x=1;x<=w;x++){let now=x<w?dark(x,y):!last;if(now===last&&x<w)continue;runs.push({dark:last,len:x-start,end:x});if(runs.length>5)runs.shift();if(runs.length===5&&runs[0].dark&&runs[4].dark){let s=ratios(runs.map(z=>z.len));if(s){let cx=runs[2].end-runs[2].len/2-.5,q=cross(cx,y,s);if(q){let p=found.find(z=>Math.hypot(z.x-cx,z.y-q.y)<Math.max(z.s,q.s)*2);if(p){p.x=(p.x*p.hits+cx)/(p.hits+1);p.y=(p.y*p.hits+q.y)/(p.hits+1);p.s=(p.s*p.hits+q.s)/(p.hits+1);p.hits++}else if(found.length<160)found.push({x:cx,y:q.y,s:q.s,hits:1})}}}last=now;start=x}}
 let candidates=found.sort((a,b)=>b.hits-a.hits).slice(0,12),success=new Set();
 for(let A of candidates)for(let B of candidates)for(let C of candidates){if(A===B||B===C||C===A)continue;let bx=B.x-A.x,by=B.y-A.y,cx=C.x-A.x,cy=C.y-A.y,l=Math.hypot(bx,by),k=Math.hypot(cx,cy);if(!l||!k||bx*cy-by*cx<=0||Math.abs(bx*cx+by*cy)/(l*k)>.18||Math.abs(l-k)/Math.max(l,k)>.18)continue;let s=(A.s+B.s+C.s)/3,estimate=(l+k)/2/s+7;
 for(let v=Math.max(1,Math.round((estimate-17)/4)-1);v<=Math.min(40,Math.round((estimate-17)/4)+1);v++){let n=v*4+17;if(Math.abs(n-estimate)>7)continue;let m=Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>dark(Math.round(A.x+(c-3)*bx/(n-7)+(r-3)*cx/(n-7)),Math.round(A.y+(c-3)*by/(n-7)+(r-3)*cy/(n-7)))));let decoded;try{decoded=decodeMatrix(m)}catch{}if(decoded)success.add(decoded);if(success.size>1)return null}}
 return success.size===1?[...success][0]:null;
}
window.NammaQRRead={decodeMatrix,imageData};
})();
