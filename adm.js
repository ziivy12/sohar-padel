/* ================= ADMIN ================= */
const ad = { day: key(today0()), filter: 'all', editId: null, block: false, authed: false, token: null, from: null, to: null, loaded: false };
try { ad.token = localStorage.getItem('spa_admin_token'); } catch(e) {}
ad.authed = !!ad.token;
const arpc = (fn, args) => rpc(fn, { p_token: ad.token, ...args }).catch(e => { if (e.code === 'AUTH') signOut(); throw e; });

$('loginBtn').onclick = login; $('pin').onkeydown = e => { if (e.key==='Enter') login(); };
async function login(){
  const btn = $('loginBtn'); btn.disabled = true;
  try {
    const j = await rpc('padel_admin_login', { p_pin: $('pin').value.trim() });
    if (j.error){ toast(ERR[j.error] || 'الرمز غير صحيح'); $('pin').value = ''; return; }
    ad.token = j.token; ad.authed = true; try { localStorage.setItem('spa_admin_token', j.token); } catch(e) {}
    $('pin').value = ''; ad.loaded = false; showAdmin(); await load(); renderAdmin(); PWA.pushSubscribe();
  } catch(e){ toast(e.msg); } finally { btn.disabled = false; }
}
function signOut(){ ad.authed = false; ad.token = null; try { localStorage.removeItem('spa_admin_token'); } catch(e) {} showAdmin(); }
$('logout').onclick = () => { if (ad.token) rpc('padel_admin_logout', { p_token: ad.token }).catch(()=>{}); signOut(); };

async function load(){
  const c = parse(ad.day);
  ad.from = key(addD(c, -45)); ad.to = key(addD(c, 120));
  const j = await arpc('padel_admin_data', { p_from: ad.from, p_to: ad.to });
  db.settings = j.settings; db.bookings = j.bookings.map(b => ({ ...b, price: +b.price })); cacheSettings(); setClock(j); ad.loaded = true;
}
const inRange = d => ad.from && d >= ad.from && d <= ad.to;
async function ensureDay(d){ if (!inRange(d)){ try { const keep = ad.day; ad.day = d; await load(); ad.day = keep; } catch(e){ toast(e.msg); } } }

function showAdmin(){
  $('loginBox').classList.toggle('hide', ad.authed);
  $('panel').classList.toggle('hide', !ad.authed);
  $('logout').classList.toggle('hide', !ad.authed);
  if (ad.authed) renderAdmin();
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.remove('on')); b.classList.add('on');
  ['list','day','set'].forEach(t => $('t-'+t).classList.toggle('hide', t!==b.dataset.t));
  renderAdmin();
});
async function shift(n){ ad.day = key(addD(parse(ad.day), n)); await ensureDay(ad.day); renderAdmin(); }
$('dPrev').onclick = $('d2Prev').onclick = () => shift(-1);
$('dNext').onclick = $('d2Next').onclick = () => shift(1);
$('dToday').onclick = async () => { ad.day = key(today0()); await ensureDay(ad.day); renderAdmin(); };
$('dPick').onchange = $('d2Pick').onchange = async e => { if (e.target.value){ ad.day = e.target.value; await ensureDay(ad.day); renderAdmin(); } };
$('filters').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; ad.filter = b.dataset.f;
  document.querySelectorAll('#filters button').forEach(x => x.classList.toggle('on', x===b)); renderList(); };

function renderAdmin(){ $('dPick').value = $('d2Pick').value = ad.day; renderList(); renderTimeline(); fillSettings(); }

