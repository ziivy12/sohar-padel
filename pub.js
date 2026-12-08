/* ================= PUBLIC PAGE ================= */
const OPEN_AHEAD = 6*3600000, OPEN_CUT = 3*3600000; // open match: book ≥6h ahead, auto-cancel 3h before if not full
const st = { day: key(today0()), month: today0(), dur: 60, start: null, pay: 'bank', open: false, seats: 1 };
const maxDay = () => addD(today0(), S().ahead - 1);

function renderStatic(){
  const s = S();
  $('chipHours').textContent = L('يوميًا من ','Daily ') + hourTxt(s.open) + L(' إلى ',' – ') + hourTxt(s.close);
  $('chipPrice').textContent = L('من ','From ') + AR(Math.min(...durs().map(priceOf))) + L(' ر.ع',' OMR');
  $('infHours').textContent = hourTxt(s.open) + ' – ' + hourTxt(s.close);
  $('infPrice').innerHTML = durs().map(d => `<li><span>${d===60?L('ساعة','1 hour'):d===90?L('ساعة ونص','1.5 hours'):d===120?L('ساعتين','2 hours'):AR(d)+L(' دقيقة',' min')} <em>(${AR(d)} ${L('د','min')})</em></span><b>${AR(priceOf(d))} ${L('ر.ع','OMR')}</b></li>`).join('');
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
  let h = (EN ? ['S','M','T','W','T','F','S'] : ['ح','ن','ث','ر','خ','ج','س']).map(w => `<div class="wd">${w}</div>`).join('');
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
  $('durs').innerHTML = durs().map(d => `<button class="dur${d===st.dur?' on':''}" data-d="${d}"><b>${AR(d)}</b><small>${L('دقيقة','min')}</small><div class="pr">${AR(priceOf(d))} ${L('ر.ع','OMR')}</div></button>`).join('');
}

function renderSlots(){
  if (!loaded){ $('slotsBox').innerHTML = `<div class="empty">${L('جاري تحميل الأوقات…','Loading times…')}</div>`; return; }
  const occ = occupied(st.day), now = nowMs(), o = openMin(), c = closeMin();
  const groups = [[L('العصر والمغرب','Afternoon & evening'),0,19*60],[L('الليل','Night'),19*60,24*60],[L('بعد منتصف الليل','After midnight'),24*60,48*60]];
  let h = '';
  groups.forEach(([title,a,b]) => {
    let g = '';
    for (let s=Math.max(a,o); s<Math.min(b,c); s+=30){
      const f = fmt(s); let cls = 'slot', ok = false;
      if (slotMs(st.day, s) < now || (st.open && slotMs(st.day, s) < now + OPEN_AHEAD)) cls += ' past';
      else if (occ.has(s)) cls += ' booked';
      else if (!fits(st.day, s, st.dur)) cls += ' short';
      else ok = true;
      if (st.start!==null){ if (s===st.start) cls += ' on'; else if (s>st.start && s<st.start+st.dur) cls += ' in'; }
      g += `<button class="${cls}" ${ok?`data-s="${s}"`:'disabled'}>${f.t}<small>${f.p}</small></button>`;
    }
    if (g) h += `<div class="period">${title}</div><div class="slots">${g}</div>`;
  });
  $('slotsBox').innerHTML = h || `<div class="empty">${L('لا توجد أوقات في هذا اليوم','No times on this day')}</div>`;
}

function update(){
  const ok = st.start!==null;
  $('sumPrice').innerHTML = AR(ok ? priceOf(st.dur) : 0) + ` <em>${L('ر.ع','OMR')}</em>`;
  $('sumTxt').textContent = ok ? `${dateTxt(st.day)} · ${fmt(st.start).s} – ${fmt(st.start+st.dur).s}` : L('اختر الوقت للمتابعة','Pick a time to continue');
  $('cta').disabled = !ok;
}
function refreshPub(){ renderStatic(); renderCal(); renderDurs(); renderSlots(); update(); renderMe(); }

