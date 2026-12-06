/* ميزان — v1.0.0 */
'use strict';
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const LS=(k,v)=>v===undefined?JSON.parse(localStorage.getItem(k)||'null'):localStorage.setItem(k,JSON.stringify(v));
const AR_D='٠١٢٣٤٥٦٧٨٩';
const arNum=n=>String(n).replace(/\d/g,d=>AR_D[d]);
const LVLS=[{n:1,name:'مبتدئ',ic:'🌱'},{n:2,name:'متوسط',ic:'📈'},{n:3,name:'متقدم',ic:'🏆'}];
const PASS=60;

function show(v){
  $$('.view').forEach(e=>e.classList.remove('active'));
  $('#view-'+v).classList.add('active');
  window.scrollTo(0,0);
}
const topicCache={};
async function getTopic(t){
  if(!topicCache[t])topicCache[t]=await (await fetch('data/topic'+t+'.json')).json();
  return topicCache[t];
}
const bestKey=(t,l)=>'mizan_best_'+t+'_'+l;
const getBest=(t,l)=>LS(bestKey(t,l))||0;
const lvlUnlocked=(t,l)=>l===1||getBest(t,l-1)>=PASS;

/* الرئيسية */
async function buildHome(){
  const topics=await (await fetch('data/topics.json')).json();
  $('#topicList').innerHTML=topics.map(t=>{
    let best=0;for(const l of[1,2,3])best=Math.max(best,getBest(t.t,l));
    return '<div class="topic-item" data-t="'+t.t+'">'+
      '<div class="topic-num">'+arNum(t.t)+'</div>'+
      '<div class="topic-name">'+t.name+'</div>'+
      '<div class="topic-meta">'+arNum(t.count)+' سؤالًا'+(best?'<div class="topic-best">أفضل نتيجة '+arNum(best)+'٪</div>':'')+'</div></div>';
  }).join('');
  $$('#topicList .topic-item').forEach(el=>el.onclick=()=>openLevels(+el.dataset.t));
  const mb=LS('mizan_mock_best');
  $('#mockBest').textContent=mb?('أفضل نتيجة تجريبية: '+arNum(mb)+'٪'):'';
}
async function openLevels(t){
  const topic=await getTopic(t);
  $('#lvlTopicName').textContent=topic.name;
  $('#levelList').innerHTML=LVLS.map(l=>{
    const count=topic.questions.filter(q=>q.lvl===l.n).length;
    const un=lvlUnlocked(t,l.n);
    const best=getBest(t,l.n);
    return '<div class="level-item'+(un?'':' locked')+'" data-l="'+l.n+'" data-un="'+(un?1:0)+'">'+
      '<span class="level-ic">'+(un?l.ic:'🔒')+'</span>'+
      '<span class="level-nm">'+l.name+'</span>'+
      '<span class="level-info">'+arNum(count)+' أسئلة'+(best?' — '+arNum(best)+'٪':'')+
      (un?'':'<br>اجتز المستوى السابق بـ'+arNum(PASS)+'٪')+'</span></div>';
  }).join('');
  $$('#levelList .level-item').forEach(el=>el.onclick=()=>{
    if(el.dataset.un!=='1')return;
    startQuiz(t,+el.dataset.l);
  });
  show('levels');
}
$('#lvlBack').onclick=()=>show('home');

