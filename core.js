/* ================= DATA LAYER (online: Supabase RPC) ================= */
/* language: player page only, remembered per device (admin stays Arabic) */
let LANG = 'ar'; try { if (localStorage.getItem('spa_lang') === 'en' && document.documentElement.dataset.app !== 'admin') LANG = 'en'; } catch(e) {}
const EN = LANG === 'en';
const L = (a, e) => EN ? e : a;
const API = 'https://ndivzngrcfqasrrnbqpc.supabase.co/rest/v1/rpc/';
const API_KEY = 'sb_publishable_MTvYpnPzklb7ZXlTWj15VA_6vOChQQ0';
const ERR = { TAKEN:'هذا الوقت انحجز للتو، اختر وقت ثاني', PHONE:'رقم الهاتف غير صحيح', NAME:'اكتب الاسم (حرفين على الأقل)',
  DAY:'هذا اليوم غير متاح للحجز', CLOSED:'الملعب مغلق في هذا اليوم', HOURS:'الوقت خارج ساعات الدوام', PAST:'هذا الوقت فات، اختر وقت ثاني',
  LIMIT:'عندك ٥ حجوزات قادمة، ما تقدر تحجز أكثر', LATE:'ما تقدر تلغي قبل الموعد بأقل من ساعتين، تواصل معنا على الواتساب',
  NOTFOUND:'الحجز غير موجود', STATE:'ما ينفع هذا الإجراء على هذا الحجز', AUTH:'انتهت الجلسة، سجّل دخولك مرة ثانية',
  PIN:'الرمز غير صحيح', LOCKED:'محاولات كثيرة، جرّب بعد ربع ساعة', PINFMT:'الرمز لازم يكون من ٦ إلى ٨ أرقام', DUR:'هذي المدة غير متاحة', PAY:'اختر طريقة الدفع', RATE:'محاولات كثيرة من نفس الشبكة، حاول بعد شوي أو تواصل معنا على الواتساب', DEV:'حدّث الصفحة وحاول مرة ثانية', PRICE:'المبلغ غير صحيح', SET:'في قيمة غير صحيحة في الإعدادات، راجعها', SEATS:'اختر عددكم', OPENLATE:'المباراة المفتوحة لازم تنحجز قبل موعدها بـ٦ ساعات على الأقل عشان يلحق الناس ينضمون', MFULL:'المباراة اكتملت أو ما عادت متاحة', MOWN:'هذي مباراتك أنت 😄', MIN:'أنت منضم لهذي المباراة من قبل', MLOCK:'المباراة اكتملت وتأكدت، للانسحاب تواصل معنا على الواتساب', RATETIME:'انتهى وقت التقييم', NOTMINE:'تقدر تلغي الحجز بس من الجوال اللي حجزت منه، أو تواصل معنا على الواتساب' };
const ERR_EN = { TAKEN:'This time was just booked, pick another one', PHONE:'Invalid phone number', NAME:'Enter your name (2 letters at least)',
  DAY:'This day is not available for booking', CLOSED:'The court is closed on this day', HOURS:'This time is outside opening hours', PAST:'This time has passed, pick another one',
  LIMIT:'You already have 5 upcoming bookings', LATE:'Bookings can\'t be cancelled less than 2 hours before the start, contact us on WhatsApp',
  NOTFOUND:'Booking not found', STATE:'This action isn\'t possible for this booking', DUR:'This duration is not available', PAY:'Choose a payment method',
  RATE:'Too many attempts from this network, try again shortly or contact us on WhatsApp', DEV:'Refresh the page and try again', PRICE:'Invalid amount',
  SEATS:'Choose how many you are', OPENLATE:'An open match must be booked at least 6 hours before it starts so people have time to join',
  MFULL:'This match is full or no longer available', MOWN:'This is your own match 😄', MIN:'You already joined this match',
  MLOCK:'The match is full and confirmed, contact us on WhatsApp to leave', RATETIME:'The rating period has ended',
  NOTMINE:'A booking can only be cancelled from the phone that made it, or contact us on WhatsApp' };
if (EN) Object.assign(ERR, ERR_EN);
async function rpc(fn, args){
  let r;
  try { r = await fetch(API + fn, { method:'POST', cache:'no-store', headers:{ apikey:API_KEY, 'Content-Type':'application/json' }, body: JSON.stringify(args || {}) }); }
  catch(e){ const x = new Error('NET'); x.code = 'NET'; x.msg = L('ما في اتصال بالإنترنت، تأكد من النت وحاول مرة ثانية', 'No internet connection, check it and try again'); throw x; }
  const j = await r.json().catch(() => null);
  if (!r.ok){ const c = j?.message || 'ERR'; const x = new Error(c); x.code = c; x.msg = ERR[c] || L('صار خطأ، حاول مرة ثانية', 'Something went wrong, try again'); throw x; }
  return j;
}
const DEF_SETTINGS = { prices:{60:8,90:12,120:14}, enabled:{60:true,90:true,120:true}, open:16, close:4, ahead:30, auto:false,
  wa:'96892212414', map:'https://maps.app.goo.gl/Caq51vLKt5D3ktNo9', bank:'71194499', bankName:'HATIM AL MUQBALI', note:'', closed:[] };
