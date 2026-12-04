/* PUBLIC browser configuration ONLY.
   Cloud accounts are intentionally OFF until school safeguarding/DPO approval.
   Fill in your own Supabase project URL, PUBLISHABLE key (never a secret key),
   and public Turnstile site key AFTER completing BYTE-CLUB-ACCOUNTS-SETUP.md.
   The private Supabase/Turnstile secrets must NEVER go into this file or GitHub. */
window.BYTE_ACCOUNT_CONFIG=Object.freeze({
  enabled:false,
  privacyApproved:false,
  supabaseUrl:"",
  publishableKey:"",
  captchaSiteKey:""
});
