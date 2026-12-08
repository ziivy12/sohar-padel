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
  ['list','day','stats','shop','set'].forEach(t => $('t-'+t).classList.toggle('hide', t!==b.dataset.t));
  if (b.dataset.t==='stats') loadStats(); else if (b.dataset.t==='shop') { if (typeof loadAdmShop==='function') loadAdmShop(); } else renderAdmin();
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
      <div class="bk-m">${isBlock?'':`<span>المدة <b>${AR(b.dur)} د</b></span><span>المبلغ <b>${AR(b.price)} ر.ع</b></span><span>الدفع <b>${b.pay==='cash'?'كاش':'تحويل'}</b></span>`}${b.open ? `<span>🎾 <b>مباراة مفتوحة ${AR(b.taken)}/${AR(b.need)}</b>${(b.mp||[]).map(m => ' · ' + esc(m.name) + ' <bdi>' + esc(m.phone) + '</bdi>').join('')}</span>` : ''}<span>${esc(b.id)}</span>${b.src && b.src!=='site' ? `<span>عبر <b>${SRC[b.src]||''}</b></span>` : ''}${b.note?`<span>📝 ${esc(b.note)}</span>`:''}</div>${typeof shopLine==='function' ? shopLine(b.id) : ''}
      <div class="bk-a">
        ${b.status==='pending'?`<button class="ok" data-a="confirm" data-id="${b.id}">✓ تأكيد</button>`:''}
        ${b.status==='pending'||b.status==='confirmed'?`<button class="no" data-a="cancel" data-id="${b.id}">✕ إلغاء</button>`:''}
        ${b.status==='cancelled'?`<button class="nt" data-a="restore" data-id="${b.id}">↺ استرجاع</button>`:''}
        ${isBlock?`<button class="no" data-a="del" data-id="${b.id}">🔓 فتح الوقت</button>`:`<button class="nt" data-a="edit" data-id="${b.id}">✎ تعديل</button>`}
        ${b.phone?`<a class="w" target="_blank" href="https://wa.me/968${esc(b.phone)}?text=${encodeURIComponent(conf)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg> واتساب</a>`:''}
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

/* ================= STATS ================= */
const stR = { from: null, to: null, preset: 'month' };
(function(){ const t = today0(); let h = '<option value="">اختر…</option>';
  for (let i = 2; i >= -24; i--){ const d = new Date(t.getFullYear(), t.getMonth() + i, 1); h += `<option value="${key(d).slice(0,7)}">${MN[d.getMonth()]} ${AR(d.getFullYear())}</option>`; }
  $('stMonth').innerHTML = h; })();
function presetRange(p){
  const t = today0(), y = t.getFullYear(), m = t.getMonth();
  if (p==='today') return [key(t), key(t)];
  if (p==='week') return [key(addD(t, -t.getDay())), key(addD(t, 6 - t.getDay()))];
  if (p==='last') return [key(new Date(y, m-1, 1)), key(new Date(y, m, 0))];
  if (p==='year') return [key(new Date(y, 0, 1)), key(new Date(y, 11, 31))];
  return [key(new Date(y, m, 1)), key(new Date(y, m+1, 0))];
}
function setRange(from, to, preset){
  stR.from = from; stR.to = to; stR.preset = preset || '';
  document.querySelectorAll('#stPre button').forEach(x => x.classList.toggle('on', x.dataset.p===stR.preset));
  $('stFrom').value = from; $('stTo').value = to;
  $('stMonth').value = preset==='month-pick' || /^\d{4}-\d{2}-01$/.test(from) && key(new Date(+from.slice(0,4), +from.slice(5,7), 0))===to ? from.slice(0,7) : '';
  loadStats();
}
$('stPre').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const [f,t] = presetRange(b.dataset.p); setRange(f, t, b.dataset.p); };
$('stMonth').onchange = () => { const v = $('stMonth').value; if (!v) return; const [y,m] = v.split('-').map(Number);
  setRange(key(new Date(y, m-1, 1)), key(new Date(y, m, 0)), 'month-pick'); };
$('stFrom').onchange = $('stTo').onchange = () => { let f = $('stFrom').value, t = $('stTo').value; if (!f || !t) return;
  if (f > t) [f, t] = [t, f]; setRange(f, t, ''); };
const money = n => AR(Math.round(+n * 1000) / 1000) + ' ر.ع';
const rangeTxt = (f, t) => f===t ? dateTxt(f) : AR(+f.slice(8)) + ' ' + MN[+f.slice(5,7)-1] + (f.slice(0,4)!==t.slice(0,4) ? ' ' + AR(f.slice(0,4)) : '') + ' – ' + AR(+t.slice(8)) + ' ' + MN[+t.slice(5,7)-1] + ' ' + AR(t.slice(0,4));
let stSeq = 0;
async function loadStats(){
  if (!stR.from){ const [f,t] = presetRange('month'); stR.from = f; stR.to = t; $('stFrom').value = f; $('stTo').value = t; $('stMonth').value = f.slice(0,7); }
  $('stLbl').textContent = rangeTxt(stR.from, stR.to);
  const seq = ++stSeq; $('stOut').innerHTML = '<div class="empty">جاري الحساب…</div>';
  let j; try { j = await arpc('padel_admin_stats', { p_from: stR.from, p_to: stR.to }); } catch(e){ if (seq===stSeq) $('stOut').innerHTML = `<div class="empty">${esc(e.msg)}</div>`; return; }
  if (seq===stSeq) renderStats(j);
}
$('stOut').onclick = e => { const c = e.target.closest('[data-tip]'); if (c) toast(c.dataset.tip); };
function hbars(rows){ const mx = Math.max(1, ...rows.map(r => r[1]));
  return rows.map(([l, n, extra]) => `<div class="hb"><span>${l}</span><div><i style="width:${Math.round(n/mx*100)}%"></i></div><b>${AR(n)}${extra?`<small>${extra}</small>`:''}</b></div>`).join(''); }