const CACHE = 'spa_cache_v1';
let db = { settings: DEF_SETTINGS, bookings: [] };
try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c?.settings) db.settings = c.settings; } catch(e) {}
function cacheSettings(){ try { localStorage.setItem(CACHE, JSON.stringify({ settings: db.settings })); } catch(e) {} }
let me = null, seen = {};
try { me = JSON.parse(localStorage.getItem('spa_me')); seen = JSON.parse(localStorage.getItem('spa_seen')) || {}; } catch(e) {}
function saveMe(){ try { me ? localStorage.setItem('spa_me', JSON.stringify(me)) : localStorage.removeItem('spa_me'); localStorage.setItem('spa_seen', JSON.stringify(seen)); } catch(e) {} }
const S = () => db.settings;
// device key: only the phone that made a booking can cancel it online
let DEV = '';
try { DEV = localStorage.getItem('spa_dev') || ''; } catch(e) {}
if (DEV.length < 16){ DEV = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join(''); try { localStorage.setItem('spa_dev', DEV); } catch(e) {} }


/* ================= HELPERS ================= */
// a lone Arabic zero «٠» looks like a dot/diamond in bold text, so plain 0 stays a Latin 0
const AR = n => EN || String(n).trim() === '0' ? String(n).trim() : String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const DN = EN ? ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] : ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const MN = EN ? ['January','February','March','April','May','June','July','August','September','October','November','December'] : ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d); };
/* time: always Oman (UTC+4, no DST), corrected by the server clock; the day runs until closing time (after midnight = same night) */
const OM = 4*3600000; let SKEW = 0;
function setClock(j){ if (j && j.now) SKEW = +j.now - Date.now(); }
const nowMs = () => Date.now() + SKEW;
function opDayKey(){ const s = S(); const back = s.close <= s.open ? s.close*3600000 : 0; return new Date(nowMs() + OM - back).toISOString().slice(0,10); }
const slotMs = (k, min) => { const [y,m,d] = k.split('-').map(Number); return Date.UTC(y, m-1, d) + min*60000 - OM; };
const today0 = () => parse(opDayKey());
const addD = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const openMin = () => S().open*60;
const closeMin = () => (S().close <= S().open ? S().close+24 : S().close)*60;
const durs = () => [60,90,120].filter(d => S().enabled?.[d]);
const priceOf = d => +S().prices[d] || 0;
function fmt(min){ const m = min % 1440; let h = Math.floor(m/60), mm = m%60; const pm = h >= 12; h = h%12 || 12;
  return { t: h+':'+String(mm).padStart(2,'0'), p: EN ? (pm ? 'PM' : 'AM') : (pm ? 'مساءً' : 'صباحًا'), s: h+':'+String(mm).padStart(2,'0')+(EN ? (pm?' PM':' AM') : (pm?' م':' ص')) }; }
const hourTxt = h => { const x = h%12 || 12; if (EN) return x + (h%24 < 12 ? ' AM' : ' PM'); return AR(x) + (h<5 ? ' الفجر' : h<12 ? ' الصبح' : h<15 ? ' الظهر' : h<18 ? ' العصر' : ' الليل'); };
const dateTxt = k => { const d = parse(k); if (EN) return DN[d.getDay()].slice(0,3)+', '+d.getDate()+' '+MN[d.getMonth()]; return DN[d.getDay()]+' '+AR(d.getDate())+' '+MN[d.getMonth()]; };
function toast(t){ const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(()=>e.classList.remove('show'), 2200); }
const LV = { beg:[L('مبتدئ','Beginner'),'#7a8aa8'], mid:[L('متوسط','Intermediate'),'#2f8f5b'], adv:[L('متقدم','Advanced'),'#d07a12'], pro:[L('محترف','Pro'),'#c2362e'] };
const lvChip = l => { const [t,c] = LV[l] || LV.mid; return `<span class="lv" style="--lc:${c}">${t}</span>`; };
const stars = (avg, cnt) => cnt ? `<span class="rt">★ ${AR(avg)} <small>(${AR(cnt)})</small></span>` : `<span class="rt none">${L('بدون تقييم','No rating')}</span>`;
const ST = { pending:[L('بانتظار التأكيد','Awaiting confirmation'),'#c88a00','#fff4d1'], confirmed:[L('مؤكد','Confirmed'),'#17a668','#e4f7ee'],
  cancelled:[L('ملغي','Cancelled'),'#e2453c','#fdeceb'], blocked:[L('مغلق','Closed'),'#5a6782','#e9edf4'] };

