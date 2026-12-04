/* Byte Club account sync — opt-in, passwordless, no saved answers or AI chats.
   Requires Supabase SQL/RLS deployment and school privacy approval.
   Unconfigured: no third-party scripts, network requests or account creation. */
(() => {
  "use strict";
  const cfg=window.BYTE_ACCOUNT_CONFIG||{};
  const progress=window.ByteProgress;
  const configOK=cfg.enabled===true&&cfg.privacyApproved===true&&
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.supabaseUrl||"")&&
    (/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(cfg.publishableKey||"")||
     /^eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(cfg.publishableKey||""))&&
    typeof cfg.captchaSiteKey==="string"&&cfg.captchaSiteKey.length>12;
  const OWNER="byteclub-cloud-owner-v1";
  const DAILY={edexcel:"GCSE Edexcel",ocr:"GCSE OCR",aqa:"GCSE AQA",alevel:"OCR A Level"};
  const DAILY_PREFIX="byteclub-daily-v12-";
  const SCRIPTS="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";
  const status={configured:configOK,ready:false,loggedIn:false,pendingImport:false,syncing:false,
    lastSync:null,message:configOK?"Connecting to account service…":"Cloud accounts are not enabled. You can still revise without an account.",email:""};
  let client=null,currentUser=null,ownerReady=false,pending=false,syncing=false,suspend=false;
  let syncTimer=null,initPromise=null,activeSync=null,courseDirty=false;
  const state=()=>({...status});
  function inform(message){
    if(message)status.message=message;
    window.dispatchEvent(new CustomEvent("byteclub-account-state",{detail:state()}));
  }
  function localGet(key){try{return localStorage.getItem(key)}catch{return null}}
  function localSet(key,value){try{localStorage.setItem(key,value);return true}catch{return false}}
  function localRemove(key){try{localStorage.removeItem(key)}catch{}}
  function owner(){return localGet(OWNER)}
  function haveGuestData(){
    if(progress?.read().events.length||Object.keys(progress?.getRatings()||{}).length)return true;
    for(const k of Object.keys(DAILY)){
      const raw=localGet(DAILY_PREFIX+k+"-history");
      if(raw){try{if(Object.keys(JSON.parse(raw)||{}).length)return true}catch{}}
    }
    return false;
  }
  function clearCachedLearning(){
    suspend=true;
    localRemove("byteclub-progress-v1");
    localRemove("byteclub-coach-confidence-v1");
    for(const k of Object.keys(DAILY))localRemove(DAILY_PREFIX+k+"-history");
    localRemove("byteclub-my-course-v1");
    suspend=false;
    window.dispatchEvent(new Event("byteclub-progress-changed"));
  }
  function loadScript(src){
    return new Promise((resolve,reject)=>{
      if(window.supabase?.createClient){resolve();return;}
      const script=document.createElement("script");script.src=src;script.async=true;
      script.referrerPolicy="no-referrer";
      script.onload=()=>window.supabase?.createClient?resolve():reject(new Error("Account library unavailable."));
      script.onerror=()=>reject(new Error("Unable to load the account library on this network."));
      document.head.append(script);
    });
  }
  function isAuthorized(){return currentUser&&ownerReady&&owner()===currentUser.id&&!pending;}
  async function init(){
    if(initPromise)return initPromise;
    initPromise=(async()=>{
      if(!configOK||!progress){status.ready=true;inform();return;}
      try{
        await loadScript(SCRIPTS);
        client=window.supabase.createClient(cfg.supabaseUrl.replace(/\/$/,""),cfg.publishableKey,{
          auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,
            flowType:"pkce",storageKey:"byteclub-supabase-auth-v1"}
        });
        client.auth.onAuthStateChange((event)=>{
          if(event==="SIGNED_OUT")window.setTimeout(()=>void handleSignedOut(),0);
          if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED"||event==="INITIAL_SESSION")
            window.setTimeout(()=>void refreshUser(),0);
        });
        const session=await client.auth.getSession();
        if(session.error)throw session.error;
        if(session.data?.session)await refreshUser();
        else{
          if(owner())clearCachedLearning(); // Do not show a prior student's cached account data.
          localRemove(OWNER);
          status.ready=true;inform("Revise as a guest, or sign in to sync progress between devices.");
        }
      }catch(e){status.ready=true;status.configured=false;inform("Account service unavailable: "+(e?.message||"Please try again."));}
    })();
    return initPromise;
  }
  async function refreshUser(){
    if(!client)return;
    const {data,error}=await client.auth.getUser();
    if(error){status.ready=true;inform("Unable to verify your session right now. Your local progress has not been erased. Retry when online.");return;}
    if(!data?.user){await handleSignedOut();return;}
    const next=data.user;
    if(currentUser?.id===next.id&&status.loggedIn&&status.ready)return;
    if(owner()&&owner()!==next.id){
      clearCachedLearning();localRemove(OWNER); // Never import another account's cache.
    }
    currentUser=next;status.email=next.email||"";status.loggedIn=true;status.ready=true;
    ownerReady=owner()===next.id;pending=false;status.pendingImport=false;
    if(!ownerReady&&haveGuestData()){
      pending=true;status.pendingImport=true;
      inform("Signed in. Choose whether to import this browser's guest progress or use only your cloud records.");
      return;
    }
    if(!ownerReady){localSet(OWNER,next.id);ownerReady=true;}
    inform("Signed in. Checking saved progress…");
    void syncNow();
  }
  async function handleSignedOut(){
    currentUser=null;ownerReady=false;pending=false;status.pendingImport=false;status.loggedIn=false;
    status.email="";status.syncing=false;status.lastSync=null;
    if(owner()){clearCachedLearning();localRemove(OWNER);}
    inform("Signed out. Any saved account progress remains in the cloud and can be restored after signing in.");
  }
  async function sendCode(email,captchaToken){
    await init();
    if(!client||!configOK)throw new Error("Cloud account registration is not enabled.");
    const value=String(email||"").trim().toLowerCase();
    if(value.length>254||!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(value))
      throw new Error("Enter a valid email address.");
    if(!captchaToken||captchaToken.length<10)throw new Error("Complete the security check first.");
    const {error}=await client.auth.signInWithOtp({email:value,
      options:{shouldCreateUser:true,captchaToken}});
    if(error)throw new Error(error.message||"Unable to send a code.");
    return "If this email can receive sign-in messages, a one-time code will arrive. Check your inbox and spam folder.";
  }
  async function verifyCode(email,code){
    await init();
    if(!client)throw new Error("Account service is unavailable.");
    const token=String(code||"").replace(/\s+/g,"");
    if(!/^\d{6,8}$/.test(token))throw new Error("Enter the numeric code from your email.");
    const address=String(email||"").trim().toLowerCase();
    const {data,error}=await client.auth.verifyOtp({email:address,token,type:"email"});
    if(error||!data?.user)throw new Error(error?.message||"Code expired or not recognised.");
    await refreshUser();
    return state();
  }
  async function resolveImport(shouldImport){
    await init();
    if(!currentUser||!pending)throw new Error("There is no import decision to make.");
    if(!shouldImport)clearCachedLearning();
    localSet(OWNER,currentUser.id);ownerReady=true;pending=false;status.pendingImport=false;
    inform(shouldImport?"Importing this browser's existing practice…":"Loading only progress saved to this account…");
    await syncNow();
  }
  function dailyRows(){
    const out=[];
    for(const [slug,course] of Object.entries(DAILY)){
      const data=(()=>{try{return JSON.parse(localGet(DAILY_PREFIX+slug+"-history")||"{}")}catch{return {}}})();
      if(!data||typeof data!=="object"||Array.isArray(data))continue;
      for(const [day,x] of Object.entries(data)){
        if(!/^20\d{2}-\d{2}-\d{2}$/.test(day)||!x||x.total!==8||
          !Number.isInteger(x.score)||x.score<0||x.score>8)continue;
        out.push({course,day,score:x.score,total:8});
      }
    }
    return out;
  }
  function addCloudDaily(rows){
    suspend=true;
    for(const [slug,course] of Object.entries(DAILY)){
      const key=DAILY_PREFIX+slug+"-history";
      let local={};try{local=JSON.parse(localGet(key)||"{}")||{}}catch{}
      for(const r of rows){
        if(r.course!==course||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.day))continue;
        if(!local[r.day]||Number(local[r.day].score)<Number(r.score))local[r.day]={score:r.score,total:8};
      }
      const trimmed=Object.fromEntries(Object.entries(local).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,45));
      localSet(key,JSON.stringify(trimmed));
    }
    suspend=false;
  }
  async function fetchAll(table,fields){
    const rows=[];
    const columns={
      byteclub_progress_events:["event_id"],
      byteclub_topic_confidence:["course","topic_id"],
      byteclub_daily_results:["course","day"]
    }[table];
    if(!columns)throw new Error("Unknown sync table.");
    for(let offset=0;offset<5000;offset+=400){
      let query=client.from(table).select(fields).eq("user_id",currentUser.id);
      for(const col of columns)query=query.order(col,{ascending:true});
      const {data,error}=await query.range(offset,offset+399);
      if(error)throw error;
      rows.push(...(data||[]));
      if(!data||data.length<400)return rows;
    }
    throw new Error("Too many stored records to safely sync. Contact the site administrator.");
  }
  async function upload(table,rows,conflict,ignoreDuplicates=false){
    for(let n=0;n<rows.length;n+=80){
      const {error}=await client.from(table).upsert(rows.slice(n,n+80),
        {onConflict:conflict,ignoreDuplicates});
      if(error)throw error;
    }
  }
  async function syncNow(){
    await init();
    if(!isAuthorized()||!client)return false;
    if(activeSync)return activeSync;
    activeSync=(async()=>{
      const syncUserId=currentUser.id;
      syncing=true;status.syncing=true;inform("Syncing progress securely…");
      try{
        // Pull first and only upload locally created events absent from this user.
        const remoteRows=await fetchAll("byteclub_progress_events",
          "event_id,at,course,topic_id,kind,correct,source");
        const remoteIDs=new Set(remoteRows.map(x=>x.event_id));
        const localEvents=progress.read().events;
        const missing=localEvents.filter(x=>x.id&&!remoteIDs.has(x.id));
        await upload("byteclub_progress_events",missing.map(x=>({
          user_id:syncUserId,event_id:x.id,at:new Date(x.at).toISOString(),
          course:x.course,topic_id:x.topicId,kind:x.kind,correct:x.correct,source:x.source
        })),"user_id,event_id",true);

        const remoteConfidence=await fetchAll("byteclub_topic_confidence","course,topic_id,level,updated_at");
        const localConfidence=progress.getRatings(),newRatings={},confidenceToPush=[];
        for(const r of remoteConfidence){
          const key=r.course+":"+r.topic_id;
          newRatings[key]={level:r.level,at:r.updated_at};
        }
        for(const [key,item] of Object.entries(localConfidence)){
          const divider=key.lastIndexOf(":"),course=key.slice(0,divider),topic=key.slice(divider+1);
          if(!newRatings[key]||Date.parse(item.at)>Date.parse(newRatings[key].at)){
            confidenceToPush.push({user_id:syncUserId,course,topic_id:topic,level:item.level,updated_at:new Date(item.at).toISOString()});
            newRatings[key]=item;
          }
        }
        await upload("byteclub_topic_confidence",confidenceToPush,"user_id,course,topic_id");
        const remoteDaily=await fetchAll("byteclub_daily_results","course,day,score,total,updated_at");
        const dailyKeys=new Map(remoteDaily.map(r=>[r.course+":"+r.day,r]));
        const localDaily=dailyRows(),dailyToPush=[];
        for(const r of localDaily){
          const existing=dailyKeys.get(r.course+":"+r.day);
          if(!existing||r.score>existing.score){
            dailyToPush.push({...r,user_id:syncUserId,updated_at:new Date().toISOString()});
            dailyKeys.set(r.course+":"+r.day,r);
          }
        }
        await upload("byteclub_daily_results",dailyToPush,"user_id,course,day");

        const {data:settings,error:settingsError}=await client
          .from("byteclub_student_settings").select("preferred_course").eq("user_id",syncUserId).maybeSingle();
        if(settingsError)throw settingsError;
        const courseList=["GCSE Edexcel","GCSE OCR","GCSE AQA","OCR A Level"];
        const localCourse=localGet("byteclub-my-course-v1");
        if(courseDirty||!settings){
          const prefer=courseList.includes(localCourse)?localCourse:"GCSE Edexcel";
          const {error}=await client.from("byteclub_student_settings").upsert({
            user_id:syncUserId,preferred_course:prefer,updated_at:new Date().toISOString()
          },{onConflict:"user_id"});
          if(error)throw error;
          courseDirty=false;
        }else if(courseList.includes(settings.preferred_course)&&settings.preferred_course!==localCourse){
          localSet("byteclub-my-course-v1",settings.preferred_course);
          window.dispatchEvent(new CustomEvent("byteclub-account-course",{detail:{course:settings.preferred_course}}));
        }

        // Do not merge records from another account if sign-out happened mid-sync.
        if(currentUser?.id!==syncUserId||!isAuthorized())throw new Error("The account changed during syncing.");
        // Merge only validated progress metadata; don't send drafts or messages.
        suspend=true;
        progress.mergeEvents(remoteRows.map(r=>({
          id:r.event_id,at:Date.parse(r.at),course:r.course,topicId:r.topic_id||"",
          kind:r.kind,correct:r.correct,source:r.source
        })));
        progress.mergeRatings(newRatings);
        addCloudDaily([...dailyKeys.values()]);
        suspend=false;
        window.dispatchEvent(new Event("byteclub-account-progress-loaded"));
        status.lastSync=Date.now();inform("Progress saved to your account.");
        return true;
      }catch(e){
        suspend=false;
        inform("Cloud sync failed. Practice remains in this browser; retry while online. "+
          (e?.message||"Network error."));
        return false;
      }finally{syncing=false;status.syncing=false;activeSync=null;inform();}
    })();
    return activeSync;
  }
  function scheduleSync(){
    if(suspend||!isAuthorized())return;
    if(syncTimer)clearTimeout(syncTimer);
    syncTimer=window.setTimeout(()=>{syncTimer=null;void syncNow();},1300);
  }
  function saveCourse(course){
    if(!["GCSE Edexcel","GCSE OCR","GCSE AQA","OCR A Level"].includes(course))return;
    localSet("byteclub-my-course-v1",course);
    courseDirty=true;scheduleSync();
  }
  async function signOut(){
    await init();
    if(!client)throw new Error("Account service is unavailable.");
    if(syncTimer)clearTimeout(syncTimer);
    if(activeSync)await activeSync;
    const {error}=await client.auth.signOut({scope:"local"});
    if(error)throw error;
    await handleSignedOut();
  }
  async function eraseCloudProgress(){
    await init();if(!isAuthorized())throw new Error("Sign in first.");
    if(activeSync)await activeSync;
    suspend=true;
    try{
      for(const table of ["byteclub_progress_events","byteclub_topic_confidence","byteclub_daily_results"]){
        const {error}=await client.from(table).delete().eq("user_id",currentUser.id);
        if(error)throw error;
      }
      clearCachedLearning();
      inform("Your saved cloud progress and local progress were cleared. The account remains active.");
      return true;
    }finally{suspend=false;}
  }
  async function deleteAccount(){
    await init();if(!isAuthorized())throw new Error("Sign in first.");
    if(activeSync)await activeSync;
    const {error}=await client.functions.invoke("byteclub-delete-account",{body:{confirm:"DELETE"}});
    if(error)throw error;
    await client.auth.signOut({scope:"local"});
    await handleSignedOut();
    inform("Your Byte Club account and cloud progress have been deleted.");
    return true;
  }
  window.ByteAccounts={state,init,sendCode,verifyCode,resolveImport,syncNow,
    scheduleSync,saveCourse,signOut,eraseCloudProgress,deleteAccount};
  window.addEventListener("byteclub-progress-changed",scheduleSync);
  window.addEventListener("storage",event=>{
    if(event.key==="byteclub-progress-v1"||event.key==="byteclub-coach-confidence-v1"||
       event.key?.startsWith(DAILY_PREFIX))scheduleSync();
  });
  void init();
})();
