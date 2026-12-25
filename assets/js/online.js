(() => {
"use strict";
const cfg=window.CHECKMATE_SUPABASE_CONFIG||{},$=id=>document.getElementById(id);
let db=null,user=null,room=null;
function say(text,error=false){$("onlineMessage").textContent=text;$("onlineMessage").classList.toggle("error",error)}
function code(){const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let out="";for(let i=0;i<6;i++)out+=chars[Math.floor(Math.random()*chars.length)];return out}
async function init(){if(!window.supabase||!cfg.url||!cfg.anonKey){say("Supabase is not configured. Refresh and check the project settings.",true);return}
 db=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data,error}=await db.auth.getSession();if(error){say(error.message,true);return}user=data.session?.user;
 if(!user){location.replace("login.html?next=online.html");return}
 $("createRoom").addEventListener("click",createRoom);$("joinRoom").addEventListener("click",joinRoom);$("copyCode").addEventListener("click",()=>{navigator.clipboard?.writeText($("createdCode").textContent).then(()=>say("Invitation code copied."),()=>say("Copy this code: "+$("createdCode").textContent))});
}
async function createRoom(){const btn=$("createRoom");btn.disabled=true;say("Creating your private room…");try{let created=null;for(let i=0;i<5&&!created;i++){const roomCode=code();const {data,error}=await db.from("online_games").insert({room_code:roomCode,white_player:user.id,fen:"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",pgn:"",status:"waiting",time_seconds:Number($("roomTime").value)}).select().single();if(!error)created=data;else if(!/duplicate|unique/i.test(error.message))throw error}
 if(!created)throw new Error("Could not generate a room code. Try again.");room=created;$("createdCode").textContent=created.room_code;$("createdRoom").hidden=false;$("openRoom").href="game.html?mode=online&room="+encodeURIComponent(created.room_code)+"&color=w";$("openRoom").textContent="Open match ↗";say("Room created. Share the code with your friend.");}
 catch(e){say(e.message||"Could not create a room. Run the online SQL setup first.",true)}finally{btn.disabled=false}}
async function joinRoom(){const btn=$("joinRoom"),roomCode=$("roomCode").value.trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode)){say("Enter a valid 6-character room code.",true);return}btn.disabled=true;say("Joining your friend's room…");try{const {data:found,error}=await db.from("online_games").select("*").eq("room_code",roomCode).eq("status","waiting").maybeSingle();if(error)throw error;if(!found)throw new Error("Room not found, or your friend already started another match.");if(found.white_player===user.id)throw new Error("You created this room. Open it from the invitation card.");if(found.black_player)throw new Error("This room is already full.");const {data:joined,error:joinError}=await db.from("online_games").update({black_player:user.id,status:"active"}).eq("id",found.id).is("black_player",null).eq("status","waiting").select().single();if(joinError)throw joinError;location.href="game.html?mode=online&room="+encodeURIComponent(joined.room_code)+"&color=b";}
 catch(e){say(e.message||"Could not join this room.",true)}finally{btn.disabled=false}}
document.addEventListener("DOMContentLoaded",init);
})();