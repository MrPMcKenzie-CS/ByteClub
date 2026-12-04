/* Small, local-only snapshot linking homepage to My Byte Club. */
(() => {
  "use strict";
  const target=document.getElementById("mybyte-home-progress");
  if(!target||!window.ByteProgress)return;
  let chosen="GCSE Edexcel";
  try{
    const stored=localStorage.getItem("byteclub-my-course-v1")||localStorage.getItem("byteclub-daily-v12-course");
    chosen=window.ByteProgress.normalized(stored);
    if(!window.BYTE_COACH_SYLLABUS[chosen])chosen="GCSE Edexcel";
  }catch{}
  const summary=window.ByteProgress.getSummary(chosen);
  if(!summary)return;
  const last=window.ByteProgress.recommend(chosen,1)[0];
  if(summary.questions||summary.practiced){
    target.textContent=summary.practiced+" topics practised · "+summary.questions+" answers recorded on this device"+
      (last?" · Suggested next: "+last.name:"");
  }else{
    target.textContent="No tracked questions yet — start a topic or Daily Byte to build your revision map.";
  }
})();