/* ---- customer profile & my bookings ---- */
const tStart = b => slotMs(b.date, b.start);
const tEnd = b => slotMs(b.date, b.start + b.dur);
let myBk = [], loaded = false;
const myList = () => me ? myBk.filter(b => b.phone===me.phone && b.status!=='blocked') : [];
const MSG = { pending:L('بانتظار تأكيد الإدارة، الحالة بتتغير هنا أول ما يتأكد.','Waiting for confirmation, the status will update here once confirmed.'), confirmed:L('حجزك مؤكد ✅ نشوفك في الملعب!','Your booking is confirmed ✅ See you on court!'), cancelled:L('تم إلغاء هذا الحجز.','This booking was cancelled.') };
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
    $('upBox').innerHTML = `<span class="dot"></span><div><b>${L('حجزك القادم: ','Next booking: ')}${dateTxt(n.date)}</b><small>${fmt(n.start).s} – ${fmt(n.start+n.dur).s}</small></div><em>${lbl}</em>`; }
  // notify status changes
  myList().forEach(b => { if (seen[b.id] && seen[b.id]!==b.status){
      const when = dateTxt(b.date) + ' · ' + fmt(b.start).s + ' – ' + fmt(b.start+b.dur).s;
      const [t, body] = b.status==='confirmed' ? [L('✅ تم تأكيد حجزك','✅ Booking confirmed'), when]
        : b.status==='cancelled' ? [L('❌ تم إلغاء حجزك','❌ Booking cancelled'), when] : [L('تم تحديث حجزك','Booking updated'), when];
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
    const host = b.role !== 'joined';
    const canCancel = host && active && b.mine && tStart(b) - now > 2*3600000;
    const canLeave = !host && b.mine && b.status==='pending' && tStart(b) - now > OPEN_CUT;
    const waCx = host && active && !canCancel ? `https://wa.me/${S().wa}?text=${encodeURIComponent(L('أبغى ألغي أو أعدّل حجزي رقم ','I want to cancel or change my booking ') + b.id + ' (' + dateTxt(b.date) + ' ' + fmt(b.start).s + ')')}` : '';
    return `<div class="mb${isOld && !(b.canRate && b.mine) ? ' old' : ''}" style="--sc:${c};--sb:${bg}">
      <div class="mb-h"><b>${dateTxt(b.date)}</b><span class="badge">${lbl}</span></div>
      <div class="tm"><bdi>${fmt(b.start).s}</bdi> – <bdi>${fmt(b.start+b.dur).s}</bdi></div>
      <p>${AR(b.dur)} ${L('دقيقة','min')} · ${host ? AR(b.price)+L(' ر.ع · ',' OMR · ')+(b.pay==='cash'?L('كاش','Cash'):L('تحويل بنكي','Bank transfer')) : L('الدفع على صاحب الحجز','The host pays')} · ${esc(b.id)}</p>
      ${b.open ? matchBlock(b) : ''}
      ${isOld?'':`<p>${b.open && b.status==='pending' ? L('بانتظار اكتمال العدد (','Waiting for players (')+AR(b.taken)+'/'+AR(b.need)+L(')، أول ما يكتمل يتأكد تلقائيًا.','), confirmed automatically once full.') : b.open && b.status==='cancelled' && !host ? L('انلغت المباراة.','The match was cancelled.') : MSG[b.status]}</p>`}
      ${b.canRate && b.mine ? rateBlock(b) : ''}
      ${canCancel?`<button class="x" data-cx="${b.id}">${L('إلغاء الحجز','Cancel booking')}</button>`:''}${waCx?`<a class="x xw" target="_blank" href="${waCx}">${L('للإلغاء أو التعديل راسلنا على الواتساب','To cancel or change, message us on WhatsApp')}</a>`:''}${canLeave?`<button class="x" data-lv="${b.id}">${L('انسحاب من المباراة','Leave match')}</button>`:''}</div>`; };
  $('mineList').innerHTML = (up.length ? up.map(b => card(b,false)).join('') : `<div class="empty">${L('ما عندك حجوزات قادمة','No upcoming bookings')}</div>`)
    + (old.length ? `<div class="sec">${L('حجوزات سابقة','Past bookings')}</div>` + old.map(b => card(b,true)).join('') : '');
}
async function openMine(){ renderMine(); $('ovMine').classList.add('show'); await loadMine(); renderMe(); renderMine(); loadProfile(); }
$('mineBtn').onclick = openMine; $('upBox').onclick = openMine;
$('mineClose').onclick = () => $('ovMine').classList.remove('show');
$('ovMine').onclick = e => { if (e.target.id==='ovMine') $('ovMine').classList.remove('show'); };
$('mineGo').onclick = async () => { $('profBox').classList.add('hide'); const p = $('minePhone').value.trim();
  if (!/^[79]\d{7}$/.test(p)){ toast(ERR.PHONE); return; }
  let list; try { list = await rpc('padel_my', { p_phone: p, p_dev: DEV }); } catch(e){ toast(e.msg); return; }
  if (!list.length){ toast(L('ما لقينا حجوزات بهذا الرقم على هذا الجوال، للاستفسار راسلنا على الواتساب','No bookings found for this number on this phone, message us on WhatsApp')); return; }
  list.forEach(b => seen[b.id] = b.status);
  myBk = list; me = { name:(list.find(b => b.role==='host') || list[0]).players?.find(x => x.me)?.name || list[0].name, phone:p }; saveMe(); renderMe(); renderMine(); loadProfile(); PWA.pushSubscribe(); };
$('mineList').onclick = async e => {
  const st5 = e.target.closest('[data-st]');
  if (st5){ const row = st5.closest('.rr'); row.dataset.v = st5.dataset.st; row.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', +x.dataset.st <= +st5.dataset.st)); return; }
  const rs = e.target.closest('[data-rate]');
  if (rs){ const box = rs.closest('.rate'), scores = {};
    box.querySelectorAll('.rr').forEach(r => { if (+r.dataset.v) scores[r.dataset.k] = +r.dataset.v; });
    if (!Object.keys(scores).length){ toast(L('اختر عدد النجوم','Choose the stars')); return; }
    rs.disabled = true; try { await rpc('padel_rate', { p_id: rs.dataset.rate, p_phone: me.phone, p_dev: DEV, p_scores: scores }); toast(L('شكرًا! تم حفظ التقييم ⭐','Thanks! Rating saved ⭐')); await loadMine(); renderMine(); }
    catch(err){ toast(err.msg); rs.disabled = false; } return; }
  const lv = e.target.closest('[data-lv]');
  if (lv){ if (lv.dataset.sure !== '1'){ lv.dataset.sure = '1'; lv.textContent = L('متأكد؟ اضغط مرة ثانية','Sure? Tap again'); return; }
    lv.disabled = true; try { await rpc('padel_leave', { p_id: lv.dataset.lv, p_phone: me.phone, p_dev: DEV }); toast(L('انسحبت من المباراة','You left the match')); await sync(); renderMine(); }
    catch(err){ toast(err.msg); lv.disabled = false; lv.dataset.sure = ''; lv.textContent = L('انسحاب من المباراة','Leave match'); } return; }
  const b = e.target.closest('[data-cx]'); if (!b) return;
  if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = L('متأكد؟ اضغط مرة ثانية للإلغاء','Sure? Tap again to cancel'); return; }
  b.disabled = true; b.textContent = L('جاري الإلغاء…','Cancelling…');
  try { await rpc('padel_cancel', { p_id: b.dataset.cx, p_phone: me.phone, p_dev: DEV }); } catch(e){ toast(e.msg); b.disabled = false; b.textContent = L('إلغاء الحجز','Cancel booking'); b.dataset.sure = ''; return; }
  seen[b.dataset.cx] = 'cancelled'; toast(L('تم إلغاء الحجز','Booking cancelled')); await sync(); renderMine(); };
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
  const ok = () => { toast(L('تم نسخ الرقم ✅','Number copied ✅')); $('copyBtn').textContent = L('تم ✓','Done ✓'); setTimeout(() => $('copyBtn').textContent = L('نسخ','Copy'), 2000); };
  const manual = () => { selectBankNum(); toast(L('الرقم محدد، اضغط عليه واختر «نسخ»','Number selected, tap it and choose Copy')); };
  // must be called straight from the tap (no await before it), or iPhone blocks it
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, () => (!IOS && legacyCopy(t)) ? ok() : manual());
  else if (!IOS && legacyCopy(t)) ok(); else manual();
};