function renderList(){
  if (!ad.loaded){ $('bkList').innerHTML = '<div class="empty">جاري التحميل…</div>'; return; }
  const all = db.bookings.filter(b => b.date===ad.day).sort((a,b) => a.start-b.start);
  const live = all.filter(b => b.status==='pending' || b.status==='confirmed');
  $('stN').textContent = AR(live.length);
  $('stP').textContent = AR(all.filter(b => b.status==='pending').length);
  $('stR').textContent = AR(all.filter(b => b.status==='confirmed').reduce((s,b) => s+b.price, 0)) + ' ر.ع';
  const list = ad.filter==='all' ? all : all.filter(b => b.status===ad.filter);
  $('bkList').innerHTML = list.length ? list.map(b => {
    const [lbl,c,bg] = ST[b.status], isBlock = b.status==='blocked';
    const conf = confMsg(b);
    return `<div class="bk" style="--sc:${c};--sb:${bg}">
      <div class="bk-h"><div class="bk-time"><bdi>${fmt(b.start).s}</bdi> – <bdi>${fmt(b.start+b.dur).s}</bdi></div><span class="badge">${lbl}</span></div>
      <div class="bk-h" style="margin-top:6px"><div class="who"><b>${esc(b.name)}</b>${b.phone?`<small>+968 ${esc(b.phone)}</small>`:''}</div></div>
      <div class="bk-m">${isBlock?'':`<span>المدة <b>${AR(b.dur)} د</b></span><span>المبلغ <b>${AR(b.price)} ر.ع</b></span><span>الدفع <b>${b.pay==='cash'?'كاش':'تحويل'}</b></span>`}<span>${esc(b.id)}</span>${b.src && b.src!=='site' ? `<span>عبر <b>${SRC[b.src]||''}</b></span>` : ''}${b.note?`<span>📝 ${esc(b.note)}</span>`:''}</div>
      <div class="bk-a">
        ${b.status==='pending'?`<button class="ok" data-a="confirm" data-id="${b.id}">تأكيد</button>`:''}
        ${b.status==='pending'||b.status==='confirmed'?`<button class="no" data-a="cancel" data-id="${b.id}">إلغاء</button>`:''}
        ${b.status==='cancelled'?`<button data-a="restore" data-id="${b.id}">استرجاع</button>`:''}
        ${isBlock?`<button class="no" data-a="del" data-id="${b.id}">فتح الوقت</button>`:`<button data-a="edit" data-id="${b.id}">تعديل</button>`}
        ${b.phone?`<a class="w" target="_blank" href="https://wa.me/968${esc(b.phone)}?text=${encodeURIComponent(conf)}">واتساب</a>`:''}
      </div></div>`;
  }).join('') : '<div class="empty">لا توجد حجوزات في هذا اليوم</div>';
}
$('bkList').onclick = async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const bk = db.bookings.find(x => x.id===b.dataset.id); if (!bk) return;
  const a = b.dataset.a;
  if (a==='edit'){ openEdit(bk); return; }
  if (a==='cancel' && b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'متأكد؟'; return; }
  b.disabled = true;
  try { await arpc('padel_admin_action', { p_id: bk.id, p_action: a }); }
  catch(e){ toast(e.msg); b.disabled = false; return; }
  toast({ confirm:'تم تأكيد الحجز ✅ ووصل إشعار للاعب', cancel:'تم إلغاء الحجز', restore:'تم استرجاع الحجز', del:'تم فتح الوقت' }[a]);
  await refresh();
};

function renderTimeline(){
  const bs = db.bookings.filter(b => b.date===ad.day && b.status!=='cancelled');
  let h = '';
  for (let s=openMin(); s<closeMin(); s+=30){
    const b = bs.find(x => s>=x.start && s<x.start+x.dur);
    if (b){ const [, c, bg] = ST[b.status];
      h += `<div class="tl"><span>${fmt(s).s}</span><div style="--sc:${c};--sb:${bg}">${s===b.start?esc(b.name)+' · '+AR(b.dur)+' د':'↑'}</div></div>`; }
    else h += `<div class="tl"><span>${fmt(s).s}</span><div>فاضي</div></div>`;
  }
  $('timeline').innerHTML = h;
}

/* edit / add  (book for a player) */
const SRC = { wa:'واتساب', call:'اتصال', walk:'حضوري', site:'الموقع' };
const confMsg = b => `تم تأكيد حجزك في صحار بادل أرينا ✅\n${dateTxt(b.date)}\n${fmt(b.start).s} – ${fmt(b.start+b.dur).s}\nرقم الحجز: ${b.id}\nالمبلغ: ${b.price} ر.ع\n\nللحجز: soharpadel.com`;
const priceFor = d => S().prices[d] != null ? +S().prices[d] : +S().prices[60] * d / 60;
const ed = { start: null, src: 'wa', priceTouched: false };

