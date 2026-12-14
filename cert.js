/* ميزان — شهادات الإتمام: إنشاء + صورة PNG + لينك تحقق
   موديول مستقل: بيستخدم Firebase compat اللي ميزان محمّله أصلاً (firebase.initializeApp في app.js).
   ملاحظة: النشر محتاج مجموعة mz_certs + قواعد Firestore تسمح بقراءة عامة وإنشاء لحساب مسجّل. */
(function (root) {
  'use strict';
  const COL = 'mz_certs';
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const FONT = '"Cairo","Noto Kufi Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif';

  function rnd(n) {
    const b = new Uint8Array(n);
    (root.crypto || { getRandomValues: x => x.forEach((_, i) => x[i] = Math.random() * 256) }).getRandomValues(b);
    let s = '';
    for (const x of b) s += A[x % A.length];
    return s;
  }
  function newId() { return 'MZN-' + rnd(4) + '-' + rnd(4); }
  function verifyUrl(id) {
    return location.origin + location.pathname.replace(/[^/]*$/, '') + 'verify.html?id=' + encodeURIComponent(id);
  }

  function db() {
    try {
      if (root.mdb) return root.mdb;
      if (root.firebase && firebase.apps && firebase.apps.length) return firebase.firestore();
    } catch (e) { }
    return null;
  }
  function auth() {
    try {
      if (root.mauth) return root.mauth;
      if (root.firebase && firebase.apps && firebase.apps.length) return firebase.auth();
    } catch (e) { }
    return null;
  }
  function user() { const a = auth(); return a && a.currentUser ? a.currentUser : null; }

  /* إنشاء/تحديث شهادة على Firestore. بيرجع {id, saved:true} أو {saved:false, reason} */
  async function issue(d) {
    const u = user();
    if (!u) return { saved: false, reason: 'no-auth' };
    const dbx = db();
    if (!dbx) return { saved: false, reason: 'no-db' };
    const id = d.id || newId();
    const doc = {
      id: id,
      name: String(d.name || '').slice(0, 34),
      exam: String(d.exam || '').slice(0, 60),
      detail: String(d.detail || '').slice(0, 60),
      score: Math.max(0, Math.min(100, Math.round(+d.score || 0))),
      total: 100,
      pct: Math.max(0, Math.min(100, Math.round(+d.pct || 0))),
      date: Date.now(),
      uid: u.uid,
      site: 'mizan',
      ts: Date.now()
    };
    await dbx.collection(COL).doc(id).set(doc);
    return { id: id, saved: true };
  }

  async function get(id) {
    const dbx = db();
    if (!dbx) return { error: 'no-db' };
    const snap = await dbx.collection(COL).doc(id).get();
    if (!snap.exists) return { missing: true };
    return { data: snap.data() };
  }

  /* ---------- الرسم ---------- */
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function draw(cv, d) {
    const W = 1240, H = 877;
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const en = d.lang === 'en';
    const L = en
      ? { net: 'ITQAN NETWORK', brand: 'MIZAN', title: 'Certificate of Completion', by: 'Mizan platform certifies that',
          done: (d.pct || 0) >= 60 ? 'has successfully completed' : 'has completed',
          grade: 'Score', num: 'Certificate No.', check: 'Verify', note: 'Training completion certificate - not a professional accreditation' }
      : { net: 'شبكة إتقان', brand: 'ميزان', title: 'شهادة إتمام', by: 'تشهد منصة ميزان بأن',
          done: (d.pct || 0) >= 60 ? 'قد أتمّ بنجاح' : 'قد أتمّ',
          grade: 'الدرجة', num: 'رقم الشهادة', check: 'للتحقق', note: 'شهادة إتمام تدريب — ليست شهادة مهنية معتمدة' };

    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0a1830'); g.addColorStop(.55, '#0e2547'); g.addColorStop(1, '#0a1a33');
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    c.strokeStyle = '#d4a13a'; c.lineWidth = 3; roundRect(c, 28, 28, W - 56, H - 56, 26); c.stroke();
    c.strokeStyle = 'rgba(212,161,58,.35)'; c.lineWidth = 1.5; roundRect(c, 44, 44, W - 88, H - 88, 18); c.stroke();

    c.textAlign = 'center'; c.direction = 'rtl';

    c.fillStyle = '#f0c874'; c.font = '700 30px ' + FONT;
    c.fillText(L.net, W / 2, 120);
    c.fillStyle = 'rgba(240,200,116,.55)'; c.font = '500 18px ' + FONT;
    c.fillText(L.brand, W / 2, 148);

    c.fillStyle = '#ffffff'; c.font = '900 58px ' + FONT;
    c.fillText(L.title, W / 2, 235);

    c.fillStyle = '#c8d6ea'; c.font = '500 24px ' + FONT;
    c.fillText(L.by, W / 2, 300);

    c.fillStyle = '#f0c874'; c.font = '900 62px ' + FONT;
    const nm = (d.name || '').slice(0, 34);
    c.fillText(nm, W / 2, 395);
    c.strokeStyle = 'rgba(240,200,116,.45)'; c.lineWidth = 2;
    const nw = Math.min(W - 260, Math.max(320, c.measureText(nm).width + 90));
    c.beginPath(); c.moveTo(W / 2 - nw / 2, 425); c.lineTo(W / 2 + nw / 2, 425); c.stroke();

    c.fillStyle = '#c8d6ea'; c.font = '500 24px ' + FONT;
    c.fillText(L.done, W / 2, 480);

    c.fillStyle = '#ffffff'; c.font = '800 40px ' + FONT;
    c.fillText((d.exam || '').slice(0, 60), W / 2, 540);

    c.fillStyle = '#f0c874'; c.font = '900 46px ' + FONT;
    c.save(); c.direction = 'ltr'; c.textAlign = 'center';
    c.fillText(String(Math.round(+d.score || 0)) + ' / 100   (' + String(Math.round(+d.pct || 0)) + '%)', W / 2, 615);
    c.restore();
    c.fillStyle = '#9fb3cd'; c.font = '500 21px ' + FONT;
    c.fillText(L.grade, W / 2, 648);

    c.fillStyle = '#c8d6ea'; c.font = '500 23px ' + FONT;
    c.fillText(d.dateAr || '', W / 2, 700);

    if (d.id) {
      c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '700 20px ' + FONT;
      c.fillText(L.num + ': ' + d.id, W / 2, 752);
      c.save(); c.direction = 'ltr'; c.textAlign = 'center';
      c.fillStyle = 'rgba(159,179,205,.8)'; c.font = '500 16px ' + FONT;
      c.fillText(verifyUrl(d.id).replace(/^https?:\/\//, ''), W / 2, 780);
      c.restore();
    }

    c.fillStyle = 'rgba(200,214,234,.5)'; c.font = '500 15px ' + FONT;
    c.fillText(L.note, W / 2, 820);
    return cv;
  }

  function fileName(d) { return 'mizan-cert-' + (d.id || '') + '.png'; }
  function toBlob(cv) { return new Promise(r => cv.toBlob(r, 'image/png')); }

  async function download(cv, d) {
    const blob = await toBlob(cv);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName(d);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function share(cv, d) {
    const blob = await toBlob(cv);
    const file = new File([blob], fileName(d), { type: 'image/png' });
    const txt = 'شهادة إتمام من ميزان — ' + (d.exam || '') + ' — ' + Math.round(+d.score || 0) + '/100\n' + verifyUrl(d.id);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text: txt, title: 'شهادة إتمام — ميزان' }); return 'shared'; } catch (e) { }
    }
    try { await navigator.clipboard.writeText(txt); return 'copied'; } catch (e) { return 'none'; }
  }

  root.MZCERT = { COL, newId, verifyUrl, draw, issue, get, download, share, fileName, user };
})(typeof window !== 'undefined' ? window : globalThis);
