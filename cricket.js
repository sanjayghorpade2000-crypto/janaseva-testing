(()=>{
'use strict';
const t=(en,kn)=>L?kn:en, E=x=>esc(x), $=id=>document.getElementById(id);
const validInt=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const read=(key,fallback)=>{try{return JSON.parse(localStorage[key]||'null')??fallback}catch{return fallback}};
const clone=x=>JSON.parse(JSON.stringify(x));
const validEvent=x=>x&&validInt(x.r,0,100)&&validInt(x.b,0,1)&&validInt(x.w,0,1)&&typeof x.l==='string';
const validMatch=x=>x&&Array.isArray(x.teams)&&x.teams.length===2&&x.teams.every(a=>typeof a==='string')&&validInt(x.o,1,50)&&validInt(x.w,1,10)&&validInt(x.i,0,1)&&Array.isArray(x.innings)&&x.innings.length===2&&x.innings.every(a=>Array.isArray(a)&&a.every(validEvent));
let m=read('nammaCricket',null),history=read('nammaCricketHistory',[]);
if(!validMatch(m))m=null;if(!Array.isArray(history))history=[];
history=history.filter(x=>x&&Array.isArray(x.teams)&&x.teams.length===2&&x.a&&x.b);
let view='score',selected=-1,delivery=null,notice='',saved=true,setup={a:'',b:'',event:'',o:6,w:5,detail:true,pa:'',pb:''},standingsEvent='',recordEvent='all',recordPlayer='';
const stat=a=>(a||[]).reduce((s,e)=>({r:s.r+e.r,b:s.b+e.b,w:s.w+e.w}),{r:0,b:0,w:0});
const ov=b=>Math.floor(b/6)+'.'+b%6;
const rate=(r,b)=>b?(r*6/b).toFixed(2):'—';
const stats=x=>[stat(x.innings[0]),stat(x.innings[1])];
const ended=(x,i=x.i)=>{const [a,b]=stats(x),s=i?b:a;return s.b>=x.o*6||s.w>=x.w||(i===1&&b.r>a.r)};
const outcome=(x)=>{let [a,b]=x.innings?stats(x):[x.a,x.b];if(b.r>a.r)return {win:1,margin:((x.w||0)-b.w),type:'wickets'};if(a.r>b.r)return {win:0,margin:a.r-b.r,type:'runs'};return {win:-1,margin:0,type:'tie'}};
const result=x=>{const r=outcome(x);return r.win<0?t('Match tied','ಪಂದ್ಯ ಸಮಬಲ'):x.teams[r.win]+' '+t('won by','ಗೆಲುವು')+' '+(r.type==='wickets'&&!x.w?t('chasing the target','ಗುರಿ ತಲುಪಿ'):r.margin+' '+(r.type==='wickets'?t('wickets','ವಿಕೆಟ್‌ಗಳು'):t('runs','ರನ್‌ಗಳು')))};
const dateLabel=x=>{try{if(!x.created&&!/^\d{4}-\d{2}-\d{2}/.test(x.date||''))return String(x.date||'');return new Intl.DateTimeFormat(L?'kn-IN':'en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(x.created||x.date))}catch{return String(x.date||'')}};
const persist=()=>{try{localStorage.nammaCricket=JSON.stringify(m);localStorage.nammaCricketHistory=JSON.stringify(history);saved=true}catch{saved=false;notice=t('Could not save on this device. Download a scorecard before closing.','ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಮುಚ್ಚುವ ಮೊದಲು ಸ್ಕೋರ್‌ಕಾರ್ಡ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.')}};
const btn=(en,kn,act,kind='nc-primary',disabled=false)=>'<button class="'+kind+'" type="button" onclick="'+act+'"'+(disabled?' disabled':'')+'>'+t(en,kn)+'</button>';
const input=(key,placeholder,max=40)=>'<input id="nc-'+key+'" value="'+E(setup[key])+'" oninput="cricket.setup(\''+key+'\',this.value)" maxlength="'+max+'" placeholder="'+E(placeholder)+'" required>';
const matches=()=>history.map((x,i)=>({x,i})).reverse();
const status=()=>notice?'<p role="status" class="nc-notice">'+E(notice)+'</p>':'';
const heading=()=>'<div class="nc-heading"><div><div class="nc-brand">NAMMA KILLA GALLI</div><h1>'+t('Namma Cricket','ನಮ್ಮ ಕ್ರಿಕೆಟ್')+'</h1></div><span aria-hidden="true" class="nc-emblem">🏏</span></div>';
const tabs=()=>'<nav class="nc-tabs" aria-label="'+t('Cricket navigation','ಕ್ರಿಕೆಟ್ ವಿಭಾಗಗಳು')+'">'+[['score','Score match','ಪಂದ್ಯ ಸ್ಕೋರ್'],['history','Results','ಫಲಿತಾಂಶ'],['table','Points table','ಅಂಕಪಟ್ಟಿ'],['players','Player records','ಆಟಗಾರರ ದಾಖಲೆ']].map(([id,en,kn])=>'<button type="button" aria-pressed="'+String((view===id||(id==='score'&&view==='edit')))+'" onclick="cricket.tab(\''+id+'\')">'+t(en,kn)+'</button>').join('')+'</nav>';
const tally=x=>x.r+'/'+x.w+' ('+ov(x.b)+')';
const options=(arr,sel,placeholder)=>'<option value="">'+placeholder+'</option>'+arr.map(a=>'<option value="'+E(a)+'"'+(a===sel?' selected':'')+'>'+E(a)+'</option>').join('');
const rosterText=arr=>arr.map(a=>E(a)).join(', ');
const canEdit=x=>!!(x&&x.i===0&&x.innings.every(a=>a.length===0));
const playerCount=key=>roster(setup[key]).length;
const countLabel=key=>playerCount(key)+' '+t('players entered','ಆಟಗಾರರು ನಮೂದಿಸಲಾಗಿದೆ');
const requiredLabel=()=>t('For '+setup.w+' wickets, enter at least '+(Number(setup.w)+1)+' players per team. For smaller teams, reduce wickets above.','ಪ್ರತಿ ತಂಡದಲ್ಲಿ '+setup.w+' ವಿಕೆಟ್‌ಗಳಿಗೆ ಕನಿಷ್ಠ '+(Number(setup.w)+1)+' ಆಟಗಾರರನ್ನು ನಮೂದಿಸಿ. ಚಿಕ್ಕ ತಂಡಗಳಿಗೆ ಮೇಲಿನ ವಿಕೆಟ್‌ಗಳನ್ನು ಕಡಿಮೆ ಮಾಡಿ.');
function rosterInput(key,name,en,kn){
 return '<div class="nc-roster-box"><label for="nc-'+key+'"><span id="nc-'+key+'-team">'+E(name.trim()||t(en,kn))+'</span> · '+t('Player names','ಆಟಗಾರರ ಹೆಸರುಗಳು')+'</label><textarea id="nc-'+key+'" rows="4" placeholder="'+E(t('Example: Sanjay, Rahul, Ajay','ಉದಾಹರಣೆ: ಸಂಜಯ್, ರಾಹುಲ್, ಅಜಯ್'))+'" oninput="cricket.setup(\''+key+'\',this.value)" required maxlength="700">'+E(setup[key])+'</textarea><small class="nc-count" id="nc-'+key+'-count">'+countLabel(key)+'</small></div>';
}
function startForm(){
 return '<section class="nc-card nc-start"><h2>'+(view==='edit'?t('Edit match setup','ಪಂದ್ಯದ ವಿವರ ತಿದ್ದುಪಡಿ'):t('Start a match','ಪಂದ್ಯ ಆರಂಭಿಸಿ'))+'</h2>'+(view==='edit'?btn('‹ Keep current match','‹ ಪ್ರಸ್ತುತ ಪಂದ್ಯ ಉಳಿಸಿ','cricket.cancelSetup()','nc-outline'):'')+'<form id="ncSetup" onsubmit="cricket.start(event)"><h3>'+t('1. Match details','1. ಪಂದ್ಯದ ವಿವರಗಳು')+'</h3><label for="nc-a">'+t('Batting first','ಮೊದಲ ಬ್ಯಾಟಿಂಗ್')+'</label>'+input('a',t('Team name','ತಂಡದ ಹೆಸರು'))+'<label for="nc-b">'+t('Chasing team','ಎರಡನೇ ತಂಡ')+'</label>'+input('b',t('Team name','ತಂಡದ ಹೆಸರು'))+'<label for="nc-event">'+t('Tournament / match name (optional)','ಪಂದ್ಯಾವಳಿ / ಪಂದ್ಯದ ಹೆಸರು (ಐಚ್ಛಿಕ)')+'</label><input id="nc-event" value="'+E(setup.event)+'" maxlength="60" oninput="cricket.setup(\'event\',this.value)" placeholder="KPL / VPL">'+
 '<div class="nc-fields"><div><label for="nc-o">'+t('Overs per innings','ಪ್ರತಿ ಇನ್ನಿಂಗ್ಸ್ ಓವರ್‌ಗಳು')+'</label><input id="nc-o" type="number" min="1" max="50" value="'+E(setup.o)+'" required oninput="cricket.setup(\'o\',this.value)"></div><div><label for="nc-w">'+t('Wickets per innings','ಪ್ರತಿ ಇನ್ನಿಂಗ್ಸ್ ವಿಕೆಟ್‌ಗಳು')+'</label><input id="nc-w" type="number" min="1" max="10" value="'+E(setup.w)+'" required oninput="cricket.setup(\'w\',this.value)"></div></div><div class="nc-presets">'+[4,6,8,10,12,20].map(n=>btn(n+' ov',n+' ಓವರ್','cricket.preset('+n+')','nc-chip')).join('')+'</div><h3>'+t('2. Scoring mode','2. ಸ್ಕೋರಿಂಗ್ ವಿಧಾನ')+'</h3><div class="nc-mode"><button type="button" aria-pressed="'+setup.detail+'" onclick="cricket.setup(\'detail\',true)"><strong>'+t('Player scoring','ಆಟಗಾರರ ಸ್ಕೋರಿಂಗ್')+'</strong><small>'+t('Individual runs and wickets','ವೈಯಕ್ತಿಕ ರನ್ ಮತ್ತು ವಿಕೆಟ್')+'</small></button><button type="button" aria-pressed="'+(!setup.detail)+'" onclick="cricket.setup(\'detail\',false)"><strong>'+t('Quick scoring','ತ್ವರಿತ ಸ್ಕೋರಿಂಗ್')+'</strong><small>'+t('Team total only','ತಂಡದ ಮೊತ್ತ ಮಾತ್ರ')+'</small></button></div>'+
 (setup.detail?'<div class="nc-rosters"><h3>'+t('3. Add player names','3. ಆಟಗಾರರ ಹೆಸರು ಸೇರಿಸಿ')+'</h3><p class="nc-muted">'+t('Type each player on a new line or separate names with commas.','ಪ್ರತಿ ಆಟಗಾರರ ಹೆಸರನ್ನು ಹೊಸ ಸಾಲಿನಲ್ಲಿ ಅಥವಾ ಅಲ್ಪವಿರಾಮದಿಂದ ಬೇರ್ಪಡಿಸಿ.')+'</p>'+rosterInput('pa',setup.a,'First team','ಮೊದಲ ತಂಡ')+rosterInput('pb',setup.b,'Second team','ಎರಡನೇ ತಂಡ')+'<p class="nc-muted" id="nc-roster-rule">'+requiredLabel()+'</p><p class="nc-muted">'+t('Use unique names or nicknames (maximum 15 per team). After saving, choose the opening batters and bowler.','ವಿಭಿನ್ನ ಹೆಸರು ಅಥವಾ ಅಡ್ಡಹೆಸರು ಬಳಸಿ (ಒಂದು ತಂಡಕ್ಕೆ ಗರಿಷ್ಠ 15). ಉಳಿಸಿದ ನಂತರ ಆರಂಭಿಕ ಬ್ಯಾಟರ್ ಮತ್ತು ಬೌಲರ್ ಆಯ್ಕೆಮಾಡಿ.')+'</p></div>':'<p class="nc-muted">'+t('Quick scoring records team totals only. Select Player scoring above to add player names.','ತ್ವರಿತ ಸ್ಕೋರಿಂಗ್ ತಂಡದ ಮೊತ್ತವನ್ನು ಮಾತ್ರ ದಾಖಲಿಸುತ್ತದೆ. ಆಟಗಾರರ ಹೆಸರು சேரಿಸಲು ಮೇಲಿನ ಆಟಗಾರರ ಸ್ಕೋರಿಂಗ್ ಆಯ್ಕೆಮಾಡಿ.')+'</p>')+
 '<button type="submit" class="nc-primary nc-full">'+(view==='edit'?t('Save match setup','ಪಂದ್ಯದ ವಿವರ ಉಳಿಸಿ'):t('Start scoring','ಸ್ಕೋರಿಂಗ್ ಆರಂಭಿಸಿ'))+' →</button></form><details class="nc-rules"><summary>'+t('Scoring rules','ಸ್ಕೋರಿಂಗ್ ನಿಯಮಗಳು')+'</summary><p>'+t('Six legal balls per over. Wide and no-ball add one penalty run and do not count as legal deliveries. Set local wickets and overs above. Equal completed scores are a tie; no automatic super over or rain adjustment.','ಒಂದು ಓವರ್‌ಗೆ ಆರು ಸರಿ ಚೆಂಡುಗಳು. ವೈಡ್ ಮತ್ತು ನೋಬಾಲ್‌ಗೆ ಒಂದು ಹೆಚ್ಚುವರಿ ರನ್; ಅವು ಸರಿ ಚೆಂಡುಗಳಲ್ಲ. ಸ್ಥಳೀಯ ವಿಕೆಟ್ ಮತ್ತು ಓವರ್ ಮೇಲೆ ಆಯ್ಕೆಮಾಡಿ. ಸಮಾನ ಅಂಕವಾದರೆ ಟೈ; ಸ್ವಯಂ ಸೂಪರ್ ಓವರ್ ಅಥವಾ ಮಳೆ ಹೊಂದಾಣಿಕೆ ಇಲ್ಲ.')+' <a href="https://www.lords.org/mcc/the-laws-of-cricket" target="_blank" rel="noopener noreferrer">MCC ↗</a></p></details></section>';
}
const isDetailed=x=>!!(x&&x.detail&&Array.isArray(x.rosters)&&Array.isArray(x.lineups));
function outNames(x,i){return new Set(x.innings[i].filter(e=>e.w&&e.out).map(e=>e.out))}
const eligible=(x,i)=>x.rosters[i].filter(n=>!outNames(x,i).has(n));
function lineupValid(x){if(!isDetailed(x))return true;let f=x.lineups[x.i],a=eligible(x,x.i);return !!(f&&f.s&&f.n&&f.s!==f.n&&a.includes(f.s)&&a.includes(f.n)&&x.rosters[1-x.i].includes(f.bowler)&&!f.change)}
function scoreHero(x){
 const [a,b]=stats(x),s=x.i?b:a,remain=x.o*6-s.b,need=Math.max(0,a.r+1-b.r);
 return '<section class="nc-score"><div class="nc-score-top"><span>'+E(x.event||t('Local cricket match','ಸ್ಥಳೀಯ ಕ್ರಿಕೆಟ್ ಪಂದ್ಯ'))+'</span><span class="nc-state">'+(ended(x)?x.i?t('COMPLETE','ಪೂರ್ಣ'):t('INNINGS BREAK','ಇನ್ನಿಂಗ್ಸ್ ವಿರಾಮ'):t('SCORING','ಸ್ಕೋರಿಂಗ್'))+'</span></div><div class="nc-team">'+E(x.teams[x.i])+'</div><div class="nc-total"><strong>'+s.r+'<span>/'+s.w+'</span></strong><span>'+ov(s.b)+' / '+x.o+' '+t('overs','ಓವರ್‌ಗಳು')+'</span></div><div class="nc-scoreline">'+E(x.teams[1-x.i])+(x.i?' · '+tally(a):' · '+t('Yet to bat','ಬ್ಯಾಟಿಂಗ್ ಬಾಕಿ'))+'</div><div class="nc-metrics"><div><small>CRR</small><strong>'+rate(s.r,s.b)+'</strong></div><div><small>'+t('Balls left','ಉಳಿದ ಚೆಂಡುಗಳು')+'</small><strong>'+remain+'</strong></div>'+(x.i?'<div><small>RRR</small><strong>'+(need===0?'0.00':remain?rate(need,remain):'—')+'</strong></div>':'<div><small>'+t('Wickets left','ಉಳಿದ ವಿಕೆಟ್')+'</small><strong>'+(x.w-s.w)+'</strong></div>')+'</div>'+(x.i?'<div class="nc-target"><strong>'+ (ended(x)?E(result(x)):t('Need','ಬೇಕಿದೆ')+' '+need+' '+t('runs from','ರನ್; ಉಳಿದ')+' '+remain+' '+t('balls','ಚೆಂಡುಗಳು'))+'</strong><small>'+t('Target','ಗುರಿ')+': '+(a.r+1)+'</small></div>':'')+'</section>';
}
function recent(a){let n=0,overs=[[]];for(const e of a){overs.at(-1).push(e);n+=e.b;if(e.b&&n%6===0)overs.push([])}return overs.filter(a=>a.length).slice(-2).map((a,i)=>'<div class="nc-over">'+a.map(e=>'<span class="nc-ball '+(e.w?'nc-wicket':e.kind==='wide'||e.kind==='nb'?'nc-extra':e.r===4||e.r===6?'nc-boundary':'')+'">'+E(e.l)+'</span>').join('')+'</div>').join('')||'<p class="nc-muted">'+t('No balls recorded yet','ಚೆಂಡುಗಳು ಇನ್ನೂ ದಾಖಲಾಗಿಲ್ಲ')+'</p>'}
const blankBat=()=>({r:0,b:0,four:0,six:0,unknown:0});
function battingAdd(q,e){
 q.r+=e.bat||0;q.b+=e.b;
 if(e.boundary===4)q.four++;else if(e.boundary===6)q.six++;
 else if(e.boundary===undefined&&[4,6].includes(e.bat))q.unknown++;
}
const boundaryCount=(q,k)=>q?(q.unknown?'≥'+q[k]:String(q[k])):'—';
function playerTable(x,i){
 const a=x.innings[i],bat=Object.create(null),bowl=Object.create(null);if(!isDetailed(x))return '';
 for(const e of a){if(e.striker){let q=bat[e.striker]??=blankBat();battingAdd(q,e)}if(e.bowler){let q=bowl[e.bowler]??={r:0,b:0,w:0};q.r+=e.charged??e.r;q.b+=e.b;q.w+=e.bw||0}if(e.w&&e.out){const q=bat[e.out]??=blankBat();q.out=e.dismiss||'out'}}
 const active=x.lineups[i]||{};
 return '<h3>'+t('Batting','ಬ್ಯಾಟಿಂಗ್')+'</h3><div class="nc-tablewrap"><table><thead><tr><th>'+t('Player','ಆಟಗಾರ')+'</th><th>R</th><th>LB</th><th>4s</th><th>6s</th><th>'+t('Status','ಸ್ಥಿತಿ')+'</th></tr></thead><tbody>'+x.rosters[i].map(n=>{let q=bat[n];return '<tr><td>'+E(n)+(x.i===i&&n===active.s&&!ended(x)?' *':'')+'</td><td>'+(q?.r??'—')+'</td><td>'+(q?.b??'—')+'</td><td>'+boundaryCount(q,'four')+'</td><td>'+boundaryCount(q,'six')+'</td><td>'+ (q?.out?E(dismissLabel(q.out)):q||([active.s,active.n].includes(n))?t('Not out','ಔಟ್ ಆಗಿಲ್ಲ'):'—')+'</td></tr>'}).join('')+'</tbody></table></div><h3>'+t('Bowling','ಬೌಲಿಂಗ್')+'</h3><div class="nc-tablewrap"><table><thead><tr><th>'+t('Bowler','ಬೌಲರ್')+'</th><th>O</th><th>R</th><th>W</th></tr></thead><tbody>'+x.rosters[1-i].filter(n=>bowl[n]).map(n=>'<tr><td>'+E(n)+'</td><td>'+ov(bowl[n].b)+'</td><td>'+bowl[n].r+'</td><td>'+bowl[n].w+'</td></tr>').join('')+'</tbody></table></div><p class="nc-muted">'+t('LB = legal balls faced. 4s/6s = recorded boundaries; ≥ means older deliveries have unconfirmed boundaries. Bowling runs exclude byes and leg byes.','LB = ಸರಿ ಚೆಂಡುಗಳು. 4s/6s = ದಾಖಲಿಸಿದ ಬೌಂಡರಿಗಳು; ≥ ಎಂದರೆ ಹಳೆಯ ಚೆಂಡುಗಳ ಬೌಂಡರಿ ದೃಢಪಟ್ಟಿಲ್ಲ. ಬೌಲಿಂಗ್ ರನ್‌ನಲ್ಲಿ ಬೈ ಮತ್ತು ಲೆಗ್ ಬೈ ಸೇರುವುದಿಲ್ಲ.')+'</p>';
}
const dismissals=[['bowled','Bowled','ಬೌಲ್ಡ್'],['caught','Caught','ಕ್ಯಾಚ್'],['lbw','LBW','ಎಲ್‌ಬಿಡಬ್ಲ್ಯೂ'],['stumped','Stumped','ಸ್ಟಂಪ್ಡ್'],['hit','Hit wicket','ಹಿಟ್ ವಿಕೆಟ್'],['runout','Run out','ರನ್ ಔಟ್'],['other','Other dismissal (no bowler credit)','ಇತರ ಔಟ್ (ಬೌಲರ್‌ಗೆ ಕ್ರೆಡಿಟ್ ಇಲ್ಲ)']];
const dismissLabel=id=>{let q=dismissals.find(d=>d[0]===id);return q?t(q[1],q[2]):t('Out','ಔಟ್')};
function lineupUI(x){const f=x.lineups[x.i],a=eligible(x,x.i),b=x.rosters[1-x.i];const balls=x.innings[x.i],line=n=>{let p=balls.filter(e=>e.striker===n);return p.reduce((sum,e)=>sum+(e.bat||0),0)+' ('+p.reduce((sum,e)=>sum+e.b,0)+')'},bfig=()=>{let p=balls.filter(e=>e.bowler===f.bowler);return ov(p.reduce((sum,e)=>sum+e.b,0))+' · '+p.reduce((sum,e)=>sum+(e.charged??e.r),0)+'/'+p.reduce((sum,e)=>sum+(e.bw||0),0)};return '<section class="nc-card nc-players"><h2>'+t('On the field','ಮೈದಾನದಲ್ಲಿ')+'</h2>'+(f.s&&f.n&&f.bowler?'<div class="nc-onfield"><span><strong>'+E(f.s)+' *</strong><small>'+line(f.s)+'</small></span><span><strong>'+E(f.n)+'</strong><small>'+line(f.n)+'</small></span><span><strong>'+E(f.bowler)+'</strong><small>'+bfig()+'</small></span></div>':'')+'<form onsubmit="cricket.confirmPlayers(event)"><div class="nc-fields"><div><label for="nc-striker">'+t('Striker','ಸ್ಟ್ರೈಕರ್')+' *</label><select id="nc-striker" name="s" required onchange="cricket.choosePlayer(\'s\',this.value)">'+options(a,f.s,t('Choose','ಆಯ್ಕೆ ಮಾಡಿ'))+'</select></div><div><label for="nc-nonstriker">'+t('Non-striker','ನಾನ್-ಸ್ಟ್ರೈಕರ್')+'</label><select id="nc-nonstriker" name="n" required onchange="cricket.choosePlayer(\'n\',this.value)">'+options(a,f.n,t('Choose','ಆಯ್ಕೆ ಮಾಡಿ'))+'</select></div></div><label for="nc-bowler">'+t('Bowler','ಬೌಲರ್')+'</label><select id="nc-bowler" name="bowler" required onchange="cricket.choosePlayer(\'bowler\',this.value)">'+options(b,f.bowler,t('Choose','ಆಯ್ಕೆ ಮಾಡಿ'))+'</select>'+(f.change?btn('Confirm players / bowler','ಆಟಗಾರ / ಬೌಲರ್ ದೃಢಪಡಿಸಿ','cricket.confirmPlayers()','nc-primary'):'')+'</form>'+(f.change?'<p class="nc-muted">'+t('Confirm the actual striker and bowler before the next ball.','ಮುಂದಿನ ಚೆಂಡಿನ ಮೊದಲು ಸ್ಟ್ರೈಕರ್ ಮತ್ತು ಬೌಲರ್ ದೃಢಪಡಿಸಿ.')+'</p>':'')+'</section>'}
function chooseDelivery(kind){
 const x=m,labels={wide:['Wide','ವೈಡ್'],nb:['No ball','ನೋಬಾಲ್'],bye:['Byes','ಬೈ'],leg:['Leg byes','ಲೆಗ್ ಬೈ'],wicket:['Wicket','ವಿಕೆಟ್'],other:['Other runs','ಇತರ ರನ್']},l=labels[kind];
 const d=delivery,more=kind==='wicket',extra=kind==='wide'||kind==='nb';
 return '<section class="nc-card nc-delivery"><h2>'+t(...l)+'</h2><form onsubmit="cricket.recordSpecial(event)">'+
 (more?'<label for="nc-kind">'+t('Delivery','ಚೆಂಡು')+'</label><select id="nc-kind" name="kind" onchange="cricket.editDelivery(\'kind\',this.value)">'+[['legal','Legal ball','ಸರಿ ಚೆಂಡು'],['wide','Wide','ವೈಡ್'],['nb','No ball','ನೋಬಾಲ್']].map(([k,en,kn])=>'<option value="'+k+'"'+(d.kind===k?' selected':'')+'>'+t(en,kn)+'</option>').join('')+'</select><label for="nc-dismiss">'+t('Dismissal','ಔಟ್ ವಿಧಾನ')+'</label><select id="nc-dismiss" name="dismiss" onchange="cricket.editDelivery(\'dismiss\',this.value)">'+dismissals.filter(([id])=>d.kind==='legal'||(d.kind==='nb'?['runout','other'].includes(id):['runout','stumped','hit','other'].includes(id))).map(([id,en,kn])=>'<option value="'+id+'"'+(d.dismiss===id?' selected':'')+'>'+t(en,kn)+'</option>').join('')+'</select>'+(isDetailed(x)&&['runout','other'].includes(d.dismiss)?'<label for="nc-out">'+t('Who is out?','ಯಾರು ಔಟ್?')+'</label><select id="nc-out" name="out" onchange="cricket.editDelivery(\'out\',this.value)">'+options([x.lineups[x.i].s,x.lineups[x.i].n],d.out,t('Choose','ಆಯ್ಕೆ ಮಾಡಿ'))+'</select>':''):'')+
 ((kind==='nb'||more&&d.kind!=='wide')?'<label for="nc-source">'+t('Where did the extra/completed runs come from?','ಪೂರ್ಣಗೊಂಡ ರನ್‌ಗಳ ವಿಧ')+'</label><select id="nc-source" name="source" onchange="cricket.editDelivery(\'source\',this.value)">'+[['bat','Bat','ಬ್ಯಾಟ್'],['bye','Byes','ಬೈ'],['leg','Leg byes','ಲೆಗ್ ಬೈ']].map(([k,en,kn])=>'<option value="'+k+'"'+(d.source===k?' selected':'')+'>'+t(en,kn)+'</option>').join('')+'</select>':'')+
 '<label for="nc-num">'+(extra||more&&d.kind!=='legal'?t('Additional runs (excluding one-run penalty)','ದಂಡದ ಒಂದು ರನ್ ಹೊರತುಪಡಿಸಿ ಹೆಚ್ಚುವರಿ ರನ್'):t('Runs awarded by umpire','ಅಂಪೈರ್ ನೀಡಿದ ರನ್'))+'</label><input id="nc-num" type="number" min="'+(['bye','leg','other'].includes(kind)?1:0)+'" max="36" value="'+E(d.runs)+'" required oninput="cricket.editDelivery(\'runs\',this.value)">'+(isDetailed(x)&&!more?'<p class="nc-muted">'+t('Strike changes on odd completed runs. Correct the actual striker using the player selectors if needed.','ಬೆಸ ಸಂಖ್ಯೆಯ ರನ್‌ಗೆ ಸ್ಟ್ರೈಕ್ ಬದಲಾಗುತ್ತದೆ. ಅಗತ್ಯವಿದ್ದರೆ ನಿಜವಾದ ಸ್ಟ್ರೈಕರ್ ಆಯ್ಕೆ ಮಾಡಿ.')+'</p>':'')+
 (isDetailed(x)&&['nb','other'].includes(kind)?'<label for="nc-boundary">'+t('Was this a boundary off the bat?','ಬ್ಯಾಟ್‌ನಿಂದ ಬೌಂಡರಿ ಆಗಿತ್ತೇ?')+'</label><select id="nc-boundary" onchange="cricket.editDelivery(\'boundary\',Number(this.value))">'+[[0,'No / not a boundary','ಇಲ್ಲ'],[4,'Four','ನಾಲ್ಕು'],[6,'Six','ಆರು']].map(([n,en,kn])=>'<option value="'+n+'"'+(d.boundary===n?' selected':'')+'>'+t(en,kn)+'</option>').join('')+'</select>':'')+
 '<div class="nc-actions"><button class="nc-primary" type="submit">'+t('Record delivery','ಚೆಂಡು ದಾಖಲಿಸಿ')+'</button>'+btn('Cancel','ರದ್ದು','cricket.cancelDelivery()','nc-outline')+'</div></form></section>';
}
function live(){
 let x=m,done=ended(x),ready=lineupValid(x),a=x.innings[x.i];
 return scoreHero(x)+status()+(canEdit(x)?'<section class="nc-card nc-setup-callout"><h2>'+t(isDetailed(x)?'Team setup':'Add player names before scoring',isDetailed(x)?'ತಂಡದ ವಿವರ':'ಸ್ಕೋರಿಂಗ್ ಮೊದಲು ಆಟಗಾರರ ಹೆಸರು ಸೇರಿಸಿ')+'</h2><p class="nc-muted">'+(isDetailed(x)?E(x.teams[0])+' ('+x.rosters[0].length+') · '+E(x.teams[1])+' ('+x.rosters[1].length+')':t('This match currently tracks team totals only. Add both teams’ players to record individual scores.','ಈ ಪಂದ್ಯದಲ್ಲಿ ತಂಡದ ಮೊತ್ತ ಮಾತ್ರ ದಾಖಲಾಗುತ್ತದೆ. ವೈಯಕ್ತಿಕ ಅಂಕಗಳಿಗಾಗಿ ಎರಡೂ ತಂಡಗಳ ಆಟಗಾರರ ಹೆಸರು ಸೇರಿಸಿ.'))+'</p>'+btn(isDetailed(x)?'Edit teams & players':'Add players / edit match',isDetailed(x)?'ತಂಡ ಮತ್ತು ಆಟಗಾರರ ತಿದ್ದುಪಡಿ':'ಆಟಗಾರರನ್ನು ಸೇರಿಸಿ / ಪಂದ್ಯ ತಿದ್ದುಪಡಿ','cricket.editSetup()')+'</section>':!isDetailed(x)?'<p class="nc-muted">'+t('Quick scoring: team totals only. To add players, undo all deliveries before editing setup, or finish this match and use Player scoring for the next.','ತ್ವರಿತ ಸ್ಕೋರಿಂಗ್: ತಂಡದ ಮೊತ್ತ ಮಾತ್ರ. ಆಟಗಾರರನ್ನು ಸೇರಿಸಲು ಎಲ್ಲಾ ಚೆಂಡುಗಳನ್ನು ರದ್ದು ಮಾಡಿ ಅಥವಾ ಈ ಪಂದ್ಯ ಮುಗಿಸಿ ಮುಂದಿನ ಪಂದ್ಯದಲ್ಲಿ ಆಟಗಾರರ ಸ್ಕೋರಿಂಗ್ ಬಳಸಿ.')+'</p>':'')+(!done&&isDetailed(x)?lineupUI(x):'')+
 (done?'<section class="nc-card nc-end"><h2>'+E(x.i?result(x):t('First innings complete','ಮೊದಲ ಇನ್ನಿಂಗ್ಸ್ ಪೂರ್ಣ'))+'</h2><p>'+ (x.i?t('Save the match to keep the result and scorecard.','ಫಲಿತಾಂಶ ಮತ್ತು ಸ್ಕೋರ್‌ಕಾರ್ಡ್ ಉಳಿಸಿ.'):E(x.teams[1])+' · '+t('Target','ಗುರಿ')+' '+(stat(a).r+1))+'</p>'+ (x.i?btn('Save result','ಫಲಿತಾಂಶ ಉಳಿಸಿ','cricket.finish()'):btn('Start second innings','ಎರಡನೇ ಇನ್ನಿಂಗ್ಸ್ ಆರಂಭಿಸಿ','cricket.next()'))+'</section>':
 delivery?chooseDelivery(delivery.ui):'<section class="nc-card nc-controls"><div class="nc-cardhead"><h2>'+t('Record next ball','ಮುಂದಿನ ಚೆಂಡು')+'</h2><small>'+t('Tap the umpire’s call','ಅಂಪೈರ್ ತೀರ್ಪು ಆಯ್ಕೆ')+'</small></div><div class="nc-rungrid">'+[0,1,2,3,4,6].map(n=>btn(String(n),String(n),'cricket.run('+n+')',n>=4?'nc-boundarybtn':'nc-runbtn',!ready)).join('')+'</div><div class="nc-extras">'+btn('Wide +1','ವೈಡ್ +1',"cricket.quickExtra('wide')",'nc-extra-btn',!ready)+btn('No ball +1','ನೋಬಾಲ್ +1',"cricket.quickExtra('nb')",'nc-extra-btn',!ready)+btn('Wicket','ವಿಕೆಟ್',"cricket.special('wicket')",'nc-red',!ready)+'</div><details class="nc-more"><summary>'+t('More outcomes','ಇತರ ಫಲಿತಾಂಶಗಳು')+'</summary><div class="nc-moregrid">'+[['wide','Wide + runs','ವೈಡ್ + ರನ್'],['nb','No ball + runs','ನೋಬಾಲ್ + ರನ್'],['bye','Byes','ಬೈ'],['leg','Leg byes','ಲೆಗ್ ಬೈ'],['other','Other runs (e.g. 5)','ಇತರ ರನ್ (ಉದಾ. 5)']].map(([k,en,kn])=>btn(en,kn,"cricket.special('"+k+"')",'nc-outline',!ready)).join('')+'</div></details></section>')+
 '<section class="nc-card nc-last"><div class="nc-cardhead"><h2>'+t('Recent deliveries','ಇತ್ತೀಚಿನ ಚೆಂಡುಗಳು')+'</h2>'+btn('↶ Undo','↶ ರದ್ದು','cricket.undo()','nc-outline',!a.length&&!x.i)+'</div>'+recent(a)+'</section><div class="nc-actions">'+btn('Scorecard','ಸ್ಕೋರ್‌ಕಾರ್ಡ್','cricket.tab(\'card\')','nc-outline')+btn('Share score','ಸ್ಕೋರ್ ಹಂಚಿ','cricket.share()','nc-primary')+'</div><details class="nc-rules"><summary>'+t('Match options','ಪಂದ್ಯದ ಆಯ್ಕೆಗಳು')+'</summary>'+btn('Download current scorecard','ಪ್ರಸ್ತುತ ಸ್ಕೋರ್‌ಕಾರ್ಡ್ ಡೌನ್‌ಲೋಡ್','cricket.download()','nc-outline')+btn('Discard match','ಪಂದ್ಯ ಅಳಿಸಿ','cricket.discard()','nc-red')+'</details>';
}
function extras(a){return a.reduce((r,e)=>r+(e.r-(e.bat??(e.b?e.r:0))),0)}
function scorecard(x,complete=false){
 let [a,b]=x.innings?stats(x):[x.a,x.b];return '<section class="nc-card"><h2>'+t('Match scorecard','ಪಂದ್ಯದ ಸ್ಕೋರ್‌ಕಾರ್ಡ್')+'</h2><p class="nc-muted">'+E(x.event||'')+' '+E(dateLabel(x))+'</p><div class="nc-summary">'+[a,b].map((s,i)=>'<div><strong>'+E(x.teams[i])+'</strong><b>'+tally(s)+'</b></div>').join('')+'</div>'+(complete?'<p class="nc-result">'+E(result(x))+'</p>':'')+'</section>'+(x.innings?x.innings.map((a,i)=>'<section class="nc-card"><h2>'+E(x.teams[i])+' · '+t('innings','ಇನ್ನಿಂಗ್ಸ್')+' '+(i+1)+'</h2><p>'+t('Runs','ರನ್')+' '+stat(a).r+' · '+t('Extras','ಹೆಚ್ಚುವರಿ')+' '+(a.every(e=>e.bat!==undefined)?extras(a):'—')+'</p>'+playerTable(x,i)+'<details class="nc-rules"><summary>'+t('Ball-by-ball record','ಚೆಂಡುಗಳ ದಾಖಲೆ')+'</summary><div class="nc-ledger">'+a.map((e,j)=>'<span>'+ (j+1)+'. '+E(e.l)+(e.striker?' · '+E(e.striker):'')+(e.out?' · '+E(e.out)+' '+E(dismissLabel(e.dismiss)):'')+'</span>').join('')+'</div></details></section>').join(''):'<p class="nc-muted">'+t('Older saved result; ball-by-ball details were not available.','ಹಳೆಯ ಫಲಿತಾಂಶ; ಚೆಂಡುಗಳ ವಿವರ ಲಭ್ಯವಿಲ್ಲ.')+'</p>')+'<div class="nc-actions">'+btn('Share score','ಸ್ಕೋರ್ ಹಂಚಿ','cricket.share()')+btn('Download scorecard','ಸ್ಕೋರ್‌ಕಾರ್ಡ್ ಡೌನ್‌ಲೋಡ್','cricket.download()','nc-outline')+'</div>'+status();
}
function historyView(){return '<section class="nc-card"><div class="nc-cardhead"><h2>'+t('Match results','ಪಂದ್ಯದ ಫಲಿತಾಂಶಗಳು')+'</h2><small>'+history.length+' '+t('saved','ಉಳಿಸಲಾಗಿದೆ')+'</small></div>'+(history.length?matches().map(({x,i})=>'<button class="nc-historyrow" onclick="cricket.openResult('+i+')"><div><small>'+E(x.event||t('Friendly match','ಸ್ನೇಹ ಪಂದ್ಯ'))+' · '+E(dateLabel(x))+'</small><strong>'+E(x.teams[0])+' vs '+E(x.teams[1])+'</strong><span>'+tally(x.a)+' — '+tally(x.b)+'</span><span class="nc-result">'+E(result(x))+'</span></div><span aria-hidden="true">›</span></button>').join(''):'<p class="nc-muted">'+t('Completed matches will appear here.','ಪೂರ್ಣಗೊಂಡ ಪಂದ್ಯಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.')+'</p>')+'</section>'}
function collectPlayers(filter){
 const players=new Map();let tracked=0;
 for(const [idx,x] of history.entries()){
  if(!filter(x)||!isDetailed(x)||!Array.isArray(x.innings))continue;
  tracked++;
  const seen=new Map();
  const player=(i,n)=>{
   if(!n)return null;
   const team=x.teams[i],key=JSON.stringify([String(team).trim().toLocaleLowerCase(),n.trim().toLocaleLowerCase()]);
   let p=players.get(key);
   if(!p){p={key,team,n,m:0,r:0,b:0,four:0,six:0,unknown:0,w:0,bb:0,br:0,games:[]};players.set(key,p)}
   if(!seen.has(key)){
    const row={idx,date:dateLabel(x),event:x.event||'',opponent:x.teams[1-i],...blankBat(),w:0,bb:0,br:0,batted:false,bowled:false};
    seen.set(key,row);p.games.push(row);p.m++;
   }
   return [p,seen.get(key)];
  };
  for(let i=0;i<2;i++){
   // Include named roster players (zero participation shown separately).
   for(const n of x.rosters[i])player(i,n);
   for(const e of x.innings[i]){
    const bat=player(i,e.striker),bow=player(1-i,e.bowler);
    if(bat)for(const q of bat){battingAdd(q,e);q.batted=true}
    if(bow)for(const q of bow){q.w+=e.bw||0;q.bb+=e.b;q.br+=e.charged??e.r;q.bowled=true}
   }
  }
 }
 return {all:[...players.values()],tracked}
}
function capCards(all){
 const cap=(k,en,kn,cls,unitEn,unitKn)=>{
  const max=Math.max(0,...all.map(p=>p[k])),top=max>0?all.filter(p=>p[k]===max).sort((a,b)=>a.n.localeCompare(b.n)):[];
  return '<div class="nc-cap '+cls+'"><span class="nc-caplabel">'+t(en,kn)+'</span><strong>'+max+' <small>'+t(unitEn,unitKn)+'</small></strong>'+(top.length?top.map(q=>'<b>'+E(q.n)+'</b><small>'+E(q.team)+'</small>').join(''):'<small>'+t('No leader yet','ಇನ್ನೂ ಅಗ್ರ ಆಟಗಾರ ಇಲ್ಲ')+'</small>')+(top.length>1?'<small>'+t('Joint leaders','ಜಂಟಿ ಅಗ್ರ ಆಟಗಾರರು')+'</small>':'')+'</div>';
 };
 return '<div class="nc-caps">'+cap('r','Orange Cap','ಆರೆಂಜ್ ಕ್ಯಾಪ್','nc-orange','runs','ರನ್')+cap('w','Purple Cap','ಪರ್ಪಲ್ ಕ್ಯಾಪ್','nc-purple','wickets','ವಿಕೆಟ್')+'</div>';
}
function ranking(all,k,en,kn){
 const list=all.filter(p=>p[k]>0).sort((a,b)=>b[k]-a[k]||a.n.localeCompare(b.n));
 return '<h3>'+t(en,kn)+'</h3>'+(list.length?'<div class="nc-leaders">'+list.map(q=>'<div><span class="nc-rank">'+(1+list.findIndex(p=>p[k]===q[k]))+'</span><div><strong>'+E(q.n)+'</strong><small>'+E(q.team)+'</small></div><b>'+q[k]+'</b></div>').join('')+'</div>':'<p class="nc-muted">'+t('No recorded player totals yet.','ಆಟಗಾರರ ಮೊತ್ತ ಇನ್ನೂ ದಾಖಲಾಗಿಲ್ಲ.')+'</p>')
}
function leaders(event){
 const {all,tracked}=collectPlayers(x=>x.event===event);
 return '<section class="nc-card"><h2>'+t('Player leaderboards','ಆಟಗಾರರ ಅಗ್ರಪಟ್ಟಿ')+'</h2>'+capCards(all)+'<p class="nc-muted">'+tracked+' '+t('player-tracked matches on this device. Quick-scored matches excluded. Equal totals share a rank.','ಈ ಸಾಧನದಲ್ಲಿ ಆಟಗಾರರ ವಿವರದ ಪಂದ್ಯಗಳು. ತ್ವರಿತ ಸ್ಕೋರ್ ಪಂದ್ಯಗಳು ಹೊರತು. ಸಮಾನ ಮೊತ್ತಕ್ಕೆ ಸಮಾನ ಸ್ಥಾನ.')+'</p><details class="nc-rules"><summary>'+t('View all rankings','ಎಲ್ಲಾ ಸ್ಥಾನಗಳನ್ನು ನೋಡಿ')+'</summary>'+ranking(all,'r','Top runs','ಅತಿ ಹೆಚ್ಚು ರನ್')+ranking(all,'w','Top wickets','ಅತಿ ಹೆಚ್ಚು ವಿಕೆಟ್')+'</details><div class="nc-actions">'+btn('Player match records','ಆಟಗಾರರ ಪಂದ್ಯ ದಾಖಲೆ','cricket.openPlayersFromTable()','nc-outline')+'</div></section>'
}
function playerRecords(){
 const events=[...new Set(history.filter(isDetailed).map(x=>x.event||''))].sort();
 const choices=[['all',t('All saved matches','ಎಲ್ಲಾ ಉಳಿಸಿದ ಪಂದ್ಯಗಳು')],...events.map(e=>['event:'+e,e||t('Friendly matches','ಸ್ನೇಹ ಪಂದ್ಯಗಳು')])];
 if(!choices.some(q=>q[0]===recordEvent))recordEvent='all';
 const {all,tracked}=collectPlayers(x=>recordEvent==='all'||'event:'+(x.event||'')===recordEvent);
 all.sort((a,b)=>a.team.localeCompare(b.team)||a.n.localeCompare(b.n));
 const found=all.find(q=>q.key===recordPlayer);
 let body='<section class="nc-card"><h2>'+t('Player records','ಆಟಗಾರರ ದಾಖಲೆ')+'</h2><p class="nc-muted">'+t('Choose a tournament or all matches, then select a player to see each saved match. Use the same name and team in every match.','ಪಂದ್ಯಾವಳಿ ಅಥವಾ ಎಲ್ಲಾ ಪಂದ್ಯ ಆಯ್ಕೆಮಾಡಿ, ನಂತರ ಆಟಗಾರರ ಪ್ರತಿ ಉಳಿಸಿದ ಪಂದ್ಯ ನೋಡಿ. ಪ್ರತೀ ಪಂದ್ಯದಲ್ಲಿ ಒಂದೇ ಹೆಸರು ಮತ್ತು ತಂಡ ಬಳಸಿ.')+'</p><label for="nc-record-event">'+t('Matches','ಪಂದ್ಯಗಳು')+'</label><select id="nc-record-event" onchange="cricket.recordFilter(this.value)">'+choices.map(([v,n])=>'<option value="'+E(v)+'"'+(v===recordEvent?' selected':'')+'>'+E(n)+'</option>').join('')+'</select>';
 if(!all.length)return body+'<p>'+t('No player records yet. Choose Player scoring, enter both teams’ players and save the completed match.','ಆಟಗಾರರ ದಾಖಲೆ ಇನ್ನೂ ಇಲ್ಲ. ಪಂದ್ಯ ಪ್ರಾರಂಭಿಸುವಾಗ ವೈಯಕ್ತಿಕ ಅಂಕಗಳನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ ಮತ್ತು ಫಲಿತಾಂಶ ಉಳಿಸಿ.')+'</p>'+btn('Start a match','ಪಂದ್ಯ ಆರಂಭಿಸಿ','cricket.tab(\'score\')')+'</section>';
 body+=capCards(all)+'<p class="nc-muted">'+tracked+' '+t('completed player-tracked matches. Quick matches are excluded.','ಪೂರ್ಣಗೊಂಡ ಆಟಗಾರರ ವಿವರದ ಪಂದ್ಯಗಳು. ತ್ವರಿತ ಪಂದ್ಯಗಳನ್ನು ಸೇರಿಸಿಲ್ಲ.')+'</p><label for="nc-record-player">'+t('Choose player','ಆಟಗಾರ ಆಯ್ಕೆಮಾಡಿ')+'</label><select id="nc-record-player" onchange="cricket.recordPlayer(this.value)"><option value="">'+t('Select a player','ಆಟಗಾರ ಆಯ್ಕೆಮಾಡಿ')+'</option>'+all.map(q=>'<option value="'+E(q.key)+'"'+(q===found?' selected':'')+'>'+E(q.n)+' · '+E(q.team)+'</option>').join('')+'</select></section>';
 if(found){
  const q=found;
  body+='<section class="nc-card"><h2>'+E(q.n)+'</h2><p class="nc-muted">'+E(q.team)+' · '+q.m+' '+t('named match rosters','ಪಂದ್ಯದ ಆಟಗಾರರ ಪಟ್ಟಿಗಳು')+'</p><div class="nc-player-totals">'+[['Runs','ರನ್',q.r],['Wickets','ವಿಕೆಟ್',q.w],['Fours','ನಾಲ್ಕು',boundaryCount(q,'four')],['Sixes','ಆರು',boundaryCount(q,'six')],['Legal balls faced','ಎದುರಿಸಿದ ಸರಿ ಚೆಂಡುಗಳು',q.b],['Bowling overs','ಬೌಲಿಂಗ್ ಓವರ್',ov(q.bb)]].map(([en,kn,v])=>'<div><small>'+t(en,kn)+'</small><b>'+v+'</b></div>').join('')+'</div><h3>'+t('Match by match','ಪಂದ್ಯವಾರು')+'</h3>'+q.games.slice().reverse().map(g=>'<button class="nc-historyrow" onclick="cricket.openResult('+g.idx+')"><div><small>'+E(g.date)+' · '+E(g.event||t('Friendly','ಸ್ನೇಹ ಪಂದ್ಯ'))+'</small><strong>vs '+E(g.opponent)+'</strong><span>'+t('Batting','ಬ್ಯಾಟಿಂಗ್')+': '+(g.batted?g.r+' '+t('runs','ರನ್')+' ('+g.b+' LB) · '+boundaryCount(g,'four')+' × 4, '+boundaryCount(g,'six')+' × 6':t('No batting deliveries recorded','ಬ್ಯಾಟಿಂಗ್ ಚೆಂಡು ದಾಖಲಾಗಿಲ್ಲ'))+'</span><span>'+t('Bowling','ಬೌಲಿಂಗ್')+': '+(g.bowled?ov(g.bb)+' O · '+g.br+' R · '+g.w+' W':t('Did not bowl','ಬೌಲಿಂಗ್ ಮಾಡಿಲ್ಲ'))+'</span></div><span aria-hidden="true">›</span></button>').join('')+'<p class="nc-muted">'+t('Tap a match to see its full scorecard. LB = legal balls faced; ≥ means older boundaries are unconfirmed.','ಪೂರ್ಣ ಸ್ಕೋರ್‌ಕಾರ್ಡ್ ನೋಡಲು ಪಂದ್ಯ ಆಯ್ಕೆಮಾಡಿ. LB = ಸರಿ ಚೆಂಡುಗಳು; ≥ ಎಂದರೆ ಹಳೆಯ ಬೌಂಡರಿ ದೃಢವಾಗಿಲ್ಲ.')+'</p></section>';
 }
 return body+'<section class="nc-card">'+ranking(all,'r','Top runs','ಅತಿ ಹೆಚ್ಚು ರನ್')+ranking(all,'w','Top wickets','ಅತಿ ಹೆಚ್ಚು ವಿಕೆಟ್')+'</section>';
}
function points(){
 const events=[...new Set(history.map(x=>x.event).filter(Boolean))].sort();if(!events.includes(standingsEvent))standingsEvent=events[0]||'';
 const teams=new Map();for(const x of history.filter(x=>x.event&&x.event===standingsEvent)){let {win}=outcome(x);x.teams.forEach((n,i)=>{const key=String(n).trim().toLocaleLowerCase();let q=teams.get(key)||{n,p:0,w:0,l:0,t:0,pts:0};q.p++;if(win<0){q.t++;q.pts++}else if(i===win){q.w++;q.pts+=2}else q.l++;teams.set(key,q)})}
 let rows=[...teams.values()].sort((a,b)=>b.pts-a.pts||b.w-a.w||a.n.localeCompare(b.n));
 return '<section class="nc-card"><h2>'+t('Tournament points table','ಪಂದ್ಯಾವಳಿ ಅಂಕಪಟ್ಟಿ')+'</h2><p class="nc-muted">'+t('Calculated from completed matches saved on this device. Enter the exact same tournament name and team names for each match.','ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿದ ಪೂರ್ಣ ಪಂದ್ಯಗಳಿಂದ ಲೆಕ್ಕ. ಪ್ರತೀ ಪಂದ್ಯದಲ್ಲಿ ಒಂದೇ ಪಂದ್ಯಾವಳಿ ಮತ್ತು ತಂಡದ ಹೆಸರು ಬಳಸಿ.')+'</p>'+(events.length?'<label for="nc-tour">'+t('Tournament','ಪಂದ್ಯಾವಳಿ')+'</label><select id="nc-tour" onchange="cricket.tableEvent(this.value)">'+events.map(k=>'<option value="'+E(k)+'"'+(k===standingsEvent?' selected':'')+'>'+E(k)+'</option>').join('')+'</select><div class="nc-tablewrap"><table><thead><tr><th>'+t('Team','ತಂಡ')+'</th><th>P</th><th>W</th><th>L</th><th>T</th><th>Pts</th></tr></thead><tbody>'+rows.map(q=>'<tr><td>'+E(q.n)+'</td><td>'+q.p+'</td><td>'+q.w+'</td><td>'+q.l+'</td><td>'+q.t+'</td><td><strong>'+q.pts+'</strong></td></tr>').join('')+'</tbody></table></div><p class="nc-muted">'+t('P = played, W = won, L = lost, T = tied. Win 2; tie 1; loss 0. No NRR or official tie-break; confirm local rules.','P = ಪಂದ್ಯ, W = ಗೆಲುವು, L = ಸೋಲು, T = ಸಮಬಲ. ಗೆಲುವು 2; ಟೈ 1; ಸೋಲು 0. NRR ಅಥವಾ ಅಧಿಕೃತ ಟೈಬ್ರೇಕ್ ಇಲ್ಲ; ಸ್ಥಳೀಯ ನಿಯಮ ದೃಢಪಡಿಸಿ.')+'</p>':'<p>'+t('Start a match, enter a tournament name, then save the completed result to build the points table.','ಅಂಕಪಟ್ಟಿ ನಿರ್ಮಿಸಲು ಪಂದ್ಯಾವಳಿ ಹೆಸರಿನೊಂದಿಗೆ ಪಂದ್ಯ ಉಳಿಸಿ.')+'</p>'+btn('Go to match setup','ಪಂದ್ಯದ ವಿವರಗಳಿಗೆ ಹೋಗಿ','cricket.tab(\'score\')'))+'</section>'+(standingsEvent?leaders(standingsEvent):'')}
function draw(){let el=$('cricketPanel');if(!el)return;let body=view==='history'?historyView():view==='table'?points():view==='players'?playerRecords():view==='edit'&&canEdit(m)?startForm()+status():view==='result'&&history[selected]?btn('‹ All results','‹ ಎಲ್ಲಾ ಫಲಿತಾಂಶ','cricket.tab(\'history\')','nc-outline')+scorecard(history[selected],true)+(!m&&history[selected].innings?'<details class="nc-rules"><summary>'+t('Correct saved result','ಉಳಿಸಿದ ಫಲಿತಾಂಶ ತಿದ್ದುಪಡಿ')+'</summary><p>'+t('Reopen this match, then undo the incorrect ball and save again. It will be temporarily removed from the points table.','ಪಂದ್ಯವನ್ನು ಮರುತೆರೆಯಿರಿ, ತಪ್ಪಾದ ಚೆಂಡನ್ನು ರದ್ದು ಮಾಡಿ ಮತ್ತೆ ಉಳಿಸಿ. ಅಂಕಪಟ್ಟಿಯಿಂದ ತಾತ್ಕಾಲಿಕವಾಗಿ ತೆಗೆದುಹಾಕಲಾಗುತ್ತದೆ.')+'</p>'+btn('Reopen for correction','ತಿದ್ದುಪಡಿಗಾಗಿ ಮರುತೆರೆಯಿರಿ','cricket.reopen()','nc-outline')+'</details>':'')+'<details class="nc-rules"><summary>'+t('Manage result','ಫಲಿತಾಂಶ ನಿರ್ವಹಿಸಿ')+'</summary>'+btn('Delete this saved result','ಈ ಉಳಿಸಿದ ಫಲಿತಾಂಶ ಅಳಿಸಿ','cricket.deleteResult()','nc-red')+'</details>':view==='card'&&m?btn('‹ Back to scoring','‹ ಸ್ಕೋರಿಂಗ್‌ಗೆ','cricket.tab(\'score\')','nc-outline')+scorecard(m,m.i===1&&ended(m)):m?live():startForm()+status();el.innerHTML='<div class="nc-shell">'+heading()+tabs()+body+'<p class="nc-foot">'+t('Scores are saved on this device, not live-synced. First load requires internet. Share approved scores and player names with permission.','ಅಂಕಗಳು ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಯುತ್ತವೆ; ಲೈವ್ ಸಿಂಕ್ ಇಲ್ಲ. ಮೊದಲ ಬಾರಿಗೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು. ಅನುಮತಿ ಪಡೆದ ಸ್ಕೋರ್ ಮತ್ತು ಆಟಗಾರರ ಹೆಸರು ಹಂಚಿ.')+'</p></div>'}
function update(){notice='';persist();draw()}
function say(en,kn){notice=t(en,kn);draw()}
function roster(s){return String(s).split(/[,\r\n]+/).map(n=>n.trim()).filter(Boolean)}
function record(e){
 if(!m||view==='edit'||ended(m)||!lineupValid(m))return false;
 let i=m.i,s=stat(m.innings[i]);
 if(!validEvent(e))return false;
 if(isDetailed(m)){
  let f=m.lineups[i];e.before=clone(f);e.striker=f.s;e.bowler=f.bowler;
  if(e.w){if(!e.out||![f.s,f.n].includes(e.out))return false;f.s=f.s===e.out?'':f.s;f.n=f.n===e.out?'':f.n;f.change=true}
  else if(e.rotate)[f.s,f.n]=[f.n,f.s];
  if(e.b&&(s.b+1)%6===0){if(!e.w)[f.s,f.n]=[f.n,f.s];f.change=true}
 }
 m.innings[i].push(e);delivery=null;update();return true
}
function makeEvent(kind,runs,source='bat',dismiss='',out='',rotate=null){
 const b=kind==='legal'?1:0,p=b?0:1,wide=kind==='wide',bat=wide||source!=='bat'?0:runs,charged=wide?p+runs:p+bat,w=dismiss?1:0;
 const l=(wide?'Wd':kind==='nb'?'Nb':source==='bye'?'B':source==='leg'?'Lb':'')+((wide||kind==='nb')?'+'+(p+runs):String(runs))+(w?' W':'');
 return {r:p+runs,b,w,l,kind,bat,charged,source,dismiss,out,bw:w&&['bowled','caught','lbw','stumped','hit'].includes(dismiss)?1:0,rotate:rotate===null?runs%2===1:!!rotate,boundary:0}
}
function target(){return view==='result'?history[selected]:m}
function shareText(x,full=false){
 const [a,b]=x.innings?stats(x):[x.a,x.b],complete=!x.innings||x===history[selected]||x.i===1&&ended(x);
 let lines=['🏏 NAMMA KILLA GALLI — '+t('Cricket','ಕ್ರಿಕೆಟ್'),x.event||'',x.teams[0]+' '+tally(a),x.teams[1]+' '+(x.innings&&x.i===0?t('Yet to bat','ಬ್ಯಾಟಿಂಗ್ ಬಾಕಿ'):tally(b)),complete?result(x):x.i===1?t('Target','ಗುರಿ')+' '+(a.r+1)+' · '+t('Need','ಬೇಕಿದೆ')+' '+Math.max(0,a.r+1-b.r)+' / '+Math.max(0,x.o*6-b.b)+' '+t('balls','ಚೆಂಡುಗಳು'):t('First innings','ಮೊದಲ ಇನ್ನಿಂಗ್ಸ್')];
 if(full&&x.innings)for(let i=0;i<2;i++){
  lines.push('',x.teams[i]+' — '+t('Ball record','ಚೆಂಡು ದಾಖಲೆ'));x.innings[i].forEach((e,j)=>lines.push((j+1)+'. '+e.l+(e.striker?' | '+e.striker:'')+(e.bowler?' | '+e.bowler:'')+(e.out?' | '+e.out+' '+dismissLabel(e.dismiss):'')))
  if(isDetailed(x)){let bat=Object.create(null),bowl=Object.create(null);for(const e of x.innings[i]){if(e.striker){let q=bat[e.striker]??=blankBat();battingAdd(q,e)}if(e.bowler){let q=bowl[e.bowler]??={r:0,b:0,w:0};q.r+=e.charged??e.r;q.b+=e.b;q.w+=e.bw||0}if(e.w&&e.out)(bat[e.out]??=blankBat()).out=e.dismiss}lines.push(t('Batting (runs / legal balls / fours / sixes)','ಬ್ಯಾಟಿಂಗ್ (ರನ್ / ಸರಿ ಚೆಂಡು / ನಾಲ್ಕು / ಆರು)'));for(const [n,q] of Object.entries(bat))lines.push(n+': '+q.r+' / '+q.b+' / '+boundaryCount(q,'four')+' / '+boundaryCount(q,'six')+(q.out?' '+dismissLabel(q.out):''));lines.push(t('Bowling (overs / runs / wickets)','ಬೌಲಿಂಗ್ (ಓವರ್ / ರನ್ / ವಿಕೆಟ್)'));for(const [n,q] of Object.entries(bowl))lines.push(n+': '+ov(q.b)+' / '+q.r+' / '+q.w)}
 }
 lines.push('',t('Unofficial score recorded on this device.','ಈ ಸಾಧನದಲ್ಲಿ ದಾಖಲಿಸಿದ ಅನಧಿಕೃತ ಸ್ಕೋರ್.'));return lines.filter((x,i)=>x||i!==1).join('\n')
}
window.cricket={
 setup(k,v){if(!Object.hasOwn(setup,k))return;setup[k]=v;if(k==='detail'){draw();return}
  if(k==='pa'||k==='pb'){const el=$('nc-'+k+'-count');if(el)el.textContent=countLabel(k)}
  if(k==='a'||k==='b'){const key=k==='a'?'pa':'pb',el=$('nc-'+key+'-team');if(el)el.textContent=v.trim()|| (k==='a'?t('First team','ಮೊದಲ ತಂಡ'):t('Second team','ಎರಡನೇ ತಂಡ'))}
  if(k==='w'){const el=$('nc-roster-rule');if(el)el.textContent=requiredLabel()}
 },
 preset(n){if(validInt(n,1,50)){setup.o=n;draw()}},
 start(e){e?.preventDefault();const editing=view==='edit'&&canEdit(m);if(m&&!editing)return;const a=setup.a.trim(),b=setup.b.trim(),o=Number(setup.o),w=Number(setup.w);if(!a||!b||a.toLowerCase()===b.toLowerCase()||!validInt(o,1,50)||!validInt(w,1,10)){say('Enter two different teams, 1–50 overs and 1–10 wickets.','ಎರಡು ಬೇರೆ ತಂಡಗಳು, 1–50 ಓವರ್ ಮತ್ತು 1–10 ವಿಕೆಟ್ ನಮೂದಿಸಿ.');return}let rosters=[roster(setup.pa),roster(setup.pb)];if(setup.detail&&rosters.some(a=>a.length<w+1||a.length>15||a.some(n=>n.length>40)||new Set(a.map(n=>n.toLowerCase())).size!==a.length)){say('Enter '+(w+1)+'–15 unique player names for each team. You entered '+rosters[0].length+' and '+rosters[1].length+'. For smaller teams, reduce wickets.','ಪ್ರತಿ ತಂಡಕ್ಕೆ '+(w+1)+'–15 ವಿಭಿನ್ನ ಆಟಗಾರರ ಹೆಸರುಗಳನ್ನು ನಮೂದಿಸಿ. ನೀವು '+rosters[0].length+' ಮತ್ತು '+rosters[1].length+' ನಮೂದಿಸಿದ್ದೀರಿ. ಚಿಕ್ಕ ತಂಡಗಳಿಗೆ ವಿಕೆಟ್‌ಗಳನ್ನು ಕಡಿಮೆ ಮಾಡಿ.');return}
 m={teams:[a,b],o,w,i:0,innings:[[],[]],event:setup.event.trim().slice(0,60),created:editing?m.created||new Date().toISOString():new Date().toISOString(),detail:!!setup.detail,rosters:setup.detail?rosters:[],lineups:[{s:'',n:'',bowler:'',change:true},{s:'',n:'',bowler:'',change:true}]};setup={a:'',b:'',event:'',o:6,w:5,detail:true,pa:'',pb:''};view='score';update();$('cricketPanel')?.scrollIntoView({block:'start'})},
 editSetup(){if(!canEdit(m))return;setup={a:m.teams[0],b:m.teams[1],event:m.event||'',o:m.o,w:m.w,detail:true,pa:isDetailed(m)?m.rosters[0].join('\n'):'',pb:isDetailed(m)?m.rosters[1].join('\n'):''};view='edit';notice='';delivery=null;draw();$('cricketPanel')?.scrollIntoView({block:'start'})},
 cancelSetup(){if(view!=='edit')return;setup={a:'',b:'',event:'',o:6,w:5,detail:true,pa:'',pb:''};view='score';notice='';draw()},
 mountHome(){const main=$('app');if(!main||$('nammaCricketHome'))return;const primary=main.querySelector('.home-primary');if(primary)primary.insertAdjacentHTML('afterend',cricketHome());else main.insertAdjacentHTML('beforeend',cricketHome())},
 open(v='score'){this.tab(v);go(30)},
 tab(v){if(view==='edit')this.cancelSetup();view=['score','history','table','card','players'].includes(v)?v:'score';selected=-1;delivery=null;notice='';draw()},
 choosePlayer(role,name){if(!isDetailed(m)||ended(m)||!['s','n','bowler'].includes(role))return;const a=role==='bowler'?m.rosters[1-m.i]:eligible(m,m.i);if(name&&!a.includes(name))return;let f=m.lineups[m.i];f[role]=name;f.change=true;delivery=null;persist();draw()},
 confirmPlayers(e){e?.preventDefault();if(!isDetailed(m)||ended(m))return;let f=m.lineups[m.i];f.change=false;if(!lineupValid(m)){f.change=true;say('Choose two different eligible batters and a bowler.','ಎರಡು ವಿಭಿನ್ನ ಅರ್ಹ ಬ್ಯಾಟರ್ ಮತ್ತು ಬೌಲರ್ ಆಯ್ಕೆಮಾಡಿ.');return}delivery=null;update()},
 run(n){if(validInt(n,0,6)){const e=makeEvent('legal',n);e.boundary=[4,6].includes(n)?n:0;record(e)}},
 quickExtra(k){if(['wide','nb'].includes(k))record(makeEvent(k,0))},
 special(k){if(!m||ended(m)||!lineupValid(m)||!['wide','nb','bye','leg','wicket','other'].includes(k))return;delivery={ui:k,kind:k==='wide'||k==='nb'?k:'legal',dismiss:k==='wicket'?'bowled':'',source:k==='bye'||k==='leg'?k:'bat',runs:['bye','leg','other'].includes(k)?1:0,out:isDetailed(m)?m.lineups[m.i].s:'',rotate:null,boundary:0};notice='';draw()},
 editDelivery(k,v){if(!delivery||!Object.hasOwn(delivery,k)||k==='ui')return;delivery[k]=v;if(k==='kind'){delivery.dismiss=v==='legal'?'bowled':'runout';delivery.out=isDetailed(m)?m.lineups[m.i].s:''}if(k==='kind'||k==='dismiss')draw()},
 cancelDelivery(){delivery=null;draw()},
 recordSpecial(e){e?.preventDefault();if(!delivery||!m)return;const d=delivery,r=Number(d.runs);if(String(d.runs).trim()===''||!validInt(r,['bye','leg','other'].includes(d.ui)?1:0,36))return say('Check the runs entered.','ನಮೂದಿಸಿದ ರನ್ ಪರಿಶೀಲಿಸಿ.');
 if(d.ui==='wicket'&&['bowled','caught','lbw','stumped','hit'].includes(d.dismiss)&&r!==0)return say('Use zero completed runs for this dismissal (wide penalty is added automatically). Use run out if applicable.','ಈ ಔಟ್‌ಗೆ ಪೂರ್ಣಗೊಂಡ ರನ್ ಶೂನ್ಯ ಇರಲಿ (ವೈಡ್ ದಂಡ ಸ್ವಯಂ ಸೇರುತ್ತದೆ). ಅನ್ವಯಿಸಿದರೆ ರನ್ ಔಟ್ ಬಳಸಿ.');
 const out=isDetailed(m)&&d.ui==='wicket'?(['runout','other'].includes(d.dismiss)?d.out:m.lineups[m.i].s):'';
 if(d.ui==='wicket'&&isDetailed(m)&&![m.lineups[m.i].s,m.lineups[m.i].n].includes(out))return say('Select the dismissed batter.','ಔಟ್ ಆದ ಬ್ಯಾಟರ್ ಆಯ್ಕೆಮಾಡಿ.');
 const e1=makeEvent(d.kind,r,d.source,d.dismiss,out,d.rotate);if(d.boundary){if(![4,6].includes(d.boundary)||e1.bat!==d.boundary)return say('Boundary must match the runs off the bat.','ಬೌಂಡರಿ ಬ್ಯಾಟ್‌ನಿಂದ ಬಂದ ರನ್‌ಗಳಿಗೆ ಹೊಂದಬೇಕು.');e1.boundary=d.boundary}record(e1)
 },
 next(){if(!m||m.i!==0||!ended(m))return;m.i=1;delivery=null;update();$('cricketPanel')?.scrollIntoView({block:'start'})},
 undo(){if(!m)return;delivery=null;let a=m.innings[m.i];if(a.length){let e=a.pop();if(isDetailed(m)&&e.before)m.lineups[m.i]=e.before}else if(m.i===1)m.i=0;else return;update()},
 discard(){if(m&&confirm(t('Discard this unsaved match? Saved results are kept.','ಈ ಉಳಿಸದ ಪಂದ್ಯ ಅಳಿಸಬೇಕೇ? ಉಳಿಸಿದ ಫಲಿತಾಂಶ ಉಳಿಯುತ್ತದೆ.'))){m=null;delivery=null;update()}},
 finish(){if(!m||m.i!==1||!ended(m))return;const [a,b]=stats(m);history.push({...clone(m),a,b,date:new Date().toISOString()});m=null;selected=history.length-1;view='result';update();if(saved){notice=t('Result saved on this device.','ಫಲಿತಾಂಶ ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.');draw()}},
 openResult(i){if(validInt(i,0,history.length-1)){selected=i;view='result';notice='';draw()}},
 reopen(){if(m||view!=='result'||!validMatch(history[selected])||!confirm(t('Reopen this saved match for correction?','ತಿದ್ದುಪಡಿಗಾಗಿ ಪಂದ್ಯ ಮರುತೆರೆಯಬೇಕೇ?')))return;m=clone(history[selected]);delete m.a;delete m.b;history.splice(selected,1);selected=-1;view='score';delivery=null;update()},
 deleteResult(){if(view!=='result'||!history[selected]||!confirm(t('Delete this saved match and remove it from tournament statistics?','ಈ ಉಳಿಸಿದ ಪಂದ್ಯ ಮತ್ತು ಪಂದ್ಯಾವಳಿ ಅಂಕಗಳನ್ನು ಅಳಿಸಬೇಕೇ?')))return;history.splice(selected,1);selected=-1;view='history';update()},
 tableEvent(v){standingsEvent=v;draw()},
 recordFilter(v){recordEvent=v;recordPlayer='';draw()},
 recordPlayer(v){recordPlayer=v;draw()},
 openPlayersFromTable(){recordEvent='event:'+standingsEvent;recordPlayer='';this.tab('players')},
 async share(){const x=target();if(!x)return;const text=shareText(x);try{if(navigator.share){await navigator.share({title:'Namma Cricket',text});say('Share action completed.','ಹಂಚಿಕೆ ಕ್ರಮ ಪೂರ್ಣಗೊಂಡಿದೆ.')}else if(navigator.clipboard){await navigator.clipboard.writeText(text);say('Score copied. Paste into WhatsApp or a message.','ಸ್ಕೋರ್ ನಕಲಿಸಲಾಗಿದೆ. ವಾಟ್ಸಾಪ್ ಅಥವಾ ಸಂದೇಶದಲ್ಲಿ ಅಂಟಿಸಿ.')}else{this.copyFallback(text)}}catch(e){if(e?.name!=='AbortError')this.copyFallback(text)}},
 copyFallback(text){let el=$('cricketPanel');if(!el)return;let area=document.createElement('textarea');area.readOnly=true;area.value=text;area.setAttribute('aria-label',t('Copy this score','ಸ್ಕೋರ್ ನಕಲಿಸಿ'));el.appendChild(area);area.focus();area.select();area.scrollIntoView({block:'center'});},
 download(){const x=target();if(x)download('namma-cricket-scorecard.txt',shareText(x,true),'text/plain')},
 // Backward compatibility for old scoring callers; new UI uses the typed events.
 ball(r,b,w,l){if(isDetailed(m)||!validInt(r,0,36)||!validInt(b,0,1)||!validInt(w,0,1))return;record({r,b,w,l:String(l).slice(0,24),kind:b?'legal':'wide',bat:b?r:0,charged:r})},
};
function cricketHome(){
 const action=m?(m.i===1&&ended(m)?t('Finish match','ಪಂದ್ಯ ಪೂರ್ಣಗೊಳಿಸಿ'):t('Resume match','ಪಂದ್ಯ ಮುಂದುವರಿಸಿ')):t('Start a match','ಪಂದ್ಯ ಆರಂಭಿಸಿ');
 let snapshot='';
 if(m){
  const s=stats(m)[m.i];
  snapshot='<div class="nc-home-snapshot"><span>'+t('Unfinished match · on this device','ಬಾಕಿ ಪಂದ್ಯ · ಈ ಸಾಧನದಲ್ಲಿ')+'</span><strong>'+E(m.teams[0])+' vs '+E(m.teams[1])+'</strong><div>'+E(m.teams[m.i])+' · '+s.r+'/'+s.w+' <small>('+ov(s.b)+' / '+m.o+' '+t('overs','ಓವರ್')+')</small></div></div>';
 }else if(history.length){
  const last=history[history.length-1];
  snapshot='<div class="nc-home-snapshot"><span>'+t('Last saved result','ಕೊನೆಯ ಉಳಿಸಿದ ಫಲಿತಾಂಶ')+'</span><strong>'+E(last.teams[0])+' vs '+E(last.teams[1])+'</strong><div>'+E(result(last))+'</div></div>';
 }
 return '<section id="nammaCricketHome" class="nc-home" aria-labelledby="nc-home-title"><div class="nc-home-head"><span class="nc-home-icon" aria-hidden="true">🏏</span><div><h2 id="nc-home-title">'+t('Namma Cricket','ನಮ್ಮ ಕ್ರಿಕೆಟ್')+'</h2><p>'+t('Score your matches and celebrate local players.','ನಿಮ್ಮ ಪಂದ್ಯಗಳ ಸ್ಕೋರ್ ದಾಖಲಿಸಿ, ಸ್ಥಳೀಯ ಆಟಗಾರರನ್ನು ಪ್ರೋತ್ಸಾಹಿಸಿ.')+'</p></div></div>'+snapshot+'<button type="button" class="nc-home-start" onclick="cricket.open(\'score\')">'+action+' <span aria-hidden="true">→</span></button><div class="nc-home-links">'+[
  ['history','Results','ಫಲಿತಾಂಶ'],['table','Points table','ಅಂಕಪಟ್ಟಿ'],['players','Player records','ಆಟಗಾರರ ದಾಖಲೆ']
 ].map(([id,en,kn])=>'<button type="button" onclick="cricket.open(\''+id+'\')">'+t(en,kn)+'</button>').join('')+'</div><p class="nc-home-note">'+t('Scores and records stay on this device.','ಸ್ಕೋರ್ ಮತ್ತು ದಾಖಲೆಗಳು ಈ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತವೆ.')+'</p></section>';
}
const old=render;render=function(){if(page===30){page=0;old();page=30;$('app').innerHTML='<section id="cricketPanel"></section>';draw()}else old()};render();
})();