$('cta').onclick = async () => {
  const name = me ? me.name : $('name').value.trim(), phone = me ? me.phone : $('phone').value.trim();
  if (!name){ toast(L('اكتب اسمك','Enter your name')); $('name').focus(); return; }
  if (!/^[79]\d{7}$/.test(phone)){ toast(ERR.PHONE); $('phone').focus(); return; }
  if (st.start===null || slotMs(st.day, st.start) < nowMs() || !fits(st.day, st.start, st.dur)){ toast(ERR.TAKEN); st.start = null; renderSlots(); update(); return; }
  const btn = $('cta'); btn.disabled = true; btn.textContent = L('جاري الحجز…','Booking…');
  let r;
  try { r = await rpc('padel_book', { p_name:name, p_phone:phone, p_date:st.day, p_start:st.start, p_dur:st.dur, p_pay:st.pay, p_dev: DEV, p_open: st.open, p_seats: st.seats }); }
  catch(e){ toast(e.msg); if (e.code==='TAKEN' || e.code==='PAST') st.start = null; btn.textContent = L('احجز الآن','Book now'); await sync(); update(); return; }
  btn.textContent = L('احجز الآن','Book now');
  const b = { id:r.id, date:st.day, start:st.start, dur:st.dur, name, phone, pay:st.pay, price:+r.price, status:r.status, mine:true, role:'host', open:!!r.open, taken:st.seats, need:4 };
  myBk.unshift(b); db.bookings.push({ date:b.date, start:b.start, dur:b.dur, status:'busy' });
  me = { name, phone }; seen[b.id] = b.status; saveMe(); renderMe(); PWA.pushSubscribe();
  const payTxt = b.pay==='cash' ? L('كاش في الملعب','Cash at the court') : L('تحويل بنكي','Bank transfer');
  { const s = PWA.state(); $('doneNotif').classList.toggle('hide', !(s.notif==='default' || s.notif==='needs-install')); }
  $('doneT').textContent = b.open ? L('تم فتح المباراة 🎾','Match opened 🎾') : b.status==='confirmed' ? L('تم تأكيد حجزك!','Booking confirmed!') : L('تم استلام طلب حجزك','Booking request received');
  $('code').textContent = L('رقم الحجز: ','Booking no. ') + b.id + (b.open ? L(' · بتظهر للاعبين فوق في الصفحة، ويوصلك إشعار مع كل لاعب ينضم',' · It shows at the top of the page and you get notified as players join') : b.status==='pending' ? L(' · بيوصلك التأكيد على الواتساب',' · Confirmation will reach you on WhatsApp') : '');
  if (b.open){ st.open = false; $('opnOn').checked = false; $('opnMore').classList.add('hide'); loadOpen(); }
  $('rows').innerHTML = [[L('الاسم','Name'),name],[L('اليوم','Day'),dateTxt(b.date)],[L('الوقت','Time'),fmt(b.start).s+' – '+fmt(b.start+b.dur).s],
    [L('المدة','Duration'),AR(b.dur)+L(' دقيقة',' min')],[L('الدفع','Payment'),payTxt],[L('المبلغ','Amount'),AR(b.price)+L(' ر.ع',' OMR')]].map(([a,v]) => `<div><span>${a}</span><b>${esc(v)}</b></div>`).join('');
  const msg = EN ? `Booking request – Sohar Padel Arena\nBooking no.: ${b.id}\nName: ${name}\nPhone: ${phone}\nDay: ${dateTxt(b.date)}\nTime: ${fmt(b.start).s} – ${fmt(b.start+b.dur).s}\nAmount: ${b.price} OMR (${payTxt})` : `طلب حجز – صحار بادل أرينا\nرقم الحجز: ${b.id}\nالاسم: ${name}\nالهاتف: ${phone}\nاليوم: ${dateTxt(b.date)}\nالوقت: ${fmt(b.start).s} – ${fmt(b.start+b.dur).s}\nالمبلغ: ${b.price} ر.ع (${payTxt})`;
  $('waBtn').href = 'https://wa.me/' + S().wa + '?text=' + encodeURIComponent(msg);
  $('ovDone').classList.add('show');
};
$('doneClose').onclick = () => { $('ovDone').classList.remove('show'); st.start = null; renderSlots(); update(); };


