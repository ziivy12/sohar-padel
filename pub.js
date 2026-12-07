/* ================= PUBLIC PAGE ================= */
const st = { day: key(today0()), month: today0(), dur: 60, start: null, pay: 'bank' };
const maxDay = () => addD(today0(), S().ahead - 1);

function renderStatic(){
  const s = S();
  $('chipHours').textContent = 'يوميًا من ' + hourTxt(s.open) + ' إلى ' + hourTxt(s.close);
  $('chipPrice').textContent = 'من ' + AR(Math.min(...durs().map(priceOf))) + ' ر.ع';
  $('infHours').textContent = hourTxt(s.open) + ' – ' + hourTxt(s.close);
  $('infPrice').innerHTML = durs().map(d => `<li><span>${d===60?'ساعة':d===90?'ساعة ونص':d===120?'ساعتين':AR(d)+' دقيقة'} <em>(${AR(d)} د)</em></span><b>${AR(priceOf(d))} ر.ع</b></li>`).join('');
  $('notice').textContent = s.note || '';
  $('bankNum').value = s.bank;
  $('bankName').textContent = s.bankName || '';
  $('bankNameBox').classList.toggle('hide', !s.bankName);
  $('ftWa').href = 'https://wa.me/' + s.wa;
  document.querySelectorAll('.map-link').forEach(a => { a.href = s.map || '#'; a.classList.toggle('hide', !s.map); });
  if (!durs().includes(st.dur)) st.dur = durs()[0];
}

function renderCal(){
  const m = st.month, first = new Date(m.getFullYear(), m.getMonth(), 1), t0 = today0(), mx = maxDay();
  $('mLbl').textContent = MN[m.getMonth()] + ' ' + AR(m.getFullYear());
  $('mPrev').disabled = first <= new Date(t0.getFullYear(), t0.getMonth(), 1);
  $('mNext').disabled = new Date(m.getFullYear(), m.getMonth()+1, 1) > mx;
  let h = ['ح','ن','ث','ر','خ','ج','س'].map(w => `<div class="wd">${w}</div>`).join('');
  for (let i=0; i<first.getDay(); i++) h += '<div></div>';
  const days = new Date(m.getFullYear(), m.getMonth()+1, 0).getDate();
  for (let d=1; d<=days; d++){
    const dt = new Date(m.getFullYear(), m.getMonth(), d), k = key(dt);
    const off = dt < t0 || dt > mx || S().closed.includes(k);
    h += `<button class="d${k===key(t0)?' today':''}${k===st.day?' on':''}" data-k="${k}" ${off?'disabled':''} aria-label="${dateTxt(k)}">${AR(d)}</button>`;
  }
  $('cal').innerHTML = h;
  $('dayLbl').textContent = dateTxt(st.day);
}

function renderDurs(){
  $('durs').innerHTML = durs().map(d => `<button class="dur${d===st.dur?' on':''}" data-d="${d}"><b>${AR(d)}</b><small>دقيقة</small><div class="pr">${AR(priceOf(d))} ر.ع</div></button>`).join('');
}

function renderSlots(){
  if (!loaded){ $('slotsBox').innerHTML = '<div class="empty">جاري تحميل الأوقات…</div>'; return; }
  const occ = occupied(st.day), now = nowMs(), o = openMin(), c = closeMin();
  const groups = [['العصر والمغرب',0,19*60],['الليل',19*60,24*60],['بعد منتصف الليل',24*60,48*60]];
  let h = '';
  groups.forEach(([title,a,b]) => {
    let g = '';
    for (let s=Math.max(a,o); s<Math.min(b,c); s+=30){
      const f = fmt(s); let cls = 'slot', ok = false;
      if (slotMs(st.day, s) < now) cls += ' past';
      else if (occ.has(s)) cls += ' booked';
      else if (!fits(st.day, s, st.dur)) cls += ' short';
      else ok = true;
      if (st.start!==null){ if (s===st.start) cls += ' on'; else if (s>st.start && s<st.start+st.dur) cls += ' in'; }
      g += `<button class="${cls}" ${ok?`data-s="${s}"`:'disabled'}>${f.t}<small>${f.p}</small></button>`;
    }
    if (g) h += `<div class="period">${title}</div><div class="slots">${g}</div>`;
  });
  $('slotsBox').innerHTML = h || '<div class="empty">لا توجد أوقات في هذا اليوم</div>';
}

function update(){
  const ok = st.start!==null;
  $('sumPrice').innerHTML = AR(ok ? priceOf(st.dur) : 0) + ' <em>ر.ع</em>';
  $('sumTxt').textContent = ok ? `${dateTxt(st.day)} · ${fmt(st.start).s} – ${fmt(st.start+st.dur).s}` : 'اختر الوقت للمتابعة';
  $('cta').disabled = !ok;
}
function refreshPub(){ renderStatic(); renderCal(); renderDurs(); renderSlots(); update(); renderMe(); }

