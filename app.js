/* ميزان — v2.1.0 bilingual AR/EN + support */
'use strict';
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const LS=(k,v)=>v===undefined?JSON.parse(localStorage.getItem(k)||'null'):localStorage.setItem(k,JSON.stringify(v));

/* ---------- اللغة ---------- */
let LANG=(function(){try{var q=new URLSearchParams(location.search).get('lang');if(q==='en'||q==='ar')return q;if(window.__FORCE_LANG)return window.__FORCE_LANG;if(/\/en(\/|$)/.test(location.pathname))return 'en'}catch(e){}return LS('mizan_lang')||'ar'})();
function langURL(){try{var p=location.pathname,np;if(LANG==='en'){np=/\/en(\/|$)/.test(p)?p:(p.replace(/index\.html$/,'').replace(/\/?$/,'/'))+'en/'}else{np=p.replace(/\/en(\/index\.html)?$/,'')||'/'}history.replaceState(null,'',np+location.search)}catch(e){}}
const T=(ar,en)=>LANG==='ar'?ar:en;
const pick=(o,k)=>(LANG==='en'&&o[k+'e'])?o[k+'e']:o[k];
const AR_D='٠١٢٣٤٥٦٧٨٩';
const num=n=>LANG==='ar'?String(n).replace(/\d/g,d=>AR_D[d]):String(n);
const PCT=()=>T('٪','%');
const LVLS=[{n:1,name:'مبتدئ',namee:'Beginner',ic:'🌱'},{n:2,name:'متوسط',namee:'Intermediate',ic:'📈'},{n:3,name:'متقدم',namee:'Advanced',ic:'🏆'}];
const PASS=60;

function show(v){
  $$('.view').forEach(e=>e.classList.remove('active'));
  $('#view-'+v).classList.add('active');
  window.scrollTo(0,0);
}
let topicCache={};
async function getTopic(t){
  if(!topicCache[t])topicCache[t]=await (await fetch('data/topic'+t+'.json')).json();
  return topicCache[t];
}
const bestKey=(t,l)=>'mizan_best_'+t+'_'+l;
const getBest=(t,l)=>LS(bestKey(t,l))||0;
const lvlUnlocked=(t,l)=>l===1||getBest(t,l-1)>=PASS;

/* ---------- الرئيسية ---------- */
async function buildHome(){
  const topics=await (await fetch('data/topics.json')).json();
  $('#topicList').innerHTML=topics.map(t=>{
    let best=0;for(const l of[1,2,3])best=Math.max(best,getBest(t.t,l));
    return '<div class="topic-item" data-t="'+t.t+'">'+
      '<div class="topic-num">'+num(t.t)+'</div>'+
      '<div class="topic-name">'+pick(t,'name')+'</div>'+
      '<div class="topic-meta">'+num(t.count)+T(' سؤالًا',' questions')+(best?'<div class="topic-best">'+T('أفضل نتيجة ','Best score ')+num(best)+PCT()+'</div>':'')+'</div></div>';
  }).join('');
  $$('#topicList .topic-item').forEach(el=>el.onclick=()=>openLevels(+el.dataset.t));
  const mb=LS('mizan_mock_best');
  $('#mockBest').textContent=mb?(T('أفضل نتيجة تجريبية: ','Best mock score: ')+num(mb)+PCT()):'';
}
async function openLevels(t){
  const topic=await getTopic(t);
  $('#lvlTopicName').textContent=pick(topic,'name');
  $('#levelList').innerHTML=LVLS.map(l=>{
    const count=topic.questions.filter(q=>q.lvl===l.n).length;
    const un=lvlUnlocked(t,l.n);
    const best=getBest(t,l.n);
    return '<div class="level-item'+(un?'':' locked')+'" data-l="'+l.n+'" data-un="'+(un?1:0)+'">'+
      '<span class="level-ic">'+(un?l.ic:'🔒')+'</span>'+
      '<span class="level-nm">'+T(l.name,l.namee)+'</span>'+
      '<span class="level-info">'+num(count)+T(' أسئلة',' questions')+(best?' — '+num(best)+PCT():'')+
      (un?'':'<br>'+T('اجتز المستوى السابق بـ','Pass the previous level with ')+num(PASS)+PCT())+'</span></div>';
  }).join('');
  $$('#levelList .level-item').forEach(el=>el.onclick=()=>{
    if(el.dataset.un!=='1')return;
    startQuiz(t,+el.dataset.l);
  });
  show('levels');
}
$('#lvlBack').onclick=()=>show('home');