/* ================= APP + NOTIFICATIONS ================= */
$('doneNotif').onclick = async () => {
  if (PWA.state().notif === 'needs-install'){ $('ovIos').classList.add('show'); return; }
  const r = await PWA.enable();
  toast(r==='granted' ? L('تم ✅ بيوصلك إشعار لما يتأكد حجزك','Done ✅ You\'ll be notified when your booking is confirmed') : r==='denied' ? L('الإشعارات مقفلة من إعدادات المتصفح','Notifications are blocked in browser settings') : L('ما تفعّلت الإشعارات','Notifications not enabled'));
  $('doneNotif').classList.add('hide');
};
mountAppStrip($('appStrip'), {
  installT: L('ثبّت تطبيق صحار بادل','Install the Sohar Padel app'), installS: L('احجز بضغطة من شاشة جوالك، ويوصلك إشعار لما يتأكد حجزك','Book in one tap from your home screen and get notified when confirmed'),
  notifT: L('فعّل الإشعارات','Turn on notifications'), notifS: L('يوصلك إشعار لما يتأكد حجزك أو يتغيّر','Get notified when your booking is confirmed or changes') });

PWA.saveSub = s => rpc('padel_push_sub', { p_endpoint:s.endpoint, p_p256dh:s.p256dh, p_auth:s.auth, p_phone: me?.phone || '', p_dev: DEV });

