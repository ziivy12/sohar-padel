/* ================= ADMIN: SHOP (orders + products) ================= */
const as = { view: 'orders', filter: 'open', orders: [], products: [], kpi: null, editId: null, img: '', seen: null };
try { as.seen = JSON.parse(localStorage.getItem('spa_adm_oseen')); } catch(e) {}
const OSA = { new:['جديد','#c88a00','#fff4d1'], ready:['جاهز','#2457a6','#e7efff'], done:['تم الاستلام','#17a668','#e4f7ee'], cancelled:['ملغي','#e2453c','#fdeceb'] };
const omrA = n => AR(Math.round(+n * 1000) / 1000) + ' ر.ع';
const thumb = p => p.img ? `<img src="${esc(p.img)}" alt="">` : (PSVG[p.cat] || PSVG.other);
const itemsA = items => items.map(i => i.name + (i.qty > 1 ? ' × ' + AR(i.qty) : '')).join('، ');
const timeA = iso => { const d = new Date(new Date(iso).getTime() + OM); const k = d.toISOString().slice(0,10), m = d.getUTCHours()*60 + d.getUTCMinutes(); return dateTxt(k) + ' · ' + fmt(m).s; };

/* linked add-ons inside the bookings list */
function shopLine(bid){
  const os = as.orders.filter(o => o.bid === bid && o.status !== 'cancelled');
  if (!os.length) return '';
  return os.map(o => `<span class="bk-shop">🛒 ${esc(itemsA(o.items))} · ${omrA(o.total)} · ${OSA[o.status][0]}</span>`).join('');
}

async function loadOrdersA(){
  let j; try { j = await arpc('padel_admin_orders', {}); } catch(e){ return false; }
  as.orders = j.orders; as.kpi = j;
  // toast for new orders while the panel is open
  const first = !as.seen; if (first) as.seen = {};
  as.orders.forEach(o => { if (!first && !as.seen[o.id] && o.status === 'new') toast('🛒 طلب جديد من ' + o.name + ' · ' + omrA(o.total)); as.seen[o.id] = o.status; });
  try { localStorage.setItem('spa_adm_oseen', JSON.stringify(as.seen)); } catch(e) {}
  const n = as.orders.filter(o => o.status === 'new').length;
  $('shopBadge').textContent = AR(n); $('shopBadge').classList.toggle('hide', !n);
  return true;
}
async function loadAdmShop(){
  $('oList').innerHTML = as.orders.length ? $('oList').innerHTML : '<div class="empty">جاري التحميل…</div>';
  await Promise.all([loadOrdersA(), loadProducts()]);
  renderAdmShop();
}
async function loadProducts(){ try { as.products = (await arpc('padel_admin_products', {})).map(p => ({ ...p, price: +p.price })); } catch(e) {} }

