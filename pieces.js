const forms={
p:'M20 48Q28 41 27 31A11 11 0 1 1 37 31Q36 41 44 48Z',
r:'M17 48L21 25L15 20V9H22V15H28V9H36V15H42V9H49V20L43 25L47 48Z',
b:'M17 48Q27 42 25 36Q8 28 32 9L37 14L29 26L40 18Q52 30 39 36Q37 42 47 48Z',
n:'M15 48Q16 38 27 33Q36 29 35 22L21 31L13 30L10 24L23 11L23 5L31 10Q51 11 50 48Z',
q:'M19 47L9 17L23 29L20 12L29 26L32 8L36 26L44 12L41 29L55 17L45 47Z',
k:'M20 47Q2 22 17 20Q24 18 32 29Q40 18 47 20Q62 22 44 47Z M29 24V15H23V10H29V4H35V10H41V15H35V24L32 29Z'};
function art(p){
const t=p.toLowerCase(),w=p===p.toUpperCase(),ink='#17212b',fill=w?'#fffbeb':'#202c39',line=w?ink:'#ced9e1';
return '<svg aria-hidden="true" viewBox="0 0 64 64" fill="'+fill+'" stroke="'+ink+'" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="'+forms[t]+'"/>'+
(t==='q'?[[9,17],[20,12],[32,8],[44,12],[55,17]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3"/>').join(''):t==='b'?'<circle cx="32" cy="8" r="3.6"/>':'')+
'<path d="M18 46H46L51 53V57H13V53Z"/><path stroke="'+line+'" stroke-width="1.8" fill="none" d="M18 52H46 M21 46H43 '+({r:'M21 24H43',k:'M32 30V38 M20 41Q32 36 44 41',q:'M21 40Q32 36 43 40',b:'M25 36H39',n:'M25 17L27 16 M16 25L17 24 M35 15Q45 20 44 35',p:''}[t])+'"/></svg>'
}
