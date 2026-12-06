/* ميزان — v2.1.0 bilingual AR/EN + support */
'use strict';
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const LS=(k,v)=>v===undefined?JSON.parse(localStorage.getItem(k)||'null'):localStorage.setItem(k,JSON.stringify(v));

/* ---------- اللغة ---------- */
let LANG=LS('mizan_lang')||'ar';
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
  if(quiz.cfg.mock){
    if(pct>(LS('mizan_mock_best')||0))LS('mizan_mock_best',pct);
  }else{
    const k=bestKey(quiz.cfg.t,quiz.cfg.lvl);
    if(pct>(LS(k)||0))LS(k,pct);
  }
  $('#resScore').textContent=num(pct)+PCT();
  $('#resMsg').textContent=pct>=85?T('ممتاز! مستوى محترف 🏆','Excellent! Professional level 🏆'):pct>=60?T('جيد جدًا، اجتزت المستوى ✅','Very good, you passed the level ✅'):pct>=40?T('قريب — راجع الأخطاء وأعد المحاولة 💪','Close — review the mistakes and try again 💪'):T('تحتاج مراجعة الموضوع ثم أعد الاختبار 📚','Review the topic, then retake the quiz 📚');
  $('#resDetail').textContent=T('أجبت صحيحًا على ','You answered correctly ')+num(ok)+T(' من ',' of ')+num(total)+(quiz.cfg.timed?T(' (اختبار بمؤقت)',' (timed exam)'):'');
  $('#reviewList').innerHTML='';
  show('result');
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
  if(quiz.cfg.mock)startMock();else startQuiz(quiz.cfg.t,quiz.cfg.lvl);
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
    '<div class="card dict-item"><div class="dict-ar">'+t.ar+'</div>'+
    '<div class="dict-en" dir="ltr">'+t.en+'</div>'+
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
  document.title=T('ميزان — اختبارات محاسبية','Mizan — Accounting Quizzes');
  $('#langBtn').textContent=l==='ar'?'EN':'عربي';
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
  };
  const set=(id,v)=>{const e=$(id);if(e)e.textContent=v};
  set('#brandSub',S.brandSub);set('#mockTitle',S.mockTitle);set('#mockDesc',S.mockDesc);set('#mockBtn',S.mockBtn);
  set('#goNotes .ht-t',S.notesT);set('#goNotes .ht-s',S.notesS);
  set('#goDict .ht-t',S.dictT);set('#goDict .ht-s',S.dictS);
  set('#goSupport .ht-t',S.supT);set('#goSupport .ht-s',S.supS);
  set('#topicsH',S.topicsH);
  set('#notesBack',S.backHome);set('#noteBack',S.backTopics);set('#lvlBack',S.backTopics);set('#dictBack',S.backHome);set('#supBack',S.backHome);
  set('#notesTitle',S.notesT);set('#dictTitle',S.dictT);set('#supTitle',S.supT);
  set('#tabLesson',S.tabLesson);set('#tabSummary',S.tabSummary);set('#noteQuizBtn',S.noteQuiz);
  const ds=$('#dictSearch');if(ds)ds.placeholder=S.dictSearchPh;
  set('#authSub',S.authSub);set('#authGuest',S.authGuest);set('#authOr',S.authOr);set('#authFieldLbl',S.authField);set('#authSend',S.authSend);
  set('#authCodeLbl',S.authCodeL);set('#authVerify',S.authVerify);set('#authResend',S.authResend);
  const sent=$('#authSentTxt');if(sent)sent.childNodes[0].textContent=S.authSent1;
  set('#resRetry',S.resRetry);set('#resReview',S.resReview);set('#resHome',S.resHome);
}
$('#langBtn').onclick=()=>{
  applyLang(LANG==='ar'?'en':'ar');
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