/* ================= OPEN MATCHES ================= */
let openM = [];
function matchBlock(b){
  const ps = (b.players || []).map(p => `<span class="mpc">${esc(p.name.split(' ')[0])}${p.extra ? ' +' + AR(p.extra) : ''} ${lvChip(p.lvl)}</span>`).join('');
  return `<div class="mt"><b>🎾 ${L('مباراة مفتوحة','Open match')} · ${AR(b.taken)}/${AR(b.need)} ${L('لاعبين','players')}</b><div>${ps}</div></div>`;
}
function rateBlock(b){
  const others = (b.players || []).filter(p => !p.me);
  if (!others.length) return '';
  return `<div class="rate"><b>⭐ ${L('قيّم اللاعبين اللي لعبت معهم','Rate the players you played with')}</b>${others.map(p => `<div class="rr" data-k="${esc(p.k)}" data-v="${p.my || 0}"><span>${esc(p.name.split(' ')[0])}</span><div class="s5">${[1,2,3,4,5].map(i => `<button data-st="${i}" class="${(p.my||0) >= i ? 'on' : ''}" aria-label="${i}">★</button>`).join('')}</div></div>`).join('')}<button class="btn2" data-rate="${b.id}">${L('حفظ التقييم','Save rating')}</button></div>`;
}
function renderOpen(){
  const mineIds = new Set(myBk.map(b => b.id));
  const list = openM.filter(m => slotMs(m.date, m.start) - nowMs() > OPEN_CUT);
  $('openBox').classList.toggle('hide', !list.length);
  $('openList').innerHTML = list.map(m => {
    const dots = Array.from({length: m.need}, (_, i) => `<i class="${i < m.taken ? 'on' : ''}"></i>`).join('');
    const h = m.players[0];
    return `<button class="oc" data-om="${esc(m.id)}"><div class="oc-d">${dateTxt(m.date)}</div><div class="oc-t"><bdi>${fmt(m.start).s}</bdi> – <bdi>${fmt(m.start+m.dur).s}</bdi></div>
      <div class="oc-p">${dots}<span>${AR(m.taken)}/${AR(m.need)}</span></div>
      <div class="oc-h">${esc(h.name)} ${lvChip(h.lvl)}</div>
      <span class="oc-b">${mineIds.has(m.id) ? L('أنت فيها ✓','You\'re in ✓') : L('انضم','Join')}</span></button>`; }).join('');
}
async function loadOpen(){ try { openM = await rpc('padel_open_list'); } catch(e){ return; } renderOpen(); }
let joinId = null;
$('openList').onclick = e => { const c = e.target.closest('[data-om]'); if (!c) return; const m = openM.find(x => x.id === c.dataset.om); if (!m) return;
  joinId = m.id;
  $('joinInfo').innerHTML = `<div class="rows"><div><span>${L('اليوم','Day')}</span><b>${dateTxt(m.date)}</b></div><div><span>${L('الوقت','Time')}</span><b>${fmt(m.start).s} – ${fmt(m.start+m.dur).s}</b></div><div><span>${L('اللاعبين','Players')}</span><b>${AR(m.taken)} ${L('من','of')} ${AR(m.need)}</b></div></div>
    <div class="sec">${L('مين بيلعب','Who\'s playing')}</div>` + m.players.map(p => `<div class="pl"><div class="av">${esc(p.name[0] || '؟')}</div><div><b>${esc(p.name)}${p.host ? ` <small>${L('(صاحب الحجز)','(host)')}</small>` : ''}${p.extra ? ' <small>+' + AR(p.extra) + L(' معه',' with them') + '</small>' : ''}</b><span>${lvChip(p.lvl)} ${stars(p.avg, p.cnt)} · ${AR(p.games || 0)} ${L('مباراة','matches')}</span></div></div>`).join('');
  $('joinFields').classList.toggle('hide', !!me);
  if (!me){ $('jName').value = $('name').value; $('jPhone').value = $('phone').value; }
  $('joinGo').disabled = false; $('ovJoin').classList.add('show'); };
