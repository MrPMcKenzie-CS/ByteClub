/* Public student account page. Never stores email/OTP as custom progress data. */
(() => {
  "use strict";
  const account=window.ByteAccounts,config=window.BYTE_ACCOUNT_CONFIG||{};
  const $=id=>document.getElementById(id);
  if(!account||!$("account-email-form"))return;
  let captchaId=null,loading=false;
  function notice(message){$("account-status").textContent=message||"";}
  function busy(value){
    loading=value;
    ["account-send","account-verify","account-import-yes","account-import-no",
      "account-sync","account-signout","account-clear-cloud"].forEach(id=>{
        const button=$(id);if(button)button.disabled=value;
      });
    $("account-delete-button").disabled=value||$("account-delete-confirm").value!=="DELETE";
  }
  function visible(id,on){$(id).hidden=!on;}
  function render(state){
    visible("account-disabled",!state.configured);
    visible("account-guest",state.configured&&!state.loggedIn);
    visible("account-import",state.configured&&state.loggedIn&&state.pendingImport);
    visible("account-signed",state.configured&&state.loggedIn&&!state.pendingImport);
    $("account-email-display").textContent=state.email||"Verified account";
    if(!loading)notice(state.message);
    if(state.configured&&!state.loggedIn)loadCaptcha();
  }
  function loadCaptcha(){
    if(captchaId!==null||window.turnstile?.render){drawCaptcha();return;}
    if(document.querySelector("script[data-account-turnstile]"))return;
    window.byteClubAuthTurnstileReady=drawCaptcha;
    const script=document.createElement("script");
    script.dataset.accountTurnstile="true";
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=byteClubAuthTurnstileReady";
    script.async=true;script.defer=true;script.referrerPolicy="no-referrer";
    script.onerror=()=>notice("The anti-bot verification could not load. Check your browser or school network.");
    document.head.append(script);
  }
  function drawCaptcha(){
    if(captchaId!==null||!window.turnstile||!config.captchaSiteKey)return;
    try{
      captchaId=window.turnstile.render("#account-captcha",{
        sitekey:config.captchaSiteKey,
        appearance:"always",theme:"auto",
        "error-callback":()=>notice("The security check could not run. Try another browser or speak to your teacher."),
        "expired-callback":()=>notice("The security check expired. Please complete it again.")
      });
    }catch{notice("The security check could not start. Please refresh the page.");}
  }
  $("account-email-form").addEventListener("submit",async event=>{
    event.preventDefault();if(loading)return;
    const email=$("account-email").value.trim();
    const token=captchaId===null?"":window.turnstile?.getResponse(captchaId)||"";
    busy(true);notice("Requesting your sign-in code…");
    try{
      const message=await account.sendCode(email,token);
      $("account-code-form").hidden=false;
      $("account-code").focus();notice(message);
    }catch(e){notice(e.message||"We couldn't send a code. Please try again.");}
    finally{
      if(captchaId!==null&&window.turnstile)window.turnstile.reset(captchaId);
      busy(false);
    }
  });
  $("account-code-form").addEventListener("submit",async event=>{
    event.preventDefault();if(loading)return;
    busy(true);notice("Checking your code…");
    try{
      await account.verifyCode($("account-email").value,$("account-code").value);
      $("account-code").value="";$("account-code-form").hidden=true;
      notice("Email verified. Your account is ready.");
    }catch(e){notice(e.message||"Unable to verify the code.");}
    finally{busy(false);}
  });
  async function decide(yes){
    if(loading)return;
    const message=yes
      ?"Only import if these guest revision records belong to you. Import this browser's guest progress into your verified account?"
      :"Cloud-only mode will CLEAR this browser's guest dashboard events and Daily Byte history. You can export your progress before proceeding. Continue?";
    if(!confirm(message))return;
    busy(true);
    try{await account.resolveImport(yes);}
    catch(e){notice(e.message||"Could not import progress. Please retry.");}
    finally{busy(false);}
  }
  $("account-import-yes").addEventListener("click",()=>void decide(true));
  $("account-import-no").addEventListener("click",()=>void decide(false));
  $("account-sync").addEventListener("click",async()=>{
    if(loading)return;busy(true);
    try{await account.syncNow();}
    catch(e){notice("Sync unsuccessful: "+e.message);}
    finally{busy(false);}
  });
  $("account-signout").addEventListener("click",async()=>{
    if(loading)return;busy(true);
    try{await account.signOut();notice("Signed out of this browser.");}
    catch(e){notice("Unable to sign out: "+e.message);}
    finally{busy(false);}
  });
  $("account-clear-cloud").addEventListener("click",async()=>{
    if(!confirm("Delete ALL of your saved question results, topic confidence and Daily Byte cloud history? This cannot be undone."))return;
    if(loading)return;busy(true);
    try{await account.eraseCloudProgress();notice("Your cloud revision records were deleted. You are still signed in.");}
    catch(e){notice("Unable to clear all cloud records: "+e.message);}
    finally{busy(false);}
  });
  $("account-delete-confirm").addEventListener("input",()=>{
    $("account-delete-button").disabled=loading||$("account-delete-confirm").value!=="DELETE";
  });
  $("account-delete-form").addEventListener("submit",async event=>{
    event.preventDefault();
    if(loading||$("account-delete-confirm").value!=="DELETE")return;
    if(!confirm("Permanently delete your Byte Club account, verification login and ALL cloud progress? This cannot be undone."))return;
    busy(true);notice("Requesting secure account deletion…");
    try{
      await account.deleteAccount();
      $("account-delete-confirm").value="";
      notice("Account deleted. You can still revise anonymously.");
    }catch(e){notice("Account deletion failed. Nothing has been confirmed deleted: "+e.message);}
    finally{busy(false);}
  });
  window.addEventListener("byteclub-account-state",e=>render(e.detail));
  void account.init().then(()=>render(account.state()));
})();
