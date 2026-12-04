/* GCSE revision library controller. No framework, build step, tracking, or account required. */
(() => {
  'use strict';
  const d = window.BYTE_GCSE;
  const root = document.getElementById('gcse-app');
  if(!d || !root) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const link = (url, label, className='resource-link') => `<a class="${className}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>`;
  const pickUnit = id => d.units.find(u=>u.id===Number(id));
  const ui = { board:'',unit:0,tab:'learn', quizIndex:0, quizScore:0, quizAnswered:false,examIndex:0, examDone:{},search:{lo:0,hi:9,target:43,ended:false,checks:0},cpuStep:0, scenarioIndex:0 };
  let lastRoute = '';
  const readRoute = () => {
    const seg = decodeURIComponent(location.hash.replace(/^#/, '')).split('/');
    return {board:['edexcel','aqa','ocr'].includes(seg[0])?seg[0]:'',unit:Number(seg[1])||0,tab:['learn','try','quiz','exam','code','ref','python','sql','trace'].includes(seg[2])?seg[2]:'learn'};
  };
  const go = (board='',unit=0,tab='learn') => { const hash = board ? `#${board}${unit?`/${unit}/${tab}`:''}` : '#'; if(location.hash===hash) { render(true);return; } location.hash=hash; };
  const scrollToStart = () => {const heading = root.querySelector('h1');if (heading){heading.tabIndex=-1; heading.focus({preventScroll:true})}const nav=document.querySelector('.site-nav');window.scrollTo({top:Math.max(0,root.getBoundingClientRect().top+window.scrollY-(nav?.offsetHeight||70)-15),behavior:'instant'});};
  const header = (kicker,title,text) => `<div class="gcse-heading"><p class="overline"><span class="overline-line"></span>${esc(kicker)}</p><h1>${title}</h1><p class="gcse-intro">${esc(text)}</p></div>`;
  function boardChoose(){
    root.innerHTML = `${header('Choose your exam board','Your GCSE. Your choice.','Select your exam board to see the right course, specification and challenges. Edexcel, OCR and AQA are ready to explore.')}
      <div class="board-picker" role="group" aria-label="Choose GCSE exam board">
        ${['aqa','edexcel','ocr'].map(key=>`<button type="button" class="board-tile ${true?'board-ready':''}" data-board="${key}"><span class="board-overline">GCSE COMPUTER SCIENCE</span><strong>${key==='edexcel'?'Pearson Edexcel':key.toUpperCase()}</strong><span class="board-foot">${key==='edexcel'?'OPEN EDEXCEL LIBRARY':key==='ocr'?'OPEN OCR LIBRARY':'OPEN AQA 2027 LIBRARY'} <span aria-hidden="true">↗</span></span></button>`).join('')}
      </div><p class="gcse-aside">Every topic on this site is built to help you <em>understand</em> Computing, not simply memorise it. Choose a course to begin.</p>`;
  }
  function comingBoard(board){
    const name='AQA';
    root.innerHTML = `<div class="gcse-trail"><button class="crumb-btn" data-home-boards>← Exam boards</button><span>/</span>${name}</div>
      ${header('GCSE revision · '+name,name+' is next.','This area is reserved for the '+name+' GCSE specification. We won’t mix content from a different exam board.')}
      <div class="gcse-empty"><h2>Built properly, not rushed.</h2><p>Both Edexcel and OCR GCSE libraries are ready, with practical tasks and programming activities. Choose your course to explore.</p><button class="gcse-primary" data-board="edexcel">Go to Edexcel revision →</button></div>`;
  }
  function unitList(){
    root.innerHTML = `<div class="gcse-trail"><button class="crumb-btn" data-home-boards>← Exam boards</button><span>/</span>Pearson Edexcel · 1CP2</div>
      ${header('Pearson Edexcel · 1CP2','Six topics. <em>One goal.</em>','The first five topics are Paper 1. Topic 6 is your practical Python Programming Lab for Paper 2 — learn, code, test and improve.')}
      <div class="spec-ribbon"><div><span class="ribbon-small">YOUR COURSE DOCUMENT</span><strong>Official Pearson Edexcel specification</strong><p>GCSE Computer Science (1CP2) · Pearson’s published Issue 1</p></div>${link(d.spec,'Download specification (PDF)','gcse-primary spec-download')}</div>
      <div class="gcse-metrics"><span><strong>01–05</strong> Paper 1 · written · 75 marks</span><span><strong>06</strong> Paper 2 · Python · 75 marks</span><span><strong>50 / 50</strong> Equal weighting</span></div>
      <div class="gcse-section-title"><h2>The topic library</h2><p>Start anywhere. Come back whenever you like.</p></div>
      <div class="unit-grid">${d.units.map(u=>`<button type="button" class="unit-tile ${u.comingSoon?'unit-coming':''}" data-unit="${u.id}"><span class="unit-tile-top"><span>TOPIC ${String(u.id).padStart(2,'0')}</span><span>${u.id===6?'PAPER 2 · LAB OPEN':'PAPER 1 · READY'}</span></span><strong>${esc(u.name)}</strong><small>${esc(u.desc)}</small><span class="unit-open">${u.id===6?'Open Programming Lab':'Explore this topic'} <span aria-hidden="true">→</span></span></button>`).join('')}</div>
      <aside class="source-note"><strong>A little note from Mr McKenzie.</strong> If something feels tricky, try explaining it out loud to someone at home. If you can teach it, you’re starting to own it. <span>Small bytes. Big brainpower.</span></aside>`;
  }
  const tabs = [{id:'learn',name:'Learn the unit',label:'READ & UNDERSTAND',number:'01'},{id:'try',name:'Practical tasks',label:'DO SOMETHING',number:'02'},{id:'quiz',name:'Unit quiz',label:'CHECK YOURSELF',number:'03'},{id:'exam',name:'Exam practice',label:'APPLY YOUR KNOWLEDGE',number:'04'}];
  function unitView(unit){
    const u=pickUnit(unit);if(!u){go('edexcel');return;}
    const title = `${String(u.id).padStart(2,'0')} / ${esc(u.name)}`;
    let body = `<div class="gcse-trail"><button class="crumb-btn" data-home-boards>Exam boards</button><span>/</span><button class="crumb-btn" data-course>Edexcel</button><span>/</span>Topic ${u.id}</div>
    <div class="unit-hero"><div class="unit-hero-copy"><p class="overline"><span class="overline-line"></span>PEARSON EDEXCEL / ${esc(u.refs)}</p><h1>${title}</h1><p>${esc(u.desc)}</p><div class="unit-hero-links">${link(d.spec,'Official specification PDF')}</div></div><img src="${u.image || 'assets/unit-thinking.svg'}" alt="Illustrated Computing revision concept for ${esc(u.name)}" width="330" height="220"></div>`;
    if(u.id===6){window.BYTE_PROGRAMMING.mount(root);return;}
    if(u.comingSoon){root.innerHTML = body + `<div class="gcse-empty"><h2>Paper 2 is on its way.</h2><p>Topic 6 will cover coding in Python 3, data structures, functions, testing and file handling. For now we’re concentrating on the five Paper 1 topics.</p><button class="gcse-primary" data-course>Back to six topics</button></div>`;return;}
    body += `<div class="unit-tabs" role="navigation" aria-label="Activities for this topic">${tabs.map(t=>`<button type="button" class="unit-tab ${ui.tab===t.id?'selected':''}" data-tab="${t.id}" aria-current="${ui.tab===t.id?'page':'false'}"><span>${t.number} <span class="tab-dot">/</span> ${t.label}</span><strong>${t.name}</strong></button>`).join('')}</div><div id="unit-content" class="unit-content"></div>`;
    root.innerHTML=body;
    const content=root.querySelector('#unit-content');
    if(ui.tab==='learn')renderLearn(u,content);
    if(ui.tab==='try')renderTry(u,content);
    if(ui.tab==='quiz')renderQuiz(u,content);
    if(ui.tab==='exam')renderExam(u,content);
  }
  function diagram(type){
    const visuals={
      steps:`<div class="graphic-steps"><b>01 <span>Break apart</span></b><b>02 <span>Keep what matters</span></b><b>03 <span>Build & test</span></b></div>`,
      flow:`<div class="graphic-flow"><span>START</span><i>↓</i><span>INPUT</span><i>↓</i><span class="diamond">DECISION?</span><i>↓</i><span>OUTPUT</span></div>`,
      trace:`<table class="micro-table"><tr><th>x</th><th>total</th></tr><tr><td>2</td><td>2</td></tr><tr><td>4</td><td>6</td></tr><tr><td>6</td><td>12</td></tr></table>`,
      search:`<div class="graphic-numberline"><span>02</span><span>09</span><span>14</span><span class="highlight">21</span><span>28</span><span>33</span><span>39</span><span>43</span></div><small>Eight values? Choose the left-middle (21) first.</small>`,
      sort:`<div class="graphic-steps"><b>7 <span>compare</span></b><b>2 <span>swap</span></b><b>9 <span>repeat</span></b></div>`,
      test:`<div class="graphic-steps"><b>✓ <span>Normal</span></b><b>↔ <span>Boundary</span></b><b>! <span>Erroneous</span></b></div>`,
      logic:`<table class="micro-table"><tr><th>A</th><th>B</th><th>A AND B</th></tr><tr><td>0</td><td>0</td><td>0</td></tr><tr><td>0</td><td>1</td><td>0</td></tr><tr><td>1</td><td>0</td><td>0</td></tr><tr><td>1</td><td>1</td><td class="hot">1</td></tr></table>`,
      bits:`<div class="graphic-numberline weights">${[128,64,32,16,8,4,2,1].map(n=>`<span>${n}</span>`).join('')}</div><small>Eight columns — one byte.</small>`,
      signed:`<div class="graphic-numberline weights">${[-128,64,32,16,8,4,2,1].map(n=>`<span>${n}</span>`).join('')}</div><small>8-bit two’s complement: the first column is negative.</small>`,
      shift:`<div class="graphic-steps"><b>00001101 <span>13</span></b><b>00011010 <span>shift left</span></b></div>`,
      hex:`<div class="graphic-steps"><b>1101 <span>D</span></b><b>1010 <span>A</span></b><b>DA <span>hex</span></b></div>`,
      pixels:`<div class="pixel-art" role="img" aria-label="An eight by eight pixel illustration of a face">${['00111100','01000010','10100101','10000001','10100101','10011001','01000010','00111100'].join('').split('').map(v=>`<i class="${v==='1'?'on':''}"></i>`).join('')}</div>`,
      wave:`<svg viewBox="0 0 330 110" width="100%" role="img" aria-label="Analogue wave with regularly spaced digital sampling points"><path d="M0 55 Q40 -30 82 55 T165 55 T247 55 T330 55" fill="none" stroke="#6252a3" stroke-width="4"/>${[20,55,90,125,160,195,230,265,300].map(x=>{let y=55-44*Math.sin(x*Math.PI/82);return `<line x1="${x}" y1="15" x2="${x}" y2="100" stroke="#bddade" stroke-dasharray="3 3"/><circle cx="${x}" cy="${y.toFixed(1)}" r="4" fill="#157b88"/>`}).join('')}</svg>`,
      compress:`<div class="graphic-steps"><b>RAW <span>file</span></b><b>⇢ <span>compress</span></b><b>ZIP <span>lossless</span></b></div>`,
      cpu:`<div class="diagram-nodes"><strong>RAM</strong><i>⇄ buses ⇄</i><strong>CPU <small>CU · ALU · Registers</small></strong></div>`,
      cycle:`<div class="graphic-steps"><b>FETCH <span>01</span></b><b>DECODE <span>02</span></b><b>EXECUTE <span>03</span></b></div>`,
      storage:`<div class="graphic-steps"><b>HDD <span>magnetic</span></b><b>DVD <span>optical</span></b><b>SSD <span>solid-state</span></b></div>`,
      embedded:`<div class="diagram-nodes"><strong>SENSOR</strong><i>→</i><strong>CONTROLLER</strong><i>→</i><strong>MOTOR</strong></div>`,
      os:`<div class="graphic-steps"><b>FILES <span>organise</span></b><b>DEVICES <span>manage</span></b><b>USERS <span>secure</span></b></div>`,
      robust:`<div class="graphic-steps"><b>INPUT <span>check</span></b><b>TEST <span>review</span></b><b>LOG <span>audit</span></b></div>`,
      code:`<pre class="diagram-code">age = 16\nif age >= 16:\n    print("Welcome")</pre>`,
      lan:`<div class="diagram-nodes"><strong>LAPTOP</strong><i>↔</i><strong>ROUTER</strong><i>↔</i><strong>PRINTER</strong></div>`,
      route:`<div class="graphic-steps"><b>HOME <span>source</span></b><b>ROUTER <span>next hop</span></b><b>SERVER <span>target</span></b></div>`,
      speed:`<div class="diagram-formula">Transfer time <b>≈</b> size (bits) <b>÷</b> rate (bit/s)</div>`,
      protocols:`<div class="graphic-steps"><b>HTTPS <span>web</span></b><b>SMTP <span>send mail</span></b><b>IMAP <span>sync mail</span></b></div>`,
      layers:`<div class="layer-stack"><span>Application</span><span>Transport</span><span>Internet</span><span>Link</span></div>`,
      topology:`<div class="diagram-nodes"><strong>A</strong><i>↔</i><strong>SWITCH</strong><i>↔</i><strong>B</strong></div>`,
      life:`<div class="graphic-steps"><b>MAKE <span>resources</span></b><b>USE <span>energy</span></b><b>REUSE <span>less waste</span></b></div>`,
      privacy:`<div class="graphic-steps"><b>COLLECT <span>only needed</span></b><b>PROTECT <span>secure</span></b><b>DELETE <span>when due</span></b></div>`,
      ai:`<div class="diagram-nodes"><strong>DATA</strong><i>→</i><strong>AI MODEL</strong><i>→</i><strong>HUMAN REVIEW</strong></div>`,
      ip:`<div class="graphic-steps"><b>© <span>creative work</span></b><b>™ <span>branding</span></b><b>LICENCE <span>permission</span></b></div>`,
      threat:`<div class="graphic-steps"><b>EMAIL? <span>pause</span></b><b>LINK? <span>verify</span></b><b>REPORT <span>ask</span></b></div>`,
      shield:`<div class="graphic-steps"><b>UPDATE <span>patch</span></b><b>BACKUP <span>recover</span></b><b>ENCRYPT <span>protect</span></b></div>`
    };
    return `<figure class="byte-diagram" aria-label="Visual guide">${visuals[type]||visuals.steps}</figure>`;
  }
  function renderLearn(u,content){
    content.innerHTML = `<div class="content-lead"><div><span class="eyebrow">01 / LEARN THE UNIT</span><h2>Understand it, byte by byte.</h2><p>Each Byte covers a part of the Edexcel specification. Read the examples, look at the diagrams, then try explaining the idea out loud.</p></div><button class="gcse-small" id="toggle-bytes">Open all Bytes +</button></div>
      <div class="byte-list">${u.bytes.map((b,i)=>`<details class="byte-lesson" ${i===0?'open':''}><summary><span class="byte-index">BYTE ${String(i+1).padStart(2,'0')}</span><span class="byte-summary-main"><strong>${esc(b.title)}</strong><span>${esc(b.ref)} · ${esc(b.blurb)}</span></span><span class="byte-plus" aria-hidden="true">+</span></summary><div class="byte-detail"><div class="byte-detail-copy"><p class="byte-deck">${esc(b.blurb)}</p><dl class="key-points">${b.points.map(p=>`<div><dt>${esc(p[0])}</dt><dd>${esc(p[1])}</dd></div>`).join('')}</dl><div class="byte-example"><span>REAL WORLD / </span>${esc(b.example)}</div><div class="byte-do"><span>TRY THIS AT HOME / </span>${esc(b.try)}</div></div>${diagram(b.visual)}</div></details>`).join('')}</div>
      <div class="learning-next"><div><strong>Finished reading?</strong><p>The next stage is to make it stick by doing something.</p></div><button class="gcse-primary" data-tab="try">Try the practical tasks →</button></div>`;
    const toggle=content.querySelector('#toggle-bytes');
    toggle.addEventListener('click',()=>{const items=[...content.querySelectorAll('.byte-lesson')];const open=items.some(e=>!e.open);items.forEach(e=>e.open=open);toggle.textContent=open?'Close all Bytes −':'Open all Bytes +';});
  }
  function renderTry(u,content){
    content.innerHTML=`<div class="content-lead"><div><span class="eyebrow">02 / PUT IT INTO PRACTICE</span><h2>Learn by doing.</h2><p>Use your hands, whatever’s around the house and a few interactive experiments. No special equipment required.</p></div><span class="content-count">${u.tasks.length} ACTIVITIES</span></div>
    <div class="task-list">${u.tasks.map((t,i)=>`<article class="practical-task"><div class="task-heading"><span class="task-num">ACTIVITY ${String(i+1).padStart(2,'0')}</span><span class="task-duration">${esc(t.duration)}</span></div><h3>${esc(t.title)}</h3><p>${esc(t.intro)}</p><p class="task-kit"><strong>You'll need:</strong> ${esc(t.kit)}</p>${t.type?`<div class="simulator" id="sim-${esc(t.type)}" aria-label="Interactive ${esc(t.title)}"></div>`:''}
      <div class="task-actions"><button type="button" class="gcse-small" data-hint="${i}" data-level="0">Need a hint? +</button><button type="button" class="gcse-small" data-solution="${i}">Check my approach →</button></div><div class="task-feedback" data-feedback-task="${i}" role="status" hidden></div></article>`).join('')}</div>
    <div class="learning-next"><div><strong>Ready to check what you know?</strong><p>Ten quick questions across the whole topic.</p></div><button class="gcse-primary" data-tab="quiz">Take the topic quiz →</button></div>`;
    const sims=content.querySelectorAll('.simulator');sims.forEach(node=>{
      if(node.id==='sim-sim-search')mountSearch(node);
      if(node.id==='sim-sim-binary')mountBinary(node);
      if(node.id==='sim-sim-cpu')mountCpu(node);
      if(node.id==='sim-sim-network')mountNetwork(node);
      if(node.id==='sim-sim-ethics')mountEthics(node);
    });
  }
  function mountSearch(node){
    const nums=[3,8,12,18,24,29,35,43,57,68];
    let target=43,low=0,high=nums.length-1,checks=0,finished=false;
    const paint=(message='Find the target. Which number would you inspect FIRST?')=>{
      const mid=Math.floor((low+high)/2);
      node.innerHTML=`<div class="sim-head"><strong>FIND ${target}</strong><span>${checks} ${checks===1?'comparison':'comparisons'}</span></div><div class="search-row">${nums.map((v,i)=>`<button type="button" data-pick="${i}" class="search-number ${i<low||i>high?'eliminated':''} ${i===mid?'possible-middle':''}" ${finished||i<low||i>high?'disabled':''} aria-label="Inspect ${v}">${v}</button>`).join('')}</div><p class="sim-message" role="status">${esc(message)}</p><div class="sim-controls"><button type="button" class="gcse-small" data-new-search>Try another target ↺</button><small>Middle position for an even group? <strong>To the left, to the left.</strong></small></div>`;
      node.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{
        const i=Number(b.dataset.pick);if(i!==mid){paint('Not quite. Choose the middle item of the remaining highlighted range. Beyoncé says go LEFT for an even group.');return;}
        checks++;if(nums[i]===target){finished=true;paint(`Found ${target} in ${checks} comparisons. Brilliant!`);return;}
        if(nums[i]<target){low=i+1;paint(`${nums[i]} is too SMALL, so throw away it and everything to its LEFT.`);}else{high=i-1;paint(`${nums[i]} is too LARGE, so throw away it and everything to its RIGHT.`);}
      }));
      node.querySelector('[data-new-search]').addEventListener('click',()=>{target=target===43?12:target===12?57:43;low=0;high=9;checks=0;finished=false;paint();});
    };paint();
  }
  function mountBinary(node){
    let bits=[0,0,0,0,1,1,0,1];
    const paint=()=>{
      const n=bits.reduce((s,x)=>s*2+x,0);const signed=n>=128?n-256:n;
      node.innerHTML=`<div class="sim-head"><strong>EIGHT SWITCHES · ONE BYTE</strong><span>Click the digits</span></div><div class="binary-switches">${bits.map((v,i)=>`<button type="button" aria-pressed="${Boolean(v)}" data-bit="${i}"><small>${2**(7-i)}</small><strong>${v}</strong></button>`).join('')}</div><div class="binary-answers"><span>UNSIGNED <b>${n}</b></span><span>HEX <b>${n.toString(16).padStart(2,'0').toUpperCase()}</b></span><span>SIGNED <b>${signed}</b></span></div><p class="sim-message">Notice what happens when you toggle the 128 column: it changes the sign in two’s complement.</p>`;
      node.querySelectorAll('[data-bit]').forEach(b=>b.addEventListener('click',()=>{let i=Number(b.dataset.bit);bits[i]=1-bits[i];paint();}));
    };paint();
  }
  function mountCpu(node){
    let step=0;const instructions=[['SET A 3',v=>3],['ADD A 4',v=>v+4],['MUL A 2',v=>v*2]];let acc=0,pc=0;
    const stages=['FETCH','DECODE','EXECUTE'];
    const paint=(msg='Follow the instructions one stage at a time.')=>{
      node.innerHTML=`<div class="sim-head"><strong>THE TINY CPU</strong><span>Cycle ${pc+1} / 3</span></div><div class="cpu-board"><div><small>PROGRAM COUNTER</small><strong>${Math.min(pc,3)}</strong></div><div><small>ACCUMULATOR A</small><strong>${acc}</strong></div><div><small>CURRENT INSTRUCTION</small><strong>${pc>=3?'DONE':instructions[pc][0]}</strong></div></div><div class="cpu-stages">${stages.map((s,i)=>`<span class="${step===i?'active':''}">${s}</span>`).join('')}</div><p class="sim-message" role="status">${esc(msg)}</p><button class="gcse-small" data-cpu-step>${pc>=3?'Run it again ↺':`Next stage: ${stages[step]} →`}</button>`;
      node.querySelector('[data-cpu-step]').addEventListener('click',()=>{
        if(pc>=3){pc=0;acc=0;step=0;paint();return;}
        const stage=stages[step];if(stage==='EXECUTE'){acc=instructions[pc][1](acc);pc++;}
        step=(step+1)%3;paint(stage==='EXECUTE'?`Executed: accumulator is now ${acc}. ${pc===3?'Program complete!':''}`:`${stage}: the processor ${stage==='FETCH'?'reads the next instruction from memory.':'works out what this instruction means.'}`);
      });
    };paint();
  }
  function mountNetwork(node){
    let i=0;const scenarios=[
      {q:'A computer room has 28 PCs and one central switch. Which topology?',opts:['Bus','Star','Mesh'],correct:1,why:'Star: each device has a connection to a central switch. Easy to manage, but the switch is a single point of failure.'},
      {q:'Two office buildings are in different cities. What type of network connects them?',opts:['LAN','WAN','PAN'],correct:1,why:'WAN: a wide area network links sites over a larger geographical area.'},
      {q:'A critical service needs extra routes if one link fails. Best topology?',opts:['Bus','Star with one link','Mesh'],correct:2,why:'Mesh networks provide redundant links so alternative paths may be possible.'}
    ];
    const paint=(feedback='')=>{const s=scenarios[i];node.innerHTML=`<div class="sim-head"><strong>CASE ${i+1}/3</strong><span>NETWORK DECISIONS</span></div><p class="scenario-question">${esc(s.q)}</p><div class="scenario-opts">${s.opts.map((v,j)=>`<button type="button" data-scenario="${j}">${esc(v)}</button>`).join('')}</div><p class="sim-message" role="status">${esc(feedback||'Choose the option you would recommend and explain why.')}</p>${feedback?`<button class="gcse-small" data-next-scenario>${i===2?'Start again ↺':'Next situation →'}</button>`:''}`;
      node.querySelectorAll('[data-scenario]').forEach(b=>b.addEventListener('click',()=>{const j=Number(b.dataset.scenario);paint((j===s.correct?'Good choice. ':'Not the best choice here. ')+s.why);node.querySelectorAll('[data-scenario]').forEach(btn=>{btn.disabled=true;if(Number(btn.dataset.scenario)===s.correct)btn.classList.add('picked-good')});}));
      node.querySelector('[data-next-scenario]')?.addEventListener('click',()=>{i=(i+1)%3;paint();});};paint();
  }
  function mountEthics(node){
    let i=0;const situations=[
      {q:'A school AI ranks applicants using ten years of past results. What should happen FIRST?',opts:['Deploy it immediately','Check training data and outcomes for bias','Hide the criteria'],correct:1,why:'Past data can contain unfair patterns. Audit it before using automated recommendations.'},
      {q:'The system suggests rejecting a student, but their teacher knows the data is incomplete. Best response?',opts:['Reject automatically','Allow informed human review and appeal','Delete all records silently'],correct:1,why:'Important decisions need accountability, oversight and a way to challenge errors.'},
      {q:'Should it collect families’ unrelated browsing histories to make a prediction?',opts:['Yes, collect everything','Only if it is publicly available','No, minimise collection to what is necessary'],correct:2,why:'Collecting unrelated personal data introduces privacy risk without a justified purpose.'}
    ];
    const paint=(feedback='')=>{const s=situations[i];node.innerHTML=`<div class="sim-head"><strong>ETHICS LAB · ${i+1}/3</strong><span>THINK BEFORE YOU CLICK</span></div><p class="scenario-question">${esc(s.q)}</p><div class="scenario-opts">${s.opts.map((v,j)=>`<button data-scenario="${j}">${esc(v)}</button>`).join('')}</div><p class="sim-message" role="status">${esc(feedback||'Which choice is more responsible?')}</p>${feedback?`<button class="gcse-small" data-next-scenario>${i===2?'Run the case again ↺':'Next decision →'}</button>`:''}`;
      node.querySelectorAll('[data-scenario]').forEach(b=>b.addEventListener('click',()=>{const j=Number(b.dataset.scenario);paint((j===s.correct?'Good judgement. ':'Consider the risks. ')+s.why);node.querySelectorAll('[data-scenario]').forEach(btn=>{btn.disabled=true;if(Number(btn.dataset.scenario)===s.correct)btn.classList.add('picked-good')});}));node.querySelector('[data-next-scenario]')?.addEventListener('click',()=>{i=(i+1)%3;paint()});};paint();
  }
  const storedScore=(id)=>{try{return localStorage.getItem('byteclub_gcsescore_'+id)}catch{return null}};
  function storeScore(id,score){try{localStorage.setItem('byteclub_gcsescore_'+id,String(score))}catch{}}
  function renderQuiz(u,content){
    const total=u.quiz.length;
    if(ui.quizIndex>=total){storeScore(u.id,ui.quizScore);content.innerHTML=`<div class="result-screen"><span class="eyebrow">03 / QUIZ COMPLETE</span><p class="result-mark">${ui.quizScore}<small> / ${total}</small></p><h2>${ui.quizScore===total?'Full marks. Nicely done!':ui.quizScore>=7?'Strong work. Keep going.':'Good start. Revisit a few Bytes.'}</h2><p>Every mistake is a clue about what to practise next. Your best attempt can be saved on this device only.</p><div class="result-actions"><button type="button" class="gcse-primary" id="retake-quiz">Try again ↺</button><button type="button" class="gcse-small" data-tab="exam">Try exam questions →</button></div></div>`;content.querySelector('#retake-quiz').addEventListener('click',()=>{ui.quizIndex=0;ui.quizScore=0;renderQuiz(u,content)});return;}
    const q=u.quiz[ui.quizIndex];content.innerHTML=`<div class="quiz-experience"><div class="quiz-progress"><span>03 / CHECK YOURSELF</span><span>QUESTION ${ui.quizIndex+1} / ${total}</span></div><div class="quiz-track"><span style="width:${ui.quizIndex/total*100}%"></span></div><h2>${esc(q[0])}</h2><div class="gcse-options">${q[1].map((v,i)=>`<button type="button" class="gcse-answer" data-answer="${i}"><span>${String.fromCharCode(65+i)}</span>${esc(v)}</button>`).join('')}</div><div class="gcse-answer-feedback" role="status" hidden></div><button type="button" class="gcse-primary" id="quiz-continue" hidden>${ui.quizIndex===total-1?'View my result →':'Next question →'}</button>${storedScore(u.id)!==null?`<small class="quiz-best">Your last completed score on this device: ${esc(storedScore(u.id))}/${total}</small>`:''}</div>`;
    content.querySelectorAll('[data-answer]').forEach(b=>b.addEventListener('click',()=>{
      if(ui.quizAnswered)return;ui.quizAnswered=true;
      const i=Number(b.dataset.answer),correct=i===q[2];if(correct)ui.quizScore++;
      window.ByteProgress?.record({course:"GCSE Edexcel",topicId:String(u.id),kind:"question",correct,source:"gcse-quiz"});
      content.querySelectorAll('[data-answer]').forEach(el=>{el.disabled=true;const k=Number(el.dataset.answer);if(k===q[2])el.classList.add('good');else if(k===i)el.classList.add('bad');});
      const fb=content.querySelector('.gcse-answer-feedback');fb.hidden=false;fb.innerHTML=`<strong>${correct?'Correct — nice one.':'Not quite — here’s why.'}</strong><p>${esc(q[3])}</p>`;
      content.querySelector('#quiz-continue').hidden=false;
    }));
    content.querySelector('#quiz-continue').addEventListener('click',()=>{ui.quizIndex++;ui.quizAnswered=false;renderQuiz(u,content);content.querySelector('.quiz-experience,.result-screen')?.scrollIntoView({behavior:'smooth',block:'start'});});
  }
  function scoreRubric(value,points){
    const clean=' '+String(value).toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim()+' ';
    return points.map(p=>p[1].some(term=>{
      const t=String(term).toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim();
      return t && clean.includes(' '+t+' ');
    }));
  }
  function renderExam(u,content){
    const q=u.exam[ui.examIndex];if(!q)return;
    content.innerHTML=`<div class="content-lead"><div><span class="eyebrow">04 / EXAM TECHNIQUE</span><h2>Practise writing for marks.</h2><p>These are <strong>original Edexcel-style questions</strong>, not copied Pearson past-paper items. Try each answer, receive indicative automated feedback, then check each marking point yourself.</p></div><span class="content-count">${u.exam.length} MARKED QUESTIONS</span></div>
    <div class="exam-panel"><div class="exam-top"><span>ORIGINAL EXAM-STYLE PRACTICE</span><span>QUESTION ${ui.examIndex+1}/${u.exam.length} · ${q.marks} MARKS</span></div><div class="exam-numbers">${u.exam.map((_,i)=>`<button type="button" class="${i===ui.examIndex?'current':''}" data-exam-index="${i}" aria-label="Question ${i+1}">${i+1}</button>`).join('')}</div><h3>${esc(q.q)}</h3><label class="answer-label" for="exam-response">Your answer</label><textarea id="exam-response" rows="6" placeholder="Write in full sentences, using accurate Computing vocabulary…"></textarea><div class="exam-cta"><button class="gcse-primary" id="mark-answer">Mark my answer →</button><button class="gcse-small" data-exam-clear>Clear answer</button></div><div id="exam-marking" class="exam-marking" hidden aria-live="polite"></div></div>
    <div class="official-papers"><span class="eyebrow">PAST-PAPER FINDER / PEARSON ORIGINALS</span><h3>Find Topic ${u.id} in the real papers.</h3>
      <p>These are the <strong>original Pearson Paper 1 question papers</strong>. Use the question number below to jump to this topic in each year, answer it on paper, then open the official marking scheme to check your work. Some questions have mixed sub-parts, so check each part against what you've revised.</p>
      <div class="paper-table-wrap"><table class="past-paper-table"><thead><tr><th>Exam series</th><th>Topic ${u.id}</th><th>Question paper</th><th>Mark scheme</th></tr></thead><tbody>
      ${d.pastPapers.map(p=>`<tr><th scope="row">${esc(p.year)}</th><td><strong>Q${esc(p.topics[u.id])}</strong></td><td>${link(p.paper,'Open PDF')}</td><td>${link(p.scheme,'Open PDF')}</td></tr>`).join('')}
      <tr><th scope="row">Sample assessment</th><td>Paper 1</td><td>${link(d.samPaper1,'Sample PDF')}</td><td>${link(d.sam,'SAM + answers')}</td></tr></tbody></table></div>
      <div class="paper-links">${link(d.paperSearch,'Pearson full past-paper search')}${link(d.archive,'Pearson qualification documents')}</div>
      <small>Official questions and mark schemes open on Pearson's website and need an internet connection. They are not reproduced or automatically marked here; use the examiner's mark scheme to self-mark. Our five original questions above provide <em>indicative</em> auto-feedback. Later papers may not yet be publicly released.</small>
    </div>`;
    content.querySelectorAll('[data-exam-index]').forEach(b=>b.addEventListener('click',()=>{ui.examIndex=Number(b.dataset.examIndex);renderExam(u,content)}));
    content.querySelector('[data-exam-clear]').addEventListener('click',()=>{content.querySelector('#exam-response').value='';content.querySelector('#exam-marking').hidden=true;});
    content.querySelector('#mark-answer').addEventListener('click',()=>{
      const answer=content.querySelector('#exam-response').value.trim(),panel=content.querySelector('#exam-marking');if(answer.length<8){panel.hidden=false;panel.innerHTML='<p>Please write an answer first. Even a rough attempt gives you something to improve.</p>';return;}
      window.ByteProgress?.record({course:'GCSE Edexcel',topicId:String(u.id),kind:'written',correct:false,source:'exam-practice'});
      const matched=scoreRubric(answer,q.points);
      panel.hidden=false;panel.innerHTML=`<div class="mark-header"><strong>Suggested: <span id="exam-mark">${matched.filter(Boolean).length}</span>/${q.marks} marks</strong><span>KEYWORD-BASED CHECK · ADJUST BELOW</span></div><p class="mark-caution">This automatic check looks for key ideas, so it can miss correct alternative wording or reward a keyword without a full explanation. Read each point and tick it yourself when your answer genuinely earns it.</p><div class="mark-grid">${q.points.map((pt,i)=>`<label class="mark-point"><input type="checkbox" data-mark-check="${i}" ${matched[i]?'checked':''}><span><strong>Mark ${i+1}</strong> ${esc(pt[0])}</span></label>`).join('')}</div><div class="model-answer"><span>ONE POSSIBLE FULL-MARK ANSWER</span><p>${esc(q.model)}</p></div><p class="mark-tip"><strong>Mr McK’s tip:</strong> ${esc(q.tip)}</p><p class="mark-improve" id="mark-improve">${matched.filter(Boolean).length===q.marks?'You’ve matched all the key ideas. Check the quality of your explanations and terminology.':'Use the unchecked points to see what to add. Try rewriting your answer for full marks.'}</p>`;
      panel.querySelectorAll('[data-mark-check]').forEach(c=>c.addEventListener('change',()=>{const count=[...panel.querySelectorAll('[data-mark-check]:checked')].length;panel.querySelector('#exam-mark').textContent=count;panel.querySelector('#mark-improve').textContent=count===q.marks?'All indicative mark points covered. Explain each point clearly to satisfy an examiner.':`${q.marks-count} point(s) still to develop. Check the model answer, then improve your response.`;}));
    });
  }
  function render(navigate=false){
    const newRoute=readRoute();const routeKey=`${newRoute.board}/${newRoute.unit}/${newRoute.tab}`;
    const changed=lastRoute!==routeKey;lastRoute=routeKey;
    if(newRoute.unit!==ui.unit){ui.quizIndex=0;ui.quizScore=0;ui.quizAnswered=false;ui.examIndex=0;}
    if(newRoute.tab!==ui.tab){if(newRoute.tab==='quiz'){ui.quizIndex=0;ui.quizScore=0;ui.quizAnswered=false;}if(newRoute.tab==='exam')ui.examIndex=0;}
    Object.assign(ui,newRoute);
    if(!ui.board)boardChoose();else if(ui.board==='ocr')window.BYTE_OCR.mount(root,ui.unit,ui.tab);else if(ui.board==='aqa')window.BYTE_AQA.mount(root,ui.unit,ui.tab);else if(!ui.unit)unitList();else unitView(ui.unit);
    if(changed||navigate)scrollToStart();
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-board],[data-unit],[data-tab],[data-course],[data-home-boards],[data-hint],[data-solution]');if(!el)return;
    if(el.hasAttribute('data-board')){go(el.dataset.board);return;}
    if(el.hasAttribute('data-unit')){go('edexcel',el.dataset.unit);return;}
    if(el.hasAttribute('data-tab')){go('edexcel',ui.unit,el.dataset.tab);return;}
    if(el.hasAttribute('data-course')){go('edexcel');return;}
    if(el.hasAttribute('data-home-boards')){go();return;}
    if(el.hasAttribute('data-hint')||el.hasAttribute('data-solution')){
      const isHint=el.hasAttribute('data-hint');const i=Number(isHint?el.dataset.hint:el.dataset.solution);const t=pickUnit(ui.unit)?.tasks[i];if(!t)return;
      const fb=root.querySelector(`[data-feedback-task="${i}"]`);
      if(isHint){const lvl=Number(el.dataset.level)||0;fb.textContent=`HINT ${Math.min(lvl+1,t.hints.length)} / ${t.hints.length}: ${t.hints[Math.min(lvl,t.hints.length-1)]}`;el.dataset.level=String(Math.min(lvl+1,t.hints.length-1));}
      else fb.textContent=`CHECK YOUR APPROACH: ${t.answer}`;fb.hidden=false;
    }
  });
  window.addEventListener('hashchange',()=>render());render();
})();
