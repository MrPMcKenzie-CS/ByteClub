/* Byte Coach front end. No student accounts and no chat transcript persistence. */
(() => {
 "use strict";
 const cfg=window.BYTE_COACH_CONFIG||{};
 const courses=window.BYTE_COACH_SYLLABUS||{};
 const topics=window.ByteCoachTopics;
 const $=id=>document.getElementById(id);
 const courseEl=$("coach-course"),topicEl=$("coach-topic"),modeEl=$("coach-mode");
 const marksEl=$("coach-marks"),marksRow=$("coach-marks-row");
 const form=$("coach-form"),box=$("coach-messages"),input=$("coach-input");
 const status=$("coach-status"),send=$("coach-send"),setup=$("coach-setup");
 const agree=$("coach-agree"),context=$("coach-context"),back=$("coach-back");
 const recordKey="byteclub-coach-confidence-v1";
 const allowedModes=["Explain","Give a hint","Quiz me","Exam practice","Review my answer","Debug my code","Plan revision"];
 const params=new URLSearchParams(location.search);
 // Compact same-origin view inside the optional floating tutor drawer.
 if(params.get("embed")==="1"){
   document.documentElement.classList.add("bc-embedded");
   document.addEventListener("keydown",event=>{
     if(event.key==="Escape" && window.parent!==window){
       window.parent.postMessage({type:"BYTE_COACH_WIDGET_CLOSE"},location.origin);
     }
   });
   // Reference, privacy and course links open outside the small chat iframe.
   document.addEventListener("click",event=>{
     const anchor=event.target?.closest?.("a[href]");
     if(anchor){anchor.target="_blank";anchor.rel="noopener noreferrer";}
   },true);
 }
 const configured=Boolean(/^https:\/\//.test(cfg.apiUrl||"")&&typeof cfg.turnstileSiteKey==="string"&&cfg.turnstileSiteKey.length>8);
 const history=[];
 let widget=null,busy=false,activity="learn";
 const ratingOrder={need:0,developing:1,confident:2};
 function addMessage(role,value){
   const el=document.createElement("div");
   el.className="coach-message "+(role==="assistant"?"coach-assistant":"coach-user");
   el.textContent=value;
   box.appendChild(el);box.scrollTop=box.scrollHeight;
 }
 function setStatus(message){status.textContent=message;}
 function setBusy(value){
   busy=value;
   send.disabled=value||!configured;
   input.disabled=value||!configured;
   courseEl.disabled=value;topicEl.disabled=value;modeEl.disabled=value;marksEl.disabled=value;
 }
 function resetConversation(){
   history.length=0;box.replaceChildren();
   addMessage("assistant","New topic, fresh start! I can explain, quiz you, give exam practice, or help debug Python. What would you like to do?");
   if(widget!==null && window.turnstile)window.turnstile.reset(widget);
 }
 function readRatings(){return window.ByteProgress?.getRatings?.()||{}}
 function writeRatings(o){return window.ByteProgress?.setRatings?.(o)||false}
 function ratingKey(course,id){return course+":"+id}
 function currentTopic(){return topics?.topic(courseEl.value,topicEl.value)||null}
 function updateMode(){
   marksRow.hidden=modeEl.value!=="Exam practice";
   if(modeEl.value==="Review my answer")input.placeholder="Paste an original practice question and your own answer. Byte Coach will offer formative feedback.";
   else if(modeEl.value==="Debug my code")input.placeholder="Paste a short Python example, what you expected, and what happened. Remove identifying information.";
   else if(modeEl.value==="Exam practice")input.placeholder="e.g. Give me one original question about how binary search works.";
   else if(modeEl.value==="Plan revision")input.placeholder="e.g. Help me plan 15 minutes of focused revision on this topic.";
   else input.placeholder="e.g. Why must binary search start with a sorted list?";
 }
 function updateContext(){
   const topic=currentTopic(),obj=courses[courseEl.value];
   const link=$("coach-spec-link");
   link.href=obj?.specUrl||"gcse.html";
   link.textContent="Official "+(obj?.code||"course")+" specification ↗";
   if(topic){
     $("coach-context-name").textContent=(obj?.short||courseEl.value)+" / "+topic[2]+" / "+topic[1];
     back.href=topics.moduleLink(courseEl.value,topic[0]);
     context.hidden=false;
   }else{context.hidden=true;}
   const ratings=readRatings(),r=topic?ratings[ratingKey(courseEl.value,topic[0])]:null;
   document.querySelectorAll("[data-confidence]").forEach(b=>{
     b.disabled=!topic;
     b.setAttribute("aria-pressed",String(Boolean(topic&&r?.level===b.dataset.confidence)));
   });
   $("coach-progress").textContent=topic
     ? (r?"Last self-rating: "+({need:"Need practice",developing:"Getting there",confident:"Confident"}[r.level]||"Not yet rated")+".":"Choose a confidence rating to prioritise future revision.")
     :"Select a specific topic to record your confidence.";
   updatePriorities();
 }
 function updatePriorities(){
   const root=$("coach-priorities");
   root.replaceChildren();
   const ratings=readRatings(),course=courseEl.value;
   const priority=(topics?.getCourseTopics(course)||[])
     .map(topic=>({topic,rating:ratings[ratingKey(course,topic[0])]}))
     .filter(x=>x.rating&&["need","developing"].includes(x.rating.level))
     .sort((a,b)=>ratingOrder[a.rating.level]-ratingOrder[b.rating.level])
     .slice(0,8);
   if(!priority.length){const p=document.createElement("p");p.className="coach-muted";p.textContent="No practice priorities saved for this course yet.";root.append(p);return;}
   priority.forEach(({topic,rating})=>{
     const row=document.createElement("div");row.className="coach-priority-item";
     const a=document.createElement("a");a.href=topics.moduleLink(course,topic[0]);
     a.textContent=topic[1];a.title="Return to the Byte Club revision module";
     const badge=document.createElement("span");
     badge.textContent=rating.level==="need"?"Practise":"Revisit";
     row.append(a,badge);root.append(row);
   });
 }
 function populateTopics(wanted){
   topicEl.replaceChildren();
   const placeholder=new Option("General revision — all topics","");topicEl.add(placeholder);
   (topics?.getCourseTopics(courseEl.value)||[]).forEach(t=>topicEl.add(new Option(t[2]+" · "+t[1],t[0])));
   if(topics?.topic(courseEl.value,wanted))topicEl.value=String(wanted);
   updateContext();
 }
 const urlCourse=params.get("course");
 if(urlCourse&&courses[urlCourse])courseEl.value=urlCourse;
 populateTopics(params.get("topicId")||"");
 if(allowedModes.includes(params.get("mode")))modeEl.value=params.get("mode");
 activity=["learn","try","quiz","exam","code","python","sql","trace","ref"].includes(params.get("activity"))?params.get("activity"):"learn";
 updateMode();
 courseEl.addEventListener("change",()=>{populateTopics("");resetConversation()});
 topicEl.addEventListener("change",()=>{updateContext();resetConversation()});
 modeEl.addEventListener("change",updateMode);
 document.querySelectorAll("[data-confidence]").forEach(btn=>btn.addEventListener("click",()=>{
   const topic=currentTopic();
   if(!topic)return;
   const obj=readRatings();
   obj[ratingKey(courseEl.value,topic[0])]={level:btn.dataset.confidence,at:new Date().toISOString()};
   const saved=writeRatings(obj);updateContext();
   if(!saved)$("coach-progress").textContent="Your browser blocked saving this rating.";
 }));
 $("coach-clear-progress").addEventListener("click",()=>{
   if(window.ByteAccounts?.state()?.loggedIn){
     window.open("byte-account.html","_blank","noopener");
     setStatus("Manage signed-in progress and cloud deletion on the Account page.");
     return;
   }
   const o=readRatings();
   if(Object.keys(o).length){
     if(!confirm("Clear your topic confidence ratings on this browser?"))return;
   }
   writeRatings({});updateContext();
 });
 document.querySelectorAll("[data-coach-prompt]").forEach(btn=>btn.addEventListener("click",()=>{
   const mode=btn.dataset.coachAction;
   if(allowedModes.includes(mode)){modeEl.value=mode;updateMode();}
   input.value=btn.dataset.coachPrompt||"";input.focus();
 }));
 $("coach-clear").addEventListener("click",()=>{resetConversation();input.value="";setStatus("Chat cleared from this page. Browser topic ratings are unchanged.");});
 function initTurnstile(){
   if(!configured||widget!==null||!window.turnstile)return;
   try{
     widget=window.turnstile.render("#coach-turnstile",{
       sitekey:cfg.turnstileSiteKey,
       theme:"auto",appearance:"always",
       "error-callback":code=>setStatus("Cloudflare security check error ("+String(code||"unknown")+"). Try another browser or check your school network."),
       "expired-callback":()=>setStatus("Security verification expired. Please complete it again.")
     });
     if(widget===null||widget===undefined){widget=null;setStatus("Cloudflare security verification could not start. Please refresh.");}
     else setStatus("Security check ready. Complete it if prompted, then ask a Computing question.");
   }catch{setStatus("Cloudflare security check couldn't start. Check browser extensions or try private browsing.");}
 }
 window.byteCoachTurnstileLoaded=()=>{
   if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initTurnstile,{once:true});
   else initTurnstile();
 };
 if(!configured){
   setup.hidden=false;setup.textContent="Byte Coach is not connected. The site owner must configure the Worker URL and public Turnstile key.";
 }else{
   if(window.turnstile)initTurnstile();
   window.setTimeout(()=>{
     if(widget===null)setStatus("Cloudflare verification did not load. Allow challenges.cloudflare.com, refresh or test a private window.");
   },8500);
 }
 window.addEventListener("byteclub-account-progress-loaded",updateContext);
 window.addEventListener("storage",e=>{if(e.key===recordKey)updateContext();});
 setBusy(false);
 form.addEventListener("submit",async event=>{
   event.preventDefault();
   if(busy||!configured)return;
   if(!agree.checked){setStatus("Please read and accept the safer-study notice first.");return;}
   const message=input.value.trim();
   if(!message){setStatus("Enter a Computing question first.");return;}
   if(message.length>1600){setStatus("Please shorten your message to 1,600 characters.");return;}
   if(widget===null){setStatus("Security check is still loading. Please try again.");return;}
   const token=window.turnstile.getResponse(widget);
   if(!token){setStatus("Please complete the Cloudflare security check.");return;}
   const previous=history.slice(-6),topic=currentTopic(),course=courseEl.value,mode=modeEl.value;
   const payload={message,history:previous,course,mode,topicId:topic?.[0]||"",activity,marks:Number(marksEl.value),turnstileToken:token};
   setBusy(true);setStatus("Byte Coach is thinking…");
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
   try{
     const res=await fetch(cfg.apiUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:controller.signal});
     let response;
     try{response=await res.json()}catch{throw Error("The AI service returned an unexpected response.");}
     if(!res.ok||typeof response.reply!=="string")throw Error(response.error||"The AI tutor is unavailable.");
     addMessage("user",message);addMessage("assistant",response.reply);
     history.push({role:"user",content:message},{role:"assistant",content:response.reply});
     if(history.length>6)history.splice(0,history.length-6);
     input.value="";
     setStatus("Feedback is formative, not an official examiner grade. Verify important facts against your course specification.");
   }catch(err){
     setStatus(err.name==="AbortError"?"The AI request timed out. Please try again.":(err.message||"Unable to connect to Byte Coach."));
   }finally{
     clearTimeout(timeout);
     if(widget!==null&&window.turnstile)window.turnstile.reset(widget);
     setBusy(false);
   }
 });
})();
