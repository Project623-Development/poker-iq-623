/* Poker IQ 623: educational, heads-up, play-chip practice. */
(()=>{'use strict';
const names=['Texas Hold’em','Five-Card Draw','Omaha','Pineapple','Crazy Pineapple','Seven-Card Stud','Omaha Hi-Lo','Razz','2-7 Triple Draw','Short Deck Hold’em','Badugi','H.O.R.S.E.','8-Game Mix','Stud Hi-Lo','No-Limit Hold’em','Pot-Limit Omaha'];
const rules={
0:{type:'community',n:2},1:{type:'draw',n:5,draws:1},2:{type:'community',n:4,omaha:true},3:{type:'community',n:3,discard:'before'},4:{type:'community',n:3,discard:'flop'},5:{type:'stud',n:3},6:{type:'community',n:4,omaha:true,hilo:true},7:{type:'stud',n:3,low:'a5'},8:{type:'draw',n:5,draws:3,low:'27'},9:{type:'community',n:2,short:true},10:{type:'draw',n:4,draws:3,low:'badugi'},13:{type:'stud',n:3,hilo:true},14:{type:'community',n:2},15:{type:'community',n:4,omaha:true}};
const rotations={11:[0,6,7,5,13],12:[8,0,6,7,5,13,14,15]};
const suits=['♠','♥','♣','♦'], ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const value=c=>ranks.indexOf(c.slice(0,-1))+2;
const lowValue=c=>value(c)===14?1:value(c);
const compare=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){let d=(a[i]||0)-(b[i]||0);if(d)return Math.sign(d)}return 0};
function combinations(a,k){if(k===0)return [[]];if(k>a.length)return [];return a.flatMap((x,i)=>combinations(a.slice(i+1),k-1).map(t=>[x,...t]))}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deck(short=false){return shuffle(ranks.slice(short?4:0).flatMap(r=>suits.map(s=>r+s)))}
function groups(v){return [...new Set(v)].map(n=>[v.filter(x=>x===n).length,n]).sort((a,b)=>b[0]-a[0]||b[1]-a[1])}
function high(cards,short=false,wheel=true){
 const v=cards.map(value).sort((a,b)=>b-a),g=groups(v),distinct=new Set(v).size===5,flush=cards.every(c=>c.slice(-1)===cards[0].slice(-1));
 let straight=distinct&&v[0]-v[4]===4?v[0]:0;
 if(wheel&&distinct&&v.join(',')===(short?'14,9,8,7,6':'14,5,4,3,2'))straight=short?9:5;
 let score,label;
 if(flush&&straight){score=[8,straight];label=straight===14?'Royal flush':'Straight flush'}
 else if(g[0][0]===4){score=[7,g[0][1],g[1][1]];label='Four of a kind'}
 else if(g[0][0]===3&&g[1][0]===2){score=[short?5:6,g[0][1],g[1][1]];label='Full house'}
 else if(flush){score=[short?6:5,...v];label='Flush'}
 else if(straight){score=[4,straight];label='Straight'}
 else if(g[0][0]===3){score=[3,...g.map(x=>x[1])];label='Three of a kind'}
 else if(g[0][0]===2&&g[1][0]===2){score=[2,...g.map(x=>x[1])];label='Two pair'}
 else if(g[0][0]===2){score=[1,...g.map(x=>x[1])];label='One pair'}
 else{score=[0,...v];label='High card'}
 return {score,label,cards};
}
function a5(cards,qualify=false){const v=cards.map(lowValue).sort((a,b)=>b-a),g=groups(v);if(qualify&&(g.length!==5||v[0]>8))return null;
 let cat=g[0][0]===4?5:g[0][0]===3&&g[1][0]===2?4:g[0][0]===3?3:g[0][0]===2&&g[1][0]===2?2:g[0][0]===2?1:0;
 return {score:[-cat,...(cat?g.map(x=>-x[1]):v.map(x=>-x))],label:cat?'Paired low':v.map(n=>n===1?'A':n===13?'K':n===12?'Q':n===11?'J':n).join('-')+' low',cards}
}
function deuce(cards){const h=high(cards,false,false);return {score:h.score.map(n=>-n),label:h.score[0]?'Low with '+h.label.toLowerCase():cards.map(value).sort((a,b)=>b-a).map(n=>ranks[n-2]).join('-')+' low',cards}}
function best(arr){return arr.filter(Boolean).reduce((a,b)=>!a||compare(b.score,a.score)>0?b:a,null)}
function badugi(cards){let candidates=[];for(let k=1;k<=cards.length;k++)for(const c of combinations(cards,k)){if(new Set(c.map(lowValue)).size===k&&new Set(c.map(x=>x.slice(-1))).size===k){let v=c.map(lowValue).sort((a,b)=>b-a);candidates.push({score:[k,...v.map(x=>-x)],label:(k===4?'Badugi':k+'-card hand')+' · '+v.map(n=>n===1?'A':ranks[n-2]).join('-'),cards:c})}}return best(candidates)}
function evaluate(hand,board,r){if(r.low==='badugi')return {main:badugi(hand),low:null};
 const candidates=r.omaha?combinations(hand,2).flatMap(a=>combinations(board,3).map(b=>a.concat(b))):combinations(r.type==='community'?hand.concat(board):hand,5);
 return {main:best(candidates.map(c=>r.low==='a5'?a5(c):r.low==='27'?deuce(c):high(c,r.short))),low:r.hilo?best(candidates.map(c=>a5(c,true))):null};
}
function botDiscard(hand,r,one=false){
 if(one){let order=hand.map((c,i)=>({i,v:value(c),pairs:hand.filter(x=>value(x)===value(c)).length})).sort((a,b)=>a.pairs-b.pairs||a.v-b.v);return [order[0].i]}
 let keep=[];
 if(r.low==='badugi'){let b=badugi(hand);keep=b.cards}
 else if(r.low==='27'){let used=new Set();keep=hand.slice().sort((a,b)=>value(a)-value(b)).filter(c=>{let v=value(c);if(v>9||used.has(v))return false;used.add(v);return true});if(keep.length===5&&high(keep,false,false).score[0]>0)keep.pop()}
 else {let g=groups(hand.map(value));const bestHand=high(hand);if(bestHand.score[0]>=4)return [];keep=hand.filter(c=>g.some(x=>x[0]>=2&&x[1]===value(c)));if(!keep.length)keep=hand.slice().sort((a,b)=>value(b)-value(a)).slice(0,2)}
 return hand.map((c,i)=>keep.includes(c)?-1:i).filter(i=>i>=0).slice(0,5)
}
let state=null, selectedMode=0,rotPos=0,container=null,history={hands:0,wins:0,ties:0};
try{history=Object.assign(history,JSON.parse(localStorage.getItem('poker-iq-practice-v1')||'{}'))}catch{}
function persist(){try{localStorage.setItem('poker-iq-practice-v1',JSON.stringify(history))}catch{}}
function newHand(mode,position=0){
 const variant=rotations[mode]?rotations[mode][position%rotations[mode].length]:mode,r=rules[variant],d=deck(r.short);
 const s={mode,position,variant,r,deck:d,hand:[],bot:[],board:[],street:0,draw:0,phase:r.discard==='before'?'discard':'bet',selected:[],pot:4,you:2,opp:2,owed:0,log:['Both players contribute 2 practice chips.'],result:null,botAction:''};
 for(let i=0;i<r.n;i++){s.hand.push(d.pop());s.bot.push(d.pop())}
 if(s.phase==='bet')prepareBet(s);return s
}
function betSize(s){return s.street>=2||s.draw>=2?4:2}
function contribution(s,side,amt){s[side]+=amt;s.pot+=amt}
function prepareBet(s){s.phase='bet';s.selected=[];s.owed=0;const b=betSize(s);if(Math.random()<.35){contribution(s,'opp',b);s.owed=b;s.botAction='Computer bets '+b+' chips.'}else{s.botAction='Computer checks.'}s.log.push(s.botAction)}
function finish(s,outcome,reason){s.phase='result';s.result={outcome,reason,you:evaluate(s.hand,s.board,s.r),bot:evaluate(s.bot,s.board,s.r)};s.selected=[];history.hands++;if(outcome==='win')history.wins++;if(outcome==='tie')history.ties++;persist()}
function showdown(s){let a=evaluate(s.hand,s.board,s.r),b=evaluate(s.bot,s.board,s.r);const c=compare(a.main.score,b.main.score);let share=c>0?1:c===0?.5:0;let reason=c>0?'Your '+a.main.label+' beats the computer’s '+b.main.label+'.':c<0?'The computer’s '+b.main.label+' beats your '+a.main.label+'.':'The main hands tie.';
 if(s.r.hilo&&(a.low||b.low)){const l=a.low&&b.low?compare(a.low.score,b.low.score):a.low?1:-1;let lowShare=l>0?1:l===0?.5:0;share=(share+lowShare)/2;reason+=' '+(l>0?'You win the low half.':l<0?'Computer wins the low half.':'The low half is tied.')}
 else if(s.r.hilo)reason+=' No qualifying low; the high hand takes the pot.';
 finish(s,share>.5?'win':share===.5?'tie':'loss',reason);s.result.share=share;
}
function advance(s){s.owed=0;if(s.r.type==='community'){
 if(s.street===0){s.board.push(...s.deck.splice(-3));s.street=1;prepareBet(s)}
 else if(s.street===1&&s.r.discard==='flop'&&s.hand.length===3){s.phase='discard';s.selected=[];s.botAction='Choose one of your three private cards to discard.'}
 else if(s.street<3){s.board.push(s.deck.pop());s.street++;prepareBet(s)}
 else showdown(s)
 }else if(s.r.type==='stud'){if(s.street<4){s.street++;s.hand.push(s.deck.pop());s.bot.push(s.deck.pop());prepareBet(s)}else showdown(s)}
 else{if(s.draw<s.r.draws){s.phase='draw';s.selected=[];s.botAction='Select cards to replace, or stand pat.'}else showdown(s)}}