function renderAdmShop(){
  const k = as.kpi;
  if (k){ $('shN').textContent = AR(as.orders.filter(o => o.status === 'new').length); $('shT').textContent = omrA(k.today); $('shM').textContent = omrA(k.month); }
  $('shOrders').classList.toggle('hide', as.view !== 'orders'); $('shProducts').classList.toggle('hide', as.view !== 'products');
  document.querySelectorAll('#shSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === as.view));
  if (as.view === 'orders') renderOrdersA(); else renderProducts();
}
function renderOrdersA(){
  const f = as.filter, list = as.orders.filter(o => f === 'open' ? (o.status === 'new' || o.status === 'ready') : o.status === f);
  $('oList').innerHTML = list.length ? list.map(o => { const [lbl, c, bg] = OSA[o.status];
    const msg = o.status === 'new' || o.status === 'ready'
      ? `هلا ${o.name.split(' ')[0]} 👋\nطلبك رقم ${o.id} من صحار بادل أرينا جاهز للاستلام 🛍️\n${itemsA(o.items)}\nالمبلغ: ${+o.total} ر.ع`
      : `بخصوص طلبك رقم ${o.id} من صحار بادل أرينا`;
    return `<div class="bk" style="--sc:${c};--sb:${bg}">
      <div class="bk-h"><div class="bk-time">🛍️ ${esc(o.id)}</div><span class="badge">${lbl}</span></div>
      <div class="bk-h" style="margin-top:6px"><div class="who"><b>${esc(o.name)}</b><small>+968 ${esc(o.phone)}</small></div></div>
      <div class="od-it">${o.items.map(i => `<div><span>${i.qty > 1 ? AR(i.qty) + ' × ' : ''}${esc(i.name)}${i.kind === 'rent' ? ' <small>(إيجار)</small>' : ''}</span><b>${omrA(i.price * i.qty)}</b></div>`).join('')}
        <div class="od-tot"><span>الإجمالي</span><span>${omrA(o.total)}</span></div></div>
      <div class="bk-m"><span>الدفع <b>${o.pay === 'cash' ? 'كاش' : 'تحويل'}</b></span><span>${o.bk ? `الاستلام مع حجز <b>${dateTxt(o.bk.date)} · ${fmt(o.bk.start).s}</b>` : 'استلام من الملعب'}</span><span>${timeA(o.created)}</span>${o.note ? `<span>📝 ${esc(o.note)}</span>` : ''}</div>
      <div class="bk-a">
        ${o.status === 'new' ? `<button class="go" data-oa="ready" data-id="${esc(o.id)}">🛍️ جاهز</button>` : ''}
        ${o.status === 'new' || o.status === 'ready' ? `<button class="ok" data-oa="done" data-id="${esc(o.id)}">✓ تم التسليم</button><button class="no" data-oa="cancel" data-id="${esc(o.id)}">✕ إلغاء</button>` : ''}
        ${o.status === 'cancelled' ? `<button class="nt" data-oa="reopen" data-id="${esc(o.id)}">↺ استرجاع</button>` : ''}
        <a class="w" target="_blank" href="https://wa.me/968${esc(o.phone)}?text=${encodeURIComponent(msg)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg> واتساب</a>
      </div></div>`; }).join('') : `<div class="empty">${f === 'open' ? 'ما في طلبات مفتوحة 👌' : 'ما في طلبات هنا'}</div>`;
  const top = as.kpi?.top || [];
  $('oTop').innerHTML = top.length ? `<div class="set"><h3>الأكثر مبيعًا هذا الشهر · ${AR(as.kpi.monthN)} طلب</h3>${top.map((t, i) => `<div class="tp"><span>${AR(i+1)}</span><div><b>${esc(t.name)}</b></div><em>${AR(t.qty)} قطعة · ${omrA(t.amt)}</em></div>`).join('')}</div>` : '';
}
$('shSeg').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; as.view = b.dataset.v; renderAdmShop(); };
$('oFilters').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; as.filter = b.dataset.f;
  document.querySelectorAll('#oFilters button').forEach(x => x.classList.toggle('on', x === b)); renderOrdersA(); };
$('oList').onclick = async e => {
  const b = e.target.closest('[data-oa]'); if (!b) return;
  if (b.dataset.oa === 'cancel' && b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'متأكد؟'; return; }
  b.disabled = true;
  try { await arpc('padel_admin_order_action', { p_id: b.dataset.id, p_action: b.dataset.oa }); } catch(err){ toast(err.msg); b.disabled = false; return; }
  toast({ ready:'تمام ✅ وصل إشعار للاعب إن طلبه جاهز', done:'تم تسليم الطلب', cancel:'تم إلغاء الطلب ورجعت الكمية', reopen:'تم استرجاع الطلب' }[b.dataset.oa]);
  await loadAdmShop();
};

