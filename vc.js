/* عداد الزيارات — بيانات GA4 عبر Apps Script */
(function(){
  var EP='https://script.google.com/macros/s/AKfycbyJ2fgOw0l0Mkvzf0h9IZgE2WhPhPOXdp82zp8xK3xNVgHke8hcie2Ss_nICb2nmUtq/exec?prop=mizan';
  var el=document.createElement('div');
  el.id='vcWidget';
  el.style.cssText='position:fixed;bottom:14px;inset-inline-start:14px;z-index:9999;background:rgba(17,24,39,.92);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:7px 14px;font-size:12.5px;line-height:1.5;font-family:inherit;box-shadow:0 4px 14px rgba(0,0,0,.25);direction:rtl;display:none;backdrop-filter:blur(4px)';
  el.innerHTML='<span style="opacity:.85">👁️ إجمالي الزيارات: <b id="vcTotal">—</b></span><span style="margin:0 8px;opacity:.35">|</span><span style="opacity:.85">🟢 النشطون الآن: <b id="vcActive">—</b></span>';
  function load(){
    fetch(EP+'&_='+Date.now()).then(function(r){return r.json()}).then(function(d){
      document.getElementById('vcTotal').textContent=Number(d.total||0).toLocaleString('ar-EG');
      document.getElementById('vcActive').textContent=Number(d.active||0).toLocaleString('ar-EG');
      el.style.display='block';
    }).catch(function(){el.style.display='none'});
  }
  function start(){document.body.appendChild(el);load();setInterval(load,30000)}
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
