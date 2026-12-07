/* ================= DATA LAYER (online: Supabase RPC) ================= */
const API = 'https://ndivzngrcfqasrrnbqpc.supabase.co/rest/v1/rpc/';
const API_KEY = 'sb_publishable_MTvYpnPzklb7ZXlTWj15VA_6vOChQQ0';
const ERR = { TAKEN:'هذا الوقت انحجز للتو، اختر وقت ثاني', PHONE:'رقم الهاتف غير صحيح', NAME:'اكتب الاسم (حرفين على الأقل)',
  DAY:'هذا اليوم غير متاح للحجز', CLOSED:'الملعب مغلق في هذا اليوم', HOURS:'الوقت خارج ساعات الدوام', PAST:'هذا الوقت فات، اختر وقت ثاني',
  LIMIT:'عندك ٥ حجوزات قادمة، ما تقدر تحجز أكثر', LATE:'ما تقدر تلغي قبل الموعد بأقل من ساعتين، تواصل معنا على الواتساب',
  NOTFOUND:'الحجز غير موجود', STATE:'ما ينفع هذا الإجراء على هذا الحجز', AUTH:'انتهت الجلسة، سجّل دخولك مرة ثانية',
  PIN:'الرمز غير صحيح', LOCKED:'محاولات كثيرة، جرّب بعد ربع ساعة', PINFMT:'الرمز لازم يكون من ٦ إلى ٨ أرقام', DUR:'هذي المدة غير متاحة', PAY:'اختر طريقة الدفع', RATE:'محاولات كثيرة من نفس الشبكة، حاول بعد شوي أو تواصل معنا على الواتساب', DEV:'حدّث الصفحة وحاول مرة ثانية', PRICE:'المبلغ غير صحيح', SET:'في قيمة غير صحيحة في الإعدادات، راجعها', SEATS:'اختر عددكم', OPENLATE:'المباراة المفتوحة لازم تكون قبل موعدها بـ٣ ساعات على الأقل عشان يلحق الناس ينضمون', MFULL:'المباراة اكتملت أو ما عادت متاحة', MOWN:'هذي مباراتك أنت 😄', MIN:'أنت منضم لهذي المباراة من قبل', MLOCK:'المباراة اكتملت وتأكدت، للانسحاب تواصل معنا على الواتساب', RATETIME:'انتهى وقت التقييم', NOTMINE:'تقدر تلغي الحجز بس من الجوال اللي حجزت منه، أو تواصل معنا على الواتساب' };
async function rpc(fn, args){
  let r;
  try { r = await fetch(API + fn, { method:'POST', cache:'no-store', headers:{ apikey:API_KEY, 'Content-Type':'application/json' }, body: JSON.stringify(args || {}) }); }
  catch(e){ const x = new Error('NET'); x.code = 'NET'; x.msg = 'ما في اتصال بالإنترنت، تأكد من النت وحاول مرة ثانية'; throw x; }
  const j = await r.json().catch(() => null);
  if (!r.ok){ const c = j?.message || 'ERR'; const x = new Error(c); x.code = c; x.msg = ERR[c] || 'صار خطأ، حاول مرة ثانية'; throw x; }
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
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const DN = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const MN = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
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
  return { t: h+':'+String(mm).padStart(2,'0'), p: pm ? 'مساءً' : 'صباحًا', s: h+':'+String(mm).padStart(2,'0')+(pm?' م':' ص') }; }
const hourTxt = h => { const x = h%12 || 12; return AR(x) + (h<5 ? ' الفجر' : h<12 ? ' الصبح' : h<15 ? ' الظهر' : h<18 ? ' العصر' : ' الليل'); };
const dateTxt = k => { const d = parse(k); return DN[d.getDay()]+' '+AR(d.getDate())+' '+MN[d.getMonth()]; };
function toast(t){ const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(()=>e.classList.remove('show'), 2200); }
const LV = { beg:['مبتدئ','#7a8aa8'], mid:['متوسط','#2f8f5b'], adv:['متقدم','#d07a12'], pro:['محترف','#c2362e'] };
const lvChip = l => { const [t,c] = LV[l] || LV.mid; return `<span class="lv" style="--lc:${c}">${t}</span>`; };
const stars = (avg, cnt) => cnt ? `<span class="rt">★ ${AR(avg)} <small>(${AR(cnt)})</small></span>` : '<span class="rt none">بدون تقييم</span>';
const ST = { pending:['بانتظار التأكيد','#c88a00','#fff4d1'], confirmed:['مؤكد','#17a668','#e4f7ee'],
  cancelled:['ملغي','#e2453c','#fdeceb'], blocked:['مغلق','#5a6782','#e9edf4'] };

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



/* theme toggle: remembered per device */
(function(){
  function apply(t){
    if(t==='dark')document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;
    document.querySelectorAll('.theme-btn').forEach(function(b){b.setAttribute('aria-label',t==='dark'?'الوضع العادي':'الوضع الليلي')});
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
