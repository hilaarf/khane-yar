// خانه‌یار — نسخه آغازین همگام‌شونده با Firebase Firestore
// اطلاعات اتصال Firebase را از تنظیمات پروژه خود در بخش زیر جایگزین کنید.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, onSnapshot, setDoc, serverTimestamp, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyD3UI1ILdZvdXcj4gYQ1fSWuMCzq8wYhwk",
  authDomain: "khaneyar-d77f9.firebaseapp.com",
  projectId: "khaneyar-d77f9",
  storageBucket: "khaneyar-d77f9.firebasestorage.app",
  messagingSenderId: "774897941740",
  appId: "1:774897941740:web:b637ff6f58c1b887a3b9c9",
  measurementId: "G-0LLWCF9WH9"
};

const daily = [
 ["صبح",["تهیه صبحانه","مرتب کردن رخت‌خواب","بردن زباله تر شب قبل به سطل بیرون","مرتب کردن اتاق خواب و بستن در آن","تهویه خانه به مدت ۱۰ تا ۱۵ دقیقه","مرتب کردن مبل‌ها و کوسن‌ها"]],
 ["موقع آشپزی",["آماده کردن مواد اولیه پیش از شروع","ریختن زباله‌ها در کیسه","برگرداندن وسایل به جای خود بعد از استفاده","شستن ظروف در فاصله‌های خالی آشپزی","گذاشتن مواد غذایی فاسدشدنی در یخچال","تمیز کردن گاز و کانتر پس از آشپزی"]],
 ["بعد از ناهار",["شستن همه ظروف (لیوان، بشقاب و قابلمه، سپس سینک)","تمیز کردن و خشک کردن سینک","شستن و پهن کردن دستمال‌های آشپزخانه","خالی و مرتب کردن کانتر و اپن","تمیز کردن میز غذاخوری","جارو کردن خرده‌های غذا از کف آشپزخانه"]],
 ["شب قبل از خواب",["خالی بودن سینک و شسته بودن ظرف‌ها","خالی کردن کتری و قوری در صورت نیاز","شستن و پهن کردن دستمال‌ها","جمع کردن زباله تر و گره زدن کیسه","تعویض کیسه سطل‌ها در صورت نیاز","مرتب کردن پذیرایی و وسایل پراکنده","بررسی بسته بودن شیر آب و گاز","خاموش کردن وسایل برقی غیرضروری","آماده کردن وسایل موردنیاز صبح"]]
];
const weekly = [
 ["شنبه",["جمع کردن بند رختی","جاروبرقی کامل خانه و لبه پنجره‌ها","شستن کتری و سماور"]],
 ["یکشنبه",["تمیز کردن چهارچوب درها","تمیز کردن کلید و پریزها با دستمال مناسب و خشک","تمیز کردن دستگیره‌ها","تمیز کردن آینه‌ها"]],
 ["دوشنبه",["جمع‌وجور کردن اتاق‌ها","تعویض ملحفه و روبالشی","گردگیری میزها و سطوح","مرتب کردن لباس‌ها","شستن لباس‌ها در صورت نیاز"]],
 ["سه‌شنبه",["شستن قوری، قندان، نمکدان و پارچ آب","تمیز کردن مایکروویو","تمیز کردن دستگیره کابینت‌ها"]],
 ["چهارشنبه",["جمع کردن بند رختی","بررسی مواد غذایی یخچال","دور ریختن مواد غذایی خراب","تمیز کردن طبقات و کشوهای کثیف","پاک کردن در و دستگیره یخچال"]],
 ["پنجشنبه",["شستن سرویس بهداشتی و روشویی","تمیز کردن شیرآلات و آینه سرویس","شستن ایرفرایر","شستن لباس‌ها در صورت نیاز","شستن پادری سرویس در صورت نیاز"]],
 ["جمعه",["جبران یک کار عقب‌افتاده در صورت نیاز","استراحت"]]
];
const $=id=>document.getElementById(id);
let db,auth,roomRef,unsubscribe=null,state={daily:{},weekly:{}},room="",person="",tab="daily";
const todayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const fa=n=>new Intl.NumberFormat("fa-IR").format(n);
const weekday=["یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه","شنبه"][new Date().getDay()];
const dateFa=new Intl.DateTimeFormat("fa-IR",{weekday:"long",year:"numeric",month:"long",day:"numeric"}).format(new Date());
function safe(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function setStatus(t){$("status").textContent=t;}
function initFirebase(){
 const app=initializeApp(firebaseConfig);db=getFirestore(app);auth=getAuth(app);
}
function render(){
 const isDaily=tab==="daily", data=isDaily?daily:weekly, key=isDaily?todayKey():weekday;
 let total=0,done=0,html="";
 data.forEach((group,gi)=>{
  html+=`<section class="taskgroup"><h3>${group[0]}</h3>`;
  group[1].forEach((task,ti)=>{
   total++;const id=`${gi}_${ti}`,record=(state[tab]||{})[key]?.[id],checked=!!record;
   if(checked)done++;
   html+=`<div class="task ${checked?"done":""}"><input type="checkbox" id="${tab}_${id}" data-key="${key}" data-id="${id}" ${checked?"checked":""}><label for="${tab}_${id}">${safe(task)}${record?`<span class="meta">انجام‌شده توسط ${safe(record.by||"کاربر")}</span>`:""}</label></div>`;
  });html+="</section>";
 });
 const pct=total?Math.round(done/total*100):0;
 $("progressLabel").textContent=`${fa(done)} از ${fa(total)} کار انجام شده`;
 $("percent").textContent=fa(pct)+"٪";$("bar").style.width=pct+"%";
 $("scope").textContent=isDaily?`وظایف روز ${dateFa}`:`وظایف ${weekday}`;
 $("dailyView").innerHTML=isDaily?html:"";$("weeklyView").innerHTML=isDaily?"":html;
 document.querySelectorAll(".task input").forEach(el=>el.addEventListener("change",toggleTask));
}
async function toggleTask(e){
 const key=e.target.dataset.key,id=e.target.dataset.id;
 const bucket=tab;
 const next={...state};
 next[bucket]={...(next[bucket]||{})};next[bucket][key]={...(next[bucket][key]||{})};
 if(e.target.checked)next[bucket][key][id]={by:person,at:new Date().toISOString()};
 else delete next[bucket][key][id];
 state=next;render();
 try{await setDoc(roomRef,{state,updatedAt:serverTimestamp()},{merge:true});setStatus("تغییرات ذخیره شد و برای نفر دیگر هم همگام می‌شود.");}
 catch(err){setStatus("ذخیره انجام نشد؛ اتصال و قوانین Firebase را بررسی کنید.");}
}
async function enter(){
 room=$("houseCode").value.trim();person=$("personName").value.trim();
 if(room.length<4||!person){setStatus("کد مشترک (حداقل ۴ نویسه) و نام خود را وارد کنید.");return;}
 try{
  initFirebase();$("connection").textContent="در حال اتصال…";
  await signInAnonymously(auth);
  roomRef=doc(db,"households",room);
  // Create the household for the first member, or let exactly one invited member join.
  await runTransaction(db,async tx=>{
   const snap=await tx.get(roomRef);
   if(!snap.exists()){
    tx.set(roomRef,{members:[auth.currentUser.uid],state:{daily:{},weekly:{}},createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
   } else {
    const members=snap.data().members||[];
    if(members.includes(auth.currentUser.uid)) return;
    if(members.length>=2) throw new Error("این خانه دو عضو دارد و ظرفیت آن تکمیل شده است.");
    tx.update(roomRef,{members:[...members,auth.currentUser.uid],updatedAt:serverTimestamp()});
   }
  });
  if(unsubscribe)unsubscribe();
  unsubscribe=onSnapshot(roomRef,snap=>{
   state=snap.exists()?(snap.data().state||{daily:{},weekly:{}}):{daily:{},weekly:{}};
   render();$("syncText").textContent="متصل؛ تغییرات به‌صورت زنده دریافت می‌شوند.";
   $("connection").textContent="متصل";
  },err=>{setStatus("خطای دسترسی: قوانین Firestore را بررسی کنید.");});
  $("setup").classList.add("hidden");$("app").classList.remove("hidden");
  $("hello").textContent=`سلام ${person} 🌷`;$("today").textContent=dateFa;
  localStorage.setItem("khaneYarRoom",room);localStorage.setItem("khaneYarPerson",person);
  tab="daily";selectTab();
 }catch(err){$("connection").textContent="بدون اتصال";setStatus(err.message||"اتصال برقرار نشد.");}
}
function selectTab(){
 document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
 $("dailyView").classList.toggle("hidden",tab!=="daily");$("weeklyView").classList.toggle("hidden",tab!=="weekly");render();
}
$("join").addEventListener("click",enter);
$("forget").addEventListener("click",()=>{localStorage.removeItem("khaneYarRoom");localStorage.removeItem("khaneYarPerson");location.reload();});
$("changeUser").addEventListener("click",()=>{if(unsubscribe)unsubscribe();$("app").classList.add("hidden");$("setup").classList.remove("hidden");});
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{tab=b.dataset.tab;selectTab();}));
$("today").textContent=dateFa;
const savedRoom=localStorage.getItem("khaneYarRoom"),savedPerson=localStorage.getItem("khaneYarPerson");
if(savedRoom&&savedPerson){$("houseCode").value=savedRoom;$("personName").value=savedPerson;}