/* ---------- الاختبار ---------- */
let quiz=null,timerInt=null;
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const optsOf=q=>(LANG==='en'&&q.oe)?q.oe:q.o;
async function startQuiz(t,lvl){
  const topic=await getTopic(t);
  begin(topic.questions.filter(q=>q.lvl===lvl),{t,lvl,timed:false,title:pick(topic,'name')+' · '+T('مستوى ','Level ')+num(lvl)});
}
async function startMock(){
  const topics=await (await fetch('data/topics.json')).json();
  let all=[];
  for(const t of topics)all=all.concat((await getTopic(t.t)).questions);
  begin(shuffle(all).slice(0,20),{mock:true,timed:true,secs:20*60,title:T('اختبار تجريبي شامل','Full mock exam')});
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
  $('#quizProg').textContent=T('سؤال ','Question ')+num(quiz.i+1)+T(' من ',' of ')+num(quiz.qs.length);
  $('#quizBarFill').style.width=(100*quiz.i/quiz.qs.length)+'%';
  $('#qText').textContent=pick(q,'q');
  $('#qExp').style.display='none';$('#qNext').style.display='none';
  const order=shuffle(optsOf(q).map((t,ix)=>({t,ix})));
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
  $('#qExp').innerHTML='<b>'+(right?T('أحسنت، إجابة صحيحة.','Well done, correct answer.'):T('الإجابة الصحيحة: ','The correct answer: ')+optsOf(q)[q.a])+'</b><br>'+pick(q,'exp');
  $('#qExp').style.display='';
  const last=quiz.i===quiz.qs.length-1;
  $('#qNext').textContent=last?T('عرض النتيجة','Show result'):T('التالي','Next');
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
  if(quiz.cfg.quick){
    const qk='mizan_quick_best_'+quiz.cfg.lvl;
    if(pct>(LS(qk)||0))LS(qk,pct);
  }else if(quiz.cfg.mock){
    if(pct>(LS('mizan_mock_best')||0))LS('mizan_mock_best',pct);
  }else{
    const k=bestKey(quiz.cfg.t,quiz.cfg.lvl);
    if(pct>(LS(k)||0))LS(k,pct);
  }
  $('#resScore').textContent=num(pct)+PCT();
  $('#resMsg').textContent=pct>=85?T('ممتاز! مستوى محترف 🏆','Excellent! Professional level 🏆'):pct>=60?T('جيد جدًا، اجتزت المستوى ✅','Very good, you passed the level ✅'):pct>=40?T('قريب — راجع الأخطاء وأعد المحاولة 💪','Close — review the mistakes and try again 💪'):T('تحتاج مراجعة الموضوع ثم أعد الاختبار 📚','Review the topic, then retake the quiz 📚');
  $('#resDetail').textContent=T('أجبت صحيحًا على ','You answered correctly ')+num(ok)+T(' من ',' of ')+num(total)+(quiz.cfg.timed?T(' (اختبار بمؤقت)',' (timed exam)'):'');
  $('#reviewList').innerHTML='';
  window.__mzCert={exam:(quiz.cfg.title||T('اختبار ميزان','Mizan quiz')),score:pct,pct:pct,detail:num(ok)+' / '+num(total),ts:Date.now(),id:'',saved:false};
  show('result');
  renderCertCard();
}
$('#resReview').onclick=()=>{
  const wrong=quiz.answers.filter(a=>!a.right);
  $('#reviewList').innerHTML=wrong.length?wrong.map(a=>{
    const opts=optsOf(a.q);
    return '<div class="review-item"><div class="rq">'+pick(a.q,'q')+'</div>'+
    '<div class="ry">'+T('إجابتك: ','Your answer: ')+opts[a.yours]+'</div>'+
    '<div class="ra">'+T('الصحيح: ','Correct: ')+opts[a.q.a]+'</div>'+
    '<div class="re">'+pick(a.q,'exp')+'</div></div>';}).join('')
    :'<div class="review-item"><div class="rq">'+T('لا أخطاء — أداء كامل 🎉','No mistakes — perfect score 🎉')+'</div></div>';
  $('#reviewList').scrollIntoView({behavior:'smooth'});
};
$('#resRetry').onclick=()=>{
  if(quiz.cfg.quick)startQuick(quiz.cfg.lvl);else if(quiz.cfg.mock)startMock();else startQuiz(quiz.cfg.t,quiz.cfg.lvl);
};
$('#resHome').onclick=()=>{buildHome();show('home');};
$('#mockBtn').onclick=startMock;

