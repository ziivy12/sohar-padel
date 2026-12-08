/* ================= ENGLISH (player page) ================= */
/* The page is written in Arabic. In English mode this swaps the fixed texts once at load;
   everything drawn later by pub.js already picks its language through L(). */
(function(){
  const btn = document.querySelector('.lang-btn');
  if (btn){
    btn.textContent = EN ? 'ع' : 'EN';
    btn.setAttribute('aria-label', EN ? 'العربية' : 'English');
    btn.addEventListener('click', () => { try { localStorage.setItem('spa_lang', EN ? 'ar' : 'en'); } catch(e) {} location.reload(); });
  }
  const done = () => document.documentElement.classList.remove('i18n-wait');
  if (!EN){ done(); return; }
  try {
    const H = document.documentElement; H.lang = 'en'; H.dir = 'ltr';
    document.title = 'Sohar Padel Arena | Book your court';
    const T = {
      'صحار بادل أرينا':'Sohar Padel Arena', 'حجوزاتي':'My bookings',
      'اختر وقتك واحجز في أقل من دقيقة.':'Pick your time and book in under a minute.',
      '📍 صحار · الموقع':'📍 Sohar · Location',
      '🎾 مباريات تبحث عن لاعبين':'🎾 Open matches', 'انضم وكمّل العدد':'Join to make it 4',
      '١':'1', '٢':'2', '٣':'3', '٤':'4', '٠':'0', 'ر.ع':'OMR',
      'اختر اليوم':'Choose the day', 'مدة اللعب':'Duration', 'وقت البداية':'Start time',
      'متاح':'Available', 'محجوز':'Booked', 'لا يكفي للمدة':'Too short', 'اختيارك':'Your pick',
      'بياناتك والدفع':'Your details & payment', 'تغيير':'Change', 'الاسم':'Name', 'رقم الهاتف (واتساب)':'Phone number (WhatsApp)',
      '🎾 ناقصكم لاعبين؟':'🎾 Need more players?', 'افتح المباراة ويقدر أي لاعب ينضم لكم':'Open the match so any player can join you',
      'كم عددكم الحين؟ (معك أنت)':'How many are you now? (including you)', 'أنا بس':'Just me',
      'طريقة الدفع':'Payment method', 'تحويل بنكي':'Bank transfer', 'عبر رقم الهاتف':'To a phone number', 'كاش':'Cash', 'في الملعب':'At the court',
      'حوّل المبلغ إلى هذا الرقم، وأرسل صورة الإيصال على الواتساب بعد الحجز:':'Transfer the amount to this number, then send the receipt on WhatsApp after booking:',
      'نسخ':'Copy', 'باسم:':'Name:',
      'عن الملعب':'About the court', 'الدوام':'Hours', 'يوميًا':'Daily', 'الأسعار':'Prices', 'الملعب':'Court', 'ملعب واحد':'One court',
      'اللاعبين':'Players', '٤ لاعبين':'4 players', '(٢ ضد ٢)':'(2 vs 2)',
      'موقع الملعب':'Court location', 'افتح الاتجاهات في خرائط جوجل':'Get directions in Google Maps', '←':'→',
      'الرجاء الحضور في الموعد المحدد.':'Please arrive on time.',
      'الإلغاء أو التعديل متاح في أي وقت، إلا آخر ساعتين قبل الموعد.':'You can cancel or change any time, except in the last 2 hours before the start.',
      'واتساب':'WhatsApp', 'الموقع':'Location', 'إنستقرام':'Instagram', 'صحار بادل أرينا © ٢٠٢٦':'Sohar Padel Arena © 2026',
      'اختر الوقت للمتابعة':'Pick a time to continue', 'احجز الآن':'Book now',
      'تم استلام طلب حجزك':'Booking request received', '🔔 فعّل الإشعارات عشان يوصلك تأكيد الحجز':'🔔 Turn on notifications to get your confirmation',
      'تابع حالة حجزك':'Track your booking', 'أرسل الطلب على الواتساب':'Send the request on WhatsApp',
      'موقع الملعب على الخريطة':'Court location on the map', 'تم':'Done',
      'اكتب رقمك اللي حجزت فيه عشان تشوف حجوزاتك.':'Enter the number you booked with to see your bookings.', 'عرض حجوزاتي':'Show my bookings',
      'انضم للمباراة':'Join the match',
      'الدفع على صاحب الحجز، وتتفاهمون بينكم. إذا ما اكتمل العدد قبل الموعد بـ٣ ساعات تنلغى المباراة ويوصلك إشعار.':'The host pays, and you settle it between you. If the match isn\'t full 3 hours before the start, it\'s cancelled and you\'re notified.',
      'ثبّت «صحار بادل» على جوالك':'Install Sohar Padel on your phone',
      'اضغط زر المشاركة':'Tap the Share button', 'أسفل الشاشة في سفاري':'at the bottom of Safari',
      'اختر «إضافة إلى الشاشة الرئيسية»':'Choose "Add to Home Screen"',
      'اضغط «إضافة»، وافتح التطبيق من أيقونته':'Tap "Add", then open the app from its icon',
      'من داخل التطبيق اضغط «تفعيل» عشان توصلك الإشعارات':'Inside the app, tap "Enable" to get notifications',
      'في الآيفون الإشعارات تشتغل بس بعد ما تثبّت التطبيق على الشاشة الرئيسية.':'On iPhone, notifications only work after you install the app on the home screen.'
    };
    const A = { 'مثال: أحمد البلوشي':'e.g. Ahmed Al Balushi', 'اسمك':'Your name', 'الشهر السابق':'Previous month', 'الشهر التالي':'Next month',
      'إنستقرام':'Instagram', 'واتساب':'WhatsApp', 'موقع الملعب':'Court location', 'رقم التحويل':'Transfer number', 'إغلاق':'Close', 'المتجر':'Shop',
      'شعار صحار بادل أرينا':'Sohar Padel Arena logo', 'لاعب في الملعب':'A player on the court', 'الملعب وقت الغروب':'The court at sunset' };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => { const k = n.nodeValue.replace(/\s+/g, ' ').trim(); if (k && T[k]){ const lead = /^\s/.test(n.nodeValue) ? ' ' : '', tail = /\s$/.test(n.nodeValue) ? ' ' : ''; n.nodeValue = lead + T[k] + tail; } });
    document.querySelectorAll('[placeholder],[aria-label],[alt]').forEach(e => ['placeholder','aria-label','alt'].forEach(a => { const v = e.getAttribute(a); if (v && A[v]) e.setAttribute(a, A[v]); }));
    const h1 = document.querySelector('.hero h1');
    if (h1){ const ball = h1.querySelector('.ball'); h1.innerHTML = 'The first padel<br>court in <span>Sohar</span> '; if (ball) h1.appendChild(ball); }
    const mb = document.getElementById('mineBtn'); if (mb && mb.firstChild && mb.firstChild.nodeType === 3) mb.firstChild.nodeValue = 'Bookings ';
    const sm = document.querySelector('.brand small'); if (sm) sm.textContent = 'صحار بادل أرينا';
    // calendar arrows point the other way in left-to-right
    const mp = document.getElementById('mPrev'), mn = document.getElementById('mNext'); if (mp) mp.textContent = '‹'; if (mn) mn.textContent = '›';
  } finally { done(); }
})();