/* الاختبار */
let quiz=null,timerInt=null;
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
async function startQuiz(t,lvl){
  const topic=await getTopic(t);
  begin(topic.questions.filter(q=>q.lvl===lvl),{t,lvl,timed:false});
}
async function startMock(){
  const topics=await (await fetch('data/topics.json')).json();
  let all=[];
  for(const t of topics)all=all.concat((await getTopic(t.t)).questions);
  begin(shuffle(all).slice(0,20),{mock:true,timed:true,secs:20*60});
}
function begin(qs,cfg){
  clearInterval(timerInt);
  quiz={qs:shuffle(qs),i:0,ok:0,answers:[],cfg};
  if(cfg.timed){
    quiz.left=cfg.secs;
    $('#quizTimer').style.display='';
    const upd=()=>{
      const m=Math.floor(quiz.left/60),s=quiz.left%60;
      $('#quizTimer').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
      if(quiz.left--<=0){clearInterval(timerInt);finish();}
    };
    upd();timerInt=setInterval(upd,1000);
  }else $('#quizTimer').style.display='none';
  show('quiz');
  renderQ();
}
function renderQ(){
  const q=quiz.qs[quiz.i];
  $('#quizProg').textContent='سؤال '+arNum(quiz.i+1)+' من '+arNum(quiz.qs.length);
  $('#quizBarFill').style.width=(100*quiz.i/quiz.qs.length)+'%';
  $('#qText').textContent=q.q;
  $('#qExp').style.display='none';$('#qNext').style.display='none';
  const order=shuffle(q.o.map((t,ix)=>({t,ix})));
  $('#qOpts').innerHTML=order.map(o=>'<button class="opt" data-ix="'+o.ix+'">'+o.t+'</button>').join('');
  $$('#qOpts .opt').forEach(b=>b.onclick=()=>answer(+b.dataset.ix,q));
}
function answer(ix,q){
  const right=ix===q.a;
  if(right)quiz.ok++;
  quiz.answers.push({q,yours:ix,right});
  $$('#qOpts .opt').forEach(b=>{
    const oi=+b.dataset.ix;b.disabled=true;
    if(oi===q.a)b.classList.add('correct');
    else if(oi===ix)b.classList.add('wrong');
    else b.classList.add('dim');
  });
  $('#qExp').innerHTML='<b>'+(right?'أحسنت، إجابة صحيحة.':'الإجابة الصحيحة: '+q.o[q.a])+'</b><br>'+q.exp;
  $('#qExp').style.display='';
  const last=quiz.i===quiz.qs.length-1;
  $('#qNext').textContent=last?'عرض النتيجة':'التالي';
  $('#qNext').style.display='';
}
$('#qNext').onclick=()=>{
  if(quiz.i<quiz.qs.length-1){quiz.i++;renderQ();}
  else finish();
};
function finish(){
  clearInterval(timerInt);
  const total=quiz.qs.length,ok=quiz.ok;
  const pct=Math.round(100*ok/total);
  if(quiz.cfg.mock){
    if(pct>(LS('mizan_mock_best')||0))LS('mizan_mock_best',pct);
  }else{
    const k=bestKey(quiz.cfg.t,quiz.cfg.lvl);
    if(pct>(LS(k)||0))LS(k,pct);
  }
  $('#resScore').textContent=arNum(pct)+'٪';
  $('#resMsg').textContent=pct>=85?'ممتاز! مستوى محترف 🏆':pct>=60?'جيد جدًا، اجتزت المستوى ✅':pct>=40?'قريب — راجع الأخطاء وأعد المحاولة 💪':'تحتاج مراجعة الموضوع ثم أعد الاختبار 📚';
  $('#resDetail').textContent='أجبت صحيحًا على '+arNum(ok)+' من '+arNum(total)+(quiz.cfg.timed?' (اختبار بمؤقت)':'');
  $('#reviewList').innerHTML='';
  show('result');
}
$('#resReview').onclick=()=>{
  const wrong=quiz.answers.filter(a=>!a.right);
  $('#reviewList').innerHTML=wrong.length?wrong.map(a=>
    '<div class="review-item"><div class="rq">'+a.q.q+'</div>'+
    '<div class="ry">إجابتك: '+a.q.o[a.yours]+'</div>'+
    '<div class="ra">الصحيح: '+a.q.o[a.q.a]+'</div>'+
    '<div class="re">'+a.q.exp+'</div></div>').join('')
    :'<div class="review-item"><div class="rq">لا أخطاء — أداء كامل 🎉</div></div>';
  $('#reviewList').scrollIntoView({behavior:'smooth'});
};
$('#resRetry').onclick=()=>{
  if(quiz.cfg.mock)startMock();else startQuiz(quiz.cfg.t,quiz.cfg.lvl);
};
$('#resHome').onclick=()=>{buildHome();show('home');};
$('#mockBtn').onclick=startMock;


/* ---------- v2: شرح وملخصات ---------- */
const noteCache={};
async function getNote(t){
  if(!noteCache[t])noteCache[t]=await (await fetch('data/note'+t+'.json')).json();
  return noteCache[t];
}
let noteTopic=0;
async function buildNotes(){
  const topics=await (await fetch('data/topics.json')).json();
  $('#notesTopicList').innerHTML=topics.map(t=>
    '<div class="topic-item" data-t="'+t.t+'">'+
    '<div class="topic-num">'+arNum(t.t)+'</div>'+
    '<div class="topic-name">'+t.name+'</div>'+
    '<div class="topic-meta">شرح + ملخص</div></div>').join('');
  $$('#notesTopicList .topic-item').forEach(el=>el.onclick=()=>openNote(+el.dataset.t));
}
async function openNote(t){
  const n=await getNote(t);
  noteTopic=t;
  $('#noteTitle').textContent=n.name;
  $('#noteLesson').innerHTML=n.lesson.map(s=>
    '<div class="card note-sec"><div class="note-h">'+s.h+'</div>'+
    s.body.split('\n').map(p=>'<p class="note-p">'+p+'</p>').join('')+'</div>').join('');
  $('#noteSummary').innerHTML='<div class="note-h">ملخص سريع للمراجعة</div><ul class="note-ul">'+
    n.summary.map(p=>'<li>'+p+'</li>').join('')+'</ul>';
  $('#tabLesson').classList.add('active');$('#tabSummary').classList.remove('active');
  $('#noteLesson').style.display='';$('#noteSummary').style.display='none';
  $('#notesTopicsWrap').style.display='none';
  $('#notesReaderWrap').style.display='';
  window.scrollTo(0,0);
}
$('#tabLesson').onclick=()=>{$('#tabLesson').classList.add('active');$('#tabSummary').classList.remove('active');$('#noteLesson').style.display='';$('#noteSummary').style.display='none'};
$('#tabSummary').onclick=()=>{$('#tabSummary').classList.add('active');$('#tabLesson').classList.remove('active');$('#noteSummary').style.display='';$('#noteLesson').style.display='none'};
$('#noteBack').onclick=()=>{$('#notesReaderWrap').style.display='none';$('#notesTopicsWrap').style.display=''};
$('#notesBack').onclick=()=>show('home');
$('#noteQuizBtn').onclick=()=>openLevels(noteTopic);
$('#goNotes').onclick=()=>{buildNotes();show('notes')};