/* ---------- شرح وملخصات ---------- */
let noteCache={};
async function getNote(t){
  if(!noteCache[t])noteCache[t]=await (await fetch('data/note'+t+'.json')).json();
  return noteCache[t];
}
let noteTopic=0;
async function buildNotes(){
  const topics=await (await fetch('data/topics.json')).json();
  $('#notesTopicList').innerHTML=topics.map(t=>
    '<div class="topic-item" data-t="'+t.t+'">'+
    '<div class="topic-num">'+num(t.t)+'</div>'+
    '<div class="topic-name">'+pick(t,'name')+'</div>'+
    '<div class="topic-meta">'+T('شرح + ملخص','Lesson + summary')+'</div></div>').join('');
  $$('#notesTopicList .topic-item').forEach(el=>el.onclick=()=>openNote(+el.dataset.t));
}
async function openNote(t){
  const n=await getNote(t);
  noteTopic=t;
  $('#noteTitle').textContent=pick(n,'name');
  $('#noteLesson').innerHTML=pick(n,'lesson').map(s=>
    '<div class="card note-sec"><div class="note-h">'+s.h+'</div>'+
    s.body.split('\n').map(p=>'<p class="note-p">'+p+'</p>').join('')+'</div>').join('');
  $('#noteSummary').innerHTML='<div class="note-h">'+T('ملخص سريع للمراجعة','Quick review summary')+'</div><ul class="note-ul">'+
    pick(n,'summary').map(p=>'<li>'+p+'</li>').join('')+'</ul>';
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

/* ---------- قاموس المحاسب ---------- */
let dictData=null;
async function buildDict(){
  if(!dictData)dictData=await (await fetch('data/dict.json')).json();
  renderDict('');
}
function renderDict(q){
  q=(q||'').trim().toLowerCase();
  const items=q?dictData.filter(t=>t.ar.includes(q)||t.en.toLowerCase().includes(q)):dictData;
  $('#dictList').innerHTML=items.length?items.map(t=>
    '<div class="card dict-item"><div class="dict-ar">'+(LANG==='ar'?t.ar:t.en)+'</div>'+
    '<div class="dict-en" dir="ltr">'+(LANG==='ar'?t.en:t.ar)+'</div>'+
    '<div class="dict-d">'+pick(t,'d')+'</div></div>').join('')
    :'<div class="muted" style="text-align:center;padding:20px">'+T('لا نتائج — جرب كلمة أخرى','No results — try another word')+'</div>';
}
let dictT=null;
$('#dictSearch').addEventListener('input',e=>{clearTimeout(dictT);dictT=setTimeout(()=>renderDict(e.target.value),150)});
$('#dictBack').onclick=()=>show('home');
$('#goDict').onclick=()=>{buildDict();show('dict')};

/* ---------- دعم التطبيق ---------- */
const BANK=[
 {l:()=>T('الاسم','Name'),v:'السيد ابراهيم السيد اسماعيل',ve:'Elsayed Ibrahim Elsayed Ismail',ar:true},
 {l:()=>T('البنك','Bank'),v:'مصرف الراجحي',ve:'Al Rajhi Bank',ar:true},
 {l:()=>T('رقم الحساب','Account No.'),v:'077010010006080450838'},
 {l:()=>T('الآيبان (IBAN)','IBAN'),v:'SA62 8000 0856 6080 1045 0838'},
 {l:()=>T('سويفت (SWIFT)','SWIFT'),v:'RJHISARI'},
];
function buildSupport(){
  $('#supportBody').innerHTML=
   '<div class="card sup-card">'+
    '<div class="sup-ic">⭐</div>'+
    '<div class="sup-title">'+T('التطبيق مجاني وسيظل مجانيًا','The app is free and will stay free')+'</div>'+
    '<p class="sup-text">'+T('ميزان تطبيق مجاني للجميع. إذا أعجبك وتحب تدعمنا، دعمك تطوعي تمامًا وليس إلزاميًا — وهو ما يساعدنا على الاستمرار في تطوير التطبيق بشكل دائم وإضافة مواضيع واختبارات جديدة.','Mizan is free for everyone. If you like it and wish to support us, your support is completely voluntary, never required — it helps us keep developing the app permanently and add new topics and quizzes.')+'</p>'+
    '<p class="sup-text muted">'+T('جزاك الله خيرًا على دعمك ونشرك للتطبيق 🌹','Thank you for your support and for sharing the app 🌹')+'</p>'+
   '</div>'+
   '<div class="card bank-card">'+
    '<div class="bank-h">'+T('🏦 التحويل البنكي','🏦 Bank transfer')+'</div>'+
    BANK.map((r,i)=>{
      const val=(r.ar&&LANG==='en'&&r.ve)?r.ve:r.v;
      const copyV=(r.ar&&LANG==='en'&&r.ve)?r.ve:r.v;
      return '<div class="bank-row"><span class="bank-lbl">'+r.l()+'</span>'+
        '<span class="bank-val'+(r.ar&&LANG==='ar'?' ar':'')+'">'+val+'</span>'+
        '<button class="copy-btn" data-i="'+i+'">'+T('نسخ','Copy')+'</button></div>';
    }).join('')+
   '</div>'+
   '<div class="sup-btns">'+
    '<button class="btn" id="supShare">'+T('📤 شارك التطبيق','📤 Share the app')+'</button>'+
    '<button class="btn ghost" id="supMail">'+T('✉️ تواصل معنا','✉️ Contact us')+'</button>'+
   '</div>';
  $$('#supportBody .copy-btn').forEach(b=>b.onclick=()=>{
    const r=BANK[+b.dataset.i];
    const v=(r.ar&&LANG==='en'&&r.ve)?r.ve:r.v;
    const done=()=>{b.textContent=T('تم ✓','Copied ✓');b.classList.add('done');setTimeout(()=>{b.textContent=T('نسخ','Copy');b.classList.remove('done')},1500)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(done).catch(()=>fallbackCopy(v,done));
    else fallbackCopy(v,done);
  });
  $('#supShare').onclick=()=>{
    const data={title:T('ميزان — اختبارات محاسبية','Mizan — Accounting Quizzes'),text:T('ميزان: تطبيق مجاني لاختبارات المحاسبة بالعربي والإنجليزي — ٣٠٠ سؤال في ١٠ مواضيع','Mizan: a free accounting quiz app in Arabic and English — 300 questions across 10 topics'),url:location.origin+location.pathname};
    if(navigator.share)navigator.share(data).catch(()=>{});
    else{const done=()=>alert(T('تم نسخ رابط التطبيق — شاركه مع من تحب','App link copied — share it with anyone'));if(navigator.clipboard)navigator.clipboard.writeText(data.url).then(done);else fallbackCopy(data.url,done);}
  };
  $('#supMail').onclick=()=>{location.href='mailto:elsayedi870@gmail.com?subject='+encodeURIComponent(T('تطبيق ميزان','Mizan app'))};
}
function fallbackCopy(v,done){
  const ta=document.createElement('textarea');ta.value=v;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}
  document.body.removeChild(ta);done();
}
$('#goSupport').onclick=()=>{buildSupport();show('support')};
$('#supBack').onclick=()=>show('home');

/* ---------- الدخول (ضيف / إيميل + كود) ---------- */
const EJS={service:'service_aqdnw6r',template:'template_g4q83wg',key:'q8jlIOnxKBtcpnLpb'};
const getUser=()=>LS('mizan_user');
function setUser(u){LS('mizan_user',u);renderUserChip()}
function renderUserChip(){
  const u=getUser();
  const c=$('#userChip');
  if(!u){c.style.display='none';return}
  c.style.display='';
  c.textContent=u.guest?T('👤 ضيف','👤 Guest'):'👤 '+u.email;
}
$('#userChip').onclick=()=>{
  if(confirm(T('تسجيل الخروج؟ (تقدمك محفوظ على هذا الجهاز)','Sign out? (Your progress is saved on this device)'))){localStorage.removeItem('mizan_user');location.reload()}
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
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){err.textContent=T('اكتب بريدًا إلكترونيًا صحيحًا','Enter a valid email address');return}
  err.textContent='';
  const b=$('#authSend');b.disabled=true;b.textContent=T('جاري الإرسال...','Sending...');
  try{
    await sendOtp(email);
    $('#authEmailEcho').textContent=email;
    $('#authStep1').style.display='none';$('#authStep2').style.display='';
  }catch(e){err.textContent=T('تعذر إرسال الكود — تحقق من الاتصال وحاول مرة أخرى','Could not send the code — check your connection and try again')}
  b.disabled=false;b.textContent=T('إرسال كود التحقق','Send verification code');
}
$('#authSend').onclick=doSend;
$('#authResend').onclick=()=>{$('#authStep2').style.display='none';$('#authStep1').style.display='';doSend()};
$('#authVerify').onclick=async()=>{
  const code=$('#authCode').value.trim();
  const email=$('#authEmail').value.trim();
  const err=$('#authErr2');err.textContent='';
  const rec=LS('mizan_otp');
  if(!rec||Date.now()>rec.exp){err.textContent=T('الكود انتهت صلاحيته — أعد الإرسال','The code expired — resend it');return}
  if(rec.tries>=5){err.textContent=T('محاولات كثيرة — أعد إرسال كود جديد','Too many attempts — request a new code');return}
  if(code.length!==6){err.textContent=T('الكود ٦ أرقام','The code is 6 digits');return}
  const hash=await sha256(email.toLowerCase()+':'+code);
  if(hash!==rec.hash){rec.tries++;LS('mizan_otp',rec);err.textContent=T('الكود غير صحيح — تحقق وحاول مجددًا','Incorrect code — check and try again');return}
  localStorage.removeItem('mizan_otp');
  setUser({email});
  buildHome();show('home');
};

