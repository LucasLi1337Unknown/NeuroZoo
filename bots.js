(function(root){
"use strict";
const C=root.ChessLab||(typeof require!=="undefined"?require("./chess.js"):null);
const W=typeof WORM_DATA!=="undefined"?WORM_DATA:(typeof require!=="undefined"?require("./worm-data.js"):null);
const A=[
 {id:"worm",name:"Roundworm",latin:"C. elegans",icon:"🪱",color:"#b7dd89",tag:"Research-data subgraph",level:"1 · Reflex",desc:"Signals travel through an actual 64-node neural wiring subgraph. A synthetic encoder and decoder translate chess moves into and out of the network.",method:"Weighted recurrent graph · 64 recorded neural nodes",axes:["Capture signal","Central signal","Safety signal","Movement signal","Readout"],difficulty:1},
 {id:"fly",name:"Fruit fly",latin:"D. melanogaster",icon:"🪰",color:"#c9d8ae",tag:"Synthetic model",level:"2 · Reflex",desc:"A fast visual reflex model that chases attractive targets and sometimes avoids threats.",method:"Stochastic visual salience + escape reflex",axes:["Target","Vision","Escape","Motion","Choice"],difficulty:1},
 {id:"ant",name:"Ant",latin:"Formicidae",icon:"🐜",color:"#f3a467",tag:"Synthetic model",level:"2 · Swarm",desc:"Places virtual pheromone traces on squares and favors promising local moves, then lets the traces decay.",method:"Pheromone reinforcement + local search",axes:["Reward","Trail","Safety","Explore","Choice"],difficulty:2},
 {id:"bee",name:"Honeybee",latin:"Apis mellifera",icon:"🐝",color:"#f4c66b",tag:"Synthetic model",level:"3 · Pattern",desc:"Scores movement patterns, central squares and safe captures, then samples promising options.",method:"Pattern recognition + weighted sampling",axes:["Pattern","Center","Reward","Risk","Choice"],difficulty:2},
 {id:"spider",name:"Spider",latin:"Araneae",icon:"🕷️",color:"#d2a6f8",tag:"Synthetic model",level:"4 · Traps",desc:"Builds a virtual web of attacks, prioritizing forks, threats and forcing moves over quiet play.",method:"Threat network + tactical trap scoring",axes:["Threat","Fork","Check","Safety","Choice"],difficulty:3},
 {id:"octopus",name:"Octopus",latin:"Octopoda",icon:"🐙",color:"#ed8fc2",tag:"Synthetic model",level:"5 · Ensemble",desc:"Eight virtual agents evaluate material, safety, center, mobility and threats independently. Their votes select a move.",method:"Eight-agent ensemble voting",axes:["Material","Defense","Position","Attack","Consensus"],difficulty:3},
 {id:"crow",name:"Crow",latin:"Corvus",icon:"🐦‍⬛",color:"#89b4ef",tag:"Synthetic model",level:"6 · Planner",desc:"Looks ahead at your best reply, scoring candidate moves with a two-ply tactical search.",method:"Selective minimax · two plies",axes:["Material","Search","Safety","Position","Choice"],difficulty:4},
 {id:"dolphin",name:"Dolphin",latin:"Delphinidae",icon:"🐬",color:"#65d0ea",tag:"Synthetic model",level:"6 · Adaptive",desc:"Adjusts its priorities depending on material balance, favors safe plans and avoids repeating its own moves.",method:"Adaptive evaluation + reply search",axes:["Material","Adaptation","Risk","Memory","Choice"],difficulty:4},
 {id:"chimp",name:"Chimpanzee",latin:"Pan troglodytes",icon:"🐒",color:"#e8ad86",tag:"Synthetic model",level:"7 · Planner",desc:"Combines tactical lookahead, development, material and move history into a stronger selective search.",method:"Selective minimax + move memory",axes:["Search","Material","Development","Memory","Choice"],difficulty:5}
];
const values={p:1,n:3.15,b:3.3,r:5,q:9,k:0}, val=p=>p?values[p.toLowerCase()]||0:0, clamp=(x,min,max)=>Math.min(max,Math.max(min,x)), center=i=>1-(Math.abs((i>>3)-3.5)+Math.abs(i%8-3.5))/7;
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
function memory(){return{trail:Array(64).fill(0),visits:{},last:null}}
function evalPos(s,c){
 let score=0;
 for(let i=0;i<64;i++){const p=s.b[i];if(!p)continue;const t=p.toLowerCase(),own=C.color(p),sign=own===c?1:-1;
  const advancement=own==="w"?6-(i>>3):(i>>3)-1;
  let pos=t==="p"?0.048*advancement+0.11*center(i):"nb".includes(t)?0.32*center(i):t==="q"?0.07*center(i):0;
  if(t==="k")pos=s.full<20?-.20*center(i):.20*center(i);
  score+=sign*(val(p)+pos)
 }return score;
}
function features(s,m,mem){
 const p=s.b[m.from],c=s.turn,n=C.apply(s,m),t=p.toLowerCase(),capture=val(s.b[m.to])+(m.ep?1:0),danger=C.attacked(n,m.to,C.other(c)),guard=C.attacked(n,m.to,c);
 const safety=danger?-(val(p)||2)*(guard?.53:1):0;
 const dev=(t==="n"||t==="b")&&((m.from>>3)===(c==="w"?7:0))?.8:0;
 const promotion=m.promotion?val(m.promotion)-1:0;
 let threats=0,fork=0;
 for(let i=0;i<64;i++){const x=n.b[i];if(x&&C.color(x)!==c&&val(x)>1&&C.attacked(n,i,c)){threats+=val(x)*.12;fork++}}
 return {m,n,capture,promotion,center:center(m.to),safety,dev,check:C.check(n)?1:0,threat:threats,fork,material:evalPos(n,c),trail:mem.trail[m.to]||0,repeat:mem.visits[C.square(m.from)+C.square(m.to)]||0,advance:t==="p"?Math.abs((m.from>>3)-(m.to>>3))*.12:0};
}
function replyValue(f,c){
 const replies=C.legal(f.n);if(!replies.length)return C.check(f.n)?1000:0;
 let worst=Infinity;
 for(const r of replies){const after=C.apply(f.n,r);const v=evalPos(after,c);if(v<worst)worst=v}
 return worst;
}
function wormSignal(f,random){
 const {nodes,edges}=W,N=nodes.length, signal=[f.capture/9, f.center, f.safety/9, f.dev, f.check, f.threat/6, f.advance, f.promotion/8, (f.m.to%8)/7, (f.m.to>>3)/7];
 let a=nodes.map((_,i)=>Math.tanh(signal[i%signal.length]*(i%3===0?-0.65:0.85)+0.12*Math.sin((i+1)*(f.m.from+1)*.23)));
 const frames=[a];const sums=Array(N).fill(0);for(const [src,dst,w] of edges)sums[dst]+=w;
 for(let t=0;t<4;t++){const next=Array(N).fill(0);for(const [src,dst,w] of edges)next[dst]+=a[src]*w;for(let i=0;i<N;i++){const input=signal[i%signal.length]*(i%3===0?-.34:.43);next[i]=Math.tanh(.30*a[i]+.9*next[i]/Math.max(1,sums[i])+input)}a=next;frames.push(a)}
 let readout=0;for(let i=0;i<N;i++)readout+=a[i]*Math.sin((i+3)*2.19);readout/=Math.sqrt(N);
 return{a,frames,readout,score:readout*3+f.capture*.38+f.safety*.16+random()*.62};
}
function base(f){return f.capture+f.promotion+f.safety*.7+f.center*.23+f.dev*.25+f.check*.25+f.advance}
function choose(s,id,memoryState=memory(),random=Math.random,fast=false){
 const animal=A.find(x=>x.id===id)||A[0],mem=memoryState,ms=C.legal(s);if(!ms.length)return null;
 const featuresList=ms.map(m=>features(s,m,mem));let scored=[];
 if(id==="octopus"){
  const brains=[f=>f.capture+f.promotion+f.safety*.8,f=>f.safety+f.dev,f=>f.center+f.dev*.7,f=>f.check+f.threat*.3,f=>f.threat+f.fork*.12,f=>f.material,f=>f.advance+f.center*.2,f=>-f.repeat+f.safety*.3+f.capture*.3];
  const scores=featuresList.map(()=>0),votes=featuresList.map(()=>0);
  for(const agent of brains){const ranked=featuresList.map((f,i)=>({i,v:agent(f)+random()*.08})).sort((a,b)=>b.v-a.v);for(let j=0;j<Math.min(6,ranked.length);j++)scores[ranked[j].i]+=6-j;votes[ranked[0].i]++}
  scored=featuresList.map((f,i)=>({f,score:scores[i]/8+base(f)*.35,votes:votes[i]}))
 }else if(id==="worm"){scored=featuresList.map(f=>{const w=wormSignal(f,random);return{f,score:w.score,frames:w.frames,network:w.a,readout:w.readout}})}
 else if(["crow","dolphin","chimp"].includes(id)){
  const shortlist=featuresList.map(f=>({f,pre:base(f)+(id==="chimp"?f.material*.20:0)-f.repeat*.15})).sort((a,b)=>b.pre-a.pre).slice(0,fast?6:id==="chimp"?14:10);
  const balance=evalPos(s,s.turn);scored=shortlist.map(({f})=>{const look=replyValue(f,s.turn);let score=look;
   if(id==="crow")score+=f.center*.20+f.dev*.30+f.check*.08;
   if(id==="dolphin")score+=f.safety*(balance>0?.35:.17)+f.center*.25+f.dev*.18-f.repeat*.65+f.check*(balance<0?.26:.05);
   if(id==="chimp")score+=f.center*.22+f.dev*.38+f.check*.15+f.promotion*.08-f.repeat*.45+(f.m.castle?.30:0);
   return {f,score:score+random()*.05,look}
  })
 }else scored=featuresList.map(f=>{
  let score=0;
  if(id==="fly")score=f.capture*.50+f.center*.20+f.safety*.26+f.check*.16+random()*1.65;
  if(id==="ant")score=f.capture*.85+f.promotion+f.safety*.48+f.trail*.18+f.center*.35+f.dev*.25+random()*.5;
  if(id==="bee")score=f.capture+f.promotion+f.center*.65+f.dev*.60+f.safety*.70+f.advance+random()*.35;
  if(id==="spider")score=f.capture+f.promotion+f.threat*.7+f.fork*.20+f.check*.6+f.safety*.70+f.dev*.20+random()*.16;
  return{f,score}
 });
 scored.sort((a,b)=>b.score-a.score);const win=scored[0],f=win.f;
 mem.trail=mem.trail.map(x=>x*.94);mem.trail[f.m.to]+=1+Math.min(3,f.capture);const moveKey=C.square(f.m.from)+C.square(f.m.to);mem.visits[moveKey]=(mem.visits[moveKey]||0)+1;mem.last=moveKey;
 let raw=[clamp(f.capture/5,0,1),clamp(f.center,0,1),clamp(1+f.safety/5,0,1),clamp(f.threat/4+f.check*.4+f.dev*.3,0,1),.5+Math.tanh(win.score/4)*.48];
 if(id==="worm")raw=[clamp(f.capture/5,0,1),f.center,clamp(1+f.safety/5,0,1),clamp(f.advance+f.dev,0,1),.5+Math.tanh(win.readout)*.49];
 if(id==="ant")raw=[clamp(f.capture/5,0,1),clamp(f.trail/3,0,1),clamp(1+f.safety/5,0,1),f.center,raw[4]];
 if(id==="spider")raw=[clamp(f.threat/4,0,1),clamp(f.fork/5,0,1),f.check,clamp(1+f.safety/5,0,1),raw[4]];
 if(id==="octopus")raw=[clamp(f.capture/5,0,1),clamp(1+f.safety/5,0,1),f.center,clamp(f.threat/4,0,1),win.votes/8];
 if(win.look!==undefined)raw=[.5+Math.tanh(f.material/6)*.48,.5+Math.tanh(win.look/6)*.48,clamp(1+f.safety/5,0,1),clamp(f.dev+f.center/2,0,1),raw[4]];
 return {move:f.m,trace:{id,score:win.score,considered:scored.length,legal:ms.length,signals:raw,frames:win.frames,network:win.network||null,top:scored.slice(0,4).map(x=>({move:C.square(x.f.m.from)+C.square(x.f.m.to),score:x.score})),detail:id==="worm"?"Four activation passes over recorded connectivity; synthetic readout.":win.look!==undefined?"Evaluated the opponent’s strongest material reply.":id==="octopus"?win.votes+" / 8 agents placed this move first.":"Ranked legal moves using "+animal.method.toLowerCase()+".",feature:f}};
}
const api={animals:A,choose,memory,rng,evalPos,worm:W};root.ZooBots=api;if(typeof module!=="undefined")module.exports=api;
})(globalThis);
