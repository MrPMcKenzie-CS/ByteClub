/* My Byte Club: local-only progress events, no accounts, identifiers, or network requests.
   No question text, code, names or AI conversations are ever stored here. */
(() => {
  "use strict";
  const KEY="byteclub-progress-v1";
  const RATINGS="byteclub-coach-confidence-v1";
  const COURSES={"edexcel":"GCSE Edexcel","ocr":"GCSE OCR","aqa":"GCSE AQA","alevel":"OCR A Level"};
  const SOURCES=["gcse-quiz","ocr-quiz","aqa-quiz","a-level-bank","a-level-check","daily-byte","python-lab","exam-practice","unit-complete"];
  const MAX_EVENTS=600;
  const syllabus=()=>window.BYTE_COACH_SYLLABUS||{};
  const normalized=(name)=>COURSES[name]||name;
  function topics(course){return syllabus()[normalized(course)]?.topics||[];}
  function validTopic(course,id){return topics(course).some(x=>x[0]===String(id));}
  function parse(key,def){try{const value=JSON.parse(localStorage.getItem(key)||"null");return value??def}catch{return def;}}
  const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
  function newId(){return window.crypto?.randomUUID?.()||"";}
  function cleanEvent(e){
    if(!e||typeof e!=="object")return null;
    const id=UUID.test(e.id||"")?e.id:newId(),at=Number(e.at);
    if(!id||!Number.isFinite(at)||at<1735689600000||at>Date.now()+86400000||
      !syllabus()[e.course]||!(e.topicId===""||validTopic(e.course,e.topicId))||
      !["question","coding","written","completed"].includes(e.kind)||![0,1].includes(e.correct)||
      !SOURCES.includes(e.source))return null;
    if((e.kind==="question"&&!["gcse-quiz","ocr-quiz","aqa-quiz","a-level-bank","a-level-check","daily-byte"].includes(e.source))||
       (e.kind==="coding"&&e.source!=="python-lab")||
       (e.kind==="written"&&(e.source!=="exam-practice"||e.correct!==0))||
       (e.kind==="completed"&&e.source!=="unit-complete"))return null;
    return {id,at,course:e.course,topicId:String(e.topicId||""),kind:e.kind,correct:e.correct,source:e.source};
  }
  function cleanEvents(array){
    const events=Array.isArray(array)?array.map(cleanEvent).filter(Boolean):[];
    const unique=new Map();
    for(const e of events)unique.set(e.id,e);
    return [...unique.values()].sort((a,b)=>a.at-b.at).slice(-MAX_EVENTS);
  }
  function read(){
    const value=parse(KEY,{version:1,events:[]});
    if(!value||value.version!==1||!Array.isArray(value.events))return {version:1,events:[]};
    const oldest=Date.now()-365*86400000;
    const events=cleanEvents(value.events.filter(e=>e?.at>oldest));
    // Give pre-account local attempts stable UUIDs, once, for idempotent cloud import.
    if(events.some((e,i)=>e.id!==value.events[i]?.id)){
      try{localStorage.setItem(KEY,JSON.stringify({version:1,events}));}catch{}
    }
    return {version:1,events};
  }
  function save(data){try{localStorage.setItem(KEY,JSON.stringify({version:1,events:cleanEvents(data.events)}));
    window.dispatchEvent(new Event("byteclub-progress-changed"));return true;}catch{return false}}
  function replaceEvents(events){return save({events});}
  function mergeEvents(remote){
    const all=read().events.concat(Array.isArray(remote)?remote:[]);
    return replaceEvents(all);
  }
  function record({course,topicId="",kind="question",correct,source}={}){
    const c=normalized(course),id=String(topicId||"");
    if(!syllabus()[c]||!["question","coding","written","completed"].includes(kind)||![true,false,1,0].includes(correct)||
      !SOURCES.includes(source)||id!==""&&!validTopic(c,id))return false;
    const data=read();
    if(kind==="written"&&data.events.some(x=>x.course===c&&x.topicId===id&&x.kind==="written"&&x.source===source&&Date.now()-x.at<15000))return true;
    const uuid=newId();if(!uuid)return false;
    data.events.push({id:uuid,at:Date.now(),course:c,topicId:id,kind,correct:Number(correct),source});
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
  function cleanRatings(input){
    const result={};
    if(!input||typeof input!=="object"||Array.isArray(input))return result;
    for(const [key,x] of Object.entries(input)){
      const divider=key.lastIndexOf(":"),course=key.slice(0,divider),topicId=key.slice(divider+1);
      if(divider<0||!validTopic(course,topicId)||!["need","developing","confident"].includes(x?.level))continue;
      const at=typeof x.at==="string"&&!Number.isNaN(Date.parse(x.at))?x.at:new Date(0).toISOString();
      result[key]={level:x.level,at};
    }
    return result;
  }
  function getRatings(){return cleanRatings(parse(RATINGS,{}));}
  function setRatings(input){
    try{localStorage.setItem(RATINGS,JSON.stringify(cleanRatings(input)));
      window.dispatchEvent(new Event("byteclub-progress-changed"));return true;}catch{return false}
  }
  function mergeRatings(remote){
    const existing=getRatings();
    for(const [key,item] of Object.entries(cleanRatings(remote))){
      if(!existing[key]||Date.parse(item.at)>Date.parse(existing[key].at))existing[key]=item;
    }
    return setRatings(existing);
  }
  function confidence(course,topicId){
    return getRatings()[normalized(course)+":"+String(topicId)]?.level||"";
  }
  function setConfidence(course,topicId,level){
    const c=normalized(course),id=String(topicId);
    if(!validTopic(c,id)||!["need","developing","confident"].includes(level))return false;
    const ratings=getRatings();
    ratings[c+":"+id]={level,at:new Date().toISOString()};
    return setRatings(ratings);
  }
  function dateLabel(timestamp){
    if(!timestamp)return "";
    return new Date(timestamp).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  }
  function topicStats(course,id,all){
    const events=all.filter(e=>e.topicId===id),qs=events.filter(e=>e.kind==="question");
    const completion=events.filter(e=>e.kind==="completed").slice(-1)[0];
    const latest=qs.slice(-12),correct=latest.reduce((a,x)=>a+x.correct,0);
    const score=latest.length?Math.round(100*correct/latest.length):null;
    const last=events.length?events[events.length-1].at:null;
    const age=last===null?null:Math.floor((Date.now()-last)/86400000);
    const level=confidence(course,id);
    const interval=score===null?7:score<60?1:score<85?3:7;
    const due=last!==null&&age>=interval;
    return {topicId:id,completed:Boolean(completion?.correct),events:events.length,questions:qs.length,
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
  window.ByteProgress={record,read,replaceEvents,mergeEvents,getRatings,setRatings,mergeRatings,getSummary,recommend,topics,dailyTopic,confidence,setConfidence,clear,normalized,dateLabel};
})();
