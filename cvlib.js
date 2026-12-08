/* ميزان — مكتبة السيرة الذاتية: تحليل النص، فحص ATS، تصدير Word (docx) وقراءة docx. كلها على جهازك بدون رفع. */
(function(root){
'use strict';
const BUL=/^[\s\u200f\u200e]*[-•*·▪●■◦–—●○✓➢►]+\s*/;
const SEC={
 sum:/^(professional\s+|career\s+)?(summary|profile|objective|about(\s+me)?)\b|^(نبذة|ملخص|الهدف|عن\s*نفسي|نبذه)/i,
 exp:/^(work\s+|professional\s+)?(experience|employment|work\s+history|career\s+history)\b|^(الخبرات?|خبرات|الخبره|الخبرة|الخبرات العملية|الخبرة العملية|السجل الوظيفي)/i,
 edu:/^(education|academic|qualifications?)\b|^(التعليم|المؤهلات?|المؤهل|الدراسة|التحصيل)/i,
 skills:/^(technical\s+|key\s+|core\s+)?(skills|competenc)|^(المهارات|مهارات|الكفاءات)/i,
 certs:/^(certifications?|certificates?|courses|training|licen[cs]es?)\b|^(الدورات|دورات|الشهادات|شهادات|التدريب)/i,
 langs:/^languages?\b|^(اللغات|لغات)/i
};
const DATE=/((19|20)\d{2})|present|current|الآن|الحالي|حتى\s*الان|\u0660|[٠-٩]{4}/i;
const EMAIL=/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE=/(\+?\d[\d\s().-]{7,}\d)/;
function clean(l){return l.replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/\s+$/,'').replace(/^\s+/,'')}
function headingOf(l){
  const t=l.replace(/[:：\-–—_=*#|]+$/,'').replace(/^[#*\s]+/,'').trim();
  if(!t||t.length>38||/\d{3,}/.test(t))return null;
  for(const k in SEC) if(SEC[k].test(t)) return k;
  return null;
}
function parse(text){
  const raw=String(text||'').replace(/\r/g,'').split('\n').map(clean);
  const d={name:'',title:'',phone:'',email:'',city:'',summary:'',exp:'',edu:'',skills:'',certs:'',langs:''};
  const buckets={head:[],sum:[],exp:[],edu:[],skills:[],certs:[],langs:[]};
  let cur='head',found=0;
  for(const l of raw){
    const h=l?headingOf(l):null;
    if(h){cur=h;found++;continue}
    buckets[cur].push(l);
  }
  // header
  const hl=buckets.head.filter(Boolean);
  const rest=[];
  hl.forEach(l=>{
    const em=l.match(EMAIL);if(em&&!d.email)d.email=em[0];
    let r=l.replace(EMAIL,' ');
    const ph=r.match(PHONE);if(ph&&!d.phone&&ph[0].replace(/\D/g,'').length>=9){d.phone=ph[0].trim();r=r.replace(ph[0],' ')}
    const parts=r.split(/[|•·,،\u2022]+|\s{2,}|\s[-–—]\s/).map(x=>x.replace(/^[\s:؛;]+|[\s:؛;]+$/g,'').replace(/^(phone|mobile|tel|email|e-mail|الجوال|الهاتف|البريد|جوال)\s*[:：]?\s*/i,'')).filter(x=>x&&x.length>1);
    parts.forEach(p=>rest.push(p));
  });
  if(rest.length){d.name=rest[0]}
  if(rest.length>1){d.title=rest[1]}
  if(rest.length>2){d.city=rest[2]}
  // summary
  d.summary=buckets.sum.filter(Boolean).join(' ');
  // experience: header lines vs bullets
  const out=[];let first=true,inJob=false;
  buckets.exp.forEach(l=>{
    if(!l){if(out.length&&out[out.length-1]!=='')inJob=false;return}
    const isB=BUL.test(l);
    const t=l.replace(BUL,'').trim();
    const isHead=!isB&&(DATE.test(t)&&t.length<110||/\s(—|–|\sat\s|@)\s?/.test(t)&&t.length<90)&&!/[.؟!]$/.test(t);
    if(isHead){if(out.length&&out[out.length-1]!=='')out.push('');out.push(t);inJob=true}
    else{out.push(t)}
  });
  d.exp=out.join('\n').replace(/\n{3,}/g,'\n\n').trim();
  const lst=a=>a.filter(Boolean).map(x=>x.replace(BUL,'').trim()).filter(Boolean).join('\n');
  d.edu=lst(buckets.edu);d.certs=lst(buckets.certs);d.langs=lst(buckets.langs);
  d.skills=buckets.skills.filter(Boolean).join(',').split(/[,،|•·;؛\n]+/).map(x=>x.replace(BUL,'').trim()).filter(Boolean).join(', ');
  if(!found){d.summary='';d.exp=raw.filter(Boolean).slice(hl.length?Math.min(3,hl.length):0).join('\n')}
  d._headings=found;
  return d;
}
/* ---------- فحص ATS ---------- */
const VERBS_EN='prepared managed reconciled reduced improved led implemented analyzed analysed reviewed processed audited developed streamlined reported closed coordinated monitored negotiated increased designed automated maintained issued filed supervised trained achieved cut delivered controlled budgeted forecasted posted verified created built handled oversaw ensured established recorded cleared tracked updated resolved saved launched migrated consolidated compiled initiated executed assessed optimized optimised'.split(' ');
const WEAK_EN=/^(responsible for|duties (included|include)|tasked with|helped|worked on|assisted with|in charge of|participated in)/i;
const WEAK_AR=/^(مسؤول|مسئول|المسؤول|المسئول|مهام|قمت|كنت|ساعدت|المشاركة|مشاركة)/;
const VERBS_AR=/^(أعدد|اعدد|راجع|خفض|حسن|قد|نفذ|طبق|حلل|أدر|ادر|أصدر|اصدر|أنجز|انجز|أشرف|اشرف|درب|طور|وفر|أغلق|اغلق|تابع|رتب|سجل|صمم|أتمت|اتمت|حصل|زاد|نسق|أجر|اجر|أسس|اسس|سوي|سدد|قارن|وثق|اعتمد|حقق|ضبط|عالج|دقق|احتسب|أنشأ|انشأ|بنيت|نظم)/;
const KW={
 core:[['IFRS',/ifrs|المعايير الدولية/i],['Excel',/excel|اكسل|إكسل/i],['Financial statements',/financial statements|القوائم المالية/i],['VAT',/\bvat\b|ضريبة القيمة المضافة|القيمة المضافة/i],['Zakat',/zakat|زكاة|الزكاة/i],['ZATCA',/zatca|الزكاة والضريبة والجمارك|هيئة الزكاة/i],['Reconciliation',/reconcil|تسوية|مطابق/i],['General ledger',/general ledger|\bgl\b|دفتر الأستاذ|الأستاذ العام/i],['ERP / accounting software',/\berp\b|sap|oracle|odoo|quickbooks|qoyod|zoho|xero|dynamics|قيود|دفترة|برنامج محاسب/i],['Month-end close',/month.?end|closing|إقفال|اقفال|قفل/i]],
 apar:[['Accounts payable',/accounts payable|\bap\b|الدائنون|ذمم دائنة|الموردين/i],['Accounts receivable',/accounts receivable|\bar\b|المدينون|ذمم مدينة|العملاء/i],['Invoicing',/invoic|فواتير|فاتورة/i],['Bank reconciliation',/bank reconcil|تسوية بنك|مطابقة بنك|مطابقات بنك/i],['Payment processing',/payment|payroll|مدفوعات|سداد|رواتب/i],['Aging',/aging|ageing|أعمار الديون|اعمار الديون/i]],
 aud:[['Internal audit',/internal audit|مراجعة داخلية/i],['External audit',/external audit|مراجعة خارجية/i],['Risk assessment',/risk|مخاطر/i],['Internal controls',/internal control|ضوابط|رقابة داخلية/i],['Audit working papers',/working papers|أوراق عمل|اوراق عمل/i],['ISA',/\bisa\b|معايير المراجعة/i],['Sampling',/sampling|عينات/i],['Audit reports',/audit report|تقرير مراجعة|تقارير المراجعة/i]],
 mgr:[['Budgeting',/budget|موازن/i],['Forecasting',/forecast|توقعات|تنبؤ/i],['Variance analysis',/variance|انحراف/i],['Cash flow',/cash flow|تدفقات نقدية|التدفق النقدي/i],['Cost accounting',/cost account|تكاليف|التكلفة/i],['KPIs / reporting',/kpi|management report|تقارير إدارية|مؤشرات/i],['Team leadership',/lead|supervis|team|قيادة|إشراف|فريق/i],['Internal controls',/internal control|ضوابط|رقابة داخلية/i]],
 zakat:[['Zakat return',/zakat (return|declaration)|إقرار الزكاة|الإقرار الزكوي|الاقرار الزكوي/i],['VAT returns',/vat return|إقرار ضريبة|الإقرارات الضريبية|إقرارات ضريبة/i],['Withholding tax',/withholding|استقطاع/i],['E-invoicing (Fatoora)',/e-?invoic|fatoora|الفوترة الإلكترونية|فاتورة إلكترونية|فاتورة الكترونية|الفوترة الالكترونية/i],['Tax assessment',/assessment|ربط|فحص|اعتراض/i],['Transfer pricing',/transfer pricing|التسعير التحويلي/i]]
};
function kwSet(role){return KW.core.concat(role&&KW[role]?KW[role]:KW.apar.slice(0,3))}
function bulletsOf(d){
  const arr=[];String(d.exp||'').split(/\n\s*\n/).filter(x=>x.trim()).forEach(b=>{const l=b.split('\n').filter(x=>x.trim());l.slice(1).forEach(x=>arr.push(x.replace(BUL,'').trim()))});
  return arr;
}
function startsStrong(b){
  const w=b.split(/\s+/)[0].toLowerCase().replace(/[^a-z\u0600-\u06ff]/g,'');
  if(/^[a-z]+$/.test(w))return VERBS_EN.indexOf(w)>=0;
  return VERBS_AR.test(w);
}
function startsWeak(b){return WEAK_EN.test(b)||WEAK_AR.test(b)}
function hasNum(b){return /[0-9٠-٩]|%|٪/.test(b)}
function analyze(d,role,T){
  T=T||((a,e)=>a);
  const checks=[];let score=0;
  const add=(pts,max,ok,title,tip)=>{score+=ok===true?pts:ok===false?0:Math.round(pts*ok);checks.push({max,st:ok===true?'ok':(ok===false?'bad':'mid'),title,tip})};
  // contact
  add(5,5,!!d.name.trim(),T('الاسم موجود','Name present'),T('اكتب اسمك الكامل في أول سطر.','Put your full name on the first line.'));
  add(5,5,/@/.test(d.email),T('بريد إلكتروني واضح','Clear email'),T('أضف بريدًا مهنيًا بسيطًا (الاسم فقط، بدون أرقام كتير).','Add a simple professional email.'));
  add(5,5,d.phone.replace(/\D/g,'').length>=9,T('رقم جوال','Phone number'),T('أضف رقم جوال بصيغة دولية مثل +9665XXXXXXXX.','Add a phone number, e.g. +9665XXXXXXXX.'));
  // headings
  const hs=[['exp',T('الخبرات','Experience')],['edu',T('التعليم','Education')],['skills',T('المهارات','Skills')]];
  hs.forEach(h=>add(5,5,!!String(d[h[0]]||'').trim(),T('قسم ','Section: ')+h[1],T('أنظمة ATS بتدور على عناوين قياسية. أضف قسم '+h[1],'ATS looks for standard headings. Add '+h[1])));
  // summary
  const sw=d.summary.trim()?d.summary.trim().split(/\s+/).length:0;
  add(10,10,sw>=25&&sw<=75?true:(sw>0?0.5:false),T('نبذة مهنية (٢٥ إلى ٧٥ كلمة)','Summary (25 to 75 words)')+(sw?' · '+sw+T(' كلمة',' words'):''),sw?T('خليها ٣ إلى ٤ جمل: سنين الخبرة + التخصص + أهم إنجاز + الأدوات.','Keep it to 3-4 sentences: years + specialty + top result + tools.'):T('أضف نبذة قصيرة بأول السيرة.','Add a short summary at the top.'));
  // bullets
  const bl=bulletsOf(d);
  const strong=bl.filter(startsStrong).length,weak=bl.filter(startsWeak),quant=bl.filter(hasNum).length;
  const rs=bl.length?strong/bl.length:0,rq=bl.length?quant/bl.length:0;
  add(20,20,bl.length?Math.min(1,rs/0.7):false,T('نقاط تبدأ بفعل إنجاز','Bullets start with an action verb')+(bl.length?' · '+strong+'/'+bl.length:''),T('ابدأ كل نقطة بفعل ماضٍ قوي مثل: أعددت، راجعت، خفّضت، نفّذت. وتجنب «مسؤول عن» و«قمت بـ».','Start each bullet with a strong verb: Prepared, Reconciled, Reduced... avoid "Responsible for".'));
  add(20,20,bl.length?Math.min(1,rq/0.4):false,T('إنجازات بأرقام','Quantified achievements')+(bl.length?' · '+quant+'/'+bl.length:''),T('ضيف رقم لكل نقطة تقدر عليها: عدد فواتير، نسبة توفير، مدة إقفال، حجم موازنة.','Add a number where you can: invoices, % saved, close days, budget size.'));
  // keywords
  const all=[d.title,d.summary,d.exp,d.edu,d.skills,d.certs].join('\n');
  const ks=kwSet(role);const found=ks.filter(k=>k[1].test(all)),missing=ks.filter(k=>!k[1].test(all));
  add(20,20,found.length/ks.length>=0.6?true:found.length/ks.length/0.6,T('كلمات مفتاحية للوظيفة','Role keywords')+' · '+found.length+'/'+ks.length,T('ضيف الكلمات الناقصة اللي بتنطبق عليك فعلًا في المهارات أو الخبرات (متكتبش حاجة مش بتعرفها).','Add missing keywords that truly apply to you (never claim skills you lack).'));
  // extras (no points): first person, long bullets
  const long=bl.filter(b=>b.split(/\s+/).length>30).length;
  const fp=bl.filter(b=>/^(i|my|we)\s/i.test(b)).length;
  const warns=[];
  if(long)warns.push(T(long+' نقطة أطول من ٣٠ كلمة: قصّرها لسطرين.',long+' bullets are over 30 words: shorten to two lines.'));
  if(fp)warns.push(T('تجنب ضمير المتكلم (أنا/نحن) في النقاط.','Avoid first-person pronouns in bullets.'));
  if(bl.length>0&&bl.length<3)warns.push(T('أضف ٣ إلى ٥ نقاط لكل وظيفة.','Add 3 to 5 bullets per job.'));
  return {score:Math.min(100,score),checks,found:found.map(k=>k[0]),missing:missing.map(k=>k[0]),weak:bl.filter(b=>startsWeak(b)||!startsStrong(b)).slice(0,6).map(b=>({b,weak:startsWeak(b),num:!hasNum(b)})),warns,bullets:bl.length};
}
/* ---------- نص خام ---------- */
function toText(d,ar){
  const H=(a,e)=>ar?a:e,L=[];
  L.push(d.name,d.title,[d.phone,d.email,d.city].filter(Boolean).join(' | '),'');
  if(d.summary.trim())L.push(H('نبذة مهنية','PROFESSIONAL SUMMARY'),d.summary,'');
  if(d.exp.trim())L.push(H('الخبرات العملية','WORK EXPERIENCE'),d.exp,'');
  if(d.edu.trim())L.push(H('التعليم','EDUCATION'),d.edu,'');
  if(d.skills.trim())L.push(H('المهارات','SKILLS'),d.skills,'');
  if(d.certs.trim())L.push(H('الدورات والشهادات','CERTIFICATIONS'),d.certs,'');
  if(d.langs.trim())L.push(H('اللغات','LANGUAGES'),d.langs,'');
  return L.join('\n');
}
/* ---------- docx ---------- */
function xe(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function enc(s){return new TextEncoder().encode(s)}
const CRC=(function(){const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){
  const parts=[],cd=[];let off=0;
  const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255];
  files.forEach(f=>{
    const nm=enc(f[0]),data=typeof f[1]==='string'?enc(f[1]):f[1],c=crc32(data);
    const lh=new Uint8Array([0x50,0x4b,3,4,20,0,0,8,0,0,0,0,0x21,0,...u32(c),...u32(data.length),...u32(data.length),...u16(nm.length),0,0]);
    parts.push(lh,nm,data);
    cd.push(new Uint8Array([0x50,0x4b,1,2,20,0,20,0,0,8,0,0,0,0,0x21,0,...u32(c),...u32(data.length),...u32(data.length),...u16(nm.length),0,0,0,0,0,0,0,0,0,0,0,0,...u32(off)]),nm);
    off+=lh.length+nm.length+data.length;
  });
  let cs=0;cd.forEach(x=>cs+=x.length);
  const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cs),...u32(off),0,0]);
  const all=parts.concat(cd,[end]);let n=0;all.forEach(x=>n+=x.length);
  const out=new Uint8Array(n);let p=0;all.forEach(x=>{out.set(x,p);p+=x.length});return out;
}
function docx(d,ar,acc){
  const AC=(/^#[0-9a-f]{6}$/i.test(acc||'')?acc.slice(1):'1E3A5F').toUpperCase();
  const H=(a,e)=>ar?a:e;
  const bidi=ar?'<w:bidi/>':'';
  const rt=ar?'<w:rtl/>':'';
  const font='<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>';
  const run=(t,o)=>{o=o||{};return '<w:r><w:rPr>'+font+(o.b?'<w:b/><w:bCs/>':'')+rt+'<w:color w:val="'+(o.c||'111111')+'"/><w:sz w:val="'+(o.sz||21)+'"/><w:szCs w:val="'+(o.sz||21)+'"/></w:rPr><w:t xml:space="preserve">'+xe(t)+'</w:t></w:r>'};
  const para=(t,o)=>{o=o||{};return '<w:p><w:pPr>'+bidi+(o.h?'<w:keepNext/>':'')+'<w:spacing w:before="'+(o.before||0)+'" w:after="'+(o.after==null?40:o.after)+'"/>'+(o.ind?'<w:ind w:'+(ar?'right':'left')+'="'+o.ind+'" w:hanging="220"/>':'')+(o.jc?'<w:jc w:val="'+o.jc+'"/>':'')+(o.line?'<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="'+AC+'"/></w:pBdr>':'')+'</w:pPr>'+(t?run(t,o):'')+'</w:p>'};
  const P=[];
  P.push(para(d.name,{b:1,sz:36,c:AC,after:20}));
  if(d.title)P.push(para(d.title,{b:1,sz:24,c:AC,after:20}));
  const ct=[d.phone,d.email,d.city].filter(Boolean).join('  |  ');if(ct)P.push(para(ct,{sz:20,c:'444444',after:100}));
  const sec=(a,e)=>P.push(para(H(a,e),{b:1,sz:23,c:AC,before:160,after:60,line:1,h:1}));
  const lines=t=>String(t).split('\n').map(x=>x.replace(BUL,'').trim()).filter(Boolean);
  if(d.summary.trim()){sec('نبذة مهنية','Professional Summary');P.push(para(d.summary.trim()))}
  if(d.exp.trim()){sec('الخبرات العملية','Work Experience');String(d.exp).split(/\n\s*\n/).filter(x=>x.trim()).forEach(b=>{const l=b.split('\n').filter(x=>x.trim());P.push(para(l[0],{b:1,before:80,after:20}));l.slice(1).forEach(x=>P.push(para('•  '+x.replace(BUL,''),{ind:360,after:20})))})}
  if(d.edu.trim()){sec('التعليم','Education');lines(d.edu).forEach(x=>P.push(para(x)))}
  if(d.skills.trim()){sec('المهارات','Skills');P.push(para(d.skills.split(/[,،]/).map(x=>x.trim()).filter(Boolean).join('  •  ')))}
  if(d.certs.trim()){sec('الدورات والشهادات','Certifications and Courses');lines(d.certs).forEach(x=>P.push(para(x)))}
  if(d.langs.trim()){sec('اللغات','Languages');lines(d.langs).forEach(x=>P.push(para(x)))}
  const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document '+NS+'><w:body>'+P.join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="1000" w:bottom="900" w:left="1000" w:header="500" w:footer="500" w:gutter="0"/>'+(ar?'<w:bidi/>':'')+'</w:sectPr></w:body></w:document>';
  return zip([
   ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
   ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
   ['word/document.xml',doc]
  ]);
}
async function readDocx(buf){
  const b=new Uint8Array(buf),dv=new DataView(buf);
  let e=-1;for(let i=b.length-22;i>=Math.max(0,b.length-70000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error('zip');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);
  for(let i=0;i<n;i++){
    const method=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(b.subarray(p+46,p+46+nl));
    if(name==='word/document.xml'){
      const ln=dv.getUint16(lo+26,true),lx=dv.getUint16(lo+28,true),st=lo+30+ln+lx;
      let data=b.subarray(st,st+csz);
      if(method===8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(data);w.close();data=new Uint8Array(await new Response(ds.readable).arrayBuffer())}
      let x=new TextDecoder().decode(data);
      x=x.replace(/<\/w:p>/g,'\n').replace(/<w:tab\/>/g,' ').replace(/<w:br\/>/g,'\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
      return x;
    }
    p+=46+nl+xl+cl;
  }
  throw new Error('nodoc');
}
root.CVLIB={parse,analyze,toText,docx,readDocx,KWROLES:['apar','aud','mgr','zakat']};
if(typeof module!=='undefined')module.exports=root.CVLIB;
})(typeof window!=='undefined'?window:globalThis);