function renderStats(j){
  const total = j.confirmed, hrs = Math.round(j.minutes / 6) / 10;
  if (!total && !j.pending && !j.cancelled){ $('stOut').innerHTML = '<div class="empty">ما في حجوزات في هذي الفترة</div>'; return; }
  const cashP = +j.revenue ? Math.round(+j.cash / +j.revenue * 100) : 0;
  let h = `<div class="kpis">
    <div class="kpi big"><small>الدخل المؤكد</small><b>${money(j.revenue)}</b></div>
    <div class="kpi"><small>الحجوزات المؤكدة</small><b>${AR(total)}</b></div>
    <div class="kpi"><small>ساعات اللعب</small><b>${AR(hrs)}</b></div>
    <div class="kpi"><small>عدد اللاعبين</small><b>${AR(j.players)}</b></div>
    <div class="kpi"><small>متوسط الحجز</small><b>${total ? AR((+j.revenue / total).toFixed(1).replace(/\.0$/,'')) + ' ر.ع' : '—'}</b></div>
  </div>
  <div class="set"><h3>طريقة الدفع</h3>
    <div class="split${+j.revenue ? '' : ' empty'}"><i style="width:${cashP}%"></i></div>
    <div class="split-l"><span><em class="c1"></em>كاش <b>${money(j.cash)}</b></span><span><em class="c2"></em>تحويل <b>${money(j.bank)}</b></span></div></div>
  <div class="g2 mini">
    <div class="kpi warn"><small>بانتظار التأكيد</small><b>${AR(j.pending)}</b><small>${+j.pendingAmt ? 'مبلغ متوقع ' + money(j.pendingAmt) : ''}</small></div>
    <div class="kpi bad"><small>ملغية</small><b>${AR(j.cancelled)}</b><small>${total + j.cancelled ? 'نسبة الإلغاء ' + AR(Math.round(j.cancelled / (total + j.cancelled) * 100)) + '٪' : ''}</small></div>
  </div>`;
  if (j.series.length){
    // fill the gaps so the chart is a real timeline
    const have = Object.fromEntries(j.series.map(s => [s.k, s])), full = [];
    if (j.monthly){ let d = new Date(+stR.from.slice(0,4), +stR.from.slice(5,7)-1, 1); const end = stR.to.slice(0,7);
      for (let i = 0; i < 140 && key(d).slice(0,7) <= end; i++, d = new Date(d.getFullYear(), d.getMonth()+1, 1)){ const k = key(d).slice(0,7); full.push(have[k] || { k, n: 0, amt: 0 }); } }
    else { for (let d = parse(stR.from), i = 0; key(d) <= stR.to && i < 70; d = addD(d, 1), i++){ const k = key(d); full.push(have[k] || { k, n: 0, amt: 0 }); } }
    j.series = full;
    const mx = Math.max(...j.series.map(s => +s.amt), 1), dense = j.series.length > 16;
    h += `<div class="set"><h3>الدخل ${j.monthly ? 'حسب الشهر' : 'حسب اليوم'}</h3><div class="chart${dense ? ' dense' : ''}">` + j.series.map((s, i) => {
      const lbl = j.monthly ? MN[+s.k.slice(5)-1].slice(0,3) : AR(+s.k.slice(8));
      const tip = (j.monthly ? MN[+s.k.slice(5)-1] + ' ' + AR(s.k.slice(0,4)) : dateTxt(s.k)) + ' · ' + AR(s.n) + ' حجز · ' + money(s.amt);
      const showL = !dense || i === 0 || (i + 1) % 5 === 0;
      return `<div class="col" data-tip="${esc(tip)}">${dense ? '' : `<em>${+s.amt ? AR(Math.round(+s.amt)) : ''}</em>`}<i style="height:${+s.amt ? Math.max(4, Math.round(+s.amt / mx * 100)) : 0}%"></i><span>${showL ? lbl : ''}</span></div>`; }).join('') + `</div><div class="chart-n">اضغط على أي عمود لتفاصيله</div></div>`;
  }
  if (total){
    const DL = { 60:'ساعة', 90:'ساعة ونص', 120:'ساعتين' };
    h += `<div class="set"><h3>المدة</h3>${hbars(Object.entries(j.byDur).sort((a,b) => a[0]-b[0]).map(([d,n]) => [DL[d] || AR(d)+' د', n]))}</div>`;
    h += `<div class="set"><h3>أكثر الأوقات طلبًا</h3>${hbars(j.byHour.map(x => [fmt(x.h*60).s, x.n]))}</div>`;
    h += `<div class="set"><h3>أيام الأسبوع</h3>${hbars([0,1,2,3,4,5,6].map(d => [DN[d], j.byDow[d] || 0]))}</div>`;
    h += `<div class="set"><h3>مصدر الحجز</h3>${hbars(Object.entries(j.bySrc).sort((a,b) => b[1]-a[1]).map(([s,n]) => [SRC[s] || s, n]))}</div>`;
    if (j.top.length) h += `<div class="set"><h3>أكثر اللاعبين حجزًا</h3>${j.top.map((p,i) => `<div class="tp"><span>${AR(i+1)}</span><div><b>${esc(p.name)}</b><small>+968 ${esc(p.phone)}</small></div><em>${AR(p.n)} حجز · ${money(p.amt)}</em></div>`).join('')}</div>`;
  }
  $('stOut').innerHTML = h;
}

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
