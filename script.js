// После публикации сайта вставь URL своего Cloudflare Worker в SEND_ENDPOINT.
const SEND_ENDPOINT = ""; // Например: https://date-invite-api.ТВОЙ-АККАУНТ.workers.dev

const screens = [...document.querySelectorAll(".screen")];
function showScreen(id){
  screens.forEach(s => s.classList.toggle("active", s.id === id));
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click",()=>showScreen(btn.dataset.go)));

const canvas = document.getElementById("scratch-canvas");
const ctx = canvas.getContext("2d", {willReadFrequently:true});
let drawing=false, last=null, revealed=false;
function setupCanvas(){
  const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(rect.width*dpr); canvas.height=Math.round(rect.height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const g=ctx.createLinearGradient(0,0,rect.width,rect.height);
  g.addColorStop(0,"#e9a9bd");g.addColorStop(1,"#d87999");
  ctx.fillStyle=g;ctx.fillRect(0,0,rect.width,rect.height);
  ctx.fillStyle="#fff8fa";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="700 38px Manrope, sans-serif";ctx.fillText("Сотри меня ❤️",rect.width/2,rect.height/2-10);
  ctx.font="500 13px Manrope, sans-serif";ctx.fillText("здесь спрятано кое-что для тебя",rect.width/2,rect.height/2+34);
  ctx.globalCompositeOperation="destination-out";
}
function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function scratch(e){
  if(!drawing||revealed)return;
  const p=point(e);ctx.globalCompositeOperation="destination-out";ctx.lineWidth=42;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();if(last){ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y)}else{ctx.arc(p.x,p.y,21,0,Math.PI*2)}
  ctx.stroke();last=p;
}
function checkScratch(){
  if(revealed)return;
  const w=canvas.width,h=canvas.height,data=ctx.getImageData(0,0,w,h).data;
  let clear=0,total=0;for(let i=3;i<data.length;i+=4){total++;if(data[i]<80)clear++}
  if(clear/total>.48){revealed=true;canvas.style.transition="opacity .7s";canvas.style.opacity="0";setTimeout(()=>showScreen("reveal-screen"),650)}
}
canvas.addEventListener("pointerdown",e=>{drawing=true;last=null;canvas.setPointerCapture(e.pointerId);scratch(e)});
canvas.addEventListener("pointermove",e=>{scratch(e);if(drawing)checkScratch()});
canvas.addEventListener("pointerup",()=>{drawing=false;last=null;checkScratch()});
canvas.addEventListener("pointercancel",()=>{drawing=false;last=null});
window.addEventListener("resize",()=>{if(document.getElementById("scratch-screen").classList.contains("active")&&!revealed){canvas.style.opacity="1";setupCanvas()}});
setupCanvas();

const answers={invitation:"Да",place:"",date:"",time:"",beard:""};
document.getElementById("yes-date").addEventListener("click",()=>showScreen("place-screen"));

// Кнопка «Нет»: убегает первые 60 секунд
const noBtn=document.getElementById("no-date");
const noHint=document.getElementById("no-hint");
const noStartTime=Date.now();
let noTimerFinished=false;

function finishNoTimer(){
  noTimerFinished=true;
  noBtn.style.transform="none";
  noBtn.textContent="Всё-таки нет";
  noHint.textContent="Теперь можно спокойно отказаться ❤️";
}

setTimeout(finishNoTimer,60000);

noBtn.addEventListener("pointerenter",()=>{
  if(!noTimerFinished) moveNo();
});

noBtn.addEventListener("click",()=>{
  if(noTimerFinished){
    showScreen("decline-screen");
  }else{
    moveNo();
  }
});

function moveNo(){
  if(noTimerFinished)return;

  if(Date.now()-noStartTime>=60000){
    finishNoTimer();
    return;
  }

  const card=noBtn.closest(".card");
  const box=card.getBoundingClientRect();

  const maxX=Math.max(0,Math.min(120,box.width/2-noBtn.offsetWidth/2));
  const maxY=75;

  noBtn.style.transform=`translate(${(Math.random()*2-1)*maxX}px, ${(Math.random()*2-1)*maxY}px)`;
  noHint.textContent="Ой, не так-то просто поймать эту кнопку 🙈";
}

document.querySelectorAll(".choice").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".choice").forEach(b=>b.classList.remove("selected"));
  btn.classList.add("selected");answers.place=btn.dataset.place;document.getElementById("place-next").disabled=false;
}));
document.getElementById("place-next").addEventListener("click",()=>showScreen("date-screen"));
document.getElementById("date-next").addEventListener("click",()=>{
  const date=document.getElementById("date").value,time=document.getElementById("time").value;
  if(!date||!time){alert("Пожалуйста, выбери дату и время ❤️");return}
  const chosen=new Date(date+"T00:00:00");
  const today=new Date();today.setHours(0,0,0,0);
  if(chosen<today){alert("Выбери сегодняшнюю или будущую дату ❤️");return}
  answers.date=date;answers.time=time;showScreen("beard-screen");
});
document.querySelectorAll(".beard-answer").forEach(btn=>btn.addEventListener("click",async()=>{
  answers.beard=btn.dataset.beard;showScreen("done-screen");
  const status=document.getElementById("send-status");
  if(!SEND_ENDPOINT){status.textContent="Ответы показаны на этом экране. Telegram пока не подключён.";return}
  try{
    const response=await fetch(SEND_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(answers)});
    if(!response.ok)throw new Error("send failed");
    status.textContent="Ответы успешно отправлены ❤️";
  }catch(e){status.textContent="Не удалось отправить ответы. Попробуй ещё раз или обсудим ответы лично."}
}));
