(() => {
"use strict";
const config=window.CHECKMATE_SUPABASE_CONFIG||{};
const $=id=>document.getElementById(id);
let client=null,mode="signup",busy=false;
const safeNext=()=>{const value=new URLSearchParams(location.search).get("next")||"index.html";if(/^(online\.html|index\.html|play\.html|leaderboard\.html)$/.test(value))return value;try{const u=new URL(value,location.origin);if(u.origin===location.origin&&u.pathname.endsWith("/game.html")&&u.searchParams.get("mode")==="online"&&/^[A-HJ-NP-Z2-9]{6}$/.test(u.searchParams.get("room")||"")&&/^[wb]$/.test(u.searchParams.get("color")||""))return "game.html"+u.search;}catch(e){}return "index.html"};
const callbackUrl=()=>new URL("login.html?next="+encodeURIComponent(safeNext()),window.location.href).href;
function message(text,error=false){const el=$("authMessage");if(el){el.textContent=text;el.className="auth-message "+(error?"is-error":"is-success")}}
function setBusy(value){busy=value;const submit=$("authSubmit");if(submit)submit.disabled=value;document.querySelectorAll("[data-oauth]").forEach(b=>b.disabled=value)}
function setMode(next){mode=next;const signup=mode==="signup";$("authFormTitle").textContent=signup?"Create your player account":"Welcome back";$("usernameField").hidden=!signup;$("avatarField").hidden=!signup;$("authSubmit").textContent=signup?"Create account":"Sign in";$("authModeSwitch").textContent=signup?"Already have an account? Sign in":"New to CHECKMATE? Create an account";$("password").autocomplete=signup?"new-password":"current-password";$("password").minLength=signup?8:1;message("")}
function friendlyError(error){
 const raw=(error&&error.message)||"";
 if(/Invalid login credentials/i.test(raw))return "Email or password is incorrect.";
 if(/User already registered/i.test(raw))return "This email already has an account. Choose Sign in.";
 if(/Password should be at least/i.test(raw))return "Password must contain at least 8 characters.";
 if(/redirect|provider is not enabled|unsupported provider/i.test(raw))return "This sign-in provider is not configured yet in Supabase. Enable it and add its provider credentials first.";
 if(/username|profiles/i.test(raw))return raw;
 return raw||"Something went wrong. Please try again.";
}
async function oauth(provider){
 if(!client){message("Supabase is not configured. Check assets/js/supabase-config.js.",true);return}
 if(busy)return;setBusy(true);message("Connecting securely…");
 try{
  const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:callbackUrl(),queryParams:provider==="apple"?{response_mode:"form_post"}:undefined}});
  if(error)throw error;
 }catch(error){message(friendlyError(error),true);setBusy(false)}
}
async function submit(event){
 event.preventDefault();if(!client){message("Supabase client is not ready. Refresh the page and check the public project configuration.",true);return}if(busy)return;
 const email=$("email").value.trim().toLowerCase(),password=$("password").value,username=$("displayName").value.trim();
 if(!email){message("Enter your email address.",true);return}
 if(mode==="signup"&&password.length<8){message("Password must contain at least 8 characters.",true);return}
 if(mode==="signup"&&!/^[a-zA-Z0-9_]{3,20}$/.test(username)){message("Player name must be 3–20 characters using letters, numbers, or underscore.",true);return}
 const file=mode==="signup"?$("avatarFile").files[0]:null;
 if(file&&(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>2*1024*1024)){message("Profile picture must be PNG, JPG, or WebP and smaller than 2 MB.",true);return}
 setBusy(true);$("authSubmit").textContent=mode==="signup"?"Creating account…":"Signing in…";message("Please wait…");
 try{
  let result;
  if(mode==="signup"){
   result=await client.auth.signUp({email,password,options:{data:{username},emailRedirectTo:callbackUrl()}});
  }else result=await client.auth.signInWithPassword({email,password});
  if(result.error)throw result.error;
  const user=result.data.user,session=result.data.session;
  if(!user)throw new Error("Supabase did not return a user. Please try again.");
  if(session){
   const profile=await client.from("profiles").upsert({id:user.id,username:username||user.user_metadata?.username||("player_"+user.id.slice(0,8))},{onConflict:"id",ignoreDuplicates:true});
   if(profile.error)throw profile.error;
   if(file){
    const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
    const path=user.id+"/avatar."+ext;
    const upload=await client.storage.from("player-avatars").upload(path,file,{upsert:true,contentType:file.type});
    if(upload.error)throw upload.error;
    const publicUrl=client.storage.from("player-avatars").getPublicUrl(path).data.publicUrl;
    const update=await client.from("profiles").update({avatar_url:publicUrl}).eq("id",user.id);
    if(update.error)throw update.error;
   }
   message(mode==="signup"?"Account created successfully. Welcome to CHECKMATE!":"Signed in successfully. Welcome back!");
   window.setTimeout(()=>{window.location.replace(safeNext())},650);
  }else{
   if(mode==="signup")setMode("signin");
   message("Account created. Check your inbox and confirm your email, then return here to sign in.");
  }
 }catch(error){message(friendlyError(error),true)}
 finally{setBusy(false);$("authSubmit").textContent=mode==="signup"?"Create account":"Sign in"}
}
document.addEventListener("DOMContentLoaded",async()=>{
 const form=$("authForm");if(!form)return;
 if(!window.supabase||!window.supabase.createClient){message("Could not load Supabase. Check your connection and refresh.",true);return}
 if(!config.url||!config.anonKey||config.url.includes("YOUR_")||config.anonKey.includes("YOUR_")){message("Supabase project URL or publishable key is missing from assets/js/supabase-config.js.",true);return}
 try{client=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})}catch(error){message("Supabase configuration is invalid: "+friendlyError(error),true);return}
 form.addEventListener("submit",submit);
 $("authModeSwitch")?.addEventListener("click",()=>setMode(mode==="signup"?"signin":"signup"));
 document.querySelectorAll("[data-oauth]").forEach(button=>button.addEventListener("click",()=>oauth(button.dataset.oauth)));
 $("avatarFile")?.addEventListener("change",()=>{const file=$("avatarFile").files[0],preview=$("avatarPreview");if(!file){preview.hidden=true;return}if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>2*1024*1024){message("Choose a PNG, JPG, or WebP image smaller than 2 MB.",true);$("avatarFile").value="";preview.hidden=true;return}preview.src=URL.createObjectURL(file);preview.hidden=false});
 setMode("signup");
 const params=new URLSearchParams(location.search);
 if(params.get("error_description"))message(params.get("error_description").replace(/\+/g," "),true);
 try{
  const {data,error}=await client.auth.getSession();if(error)throw error;
  if(data.session){message("You are already signed in. Opening CHECKMATE…");window.setTimeout(()=>location.replace(safeNext()),500)}
 }catch(error){message(friendlyError(error),true)}
});
})();