/* products */
function renderProducts(){
  $('pList').innerHTML = as.products.length ? as.products.map((p, i) => `<div class="pr-row${p.active ? '' : ' off'}">
    <div class="mv"><button data-mv="-1" data-id="${p.id}" ${i === 0 ? 'disabled' : ''} aria-label="فوق">▲</button><button data-mv="1" data-id="${p.id}" ${i === as.products.length - 1 ? 'disabled' : ''} aria-label="تحت">▼</button></div>
    <div class="xi">${thumb(p)}</div>
    <div class="xt"><b>${esc(p.name)}</b><small>${omrA(p.price)}${p.kind === 'rent' ? ' · إيجار' : ''}</small>
      <span style="font-size:12px;color:var(--muted)">${p.stock == null ? 'بدون حد للكمية' : p.stock <= 0 ? '⚠️ نفدت الكمية' : 'المتوفر ' + AR(p.stock)}${p.active ? '' : ' · مخفي'}</span></div>
    <button class="ed" data-ed="${p.id}">تعديل</button></div>`).join('')
    : '<div class="empty">ما في منتجات، أضف أول منتج</div>';
}
$('pList').onclick = async e => {
  const ed = e.target.closest('[data-ed]'); if (ed){ openProd(as.products.find(p => p.id === +ed.dataset.ed)); return; }
  const mv = e.target.closest('[data-mv]'); if (!mv) return;
  mv.disabled = true; try { await arpc('padel_admin_product_move', { p_id: +mv.dataset.id, p_dir: +mv.dataset.mv }); } catch(err){ toast(err.msg); }
  await loadProducts(); renderProducts();
};
$('addProd').onclick = () => openProd(null);
function prevImg(){ $('pPrev').innerHTML = as.img ? `<img src="${esc(as.img)}" alt="">` : (PSVG[$('pCat').value] || PSVG.other); $('pImgDel').classList.toggle('hide', !as.img); }
function openProd(p){
  as.editId = p ? p.id : null; as.img = p?.img || '';
  $('pT').textContent = p ? 'تعديل المنتج' : 'منتج جديد';
  $('pName').value = p?.name || ''; $('pNameEn').value = p?.name_en || ''; $('pDesc').value = p?.descr || ''; $('pDescEn').value = p?.descr_en || '';
  $('pCat').value = p?.cat || 'balls'; $('pKind').value = p?.kind || 'sale'; $('pPrice').value = p ? p.price : '';
  $('pStock').value = p?.stock ?? ''; $('pActive').checked = p ? p.active : true;
  $('pDel').classList.toggle('hide', !p); $('pDel').dataset.sure = ''; $('pDel').textContent = 'حذف المنتج';
  prevImg(); $('ovProd').classList.add('show');
}
const closeProd = () => $('ovProd').classList.remove('show');
$('pX').onclick = closeProd;
$('ovProd').onclick = e => { if (e.target.id === 'ovProd') closeProd(); };
$('pCat').onchange = prevImg;
$('pImgDel').onclick = () => { as.img = ''; prevImg(); };
/* photo → square-ish webp/jpeg ≤ 640px so it stays small */
$('pFile').onchange = async () => {
  const f = $('pFile').files[0]; $('pFile').value = ''; if (!f) return;
  try {
    // data: URL (the page's CSP allows data: images, not blob:)
    const url = await new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = bad; r.readAsDataURL(f); }), im = new Image();
    await new Promise((ok, bad) => { im.onload = ok; im.onerror = bad; im.src = url; });
    const s = Math.min(1, 640 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    let d = c.toDataURL('image/webp', .8); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', .82);
    for (let q = .7; d.length > 380000 && q > .3; q -= .1) d = c.toDataURL('image/jpeg', q);
    if (d.length > 390000){ toast('الصورة كبيرة، جرّب صورة ثانية'); return; }
    as.img = d; prevImg();
  } catch(e){ toast('ما قدرنا نقرأ الصورة'); }
};
$('pSave').onclick = async () => {
  const name = $('pName').value.trim(), price = +$('pPrice').value, stock = $('pStock').value.trim();
  if (name.length < 2){ toast('اكتب اسم المنتج'); $('pName').focus(); return; }
  if (!(price > 0)){ toast('اكتب السعر'); $('pPrice').focus(); return; }
  const btn = $('pSave'); btn.disabled = true;
  try { await arpc('padel_admin_product_save', { p: { id: as.editId || '', name, name_en: $('pNameEn').value.trim(), descr: $('pDesc').value.trim(), descr_en: $('pDescEn').value.trim(),
      cat: $('pCat').value, kind: $('pKind').value, price, img: as.img, stock: stock === '' ? '' : Math.max(0, Math.floor(+stock)), active: $('pActive').checked } }); }
  catch(e){ toast(e.msg); return; } finally { btn.disabled = false; }
  closeProd(); toast('تم حفظ المنتج ✅'); await loadProducts(); renderProducts();
};
$('pDel').onclick = async () => { const b = $('pDel');
  if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'متأكد؟ اضغط مرة ثانية'; return; }
  b.disabled = true; try { await arpc('padel_admin_product_del', { p_id: as.editId }); } catch(e){ toast(e.msg); b.disabled = false; return; }
  b.disabled = false; closeProd(); toast('تم حذف المنتج'); await loadProducts(); renderProducts(); };

Object.assign(ERR, { PNAME:'اكتب اسم المنتج (حرفين على الأقل)', IMG:'الصورة غير صالحة أو كبيرة', PSTOCK:'الكمية غير صحيحة' });

/* keep orders fresh: badge + bookings list + this tab */
async function shopTick(){
  if (!ad.authed || document.hidden) return;
  if (!await loadOrdersA()) return;
  if (!$('t-shop').classList.contains('hide')){ if (as.view === 'orders') renderAdmShop(); else { const k = as.kpi; $('shN').textContent = AR(as.orders.filter(o => o.status === 'new').length); } }
  if (!$('t-list').classList.contains('hide') && !$('ovEdit').classList.contains('show')) renderList();
}
setInterval(shopTick, 15000);
document.addEventListener('visibilitychange', shopTick);
if (ad.authed) shopTick();
// open the shop tab from a notification link (admin/#shop)
function admHash(){ if (location.hash === '#shop'){ history.replaceState(null, '', location.pathname); document.querySelector('.tabs [data-t="shop"]')?.click(); } }
admHash(); window.addEventListener('hashchange', admHash);
