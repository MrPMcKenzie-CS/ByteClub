/* Floating Byte Coach launcher for Byte Club. No AI calls or third-party scripts
   are loaded until someone opens the chat. The existing tutor handles security. */
(() => {
  "use strict";
  if (document.body.dataset.page === "coach") return;
  if (window.top !== window.self) return;

  const root=document.createElement("div");
  root.className="bcw-root";
  root.innerHTML=`
    <button type="button" class="bcw-launcher" aria-haspopup="dialog" aria-expanded="false"
      aria-controls="bcw-panel" aria-label="Open Byte Coach chat">
      <img src="assets/byte-buddy.svg" alt="" width="34" height="34" aria-hidden="true">
      <span><strong>Ask Byte Coach</strong><small>Need a hand?</small></span>
      <span aria-hidden="true" class="bcw-launch-arrow">↗</span>
    </button>
    <section id="bcw-panel" class="bcw-panel" role="dialog" aria-modal="false"
      aria-labelledby="bcw-title" hidden>
      <div class="bcw-header">
        <span class="bcw-head-identity">
          <img src="assets/byte-buddy.svg" width="34" height="34" alt="" aria-hidden="true">
          <span><strong id="bcw-title">Byte Coach</strong><small>Your Computing revision helper</small></span>
        </span>
        <div class="bcw-header-actions">
          <a class="bcw-full-link" href="byte-coach.html" target="_blank"
             rel="noopener noreferrer" title="Open Byte Coach in its own tab">Full page ↗</a>
          <button type="button" class="bcw-close" aria-label="Close Byte Coach chat">×</button>
        </div>
      </div>
      <iframe class="bcw-frame" title="Byte Coach AI revision chat"
        referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <p class="bcw-footnote">AI can make mistakes. Don't share personal details.</p>
    </section>`;
  document.body.append(root);

  const launcher=root.querySelector(".bcw-launcher");
  const panel=root.querySelector(".bcw-panel");
  const closer=root.querySelector(".bcw-close");
  const frame=root.querySelector(".bcw-frame");
  const full=root.querySelector(".bcw-full-link");
  let loadedUrl="";

  function contextualUrl(){
    const qs=new URLSearchParams({embed:"1"});
    const page=document.body.dataset.page||"";
    if(page==="gcse"){
      const segments=decodeURIComponent(location.hash.replace(/^#/,"")).split("/");
      const board={"edexcel":"GCSE Edexcel","ocr":"GCSE OCR","aqa":"GCSE AQA"}[segments[0]];
      if(board){
        qs.set("course",board);
        if(/^\d{1,2}$/.test(segments[1]||""))qs.set("topicId",segments[1]);
        const validTabs=["learn","try","quiz","exam","code","python","sql","trace","ref"];
        if(validTabs.includes(segments[2]))qs.set("activity",segments[2]);
      }
    }else if(page==="a-level"){
      qs.set("course","OCR A Level");
      const active=document.querySelector("#al-units .al-menu.selected[data-unit]");
      const queryUnit=new URLSearchParams(location.search).get("unit");
      const id=active?.dataset.unit??queryUnit;
      if(/^\d{1,2}$/.test(id||""))qs.set("topicId",id);
    }else if(page==="aqa-exam"){
      qs.set("course","GCSE AQA");qs.set("mode","Review my answer");
    }else if(page==="ocr-paper2"){
      qs.set("course","GCSE OCR");qs.set("mode","Review my answer");
    }
    return "byte-coach.html?"+qs.toString();
  }

  function openChat(){
    const url=contextualUrl();
    if(loadedUrl!==url){
      // An already-open chat is not reset until the student opens a different topic.
      frame.src=url;
      loadedUrl=url;
    }
    const fullUrl=new URL(url,location.href);
    fullUrl.searchParams.delete("embed");
    full.href=fullUrl.toString();
    panel.hidden=false;
    launcher.setAttribute("aria-expanded","true");
    root.classList.add("bcw-active");
    document.body.classList.add("bcw-chat-open");
    closer.focus();
  }
  function closeChat(){
    if(panel.hidden)return;
    panel.hidden=true;
    launcher.setAttribute("aria-expanded","false");
    root.classList.remove("bcw-active");
    document.body.classList.remove("bcw-chat-open");
    launcher.focus();
  }

  launcher.addEventListener("click",()=>{
    if(panel.hidden)openChat();
    else closeChat();
  });
  closer.addEventListener("click",closeChat);
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&!panel.hidden)closeChat();
  });
  window.addEventListener("message",event=>{
    if(event.origin===location.origin && event.source===frame.contentWindow &&
       event.data?.type==="BYTE_COACH_WIDGET_CLOSE") closeChat();
  });
})();
