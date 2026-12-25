(() => {
"use strict";
const config=window.CHECKMATE_SUPABASE_CONFIG||{};
const ready=config.url&&config.anonKey&&!config.url.includes("YOUR_")&&!config.anonKey.includes("YOUR_")&&window.supabase;
const $=id=>document.getElementById(id);
let client=null,mode="signup";
function message(text,error=false){const el=$("authMessage");if(el){el.textContent=text;el.className="auth-message "+(error?"is-error":"is-success")}}
function setMode(next){mode=next;const signup=mode==="signup";$("authFormTitle").textContent=signup?"Create your player account":"Welcome back";$("usernameField").hidden=!signup;$("avatarField").hidden=!signup;$("authSubmit").textContent=signup?"Create account":"Sign in";$("authModeSwitch").textContent=signup?"Already have an account? Sign in":"New to CHECKMATE? Create an account";$("password").autocomplete=signup?"new-password":"current-password";message("")}
async function oauth(provider){if(!client){message("Connect Supabase first in assets/js/supabase-config.js.",true);return}const button=document.querySelector(`[data-oauth="${provider}"]`);if(button){button.disabled=true;button.classList.add("is-loading")}message("Connecting securely…");try{const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:window.location.origin+"/index.html"}});if(error)throw error}catch(error){message(error.message||"Could not start social sign-in.",true);if(button){button.disabled=false;button.classList.remove("is-loading")}}}
async function submit(event){event.preventDefault();if(!client){message("Add your Supabase Project URL and public key in assets/js/supabase-config.js first.",true);return}
const email=$("email").value.trim(),password=$("password").value,username=$("displayName").value.trim();
if(password.length<8){message("Password must contain at least 8 characters.",true);return}
const button=$("authSubmit");button.disabled=true;button.textContent="Please wait…";
try{
 let result;
 if(mode==="signup"){
  if(!/^[a-zA-Z0-9_]{3,20}$/.test(username))throw new Error("Username must be 3–20 characters: letters, numbers or underscore.");
  result=await client.auth.signUp({email,password,options:{data:{username}}});
 }else result=await client.auth.signInWithPassword({email,password});
 if(result.error)throw result.error;
 const user=result.data.user;
 if(mode==="signup"&&user&&result.data.session){
  await client.from("profiles").upsert({id:user.id,username},{onConflict:"id"});
  const file=$("avatarFile").files[0];
  if(file){if(!file.type.startsWith("image/")||file.size>2*1024*1024)throw new Error("Avatar must be an image smaller than 2 MB.");const path=user.id+"/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const upload=await client.storage.from("player-avatars").upload(path,file,{upsert:true});if(upload.error)throw upload.error;const pub=client.storage.from("player-avatars").getPublicUrl(path).data.publicUrl;const update=await client.from("profiles").update({avatar_url:pub}).eq("id",user.id);if(update.error)throw update.error}
 }
 if(result.data.session){message("You're signed in. Welcome to CHECKMATE.");setTimeout(()=>location.href="index.html",900)}
 else message("Check your email to confirm your account, then sign in.");
}catch(error){message(error.message||"Something went wrong. Please try again.",true)}
finally{button.disabled=false;button.textContent=mode==="signup"?"Create account":"Sign in"}
}
document.addEventListener("DOMContentLoaded",()=>{
 if(!window.supabase){message("Supabase client could not load. Check your internet connection.",true);return}
 if(ready)client=window.supabase.createClient(config.url,config.anonKey);
 $("authForm")?.addEventListener("submit",submit);
 document.querySelectorAll("[data-oauth]").forEach(button=>button.addEventListener("click",()=>oauth(button.dataset.oauth)));
 $("authModeSwitch")?.addEventListener("click",()=>setMode(mode==="signup"?"signin":"signup"));
 $("avatarFile")?.addEventListener("change",()=>{const file=$("avatarFile").files[0];if(file){if(file.size>2*1024*1024){message("Avatar must be smaller than 2 MB.",true);$("avatarFile").value="";return}const preview=$("avatarPreview");preview.src=URL.createObjectURL(file);preview.hidden=false}});
 if(client)client.auth.getSession().then(({data})=>{if(data.session){$("authFormTitle").textContent="You're already signed in";message("Your CHECKMATE session is active.")}});
 setMode("signup");
});
})();