/* ---------- تبديل اللغة ---------- */
function applyLang(l){
  LANG=l;LS('mizan_lang',l);
  document.documentElement.lang=l;
  document.documentElement.dir=l==='ar'?'rtl':'ltr';
  document.title=T('ميزان — اختبارات محاسبية بالعربي والإنجليزي','Mizan — accounting quizzes in Arabic and English');
  $('#langBtn').textContent=l==='ar'?'EN':'عربي';
  document.querySelectorAll('[data-ar][data-en]').forEach(function(el){el.textContent=l==='ar'?el.getAttribute('data-ar'):el.getAttribute('data-en')});
  var xb=document.querySelector('.xnet b'); if(xb) xb.textContent = l==='ar'?'مواقع شبكة إتقان':'Itqan network';
  [['#officeTileTitle','الوورد والإكسل','Word & Excel'],
   ['#officeTileSub','دروس قصيرة عملية + تمارين وملف تدريبي','Short practical lessons, exercises and a practice file'],
   ['#officeTitle','الوورد والإكسل','Word & Excel'],
   ['#officeIntro','دروس قصيرة عملية في Word وExcel، كل درس فيه خطوات تمشي عليها وتمرين تطبيقي. ومعاهم ملف تدريبي تحمّله وتشتغل عليه.','Short practical lessons in Word and Excel. Each one has steps to follow and an exercise, plus a practice file you can download and work on.']].forEach(function(x){var el=document.querySelector(x[0]);if(el)el.textContent=l==='ar'?x[1]:x[2]});
  /* النصوص الثابتة */
  const S={
   brandSub:T('اختبارات محاسبية','Accounting Quizzes'),
   mockTitle:T('اختبار تجريبي شامل','Full mock exam'),
   mockDesc:T('٢٠ سؤالًا عشوائيًا من كل المواضيع بمؤقت ٢٠ دقيقة','20 random questions from all topics with a 20-minute timer'),
   mockBtn:T('ابدأ الاختبار التجريبي','Start the mock exam'),
   notesT:T('الشرح والملخصات','Lessons & Summaries'),
   notesS:T('دروس مبسطة وملخصات لكل موضوع','Simplified lessons and summaries per topic'),
   dictT:T('قاموس المحاسب','Accountant\u2019s Dictionary'),
   dictS:T('أهم المصطلحات عربي - إنجليزي','Key terms Arabic - English'),
   supT:T('دعم التطبيق','Support the App'),
   supS:T('التطبيق مجاني — دعمك تطوعي','Free app — support is voluntary'),
   topicsH:T('المواضيع','Topics'),
   backHome:T('‹ الرئيسية','‹ Home'),
   backTopics:T('‹ المواضيع','‹ Topics'),
   tabLesson:T('الشرح','Lesson'),
   tabSummary:T('الملخص','Summary'),
   noteQuiz:T('اختبر نفسك في هذا الموضوع','Quiz yourself on this topic'),
   dictSearchPh:T('ابحث عن مصطلح (عربي أو إنجليزي)…','Search for a term (Arabic or English)…'),
   authSub:T('اختبر وطوّر مهاراتك المحاسبية','Test and grow your accounting skills'),
   authGuest:T('الدخول كضيف','Continue as guest'),
   authOr:T('أو','or'),
   authField:T('سجّل ببريدك الإلكتروني لحفظ تقدمك بحسابك','Sign up with your email to keep your progress in your account'),
   authSend:T('إرسال كود التحقق','Send verification code'),
   authSent1:T('أرسلنا كودًا من ٦ أرقام إلى ','We sent a 6-digit code to '),
   authCodeL:T('كود التحقق','Verification code'),
   authVerify:T('تأكيد الدخول','Confirm sign-in'),
   authResend:T('إعادة إرسال الكود','Resend the code'),
   resRetry:T('إعادة','Retry'),
   resReview:T('مراجعة الأخطاء','Review mistakes'),
   resHome:T('الرئيسية','Home'),
   cmT:T('مجتمع المحاسبين','Accountants Community'),
   cmS:T('شات وأسئلة ولوحة وظائف','Chat, Q&A and a jobs board'),
   crsT2:T('دورات مجانية','Free Courses'),
   crsS:T('كورسات محققة بروابط مباشرة','Verified courses with direct links'),
   carT2:T('كيف تحصل على وظيفة','How to Land a Job'),
   carS:T('خطوات عملية للمحاسب','Practical steps for accountants'),
   cmNote:T('اسألوا وتبادلوا الخبرة. لا تكتب بيانات شخصية أو أرقام حسابات أو أسرار عملاء.','Ask and share experience. Do not post personal data, account numbers, or client secrets.'),
   cmGateLbl:T('اكتب اسمًا مستعارًا يظهر للمحاسبين','Pick a display name for the community'),
   cmEnter:T('دخول المجتمع','Enter the community'),
   crsNote:T('كورسات حقيقية مجانية من منصات موثوقة — تأكدنا من الروابط. التسجيل من موقع المنصة نفسها.','Real free courses from trusted platforms — links verified. Enroll on the platform site.'),
  };
  const set=(id,v)=>{const e=$(id);if(e)e.textContent=v};
  set('#brandSub',S.brandSub);set('#mockTitle',S.mockTitle);set('#mockDesc',S.mockDesc);set('#mockBtn',S.mockBtn);
  set('#goNotes .ht-t',S.notesT);set('#goNotes .ht-s',S.notesS);
  set('#goDict .ht-t',S.dictT);set('#goDict .ht-s',S.dictS);
  set('#goSupport .ht-t',S.supT);set('#goSupport .ht-s',S.supS);
  set('#topicsH',S.topicsH);
  set('#notesBack',S.backHome);set('#noteBack',S.backTopics);set('#lvlBack',S.backTopics);set('#dictBack',S.backHome);set('#supBack',S.backHome);
  set('#notesTitle',S.notesT);set('#dictTitle',S.dictT);set('#supTitle',S.supT);
  set('#goCommunity .ht-t',S.cmT);set('#goCommunity .ht-s',S.cmS);
  set('#goCourses .ht-t',S.crsT2);set('#goCourses .ht-s',S.crsS);
  set('#goCareer .ht-t',S.carT2);set('#goCareer .ht-s',S.carS);
  set('#cmTitle',S.cmT);set('#cmBack',S.backHome);set('#cmNote',S.cmNote);set('#cmGateLbl',S.cmGateLbl);set('#cmEnter',S.cmEnter);
  set('#crsTitle',S.crsT2);set('#crsBack',S.backHome);set('#crsNote',S.crsNote);
  set('#carTitle',S.carT2);set('#carBack',S.backHome);
  set('#tabLesson',S.tabLesson);set('#tabSummary',S.tabSummary);set('#noteQuizBtn',S.noteQuiz);
  const ds=$('#dictSearch');if(ds)ds.placeholder=S.dictSearchPh;
  set('#authSub',S.authSub);set('#authGuest',S.authGuest);set('#authOr',S.authOr);set('#authFieldLbl',S.authField);set('#authSend',S.authSend);
  set('#authCodeLbl',S.authCodeL);set('#authVerify',S.authVerify);set('#authResend',S.authResend);
  const sent=$('#authSentTxt');if(sent)sent.childNodes[0].textContent=S.authSent1;
  set('#resRetry',S.resRetry);set('#resReview',S.resReview);set('#resHome',S.resHome);
}
$('#langBtn').onclick=()=>{
  applyLang(LANG==='ar'?'en':'ar');
  langURL();
  topicCache={};noteCache={};
  const u=getUser();
  if(u){buildHome();show('home')}
  renderUserChip();
};