/* ---------- v2: قاموس المحاسب ---------- */
let dictData=null;
async function buildDict(){
  if(!dictData)dictData=await (await fetch('data/dict.json')).json();
  renderDict('');
}
function renderDict(q){
  q=(q||'').trim().toLowerCase();
  const items=q?dictData.filter(t=>t.ar.includes(q)||t.en.toLowerCase().includes(q)):dictData;
  $('#dictList').innerHTML=items.length?items.map(t=>
    '<div class="card dict-item"><div class="dict-ar">'+t.ar+'</div>'+
    '<div class="dict-en" dir="ltr">'+t.en+'</div>'+
    '<div class="dict-d">'+t.d+'</div></div>').join('')
    :'<div class="muted" style="text-align:center;padding:20px">لا نتائج — جرب كلمة أخرى</div>';
}
let dictT=null;
$('#dictSearch').addEventListener('input',e=>{clearTimeout(dictT);dictT=setTimeout(()=>renderDict(e.target.value),150)});
$('#dictBack').onclick=()=>show('home');
$('#goDict').onclick=()=>{buildDict();show('dict')};

/* ---------- v2: الدخول (ضيف / إيميل + كود) ---------- */
const EJS={service:'service_aqdnw6r',template:'template_g4q83wg',key:'q8jlIOnxKBtcpnLpb'};
const getUser=()=>LS('mizan_user');
function setUser(u){LS('mizan_user',u);renderUserChip()}
function renderUserChip(){
  const u=getUser();
  const c=$('#userChip');
  if(!u){c.style.display='none';return}
  c.style.display='';
  c.textContent=u.guest?'👤 ضيف':'👤 '+u.email;
}
$('#userChip').onclick=()=>{
  if(confirm('تسجيل الخروج؟ (تقدمك محفوظ على هذا الجهاز)')){localStorage.removeItem('mizan_user');location.reload()}
};
function sha256(str){
  return crypto.subtle.digest('SHA-256',new TextEncoder().encode('mizan:'+str)).then(b=>
    [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''));
}
function newCode(){return String(Math.floor(100000+Math.random()*900000))}
async function sendOtp(email){
  const code=newCode();
  const hash=await sha256(email.toLowerCase()+':'+code);
  LS('mizan_otp',{hash,exp:Date.now()+10*60*1000,tries:0});
  const r=await fetch('https://api.emailjs.com/api/v1.0/email/send',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({service_id:EJS.service,template_id:EJS.template,user_id:EJS.key,
      template_params:{to_email:email,passcode:code,name:email.split('@')[0]}})
  });
  if(!r.ok)throw new Error('send');
}
$('#authGuest').onclick=()=>{setUser({guest:true});buildHome();show('home')};
async function doSend(){
  const email=$('#authEmail').value.trim();
  const err=$('#authErr1');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){err.textContent='اكتب بريدًا إلكترونيًا صحيحًا';return}
  err.textContent='';
  const b=$('#authSend');b.disabled=true;b.textContent='جاري الإرسال...';
  try{
    await sendOtp(email);
    $('#authEmailEcho').textContent=email;
    $('#authStep1').style.display='none';$('#authStep2').style.display='';
  }catch(e){err.textContent='تعذر إرسال الكود — تحقق من الاتصال وحاول مرة أخرى'}
  b.disabled=false;b.textContent='إرسال كود التحقق';
}
$('#authSend').onclick=doSend;
$('#authResend').onclick=()=>{$('#authStep2').style.display='none';$('#authStep1').style.display='';doSend()};
$('#authVerify').onclick=async()=>{
  const code=$('#authCode').value.trim();
  const email=$('#authEmail').value.trim();
  const err=$('#authErr2');err.textContent='';
  const rec=LS('mizan_otp');
  if(!rec||Date.now()>rec.exp){err.textContent='الكود انتهت صلاحيته — أعد الإرسال';return}
  if(rec.tries>=5){err.textContent='محاولات كثيرة — أعد إرسال كود جديد';return}
  if(code.length!==6){err.textContent='الكود ٦ أرقام';return}
  const hash=await sha256(email.toLowerCase()+':'+code);
  if(hash!==rec.hash){rec.tries++;LS('mizan_otp',rec);err.textContent='الكود غير صحيح — تحقق وحاول مجددًا';return}
  localStorage.removeItem('mizan_otp');
  setUser({email});
  buildHome();show('home');
};

/* ---------- بدء ---------- */
(function(){
  const u=getUser();
  if(u){renderUserChip();buildHome();show('home')}
  else show('auth');
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
