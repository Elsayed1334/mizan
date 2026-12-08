/* ميزان — إضافات v3.1: حاسبات، قوالب إكسل، سؤال اليوم، اختبارات سريعة، سير ذاتية */
(function(){
'use strict';
const esc=x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmt=n=>{const v=Math.round((+n+Number.EPSILON)*100)/100;return num(v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}))};
const val=id=>{const e=document.getElementById(id);return e?parseFloat(String(e.value).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))||0:0};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const main=document.getElementById('main');

/* ---------- البلاطات في الرئيسية ---------- */
const TILES=[
 {id:'goCalc',ic:'🧮',t:['حاسبات جاهزة','Ready calculators'],s:['نهاية الخدمة · صافي الراتب · الإجازة','End of service · net pay · leave'],v:'calc'},
 {id:'goTpl',ic:'📊',t:['قوالب إكسل','Excel templates'],s:['ميزانية · قيود يومية · كشف رواتب','Budget · journal · payroll'],v:'tpl'},
 {id:'goDaily',ic:'📅',t:['سؤال اليوم','Question of the day'],s:['سؤال محاسبي جديد كل يوم','A new accounting question daily'],v:'daily'},
 {id:'goQuick',ic:'⚡',t:['اختبارات سريعة','Quick quizzes'],s:['١٠ أسئلة: مبتدئ · متوسط · محترف','10 questions: beginner · intermediate · pro'],v:'quick'},
 {id:'goCv',ic:'📄',t:['قوالب سيرة ذاتية','CV templates'],s:['سيرة محاسب جاهزة للطباعة PDF','Accountant CV ready to print as PDF'],v:'cv'}
];
function mkTiles(){
  const grid=document.querySelector('.home-grid');if(!grid)return;
  TILES.forEach(x=>{
    let el=document.getElementById(x.id);
    if(!el){el=document.createElement('div');el.className='card home-tile';el.id=x.id;
      el.innerHTML='<span class="ht-ic">'+x.ic+'</span><div class="ht-t"></div><div class="ht-s"></div>';
      el.onclick=()=>openView(x.v);grid.insertBefore(el,document.getElementById('goSupport'));}
    el.querySelector('.ht-t').textContent=T(x.t[0],x.t[1]);
    el.querySelector('.ht-s').textContent=T(x.s[0],x.s[1]);
  });
  const ds=document.querySelector('#goDict .ht-s');if(ds)ds.textContent=T('٢٠٧ مصطلح عربي - إنجليزي مع الشرح','207 terms Arabic - English with definitions');
}
function mkView(id,html){
  let s=document.getElementById('view-'+id);
  if(!s){s=document.createElement('section');s.className='view';s.id='view-'+id;main.appendChild(s)}
  s.innerHTML=html;return s;
}
const head=(t,backId)=>'<div class="reader-head"><button class="btn ghost" id="'+backId+'">'+T('‹ الرئيسية','‹ Home')+'</button><div class="reader-title">'+t+'</div><span></span></div>';
let curView=null;
function openView(v){
  curView=v;
  ({calc:viewCalc,tpl:viewTpl,daily:viewDaily,quick:viewQuick,cv:viewCv})[v]();
  show(v);
  const b=document.querySelector('#view-'+v+' .reader-head .btn');if(b)b.onclick=()=>{buildHome();show('home')};
}

/* ---------- ١) الحاسبات ---------- */
let calcTab=0;
function viewCalc(){
  const tabs=[T('مكافأة نهاية الخدمة','End of service'),T('صافي الراتب','Net salary'),T('الإجازة السنوية','Annual leave')];
  const s=mkView('calc',head(T('حاسبات جاهزة','Ready calculators'),'calcBack')+
   '<div class="note-tabs">'+tabs.map((t,i)=>'<button class="note-tab'+(i===calcTab?' active':'')+'" data-ct="'+i+'">'+t+'</button>').join('')+'</div><div id="calcBody"></div>');
  s.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>{calcTab=+b.dataset.ct;viewCalc();show('calc');s.querySelector('.reader-head .btn').onclick=()=>{buildHome();show('home')}});
  [calcEos,calcNet,calcLeave][calcTab]();
}
const fld=(id,lbl,type,v,extra)=>'<label class="cf"><span>'+lbl+'</span><input id="'+id+'" type="'+(type||'number')+'" '+(type==='date'?'':'inputmode="decimal" ')+'value="'+(v==null?'':v)+'" '+(extra||'')+'></label>';
const sel=(id,lbl,opts)=>'<label class="cf"><span>'+lbl+'</span><select id="'+id+'">'+opts.map((o,i)=>'<option value="'+o[0]+'">'+o[1]+'</option>').join('')+'</select></label>';
const note=t=>'<p class="calc-note">'+t+'</p>';
function wire(ids,fn){ids.forEach(i=>{const e=document.getElementById(i);if(e){e.oninput=fn;e.onchange=fn}});fn()}