/* ---- customer profile & my bookings ---- */
const tStart = b => slotMs(b.date, b.start);
const tEnd = b => slotMs(b.date, b.start + b.dur);
let myBk = [], loaded = false;
const myList = () => me ? myBk.filter(b => b.phone===me.phone && b.status!=='blocked') : [];
const MSG = { pending:'بانتظار تأكيد الإدارة، الحالة بتتغير هنا أول ما يتأكد.', confirmed:'حجزك مؤكد ✅ نشوفك في الملعب!', cancelled:'تم إلغاء هذا الحجز.' };
function renderMe(){
  const has = !!me;
  $('meBox').classList.toggle('hide', !has); $('meFields').classList.toggle('hide', has);
  if (has){ $('meAv').textContent = me.name.trim()[0] || '؟'; $('meName').textContent = me.name; $('mePhone').textContent = '+968 ' + me.phone; }
  const now = nowMs(), upc = myList().filter(b => b.status!=='cancelled' && tEnd(b) > now).sort((a,b) => tStart(a)-tStart(b));
  $('mineCount').textContent = upc.length ? AR(upc.length) : '';
  const n = upc[0];
  $('upBox').classList.toggle('hide', !n);
  if (n){ const [lbl,c,bg] = ST[n.status];
    $('upBox').style.cssText = `--sc:${c};--sb:${bg}`;
    $('upBox').innerHTML = `<span class="dot"></span><div><b>حجزك القادم: ${dateTxt(n.date)}</b><small>${fmt(n.start).s} – ${fmt(n.start+n.dur).s}</small></div><em>${lbl}</em>`; }
  // notify status changes
  myList().forEach(b => { if (seen[b.id] && seen[b.id]!==b.status){
      const when = dateTxt(b.date) + ' · ' + fmt(b.start).s + ' – ' + fmt(b.start+b.dur).s;
      const [t, body] = b.status==='confirmed' ? ['✅ تم تأكيد حجزك', when + ' · نشوفك في الملعب!']
        : b.status==='cancelled' ? ['❌ تم إلغاء حجزك', when + ' · للاستفسار تواصل معنا على الواتساب'] : ['تم تحديث حجزك', when];
      toast(t + ' ' + dateTxt(b.date)); }
    seen[b.id] = b.status; });
  saveMe();
  if ($('ovMine').classList.contains('show')) renderMine();
}
function renderMine(){
  $('mineLogin').classList.toggle('hide', !!me);
  if (!me){ $('mineList').innerHTML = ''; return; }
  const now = nowMs(), all = myList();
  const up = all.filter(b => tEnd(b) > now && b.status!=='cancelled').sort((a,b) => tStart(a)-tStart(b));
  const old = all.filter(b => !up.includes(b)).sort((a,b) => tStart(b)-tStart(a)).slice(0,10);
  const card = (b, isOld) => { const [lbl,c,bg] = ST[b.status];
    const active = !isOld && (b.status==='pending' || b.status==='confirmed');
    const canCancel = active && b.mine && tStart(b) - now > 2*3600000;
    const waCx = active && !canCancel ? `https://wa.me/${S().wa}?text=${encodeURIComponent('أبغى ألغي أو أعدّل حجزي رقم ' + b.id + ' (' + dateTxt(b.date) + ' ' + fmt(b.start).s + ')')}` : '';
    return `<div class="mb${isOld?' old':''}" style="--sc:${c};--sb:${bg}">
      <div class="mb-h"><b>${dateTxt(b.date)}</b><span class="badge">${lbl}</span></div>
      <div class="tm"><bdi>${fmt(b.start).s}</bdi> – <bdi>${fmt(b.start+b.dur).s}</bdi></div>
      <p>${AR(b.dur)} دقيقة · ${AR(b.price)} ر.ع · ${b.pay==='cash'?'كاش':'تحويل بنكي'} · ${esc(b.id)}</p>
      ${isOld?'':`<p>${MSG[b.status]}</p>`}
      ${canCancel?`<button class="x" data-cx="${b.id}">إلغاء الحجز</button>`:''}${waCx?`<a class="x xw" target="_blank" href="${waCx}">للإلغاء أو التعديل راسلنا على الواتساب</a>`:''}</div>`; };
  $('mineList').innerHTML = (up.length ? up.map(b => card(b,false)).join('') : '<div class="empty">ما عندك حجوزات قادمة</div>')
    + (old.length ? '<div class="sec">حجوزات سابقة</div>' + old.map(b => card(b,true)).join('') : '');
}
async function openMine(){ renderMine(); $('ovMine').classList.add('show'); await loadMine(); renderMe(); renderMine(); }
$('mineBtn').onclick = openMine; $('upBox').onclick = openMine;
$('mineClose').onclick = () => $('ovMine').classList.remove('show');
$('ovMine').onclick = e => { if (e.target.id==='ovMine') $('ovMine').classList.remove('show'); };
$('mineGo').onclick = async () => { const p = $('minePhone').value.trim();
  if (!/^[79]\d{7}$/.test(p)){ toast('رقم الهاتف غير صحيح'); return; }
  let list; try { list = await rpc('padel_my', { p_phone: p, p_dev: DEV }); } catch(e){ toast(e.msg); return; }
  if (!list.length){ toast('ما لقينا حجوزات بهذا الرقم على هذا الجوال، للاستفسار راسلنا على الواتساب'); return; }
  list.forEach(b => seen[b.id] = b.status);
  myBk = list; me = { name:list[0].name, phone:p }; saveMe(); renderMe(); renderMine(); PWA.pushSubscribe(); };
