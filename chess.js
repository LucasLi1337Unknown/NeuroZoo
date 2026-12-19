(function(root){
"use strict";
const FILES="abcdefgh", START="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const color=p=>p?p===p.toUpperCase()?"w":"b":null, other=c=>c==="w"?"b":"w";
const square=i=>FILES[i%8]+(8-Math.floor(i/8)), index=s=>(8-Number(s[1]))*8+FILES.indexOf(s[0]);
const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8, at=(r,c)=>r*8+c;
const knight=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], diag=[[1,1],[1,-1],[-1,1],[-1,-1]], orth=[[1,0],[-1,0],[0,1],[0,-1]], king=[...diag,...orth];
function fromFEN(fen=START){
 const [placement,turn="w",castle="-",ep="-",half="0",full="1"]=fen.trim().split(/\s+/), b=[];
 for(const c of placement)if(c!=="/"){if(/\d/.test(c))b.push(...Array(Number(c)).fill(null));else b.push(c)}
 if(b.length!==64)throw Error("Invalid FEN");
 return {b,turn,castle:castle==="-"?"":castle,ep:ep==="-"?-1:index(ep),half:+half,full:+full,last:null};
}
function fen(s){
 let out=[];for(let r=0;r<8;r++){let str="",empty=0;for(let c=0;c<8;c++){const p=s.b[at(r,c)];if(!p)empty++;else{if(empty)str+=empty;empty=0;str+=p}}if(empty)str+=empty;out.push(str)}
 return out.join("/")+" "+s.turn+" "+(s.castle||"-")+" "+(s.ep>=0?square(s.ep):"-")+" "+s.half+" "+s.full;
}
function attacked(s,i,by){
 if(i<0)return false;
 const r=i>>3,c=i%8,b=s.b, pc=by==="w"?"P":"p", pn=by==="w"?"N":"n", pk=by==="w"?"K":"k";
 const pr=r+(by==="w"?1:-1);
 for(const dc of [-1,1])if(inside(pr,c+dc)&&b[at(pr,c+dc)]===pc)return true;
 for(const [dr,dc] of knight)if(inside(r+dr,c+dc)&&b[at(r+dr,c+dc)]===pn)return true;
 for(const [dr,dc] of king)if(inside(r+dr,c+dc)&&b[at(r+dr,c+dc)]===pk)return true;
 for(const dirs of [diag,orth])for(const [dr,dc] of dirs){
  let rr=r+dr,cc=c+dc;while(inside(rr,cc)){const p=b[at(rr,cc)];if(p){if(color(p)===by&&(p.toLowerCase()==="q"||p.toLowerCase()===(dirs===diag?"b":"r")))return true;break}rr+=dr;cc+=dc}
 }return false;
}
function check(s,c=s.turn){return attacked(s,s.b.indexOf(c==="w"?"K":"k"),other(c))}
function pseudo(s){
 const list=[],b=s.b,c=s.turn,enemy=other(c);
 function push(from,to,extra={}){if(b[to]&&color(b[to])===c)return;if(b[to]&&b[to].toLowerCase()==="k")return;list.push({from,to,...extra})}
 function pawn(from,to,extra={}){let row=to>>3;if(row===0||row===7)for(const promotion of ["q","r","b","n"])push(from,to,{...extra,promotion});else push(from,to,extra)}
 for(let i=0;i<64;i++){const p=b[i];if(!p||color(p)!==c)continue;const t=p.toLowerCase(),r=i>>3,f=i%8;
  if(t==="p"){const d=c==="w"?-1:1,nr=r+d;
   if(inside(nr,f)&&!b[at(nr,f)]){pawn(i,at(nr,f));if(r===(c==="w"?6:1)&&!b[at(r+2*d,f)])push(i,at(r+2*d,f),{double:true})}
   for(const df of [-1,1])if(inside(nr,f+df)){const to=at(nr,f+df);if(b[to]&&color(b[to])===enemy)pawn(i,to);else if(to===s.ep&&!b[to]&&b[at(r,f+df)]===(c==="w"?"p":"P"))pawn(i,to,{ep:true})}
  }else if(t==="n"||t==="k"){
   for(const [dr,dc] of t==="n"?knight:king)if(inside(r+dr,f+dc))push(i,at(r+dr,f+dc));
   if(t==="k"&&i===(c==="w"?60:4)&&!check(s,c)){
    const k=c==="w"?"K":"k",q=c==="w"?"Q":"q",rook=c==="w"?"R":"r";
    if(s.castle.includes(k)&&b[i+3]===rook&&!b[i+1]&&!b[i+2]&&!attacked(s,i+1,enemy)&&!attacked(s,i+2,enemy))push(i,i+2,{castle:"k"});
    if(s.castle.includes(q)&&b[i-4]===rook&&!b[i-1]&&!b[i-2]&&!b[i-3]&&!attacked(s,i-1,enemy)&&!attacked(s,i-2,enemy))push(i,i-2,{castle:"q"});
   }
  }else{const dirs=t==="b"?diag:t==="r"?orth:king;for(const [dr,dc] of dirs){let rr=r+dr,cc=f+dc;while(inside(rr,cc)){const to=at(rr,cc);push(i,to);if(b[to])break;rr+=dr;cc+=dc}}}
 }return list;
}
function apply(s,m){
 const b=s.b.slice(),p=b[m.from],c=s.turn,t=p.toLowerCase(),cap=b[m.to];b[m.from]=null;b[m.to]=m.promotion?(c==="w"?m.promotion.toUpperCase():m.promotion):p;
 if(m.ep)b[m.to+(c==="w"?8:-8)]=null;
 if(m.castle==="k"){b[m.from+1]=b[m.from+3];b[m.from+3]=null}
 if(m.castle==="q"){b[m.from-1]=b[m.from-4];b[m.from-4]=null}
 let rights=s.castle;
 if(t==="k")rights=rights.replace(c==="w"?/[KQ]/g:/[kq]/g,"");
 const corners={0:"q",7:"k",56:"Q",63:"K"};
 for(const i of [m.from,m.to])if(corners[i])rights=rights.replace(corners[i],"");
 return {b,turn:other(c),castle:rights,ep:m.double?(m.from+m.to)/2:-1,half:(t==="p"||cap||m.ep)?0:s.half+1,full:s.full+(c==="b"?1:0),last:{...m,p,cap:cap||(m.ep?(c==="w"?"p":"P"):null)}};
}
function legal(s){return pseudo(s).filter(m=>!check(apply(s,m),s.turn))}
function key(s){let f=fen(s).split(" ");if(s.ep>=0&&!legal(s).some(m=>m.ep))f[3]="-";return f.slice(0,4).join(" ")}
function insufficient(s){
 let pieces=s.b.map((p,i)=>({p,i})).filter(x=>x.p&&x.p.toLowerCase()!=="k");
 if(!pieces.length)return true;
 if(pieces.some(x=>!"bn".includes(x.p.toLowerCase())))return false;
 if(pieces.length===1)return true;
 return pieces.every(x=>x.p.toLowerCase()==="b")&&pieces.every(x=>((x.i>>3)+x.i%8)%2===((pieces[0].i>>3)+pieces[0].i%8)%2);
}
function status(s,reps){const ms=legal(s);if(!ms.length)return check(s)?{over:true,result:s.turn==="w"?"0–1":"1–0",winner:other(s.turn),reason:"Checkmate"}:{over:true,result:"½–½",reason:"Stalemate"};if(s.half>=100)return {over:true,result:"½–½",reason:"50-move rule"};if(insufficient(s))return {over:true,result:"½–½",reason:"Insufficient material"};if(reps&&(reps[key(s)]||0)>=3)return {over:true,result:"½–½",reason:"Threefold repetition"};return {over:false,check:check(s)}}
function san(s,m){
 const p=s.b[m.from],t=p.toLowerCase(),capture=!!s.b[m.to]||m.ep;
 let text=m.castle==="k"?"O-O":m.castle==="q"?"O-O-O":"";
 if(!text){if(t==="p")text=capture?FILES[m.from%8]:"";else{ text=p.toUpperCase();const same=legal(s).filter(x=>x.from!==m.from&&x.to===m.to&&s.b[x.from]===p);if(same.length){if(!same.some(x=>x.from%8===m.from%8))text+=FILES[m.from%8];else if(!same.some(x=>(x.from>>3)===(m.from>>3)))text+=8-(m.from>>3);else text+=square(m.from)}}
 text+=(capture?"x":"")+square(m.to)+(m.promotion?"="+m.promotion.toUpperCase():"")}
 const next=apply(s,m);if(check(next))text+=legal(next).length?"+":"#";return text;
}
function perft(s,d){if(d===0)return 1;let sum=0;for(const m of legal(s))sum+=perft(apply(s,m),d-1);return sum}
const api={START,FILES,color,other,square,index,fromFEN,fen,attacked,check,pseudo,apply,legal,status,san,key,perft};if(typeof module!=="undefined")module.exports=api;root.ChessLab=api;
})(globalThis);