function renderESlots(){
  const date = $('eDate').value, dur = +$('eDur').value, now = nowMs();
  let h = '';
  if (date) for (let s=openMin(); s<closeMin(); s+=30){
    const f = fmt(s), past = !ad.editId && slotMs(date, s) < now;
    const ok = !past && fits(date, s, dur, ad.editId);
    let cls = 'slot' + (past ? ' past' : !ok ? ' booked' : '');
    if (ed.start!==null){ if (s===ed.start) cls += ' on'; else if (s>ed.start && s<ed.start+dur) cls += ' in'; }
    h += `<button class="${cls}" ${ok?`data-s="${s}"`:'disabled'}>${f.t}<small>${f.p}</small></button>`;
  }
  $('eSlots').innerHTML = h;
  $('eSel').textContent = ed.start!==null ? '· ' + fmt(ed.start).s + ' – ' + fmt(ed.start+dur).s : '';
}
function resetStartIfBad(){ if (ed.start!==null && !fits($('eDate').value, ed.start, +$('eDur').value, ad.editId)) ed.start = null; }
async function knownPlayer(){
  const p = $('ePhone').value.trim();
  if (!/^[79]\d{7}$/.test(p)){ $('eKnown').classList.add('hide'); return; }
  let j; try { j = await arpc('padel_admin_player', { p_phone: p }); } catch(e){ return; }
  if (p !== $('ePhone').value.trim()) return;
  if (!j || !j.count){ $('eKnown').classList.remove('hide'); $('eKnown').style.cssText = 'background:#eef4ff;color:var(--blue)'; $('eKnown').textContent = 'لاعب جديد، بينحفظ رقمه مع الحجز'; return; }
  if (!$('eName').value.trim()) $('eName').value = j.name;
  $('eKnown').style.cssText = '';
  $('eKnown').classList.remove('hide');
  $('eKnown').textContent = `✓ لاعب مسجل: ${j.name} · ${AR(j.count)} حجوزات · آخر حجز ${dateTxt(j.last)}`;
}
function openEdit(bk, block){
  ad.editId = bk ? bk.id : null; ad.block = !!block || bk?.status==='blocked';
  $('eForm').classList.remove('hide'); $('eDone').classList.add('hide');
  $('edT').textContent = ad.block ? 'إغلاق وقت' : bk ? 'تعديل الحجز ' + bk.id : 'حجز للاعب';
  $('eCust').classList.toggle('hide', ad.block); $('eCust2').classList.toggle('hide', ad.block);
  $('eNoteL').textContent = ad.block ? 'السبب (مثال: صيانة، بطولة)' : 'ملاحظة';
  $('eDur').innerHTML = (ad.block ? [30,60,90,120,180,240,360,720] : [60,90,120,150,180]).map(d => `<option value="${d}">${AR(d)} دقيقة</option>`).join('');
  $('eDate').value = bk?.date || ad.day;
  $('eDur').value = bk?.dur || (ad.block ? 120 : 60);
  ed.start = bk ? bk.start : null; ed.src = bk?.src || 'wa'; ed.priceTouched = !!bk;
  document.querySelectorAll('#eSrcs button').forEach(x => x.classList.toggle('on', x.dataset.src===ed.src));
  $('eName').value = bk?.name || ''; $('ePhone').value = bk?.phone || '';
  $('ePay').value = bk?.pay || 'cash'; $('eStatus').value = bk?.status && bk.status!=='blocked' ? bk.status : 'confirmed';
  $('ePrice').value = bk ? bk.price : priceFor(+$('eDur').value);
  $('eNote').value = bk?.note || '';
  knownPlayer(); renderESlots();
  $('ovEdit').classList.add('show');
  if (!bk && !ad.block) setTimeout(() => $('ePhone').focus(), 250);
}
$('addBk').onclick = () => openEdit(null);
$('addBlock').onclick = () => openEdit(null, true);
const closeEdit = () => $('ovEdit').classList.remove('show');
$('eCancel').onclick = $('eX').onclick = $('eDoneClose').onclick = closeEdit;
$('eSlots').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; ed.start = +b.dataset.s; renderESlots(); };
$('eDate').onchange = async () => { await ensureDay($('eDate').value); resetStartIfBad(); renderESlots(); };
$('eDur').onchange = () => { resetStartIfBad(); if (!ed.priceTouched) $('ePrice').value = priceFor(+$('eDur').value); renderESlots(); };
$('ePrice').oninput = () => ed.priceTouched = true;
$('ePhone').oninput = knownPlayer;
$('eSrcs').onclick = e => { const b = e.target.closest('[data-src]'); if (!b) return; ed.src = b.dataset.src;
  document.querySelectorAll('#eSrcs button').forEach(x => x.classList.toggle('on', x===b)); };