function occupied(k, exceptId){
  const set = new Set();
  db.bookings.forEach(b => { if (b.date!==k || b.status==='cancelled' || (exceptId && b.id===exceptId)) return;
    for (let t=b.start; t<b.start+b.dur; t+=30) set.add(t); });
  return set;
}
function fits(k, start, dur, exceptId){
  if (start < openMin() || start+dur > closeMin()) return false;
  const occ = occupied(k, exceptId);
  for (let t=start; t<start+dur; t+=30) if (occ.has(t)) return false;
  return true;
}



/* default product drawings (shop) when the admin has not uploaded a photo */
const PSVG = {
  balls: '<svg viewBox="0 0 120 120"><defs><linearGradient id="cn" x1="0" x2="1"><stop offset="0" stop-color="#1b2f57"/><stop offset=".5" stop-color="#2f5ba8"/><stop offset="1" stop-color="#1b2f57"/></linearGradient><radialGradient id="bl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#f6ff86"/><stop offset=".65" stop-color="#d4ef36"/><stop offset="1" stop-color="#93b30d"/></radialGradient></defs><rect x="34" y="16" width="44" height="92" rx="10" fill="url(#cn)"/><rect x="31" y="10" width="50" height="12" rx="5" fill="#ffd21f"/><text x="56" y="68" font-size="10" font-weight="900" fill="#ffd21f" text-anchor="middle" font-family="Arial">PADEL</text><circle cx="86" cy="88" r="17" fill="url(#bl)"/><path d="M73 80c7 3 9 12 5 22M99 96c-7-3-9-12-5-22" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>',
  grips: '<svg viewBox="0 0 120 120"><defs><linearGradient id="gr" x1="0" x2="1"><stop offset="0" stop-color="#e9edf5"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#cfd6e4"/></linearGradient></defs><g transform="rotate(-28 60 60)"><rect x="44" y="12" width="32" height="96" rx="9" fill="url(#gr)" stroke="#c4ccdc"/><path d="M44 26l32 10M44 40l32 10M44 54l32 10M44 68l32 10M44 82l32 10" stroke="#2457a6" stroke-width="5" opacity=".85"/><rect x="44" y="96" width="32" height="12" rx="5" fill="#ffd21f"/></g></svg>',
  rackets: '<svg viewBox="0 0 120 120"><defs><linearGradient id="rk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd21f"/><stop offset="1" stop-color="#ff7a1a"/></linearGradient></defs><g transform="rotate(-30 60 60)"><rect x="54" y="74" width="12" height="38" rx="5" fill="#0f2752"/><path d="M60 8c19 0 30 14 30 32 0 20-14 36-30 36S30 60 30 40C30 22 41 8 60 8z" fill="url(#rk)"/><path d="M60 16c14 0 22 11 22 24 0 15-10 28-22 28S38 55 38 40c0-13 8-24 22-24z" fill="#0f2752" opacity=".9"/><g fill="#ffd21f" opacity=".9"><circle cx="52" cy="30" r="2.4"/><circle cx="60" cy="30" r="2.4"/><circle cx="68" cy="30" r="2.4"/><circle cx="48" cy="40" r="2.4"/><circle cx="56" cy="40" r="2.4"/><circle cx="64" cy="40" r="2.4"/><circle cx="72" cy="40" r="2.4"/><circle cx="52" cy="50" r="2.4"/><circle cx="60" cy="50" r="2.4"/><circle cx="68" cy="50" r="2.4"/><circle cx="60" cy="59" r="2.4"/></g></g></svg>',
  gear: '<svg viewBox="0 0 120 120"><path d="M42 18l-26 14 10 20 10-5v55h48V47l10 5 10-20-26-14c-3 8-10 12-18 12s-15-4-18-12z" fill="#2457a6"/><path d="M42 18c3 8 10 12 18 12s15-4 18-12" fill="none" stroke="#ffd21f" stroke-width="4"/><text x="60" y="78" font-size="13" font-weight="900" fill="#ffd21f" text-anchor="middle" font-family="Arial">SPA</text></svg>',
  other: '<svg viewBox="0 0 120 120"><path d="M28 42h64l-6 62H34z" fill="#2457a6"/><path d="M44 44V34a16 16 0 0 1 32 0v10" fill="none" stroke="#0f2752" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="72" r="13" fill="#ffd21f"/></svg>'
};

/* theme toggle: remembered per device */
(function(){
  function apply(t){
    if(t==='dark')document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;
    document.querySelectorAll('.theme-btn').forEach(function(b){b.setAttribute('aria-label',t==='dark'?L('الوضع العادي','Light mode'):L('الوضع الليلي','Dark mode'))});
  }
  function init(){
    apply(document.documentElement.dataset.theme==='dark'?'dark':'light');
    document.querySelectorAll('.theme-btn').forEach(function(b){b.addEventListener('click',function(){
      var t=document.documentElement.dataset.theme==='dark'?'light':'dark';
      try{localStorage.setItem('spa_theme',t)}catch(e){}
      apply(t);
    })});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