$('joinClose').onclick = () => $('ovJoin').classList.remove('show');
$('ovJoin').onclick = e => { if (e.target.id === 'ovJoin') $('ovJoin').classList.remove('show'); };
$('joinGo').onclick = async () => {
  const name = me ? me.name : $('jName').value.trim(), phone = me ? me.phone : $('jPhone').value.trim();
  if (name.length < 2){ toast(L('اكتب اسمك','Enter your name')); $('jName').focus(); return; }
  if (!/^[79]\d{7}$/.test(phone)){ toast(ERR.PHONE); $('jPhone').focus(); return; }
  const btn = $('joinGo'); btn.disabled = true;
  let r; try { r = await rpc('padel_join', { p_id: joinId, p_name: name, p_phone: phone, p_dev: DEV }); }
  catch(e){ toast(e.msg); btn.disabled = false; loadOpen(); return; }
  me = { name, phone }; saveMe(); $('ovJoin').classList.remove('show');
  toast(r.full ? L('🎾 اكتمل العدد وتأكدت المباراة!','🎾 Match full and confirmed!') : L('🎾 انضميت! ','🎾 You joined! ') + AR(r.taken) + '/' + AR(r.need) + L(' لاعبين',' players'));
  PWA.pushSubscribe(); await sync();
};
/* profile (level + rating) */
async function loadProfile(){
  if (!me){ $('profBox').classList.add('hide'); return; }
  let p; try { p = await rpc('padel_profile', { p_phone: me.phone, p_dev: DEV }); } catch(e){ $('profBox').classList.add('hide'); return; }
  $('profBox').classList.remove('hide');
  $('profBox').innerHTML = `<div class="prof"><div class="prof-s"><div><small>${L('تقييمك','Your rating')}</small><b>${p.cnt ? '★ ' + AR(p.avg) : '—'}</b><small>${p.cnt ? AR(p.cnt) + L(' تقييم',' ratings') : L('بدون تقييم بعد','No ratings yet')}</small></div><div><small>${L('المستوى','Level')}</small><b>${LV[p.lvl][0]}</b><small>${p.cnt >= 3 ? L('حسب التقييمات','From ratings') : L('من اختيارك','Self-chosen')}</small></div><div><small>${L('المباريات','Matches')}</small><b>${AR(p.games || 0)}</b><small>${L('مفتوحة','open')}</small></div></div>
    <div class="field" style="margin:12px 0 6px"><label>${L('مستواك (يبين للاعبين لين يصير عندك ٣ تقييمات)','Your level (shown to players until you have 3 ratings)')}</label></div>
    <div class="seats lvs">${Object.entries(LV).map(([k,[t]]) => `<button data-lvl="${k}" class="${p.level===k?'on':''}">${t}</button>`).join('')}</div></div>`;
}
$('profBox').onclick = async e => { const b = e.target.closest('[data-lvl]'); if (!b) return;
  try { await rpc('padel_profile', { p_phone: me.phone, p_dev: DEV, p_level: b.dataset.lvl }); toast(L('تم حفظ مستواك','Level saved')); loadProfile(); } catch(err){ toast(err.msg); } };