$('eSave').onclick = async () => {
  const date = $('eDate').value, start = ed.start, dur = +$('eDur').value;
  const status = ad.block ? 'blocked' : $('eStatus').value;
  const name = $('eName').value.trim(), phone = $('ePhone').value.trim();
  if (!date){ toast('اختر اليوم'); return; }
  if (!ad.block && !name){ toast('اكتب اسم اللاعب'); $('eName').focus(); return; }
  if (!ad.block && phone && !/^[79]\d{7}$/.test(phone)){ toast('رقم الهاتف غير صحيح'); $('ePhone').focus(); return; }
  if (start===null){ toast('اختر وقت البداية'); return; }
  if (status!=='cancelled' && !fits(date, start, dur, ad.editId)){ toast('الوقت متعارض مع حجز ثاني'); ed.start = null; renderESlots(); return; }
  const data = { date, start, dur, status, note:$('eNote').value.trim(),
    name: ad.block ? 'مغلق' : name, phone: ad.block ? '' : phone, src: ad.block ? '' : ed.src,
    pay: $('ePay').value, price: ad.block ? 0 : (+$('ePrice').value || 0) };
  let bk; const btn = $('eSave'); btn.disabled = true;
  try { bk = await arpc('padel_admin_save', { b: { id: ad.editId || '', ...data } }); bk.price = +bk.price; }
  catch(e){ toast(e.msg); if (e.code==='TAKEN'){ ed.start = null; await refresh(); renderESlots(); } return; }
  finally { btn.disabled = false; }
  ad.day = date; await refresh();
  if (!ad.editId && !ad.block){
    $('eForm').classList.add('hide'); $('eDone').classList.remove('hide');
    $('eDoneCode').textContent = 'رقم الحجز: ' + bk.id + ' · أرسل له التأكيد على الواتساب';
    $('eDoneRows').innerHTML = [['اللاعب',bk.name],['اليوم',dateTxt(bk.date)],['الوقت',fmt(bk.start).s+' – '+fmt(bk.start+bk.dur).s],
      ['المبلغ',AR(bk.price)+' ر.ع'],['الحالة',ST[bk.status][0]]].map(([a,v]) => `<div><span>${a}</span><b>${esc(v)}</b></div>`).join('');
    $('eDoneWa').classList.toggle('hide', !bk.phone);
    if (bk.phone) $('eDoneWa').href = `https://wa.me/968${bk.phone}?text=${encodeURIComponent(confMsg(bk))}`;
  } else { closeEdit(); toast('تم الحفظ'); }
};

$('outAll').onclick = async () => { const b = $('outAll'); if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'متأكد؟ اضغط مرة ثانية'; return; }
  b.disabled = true; try { await arpc('padel_admin_logout_all', {}); toast('تم تسجيل الخروج من كل الأجهزة الثانية'); } catch(e){ toast(e.msg); }
  b.disabled = false; b.dataset.sure = ''; b.textContent = 'خروج من كل الأجهزة الثانية'; };

