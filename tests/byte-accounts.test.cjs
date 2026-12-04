/* Run locally with: node tests/byte-accounts.test.cjs
   No network, no credentials. Tests the client merge/isolation logic with a fake API,
   NOT the real Supabase RLS policies (which require two live staging accounts). */
"use strict";
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const root=path.join(__dirname,"..");
const code=filename=>fs.readFileSync(path.join(root,filename),"utf8");
const database={
  byteclub_progress_events:[],
  byteclub_topic_confidence:[],
  byteclub_daily_results:[],
  byteclub_student_settings:[]
};
class MockEvent{constructor(type,options){this.type=type;this.detail=options?.detail}}
function environment(userId,guest=false){
  const items=new Map(),handlers=new Map();
  const localStorage={
    getItem:key=>items.has(key)?items.get(key):null,
    setItem:(key,value)=>items.set(key,String(value)),
    removeItem:key=>items.delete(key)
  };
  if(guest)localStorage.setItem("byteclub-progress-v1",JSON.stringify({version:1,events:[{
    at:Date.now(),course:"GCSE Edexcel",topicId:"1",kind:"question",correct:0,source:"gcse-quiz"
  }]}));
  const win={
    crypto,
    BYTE_ACCOUNT_CONFIG:{
      enabled:true,privacyApproved:true,supabaseUrl:"https://demo.supabase.co",
      publishableKey:"sb_publishable_"+"a".repeat(30),captchaSiteKey:"0x4"+"b".repeat(30)
    },
    addEventListener:(type,handler)=>{
      const list=handlers.get(type)||[];list.push(handler);handlers.set(type,list);
    },
    dispatchEvent:ev=>{for(const handler of handlers.get(ev.type)||[])handler(ev);},
    setTimeout:()=>1,clearTimeout:()=>{}
  };
  class Query{
    constructor(table){this.table=table;this.conditions=[];this.sort=[];this.deleting=false;}
    select(){return this}
    eq(field,value){this.conditions.push([field,value]);return this}
    order(field){this.sort.push(field);return this}
    matches(row){
      return row.user_id===userId&&this.conditions.every(([field,value])=>row[field]===value);
    }
    async range(start,stop){
      const rows=database[this.table].filter(r=>this.matches(r)).sort((a,b)=>{
        for(const field of this.sort){if(a[field]<b[field])return -1;if(a[field]>b[field])return 1}
        return 0;
      });
      return {data:rows.slice(start,stop+1),error:null};
    }
    async maybeSingle(){return {data:database[this.table].find(r=>this.matches(r))||null,error:null}}
    async upsert(rows,options={}){
      for(const item of Array.isArray(rows)?rows:[rows]){
        if(item.user_id!==userId)return {error:{message:"RLS violation"}};
        const keys=(options.onConflict||"user_id").split(",");
        const at=database[this.table].findIndex(r=>keys.every(k=>r[k]===item[k]));
        if(at<0)database[this.table].push({...item});
        else if(!options.ignoreDuplicates)database[this.table][at]={...item};
      }
      return {error:null};
    }
    delete(){this.deleting=true;return this}
    then(resolve,reject){
      try{
        if(this.deleting)database[this.table]=database[this.table].filter(row=>!this.matches(row));
        return Promise.resolve({error:null}).then(resolve,reject);
      }catch(error){return Promise.reject(error).then(resolve,reject)}
    }
  }
  const client={
    auth:{
      onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}}),
      getSession:async()=>({data:{session:{access_token:"test-session"}},error:null}),
      getUser:async()=>({data:{user:{id:userId,email:"adult-test@example.com"}},error:null}),
      signInWithOtp:async()=>({error:null}),
      verifyOtp:async()=>({data:{user:{id:userId}},error:null}),
      signOut:async()=>({error:null})
    },
    from:table=>new Query(table),
    functions:{invoke:async()=>({error:null})}
  };
  win.supabase={createClient:()=>client};
  const sandbox={window:win,document:{head:{append:()=>{}},createElement:()=>({})},
    localStorage,Event:MockEvent,CustomEvent:MockEvent,console,Date,Promise};
  vm.runInNewContext(code("byte-coach-syllabus.js"),sandbox);
  vm.runInNewContext(code("byte-progress.js"),sandbox);
  vm.runInNewContext(code("byte-accounts.js"),sandbox);
  return {win,storage:localStorage};
}
(async()=>{
  const A="11111111-1111-4111-8111-111111111111";
  const B="22222222-2222-4222-8222-222222222222";
  const a=environment(A,true);await a.win.ByteAccounts.init();
  assert.equal(a.win.ByteAccounts.state().pendingImport,true,
    "Guest progress must require an explicit import decision");
  assert.equal(database.byteclub_progress_events.length,0,
    "No guest data may upload before consent");

  await a.win.ByteAccounts.resolveImport(false);
  assert.equal(database.byteclub_progress_events.length,0,
    "Rejecting import must not upload guest work");
  assert.equal(a.win.ByteProgress.read().events.length,0);

  assert.equal(a.win.ByteProgress.record({
    course:"GCSE Edexcel",topicId:"2",kind:"question",correct:true,source:"gcse-quiz"
  }),true);
  a.win.ByteProgress.setConfidence("GCSE Edexcel","2","need");
  a.storage.setItem("byteclub-daily-v12-edexcel-history",JSON.stringify({
    "2026-12-04":{score:7,total:8}
  }));
  assert.equal(await a.win.ByteAccounts.syncNow(),true);
  assert.equal(database.byteclub_progress_events.length,1);
  assert.equal(database.byteclub_topic_confidence.length,1);
  assert.equal(database.byteclub_daily_results.length,1);
  assert.equal(await a.win.ByteAccounts.syncNow(),true);
  assert.equal(database.byteclub_progress_events.length,1,
    "Repeated syncing must not duplicate one event ID");

  const secondDevice=environment(A);await secondDevice.win.ByteAccounts.init();
  assert.equal(secondDevice.win.ByteProgress.read().events.length,1,
    "The same user must restore their event on a second device");
  assert.equal(secondDevice.win.ByteProgress.confidence("GCSE Edexcel","2"),"need");
  assert.ok(secondDevice.storage.getItem("byteclub-daily-v12-edexcel-history").includes('"score":7'));

  const otherStudent=environment(B);await otherStudent.win.ByteAccounts.init();
  assert.equal(otherStudent.win.ByteProgress.read().events.length,0,
    "Student B must not see Student A's event in their UI");
  assert.equal(otherStudent.win.ByteProgress.getRatings()["GCSE Edexcel:2"],undefined);
  assert.equal(database.byteclub_progress_events.filter(r=>r.user_id===B).length,0);
  assert.equal(otherStudent.win.ByteProgress.record({
    course:"GCSE OCR",topicId:"11",kind:"question",correct:false,source:"ocr-quiz"
  }),true);
  assert.equal(await otherStudent.win.ByteAccounts.syncNow(),true);
  assert.equal(database.byteclub_progress_events.length,2,
    "A and B records must coexist without overwriting");

  const importDevice=environment(B,true);await importDevice.win.ByteAccounts.init();
  assert.equal(importDevice.win.ByteAccounts.state().pendingImport,true);
  await importDevice.win.ByteAccounts.resolveImport(true);
  assert.equal(database.byteclub_progress_events.filter(r=>r.user_id===B).length,2,
    "Explicit import should add guest events to the currently verified user's records");

  await a.win.ByteAccounts.eraseCloudProgress();
  assert.equal(database.byteclub_progress_events.filter(r=>r.user_id===A).length,0,
    "Clearing A's progress must not remove B's");
  assert.equal(database.byteclub_progress_events.filter(r=>r.user_id===B).length,2);
  console.log("PASS: guest consent, cloud merge, duplicate avoidance, separate accounts, ratings, Daily Byte and deletion.");
})().catch(e=>{console.error(e);process.exitCode=1});