/* open-match option in the booking form */
function renderOpenOpt(){
  $('opnMore').classList.toggle('hide', !st.open);
  document.querySelectorAll('#seats button').forEach(x => x.classList.toggle('on', +x.dataset.n === st.seats));
  const need = 4 - st.seats;
  $('opnNote').textContent = EN ? `Your booking will show at the top of the page and you need ${need} more ${need === 1 ? 'player' : 'players'}. It's confirmed automatically once 4 join; if not full 3 hours before the start it's cancelled so others can book it, and you're notified. Open matches need booking at least 6 hours ahead. The host pays the full amount.` : `بيظهر حجزك فوق في الصفحة، وتحتاجون ${AR(need)} ${need === 1 ? 'لاعب' : 'لاعبين'}. أول ما يكتمل ٤ يتأكد الحجز تلقائيًا، وإذا ما اكتمل قبل الموعد بـ٣ ساعات ينلغى عشان ينفتح الوقت لغيركم ويوصلكم إشعار. المباراة المفتوحة تنحجز قبل موعدها بـ٦ ساعات على الأقل. المبلغ كامل على صاحب الحجز.`;
}
$('opnOn').onchange = () => { st.open = $('opnOn').checked;
  if (st.open && st.start !== null && slotMs(st.day, st.start) < nowMs() + OPEN_AHEAD){ st.start = null; toast(ERR.OPENLATE); }
  renderOpenOpt(); renderSlots(); update(); };
$('seats').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; st.seats = +b.dataset.n; renderOpenOpt(); };
renderOpenOpt();

async function loadMine(){ if (!me){ myBk = []; return; } try { myBk = await rpc('padel_my', { p_phone: me.phone, p_dev: DEV }); } catch(e) {} }
let syncing = false;
async function sync(){
  if (syncing) return; syncing = true;
  try {
    const j = await rpc('padel_public_state');
    const changed = JSON.stringify(j.settings) !== JSON.stringify(db.settings);
    db.settings = j.settings; db.bookings = j.busy; cacheSettings(); setClock(j);
    if (st.day < opDayKey()){ st.day = opDayKey(); st.month = today0(); st.start = null; renderCal(); }
    await loadMine(); loadOpen();
    const first = !loaded; loaded = true;
    if (changed || first){ renderStatic(); renderCal(); renderDurs(); }
    if (st.start!==null && !fits(st.day, st.start, st.dur)){ st.start = null; update(); }
    renderSlots(); renderMe();
  } catch(e){ if (!loaded) $('slotsBox').innerHTML = `<div class="empty">${e.msg || L('تعذر تحميل الأوقات','Couldn\'t load times')} <button class="btn2 retry" style="margin-top:10px">${L('إعادة المحاولة','Retry')}</button></div>`; }
  syncing = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(() => { if (!document.hidden) sync(); }, 15000);
refreshPub(); sync();
PWA.pushSubscribe();