$('mineList').onclick = async e => { const b = e.target.closest('[data-cx]'); if (!b) return;
  if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'متأكد؟ اضغط مرة ثانية للإلغاء'; return; }
  b.disabled = true; b.textContent = 'جاري الإلغاء…';
  try { await rpc('padel_cancel', { p_id: b.dataset.cx, p_phone: me.phone, p_dev: DEV }); } catch(e){ toast(e.msg); b.disabled = false; b.textContent = 'إلغاء الحجز'; b.dataset.sure = ''; return; }
  seen[b.dataset.cx] = 'cancelled'; toast('تم إلغاء الحجز'); await sync(); renderMine(); };
$('meEdit').onclick = () => { $('name').value = me?.name || ''; $('phone').value = me?.phone || ''; me = null; saveMe(); renderMe(); $('name').focus(); };
$('toMine').onclick = () => { $('ovDone').classList.remove('show'); st.start = null; renderSlots(); update(); openMine(); };

$('cal').onclick = e => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return;
  $('cal').querySelectorAll('.d.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); b.blur();
  st.day = b.dataset.k; st.start = null; renderCal(); renderSlots(); update(); };
$('mPrev').onclick = () => { st.month = new Date(st.month.getFullYear(), st.month.getMonth()-1, 1); renderCal(); };
$('mNext').onclick = () => { st.month = new Date(st.month.getFullYear(), st.month.getMonth()+1, 1); renderCal(); };
$('durs').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; st.dur = +b.dataset.d; st.start = null; renderDurs(); renderSlots(); update(); };
$('slotsBox').onclick = e => { if (e.target.closest('.retry')){ sync(); return; } const b = e.target.closest('[data-s]'); if (!b) return; st.start = +b.dataset.s; renderSlots(); update(); };
document.querySelectorAll('.pay').forEach(p => p.onclick = () => {
  document.querySelectorAll('.pay').forEach(x => x.classList.remove('on'));
  p.classList.add('on'); st.pay = p.dataset.pay; $('bank').classList.toggle('hide', st.pay!=='bank');
});
const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
function legacyCopy(t){ // desktop / Android fallback only: on iPhone execCommand says "ok" but copies nothing
  const ta = document.createElement('textarea'); ta.value = t;
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.appendChild(ta);
  ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch(e) {}
  ta.remove(); return ok;
}
function selectBankNum(){ const i = $('bankNum'); i.focus(); i.setSelectionRange(0, i.value.length); }
$('copyBtn').onclick = () => {
  const t = S().bank.replace(/\s/g,'');
  const ok = () => { toast('تم نسخ الرقم ✅'); $('copyBtn').textContent = 'تم ✓'; setTimeout(() => $('copyBtn').textContent = 'نسخ', 2000); };
  const manual = () => { selectBankNum(); toast('الرقم محدد، اضغط عليه واختر «نسخ»'); };
  // must be called straight from the tap (no await before it), or iPhone blocks it
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, () => (!IOS && legacyCopy(t)) ? ok() : manual());
  else if (!IOS && legacyCopy(t)) ok(); else manual();
};

