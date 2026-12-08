/* ================= SHOP (player page) ================= */
/* Products come from the admin panel. Two ways to buy:
   1) add-ons inside the booking form (paid with the booking, ready at the court)
   2) the shop sheet on its own, picked up at the court (optionally with one of my bookings) */
const SVG = PSVG;
const SH = { items: [], cart: {}, extras: {}, pickup: '', pay: 'cash', view: 'list', orders: [], oseen: {} };
try { SH.oseen = JSON.parse(localStorage.getItem('spa_oseen')) || {}; } catch(e) {}
const pName = p => EN && p.name_en ? p.name_en : p.name;
const pDesc = p => EN && p.descr_en ? p.descr_en : p.descr;
const omr = n => AR(Math.round(+n * 1000) / 1000) + L(' ر.ع', ' OMR');
const pImg = p => p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : (SVG[p.cat] || SVG.other);
const prod = id => SH.items.find(p => p.id === +id);
const sumOf = cart => Object.entries(cart).reduce((s, [id, q]) => s + (prod(id) ? +prod(id).price * q : 0), 0);
const cntOf = cart => Object.values(cart).reduce((s, q) => s + q, 0);
const OST = { new:[L('نجهّز طلبك','Being prepared'),'#c88a00','#fff4d1'], ready:[L('جاهز للاستلام','Ready for pickup'),'#2457a6','#e7efff'],
  done:[L('تم الاستلام','Picked up'),'#17a668','#e4f7ee'], cancelled:[L('ملغي','Cancelled'),'#e2453c','#fdeceb'] };
const ERR2 = { CART:L('السلة فاضية أو فيها كمية غير صحيحة','Your cart is empty or has an invalid quantity'), GONE:L('منتج في السلة ما عاد متوفر، حدّث الصفحة','An item is no longer available, refresh the page'),
  STOCK:L('الكمية المطلوبة أكثر من المتوفر','Not enough stock for this quantity'), RENTBK:L('الإيجار يكون مع حجز بس','Rentals come with a booking only'),
  OLIMIT:L('عندك ٥ طلبات مفتوحة، استلمها أول','You have 5 open orders, pick them up first'), OSTATE:L('الطلب صار قيد التجهيز، للإلغاء راسلنا على الواتساب','The order is already being prepared, message us on WhatsApp to cancel') };
Object.assign(ERR, ERR2);

function stepper(id, q, scope){
  const p = prod(id);
  if (!q) return `<button class="sp-add" data-sc="${scope}" data-inc="${id}" ${p.out ? 'disabled' : ''}>${p.out ? L('نفدت','Sold out') : L('أضف','Add') + ' +'}</button>`;
  return `<div class="sp-q"><button data-sc="${scope}" data-dec="${id}" aria-label="-">−</button><b>${AR(q)}</b><button data-sc="${scope}" data-inc="${id}" aria-label="+">+</button></div>`;
}
const tag = p => p.out ? `<em class="sp-tag out">${L('نفدت الكمية','Sold out')}</em>` : p.left != null ? `<em class="sp-tag">${L('باقي ','Only ') + AR(p.left) + L(' بس',' left')}</em>` : p.kind === 'rent' ? `<em class="sp-tag rent">${L('إيجار','Rental')}</em>` : '';

/* ---- 1) booking add-ons ---- */
function renderExtras(){
  const box = $('xBox'); if (!box) return;
  const list = SH.items;
  box.classList.toggle('hide', !list.length);
  if (!list.length) return;
  $('xList').innerHTML = list.map(p => `<div class="xr${SH.extras[p.id] ? ' on' : ''}${p.out ? ' out' : ''}"><div class="xi">${pImg(p)}</div>
    <div class="xt"><b>${esc(pName(p))}</b><small>${omr(p.price)}${p.kind === 'rent' ? L(' · إيجار للحجز',' · rental per booking') : ''}</small>${tag(p)}</div>${stepper(p.id, SH.extras[p.id] || 0, 'x')}</div>`).join('');
  const n = cntOf(SH.extras);
  $('xSum').textContent = n ? '+ ' + omr(sumOf(SH.extras)) : '';
}
/* booking total in the bottom bar includes add-ons */
const _update = update;
update = function(){ _update(); const x = sumOf(SH.extras);
  if (st.start !== null && x){ $('sumPrice').innerHTML = AR(Math.round((priceOf(st.dur) + x) * 1000) / 1000) + ` <em>${L('ر.ع','OMR')}</em>`;
    $('sumTxt').textContent += L(' · مع الإضافات',' · with add-ons'); } };