function diffYMD(a,b){
  let y=b.getFullYear()-a.getFullYear(),m=b.getMonth()-a.getMonth(),d=b.getDate()-a.getDate();
  if(d<0){m--;d+=new Date(b.getFullYear(),b.getMonth(),0).getDate()}
  if(m<0){y--;m+=12}
  return {y,m,d};
}
function eosCalc(wage,y,m,d,type){
  const yrs=y+m/12+d/365;
  const first=Math.min(yrs,5),rest=Math.max(yrs-5,0);
  const full=first*wage/2+rest*wage;
  let share=1;
  if(type==='resign'){share=yrs<2?0:yrs<5?1/3:yrs<10?2/3:1}
  return {yrs,first,rest,full,share,award:full*share};
}
function calcEos(){
  document.getElementById('calcBody').innerHTML='<div class="card">'+
   fld('eWage',T('آخر أجر شهري شامل (أساسي + سكن + بدلات ثابتة)','Last total monthly wage (basic + housing + fixed allowances)'),'number',10000)+
   fld('eStart',T('تاريخ بداية العمل','Start date'),'date','2019-01-01')+
   fld('eEnd',T('تاريخ نهاية العمل','End date'),'date',today())+
   sel('eType',T('سبب إنهاء العلاقة','Reason for ending'),[['end',T('إنهاء من صاحب العمل / انتهاء العقد / حالات المادة ٨١ للعامل','Employer termination / contract end / Art. 81 cases')],['resign',T('استقالة العامل (المادة ٨٥)','Employee resignation (Art. 85)')]])+
   '</div><div class="card calc-out" id="eOut"></div>'+
   note(T('وفق نظام العمل السعودي: المادة ٨٤ (نصف شهر عن كل سنة من أول ٥ سنوات، وشهر عن كل سنة بعدها، مع احتساب أجزاء السنة) والمادة ٨٥ للاستقالة (٠ قبل سنتين، ثلث من ٢ إلى أقل من ٥، ثلثان من ٥ إلى أقل من ١٠، كاملة ١٠ سنوات فأكثر). النتيجة تقديرية للاسترشاد وليست استشارة قانونية.','Per Saudi Labor Law: Art. 84 (half a month per year for the first 5 years, one month per year after, pro-rated for part years) and Art. 85 for resignation (0 under 2 years, one-third from 2 to under 5, two-thirds from 5 to under 10, full at 10+). Estimate only, not legal advice.'));
  wire(['eWage','eStart','eEnd','eType'],()=>{
    const w=val('eWage'),a=new Date(document.getElementById('eStart').value),b=new Date(document.getElementById('eEnd').value);
    const o=document.getElementById('eOut');
    if(!(w>0)||isNaN(a)||isNaN(b)||b<a){o.innerHTML='<div class="muted">'+T('أدخل أجرًا وتواريخ صحيحة (النهاية بعد البداية).','Enter a wage and valid dates (end after start).')+'</div>';return}
    const p=diffYMD(a,b),r=eosCalc(w,p.y,p.m,p.d,document.getElementById('eType').value);
    o.innerHTML='<div class="calc-big">'+fmt(r.award)+' <small>'+T('ريال','SAR')+'</small></div><div class="calc-lbl">'+T('مكافأة نهاية الخدمة المستحقة','End-of-service award due')+'</div>'+
     '<div class="calc-rows">'+
     '<div><span>'+T('مدة الخدمة','Service period')+'</span><b>'+num(p.y)+T(' سنة ',' y ')+num(p.m)+T(' شهر ',' m ')+num(p.d)+T(' يوم',' d')+'</b></div>'+
     '<div><span>'+T('أول ٥ سنوات × نصف شهر','First 5 yrs × ½ month')+'</span><b>'+fmt(r.first*w/2)+'</b></div>'+
     '<div><span>'+T('ما بعد ٥ سنوات × شهر','After 5 yrs × 1 month')+'</span><b>'+fmt(r.rest*w)+'</b></div>'+
     '<div><span>'+T('المكافأة الكاملة','Full award')+'</span><b>'+fmt(r.full)+'</b></div>'+
     '<div><span>'+T('نسبة الاستحقاق','Entitlement share')+'</span><b>'+(r.share===1?T('كاملة','Full'):r.share===0?T('لا شيء (أقل من سنتين)','None (under 2 years)'):r.share>0.5?T('الثلثان','Two-thirds'):T('الثلث','One-third'))+'</b></div></div>';
  });
}
const NAT={sa_old:{r:9.75,l:['سعودي (مشترك قبل يوليو ٢٠٢٤)','Saudi (insured before Jul 2024)']},sa_new:{r:10.75,l:['سعودي جديد (بعد ٣ يوليو ٢٠٢٤) — النسبة من يوليو ٢٠٢٦','New Saudi (after 3 Jul 2024) — rate from Jul 2026']},exp:{r:0,l:['غير سعودي (لا حصة للموظف)','Non-Saudi (no employee share)']}};
function calcNet(){
  document.getElementById('calcBody').innerHTML='<div class="card">'+
   fld('nBasic',T('الراتب الأساسي','Basic salary'),'number',6000)+
   fld('nHouse',T('بدل السكن','Housing allowance'),'number',1500)+
   fld('nTrans',T('بدل النقل','Transport allowance'),'number',500)+
   fld('nOther',T('بدلات أخرى','Other allowances'),'number',0)+
   sel('nNat',T('نوع الموظف','Employee type'),Object.keys(NAT).map(k=>[k,T(NAT[k].l[0],NAT[k].l[1])]))+
   fld('nRate',T('نسبة التأمينات على الموظف %','Employee insurance rate %'),'number',9.75,'step="0.01"')+
   fld('nDed',T('خصومات أخرى (سلف / غياب / جزاءات)','Other deductions (advances / absence / penalties)'),'number',0)+
   '</div><div class="card calc-out" id="nOut"></div>'+
   note(T('التأمينات تُحسب على (الأساسي + السكن) بحد أقصى ٤٥٬٠٠٠ ريال. النسب: ٩٫٧٥٪ (٩٪ معاشات + ٠٫٧٥٪ ساند) للقدامى، و١٠٫٧٥٪ للسعوديين الجدد من يوليو ٢٠٢٦ (٩٫٥٪ → ١٠٪ معاشات + ٠٫٧٥٪). غير السعودي: لا حصة للموظف. عدّل النسبة يدويًا إن تغيّرت.','Insurance is charged on (basic + housing) capped at SAR 45,000. Rates: 9.75% (9% pension + 0.75% SANED) for existing contributors; 10.75% for new Saudis from Jul 2026 (10% pension + 0.75%). Non-Saudi: no employee share. Edit the rate if it changes.'));
  const nat=document.getElementById('nNat');
  nat.onchange=()=>{document.getElementById('nRate').value=NAT[nat.value].r;recalc()};
  const recalc=()=>{
    const b=val('nBasic'),h=val('nHouse'),t=val('nTrans'),o=val('nOther'),rate=val('nRate'),ded=val('nDed');
    const gross=b+h+t+o,base=Math.min(b+h,45000),ins=Math.round(base*rate)/100,tot=ins+ded,net=gross-tot;
    document.getElementById('nOut').innerHTML='<div class="calc-big">'+fmt(net)+' <small>'+T('ريال','SAR')+'</small></div><div class="calc-lbl">'+T('صافي الراتب الشهري','Monthly net pay')+'</div>'+
     '<div class="calc-rows"><div><span>'+T('إجمالي الاستحقاق','Gross pay')+'</span><b>'+fmt(gross)+'</b></div>'+
     '<div><span>'+T('أجر التأمينات (أساسي + سكن)','Insurable wage (basic + housing)')+'</span><b>'+fmt(base)+'</b></div>'+
     '<div><span>'+T('خصم التأمينات','Insurance deduction')+' ('+num(rate)+PCT()+')</span><b>'+fmt(ins)+'</b></div>'+
     '<div><span>'+T('خصومات أخرى','Other deductions')+'</span><b>'+fmt(ded)+'</b></div>'+
     '<div><span>'+T('إجمالي الخصم','Total deductions')+'</span><b>'+fmt(tot)+'</b></div></div>';
  };
  wire(['nBasic','nHouse','nTrans','nOther','nRate','nDed'],recalc);
}
function calcLeave(){
  document.getElementById('calcBody').innerHTML='<div class="card">'+
   fld('lWage',T('الأجر الشهري الشامل','Total monthly wage'),'number',8000)+
   sel('lYears',T('مدة الخدمة المتصلة','Continuous service'),[['21',T('أقل من ٥ سنوات (٢١ يومًا في السنة)','Under 5 years (21 days a year)')],['30',T('٥ سنوات فأكثر (٣٠ يومًا في السنة)','5+ years (30 days a year)')]])+
   fld('lMonths',T('أشهر العمل في سنة الإجازة الحالية (٠–١٢)','Months worked in the current leave year (0–12)'),'number',6,'step="0.5" min="0" max="12"')+
   fld('lTaken',T('أيام الإجازة المأخوذة','Leave days already taken'),'number',3)+
   '</div><div class="card calc-out" id="lOut"></div>'+
   note(T('وفق المادة ١٠٩: ٢١ يومًا في السنة تزيد إلى ٣٠ يومًا بعد ٥ سنوات متصلة. قيمة اليوم = الأجر الشهري ÷ ٣٠. الرصيد يُحسب بالتناسب مع أشهر العمل.','Per Art. 109: 21 days a year, rising to 30 after 5 continuous years. Daily rate = monthly wage ÷ 30. The balance accrues pro rata to months worked.'));
  wire(['lWage','lYears','lMonths','lTaken'],()=>{
    const w=val('lWage'),ent=+document.getElementById('lYears').value,m=Math.min(Math.max(val('lMonths'),0),12),tk=val('lTaken');
    const acc=ent*m/12,bal=acc-tk,day=w/30;
    document.getElementById('lOut').innerHTML='<div class="calc-big">'+num(Math.round(bal*100)/100)+' <small>'+T('يوم','days')+'</small></div><div class="calc-lbl">'+T('رصيد الإجازة المتبقي','Remaining leave balance')+'</div>'+
     '<div class="calc-rows"><div><span>'+T('الاستحقاق السنوي','Yearly entitlement')+'</span><b>'+num(ent)+T(' يوم',' days')+'</b></div>'+
     '<div><span>'+T('المتراكم حتى الآن','Accrued so far')+'</span><b>'+num(Math.round(acc*100)/100)+T(' يوم',' days')+'</b></div>'+
     '<div><span>'+T('المأخوذ','Taken')+'</span><b>'+num(tk)+T(' يوم',' days')+'</b></div>'+
     '<div><span>'+T('قيمة اليوم','Daily rate')+'</span><b>'+fmt(day)+'</b></div>'+
     '<div><span>'+T('بدل الرصيد النقدي','Cash value of balance')+'</span><b>'+fmt(Math.max(bal,0)*day)+'</b></div></div>'+(bal<0?'<p class="calc-note" style="color:var(--bad)">'+T('المأخوذ أكبر من المتراكم: الرصيد سالب.','Taken exceeds accrued: negative balance.')+'</p>':'');
  });
}

