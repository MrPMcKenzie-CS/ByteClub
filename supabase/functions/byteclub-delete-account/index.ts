// Supabase Edge Function: byteclub-delete-account
// Server-side only. Requires authenticated JWT. No private key in browser/GitHub.
// Deploy with JWT verification ENABLED. See BYTE-CLUB-ACCOUNTS-SETUP.md.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const SITE_ORIGIN="https://mrpmckenzie-cs.github.io";
const cors={
  "Access-Control-Allow-Origin":SITE_ORIGIN,
  "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Cache-Control":"no-store",
  "Vary":"Origin"
};
function respond(message,status=200){
  return new Response(JSON.stringify({message}),{
    status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}
  });
}
Deno.serve(async request=>{
  const origin=request.headers.get("Origin");
  // CORS is an additional browser safeguard; JWT authorization is mandatory.
  if(origin!==SITE_ORIGIN)return new Response("Forbidden origin",{status:403});
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(request.method!=="POST")return respond("Method not allowed.",405);
  try{
    const input=await request.json();
    if(!input||input.confirm!=="DELETE")return respond("Explicit confirmation required.",400);
    const auth=request.headers.get("Authorization")||"";
    const token=auth.startsWith("Bearer ")?auth.slice(7).trim():"";
    if(!token||token.length>12000)return respond("Sign in to delete your account.",401);
    const url=Deno.env.get("SUPABASE_URL");
    const publicKeys=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");
    const secretKeys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");
    // Current Supabase managed projects provide these environment variables.
    const publicKey=publicKeys.default||Deno.env.get("SUPABASE_ANON_KEY");
    const secretKey=secretKeys.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!url||!publicKey||!secretKey)return respond("Account deletion service is not configured.",503);
    const verifier=createClient(url,publicKey,{auth:{persistSession:false,autoRefreshToken:false}});
    // Supabase Auth validates the JWT over the network: never trust a user_id
    // supplied in the request body or the JWT's unverified client-side payload.
    const {data,error}=await verifier.auth.getUser(token);
    if(error||!data?.user?.id)return respond("Please sign in again before deleting your account.",401);
    const admin=createClient(url,secretKey,{auth:{persistSession:false,autoRefreshToken:false}});
    const deletion=await admin.auth.admin.deleteUser(data.user.id);
    if(deletion.error)return respond("Account deletion could not be completed.",503);
    // Progress records are deleted automatically by FK ON DELETE CASCADE.
    return respond("Account deleted.");
  }catch{
    return respond("Unable to process the deletion request.",400);
  }
});
