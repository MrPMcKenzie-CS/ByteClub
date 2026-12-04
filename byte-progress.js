/* My Byte Club: local-only progress events, no accounts, identifiers, or network requests.
   No question text, code, names or AI conversations are ever stored here. */
(() => {
  "use strict";
  const KEY="byteclub-progress-v1";
  const RATINGS="byteclub-coach-confidence-v1";
  const COURSES={"edexcel":"GCSE Edexcel","ocr":"GCSE OCR","aqa":"GCSE AQA","alevel":"OCR A Level"};
  const SOURCES=["gcse-quiz","ocr-quiz","aqa-quiz","a-level-bank","a-level-check","daily-byte","python-lab","exam-practice"];
  const MAX_EVENTS=600;
  const syllabus=()=>window.BYTE_COACH_SYLLABUS||{};
  const normalized=(name)=>COURSES[name]||name;
  function topics(course){return syllabus()[normalized(course)]?.topics||[];}
  function validTopic(course,id){return topics(course).some(x=>x[0]===String(id));}
  function parse(key,def){try{const value=JSON.parse(localStorage.getItem(key)||"null");return value??def}catch{return def;}}
  function read(){
    const value=parse(KEY,{version:1,events:[]});
    if(!value||value.version!==1||!Array.isArray(value.events))return {version:1,events:[]};
    const oldest=Date.now()-365*86400000;
    return {version:1,events:value.events.filter(x=>x&&typeof x==="object"&&
      typeof x.at==="number"&&x.at>oldest&&x.at<=Date.now()+86400000&&
      Object.prototype.hasOwnProperty.call(syllabus(),x.course)&&
      ["question","coding","written"].includes(x.kind)&&
      (x.topicId===""||validTopic(x.course,x.topicId))&&
      [0,1].includes(x.correct)).slice(-MAX_EVENTS)};
  }
  function save(data){try{localStorage.setItem(KEY,JSON.stringify(data));window.dispatchEvent(new Event("byteclub-progress-changed"));return true}catch{return false}}
  function record({course,topicId="",kind="question",correct,source}={}){
    const c=normalized(course),id=String(topicId||"");
    if(!syllabus()[c]||!["question","coding","written"].includes(kind)||![true,false,1,0].includes(correct)||
      !SOURCES.includes(source)||id!==""&&!validTopic(c,id))return false;
    const data=read();
    if(kind==="written"&&data.events.some(x=>x.course===c&&x.topicId===id&&x.kind==="written"&&x.source===source&&Date.now()-x.at<15000))return true;
    data.events.push({at:Date.now(),course:c,topicId:id,kind,correct:Number(correct),source});
    data.events=data.events.slice(-MAX_EVENTS);
    return save(data);
  }
  function dailyTopic(course,name){
    const c=normalized(course),v=String(name||"");
    if(c==="OCR A Level"){
      const m=v.match(/^OCR H446 · Unit (\d{1,2})$/);
      if(m&&Number(m[1])>=1&&Number(m[1])<=12)return String(Number(m[1])-1);
    }
    const q=topics(c).find(t=>t[1].toLowerCase()===v.toLowerCase());
    return q?q[0]:""; // Do not invent links between unrelated specification topics.
  }
  function confidence(course,topicId){
    const data=parse(RATINGS,{});
    return data?.[normalized(course)+":"+String(topicId)]?.level||"";
  }
  function setConfidence(course,topicId,level){
    const c=normalized(course),id=String(topicId);
    if(!validTopic(c,id)||!["need","developing","confident"].includes(level))return false;
    const data=parse(RATINGS,{});
    const ratings=data&&typeof data==="object"&&!Array.isArray(data)?data:{};
    ratings[c+":"+id]={level,at:new Date().toISOString().slice(0,10)};
    try{localStorage.setItem(RATINGS,JSON.stringify(ratings));
      window.dispatchEvent(new Event("byteclub-progress-changed"));return true;}catch{return false;}
  }
  function dateLabel(timestamp){
    if(!timestamp)return "";
    return new Date(timestamp).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  }
  function topicStats(course,id,all){
    const events=all.filter(e=>e.topicId===id),qs=events.filter(e=>e.kind==="question");
    const latest=qs.slice(-12),correct=latest.reduce((a,x)=>a+x.correct,0);
    const score=latest.length?Math.round(100*correct/latest.length):null;
    const last=events.length?events[events.length-1].at:null;
    const age=last===null?null:Math.floor((Date.now()-last)/86400000);
    const level=confidence(course,id);
    const interval=score===null?7:score<60?1:score<85?3:7;
    const due=last!==null&&age>=interval;
    return {topicId:id,events:events.length,questions:qs.length,
      correct:qs.reduce((a,x)=>a+x.correct,0),recentQuestions:latest.length,score,
      last,age,level,due,interval,practiceCount:events.filter(x=>x.kind==="coding").length,
      codingSuccess:events.filter(x=>x.kind==="coding"&&x.correct).length};
  }
  function getSummary(courseName){
    const course=normalized(courseName);
    if(!syllabus()[course])return null;
    const all=read().events.filter(e=>e.course===course);
    const questions=all.filter(e=>e.kind==="question");
    const correct=questions.reduce((n,x)=>n+x.correct,0);
    const topicRows=topics(course).map(t=>({...topicStats(course,t[0],all),name:t[1],ref:t[2]}));
    const practiced=topicRows.filter(t=>t.events>0).length;
    const recordedDays=[...new Set(all.map(e=>new Date(e.at).toISOString().slice(0,10)))];
    const daily=getDailyStats(course);
    return {course,topics:topicRows,practiced,totalTopics:topicRows.length,
      questions:questions.length,correct,accuracy:questions.length?Math.round(100*correct/questions.length):null,
      coding:all.filter(e=>e.kind==="coding").length,activityDays:recordedDays.length,
      latest:all.length?all[all.length-1].at:null,daily};
  }
  function getDailyStats(courseName){
    const key=Object.entries(COURSES).find(([,v])=>v===normalized(courseName))?.[0];
    const data=key?parse("byteclub-daily-v12-"+key+"-history",{}):{};
    const dates=Object.keys(data||{}).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&
      Number.isInteger(data[d]?.score)&&data[d]?.total===8).sort().reverse();
    const d=dates[0];
    let streak=0;
    let current=new Date();current.setHours(0,0,0,0);
    // Current run may start today or yesterday; gaps beyond this stop the streak.
    const iso=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,"0"),String(x.getDate()).padStart(2,"0")].join("-");
    const mark=new Set(dates);
    if(!mark.has(iso(current)))current.setDate(current.getDate()-1);
    while(mark.has(iso(current))){streak++;current.setDate(current.getDate()-1);}
    return {sessions:dates.length,lastDate:d||null,lastScore:d?data[d].score:null,streak};
  }
  function recommend(courseName,limit=3){
    const summary=getSummary(courseName);if(!summary)return [];
    const today=Math.floor(Date.now()/86400000);
    const choices=summary.topics.map((item,i)=>{
      let reason="",priority=0,activity="quiz";
      if(item.level==="need"){priority+=100;reason="You marked this topic as needing practice.";}
      else if(item.level==="developing"){priority+=48;reason="You marked this topic as still developing.";}
      if(item.recentQuestions>=2&&item.score<60){priority+=95;reason="Recent question accuracy suggests this needs another look.";}
      else if(item.recentQuestions>=2&&item.score<80){priority+=50;if(!reason)reason="There are a few ideas to revisit.";}
      if(item.due){priority+=47;if(!reason)reason="Time for a spaced-retrieval check.";}
      if(!item.events){priority+=14;if(!reason)reason="You haven't practised this topic here yet.";}
      if(item.events&&item.questions===0){priority+=20;if(!reason)reason="Try a short knowledge check on this topic.";}
      // Rotate equally ranked new topics so suggestions vary by day without randomness.
      const dailyRotation=(i-today%summary.totalTopics+summary.totalTopics)%summary.totalTopics;
      const next=priority>=90?"Revisit the lesson, then take the topic quiz.":priority>=45?"Try active recall and a quick topic quiz.":"Start with a learning Byte and attempt a few questions.";
      return {...item,priority,reason,next,order:dailyRotation};
    }).sort((a,b)=>b.priority-a.priority||a.order-b.order);
    return choices.slice(0,Math.min(Math.max(Number(limit)||3,1),summary.totalTopics));
  }
  function clear(){
    try{localStorage.removeItem(KEY);localStorage.removeItem(RATINGS);
      window.dispatchEvent(new Event("byteclub-progress-changed"));return true;}catch{return false;}
  }
  window.ByteProgress={record,read,getSummary,recommend,topics,dailyTopic,confidence,setConfidence,clear,normalized,dateLabel};
})();
