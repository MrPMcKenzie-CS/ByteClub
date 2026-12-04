/* Context-sensitive "Ask Byte Coach" invitations inside the existing revision modules. */
(() => {
 "use strict";
 const root=document.querySelector("#gcse-app, #al-content");
 if(!root) return;
 const isLevel=document.body.dataset.page==="a-level";
 const BOARD={"edexcel":"GCSE Edexcel","ocr":"GCSE OCR","aqa":"GCSE AQA"};
 function currentContext(){
   if(isLevel){
     const active=document.querySelector("#al-units [data-unit].selected");
     const id=active?.dataset.unit;
     if(id===undefined)return null;
     const topic=window.ByteCoachTopics?.topic("OCR A Level",id);
     if(!topic)return null;
     return {course:"OCR A Level",id,topic,from:"a-level.html?unit="+id};
   }
   const parts=decodeURIComponent(location.hash.slice(1)).split("/");
   const course=BOARD[parts[0]],id=parts[1],activity=parts[2]||"learn";
   if(!course||!id)return null;
   const topic=window.ByteCoachTopics?.topic(course,id);
   if(!topic)return null;
   const route=window.ByteCoachTopics.moduleLink(course,id);
   return {course,id,topic,activity,from:route};
 }
 function urlFor(ctx,mode){
   const p=new URLSearchParams({course:ctx.course,topicId:ctx.id,mode,from:ctx.from});
   return "byte-coach.html?"+p.toString();
 }
 function update(){
   const ctx=currentContext();
   const old=root.querySelector("#coach-module-invite");
   if(!ctx){old?.remove();return;}
   const spot=isLevel?root.querySelector("h2"):root.querySelector(".unit-hero, .ocr-hero, .gcse-heading, h1");
   if(!spot){old?.remove();return;}
   let banner=old;
   if(!banner){
     banner=document.createElement("aside");
     banner.id="coach-module-invite";
     banner.className="coach-module-invite";
     const title=document.createElement("strong");title.textContent="Stuck? Ask Byte Coach.";
     const description=document.createElement("p");
     description.textContent="Get guided help for this exact topic — hints, explanations, exam practice and Python debugging. AI can make mistakes.";
     const row=document.createElement("div");row.className="coach-module-actions";
     const explain=document.createElement("a");explain.dataset.coachMode="Explain";explain.textContent="Ask about this topic ↗";
     const exam=document.createElement("a");exam.dataset.coachMode="Exam practice";exam.textContent="Practise an exam answer ↗";
     row.append(explain,exam);banner.append(title,description,row);
   }
   if(isLevel)spot.insertAdjacentElement("afterend",banner);
   else if(spot.matches(".unit-hero,.ocr-hero,.gcse-heading"))spot.insertAdjacentElement("afterend",banner);
   else spot.insertAdjacentElement("afterend",banner);
   banner.querySelectorAll("[data-coach-mode]").forEach(a=>{
     const href=urlFor(ctx,a.dataset.coachMode);
     if(a.getAttribute("href")!==href)a.setAttribute("href",href);
   });
 }
 let scheduled=false;
 function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;update()});}
 new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
 window.addEventListener("hashchange",schedule);
 document.addEventListener("click",e=>{if(isLevel&&e.target.closest("#al-units [data-unit]"))queueMicrotask(schedule)});
 schedule();
})();