/* ---------- ٢) قوالب إكسل ---------- */
const TPLS=[
 {f:'mizan-budget.xlsx',ic:'💰',t:['الموازنة التقديرية السنوية','Annual budget'],d:['١٢ شهرًا: إيرادات ومصروفات وصافي ربح وهامش، مع ورقة تقارن الفعلي بالمقدر وتبين الانحراف.','12 months of income, expenses, net profit and margin, plus a sheet comparing actual to budget with variances.'],i:[['ورقتان: الموازنة، الفعلي مقابل المقدر','Two sheets: budget, actual vs budget'],['خلايا صفراء للإدخال والباقي معادلات','Yellow cells to fill, the rest are formulas'],['هامش الربح وحالة كل بند','Margin and status per line']]},
 {f:'mizan-journal.xlsx',ic:'📒',t:['دفتر اليومية وميزان المراجعة','Journal and trial balance'],d:['سجّل القيود (حتى ٢٠٠ سطر) ويفحص القالب توازن المدين والدائن، ويطلع لك ميزان المراجعة تلقائيًا.','Record entries (up to 200 lines); the template checks debit/credit balance and builds the trial balance automatically.'],i:[['٣ أوراق: اليومية، دليل الحسابات، ميزان المراجعة','3 sheets: journal, chart of accounts, trial balance'],['فحص توازن تلقائي ✔','Automatic balance check ✔'],['فيه أمثلة قيود جاهزة تمسحها وتكتب قيودك','Sample entries included to overwrite']]},
 {f:'mizan-payroll.xlsx',ic:'👥',t:['كشف الرواتب الشهري','Monthly payroll sheet'],d:['حتى ٣٠ موظفًا: أساسي وبدلات وتأمينات وخصومات وصافي، مع إجماليات الكشف.','Up to 30 employees: basic, allowances, insurance, deductions and net pay, with sheet totals.'],i:[['نسبة التأمينات وسقف الأجر قابلان للتعديل','Insurance rate and wage cap are editable'],['صافي كل موظف وإجمالي الكشف','Net per employee and sheet total'],['مناسب للمنشآت الصغيرة','Fits small businesses']]}
];
function viewTpl(){
  mkView('tpl',head(T('قوالب إكسل جاهزة','Ready Excel templates'),'tplBack')+
   '<p class="muted">'+T('قوالب عربية بمعادلات شغالة. نزّل الملف وافتحه في Excel أو Google Sheets، واكتب بياناتك في الخانات الصفراء.','Arabic templates with working formulas. Download and open in Excel or Google Sheets, then type your data in the yellow cells.')+'</p>'+
   TPLS.map(x=>'<div class="card tpl-card"><div class="tpl-h"><span class="ht-ic" style="margin:0">'+x.ic+'</span><div class="card-title" style="margin:0">'+T(x.t[0],x.t[1])+'</div></div>'+
    '<p class="muted" style="margin:8px 0">'+T(x.d[0],x.d[1])+'</p><ul class="tpl-ul">'+x.i.map(i=>'<li>'+T(i[0],i[1])+'</li>').join('')+'</ul>'+
    '<a class="btn tpl-dl" href="templates/'+x.f+'" download>⬇ '+T('تنزيل القالب (xlsx)','Download template (xlsx)')+'</a></div>').join(''));
}

