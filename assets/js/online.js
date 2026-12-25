(() => {
"use strict";
const cfg=window.CHECKMATE_SUPABASE_CONFIG||{},$=id=>document.getElementById(id);
let db=null,user=null,roomChannel=null,randomPollTimer=null;
const START_FEN="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
function say(message,error=false){$("onlineMessage").textContent=message;$("onlineMessage").classList.toggle("error",error)}
function code(){const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let out="";for(let i=0;i<6;i++)out+=chars[Math.floor(Math.random()*chars.length)];return out}
function openMatch(row,color){location.href="game.html?mode=online&room="+encodeURIComponent(row.room_code)+"&color="+color}
function watchRoom(row,color){if(roomChannel)db.removeChannel(roomChannel);roomChannel=db.channel("lobby-room-"+row.id).on("postgres_changes",{event:"UPDATE",schema:"public",table:"online_games",filter:"id=eq."+row.id},payload=>{const next=payload.new;if(next.black_player&&next.status==="active")openMatch(next,color)}).subscribe();if(row.black_player&&row.status==="active")openMatch(row,color)}
async function init(){
 if(!window.supabase||!cfg.url||!cfg.anonKey){say("Supabase is not configured. Refresh and check the project settings.",true);return}
 db=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data,error}=await db.auth.getSession();if(error){say(error.message,true);return}user=data.session?.user;
 if(!user){location.replace("login.html?next=online.html");return}
 $("createRoom").addEventListener("click",createRoom);$("joinRoom").addEventListener("click",joinRoom);$("randomMatch").addEventListener("click",findRandom);
 $("copyCode").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("createdCode").textContent);say("Invitation code copied.")}catch(e){say("Copy this code: "+$("createdCode").textContent)}});
}
async function createRoom(){
 const btn=$("createRoom");btn.disabled=true;say("Creating your private room…");
 try{let created=null;for(let i=0;i<5&&!created;i++){const roomCode=code();const {data,error}=await db.from("online_games").insert({room_code:roomCode,white_player:user.id,fen:START_FEN,pgn:"",status:"waiting",time_seconds:Number($("roomTime").value),white_time_ms:Number($("roomTime").value)*1000,black_time_ms:Number($("roomTime").value)*1000,increment_seconds:0}).select().single();if(!error)created=data;else if(!/duplicate|unique/i.test(error.message))throw error}
 if(!created)throw new Error("Could not generate a room code. Try again.");
 $("createdCode").textContent=created.room_code;$("createdRoom").hidden=false;$("openRoom").href="game.html?mode=online&room="+encodeURIComponent(created.room_code)+"&color=w";say("Room created. Share the code; the match will open automatically when your friend joins.");watchRoom(created,"w");
 }catch(e){say(e.message||"Could not create a room. Run the updated online SQL setup first.",true)}finally{btn.disabled=false}
}
async function joinRoom(){
 const btn=$("joinRoom"),roomCode=$("roomCode").value.trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode)){say("Enter a valid 6-character room code.",true);return}
 btn.disabled=true;say("Joining your friend's room…");
 try{const {data:found,error}=await db.from("online_games").select("*").eq("room_code",roomCode).eq("status","waiting").maybeSingle();if(error)throw error;if(!found)throw new Error("Room not found, or the match is already full.");if(found.white_player===user.id)throw new Error("You created this room. Open your match.");if(found.black_player)throw new Error("This room is already full.");
 const {data:joined,error:joinError}=await db.from("online_games").update({black_player:user.id,status:"active",updated_at:new Date().toISOString()}).eq("id",found.id).is("black_player",null).eq("status","waiting").select().maybeSingle();if(joinError)throw joinError;if(!joined)throw new Error("Someone joined this room first. Try again.");openMatch(joined,"b");
 }catch(e){say(e.message||"Could not join this room.",true)}finally{btn.disabled=false}
}
async function findRandom(){
 const btn=$("randomMatch");btn.disabled=true;say("Finding an opponent…");
 try{
  for(let attempt=0;attempt<3;attempt++){
   const {data:candidates,error}=await db.from("online_games").select("*").eq("status","waiting").is("black_player",null).neq("white_player",user.id).order("created_at",{ascending:true}).limit(5);
   if(error)throw error;
   if(candidates&&candidates.length){for(const candidate of candidates){const {data:joined,error:joinError}=await db.from("online_games").update({black_player:user.id,status:"active",updated_at:new Date().toISOString()}).eq("id",candidate.id).is("black_player",null).eq("status","waiting").select().maybeSingle();if(joinError)throw joinError;if(joined){if(randomPollTimer)clearInterval(randomPollTimer);openMatch(joined,"b");return}}}
  }
  let created=null;for(let i=0;i<5&&!created;i++){const {data,error}=await db.from("online_games").insert({room_code:code(),white_player:user.id,fen:START_FEN,pgn:"",status:"waiting",time_seconds:Number($("roomTime").value),white_time_ms:Number($("roomTime").value)*1000,black_time_ms:Number($("roomTime").value)*1000,increment_seconds:0}).select().single();if(!error)created=data;else if(!/duplicate|unique/i.test(error.message))throw error}
  if(!created)throw new Error("Could not enter matchmaking. Try again.");
  $("createdCode").textContent=created.room_code;$("createdRoom").hidden=false;$("openRoom").href="game.html?mode=online&room="+encodeURIComponent(created.room_code)+"&color=w";say("You're in the queue. Keep this page open; your match will start automatically.");watchRoom(created,"w");if(randomPollTimer)clearInterval(randomPollTimer);randomPollTimer=window.setInterval(async()=>{try{const {data:waiting,error}=await db.from("online_games").select("*").eq("status","waiting").is("black_player",null).order("created_at",{ascending:true}).limit(10);if(error)return;for(const candidate of waiting||[]){const candidateIsOlder=Date.parse(candidate.created_at)<Date.parse(created.created_at)||(Date.parse(candidate.created_at)===Date.parse(created.created_at)&&candidate.id<created.id);if(!candidateIsOlder)continue;const {data:joined}=await db.from("online_games").update({black_player:user.id,status:"active",updated_at:new Date().toISOString()}).eq("id",candidate.id).is("black_player",null).eq("status","waiting").select().maybeSingle();if(joined){clearInterval(randomPollTimer);openMatch(joined,"b");return}}}catch(e){}},3000);
 }catch(e){say(e.message||"Random matchmaking failed. Check the online SQL setup.",true)}finally{btn.disabled=false}
}
document.addEventListener("DOMContentLoaded",init);
})();