/* ---------- بدء ---------- */
(function(){
  applyLang(LANG);
  const u=getUser();
  if(u){renderUserChip();buildHome();show('home')}
  else show('auth');
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

/* ---------- مجتمع المحاسبين: شات + أسئلة + وظائف ---------- */
const FBCFG={apiKey:"AIzaSyA92jahQCCt0aYGVnBqTK4zMhDCWpkzn8g",authDomain:"rafiq-fa6cd.firebaseapp.com",projectId:"rafiq-fa6cd",storageBucket:"rafiq-fa6cd.firebasestorage.app",messagingSenderId:"973586871018",appId:"1:973586871018:web:20c697561cfe01e788dd93"};
let mdb=null,mauth=null,mReady=false,unMC=null,unMQ=null,unMJ=null,unMQD=null,mQaCur=null,mJf='all';
const mEsc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function mInit(){
  if(mReady)return true;
  if(typeof firebase==='undefined')return false;
  try{firebase.initializeApp(FBCFG);mauth=firebase.auth();mdb=firebase.firestore();mReady=true;return true;}catch(e){return false;}
}
function cmNameGet(){return LS('mz_cm_name')}
function mTime(ts){if(!ts)return '';const d=new Date(ts);return num(d.getDate()+'/'+(d.getMonth()+1)+' '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'))}
$('#goCommunity').onclick=()=>{show('community');cmOpen()};
$('#cmBack').onclick=()=>show('home');
function cmOpen(){
  const n=cmNameGet();
  if(n)enterCm(n);else{$('#cmGate').style.display='';$('#cmMain').style.display='none';}
}
$('#cmEnter').onclick=async()=>{
  const n=$('#cmName').value.trim().slice(0,30);
  if(!n){$('#cmGateErr').textContent=T('اكتب الاسم أولًا','Type your name first');return}
  $('#cmGateErr').textContent='';
  if(!mInit()){$('#cmGateErr').textContent='المجتمع يحتاج اتصالًا بالإنترنت.';return}
  try{await mauth.signInAnonymously();LS('mz_cm_name',n);enterCm(n);}catch(e){$('#cmGateErr').textContent='تعذر الدخول، حاول مرة أخرى.';}
};
$('#cmOut').onclick=()=>{localStorage.removeItem('mz_cm_name');cmOpen()};
async function enterCm(n){
  if(!mInit()){$('#cmGateErr').textContent='المجتمع يحتاج اتصالًا بالإنترنت.';return}
  if(!mauth.currentUser){try{await mauth.signInAnonymously()}catch(e){$('#cmGateErr').textContent='تعذر الدخول، حاول مرة أخرى.';return}}
  $('#cmGate').style.display='none';$('#cmMain').style.display='';
  $('#cmWho').textContent='أنت: '+n;
  startChat();startQa();startJobs();
}
$$('[data-mtab]').forEach(b=>b.onclick=()=>{
  $$('[data-mtab]').forEach(x=>x.classList.toggle('active',x===b));
  $('#mTabChat').style.display=b.dataset.mtab==='chat'?'':'none';
  $('#mTabQA').style.display=b.dataset.mtab==='qa'?'':'none';
  $('#mTabJobs').style.display=b.dataset.mtab==='jobs'?'':'none';
});
$$('[data-mjf]').forEach(b=>b.onclick=()=>{
  $$('[data-mjf]').forEach(x=>x.classList.toggle('active',x===b));
  mJf=b.dataset.mjf;if(unMJ)startJobs();
});
function startChat(){
  if(unMC)unMC();
  unMC=mdb.collection('mz_chat').orderBy('ts','desc').limit(60).onSnapshot(s=>{
    const rows=[];s.forEach(d=>rows.push([d.id,d.data()]));rows.reverse();
    $('#mChatList').innerHTML=rows.length?rows.map(([id,m])=>'<div class="msg"><b>'+mEsc(m.name)+'</b> <span class="muted" style="font-size:.78em;margin:0">'+mTime(m.ts)+'</span><div>'+mEsc(m.text)+'</div></div>').join(''):'<p class="muted" style="margin:0">لا رسائل بعد — ابدأ الحديث.</p>';
    $('#mChatList').scrollTop=$('#mChatList').scrollHeight;
  },()=>{$('#mChatList').innerHTML='<p class="muted" style="margin:0">تعذر التحميل.</p>';});
}
$('#mChatSend').onclick=async()=>{
  const t=$('#mChatText').value.trim().slice(0,500);if(!t)return;
  const u=mauth.currentUser;if(!u)return;
  $('#mChatText').value='';
  try{await mdb.collection('mz_chat').add({name:cmNameGet(),text:t,ts:Date.now(),uid:u.uid});}catch(e){}
};
function startQa(){
  if(unMQ)unMQ();
  unMQ=mdb.collection('mz_qna').orderBy('ts','desc').limit(50).onSnapshot(s=>{
    const rows=[];s.forEach(d=>rows.push([d.id,d.data()]));
    $('#mQaList').innerHTML=rows.length?rows.map(([id,q])=>'<div class="card mqa-item" data-q="'+id+'" style="padding:10px;margin:6px 0;cursor:pointer"><div>'+mEsc(q.text)+'</div><div class="muted" style="font-size:.78em;margin:4px 0 0">'+mEsc(q.name)+' · '+mTime(q.ts)+' · '+num(q.ac||0)+' رد</div></div>').join(''):'<p class="muted">لا أسئلة بعد — انشر أول سؤال.</p>';
    $$('#mQaList .mqa-item').forEach(el=>el.onclick=()=>qaOpen(el.dataset.q));
  },()=>{$('#mQaList').innerHTML='<p class="muted">تعذر التحميل.</p>';});
}
$('#mQaAsk').onclick=async()=>{
  const t=$('#mQaText').value.trim().slice(0,600);if(!t)return;
  const u=mauth.currentUser;if(!u)return;
  $('#mQaText').value='';
  try{await mdb.collection('mz_qna').add({name:cmNameGet(),text:t,ts:Date.now(),uid:u.uid,ac:0});}catch(e){}
};
function qaOpen(id){
  mQaCur=id;
  $('#mQaMain').style.display='none';$('#mQaDetail').style.display='';
  renderQaDetail();
}
$('#mQaBack').onclick=()=>{$('#mQaDetail').style.display='none';$('#mQaMain').style.display='';mQaCur=null;if(unMQD){unMQD();unMQD=null;}};
async function renderQaDetail(){
  if(unMQD){unMQD();unMQD=null;}
  try{
    const d=await mdb.collection('mz_qna').doc(mQaCur).get();
    if(!d.exists){$('#mQaBody').innerHTML='<p class="muted">السؤال غير موجود.</p>';return;}
    const q=d.data();
    $('#mQaBody').innerHTML='<div class="card" style="padding:10px;margin-bottom:8px"><div>'+mEsc(q.text)+'</div><div class="muted" style="font-size:.78em;margin:4px 0 0">'+mEsc(q.name)+' · '+mTime(q.ts)+'</div></div><div id="mQaAnsList"></div>';
    const box=$('#mQaAnsList');
    unMQD=mdb.collection('mz_qna').doc(mQaCur).collection('answers').orderBy('ts','asc').limit(50).onSnapshot(s=>{
      const rows=[];s.forEach(x=>rows.push(x.data()));
      box.innerHTML=rows.length?rows.map(a=>'<div class="card" style="padding:10px;margin:6px 0"><div>'+mEsc(a.text)+'</div><div class="muted" style="font-size:.78em;margin:4px 0 0">'+mEsc(a.name)+' · '+mTime(a.ts)+'</div></div>').join(''):'<p class="muted">لا ردود بعد.</p>';
    });
  }catch(e){$('#mQaBody').innerHTML='<p class="muted">تعذر التحميل.</p>';}
}
$('#mQaAnsSend').onclick=async()=>{
  const t=$('#mQaAnsText').value.trim().slice(0,600);if(!t||!mQaCur)return;
  const u=mauth.currentUser;if(!u)return;
  $('#mQaAnsText').value='';
  try{
    const ref=mdb.collection('mz_qna').doc(mQaCur);
    const b=mdb.batch();
    b.set(ref.collection('answers').doc(),{name:cmNameGet(),text:t,ts:Date.now(),uid:u.uid});
    b.update(ref,{ac:firebase.firestore.FieldValue.increment(1)});
    await b.commit();
  }catch(e){}
};
function startJobs(){
  if(unMJ)unMJ();
  unMJ=mdb.collection('mz_jobs').orderBy('ts','desc').limit(60).onSnapshot(s=>{
    const rows=[];s.forEach(d=>rows.push([d.id,d.data()]));
    const flt=rows.filter(([id,j])=>mJf==='all'||j.kind===mJf);
    $('#mJobList').innerHTML=flt.length?flt.map(([id,j])=>'<div class="card" style="padding:10px;margin:6px 0"><div style="display:flex;gap:8px;align-items:center;margin-bottom:4px"><span class="badge">'+(j.kind==='offer'?'عرض وظيفة':'طلب وظيفة')+'</span><b>'+mEsc(j.title)+'</b></div><div>'+mEsc(j.text)+'</div><div class="muted" style="font-size:.78em;margin:4px 0 0">'+mEsc(j.name)+(j.city?' · '+mEsc(j.city):'')+(j.contact?' · '+mEsc(j.contact):'')+' · '+mTime(j.ts)+'</div></div>').join(''):'<p class="muted">لا إعلانات بعد.</p>';
  },()=>{$('#mJobList').innerHTML='<p class="muted">تعذر التحميل.</p>';});
}
$('#mJobAdd').onclick=async()=>{
  const kind=$('#mJobKind').value==='seek'?'seek':'offer';
  const title=$('#mJobTitle').value.trim().slice(0,60),city=$('#mJobCity').value.trim().slice(0,40),contact=$('#mJobContact').value.trim().slice(0,60),text=$('#mJobText').value.trim().slice(0,600);
  if(!title||!text)return;
  const u=mauth.currentUser;if(!u)return;
  $('#mJobTitle').value='';$('#mJobCity').value='';$('#mJobContact').value='';$('#mJobText').value='';
  try{await mdb.collection('mz_jobs').add({kind:kind,title:title,city:city,contact:contact,text:text,name:cmNameGet(),ts:Date.now(),uid:u.uid});}catch(e){}
};

/* ---------- دورات مجانية ---------- */
const COURSES=[
  {t:'المحاسبة والإدارة المالية (AFM101)',tE:'Accounting and financial management (AFM101)',p:'إدراك',pE:'Edraak',lang:'عربي',note:'مساق عربي كامل للمبتدئين من منصة إدراك',noteE:'A complete Arabic course for beginners from the Edraak platform',u:'https://courses.edraak.org/courses/course-v1:edraak+AFM101+T4_2019/course/'},
  {t:'كورس محاسبة مالية (سلسلة فيديوهات)',tE:'Financial accounting course (video series)',p:'يوتيوب',pE:'YouTube',lang:'عربي',note:'شرح عربي عملي من الأساسيات — ابدأ من الجزء الأول وأكمل السلسلة',noteE:'Practical Arabic explanation from the basics; start with part one and follow the series',u:'https://www.youtube.com/watch?v=A7M2AwuPdOI'},
  {t:'Financial Accounting Fundamentals',p:'Coursera — University of Virginia (Darden)',lang:'English',note:'مجاني للمشاهدة (Audit)؛ الشهادة المدفوعة اختيارية',noteE:'Free to audit; the certificate is paid and optional',u:'https://www.coursera.org/learn/uva-darden-financial-accounting'},
  {t:'Introduction to Bookkeeping',p:'edX — ACCA-X',lang:'English',note:'من ACCA العالمية؛ مجاني للمشاهدة (Audit)',noteE:'From ACCA; free to audit',u:'https://www.edx.org/learn/bookkeeping/acca-introduction-to-bookkeeping'},
  {t:'Financial Accounting (BUS103)',p:'Saylor Academy',lang:'English',note:'مجاني بالكامل مع شهادة مجانية بعد اجتياز الامتحان',noteE:'Completely free, with a free certificate after passing the exam',u:'https://learn.saylor.org/course/bus103'},
  {t:'Accounting Fundamentals',p:'Corporate Finance Institute',lang:'English',note:'كورس مجاني من CFI مع شهادة إتمام',noteE:'A free course from CFI with a certificate of completion',u:'https://corporatefinanceinstitute.com/course/learn-accounting-fundamentals-corporate-finance/'},
  {t:'Accounting Courses',p:'Alison',lang:'English',note:'مجموعة كورسات مجانية في المحاسبة والقيود والقوائم',noteE:'A set of free courses on accounting, journal entries and statements',u:'https://alison.com/tag/accounting'},
  {t:'AccountingCoach',p:'AccountingCoach',lang:'English',note:'شروحات وتمارين مجانية تغطي كل موضوعات المحاسبة',noteE:'Free explanations and exercises covering every accounting topic',u:'https://www.accountingcoach.com/'},
];
$('#goCourses').onclick=()=>{show('courses');renderCourses()};
$('#crsBack').onclick=()=>show('home');
function renderCourses(){
  $('#crsList').innerHTML=COURSES.map(c=>'<div class="card" style="padding:12px;margin:8px 0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>'+mEsc(LANG==='en'&&c.tE?c.tE:c.t)+'</b><span class="badge">'+c.lang+'</span></div><div class="muted" style="margin:6px 0">'+mEsc(LANG==='en'&&c.pE?c.pE:c.p)+' — '+mEsc(LANG==='en'&&c.noteE?c.noteE:c.note)+'</div><a class="btn" href="'+c.u+'" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none;margin-top:2px">'+T('افتح الدورة ↗','Open the course ↗')+'</a></div>').join('');
}

/* ---------- كيف تحصل على وظيفة ---------- */
$('#goCareer').onclick=()=>{show('career');renderCareer()};
$('#carBack').onclick=()=>show('home');
function renderCareer(){
  const sites=[['LinkedIn','https://www.linkedin.com/'],['Indeed','https://www.indeed.com/'],[LANG==='en'?'Bayt':'Bayt (بيت.كوم)','https://www.bayt.com/'],[LANG==='en'?'Wuzzuf':'Wuzzuf (وظف)','https://wuzzuf.net/'],[LANG==='en'?'Tanqeeb':'Tanqeeb (تنقيب)','https://tanqeeb.com/']];
  const sec=(t,body)=>'<div class="card" style="padding:12px;margin:8px 0"><div class="card-title" style="font-size:15px">'+t+'</div>'+(Array.isArray(body)?'<ul style="margin:4px 0;padding-right:18px">'+body.map(i=>'<li style="margin:5px 0">'+i+'</li>').join('')+'</ul>':body)+'</div>';
  $('#carBody').innerHTML=
    sec(T('١) جهّز سيرة ذاتية قوية','1) Build a strong CV'),[
      T('صفحة واحدة تكفي في أول مشوارك، ورتّبها: بيانات التواصل، ملخص مهني، التعليم، الخبرات أو التدريب، المهارات، الشهادات.','One page is enough to start: contact details, a professional summary, education, experience or training, skills and certificates.'),
      T('اكتب إنجازات بأرقام: «أعددت إقرارات ضريبية لعشرين عميلًا» أقوى من «مسؤول عن الإقرارات».','Write achievements with numbers: "prepared tax returns for twenty clients" is stronger than "responsible for returns".'),
      T('احفظها PDF نظيفًا باسم واضح مثل: Name-Accountant-CV.pdf.','Save it as a clean PDF with a clear name, such as Name-Accountant-CV.pdf.')])
   +sec(T('٢) شهادات ترفع فرصك','2) Certificates that raise your chances'),[
      T('CMA (المحاسب الإداري المعتمد): الأكثر طلبًا في مصر والخليج.','CMA (Certified Management Accountant): the most requested in Egypt and the Gulf.'),
      T('دبلومة IFRS من ACCA: ميزة قوية لوظائف القوائم والشركات المدرجة.','The ACCA IFRS diploma: a strong advantage for financial-reporting roles and listed companies.'),
      T('CPA: الأقوى لمن يستهدف الشركات الكبرى أو العمل بأمريكا.','CPA: the strongest for big companies or working in the US.'),
      T('ابدأ الآن مجانًا: قسم «دورات مجانية» هنا في التطبيق.','Start for free now: the free courses section here in the app.')])
   +sec(T('٣) فين تدور على وظائف','3) Where to look for jobs'),
      '<div>'+sites.map(s=>'<a class="btn ghost" href="'+s[1]+'" target="_blank" rel="noopener" style="display:inline-block;margin:3px;text-decoration:none;padding:8px 12px">'+s[0]+' ↗</a>').join('')+'</div><p class="muted" style="margin:8px 0 0">'+(LANG==='en'?"Turn on job alerts for the word 'accountant' and your city, and apply every day. Consistency beats volume. You can also post in the jobs board in our community that you are looking for work.":"فعّل تنبيهات الوظائف بكلمة «محاسب» ومدينتك، وقدّم كل يوم — الانتظام أهم من الكم في يوم واحد. وأعلن في لوحة «وظائف» بمجتمعنا أنك تبحث عن عمل.")+'</p>')
   +sec(T('٤) استعد للمقابلة','4) Prepare for the interview'),[
      T('راجع أساسياتك: القيود، التسويات، الإقرارات الضريبية، ومعايير IFRS الشائعة — اختبر نفسك هنا في ميزان قبل المقابلة.','Review your basics: journal entries, adjustments, tax returns and the common IFRS standards. Test yourself here in Mizan before the interview.'),
      T('تدرّب على إجابة «حدثني عن نفسك» في دقيقة واحدة بالعربي وبالإنجليزي.','Practise answering "tell me about yourself" in one minute, in both Arabic and English.'),
      T('اسأل في النهاية سؤالًا ذكيًا مثل: «ما نظام ERP المستخدم لديكم؟» — يترك انطباعًا احترافيًا.','End with a smart question such as "which ERP do you use?" It leaves a professional impression.')])
   +sec(T('٥) مهارات تفرق فعلًا','5) Skills that make a difference'),[
      T('Excel متقدم: XLOOKUP وPivot Tables وPower Query.','Advanced Excel: XLOOKUP, Pivot Tables and Power Query.'),
      T('نظام ERP واحد على الأقل: SAP أو Oracle أو Odoo.','At least one ERP: SAP, Oracle or Odoo.'),
      T('إنجليزية مهنية: معظم الإعلانات الجيدة تشترطها — ابدأ بمصطلحات «قاموس المحاسب» هنا في التطبيق.','Professional English: most good adverts require it. Start with the terms in the accountant\'s glossary here in the app.')]);
}

/* ---------- الوورد والإكسل ---------- */
let OFFICE=null;
async function loadOffice(){
  if(!OFFICE) OFFICE=await (await fetch('data/office.json')).json();
  return OFFICE;
}
function officeCard(o){
  return '<div class="topic-item" data-lesson="'+o.id+'">'+
    '<div class="topic-num">'+o.ic+'</div>'+
    '<div class="topic-name">'+pick(o,'title')+'</div>'+
    '<div class="topic-meta">'+num(o.mins)+T(' دقايق',' min')+'</div></div>';
}
async function buildOffice(){
  const L=await loadOffice();
  $('#officeWord').innerHTML=L.filter(o=>o.grp==='word').map(officeCard).join('');
  $('#officeExcel').innerHTML=L.filter(o=>o.grp==='excel').map(officeCard).join('');
  $$('[data-lesson]').forEach(el=>el.onclick=()=>openLesson(el.dataset.lesson));
}
async function openLesson(id){
  const L=await loadOffice();
  const o=L.find(x=>x.id===id); if(!o)return;
  $('#olTitle').textContent=pick(o,'title');
  let h='<div class="card"><p class="muted" style="margin:0 0 8px">'+T('الهدف: ','Goal: ')+pick(o,'goal')+'</p>';
  const st=(LANG==='en'&&o.stepse)?o.stepse:o.steps;
  h+='<ol style="margin:8px 18px 0 0;padding:0">'+st.map(x=>'<li style="margin:6px 0">'+x+'</li>').join('')+'</ol>';
  const tip=(LANG==='en'&&o.tipe)?o.tipe:o.tip;
  if(tip) h+='<p class="muted" style="margin:12px 0 0">💡 '+tip+'</p>';
  h+='</div>';
  var taskTxt=(LANG==='en'&&o.taske)?o.taske:pick(o.task,'q');
  if(taskTxt) h+='<div class="card" style="margin-top:12px"><div class="card-title">'+T('تمرين','Exercise')+'</div><p style="margin:8px 0 0">'+taskTxt+'</p></div>';
  h+='<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><a class="btn" href="files/office-practice.xlsx" download style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center">'+(LANG==='en'?'⬇ Practice file':'⬇ الملف التدريبي')+'</a><button class="btn ghost" id="olDone">'+T('رجوع للدروس','Back to lessons')+'</button></div>';
  $('#olBody').innerHTML=h;
  const b=$('#olDone'); if(b)b.onclick=()=>{show('office');buildOffice()};
  show('officeLesson');
}
$('#goOffice').onclick=()=>{show('office');buildOffice()};
$('#officeBack').onclick=()=>show('home');
$('#olBack').onclick=()=>{show('office');buildOffice()};

/* ---------- شهادة إتمام (موديول cert.js) ---------- */
function mzCertData(){
  const c=window.__mzCert||{};
  const ts=c.ts||Date.now();
  let dateAr='';
  try{dateAr=new Date(ts).toLocaleDateString(LANG==='en'?'en-GB':'ar-EG',{year:'numeric',month:'long',day:'numeric'});}catch(e){dateAr='';}
  return {id:c.id||'',name:(LS('mz_cm_name')||''),exam:c.exam||'',score:c.score||0,pct:(c.pct!=null?c.pct:c.score||0),
          detail:c.detail||'',dateAr:dateAr,lang:LANG};
}
function drawCertCv(){const cv=$('#certCv');if(cv&&window.MZCERT)window.MZCERT.draw(cv,mzCertData());}
function renderCertCard(){
  const box=$('#certBox');if(!box)return;
  const c=window.__mzCert;
  if(!c||!window.MZCERT){box.innerHTML='';return;}
  box.innerHTML='<div class="card" style="margin-top:12px;text-align:center">'+
    '<b style="font-size:1.02em">\ud83c\udf93 '+T('شهادة إتمام','Certificate of completion')+'</b>'+
    '<p class="muted" style="font-size:.85em;margin:6px 0 10px">'+T('شهادة باسمك ودرجتك في «','A certificate with your name and score for «')+mEsc(c.exam)+T('» — صورة تتنشر على لينكدإن أو واتساب، ولينك تحقق يقدر أي حد يفتحه.','» — an image for LinkedIn or WhatsApp, plus a verification link anyone can open.')+'</p>'+
    '<button class="btn" id="certGo">'+T('استلم شهادتك','Get your certificate')+'</button></div>';
  $('#certGo').onclick=openCert;
}
async function openCert(){
  const box=$('#certBox');if(!box||!window.MZCERT)return;
  const d=mzCertData();
  box.innerHTML='<div class="card" style="margin-top:12px">'+
    '<canvas id="certCv" style="width:100%;height:auto;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.16)"></canvas>'+
    '<div style="margin-top:10px"><label class="muted" style="font-size:.84em">'+T('الاسم على الشهادة','Name on the certificate')+'</label>'+
    '<input id="certName" maxlength="34" value="'+mEsc(d.name)+'" placeholder="'+T('اكتب اسمك زي ما تحب يظهر','Type your name')+'" style="width:100%;padding:9px;border-radius:9px;border:1px solid #c9d5e4;margin-top:4px;font-family:inherit;font-size:1em"></div>'+
    '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">'+
    '<button class="btn" id="certDl">'+T('تحميل الصورة','Download image')+'</button>'+
    '<button class="btn ghost" id="certSh">'+T('مشاركة','Share')+'</button>'+
    '<button class="btn ghost" id="certLink">'+T('لينك التحقق','Verification link')+'</button></div>'+
    '<div id="certLinkBox" class="muted" style="margin-top:8px;font-size:.8em;word-break:break-all"></div>'+
    '<p class="muted" style="font-size:.76em;margin:8px 0 0">'+T('شهادة إتمام تدريب — ليست شهادة مهنية معتمدة.','Training completion certificate — not a professional accreditation.')+'</p></div>';
  drawCertCv();
  const nm=$('#certName');
  nm.oninput=nm.onchange=()=>{LS('mz_cm_name',nm.value.trim().slice(0,34));drawCertCv();};
  $('#certDl').onclick=async()=>{try{await mzCertIssue();}catch(e){}const cv=$('#certCv');if(cv)window.MZCERT.download(cv,mzCertData());};
  $('#certSh').onclick=async()=>{try{await mzCertIssue();}catch(e){}const cv=$('#certCv');if(!cv)return;
    const r=await window.MZCERT.share(cv,mzCertData());
    if(r==='none'){window.MZCERT.download(cv,mzCertData());}};
  $('#certLink').onclick=async()=>{const ok=await mzCertIssue();
    if(!ok){$('#certLinkBox').textContent=T('لينك التحقق محتاج تسجيل دخول — سجّل دخول وجرّب تاني.','The verification link needs a signed-in account.');return;}
    const u=window.MZCERT.verifyUrl(window.__mzCert.id);
    $('#certLinkBox').innerHTML='<a href="'+u+'" target="_blank" rel="noopener">'+mEsc(u)+'</a>';
    try{await navigator.clipboard.writeText(u);}catch(e){}};
}
async function mzCertIssue(){
  const c=window.__mzCert;if(!c||!window.MZCERT)return false;
  if(c.saved)return true;
  if(!window.MZCERT.user()){try{await mInit();}catch(e){}
    try{if(!mauth)return false;if(!mauth.currentUser)await mauth.signInAnonymously();}catch(e){return false;}}
  if(!c.id)c.id=window.MZCERT.newId();
  const d=mzCertData();d.id=c.id;if(!d.name)d.name=T('ضيف','Guest');
  try{const r=await window.MZCERT.issue(d);if(!r.saved)return false;c.saved=true;c.id=r.id;drawCertCv();return true;}catch(e){return false;}
}
