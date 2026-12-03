/* BYTE BLASTER — an original one-minute pixel-arcade challenge.
   Keyboard: ←/→ or A/D, Space to fire, P to pause.
   Pointer controls on phones/tablets. All rendering runs offline in canvas. */
(()=>{
 'use strict';
 const canvas=document.getElementById('byte-game'); if(!canvas)return;
 const ctx=canvas.getContext('2d'); if(!ctx)return;
 const W=canvas.width,H=canvas.height;
 const el=id=>document.getElementById(id);
 const scoreEl=el('game-score'),bestEl=el('game-best'),timeEl=el('game-time'),livesEl=el('game-lives');
 const stateEl=el('game-state'),pauseBtn=el('game-pause'),overlay=el('game-overlay'),overlayTitle=el('game-overlay-title'),overlayText=el('game-overlay-text'),startBtn=el('game-start');
 const BUDDY=['00100100','00011000','01111110','11111111','11011011','11111111','00100100','01000010'];
 const BUG=['00100100','01011010','11111111','10100101','11111111','01011010','10000001'];
 let mode='ready',score=0,best=0,lives=3,remaining=60,playerX=W/2,fireCooldown=0,spawnClock=0,hurtClock=0;
 let enemies=[],bullets=[],enemyBullets=[],sparks=[],runningFrame=0,lastFrame=0,controls={left:false,right:false,fire:false};
 const stars=Array.from({length:55},(_,i)=>({x:(i*149+71)%W,y:(i*223+29)%H,r:i%5===0?2:1}));
 try{best=Math.max(0,Number(localStorage.getItem('byteclub-blaster-best')||0)||0)}catch{}
 const fmt=n=>String(Math.floor(n)).padStart(6,'0');
 const updateHUD=()=>{scoreEl.textContent=fmt(score);bestEl.textContent=fmt(best);const secs=Math.max(0,Math.ceil(remaining));timeEl.textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');livesEl.textContent=Array.from({length:lives},()=> '♥').join(' ')||'—';stateEl.textContent=mode.toUpperCase()};
 function paintSprite(pattern,x,y,pixel,color){ctx.fillStyle=color;for(let row=0;row<pattern.length;row++)for(let col=0;col<pattern[row].length;col++)if(pattern[row][col]==='1')ctx.fillRect(Math.round(x+col*pixel),Math.round(y+row*pixel),pixel,pixel)}
 function draw(){
  ctx.fillStyle='#0d1831';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#1e355a';stars.forEach(s=>ctx.fillRect(s.x,s.y,s.r,s.r));
  ctx.fillStyle='#253858';for(let y=32;y<H;y+=36){ctx.fillRect(0,y,W,1)}
  ctx.fillStyle='#344b69';ctx.fillRect(22,H-69,W-44,2);
  // Player is the little cyan pixel alien used on the header and homepage.
  if(mode!=='over'||lives>0){if(hurtClock<=0||Math.floor(hurtClock*12)%2===0){
   paintSprite(BUDDY,playerX-24,H-76,6,'#5ce4e9');
   ctx.fillStyle='#b7f9fb';ctx.fillRect(playerX-3,H-79,6,4);
  }}
  enemies.forEach(e=>paintSprite(BUG,e.x-21,e.y-17,5.25,e.color));
  ctx.fillStyle='#f4f5a4';bullets.forEach(b=>ctx.fillRect(b.x-3,b.y-13,6,18));
  ctx.fillStyle='#fd8c9f';enemyBullets.forEach(b=>ctx.fillRect(b.x-3,b.y,6,16));
  sparks.forEach(s=>{ctx.globalAlpha=Math.max(0,s.life/.28);ctx.fillStyle=s.color;ctx.fillRect(s.x,s.y,s.size,s.size)});ctx.globalAlpha=1;
  if(mode==='paused'){ctx.fillStyle='#0b1738ba';ctx.fillRect(0,0,W,H);ctx.fillStyle='#c2f8f6';ctx.textAlign='center';ctx.font='bold 36px monospace';ctx.fillText('PAUSED',W/2,H/2)}
 }
 const hit=(ax,ay,aw,ah,bx,by,bw,bh)=>Math.abs(ax-bx)<(aw+bw)/2&&Math.abs(ay-by)<(ah+bh)/2;
 const explode=(x,y,color)=>{for(let i=0;i<9;i++)sparks.push({x,y,dx:(Math.random()-.5)*190,dy:(Math.random()-.5)*190,life:.28,size:2+Math.random()*5,color})};
 function refreshBest(){if(score>best){best=score;try{localStorage.setItem('byteclub-blaster-best',String(best))}catch{}}}
 function setOverlay(title,description,label){overlayTitle.textContent=title;overlayText.textContent=description;startBtn.textContent=label;overlay.hidden=false}
 function finish(){mode='over';pauseBtn.disabled=true;refreshBest();updateHUD();setOverlay(remaining<=0?'Time! Nice shooting.':'Game over, Byte buddy!',`You scored ${score} points. Your personal best is ${best}. Fancy another go?`,'PLAY AGAIN ↗')}
 function takeHit(){if(hurtClock>0||mode!=='playing')return;lives=Math.max(0,lives-1);hurtClock=1.1;explode(playerX,H-58,'#6de8ee');if(lives===0)finish()}
 function spawnBug(){let x=45+Math.random()*(W-90);let difficulty=1+(60-remaining)/60;enemies.push({x,y:-25,v:72+difficulty*31+Math.random()*34,zig:Math.random()*Math.PI*2,color:Math.random()>.72?'#b69af6':'#e88cb0',t:0,shot:1.6+Math.random()*2.3})}
 function update(dt){
  remaining-=dt;if(remaining<=0){remaining=0;finish();return}
  let dx=(controls.right?1:0)-(controls.left?1:0);playerX=Math.max(28,Math.min(W-28,playerX+dx*345*dt));
  hurtClock=Math.max(0,hurtClock-dt);fireCooldown-=dt;spawnClock-=dt;
  if(controls.fire&&fireCooldown<=0){bullets.push({x:playerX,y:H-83});fireCooldown=.19}
  if(spawnClock<=0){spawnBug();spawnClock=Math.max(.28,.77-(60-remaining)*.005)}
  bullets.forEach(b=>b.y-=550*dt);enemyBullets.forEach(b=>b.y+=205*dt);
  enemies.forEach(e=>{e.t+=dt;e.y+=e.v*dt;e.x+=Math.sin(e.t*2.6+e.zig)*34*dt;e.shot-=dt;if(e.shot<=0&&e.y>30&&e.y<H-130){enemyBullets.push({x:e.x,y:e.y+19});e.shot=2.5+Math.random()*2.2}});
  for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];let destroyed=false;
   for(let j=bullets.length-1;j>=0;j--){const b=bullets[j];if(hit(e.x,e.y,38,35,b.x,b.y,5,18)){
    bullets.splice(j,1);enemies.splice(i,1);score+=100;refreshBest();explode(e.x,e.y,e.color);destroyed=true;break;
   }}
   if(destroyed)continue;
   if(hit(e.x,e.y,35,37,playerX,H-55,44,47)){enemies.splice(i,1);takeHit();continue}
   if(e.y>H-61){enemies.splice(i,1);takeHit()}
  }
  bullets=bullets.filter(b=>b.y>-24);enemyBullets=enemyBullets.filter(b=>b.y<H+20);
  for(let i=enemyBullets.length-1;i>=0;i--){const b=enemyBullets[i];if(hit(b.x,b.y,6,16,playerX,H-55,44,47)){enemyBullets.splice(i,1);takeHit()}}
  sparks=sparks.filter(s=>s.life>0);sparks.forEach(s=>{s.x+=s.dx*dt;s.y+=s.dy*dt;s.life-=dt});
  updateHUD();
 }
 function animate(timestamp){const dt=Math.min((timestamp-lastFrame)/1000||0,.04);lastFrame=timestamp;if(mode==='playing')update(dt);draw();runningFrame=requestAnimationFrame(animate)}
 function start(){score=0;lives=3;remaining=60;playerX=W/2;fireCooldown=0;spawnClock=.65;hurtClock=0;enemies=[];bullets=[];enemyBullets=[];sparks=[];controls={left:false,right:false,fire:false};mode='playing';overlay.hidden=true;pauseBtn.disabled=false;pauseBtn.textContent='Pause';updateHUD()}
 function togglePause(){if(mode==='playing'){mode='paused';pauseBtn.textContent='Resume'}else if(mode==='paused'){mode='playing';pauseBtn.textContent='Pause'}updateHUD()}
 startBtn.addEventListener('click',start);
 pauseBtn.addEventListener('click',togglePause);
 document.addEventListener('keydown',e=>{
  if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||document.getElementById('chat-panel')?.classList.contains('open'))return;
  const key=e.key.toLowerCase();if(['arrowleft','arrowright',' ','arrowup','a','d','p'].includes(key))e.preventDefault();
  if(key==='arrowleft'||key==='a')controls.left=true;
  if(key==='arrowright'||key==='d')controls.right=true;
  if(key===' ')controls.fire=true;
  if(key==='p'&&!e.repeat&&['playing','paused'].includes(mode))togglePause();
 });
 document.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='arrowleft'||k==='a')controls.left=false;if(k==='arrowright'||k==='d')controls.right=false;if(k===' ')controls.fire=false});
 for(const button of document.querySelectorAll('[data-control]')){
  const type=button.dataset.control;
  const down=e=>{e.preventDefault();controls[type]=true;button.classList.add('active');if(button.setPointerCapture&&e.pointerId!==undefined)button.setPointerCapture(e.pointerId)};
  const up=e=>{e.preventDefault();controls[type]=false;button.classList.remove('active')};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
 }
 window.addEventListener('blur',()=>{controls={left:false,right:false,fire:false};if(mode==='playing')togglePause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')togglePause()});
 // Page automatically starts paused/ready: no activity while not playing.
 updateHUD();requestAnimationFrame(animate);
})();