/* settings */
function fillSettings(){
  const s = S();
  [60,90,120].forEach(d => { $('p'+d).value = s.prices[d]; $('e'+d).checked = s.enabled[d]; });
  const opts = Array.from({length:24}, (_,h) => `<option value="${h}">${hourTxt(h)}</option>`).join('');
  $('sOpen').innerHTML = $('sClose').innerHTML = opts;
  $('sOpen').value = s.open; $('sClose').value = s.close;
  $('sAhead').value = s.ahead; $('sAuto').value = s.auto ? '1' : '0';
  $('sClosed').value = s.closed.join(', '); $('sWa').value = s.wa; $('sMap').value = s.map || ''; $('sBank').value = s.bank; $('sBankName').value = s.bankName || ''; $('sNote').value = s.note; $('sPin').value = '';
}
$('saveSet').onclick = async () => {
  const s = structuredClone(S());
  [60,90,120].forEach(d => { s.prices[d] = +$('p'+d).value || 0; s.enabled[d] = $('e'+d).checked; });
  if (![60,90,120].some(d => s.enabled[d])){ s.enabled[60] = true; toast('لازم مدة وحدة على الأقل'); }
  s.open = +$('sOpen').value; s.close = +$('sClose').value;
  s.ahead = Math.max(1, Math.min(90, +$('sAhead').value || 30)); s.auto = $('sAuto').value==='1';
  s.closed = $('sClosed').value.split(/[,،\s]+/).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x));
  s.wa = $('sWa').value.replace(/\D/g,''); s.map = $('sMap').value.trim(); s.bank = $('sBank').value.trim(); s.bankName = $('sBankName').value.trim(); s.note = $('sNote').value.trim();
  const btn = $('saveSet'); btn.disabled = true;
  try { db.settings = await arpc('padel_admin_settings', { p_data: s, p_new_pin: $('sPin').value.trim() }); cacheSettings(); }
  catch(e){ toast(e.msg); return; } finally { btn.disabled = false; }
  fillSettings(); toast($('sPin').value.trim() ? 'تم حفظ الإعدادات وتغيير الرمز' : 'تم حفظ الإعدادات');
};


/* ================= ADMIN NOTIFICATIONS ================= */
/* push notifications come from the server; while the page is open we also show a toast */
let admSeen = null;
try { admSeen = JSON.parse(localStorage.getItem('spa_adm_seen')); } catch(e) {}
function watchBookings(){
  const first = !admSeen; if (first) admSeen = {};
  db.bookings.forEach(b => {
    const was = admSeen[b.id];
    if (!first && b.status !== 'blocked'){
      const when = dateTxt(b.date) + ' · ' + fmt(b.start).s + ' – ' + fmt(b.start+b.dur).s;
      if (!was && b.src === 'site'){
        const msg = b.name + ' · ' + when + ' · ' + b.price + ' ر.ع';
        toast((b.status === 'pending' ? '🟡 حجز جديد من ' : '🟢 حجز جديد من ') + b.name);
      } else if (was && was !== 'cancelled' && b.status === 'cancelled' && /ألغاه العميل/.test(b.note||'')){
        toast('🔴 ' + b.name + ' ألغى حجزه');
      }
    }
    admSeen[b.id] = b.status;
  });
  try { localStorage.setItem('spa_adm_seen', JSON.stringify(admSeen)); } catch(e) {}
}

mountAppStrip($('appStrip'), {
  installT: 'ثبّت لوحة الإدارة كتطبيق', installS: 'أيقونة خاصة على شاشة جوالك، وتوصلك إشعارات الحجوزات',
  notifT: 'فعّل إشعارات الحجوزات', notifS: 'يوصلك إشعار مع كل حجز جديد أو إلغاء، عشان تأكد بسرعة' });

PWA.saveSub = s => arpc('padel_admin_push_sub', { p_endpoint:s.endpoint, p_p256dh:s.p256dh, p_auth:s.auth });
async function refresh(){ try { await load(); watchBookings(); } catch(e){ return; } renderList(); renderTimeline(); }
async function sync(){
  if (!ad.authed) return;
  try { await load(); } catch(e){ return; }
  watchBookings();
  if (!$('ovEdit').classList.contains('show') && $('t-set').classList.contains('hide')){ renderList(); renderTimeline(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(() => { if (!document.hidden) sync(); }, 15000);
showAdmin();
if (ad.authed) (async () => { try { await load(); watchBookings(); renderAdmin(); PWA.pushSubscribe(); } catch(e){ if (e.code!=='AUTH') toast(e.msg); } })();
