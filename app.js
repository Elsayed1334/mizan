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

buildHome();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
