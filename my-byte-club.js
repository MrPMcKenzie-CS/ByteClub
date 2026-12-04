/* My Byte Club student dashboard. Displays only evidence already held on this device. */
(() => {
  "use strict";
  const progress=window.ByteProgress;
  const byId=id=>document.getElementById(id);
  if(!progress||!byId("mybyte-course"))return;
  const courseEl=byId("mybyte-course");
  const KEY="byteclub-my-course-v1";
  const filterOptions=["all","attention","due","started","unseen"];
  let filter="all";
  let selected;
  function coursePreference(){
    try{
      const saved=localStorage.getItem(KEY);
      if(window.BYTE_COACH_SYLLABUS[saved])return saved;
      const older=localStorage.getItem("byteclub-daily-v12-course");
      const mapped=progress.normalized(older);
      if(window.BYTE_COACH_SYLLABUS[mapped])return mapped;
    }catch{}
    return "GCSE Edexcel";
  }
  selected=coursePreference();courseEl.value=selected;
  function text(id,value){byId(id).textContent=value;}
  function clearChildren(element){element.replaceChildren();}
  function tag(type,content,classes){
    const el=document.createElement(type);el.textContent=content;
    if(classes)el.className=classes;return el;
  }
  function anchor(label,url,classes){
    const a=document.createElement("a");a.href=url;a.textContent=label;
    if(classes)a.className=classes;return a;
  }
  function topicHref(id,tab="learn"){
    const c=selected,route={"GCSE Edexcel":"edexcel","GCSE OCR":"ocr","GCSE AQA":"aqa"}[c];
    if(c==="OCR A Level")return "a-level.html?unit="+encodeURIComponent(id);
    return "gcse.html#"+route+"/"+id+"/"+tab;
  }
  function coachHref(id,mode="Explain"){
    return "byte-coach.html?course="+encodeURIComponent(selected)+
      "&topicId="+encodeURIComponent(id)+"&mode="+encodeURIComponent(mode);
  }
  function labelFor(t){
    if(t.score!==null&&t.recentQuestions>=2&&t.score<65)return ["Check again","is-focus"];
    if(t.level==="need")return ["Needs practice","is-focus"];
    if(t.due)return ["Ready to revisit","is-focus"];
    if(t.completed)return ["Self-marked complete","is-good"];
    if(t.questions>=3&&t.score>=80)return ["Good progress","is-good"];
    if(t.events>0)return ["Practised",""];
    return ["Not started",""];
  }
  function renderOverview(summary){
    text("mybyte-correct",summary.questions?summary.correct+" / "+summary.questions:"—");
    text("mybyte-accuracy",summary.questions?summary.accuracy+"% correct on recorded questions":"Complete a quiz to start tracking accuracy");
    text("mybyte-topics",summary.practiced+" / "+summary.totalTopics);
    text("mybyte-questions",String(summary.questions));
    text("mybyte-daily",summary.daily.lastScore===null?"—":summary.daily.lastScore+" / 8");
    text("mybyte-daily-caption",summary.daily.sessions?
      summary.daily.sessions+" recorded Daily Byte day"+(summary.daily.sessions===1?"":"s")+
      (summary.daily.streak?" · "+summary.daily.streak+"-day streak":""):
      "Start today's Daily Byte to build a history");
    const count=summary.topics.length;
    text("mybyte-course-intro",count+" topics available. Your suggestions adapt to your practice and confidence ratings.");
  }
  function renderRecommendations(){
    const wrap=byId("mybyte-recommendations");clearChildren(wrap);
    const choices=progress.recommend(selected,3);
    if(!choices.length){wrap.append(tag("p","Choose a Computer Science course to get started.","mybyte-empty"));return;}
    choices.forEach((t,i)=>{
      const card=tag("article","","mybyte-rec");
      card.append(tag("span",String(i+1).padStart(2,"0"),"mybyte-rec-num"));
      const body=document.createElement("div");
      body.append(tag("p",t.ref+" · "+(t.events?"A topic to revisit":"A topic to explore"),"mybyte-rec-label"),
        tag("h3",t.name),
        tag("p",t.reason+" "+t.next));
      const actions=tag("div","","mybyte-rec-actions");
      actions.append(anchor("Learn this topic ↗",topicHref(t.topicId,"learn")),
        anchor(selected==="OCR A Level"?"Open the question bank ↗":"Take the topic quiz ↗",topicHref(t.topicId,"quiz")),
        anchor("Ask Byte Coach ↗",coachHref(t.topicId,t.score!==null&&t.score<65?"Give a hint":"Explain")));
      body.append(actions);card.append(body);wrap.append(card);
    });
    const first=choices[0];
    if(first)byId("mybyte-plan-start").href=topicHref(first.topicId,"learn");
  }
  function renderRecent(){
    const root=byId("mybyte-activity");clearChildren(root);
    const events=progress.read().events.filter(x=>x.course===selected).slice(-7).reverse();
    if(!events.length){root.append(tag("p","No tracked questions yet. Complete a Daily Byte or a course quiz and your activity will appear here.","mybyte-empty"));return;}
    const list=tag("div","","mybyte-recent-list");
    events.forEach(event=>{
      const topic=progress.topics(selected).find(t=>t[0]===event.topicId);
      const row=tag("div","","mybyte-log"),left=document.createElement("div");
      const name=topic?topic[1]:"Mixed-topic practice";
      const description=event.kind==="completed"?(event.correct?"Marked topic complete":"Reopened topic for revision"):event.kind==="coding"?(event.correct?"Passed Python test cases":"Practised Python debugging"):event.kind==="written"?"Reviewed a written answer":(event.correct?"Correct answer":"Question to revisit");
      left.append(tag("strong",name),tag("span",description+" · "+(event.source==="daily-byte"?"Daily Byte":event.source==="python-lab"?"Python Lab":"Topic practice")));
      const time=document.createElement("time");time.dateTime=new Date(event.at).toISOString();time.textContent=progress.dateLabel(event.at);
      row.append(left,time);list.append(row);
    });
    root.append(list);
  }
  function matchesFilter(t){
    if(filter==="attention")return t.level==="need"||t.level==="developing"||t.score!==null&&t.recentQuestions>=2&&t.score<70;
    if(filter==="due")return t.due;
    if(filter==="started")return t.events>0;
    if(filter==="unseen")return t.events===0;
    return true;
  }
  function renderTopics(summary){
    const root=byId("mybyte-topic-grid");clearChildren(root);
    const rows=summary.topics.filter(matchesFilter);
    if(!rows.length){root.append(tag("p","No topics match this filter yet. Try All topics, or complete a revision activity first.","mybyte-empty"));return;}
    rows.forEach(t=>{
      const card=tag("article","","mybyte-topic");
      const top=document.createElement("header");
      top.append(tag("span",t.ref,"mybyte-ref"));
      const [label,cls]=labelFor(t);
      top.append(tag("span",label,"mybyte-status "+cls));
      card.append(top,tag("h3",t.name));
      const meta=tag("div","","mybyte-topic-meta");
      meta.append(tag("span",t.questions?t.correct+" / "+t.questions+" correct":"No scored questions yet"),
        tag("span",t.last?"Last: "+progress.dateLabel(t.last):"Not attempted"));
      card.append(meta);
      const progressBar=tag("div","","mybyte-meter");
      const fill=document.createElement("span");
      fill.style.width=(t.recentQuestions?t.score:0)+"%";
      progressBar.append(fill);card.append(progressBar);
      const links=tag("div","","mybyte-topic-actions");
      links.append(anchor("Open topic ↗",topicHref(t.topicId)),
        anchor("Ask Byte Coach ↗",coachHref(t.topicId,"Quiz me")));
      card.append(links);
      const conf=tag("div","","mybyte-confidence");
      conf.append(tag("span","Your confidence (self-rating)","mybyte-conf-label"));
      const options=tag("div","","mybyte-conf-options");
      [["need","Need practice"],["developing","Getting there"],["confident","Confident"]].forEach(([id,label])=>{
        const btn=tag("button",label);
        btn.type="button";btn.dataset.mybyteTopic=t.topicId;btn.dataset.mybyteConfidence=id;
        btn.setAttribute("aria-label",label+" with "+t.name);
        btn.setAttribute("aria-pressed",String(t.level===id));
        options.append(btn);
      });
      conf.append(options);card.append(conf);root.append(card);
    });
  }
  function render(){
    const summary=progress.getSummary(selected);
    if(!summary)return;
    renderOverview(summary);renderRecommendations();renderRecent();renderTopics(summary);
  }
  courseEl.addEventListener("change",()=>{
    selected=courseEl.value;
    if(window.ByteAccounts)window.ByteAccounts.saveCourse(selected);
    else try{localStorage.setItem(KEY,selected)}catch{}
    filter="all";updateFilters();render();
  });
  function updateFilters(){
    document.querySelectorAll("[data-mybyte-filter]").forEach(btn=>
      btn.setAttribute("aria-pressed",String(btn.dataset.mybyteFilter===filter)));
  }
  document.querySelectorAll("[data-mybyte-filter]").forEach(btn=>btn.addEventListener("click",()=>{
    const value=btn.dataset.mybyteFilter;
    if(!filterOptions.includes(value))return;
    filter=value;updateFilters();renderTopics(progress.getSummary(selected));
  }));
  byId("mybyte-topic-grid").addEventListener("click",event=>{
    const btn=event.target.closest("button[data-mybyte-confidence]");
    if(!btn)return;
    const ok=progress.setConfidence(selected,btn.dataset.mybyteTopic,btn.dataset.mybyteConfidence);
    if(!ok)text("mybyte-data-status","This browser could not save your topic confidence rating.");
  });
  byId("mybyte-clear").addEventListener("click",()=>{
    if(window.ByteAccounts?.state().loggedIn){
      text("mybyte-data-status","For a signed-in account, open Student Account to permanently delete your cloud records. Clearing only this device would restore them at the next sync.");
      byId("mybyte-account-action").focus();return;
    }
    if(!confirm("Clear tracked question results and Byte Coach confidence ratings stored on this device? Earlier Daily Byte scores and other quiz saves will remain."))return;
    const ok=progress.clear();
    text("mybyte-data-status",ok?"Dashboard progress and Byte Coach confidence ratings cleared on this device. Earlier Daily Byte scores are unaffected.":"Your browser prevented clearing the saved dashboard data.");
    render();
  });
  byId("mybyte-export").addEventListener("click",()=>{
    const data=progress.read();
    const blob=new Blob([JSON.stringify({format:"My Byte Club local progress",version:1,exportedAt:new Date().toISOString(),events:data.events},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="my-byte-club-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
    text("mybyte-data-status","Your locally stored question events have been exported. Keep the file private. Topic confidence and older Daily Byte history are not included.");
  });
  window.addEventListener("storage",event=>{if(["byteclub-progress-v1","byteclub-coach-confidence-v1"].includes(event.key))render();});
  function renderAccount(state){
    if(!state)return;
    const label=byId("mybyte-account-label"),desc=byId("mybyte-account-details");
    const link=byId("mybyte-account-action");
    if(!state.configured){
      label.textContent="Progress stays on this browser for now.";
      desc.textContent="Cloud accounts are not enabled yet. Anonymous revision continues to work.";
      link.textContent="Account availability ↗";
    }else if(state.loggedIn&&state.pendingImport){
      label.textContent="Choose which progress belongs to you.";
      desc.textContent="Sign-in is complete. Please confirm whether to import this browser's existing guest work before cloud syncing.";
      link.textContent="Make your import choice ↗";
    }else if(state.loggedIn){
      label.textContent="Your revision account is connected.";
      desc.textContent=state.syncing?"Syncing your progress securely…":state.lastSync?
        "Last cloud save: "+new Date(state.lastSync).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})+".":
        "Signed in. Your progress will sync when online.";
      link.textContent="Manage account & sync ↗";
    }else{
      label.textContent="Save your progress across devices.";
      desc.textContent="Optional passwordless email verification keeps your revision history available when you change computers.";
      link.textContent="Create or sign in to an account ↗";
    }
  }
  window.addEventListener("byteclub-account-state",e=>renderAccount(e.detail));
  window.addEventListener("byteclub-account-progress-loaded",render);
  window.addEventListener("byteclub-account-course",e=>{
    if(!e.detail?.course)return;
    selected=e.detail.course;courseEl.value=selected;
    filter="all";updateFilters();render();
  });
  window.addEventListener("byteclub-progress-changed",render);
  renderAccount(window.ByteAccounts?.state());
  render();
})();