function mountExtras(){
  const sec = document.createElement('section'); sec.className = 'card hide'; sec.id = 'xBox';
  sec.innerHTML = `<div class="step-h"><span class="n">🛍️</span><h2>${L('تبي شي مع حجزك؟','Add anything to your booking?')}</h2><span class="side" id="xSum"></span></div>
    <p class="x-note">${L('اختياري · نجهزه لك في الملعب ويتحسب مع مبلغ الحجز','Optional · ready for you at the court, added to your booking total')}</p><div class="xl" id="xList"></div>`;
  const step4 = $('meBox').closest('section'); step4.parentNode.insertBefore(sec, step4);
  sec.addEventListener('click', onQty);
}

/* ---- 2) shop banner + sheet ---- */
function mountShop(){
  const b = document.createElement('button'); b.className = 'shop-ban hide'; b.id = 'shopBan'; b.type = 'button';
  b.innerHTML = `<div class="sb-t"><small>${L('جديد','New')}</small><b>${L('متجر صحار بادل','Sohar Padel shop')}</b><span>${L('كور، مسكات ومضارب · اطلب واستلم من الملعب','Balls, grips & rackets · order and pick up at the court')}</span></div><div class="sb-i" id="sbImgs"></div><em>${EN ? '→' : '←'}</em>`;
  const open = $('openBox'); open.parentNode.insertBefore(b, open.nextSibling);
  b.onclick = () => openShop();
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'ovShop';
  ov.innerHTML = `<div class="sheet shop-sheet"><div class="sheet-h"><h3>${L('🛍️ متجر الملعب','🛍️ Court shop')}</h3><button id="shopClose" aria-label="${L('إغلاق','Close')}">✕</button></div><div id="shopBody"></div></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('#shopClose')) closeShop(); else onShop(e); });
  const ft = document.createElement('a'); ft.className = 'soc soc-shop'; ft.href = '#shop'; ft.setAttribute('aria-label', L('المتجر','Shop'));
  ft.innerHTML = `<span><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg></span><small>${L('المتجر','Shop')}</small>`;
  ft.onclick = e => { e.preventDefault(); openShop(); };
  document.querySelector('footer .socials')?.prepend(ft);
}
function renderBanner(){
  const list = SH.items.filter(p => p.kind === 'sale');
  $('shopBan').classList.toggle('hide', !list.length);
  $('sbImgs').innerHTML = list.slice(0, 3).map(p => `<i>${pImg(p)}</i>`).join('');
}
function openShop(){ SH.view = SH.view === 'done' ? 'list' : SH.view; renderShop(); $('ovShop').classList.add('show'); loadShop(); }
function closeShop(){ $('ovShop').classList.remove('show'); if (SH.view === 'done'){ SH.view = 'list'; } }
function upcoming(){ const now = nowMs(); return myBk.filter(b => b.mine && (b.status === 'pending' || b.status === 'confirmed') && tEnd(b) > now).sort((a, b) => tStart(a) - tStart(b)); }
function renderShop(){
  const body = $('shopBody');
  if (SH.view === 'done') return; // success screen stays until closed
  if ($('sName')){ SH.nm = $('sName').value; SH.ph = $('sPhone').value; } // keep what was typed across re-renders
  const ups = upcoming();
  if (SH.pickup && !ups.some(b => b.id === SH.pickup)) SH.pickup = '';
  const rentOk = !!SH.pickup;
  const list = SH.items.filter(p => p.kind === 'sale' || rentOk);
  // drop rentals from the cart if the booking link was removed
  Object.keys(SH.cart).forEach(id => { const p = prod(id); if (!p || (p.kind === 'rent' && !rentOk)) delete SH.cart[id]; });
  const n = cntOf(SH.cart), tot = sumOf(SH.cart);
  $('shopDot').textContent = n ? AR(n) : ''; $('shopDot').classList.toggle('hide', !n);
  if (SH.view === 'cart' && !n) SH.view = 'list';
  if (SH.view === 'list'){
    body.innerHTML = (list.length ? `<div class="sp-grid">${list.map(p => `<div class="sp${SH.cart[p.id] ? ' on' : ''}${p.out ? ' out' : ''}"><div class="sp-i">${pImg(p)}${tag(p)}</div>
      <b>${esc(pName(p))}</b>${pDesc(p) ? `<small>${esc(pDesc(p))}</small>` : ''}<div class="sp-f"><span>${omr(p.price)}</span>${stepper(p.id, SH.cart[p.id] || 0, 's')}</div></div>`).join('')}</div>`
      : `<div class="empty">${L('المتجر فاضي حاليًا، ارجع لنا قريب','The shop is empty for now, check back soon')}</div>`)
      + (SH.items.some(p => p.kind === 'rent') && !rentOk ? `<p class="x-note" style="margin-top:12px">🎾 ${L('تأجير المضارب يظهر لما تربط الطلب بحجزك، أو أضفه وأنت تحجز','Racket rental shows when you link the order to a booking, or add it while booking')}</p>` : '')
      + `<div class="sp-bar"><div><small>${n ? AR(n) + L(' منتج',' item' + (n > 1 ? 's' : '')) : L('السلة فاضية','Cart is empty')}</small><b>${omr(tot)}</b></div><button class="cta" data-go="cart" ${n ? '' : 'disabled'}>${L('متابعة الطلب','Checkout')}</button></div>`;
    return;
  }
  // checkout
  const s = S();
  body.innerHTML = `<button class="sp-back" data-go="list">${EN ? '←' : '→'} ${L('رجوع للمنتجات','Back to products')}</button>
    <div class="sp-cart">${Object.entries(SH.cart).map(([id, q]) => { const p = prod(id); return `<div class="xr on"><div class="xi">${pImg(p)}</div><div class="xt"><b>${esc(pName(p))}</b><small>${omr(p.price * q)}</small></div>${stepper(p.id, q, 's')}</div>`; }).join('')}</div>
    <div class="field" style="margin-top:14px"><label>${L('الاستلام','Pickup')}</label>
      <div class="sp-pk"><button data-pk="" class="${!SH.pickup ? 'on' : ''}"><b>${L('من الملعب','At the court')}</b><small>${L('أي وقت في الدوام','Any time during opening hours')}</small></button>
      ${ups.slice(0, 3).map(b => `<button data-pk="${esc(b.id)}" class="${SH.pickup === b.id ? 'on' : ''}"><b>${L('مع حجزي','With my booking')}</b><small>${dateTxt(b.date)} · ${fmt(b.start).s}</small></button>`).join('')}</div></div>
    ${me ? `<div class="me"><div class="av">${esc(me.name.trim()[0] || '؟')}</div><div><b>${esc(me.name)}</b><small>+968 ${esc(me.phone)}</small></div></div>`
      : `<div class="field"><label for="sName">${L('الاسم','Name')}</label><input id="sName" autocomplete="name" placeholder="${L('اسمك','Your name')}" value="${esc(SH.nm || '')}"></div>
         <div class="field"><label for="sPhone">${L('رقم الهاتف (واتساب)','Phone number (WhatsApp)')}</label><div class="tel"><span>+968</span><input id="sPhone" inputmode="numeric" maxlength="8" placeholder="9XXXXXXX" autocomplete="tel" value="${esc(SH.ph || '')}"></div></div>`}
    <div class="field"><label>${L('الدفع','Payment')}</label><div class="seats sp-pay"><button data-sp="cash" class="${SH.pay === 'cash' ? 'on' : ''}">${L('كاش عند الاستلام','Cash on pickup')}</button><button data-sp="bank" class="${SH.pay === 'bank' ? 'on' : ''}">${L('تحويل بنكي','Bank transfer')}</button></div>
      ${SH.pay === 'bank' ? `<p class="x-note">${L('حوّل على الرقم ','Transfer to ')}<b dir="ltr">${esc(s.bank)}</b>${s.bankName ? ` (${esc(s.bankName)})` : ''}${L(' وأرسل الإيصال على الواتساب',' and send the receipt on WhatsApp')}</p>` : ''}</div>
    <div class="sp-bar"><div><small>${L('الإجمالي','Total')}</small><b>${omr(tot)}</b></div><button class="cta" id="spGo">${L('أكّد الطلب','Place order')}</button></div>`;
}
function onQty(e){
  const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'); const b = inc || dec; if (!b) return false;
  const id = +(b.dataset.inc || b.dataset.dec), cart = b.dataset.sc === 'x' ? SH.extras : SH.cart, p = prod(id); if (!p) return true;
  const q = (cart[id] || 0) + (inc ? 1 : -1);
  if (inc && p.left != null && q > p.left){ toast(ERR.STOCK); return true; }
  if (q <= 0) delete cart[id]; else cart[id] = Math.min(q, 20);
  if (b.dataset.sc === 'x'){ renderExtras(); update(); } else renderShop();
  return true;
}
async function onShop(e){
  if (onQty(e)) return;
  const go = e.target.closest('[data-go]'); if (go){ SH.view = go.dataset.go; renderShop(); $('ovShop').querySelector('.sheet').scrollTop = 0; return; }
  const pk = e.target.closest('[data-pk]'); if (pk){ SH.pickup = pk.dataset.pk; renderShop(); return; }
  const sp = e.target.closest('[data-sp]'); if (sp){ SH.pay = sp.dataset.sp; renderShop(); return; }
  const wa = e.target.closest('[data-wa]'); if (wa) return;
  if (e.target.closest('[data-close]')){ closeShop(); return; }
  if (e.target.closest('[data-mine]')){ closeShop(); openMine(); return; }
  if (e.target.id === 'spGo') placeOrder(e.target);
}
async function placeOrder(btn){
  const name = me ? me.name : ($('sName')?.value || '').trim(), phone = me ? me.phone : ($('sPhone')?.value || '').trim();
  if (name.length < 2){ toast(L('اكتب اسمك','Enter your name')); $('sName')?.focus(); return; }
  if (!/^[79]\d{7}$/.test(phone)){ toast(ERR.PHONE); $('sPhone')?.focus(); return; }
  const items = Object.entries(SH.cart).map(([id, qty]) => ({ id: +id, qty }));
  btn.disabled = true; btn.textContent = L('جاري الطلب…','Ordering…');
  let r; try { r = await rpc('padel_order', { p_name: name, p_phone: phone, p_items: items, p_pay: SH.pay, p_dev: DEV, p_bid: SH.pickup || null }); }
  catch(err){ toast(err.msg); btn.disabled = false; btn.textContent = L('أكّد الطلب','Place order'); loadShop(); return; }
  me = { name, phone }; saveMe(); renderMe(); PWA.pushSubscribe();
  SH.oseen[r.id] = 'new'; saveOseen();
  const bk = SH.pickup ? myBk.find(b => b.id === SH.pickup) : null;
  showDone(r, name, phone, SH.pay, bk);
  SH.cart = {}; SH.pickup = ''; $('shopDot').classList.add('hide'); loadShop(); loadOrders();
}
function itemsTxt(items){ return items.map(i => (EN && i.name_en ? i.name_en : i.name) + (i.qty > 1 ? ' × ' + AR(i.qty) : '')).join(L('، ', ', ')); }
function showDone(r, name, phone, pay, bk){
  SH.view = 'done';
  const s = S(), when = bk ? dateTxt(bk.date) + ' · ' + fmt(bk.start).s : L('من الملعب','At the court');
  const payTxt = pay === 'cash' ? L('كاش عند الاستلام','Cash on pickup') : L('تحويل بنكي','Bank transfer');
  const msg = EN ? `Shop order – Sohar Padel Arena\nOrder no.: ${r.id}\nName: ${name}\nPhone: ${phone}\nItems: ${itemsTxt(r.items)}\nTotal: ${+r.total} OMR (${payTxt})\nPickup: ${when}`
    : `طلب من المتجر – صحار بادل أرينا\nرقم الطلب: ${r.id}\nالاسم: ${name}\nالهاتف: ${phone}\nالطلب: ${itemsTxt(r.items)}\nالمبلغ: ${+r.total} ر.ع (${payTxt})\nالاستلام: ${when}`;
  $('shopBody').innerHTML = `<div class="done-ic">🛍️</div><h3>${L('وصلنا طلبك!','Order received!')}</h3>
    <div class="code">${L('رقم الطلب: ','Order no. ') + esc(r.id)} · ${L('بيوصلك إشعار أول ما يجهز','You\'ll be notified when it\'s ready')}</div>
    <div class="rows"><div><span>${L('الطلب','Items')}</span><b>${esc(itemsTxt(r.items))}</b></div><div><span>${L('الاستلام','Pickup')}</span><b>${esc(when)}</b></div>
      <div><span>${L('الدفع','Payment')}</span><b>${payTxt}</b></div><div><span>${L('المبلغ','Amount')}</span><b>${omr(r.total)}</b></div></div>
    <button class="btn2" data-mine="1">${L('تابع حالة طلبك','Track your order')}</button>
    <a class="wa" data-wa="1" target="_blank" rel="noopener" href="https://wa.me/${esc(s.wa)}?text=${encodeURIComponent(msg)}">${L('أرسل الطلب على الواتساب','Send the order on WhatsApp')}</a>
    <button class="ghost" data-close="1">${L('تم','Done')}</button>`;
  $('ovShop').querySelector('.sheet').scrollTop = 0;
}
async function loadShop(){
  let j; try { j = await rpc('padel_shop'); } catch(e){ return; }
  SH.items = j.map(p => ({ ...p, price: +p.price }));
  Object.keys(SH.extras).forEach(id => { if (!prod(id) || prod(id).out) delete SH.extras[id]; });
  renderExtras(); renderBanner(); update();
  if ($('ovShop').classList.contains('show')) renderShop();
}

/* ---- booking + add-ons: order is placed right after the booking succeeds ---- */
const _book = $('cta').onclick;
$('cta').onclick = async function(){
  const before = myBk[0]?.id;
  const extras = { ...SH.extras };
  await _book.call(this);
  const b = myBk[0];
  if (!b || b.id === before || !cntOf(extras)) return;
  const items = Object.entries(extras).map(([id, qty]) => ({ id: +id, qty }));
  let r; try { r = await rpc('padel_order', { p_name: b.name, p_phone: b.phone, p_items: items, p_pay: b.pay, p_dev: DEV, p_bid: b.id }); }
  catch(e){ toast(L('انحجز الوقت، بس الإضافات ما انطلبت: ','Booked, but the add-ons failed: ') + e.msg); loadShop(); return; }
  SH.extras = {}; SH.oseen[r.id] = 'new'; saveOseen(); renderExtras(); loadShop(); loadOrders();
  // show add-ons in the confirmation sheet and the WhatsApp message
  const rows = $('rows'), tot = +b.price + +r.total;
  rows.lastElementChild.insertAdjacentHTML('beforebegin', `<div><span>${L('الإضافات','Add-ons')}</span><b>${esc(itemsTxt(r.items))}</b></div>`);
  rows.lastElementChild.innerHTML = `<span>${L('المبلغ','Amount')}</span><b>${omr(tot)}</b>`;
  const wa = $('waBtn'), [base, q] = wa.href.split('?text='), t = decodeURIComponent(q || '');
  wa.href = base + '?text=' + encodeURIComponent(t + (EN ? `\nAdd-ons (${r.id}): ${itemsTxt(r.items)} = ${+r.total} OMR\nTotal: ${tot} OMR` : `\nالإضافات (${r.id}): ${itemsTxt(r.items)} = ${+r.total} ر.ع\nالإجمالي: ${tot} ر.ع`));
};

/* ---- my orders (inside «حجوزاتي») ---- */
function saveOseen(){ try { localStorage.setItem('spa_oseen', JSON.stringify(SH.oseen)); } catch(e) {} }
async function loadOrders(){
  if (!me){ SH.orders = []; renderOrders(); return; }
  try { SH.orders = await rpc('padel_my_orders', { p_phone: me.phone, p_dev: DEV }); } catch(e){ return; }
  SH.orders.forEach(o => { const was = SH.oseen[o.id];
    if (was && was !== o.status) toast(o.status === 'ready' ? L('🛍️ طلبك جاهز، استلمه من الملعب','🛍️ Your order is ready for pickup') : o.status === 'cancelled' ? L('❌ تم إلغاء طلبك ','❌ Order cancelled ') + o.id : L('✅ تم استلام طلبك','✅ Order picked up'));
    SH.oseen[o.id] = o.status; });
  saveOseen(); renderOrders();
}
function renderOrders(){
  let box = $('ordBox');
  if (!box){ box = document.createElement('div'); box.id = 'ordBox'; $('mineList').after(box);
    box.onclick = async e => { const b = e.target.closest('[data-ocx]'); if (!b) return;
      if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = L('متأكد؟ اضغط مرة ثانية','Sure? Tap again'); return; }
      b.disabled = true; try { await rpc('padel_order_cancel', { p_id: b.dataset.ocx, p_phone: me.phone, p_dev: DEV }); toast(L('تم إلغاء الطلب','Order cancelled')); SH.oseen[b.dataset.ocx] = 'cancelled'; await loadOrders(); loadShop(); }
      catch(err){ toast(err.msg); b.disabled = false; b.dataset.sure = ''; b.textContent = L('إلغاء الطلب','Cancel order'); } }; }
  const list = me ? SH.orders : [];
  if (!list.length){ box.innerHTML = ''; return; }
  const active = list.filter(o => o.status === 'new' || o.status === 'ready'), old = list.filter(o => !active.includes(o)).slice(0, 6);
  const card = o => { const [lbl, c, bg] = OST[o.status];
    return `<div class="mb${active.includes(o) ? '' : ' old'}" style="--sc:${c};--sb:${bg}"><div class="mb-h"><b>🛍️ ${L('طلب ','Order ') + esc(o.id)}</b><span class="badge">${lbl}</span></div>
      <p class="ord-it">${o.items.map(i => `<span>${esc(EN && i.name_en ? i.name_en : i.name)}${i.qty > 1 ? ' × ' + AR(i.qty) : ''}</span>`).join('')}</p>
      <p>${omr(o.total)} · ${o.pay === 'cash' ? L('كاش','Cash') : L('تحويل بنكي','Bank transfer')} · ${o.bk ? L('مع حجز ','With booking ') + dateTxt(o.bk.date) + ' ' + fmt(o.bk.start).s : L('استلام من الملعب','Pickup at the court')}</p>
      ${o.status === 'ready' ? `<p>${L('طلبك جاهز ✅ استلمه من الملعب','Your order is ready ✅ pick it up at the court')}</p>` : ''}
      ${o.status === 'new' ? `<button class="x" data-ocx="${esc(o.id)}">${L('إلغاء الطلب','Cancel order')}</button>` : ''}</div>`; };
  box.innerHTML = `<div class="sec">${L('طلباتي من المتجر','My shop orders')}</div>` + active.map(card).join('') + old.map(card).join('');
}
const _openMine = openMine;
openMine = async function(){ await _openMine(); loadOrders(); };
$('mineBtn').onclick = openMine; $('upBox').onclick = openMine;
const _renderMine = renderMine;
renderMine = function(){ _renderMine(); renderOrders(); };

mountExtras(); mountShop(); loadShop();
$('shopTop').onclick = () => openShop();
if (me) loadOrders();
// poll my open orders so the "ready" toast shows while the page is open
setInterval(() => { if (!document.hidden && me && SH.orders.some(o => o.status === 'new' || o.status === 'ready')) loadOrders(); }, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) loadOrders(); });
// links from notifications
function onHash(){ const h = location.hash; if (h === '#orders') openMine(); else if (h === '#shop') openShop(); if (h) history.replaceState(null, '', location.pathname); }
onHash(); window.addEventListener('hashchange', onHash);
