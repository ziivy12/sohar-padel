/* ================= APP INSTALL + NOTIFICATIONS ================= */
/* The server (Supabase edge function padel-push) sends Web Push to every subscribed phone.
   Each page sets PWA.saveSub = async sub => {...} to store its subscription (player phone or admin). */
const PWA = (() => {
  const base = document.currentScript.src.replace(/pwa\.js.*$/, '');
  const scope = document.documentElement.dataset.scope || base;
  let reg = null, deferred = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator;
  const listeners = [];
  const changed = () => listeners.forEach(f => f());
  if ('serviceWorker' in navigator && location.protocol !== 'file:')
    navigator.serviceWorker.register(base + 'sw.js', { scope }).then(r => { reg = r; changed(); }).catch(() => {});
  /* auto-update: when a new version is published, reload the open app (home-screen apps stay open in the background) */
  const VER_URL = base + 'version.txt';
  let myVer = document.querySelector('meta[name=app-version]')?.content || null, reloading = false;
  async function checkVersion(){
    try {
      const v = (await (await fetch(VER_URL + '?t=' + Date.now(), { cache: 'no-store' })).text()).trim();
      if (!myVer){ myVer = v; return; }
      if (v && v !== myVer && !reloading){ reloading = true; if (reg) await reg.update().catch(()=>{}); location.reload(); }
    } catch(e) {}
  }
  if (location.protocol !== 'file:'){ checkVersion(); setInterval(() => { if (!document.hidden) checkVersion(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
    window.addEventListener('pageshow', e => { if (e.persisted) checkVersion(); }); }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; changed(); });
  window.addEventListener('appinstalled', () => { deferred = null; changed(); });

  function state(){
    return {
      installed: standalone(),
      canInstall: !!deferred,
      iosHint: isIOS && !standalone(),
      notif: !canNotify() ? 'unsupported' : (isIOS && !standalone()) ? 'needs-install' : Notification.permission,
    };
  }
  async function install(){
    if (deferred){ deferred.prompt(); const r = await deferred.userChoice; deferred = null; changed(); return r.outcome === 'accepted'; }
    return false;
  }
  async function enable(){
    if (!canNotify()) return 'unsupported';
    const p = await Notification.requestPermission(); changed();
    if (p === 'granted') await pushSubscribe();
    return p;
  }
  const b64 = s => { s = s.replace(/-/g,'+').replace(/_/g,'/'); s += '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function pushSubscribe(){
    try {
      if (!('PushManager' in window) || Notification.permission !== 'granted') return false;
      const r = reg || await navigator.serviceWorker.ready;
      let sub = await r.pushManager.getSubscription();
      if (!sub){ const key = await rpc('padel_vapid'); sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }); }
      const j = sub.toJSON();
      if (api.saveSub) await api.saveSub({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
      return true;
    } catch(e){ console.warn('push', e); return false; }
  }
  async function notify(title, body, url, tag){
    if (!canNotify() || Notification.permission !== 'granted') return false;
    const r = reg || await navigator.serviceWorker.getRegistration(scope);
    if (!r) return false;
    r.showNotification(title, { body, tag, renotify: true, lang: EN ? 'en' : 'ar', dir: EN ? 'ltr' : 'rtl',
      icon: base + 'icons/' + (document.documentElement.dataset.app==='admin' ? 'admin-192.png' : 'app-192.png'),
      badge: base + 'icons/badge-96.png', data: { url: url || location.href } });
    return true;
  }
  const api = { state, install, enable, notify, pushSubscribe, saveSub: null, onChange: f => listeners.push(f) };
  return api;
})();

/* install / notification strip (same markup on both pages) */
function mountAppStrip(el, texts){
  if (!el) return;
  const closedKey = 'spa_strip_' + (document.documentElement.dataset.app || 'pub');
  const draw = () => {
    const s = PWA.state();
    const needInstall = !s.installed && (s.canInstall || s.iosHint);
    const needNotif = s.notif === 'default' || s.notif === 'needs-install';
    let hidden = false; try { hidden = localStorage.getItem(closedKey) === '1'; } catch(e){}
    if ((!needInstall && !needNotif) || hidden){ el.classList.add('hide'); return; }
    el.classList.remove('hide');
    el.innerHTML = `<div class="as-ic"><img src="${el.dataset.icon}" alt=""></div>
      <div class="as-tx"><b>${needInstall ? texts.installT : texts.notifT}</b><small>${needInstall ? texts.installS : texts.notifS}</small></div>
      <div class="as-bt">${needInstall ? `<button data-a="install">${L('تثبيت','Install')}</button>` : ''}${!needInstall && s.notif==='default' ? `<button data-a="notif">${L('تفعيل','Enable')}</button>` : ''}</div>
      <button class="as-x" data-a="close" aria-label="${L('إخفاء','Hide')}">✕</button>`;
  };
  el.onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close'){ try { localStorage.setItem(closedKey, '1'); } catch(e){} draw(); return; }
    if (a === 'notif'){ const p = await PWA.enable(); toast(p==='granted' ? L('تم تفعيل الإشعارات ✅','Notifications enabled ✅') : p==='denied' ? L('الإشعارات مقفلة من إعدادات المتصفح','Notifications are blocked in browser settings') : L('ما تفعّلت الإشعارات','Notifications not enabled')); draw(); return; }
    if (a === 'install'){
      if (PWA.state().canInstall){ await PWA.install(); draw(); }
      else $('ovIos').classList.add('show');
    }
  };
  PWA.onChange(draw); draw();
}
document.addEventListener('click', e => { if (e.target.closest('.ios-x')) document.getElementById('ovIos').classList.remove('show'); });