function act(s,a){if(s.phase!=='bet')return;if(a==='fold'){finish(s,'loss','You folded. The computer takes the pot.');return}
 const b=betSize(s);if(a==='call'&&s.owed){contribution(s,'you',s.owed);s.log.push('You call '+s.owed+'.');advance(s)}
 else if(a==='check'&&!s.owed){s.log.push('You check.');advance(s)}
 else if(a==='bet'&&!s.owed){contribution(s,'you',b);s.log.push('You bet '+b+'.');botRespond(s,b)}
 else if(a==='raise'&&s.owed){contribution(s,'you',s.owed+b);s.log.push('You call and raise '+b+'.');botRespond(s,b)}
}
function botRespond(s,amt){if(Math.random()<.12){finish(s,'win','Computer folds. You take the pot.')}else{contribution(s,'opp',amt);s.log.push('Computer calls '+amt+'.');advance(s)}}
function replace(hand,indices,d,removeOnly){const set=new Set(indices);return hand.filter((_,i)=>!set.has(i)).concat(removeOnly?[]:indices.map(()=>d.pop()))}
function drawAction(s){if(!['draw','discard'].includes(s.phase))return;const discard=s.phase==='discard';if(discard&&s.selected.length!==1)return;const ai=botDiscard(s.bot,s.r,discard);s.hand=replace(s.hand,s.selected,s.deck,discard);s.bot=replace(s.bot,ai,s.deck,discard);s.log.push(discard?'Each player discards one private card.':'You draw '+s.selected.length+'; computer draws '+ai.length+'.');s.selected=[];
 if(discard&&s.r.discard==='flop'){s.street=2;s.board.push(s.deck.pop());prepareBet(s)}
 else{if(!discard)s.draw++;prepareBet(s)}}
