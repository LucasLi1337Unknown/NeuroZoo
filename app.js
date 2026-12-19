"use strict";
const C=ChessLab,B=ZooBots,A=B.animals,$=id=>document.getElementById(id),animal=id=>A.find(x=>x.id===id)||A[0];
const glyph={p:"♟",n:"♞",b:"♝",r:"♜",q:"♛",k:"♚"};
let selected="worm",mode="play",side="w",orientation="w",opponent="worm",white="human",black="worm",state=C.fromFEN(),reps={},history=[],snapshots=[],memories={},trace=null,sqSelected=-1,targets=[],timer=null,generation=0,paused=false,manualEnd=null,promotionMoves=null,recorded=false;
let record=readStorage("nz-record",{wins:0,draws:0,losses:0,beaten:[]});
let league=readStorage("nz-league",null),worker=null,toastTimer=null;
function readStorage(key,def){try{return JSON.parse(localStorage.getItem(key))||def}catch{return def}}
function saveStorage(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
function toast(message){$("toast").textContent=message;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2200)}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function renderSpecies(){
 $("species-list").innerHTML=A.map(a=>'<button class="species '+(selected===a.id?'active':'')+'" data-id="'+a.id+'" style="--animal:'+a.color+'"><span class="animal-avatar">'+a.icon+'</span><span class="species-main"><strong>'+a.name+'</strong><small>'+a.level+'</small></span><span class="dot"></span></button>').join("");
 document.querySelectorAll(".species").forEach(b=>b.onclick=()=>{selected=b.dataset.id;renderSpecies();if(!history.length){newGame();}else{toast(animal(selected).name+" selected for the next game");}});
}
function resetMem(){memories={w:B.memory(),b:B.memory()}}
function stopTimer(){generation++;clearTimeout(timer);timer=null}
function newGame(){
 stopTimer();state=C.fromFEN();reps={[C.key(state)]:1};history=[];snapshots=[];trace=null;sqSelected=-1;targets=[];manualEnd=null;recorded=false;paused=false;resetMem();opponent=selected;
 if(mode==="play"){side=$("side").value;side=side==="random"?(Math.random()<.5?"w":"b"):side;orientation=side;white=side==="w"?"human":opponent;black=side==="b"?"human":opponent}
 else{side=null;orientation="w";white=$("white-bot").value||"crow";black=opponent}
 $("watch-toggle").textContent="Pause";render();queueBot();
}
function actor(c){return c==="w"?white:black}
function finalStatus(){return manualEnd||C.status(state,reps)}
function playingHuman(){return mode==="play"&&actor(state.turn)==="human"&&!finalStatus().over}
function setMode(m){mode=m;document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===m));$("side-wrap").hidden=m!=="play";$("watch-wrap").hidden=m!=="watch";$("watch-toggle").hidden=m!=="watch";$("undo").hidden=m!=="play";$("resign").hidden=m!=="play";newGame()}
function renderBoard(){
 const board=$("board"),check=C.check(state),checkSq=state.b.indexOf(state.turn==="w"?"K":"k");
 let html="";for(let v=0;v<64;v++){const i=orientation==="w"?v:63-v,r=i>>3,c=i%8,p=state.b[i],last=state.last&&(state.last.from===i||state.last.to===i),isTarget=targets.some(m=>m.to===i),cls=["sq",(r+c)%2?"dark":"light",i===sqSelected?"selected":"",last?"last":"",isTarget?"target":"",isTarget&&p?"capture":"",check&&i===checkSq?"check":""].join(" ");
  html+='<button class="'+cls+'" data-square="'+i+'" aria-label="'+C.square(i)+(p?" "+(C.color(p)==="w"?"White":"Black")+" "+({p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"}[p.toLowerCase()]):"")+'">'+(v%8===0?'<span class="coordinate rank">'+(8-r)+'</span>':'')+(v>=56?'<span class="coordinate file">'+C.FILES[c]+'</span>':'')+(p?'<span class="piece '+(C.color(p)==="w"?"white":"black")+'">'+art(p)+'</span>':'')+'</button>';
 }board.innerHTML=html;board.querySelectorAll(".sq").forEach(el=>{el.onclick=()=>clickSquare(+el.dataset.square)});
}
function clickSquare(i){
 if(!playingHuman())return;
 const moves=targets.filter(m=>m.to===i);
 if(moves.length){if(moves.length>1&&moves.every(m=>m.promotion)){promotionMoves=moves;$("promotion-buttons").innerHTML=moves.map(m=>'<button data-prom="'+m.promotion+'">'+art(m.promotion)+'</button>').join("");$("promotion-buttons").querySelectorAll("button").forEach(b=>b.onclick=()=>{const m=promotionMoves.find(x=>x.promotion===b.dataset.prom);promotionMoves=null;$("promotion").close();commit(m);queueBot()});$("promotion").showModal();return}commit(moves[0]);queueBot();return}
 if(state.b[i]&&C.color(state.b[i])===state.turn){if(i===sqSelected){sqSelected=-1;targets=[]}else{sqSelected=i;targets=C.legal(state).filter(m=>m.from===i)}}else{sqSelected=-1;targets=[]}renderBoard();
}
function commit(m,botTrace=null){
 if(!m||finalStatus().over)return;
 snapshots.push({state,reps:{...reps},trace,memories:JSON.parse(JSON.stringify(memories))});
 const note=C.san(state,m),c=state.turn,id=actor(c);
 state=C.apply(state,m);reps[C.key(state)]=(reps[C.key(state)]||0)+1;history.push({san:note,c,id,m});sqSelected=-1;targets=[];
 if(botTrace)trace=botTrace;render();
}
function queueBot(){
 clearTimeout(timer);timer=null;const end=finalStatus();if(end.over||paused||actor(state.turn)==="human")return;
 const g=generation,delay=Number($("speed").value)||450;
 timer=setTimeout(()=>{if(g!==generation||paused||finalStatus().over)return;const c=state.turn,id=actor(c),picked=B.choose(state,id,memories[c]);if(!picked)return;commit(picked.move,picked.trace);queueBot()},delay);
}
function renderPlayers(){
 for(const [position,c] of [["top",C.other(orientation)],["bottom",orientation]]){
  const id=actor(c),human=id==="human",a=animal(id),turn=state.turn===c&&!finalStatus().over;
  $(position+"-avatar").textContent=human?"♟":a.icon;$(position+"-avatar").classList.toggle("human",human);
  $(position+"-name").textContent=human?"You":a.name;$(position+"-sub").textContent=(human?"Human player":a.tag)+" · "+(c==="w"?"White":"Black");
  const ind=$(position+"-turn");ind.classList.toggle("active",turn);ind.textContent=finalStatus().over?"Finished":turn?(human?"Your turn":paused?"Paused":"Thinking…"):"Waiting";
 }
 const end=finalStatus();$("game-status").innerHTML='<span class="live-dot"></span> '+esc(end.over?end.reason+" · "+end.result:(state.turn==="w"?"White":"Black")+" to move"+(end.check?" · Check":""));
 $("undo").disabled=!history.length||recorded;$("resign").disabled=end.over;$("watch-toggle").disabled=end.over;
 if(end.over&&!recorded&&mode==="play"){recorded=true;if(end.winner===side){record.wins++;if(!record.beaten.includes(opponent))record.beaten.push(opponent);toast("Victory against "+animal(opponent).name+"!")}else if(end.winner){record.losses++}else record.draws++;saveStorage("nz-record",record);renderRecord()}
}
function renderMoves(){
 $("ply-count").textContent=history.length+" half-moves";
 let rows=[];for(let i=0;i<history.length;i+=2)rows.push('<div class="move-row"><span>'+(i/2+1)+'.</span><span>'+esc(history[i].san)+'</span><span>'+esc(history[i+1]?.san||"")+'</span></div>');
 $("move-log").innerHTML=rows.join("")||'<p class="empty muted">Moves appear here.</p>';$("move-log").scrollTop=$("move-log").scrollHeight;
}
function renderLab(){
 const id=trace?.id||(mode==="watch"?opponent:actor(C.other(side||"w"))),a=animal(id);
 $("lab-model").textContent=a.name+" · "+(id==="worm"?"recorded graph":"decision schematic");
 $("model-tag").textContent=id==="worm"?"DATA SUBGRAPH":"SYNTHETIC";$("model-tag").classList.toggle("synthetic",id!=="worm");
 $("model-method").textContent=a.method;$("model-desc").textContent=a.desc;
 $("network-note").textContent=trace?"Move evaluated":"Awaiting model move";
 $("network-count").textContent=id==="worm"?"64 nodes · 1,019 edges":"Feature scoring schematic";
 const signals=trace?.signals||[0,0,0,0,0];$("signals").innerHTML=a.axes.map((label,i)=>'<div class="signal"><span>'+esc(label)+'</span><div class="track"><div class="fill" style="width:'+Math.round(signals[i]*100)+'%;background:'+a.color+'"></div></div><span class="val">'+(trace?Math.round(signals[i]*100)+"%":"–")+'</span></div>').join("");
 $("considered").textContent=trace?trace.considered+" / "+trace.legal+" moves":"—";
 $("candidates").innerHTML=trace?trace.top.map((x,i)=>'<div class="candidate"><span>'+(i===0?"✓ ":"") +esc(x.move)+'</span><span>'+(x.score>0?"+":"")+x.score.toFixed(2)+'</span></div>').join(""):'<span class="muted">Play a move to see the model’s choices.</span>';
 $("trace-detail").textContent=trace?.detail||"Scores are model-specific, not standardized centipawns.";drawNetwork(a,trace)
}
let animation;
function drawNetwork(a,t){
 cancelAnimationFrame(animation);
 const canvas=$("network"),ctx=canvas.getContext("2d"),worm=a.id==="worm",rng=B.rng(873),pts=[],edges=[],frames=t?.frames||[t?.signals||Array(5).fill(0)];
 canvas.width=840;canvas.height=585;ctx.scale(1.5,1.5);
 if(worm){
 for(let i=0;i<64;i++)pts.push([40+480*rng(),52+286*rng()]);
 for(let k=0;k<95;k++){
 const ds=pts.map(()=>[0,0]);
 function force(i,j,f){let x=pts[i][0]-pts[j][0],y=pts[i][1]-pts[j][1];ds[i][0]+=x*f;ds[i][1]+=y*f;ds[j][0]-=x*f;ds[j][1]-=y*f}
 for(let i=0;i<64;i++)for(let j=0;j<i;j++)force(i,j,85/(10+(pts[i][0]-pts[j][0])**2+(pts[i][1]-pts[j][1])**2));
 for(const [u,v,w] of B.worm.edges)force(u,v,-.00055*Math.sqrt(w));
 pts.forEach((p,i)=>p.forEach((x,j)=>p[j]=Math.max(j?53:26,Math.min(j?337:534,x+Math.max(-5,Math.min(5,ds[i][j]))))));
 }
 edges.push(...B.worm.edges.filter(e=>e[0]!==e[1]).sort((x,y)=>y[2]-x[2]).slice(0,175));
 }else{
 for(let j=0;j<5;j++){pts.push([90,60+j*66]);pts.push([300,60+j*66]);edges.push([j*2,j*2+1,12],[j*2+1,10,9])}pts.push([480,192])
 }
 const start=performance.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function paint(now){
 let phase=reduce?frames.length-1:Math.min(frames.length-1,(now-start)/400),k=Math.floor(phase),u=phase-k;
 const vals=pts.map((_,i)=>{let j=worm?i:Math.min(4,i>>1);return frames[k][j]*(1-u)+frames[Math.min(k+1,frames.length-1)][j]*u});
 ctx.fillStyle='#091219';ctx.fillRect(0,0,560,390);
 for(const [i,j,w] of edges){const [x,y]=pts[i],[X,Y]=pts[j],amp=Math.abs(vals[i]),c=vals[i]<0?'123,174,255':'111,232,191',mx=(x+X)/2+(Y-y)*.15,my=(y+Y)/2-(X-x)*.15;
 ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(mx,my,X,Y);ctx.strokeStyle='rgba('+c+','+(.12+amp*.45)+')';ctx.lineWidth=Math.min(2,.38+Math.sqrt(w)*.13);ctx.stroke();
 if(u&&amp>.18){ctx.fillStyle='rgba('+c+',.9)';ctx.beginPath();ctx.arc(x*(1-u)**2+2*mx*u*(1-u)+X*u*u,y*(1-u)**2+2*my*u*(1-u)+Y*u*u,2,0,7);ctx.fill()}
 }
 pts.forEach(([x,y],i)=>{let v=vals[i],size=3+Math.abs(v)*7,c=v<0?'#8bb6ff':'#82e6bf';ctx.shadowColor=c;ctx.shadowBlur=4+size;ctx.fillStyle=t?c:'#679a90';ctx.beginPath();ctx.arc(x,y,size,0,7);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#dce9e7';ctx.font='15px monospace';if(worm&&i<4)ctx.fillText(B.worm.nodes[i],Math.min(505,x+9),y-9);if(!worm&&i%2===0)ctx.fillText(i===10?'Score':Math.round(v*100)+'%',x-57,y+5)});
 if(worm){$("network-note").textContent=t?'Pass '+k+' / 4 · replay':'Roundworm wiring';$("network-count").textContent='175 strongest links shown · 1,019 used'}
 if(phase<frames.length-1)animation=requestAnimationFrame(paint);
 }paint(start);
}
function render(){renderBoard();renderPlayers();renderMoves();renderLab()}
function undo(){if(mode!=="play"||!history.length||recorded)return;stopTimer();do{const prev=snapshots.pop();history.pop();state=prev.state;reps=prev.reps;trace=prev.trace;memories=prev.memories}while(history.length&&state.turn!==side);sqSelected=-1;targets=[];manualEnd=null;render();queueBot()}
function pgn(){const end=finalStatus(),res=end.over?end.result.replaceAll("–","-").replaceAll("½","1/2"):"*";let rows=[];for(let i=0;i<history.length;i+=2)rows.push((i/2+1)+". "+history[i].san+" "+(history[i+1]?.san||""));return '[Event "NeuroZoo"]\n[White "'+(white==="human"?"Human":animal(white).name)+'"]\n[Black "'+(black==="human"?"Human":animal(black).name)+'"]\n[Result "'+res+'"]\n\n'+rows.join(" ")+" "+res}
$("new-game").onclick=newGame;$("undo").onclick=undo;$("flip").onclick=()=>{orientation=C.other(orientation);render()};$("resign").onclick=()=>{if(mode!=="play"||finalStatus().over)return;stopTimer();manualEnd={over:true,winner:C.other(side),reason:"Resignation",result:side==="w"?"0–1":"1–0"};render()};
$("watch-toggle").onclick=()=>{paused=!paused;$("watch-toggle").textContent=paused?"Resume":"Pause";clearTimeout(timer);timer=null;render();if(!paused)queueBot()};
$("side").onchange=()=>newGame();$("white-bot").onchange=()=>newGame();$("speed").onchange=()=>queueBot();$("promotion-cancel").onclick=()=>{promotionMoves=null;$("promotion").close()};$("copy-pgn").onclick=async()=>{try{await navigator.clipboard.writeText(pgn());toast("PGN copied")}catch{toast("Clipboard unavailable in this browser")}};
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{if(mode!==b.dataset.mode)setMode(b.dataset.mode)});
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===b.dataset.tab));if(b.dataset.tab==="league"){renderLeague();renderRecord()}});
function blankLeague(){return{games:[],rows:A.map(a=>({id:a.id,w:0,d:0,l:0,points:0,rating:1000})),done:false}}
function renderLeague(){
 const l=league||blankLeague(),rows=[...l.rows].sort((a,b)=>b.points-a.points||b.rating-a.rating);$("standings").innerHTML=rows.map((r,i)=>{const a=animal(r.id);return '<tr><td class="ranknum">'+(i+1)+'</td><td>'+a.icon+' '+a.name+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+r.points+'</td><td>'+(l.games.length?Math.round(r.rating):"—")+'</td></tr>'}).join("");
 $("league-progress").textContent=l.done?"COMPLETE":worker?l.games.length+" / 36 RUNNING":l.games.length?l.games.length+" / 36 · STOPPED":"NOT RUN";$("progress-bar").style.width=(l.games.length/36*100)+"%";$("start-league").disabled=!!worker;$("stop-league").disabled=!worker;
 $("match-feed").innerHTML=l.games.slice().reverse().map(g=>'<div class="match-item"><div>'+animal(g.white).icon+' '+animal(g.white).name+' vs '+animal(g.black).icon+' '+animal(g.black).name+'<small>'+esc(g.reason)+' · '+g.plies+' plies</small></div><strong>'+g.result+'</strong></div>').join("")||'<p class="empty muted">Start a league to see results.</p>';
}
function renderRecord(){$("record-grid").innerHTML=[["Wins",record.wins],["Draws / losses",record.draws+" / "+record.losses],["Species defeated",record.beaten.length+" / 9"]].map(([k,v])=>'<div class="record-stat"><span>'+k+'</span><strong>'+v+'</strong></div>').join("")}
$("start-league").onclick=()=>{if(worker)return;league=blankLeague();worker=new Worker("league-worker.js");worker.onmessage=e=>{if(e.data.type==="progress"||e.data.type==="done"){league=e.data.league;saveStorage("nz-league",league);if(e.data.type==="done"){worker.terminate();worker=null;toast("All 36 league matches finished")}renderLeague()}};worker.onerror=e=>{worker?.terminate();worker=null;toast("League worker stopped: "+e.message);renderLeague()};worker.postMessage({seed:20261219});renderLeague()};
$("stop-league").onclick=()=>{if(worker){worker.terminate();worker=null;saveStorage("nz-league",league);renderLeague();toast("League stopped")}};
$("white-bot").innerHTML=A.map(a=>'<option value="'+a.id+'">'+a.icon+" "+a.name+'</option>').join("");$("white-bot").value="crow";
$("model-grid").innerHTML=A.map(a=>'<article class="panel model-card"><div class="model-card-head"><div class="animal-avatar" style="--animal:'+a.color+'">'+a.icon+'</div><div><h3>'+a.name+'</h3><small>'+a.tag+'</small></div></div><p>'+a.method+'</p></article>').join("");
renderSpecies();renderLeague();renderRecord();newGame();