/* ---------- بنك الأسئلة (مشترك) ---------- */
let allQ=null;
async function loadAllQ(){
  if(allQ)return allQ;
  const topics=await (await fetch('data/topics.json')).json();
  const arr=[];
  for(const t of topics){const tp=await getTopic(t.t);tp.questions.forEach((q,i)=>arr.push(Object.assign({},q,{_t:t.t,_i:i})))}
  allQ=arr;return arr;
}
/* ---------- ٣) سؤال اليوم ---------- */
function dayNum(){const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)}
function seeded(n){let s=n>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
async function viewDaily(){
  const s=mkView('daily',head(T('سؤال اليوم','Question of the day'),'dailyBack')+'<div class="card" id="dqBox"><div class="muted">…</div></div>');
  const qs=await loadAllQ();
  const rnd=seeded(7919);const order=qs.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  const dn=dayNum(),q=qs[order[dn%qs.length]];
  const st=LS('mizan_dq')||{streak:0,last:null,done:{},total:0};
  const opts=optsOf(q);
  const sh=shuffle(opts.map((t,ix)=>({t,ix})));
  const doneToday=st.done[dn];
  const box=document.getElementById('dqBox');
  const streakTxt=()=>'<div class="dq-streak">🔥 '+T('سلسلة الأيام: ','Day streak: ')+num(st.streak)+' &nbsp;·&nbsp; ✅ '+T('إجابات صحيحة: ','Correct: ')+num(st.total)+'</div>';
  box.innerHTML='<div class="dq-date">'+new Date().toLocaleDateString(LANG==='ar'?'ar-SA-u-nu-latn':'en-GB',{weekday:'long',day:'numeric',month:'long'})+'</div>'+
   '<div class="q-text">'+esc(pick(q,'q'))+'</div><div id="dqOpts">'+sh.map(o=>'<button class="opt" data-ix="'+o.ix+'">'+esc(o.t)+'</button>').join('')+'</div><div class="q-exp" id="dqExp" style="display:none"></div>'+streakTxt()+
   '<button class="btn ghost" id="dqShare" style="margin-top:10px;display:none">'+T('شارك السؤال','Share')+'</button>';
  const reveal=(ix)=>{
    box.querySelectorAll('#dqOpts .opt').forEach(b=>{const oi=+b.dataset.ix;b.disabled=true;if(oi===q.a)b.classList.add('correct');else if(oi===ix)b.classList.add('wrong');else b.classList.add('dim')});
    const ex=document.getElementById('dqExp');ex.innerHTML='<b>'+(ix===q.a?T('أحسنت، إجابة صحيحة.','Well done, correct answer.'):T('الإجابة الصحيحة: ','The correct answer: ')+esc(opts[q.a]))+'</b><br>'+esc(pick(q,'exp'));ex.style.display='';
    const sb=document.getElementById('dqShare');sb.style.display='';
    sb.onclick=()=>{const u='https://elsayed1334.github.io/mizan/';const txt=T('سؤال اليوم من ميزان:\n','Mizan question of the day:\n')+pick(q,'q')+'\n'+u;if(navigator.share)navigator.share({text:txt}).catch(()=>{});else window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')};
  };
  if(doneToday!=null){reveal(doneToday);return}
  box.querySelectorAll('#dqOpts .opt').forEach(b=>b.onclick=()=>{
    const ix=+b.dataset.ix;
    st.done[dn]=ix;
    const y=st.last!=null&&st.last===dn-1;
    if(st.last!==dn)st.streak=y?st.streak+1:1;
    st.last=dn;if(ix===q.a)st.total=(st.total||0)+1;
    LS('mizan_dq',st);reveal(ix);
    box.querySelector('.dq-streak').outerHTML=streakTxt();
  });
}

/* ---------- ٤) اختبارات سريعة ---------- */
async function viewQuick(){
  const bests=[1,2,3].map(l=>LS('mizan_quick_best_'+l)||0);
  const s=mkView('quick',head(T('اختبارات سريعة','Quick quizzes'),'quickBack')+
   '<p class="muted">'+T('١٠ أسئلة عشوائية من كل المواضيع حسب المستوى، بدون مؤقت وبتصحيح فوري. مفتوحة لك مباشرة.','10 random questions from all topics by level, no timer, instant feedback. Open to you right away.')+'</p>'+
   LVLS.map((l,i)=>'<div class="level-item" data-ql="'+l.n+'"><span class="level-ic">'+l.ic+'</span><span class="level-nm">'+T(l.name,l.namee)+'</span><span class="level-info">'+T('١٠ أسئلة','10 questions')+(bests[i]?' — '+T('أفضل نتيجة ','best ')+num(bests[i])+PCT():'')+'</span></div>').join(''));
  s.querySelectorAll('[data-ql]').forEach(el=>el.onclick=()=>startQuick(+el.dataset.ql));
}
async function startQuick(lvl){
  const qs=(await loadAllQ()).filter(q=>q.lvl===lvl);
  begin(shuffle(qs).slice(0,10),{quick:true,lvl,timed:false});
}
window.startQuick=startQuick;

/* ---------- ٥) السير الذاتية ---------- */
const CVS={
 fresh:{ar:{name:'اسمك الكامل',title:'محاسب مبتدئ',phone:'05XXXXXXXX',email:'name@email.com',city:'الرياض',summary:'خريج محاسبة حديث، شغوف بالدقة والأرقام، متمكن من مبادئ القيد المزدوج وإعداد القوائم المالية الأساسية وبرامج Excel. أبحث عن فرصة تدريب أو وظيفة مبتدئة لتطبيق ما تعلمته وتطوير مهاراتي.',exp:'متدرب محاسبة، شركة (اسم الشركة) — صيف ٢٠٢٦\nتسجيل القيود اليومية ومطابقة كشوف البنك\nمساعدة في إعداد ميزان المراجعة الشهري\nترتيب الفواتير والمستندات المؤيدة',edu:'بكالوريوس المحاسبة، جامعة (اسم الجامعة) — ٢٠٢٦\nتقدير: جيد جدًا',skills:'القيد المزدوج، ميزان المراجعة، Excel (SUMIF, VLOOKUP, Pivot)، الفواتير الإلكترونية، العمل ضمن فريق',certs:'دورة أساسيات المحاسبة المالية\nدورة Excel للمحاسبين',langs:'العربية: لغة الأم\nالإنجليزية: جيد'},
  en:{name:'Your Full Name',title:'Junior Accountant',phone:'+966 5X XXX XXXX',email:'name@email.com',city:'Riyadh',summary:'Recent accounting graduate with strong attention to detail and a solid grasp of double-entry bookkeeping, basic financial statements and Excel. Seeking an internship or entry-level role to apply my training and grow.',exp:'Accounting Intern, (Company name) — Summer 2026\nPosted daily journal entries and reconciled bank statements\nHelped prepare the monthly trial balance\nOrganized invoices and supporting documents',edu:'B.Sc. in Accounting, (University name) — 2026\nGrade: Very Good',skills:'Double entry, Trial balance, Excel (SUMIF, VLOOKUP, Pivot), E-invoicing, Teamwork',certs:'Financial Accounting Fundamentals course\nExcel for Accountants course',langs:'Arabic: Native\nEnglish: Good'}},
 mid:{ar:{name:'اسمك الكامل',title:'محاسب عام',phone:'05XXXXXXXX',email:'name@email.com',city:'الرياض',summary:'محاسب بخبرة ٤ سنوات في المحاسبة العامة والذمم والمطابقات البنكية وإعداد القوائم الشهرية وإقرارات ضريبة القيمة المضافة. أعمل بدقة وألتزم بالمواعيد وأتقن برامج المحاسبة وExcel.',exp:'محاسب عام، شركة (اسم الشركة) — ٢٠٢٢ إلى الآن\nإعداد القيود وإقفال الشهر وإعداد القوائم المالية الشهرية\nإدارة ذمم العملاء والموردين وتقليل التأخر في التحصيل\nتجهيز إقرار ضريبة القيمة المضافة ربع السنوي وتسوية الزكاة\nمطابقة الحسابات البنكية شهريًا\n\nمحاسب، مؤسسة (اسم المؤسسة) — ٢٠٢٠ إلى ٢٠٢٢\nمسك الدفاتر وإصدار الفواتير الإلكترونية',edu:'بكالوريوس المحاسبة، جامعة (اسم الجامعة) — ٢٠١٩',skills:'المحاسبة العامة، الذمم، إقرار القيمة المضافة، الزكاة، Excel المتقدم، برنامج (اسم البرنامج)، المطابقات البنكية',certs:'دورة IFRS للمحاسبين\nدورة ضريبة القيمة المضافة',langs:'العربية: لغة الأم\nالإنجليزية: جيد جدًا'},
  en:{name:'Your Full Name',title:'General Accountant',phone:'+966 5X XXX XXXX',email:'name@email.com',city:'Riyadh',summary:'Accountant with 4 years of experience in general ledger, receivables and payables, bank reconciliations, monthly reporting and VAT returns. Accurate, deadline-driven and strong in accounting software and Excel.',exp:'General Accountant, (Company name) — 2022 to present\nPrepared journal entries, month-end close and monthly financial statements\nManaged customer and supplier accounts and cut collection delays\nPrepared quarterly VAT returns and zakat reconciliation\nReconciled bank accounts monthly\n\nAccountant, (Firm name) — 2020 to 2022\nBookkeeping and e-invoicing',edu:'B.Sc. in Accounting, (University name) — 2019',skills:'General accounting, AR/AP, VAT returns, Zakat, Advanced Excel, (Software name), Bank reconciliation',certs:'IFRS for Accountants course\nVAT course',langs:'Arabic: Native\nEnglish: Very good'}},
 senior:{ar:{name:'اسمك الكامل',title:'مدير مالي',phone:'05XXXXXXXX',email:'name@email.com',city:'جدة',summary:'مدير مالي بخبرة تزيد على ١٠ سنوات في الإشراف على الدورة المحاسبية الكاملة والموازنات والتدفقات النقدية والمراجعة والالتزام بمعايير IFRS ومتطلبات الزكاة والضريبة. قدت فرق محاسبة وحسّنت الرقابة الداخلية ودقة التقارير.',exp:'مدير مالي، شركة (اسم الشركة) — ٢٠٢٠ إلى الآن\nقيادة فريق من ٨ محاسبين وإعداد القوائم المالية وفق IFRS\nإعداد الموازنة السنوية ومتابعة الانحرافات شهريًا\nإدارة التدفقات النقدية والتسهيلات البنكية\nالتنسيق مع المراجع الخارجي وهيئة الزكاة والضريبة\n\nرئيس حسابات، شركة (اسم الشركة) — ٢٠١٥ إلى ٢٠٢٠\nإقفال الحسابات الشهري وتقليص زمن الإقفال من ١٠ إلى ٥ أيام',edu:'بكالوريوس المحاسبة — ٢٠١١\nماجستير إدارة أعمال (اختياري)',skills:'القوائم المالية IFRS، الموازنات، التدفقات النقدية، الرقابة الداخلية، الزكاة والضريبة، قيادة الفرق، تحليل مالي',certs:'(اذكر شهادتك: SOCPA / CMA / ACCA / CPA)',langs:'العربية: لغة الأم\nالإنجليزية: طلاقة'},
  en:{name:'Your Full Name',title:'Finance Manager',phone:'+966 5X XXX XXXX',email:'name@email.com',city:'Jeddah',summary:'Finance manager with 10+ years overseeing the full accounting cycle, budgets, cash flow, audit and compliance with IFRS and zakat/tax rules. Led accounting teams and improved internal controls and reporting accuracy.',exp:'Finance Manager, (Company name) — 2020 to present\nLed a team of 8 accountants; prepared IFRS financial statements\nBuilt the annual budget and tracked variances monthly\nManaged cash flow and bank facilities\nCoordinated with external auditors and ZATCA\n\nChief Accountant, (Company name) — 2015 to 2020\nMonthly close; cut close time from 10 to 5 days',edu:'B.Sc. in Accounting — 2011\nMBA (optional)',skills:'IFRS reporting, Budgeting, Cash flow, Internal control, Zakat and tax, Team leadership, Financial analysis',certs:'(Add your credential: SOCPA / CMA / ACCA / CPA)',langs:'Arabic: Native\nEnglish: Fluent'}}
};
let cvLevel='mid',cvStyle='classic',cvData=null;
const CVF=[['name','الاسم','Name','input'],['title','المسمى الوظيفي','Job title','input'],['phone','الجوال','Phone','input'],['email','البريد','Email','input'],['city','المدينة','City','input'],['summary','نبذة مهنية','Summary','area'],['exp','الخبرات (سطر لكل نقطة، وسطر فارغ بين وظيفة وأخرى، وأول سطر في كل وظيفة هو العنوان)','Experience (one line per point, blank line between jobs, first line of each job is the heading)','area'],['edu','التعليم','Education','area'],['skills','المهارات (افصل بفاصلة)','Skills (comma separated)','input'],['certs','الدورات والشهادات','Courses and certificates','area'],['langs','اللغات','Languages','area']];
function viewCv(){
  cvData=Object.assign({},CVS[cvLevel][LANG]);
  const lv=[['fresh','خريج جديد','Fresh graduate'],['mid','محاسب بخبرة','Experienced accountant'],['senior','مدير مالي','Finance manager']];
  const st=[['classic','كلاسيكي','Classic'],['side','شريط جانبي','Sidebar'],['clean','مبسّط','Minimal']];
  const s=mkView('cv',head(T('قوالب سيرة ذاتية','CV templates'),'cvBack')+
   '<p class="muted">'+T('اختر المستوى والتصميم، عدّل البيانات بنفسك، ثم اضغط طباعة واحفظ كـ PDF. بياناتك تبقى على جهازك ولا تُرسل لأي مكان.','Pick a level and design, edit the text, then press print and save as PDF. Your data stays on your device and is never uploaded.')+'</p>'+
   '<div class="note-tabs" id="cvLv">'+lv.map(x=>'<button class="note-tab'+(x[0]===cvLevel?' active':'')+'" data-lv="'+x[0]+'">'+T(x[1],x[2])+'</button>').join('')+'</div>'+
   '<div class="note-tabs" id="cvSt" style="margin-top:6px">'+st.map(x=>'<button class="note-tab'+(x[0]===cvStyle?' active':'')+'" data-st="'+x[0]+'">'+T(x[1],x[2])+'</button>').join('')+'</div>'+
   '<div class="card cv-form" id="cvForm">'+CVF.map(f=>'<label class="cf"><span>'+T(f[1],f[2])+'</span>'+(f[3]==='area'?'<textarea id="cv_'+f[0]+'" rows="'+(f[0]==='exp'?7:3)+'">':'<input id="cv_'+f[0]+'" type="text" value="')+(f[3]==='area'?esc(cvData[f[0]])+'</textarea>':esc(cvData[f[0]])+'">')+'</label>').join('')+'</div>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn" id="cvPrint">🖨 '+T('طباعة / حفظ PDF','Print / Save PDF')+'</button><button class="btn ghost" id="cvCopy">'+T('نسخ النص','Copy text')+'</button></div>'+
   '<div class="cv-wrap"><div id="cvSheet" class="cv-sheet cv-'+cvStyle+'" dir="'+(LANG==='ar'?'rtl':'ltr')+'"></div></div>');
  s.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{cvLevel=b.dataset.lv;viewCv();show('cv');fixBack('cv')});
  s.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{cvStyle=b.dataset.st;s.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('active',x===b));renderCv()});
  CVF.forEach(f=>{document.getElementById('cv_'+f[0]).oninput=renderCv});
  document.getElementById('cvPrint').onclick=()=>window.print();
  document.getElementById('cvCopy').onclick=()=>{
    const d=readCv();const t=d.name+'\n'+d.title+'\n'+[d.phone,d.email,d.city].filter(Boolean).join(' | ')+'\n\n'+d.summary+'\n\n'+T('الخبرات','Experience')+'\n'+d.exp+'\n\n'+T('التعليم','Education')+'\n'+d.edu+'\n\n'+T('المهارات','Skills')+'\n'+d.skills+'\n\n'+T('الدورات','Courses')+'\n'+d.certs+'\n\n'+T('اللغات','Languages')+'\n'+d.langs;
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{document.getElementById('cvCopy').textContent=T('تم النسخ ✓','Copied ✓')}).catch(()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(e){}a.remove();document.getElementById('cvCopy').textContent=T('تم النسخ ✓','Copied ✓')});
  };
  renderCv();
}
function fixBack(v){const b=document.querySelector('#view-'+v+' .reader-head .btn');if(b)b.onclick=()=>{buildHome();show('home')}}
function readCv(){const d={};CVF.forEach(f=>d[f[0]]=document.getElementById('cv_'+f[0]).value);return d}
function renderCv(){
  const d=readCv(),sh=document.getElementById('cvSheet');if(!sh)return;
  sh.className='cv-sheet cv-'+cvStyle;
  const lines=t=>t.split('\n').filter(x=>x.trim()).map(x=>'<li>'+esc(x)+'</li>').join('');
  const jobs=d.exp.split(/\n\s*\n/).filter(x=>x.trim()).map(b=>{const l=b.split('\n').filter(x=>x.trim());return '<div class="cv-job"><div class="cv-jt">'+esc(l[0])+'</div><ul>'+l.slice(1).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>'}).join('');
  const chips=d.skills.split(/[,،]/).map(x=>x.trim()).filter(Boolean).map(x=>'<span class="cv-chip">'+esc(x)+'</span>').join('');
  const contact='<div class="cv-contact">'+[d.phone,d.email,d.city].filter(Boolean).map(esc).join(' &nbsp;•&nbsp; ')+'</div>';
  const H=(ar,en)=>'<h3>'+T(ar,en)+'</h3>';
  const secs={
    sum:d.summary.trim()?H('نبذة مهنية','Profile')+'<p>'+esc(d.summary)+'</p>':'',
    exp:jobs?H('الخبرات العملية','Experience')+jobs:'',
    edu:d.edu.trim()?H('التعليم','Education')+'<ul>'+lines(d.edu)+'</ul>':'',
    sk:chips?H('المهارات','Skills')+'<div>'+chips+'</div>':'',
    ce:d.certs.trim()?H('الدورات والشهادات','Courses & certificates')+'<ul>'+lines(d.certs)+'</ul>':'',
    lg:d.langs.trim()?H('اللغات','Languages')+'<ul>'+lines(d.langs)+'</ul>':''
  };
  if(cvStyle==='side'){
    sh.innerHTML='<div class="cv-side"><div class="cv-name">'+esc(d.name)+'</div><div class="cv-title">'+esc(d.title)+'</div>'+contact+secs.sk+secs.lg+secs.ce+'</div><div class="cv-body">'+secs.sum+secs.exp+secs.edu+'</div>';
  }else{
    sh.innerHTML='<div class="cv-top"><div class="cv-name">'+esc(d.name)+'</div><div class="cv-title">'+esc(d.title)+'</div>'+contact+'</div>'+secs.sum+secs.exp+secs.edu+secs.sk+secs.ce+secs.lg;
  }
}

/* ---------- اللغة ---------- */
const _al=window.applyLang;
window.applyLang=function(l){_al(l);mkTiles();if(curView&&document.getElementById('view-'+curView)&&document.getElementById('view-'+curView).classList.contains('active')&&curView!=='cv')openView(curView)};
mkTiles();
})();