$('cta').onclick = async () => {
  const name = me ? me.name : $('name').value.trim(), phone = me ? me.phone : $('phone').value.trim();
  if (!name){ toast('اكتب اسمك'); $('name').focus(); return; }
  if (!/^[79]\d{7}$/.test(phone)){ toast('رقم الهاتف غير صحيح'); $('phone').focus(); return; }
  if (st.start===null || slotMs(st.day, st.start) < nowMs() || !fits(st.day, st.start, st.dur)){ toast('هذا الوقت انحجز للتو، اختر وقت ثاني'); st.start = null; renderSlots(); update(); return; }
  const btn = $('cta'); btn.disabled = true; btn.textContent = 'جاري الحجز…';
  let r;
  try { r = await rpc('padel_book', { p_name:name, p_phone:phone, p_date:st.day, p_start:st.start, p_dur:st.dur, p_pay:st.pay, p_dev: DEV }); }
  catch(e){ toast(e.msg); if (e.code==='TAKEN' || e.code==='PAST') st.start = null; btn.textContent = 'احجز الآن'; await sync(); update(); return; }
  btn.textContent = 'احجز الآن';
  const b = { id:r.id, date:st.day, start:st.start, dur:st.dur, name, phone, pay:st.pay, price:+r.price, status:r.status, mine:true };
  myBk.unshift(b); db.bookings.push({ date:b.date, start:b.start, dur:b.dur, status:'busy' });
  me = { name, phone }; seen[b.id] = b.status; saveMe(); renderMe(); PWA.pushSubscribe();
  const payTxt = b.pay==='cash' ? 'كاش في الملعب' : 'تحويل بنكي';
  { const s = PWA.state(); $('doneNotif').classList.toggle('hide', !(s.notif==='default' || s.notif==='needs-install')); }
  $('doneT').textContent = b.status==='confirmed' ? 'تم تأكيد حجزك!' : 'تم استلام طلب حجزك';
  $('code').textContent = 'رقم الحجز: ' + b.id + (b.status==='pending' ? ' · بيوصلك التأكيد على الواتساب' : '');
  $('rows').innerHTML = [['الاسم',name],['اليوم',dateTxt(b.date)],['الوقت',fmt(b.start).s+' – '+fmt(b.start+b.dur).s],
    ['المدة',AR(b.dur)+' دقيقة'],['الدفع',payTxt],['المبلغ',AR(b.price)+' ر.ع']].map(([a,v]) => `<div><span>${a}</span><b>${esc(v)}</b></div>`).join('');
  const msg = `طلب حجز – صحار بادل أرينا\nرقم الحجز: ${b.id}\nالاسم: ${name}\nالهاتف: ${phone}\nاليوم: ${dateTxt(b.date)}\nالوقت: ${fmt(b.start).s} – ${fmt(b.start+b.dur).s}\nالمبلغ: ${b.price} ر.ع (${payTxt})`;
  $('waBtn').href = 'https://wa.me/' + S().wa + '?text=' + encodeURIComponent(msg);
  $('ovDone').classList.add('show');
};
$('doneClose').onclick = () => { $('ovDone').classList.remove('show'); st.start = null; renderSlots(); update(); };


/* ================= APP + NOTIFICATIONS ================= */
$('doneNotif').onclick = async () => {
  if (PWA.state().notif === 'needs-install'){ $('ovIos').classList.add('show'); return; }
  const r = await PWA.enable();
  toast(r==='granted' ? 'تم ✅ بيوصلك إشعار لما يتأكد حجزك' : r==='denied' ? 'الإشعارات مقفلة من إعدادات المتصفح' : 'ما تفعّلت الإشعارات');
  $('doneNotif').classList.add('hide');
};
mountAppStrip($('appStrip'), {
  installT: 'ثبّت تطبيق صحار بادل', installS: 'احجز بضغطة من شاشة جوالك، ويوصلك إشعار لما يتأكد حجزك',
  notifT: 'فعّل الإشعارات', notifS: 'يوصلك إشعار لما يتأكد حجزك أو يتغيّر' });

PWA.saveSub = s => rpc('padel_push_sub', { p_endpoint:s.endpoint, p_p256dh:s.p256dh, p_auth:s.auth, p_phone: me?.phone || '', p_dev: DEV });

async function loadMine(){ if (!me){ myBk = []; return; } try { myBk = await rpc('padel_my', { p_phone: me.phone, p_dev: DEV }); } catch(e) {} }
let syncing = false;
async function sync(){
  if (syncing) return; syncing = true;
  try {
    const j = await rpc('padel_public_state');
    const changed = JSON.stringify(j.settings) !== JSON.stringify(db.settings);
    db.settings = j.settings; db.bookings = j.busy; cacheSettings(); setClock(j);
    if (st.day < opDayKey()){ st.day = opDayKey(); st.month = today0(); st.start = null; renderCal(); }
    await loadMine();
    const first = !loaded; loaded = true;
    if (changed || first){ renderStatic(); renderCal(); renderDurs(); }
    if (st.start!==null && !fits(st.day, st.start, st.dur)){ st.start = null; update(); }
    renderSlots(); renderMe();
  } catch(e){ if (!loaded) $('slotsBox').innerHTML = `<div class="empty">${e.msg || 'تعذر تحميل الأوقات'} <button class="btn2 retry" style="margin-top:10px">إعادة المحاولة</button></div>`; }
  syncing = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(() => { if (!document.hidden) sync(); }, 15000);
refreshPub(); sync();
PWA.pushSubscribe();