function stage(s){if(s.phase==='result')return 'Hand complete';if(s.phase==='discard')return 'Discard one';if(s.phase==='draw')return 'Draw '+(s.draw+1)+' of '+s.r.draws;return s.r.type==='community'?['Preflop','Flop','Turn','River'][s.street]:s.r.type==='stud'?['Third street','Fourth street','Fifth street','Sixth street','Seventh street'][s.street]:s.draw===0?'Before the draw':'After draw '+s.draw}
function hint(s){if(s.phase==='discard')return 'Choose one card to remove permanently; two private cards remain.';if(s.phase==='draw')return s.r.low==='badugi'?'Keep different low ranks and suits. You can stand pat.':s.r.low==='27'?'Aim for five distinct low ranks, no straight or flush; ace is high.':'Keep the strongest combination and replace cards that do not help.';if(s.r.omaha)return 'At showdown use exactly 2 private cards and 3 community cards.';if(s.r.low==='a5')return 'Lowest five ranks win; ace is low. Straights and flushes do not hurt.';if(s.r.short)return 'Deck starts at 6; flush beats full house in this trainer.';if(s.r.hilo)return 'The pot splits between high and any qualifying low (five ranks 8 or lower).';return s.r.type==='community'?'Make the best five-card combination from your available cards.':'Choose your best five-card hand.'}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function card(c,i,selectable=false,marked=false){if(!c)return '<span class="p-card hidden-card" aria-label="Hidden card">♠</span>';const content='<span>'+esc(c.slice(0,-1))+'</span><strong>'+c.slice(-1)+'</strong>';return selectable?'<button class="p-card '+(/[♥♦]/.test(c)?'red ':'')+(marked?'picked':'')+'" data-practice="select" data-i="'+i+'" aria-pressed="'+marked+'" aria-label="Select '+esc(c)+'">'+content+'</button>':'<span class="p-card '+(/[♥♦]/.test(c)?'red':'')+'">'+content+'</span>'}
function cardrow(cs){return '<div class="p-cards">'+cs.map(c=>card(c)).join('')+'</div>'}
function render(main){container=main;if(!state){main.innerHTML='<section class="hero"><div class="eyebrow">Play chips only</div><h1>Practice Table</h1><p>Choose a poker game and play one-on-one against the computer. Learn with every hand.</p></section><div class="stats"><div class="stat"><strong>'+history.hands+'</strong><small>Hands played</small></div><div class="stat"><strong>'+history.wins+'</strong><small>Hands won</small></div></div><h2>Choose a game</h2><div class="lesson-list">'+names.slice(0,13).map((n,i)=>'<button class="lesson" data-practice="start" data-i="'+i+'"><span class="num">'+(i+1)+'</span><span class="details"><strong>'+n+'</strong><small>'+(i>=11?'Mixed game rotation':rules[i].type==='community'?'Shared cards':rules[i].type==='stud'?'Personal cards':'Draw and replace')+'</small></span>›</button>').join('')+'</div><p class="subtle" style="margin-top:12px">Simplified heads-up betting with virtual chips. No real money, bankroll, or tournament rules.</p>';return}
 const s=state, result=s.phase==='result',selectable=['draw','discard'].includes(s.phase),current=evaluate(s.hand,s.board,s.r),shownBot=s.bot.map((c,i)=>result||s.r.type==='stud'&&i>=2&&i<=5?c:null);
 main.innerHTML='<button class="back" data-practice="leave">‹ Choose another game</button><div class="eyebrow">'+(s.mode!==s.variant?names[s.mode]+' · '+(s.position%rotations[s.mode].length+1)+' of '+rotations[s.mode].length:'Practice table')+'</div><h1>'+names[s.variant]+'</h1><div class="p-table"><div class="p-opponent"><span class="eyebrow">Computer opponent</span>'+cardrow(shownBot)+'</div><div class="p-pot"><span>'+stage(s)+'</span><strong>'+s.pot+' chips</strong><small>Play chips · no cash value</small></div>'+(s.r.type==='community'?'<div class="p-board"><span class="subtle">Community cards</span>'+cardrow([...s.board,...Array(5-s.board.length).fill(null)])+'</div>':'')+'<div class="p-player"><span class="eyebrow">Your cards</span><div class="p-cards">'+s.hand.map((c,i)=>card(c,i,selectable,s.selected.includes(i))).join('')+'</div><p style="margin:4px 0 0">'+(current.main?'Your current hand: '+current.main.label:'Build your five-card hand')+(s.r.hilo&&current.low?' · '+current.low.label:'')+'</p></div></div><div class="box" style="margin:12px 0"><strong>'+esc(result?s.result.reason:s.botAction)+'</strong><p style="margin:7px 0 0">'+esc(hint(s))+'</p></div>'+
 (result?'<div class="p-result box"><div class="eyebrow">'+(s.result.outcome==='win'?'You win!':s.result.outcome==='tie'?'Split or tie':'Hand lost')+'</div><h2 style="margin:8px 0">'+(s.result.share!==undefined?'Your share: '+Math.round(s.pot*s.result.share*100)/100+' chips':s.result.outcome==='win'?'You take '+s.pot+' chips':'Computer takes the pot')+'</h2>'+(s.result.you.main?'<p>Your best: '+s.result.you.main.label+'</p>'+cardrow(s.result.you.main.cards):'')+(s.result.bot.main?'<p>Computer best: '+s.result.bot.main.label+'</p>'+cardrow(s.result.bot.main.cards):'')+(s.r.hilo?'<p>Low hands: '+(s.result.you.low?.label||'No qualifying low')+' / '+(s.result.bot.low?.label||'No qualifying low')+'</p>':'')+'<button class="primary wide" data-practice="next">Deal next hand</button></div>':selectable?'<button class="primary wide" data-practice="draw" '+(s.phase==='discard'&&s.selected.length!==1?'disabled':'')+'>'+(s.phase==='discard'?'Discard selected card':s.selected.length?'Draw '+s.selected.length+' new cards':'Stand pat (keep all cards)')+'</button>':'<div class="p-actions"><button class="secondary" data-practice="act" data-a="fold">Fold</button><button class="primary" data-practice="act" data-a="'+(s.owed?'call':'check')+'">'+(s.owed?'Call '+s.owed:'Check')+'</button><button class="secondary" data-practice="act" data-a="'+(s.owed?'raise':'bet')+'">'+(s.owed?'Raise '+betSize(s):'Bet '+betSize(s))+'</button></div>')+
 '<details class="box" style="margin-top:14px"><summary>Hand history & practice rules</summary><p class="subtle" style="margin-top:10px">Simplified betting: one fixed-size computer response per round and no bankroll. Mixed games rotate after each hand. Betting limits and casino position rules are not simulated.</p><ol class="p-log">'+s.log.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ol></details>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-practice]');if(!b||b.disabled)return;const a=b.dataset.practice;if(a==='start'){selectedMode=Number(b.dataset.i);rotPos=0;state=newHand(selectedMode,rotPos)}else if(a==='leave'){state=null}else if(a==='next'){rotPos++;state=newHand(selectedMode,rotPos)}else if(a==='select'&&state){let i=Number(b.dataset.i);if(state.selected.includes(i))state.selected=state.selected.filter(j=>j!==i);else state.selected=state.phase==='discard'?[i]:[...state.selected,i]}else if(a==='draw'&&state){drawAction(state)}else if(a==='act'&&state){act(state,b.dataset.a)}else return;if(container)render(container);if(['start','leave','next'].includes(a))window.scrollTo(0,0)});
window.PokerPractice={render,testing:{high,a5,deuce,badugi,evaluate,compare,newHand,act,drawAction,advance,rules,rotations,showdown,stage}};
})();
