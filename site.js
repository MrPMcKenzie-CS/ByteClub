/* Shared site interactions. No trackers, logins or data collection. */
(() => {
  'use strict';
  // Mini quizzes are sample content; expand these arrays as new resources are created.
  const quizzes = {
    gcse: [
      {q:'Which logic gate outputs 1 only when both inputs are 1?', choices:['OR','AND','XOR','NOT'], correct:1, why:'An AND gate only outputs 1 when input A AND input B are both 1.'},
      {q:'How many different values can one binary bit represent?', choices:['1','2','8','10'], correct:1, why:'One bit has two possible states: 0 and 1.'},
      {q:'What does a FOR loop help a programmer do?', choices:['Store a permanent file','Repeat a block of instructions','Connect two networks','Convert decimal to binary automatically'], correct:1, why:'A FOR loop is a form of iteration — it repeats instructions a controlled number of times.'},
    ],
    alevel: [
      {q:'Which data structure follows last in, first out (LIFO)?', choices:['Queue','Stack','Array','Graph'], correct:1, why:'A stack is LIFO: the most recently added item is removed first.'},
      {q:'What is the role of the program counter?', choices:['Hold the address of the next instruction','Store every variable permanently','Measure CPU temperature','Store the most recent keyboard input'], correct:0, why:'The program counter holds the address of the next instruction to fetch.'},
      {q:'Which Boolean expression is equivalent to NOT (A AND B)?', choices:['NOT A AND NOT B','NOT A OR NOT B','A OR B','A AND B'], correct:1, why:'By De Morgan’s law, NOT(A AND B) = (NOT A) OR (NOT B).'},
    ]
  };
  const quizRoot = document.querySelector('[data-quiz]');
  if (quizRoot) {
    const items = quizzes[quizRoot.dataset.quiz] || [];
    let index = 0, score = 0, answered = false;
    const qText = quizRoot.querySelector('[data-question]');
    const optionRoot = quizRoot.querySelector('[data-options]');
    const count = quizRoot.querySelector('[data-count]');
    const feedback = quizRoot.querySelector('[data-feedback]');
    const next = quizRoot.querySelector('[data-next]');
    const render = () => {
      answered=false; const current=items[index];
      if(!current){
        qText.textContent=`Challenge complete — ${score}/${items.length} correct!`;
        count.textContent='Finished'; optionRoot.replaceChildren();
        feedback.textContent=score===items.length?'Brilliant work — full marks!':'Good effort. Why not try again and improve your score?';
        feedback.hidden=false; next.textContent='Try again'; next.hidden=false; return;
      }
      count.textContent=`Question ${index+1} of ${items.length}`;
      qText.textContent=current.q;feedback.hidden=true;next.hidden=true;next.textContent='Next question →';
      optionRoot.replaceChildren();
      current.choices.forEach((answer,i)=>{
        const b=document.createElement('button'); b.type='button'; b.className='answer-option';b.textContent=answer;
        b.addEventListener('click',()=>{
          if(answered)return;answered=true;
          if(i===current.correct)score++;
          [...optionRoot.children].forEach((opt,j)=>{opt.disabled=true;if(j===current.correct)opt.classList.add('correct');else if(j===i)opt.classList.add('incorrect')});
          feedback.textContent=(i===current.correct?'Correct! ':'Not quite. ')+current.why;feedback.hidden=false;
          next.hidden=false;next.textContent=index===items.length-1?'See my score →':'Next question →';
        });
        optionRoot.append(b);
      });
    };
    next.addEventListener('click',()=>{if(index>=items.length){index=0;score=0}else index++;render()});
    render();
  }


})();
