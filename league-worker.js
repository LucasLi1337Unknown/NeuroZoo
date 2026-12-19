importScripts("chess.js","worm-data.js","bots.js");
const C=ChessLab,B=ZooBots,A=B.animals;
self.onmessage=e=>{
 const random=B.rng(e.data.seed||17),league={games:[],rows:A.map(a=>({id:a.id,w:0,d:0,l:0,points:0,rating:1000})),done:false};
 const matchups=[];
 for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++)matchups.push((i+j)%2?[A[i].id,A[j].id]:[A[j].id,A[i].id]);
 for(let i=matchups.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[matchups[i],matchups[j]]=[matchups[j],matchups[i]]}
 for(const [white,black] of matchups){
  let s=C.fromFEN(),reps={[C.key(s)]:1},ply=0,status=C.status(s,reps),memory={w:B.memory(),b:B.memory()};
  while(!status.over&&ply<80){let m=B.choose(s,s.turn==="w"?white:black,memory[s.turn],random,true);if(!m)break;s=C.apply(s,m.move);ply++;const key=C.key(s);reps[key]=(reps[key]||0)+1;status=C.status(s,reps)}
  if(!status.over)status={over:true,result:"½–½",reason:"80-ply cap"};
  const w=league.rows.find(x=>x.id===white),b=league.rows.find(x=>x.id===black),score=status.winner==="w"?1:status.winner==="b"?0:.5;
  if(score===1){w.w++;b.l++}else if(score===0){w.l++;b.w++}else{w.d++;b.d++}
  w.points+=score;b.points+=1-score;const expected=1/(1+10**((b.rating-w.rating)/400)),delta=32*(score-expected);w.rating+=delta;b.rating-=delta;
  league.games.push({white,black,result:status.result,reason:status.reason,plies:ply});
  self.postMessage({type:"progress",league});
 }
 league.done=true;self.postMessage({type:"done",league});
};
