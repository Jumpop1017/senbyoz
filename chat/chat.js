/* Senbyoz — fausse notification « Nouveau message » + conversation de groupe animée.
   Visible du 17/12/2026 au 23/12/2026 13 h (heure de Martinique), à chaque visite, 5 s après l'ouverture.
   Le visiteur peut écrire 5 messages au maximum : ils arrivent dans le tableau de bord (événement « Message chat »). */
(function () {
  if (window.__senbyozChat) return; window.__senbyozChat = 1;
  var FIN = Date.parse('2026-12-23T13:00:00-04:00');
  var q = location.search;

  /* ?test=1 : parcours de test complet (notif → conversation → drive → jeu → récompense),
     toujours neuf, rien n'est compté ni gardé à la place des vraies données */
  var TEST = /[?&]test=1/.test(q);
  var MAX = 5, BASE = '/chat/', DELAI = (TEST || /[?&]chat=1/.test(q)) ? 800 : 5000;
  var ua = navigator.userAgent || '';
  var robot = navigator.webdriver || /bot|crawl|spider|headless|preview|lighthouse/i.test(ua);

  /* ---------- statistiques (Umami, mêmes règles que le reste du site) ---------- */
  function ensureUmami() {
    if (window.umami || document.querySelector('script[data-website-id]')) return;
    var s = document.createElement('script');
    s.defer = true; s.src = 'https://cloud.umami.is/script.js';
    s.setAttribute('data-website-id', '2b5ebf63-ce15-46eb-8e41-7d74f40f3904');
    s.setAttribute('data-domains', 'senbyoz.fr,www.senbyoz.fr');
    s.setAttribute('data-auto-track', 'false');
    document.head.appendChild(s);
  }
  function track(name, data) {
    if (TEST) return;
    if (robot) return;
    ensureUmami();
    var start = function () {
      var t0 = Date.now();
      (function go() {
        if (window.umami && umami.track) { try { data ? umami.track(name, data) : umami.track(name); } catch (_) {} }
        else if (Date.now() - t0 < 20000) setTimeout(go, 300);
      })();
    };
    (window.senbyozPV && window.senbyozPV.then) ? window.senbyozPV.then(start) : start();
  }

  /* ---------- mémoire de l'appareil : messages déjà envoyés ---------- */
  var KEY = TEST ? 'senbyozChatTest' : 'senbyozChat';
  var navBack = false; try { var ne = performance.getEntriesByType('navigation')[0]; navBack = !!(ne && ne.type === 'back_forward'); } catch (_) {}
  if (TEST && !/[?&]suite=1/.test(q) && !navBack) try { localStorage.removeItem(KEY); sessionStorage.removeItem('senbyozTestWin'); } catch (_) {}
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); o.sent = Array.isArray(o.sent) ? o.sent : []; return o; } catch (_) { return { sent: [] }; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {} }
  var mem = load();
  try { if (history.state && history.state.sbzChat) history.replaceState(null, ''); } catch (_) {}
  /* après le 22/12 : plus de notification, mais ceux qui ont ouvert la conversation gardent l'icône */
  var ended = Date.now() > FIN && !/[?&]chat=1/.test(q) && !TEST;
  if (ended && !mem.opened && !mem.recu) return;   /* recu = a déjà reçu la notification */

  /* ---------- styles ---------- */
  var css = '' +
  '.sbzN,.sbzC{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;box-sizing:border-box}' +
  '.sbzN *,.sbzC *{box-sizing:border-box}' +
  '.sbzN{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:2147483600;width:min(94vw,440px);display:flex;align-items:center;gap:12px;padding:11px 16px 11px 11px;border-radius:24px;' +
    'background:rgba(140,140,140,.5);-webkit-backdrop-filter:blur(26px) saturate(1.8);backdrop-filter:blur(26px) saturate(1.8);border:1px solid rgba(255,255,255,.16);color:#fff;cursor:pointer;' +
    'box-shadow:0 10px 34px rgba(0,0,0,.35);transform:translate(-50%,-150%) scale(.92);opacity:0;transition:transform .6s cubic-bezier(.2,1.35,.4,1),opacity .35s;touch-action:none;user-select:none;-webkit-user-select:none}' +
  '.sbzN.on{transform:translate(-50%,0) scale(1);opacity:1}.sbzN:active{transform:translate(-50%,0) scale(.97)}.sbzN.on img{animation:sbzWig .7s .45s cubic-bezier(.3,1.6,.5,1) both}' +
  '.sbzN.out{transform:translate(-50%,-150%) scale(.95);opacity:0;transition:transform .45s cubic-bezier(.5,0,.75,0),opacity .45s}' +
  '.sbzN img{width:52px;height:52px;border-radius:13px;background:#fff;flex:none;display:block}' +
  '.sbzN b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3}' +
  '.sbzN span{display:block;font-size:15px;font-weight:500;line-height:1.3}' +
  '.sbzN .im{position:relative;flex:none;display:block}' +
  '.sbzN .im i{position:absolute;top:-7px;right:-7px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#ff3b4a;color:#fff;font:700 12px/22px -apple-system,BlinkMacSystemFont,system-ui,sans-serif;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.35);transform:scale(0)}' +
  '.sbzN.on .im i{animation:sbzPop .5s .75s cubic-bezier(.2,1.7,.4,1) both}' +
  '.sbzN .tx{min-width:0;flex:1}' +
  '.sbzN small{position:absolute;right:14px;top:10px;font-size:12px;opacity:.85}' +
  '.sbzV{position:fixed;inset:0;z-index:2147483600;background:#000;opacity:0;pointer-events:none;transition:opacity .45s ease}.sbzV.on{opacity:.6}' +
  '.sbzC{position:fixed;left:0;top:0;width:100%;height:100%;z-index:2147483601;background:#0d0d0d;color:#fff;display:flex;flex-direction:column;box-shadow:-20px 0 50px rgba(0,0,0,.6);' +
    'transform:translateX(104%);transition:transform .62s cubic-bezier(.16,1.12,.3,1),border-radius .5s;overscroll-behavior:contain;will-change:transform}' +
  '.sbzC.on{transform:none}.sbzC.drag{transition:none}.sbzC.closing{transition:transform .42s cubic-bezier(.5,0,.8,.3)}' +
  '.sbzC .hd>*{opacity:0;transform:translateX(18px);transition:opacity .45s,transform .6s cubic-bezier(.2,1.3,.4,1)}' +
  '.sbzC.on .hd>*{opacity:1;transform:none}.sbzC.on .hd>*:nth-child(2){transition-delay:.08s}.sbzC.on .hd>*:nth-child(3){transition-delay:.14s}.sbzC.on .hd>*:nth-child(4){transition-delay:.2s}' +
  '.sbzC .ft{opacity:0;transform:translateY(24px);transition:opacity .45s .18s,transform .7s .18s cubic-bezier(.2,1.3,.4,1)}.sbzC.on .ft{opacity:1;transform:none}' +
  '.sbzC .hd{flex:none;display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 12px 8px;border-bottom:1px solid #1c1c1c;background:#0d0d0d}' +
  '.sbzC .bk{all:unset;cursor:pointer;width:38px;height:38px;display:grid;place-items:center;border-radius:50%;transition:background .2s,transform .2s}.sbzC .bk:active{background:#222;transform:scale(.88)}' +
  '.sbzC .bk svg{width:26px;height:26px}' +
  '.sbzC .hd img{width:40px;height:40px;border-radius:50%;display:block;background:#000;border:1px solid #2a2a2a}' +
  '.sbzC .hd h2{margin:0;font-size:19px;font-weight:600;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.sbzC .hd .cam{width:28px;height:28px;opacity:.95}' +
  '.sbzC .ls{flex:1;overflow-y:auto;scroll-behavior:smooth;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:16px 14px 10px;display:flex;flex-direction:column}' +
  '.sbzC .sp{flex:1}' +
  '.sbzC .tm{align-self:center;color:#8e8e8e;font-size:13px;margin:14px 0 8px;animation:sbzFade .6s ease both}' +
  '.sbzC .nm{color:#8e8e8e;font-size:13px;margin:6px 0 4px 58px;animation:sbzSlide .5s cubic-bezier(.2,1.2,.4,1) both}' +
  '.sbzC .row{display:flex;align-items:flex-end;gap:8px;margin:2px 0;transition:margin .3s}.sbzC .row.bye{animation:sbzBye .22s ease both}' +
  '.sbzC .av{width:36px;height:36px;border-radius:50%;flex:none;object-fit:cover;opacity:0;transform:scale(.4);transition:opacity .3s,transform .45s cubic-bezier(.2,1.5,.4,1);background:#222}' +
  '.sbzC .row.last .av{opacity:1;transform:none}' +
  '.sbzC .avl{flex:none;display:block;position:relative;border-radius:50%;pointer-events:none;transition:transform .2s}' +
  '.sbzC .avl::after{content:"";position:absolute;inset:-5px}' +
  '.sbzC .row.last .avl{pointer-events:auto}.sbzC .avl:active{transform:scale(.86)}.sbzC .avl:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
  '.sbzC .bb{max-width:76%;background:#262626;border-radius:20px;padding:10px 15px;font-size:16px;line-height:1.35;word-wrap:break-word;overflow-wrap:anywhere;animation:sbzPop .55s cubic-bezier(.2,1.35,.35,1) both;transform-origin:left bottom;transition:transform .2s}' +
  '.sbzC .me{justify-content:flex-end}' +
  '.sbzC .me .bb{background:linear-gradient(135deg,#5b51f8,#3c7bf6);transform-origin:right bottom;animation:sbzSend .6s cubic-bezier(.2,1.3,.35,1) both}' +
  '.sbzC .lk{display:block;color:#4aa3ff;text-decoration:none;font-weight:500}' +
  '.sbzC .card:active,.sbzC .lk:active{transform:scale(.96)}.sbzC .card{transition:transform .2s,background .2s;display:flex;gap:10px;align-items:center;margin-top:9px;padding:9px 10px;border-radius:13px;background:#1b1b1b;color:#fff;text-decoration:none}' +
  '.sbzC .card i{width:38px;height:38px;border-radius:9px;background:#2f2f2f;display:grid;place-items:center;flex:none}' +
  '.sbzC .card i svg{width:22px;height:22px}' +
  '.sbzC .card b{display:block;font-size:14px;font-weight:600}' +
  '.sbzC .card small{display:block;font-size:12px;color:#9a9a9a}' +
  '.sbzC .ty{display:flex;gap:4px;padding:14px 15px}' +
  '.sbzC .ty u{width:8px;height:8px;border-radius:50%;background:#9a9a9a;text-decoration:none;animation:sbzDot 1.2s infinite ease-in-out}' +
  '.sbzC .ty u:nth-child(2){animation-delay:.15s}.sbzC .ty u:nth-child(3){animation-delay:.3s}' +
  '.sbzC .wr{color:#8e8e8e;font-size:12px;margin:3px 0 0 58px;animation:sbzFade .4s ease both}.sbzC .wr.bye{animation:sbzBye .2s ease both}' +
  '.sbzC .ft{flex:none;padding:8px 12px calc(env(safe-area-inset-bottom,0px) + 10px);background:#0d0d0d}' +
  '.sbzC .bar{display:flex;align-items:center;gap:10px;background:#262626;border-radius:26px;padding:6px 6px 6px 14px;min-height:48px;border:1px solid transparent;transition:border-color .3s,box-shadow .3s,background .3s}.sbzC .bar:focus-within{border-color:#3a3a3a;background:#2a2a2a;box-shadow:0 0 0 4px rgba(92,110,246,.12)}' +
  '.sbzC .bar .ic{width:26px;height:26px;flex:none;opacity:.95}' +
  '.sbzC .bar input{all:unset;flex:1;min-width:0;font-size:16px;color:#fff;padding:6px 0}' +
  '.sbzC .bar input::placeholder{color:#8e8e8e}' +
  '.sbzC .snd{all:unset;cursor:pointer;width:36px;height:36px;border-radius:50%;background:#fff;color:#000;display:none;place-items:center;flex:none;animation:sbzSpin .45s cubic-bezier(.2,1.6,.4,1);transition:transform .15s}.sbzC .snd:active{transform:scale(.85)}.sbzC .snd.fly svg{animation:sbzFly .45s ease}' +
  '.sbzC .snd svg{width:20px;height:20px}' +
  '.sbzC .bar.typing .snd{display:grid}.sbzC .bar.typing .mic{display:none}' +
  '.sbzC .mic{width:36px;display:grid;place-items:center;animation:sbzFade .3s}' +
  '.sbzC .lim{color:#8e8e8e;font-size:13px;text-align:center;padding:4px 0 2px;animation:sbzSlide .5s ease both}' +
  '@keyframes sbzPop{0%{opacity:0;transform:scale(.5) translateY(14px);filter:blur(4px)}60%{opacity:1;filter:blur(0)}100%{opacity:1;transform:none}}' +
  '@keyframes sbzSend{0%{opacity:0;transform:translateY(46px) scale(.7)}100%{opacity:1;transform:none}}' +
  '@keyframes sbzFade{from{opacity:0}to{opacity:1}}' +
  '@keyframes sbzSlide{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}' +
  '@keyframes sbzBye{to{opacity:0;transform:scale(.7)}}' +
  '@keyframes sbzSpin{from{transform:scale(.2) rotate(-90deg);opacity:0}to{transform:none;opacity:1}}' +
  '@keyframes sbzFly{0%{transform:none}45%{transform:translateY(-14px);opacity:0}46%{transform:translateY(14px);opacity:0}100%{transform:none;opacity:1}}' +
  '@keyframes sbzWig{0%{transform:scale(.6) rotate(-12deg)}100%{transform:none}}' +
  '@keyframes sbzIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
  '@keyframes sbzDot{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-4px);opacity:1}}' +
  '.sbzC .ls.nof *{animation:none!important;transition:none!important}' +
  '.sbzI{all:unset;cursor:pointer;position:absolute;z-index:30;top:100%;right:max(8px,env(safe-area-inset-right,0px));width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;-webkit-tap-highlight-color:transparent;animation:sbzIcon .8s cubic-bezier(.2,1.4,.4,1) both;transition:transform .2s}' +
  '.sbzI:active{transform:scale(.9)}' +
  '.sbzI .o{position:relative;width:50px;height:50px;border-radius:50%;padding:2px;background:conic-gradient(from 200deg,#5b51f8,#3c7bf6,#8f86ff,#5b51f8);box-shadow:0 0 14px rgba(92,110,246,.45)}' +
  '.sbzI img{display:block;width:100%;height:100%;border-radius:50%;border:2px solid #000;background:#000}' +
  '.sbzI i{position:absolute;right:-3px;bottom:-3px;width:21px;height:21px;border-radius:50%;background:#3c5bf6;border:2px solid #000;display:grid;place-items:center}' +
  '.sbzI i svg{width:12px;height:12px}' +
  '.sbzI .nb{position:absolute;top:-4px;right:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#ff3b4a;color:#fff;font:700 11px/20px -apple-system,system-ui,sans-serif;text-align:center;border:2px solid #000;animation:sbzNb 1.4s ease-in-out infinite}' +
  '@keyframes sbzNb{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}' +
  '.sbzI .l{font:600 10px/1.2 -apple-system,BlinkMacSystemFont,"Helvetica Neue",system-ui,sans-serif;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.6)}' +
  '@media (min-width:900px){.sbzI{position:fixed;top:24px;right:28px;width:76px}.sbzI .o{width:60px;height:60px}.sbzI .l{font-size:11px}}' +
  '@keyframes sbzIcon{0%{opacity:0;transform:scale(.3) rotate(-20deg)}100%{opacity:1;transform:none}}' +
  '@media (prefers-reduced-motion:reduce){.sbzN,.sbzC,.sbzC *{animation:none!important;transition:none!important}}';

  var ICON = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4l-8 8 8 8"/></svg>',
    cam: '<svg class="cam" viewBox="0 0 28 28" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><rect x="2.5" y="7" width="17" height="14" rx="3"/><path d="M19.5 12.5l5.5-3v9l-5.5-3"/></svg>',
    photo: '<svg class="ic" viewBox="0 0 26 26" fill="#fff"><path d="M9.2 4.5h7.6l1.6 2.6h3.1A2.5 2.5 0 0 1 24 9.6v10.4a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 2 20V9.6a2.5 2.5 0 0 1 2.5-2.5h3.1z"/><circle cx="13" cy="14.6" r="4.6" fill="#262626"/><circle cx="13" cy="14.6" r="3" fill="#fff"/></svg>',
    mic: '<svg class="ic" viewBox="0 0 26 26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><rect x="9.5" y="3" width="7" height="13" rx="3.5"/><path d="M5.5 12.5a7.5 7.5 0 0 0 15 0M13 20v3.5M9.5 23.5h7"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    bulle: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3.5c-4.9 0-8.8 3.5-8.8 7.9 0 2.4 1.2 4.6 3.1 6.1l-.6 3.4 3.5-1.9c.9.2 1.8.3 2.8.3 4.9 0 8.8-3.5 8.8-7.9S16.9 3.5 12 3.5z"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="#f6c845"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4l2 2.2h7A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/></svg>'
  };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* heure façon messagerie : « 9:05 », « Hier 9:05 », « 15 déc. 9:05 » */
  var quand = function (t) {
    var d = new Date(t), n = new Date(), h = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    var j0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    if (t >= j0) return h; if (t >= j0 - 864e5) return 'Hier ' + h;
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' ' + h;
  };
  var ECART = 15 * 60e3, lastT = 0;

  var style, notif, chat, veil, ls, played = false, busy = false, hideT = 0;

  function mount() {
    if (style) return;
    style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  }

  /* ---------- la notification ---------- */
  function showNotif() {
    if (mem.opened || (chat && chat.classList.contains('on'))) return;
    mount();
    notif = document.createElement('div');
    notif.className = 'sbzN'; notif.setAttribute('role', 'button'); notif.setAttribute('aria-label', 'Nouveau message de @saal_va13 et @maarcolme13');
    notif.innerHTML = '<span class="im"><img src="' + BASE + 'notif.webp" alt=""><i>1</i></span><div class="tx"><b>@saal_va13, @maarcolme13…</b><span>Nouveau message</span></div>';
    document.body.appendChild(notif);
    requestAnimationFrame(function () { requestAnimationFrame(function () { notif.classList.add('on'); }); });
    track('Notif · vue');
    if (!mem.recu) { mem.recu = Date.now(); save(mem); }
    setTimeout(showIcon, 900);   /* l'icône « Groupe » arrive avec sa pastille rouge */
    var y0 = null, dy = 0;
    notif.addEventListener('pointerdown', function (e) { y0 = e.clientY; dy = 0; clearTimeout(hideT); notif.style.transition = 'none'; });
    notif.addEventListener('pointermove', function (e) { if (y0 == null) return; dy = Math.min(0, e.clientY - y0); notif.style.transform = 'translate(-50%,' + dy + 'px)'; });
    var end = function () {
      if (y0 == null) return; y0 = null; notif.style.transition = ''; notif.style.transform = '';
      if (dy < -30) hideNotif(); else if (Math.abs(dy) < 8) { hideNotif(true); openChat(); } else hideT = setTimeout(hideNotif, 4000);
    };
    notif.addEventListener('pointerup', end); notif.addEventListener('pointercancel', end);
    hideT = setTimeout(hideNotif, 8000);
  }
  function hideNotif(fast) {
    clearTimeout(hideT); if (!notif) return;
    var n = notif; notif = null;
    n.classList.add('out'); setTimeout(function () { n.remove(); }, fast ? 300 : 500);
  }

  /* ---------- la conversation ---------- */
  var held = false;
  function openChat(via) {
    var first = !mem.opened;
    mount(); track(via === 'icone' && !first ? 'Groupe · rouvert' : 'Notif · ouverte');
    if (first) { mem.opened = mem.ts = Date.now(); save(mem); }
    hideNotif(true); badge();
    if (!chat) build();
    held = !!(window.senbyozAudio && window.senbyozAudio.hold && window.senbyozAudio.hold());
    fit();
    chat.classList.remove('closing');
    try { if (!(history.state && history.state.sbzChat)) history.pushState({ sbzChat: 1 }, ''); } catch (_) {}
    requestAnimationFrame(function () { requestAnimationFrame(function () { chat.classList.add('on'); veil.classList.add('on'); }); });
    if (!played) { played = true; if (first) setTimeout(script, 550); else histo(); }
  }
  function back() {
    try { if (history.state && history.state.sbzChat) { history.back(); return; } } catch (_) {}
    closeChat();
  }
  function closeChat(geste) {
    if (!chat) return;
    /* geste « retour » de Safari : le navigateur a déjà fait glisser l'écran, on ferme sans rejouer l'animation */
    if (geste === true) { chat.classList.add('drag'); veil.style.transition = 'none'; setTimeout(function () { chat.classList.remove('drag'); veil.style.transition = ''; }, 80); }
    chat.classList.add('closing'); chat.style.transform = '';
    chat.classList.remove('on'); veil.classList.remove('on');
    var inp = chat.querySelector('input'); if (inp) inp.blur();
    if (held && window.senbyozAudio && window.senbyozAudio.release) window.senbyozAudio.release();
    held = false;
    showIcon();
  }
  function build() {
    chat = document.createElement('div');
    chat.className = 'sbzC'; chat.setAttribute('role', 'dialog'); chat.setAttribute('aria-label', 'Conversation Senbyoz projet');
    chat.innerHTML = '<div class="hd"><button class="bk" aria-label="Retour">' + ICON.back + '</button><img src="' + BASE + 'projet.webp" alt=""><h2>Senbyoz projet</h2>' + ICON.cam + '</div>' +
      '<div class="ls"><div class="sp"></div></div>' +
      '<div class="ft"><div class="bar">' + ICON.photo + '<input type="text" enterkeyhint="send" maxlength="300" placeholder="Message…" aria-label="Message"><span class="mic">' + ICON.mic + '</span><button class="snd" aria-label="Envoyer">' + ICON.up + '</button></div></div>';
    veil = document.createElement('div'); veil.className = 'sbzV'; document.body.appendChild(veil);
    veil.addEventListener('click', function () { back(); });
    document.body.appendChild(chat);
    ls = chat.querySelector('.ls');
    /* revenir en arrière (geste du bord de l'écran, bouton retour du téléphone) ferme la conversation
       au lieu de quitter la page : on ajoute une étape à l'historique du navigateur */
    addEventListener('popstate', function () { if (chat.classList.contains('on')) closeChat(true); });
    chat.querySelector('.bk').addEventListener('click', function () { back(); });
    var bar = chat.querySelector('.bar'), inp = chat.querySelector('input');
    inp.addEventListener('input', function () { bar.classList.toggle('typing', !!inp.value.trim()); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    chat.querySelector('.snd').addEventListener('pointerdown', function (e) { e.preventDefault(); });   /* garde le clavier ouvert */
    chat.querySelector('.snd').addEventListener('click', send);
    inp.addEventListener('focus', function () { setTimeout(down, 300); });
    limit();
    if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && chat.classList.contains('on')) back(); });
  }
  /* clavier du téléphone : la conversation reste au-dessus */
  function fit() {
    if (!chat) return;
    var v = window.visualViewport;
    if (v) { chat.style.height = v.height + 'px'; chat.style.top = v.offsetTop + 'px'; } else { chat.style.height = ''; chat.style.top = ''; }
    down();
  }
  function down() { if (ls) requestAnimationFrame(function () { ls.scrollTop = ls.scrollHeight; }); }
  function add(html) { var d = document.createElement('div'); d.innerHTML = html; var el = d.firstChild; ls.appendChild(el); down(); return el; }
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  /* photo de profil → compte Instagram */
  var INSTA = { saalva: ['Saalva', 'saal_va13'], maarcolme: ['Maarcolme', 'maarcolme13'] };
  function photo(img) {
    var i = INSTA[img.split('.')[0]];
    return '<a class="avl" href="https://www.instagram.com/' + i[1] + '/" target="_blank" rel="noopener" data-insta="' + i[0] + '" aria-label="Instagram de ' + i[0] + '"><img class="av" src="' + BASE + img + '" alt=""></a>';
  }
  function typing(who, img) {
    var row = add('<div class="row last">' + photo(img) + '<div class="bb ty"><u></u><u></u><u></u></div></div>');
    var lbl = add('<div class="wr">' + who + ' écrit…</div>');
    return function () { row.classList.add('bye'); lbl.classList.add('bye'); return new Promise(function (r) { setTimeout(function () { row.remove(); lbl.remove(); r(); }, 200); }); };
  }
  function msg(img, html, nouveau) {
    var prevLast = nouveau ? null : ls.querySelector('.row.last.g-' + img.replace(/\W/g, ''));
    if (prevLast) prevLast.classList.remove('last');
    return add('<div class="row last g-' + img.replace(/\W/g, '') + '">' + photo(img) + '<div class="bb">' + html + '</div></div>');
  }
  var LIEN = '<a class="lk" href="/sablier/?drive=1' + (TEST ? '&test=1' : '') + '" data-drive>drive.senbyoz.fr/mixtape-13</a>' +
    '<a class="card" href="/sablier/?drive=1' + (TEST ? '&test=1' : '') + '" data-drive><i>' + ICON.folder + '</i><span><b>MIXTAPE · SENBYOZ</b><small>Dossier partagé · 13 fichiers</small></span></a>';
  async function script() {
    busy = true;
    add('<div class="tm">' + quand(mem.ts) + '</div>');
    add('<div class="nm">Saalva</div>');
    var stop = typing('Saalva', 'saalva.webp'); await wait(1500); await stop();
    msg('saalva.webp', 'Yo !! j’ai mis la mixtape sur le drive');
    stop = typing('Saalva', 'saalva.webp'); await wait(1600); await stop();
    msg('saalva.webp', 'Tiens, c’est ici 👇' + LIEN);
    await wait(1100);
    mem.tm = Date.now(); save(mem);
    add('<div class="tm">' + quand(mem.tm) + '</div>');
    add('<div class="nm">Maarcolme</div>');
    stop = typing('Maarcolme', 'maarcolme.webp?v=1797929072'); await wait(1500); await stop();
    msg('maarcolme.webp?v=1797929072', 'Ok je regarde ça taleur');
    lastT = mem.tm; mem.done = 1; save(mem);
    if (mem.sent.length) { await wait(500); for (var i = 0; i < mem.sent.length; i++) { mineT(mem.sent[i]); await wait(140); } }
    busy = false;
    relance();
  }
  /* conversation déjà vue : tout est affiché d'un coup, avec les heures d'origine */
  function histo() {
    ls.classList.add('nof');
    var ts = mem.ts || mem.opened, tm = mem.tm || ts;
    add('<div class="tm">' + quand(ts) + '</div>');
    add('<div class="nm">Saalva</div>');
    msg('saalva.webp', 'Yo !! j’ai mis la mixtape sur le drive');
    msg('saalva.webp', 'Tiens, c’est ici 👇' + LIEN);
    add('<div class="tm">' + quand(tm) + '</div>');
    add('<div class="nm">Maarcolme</div>');
    msg('maarcolme.webp?v=1797929072', 'Ok je regarde ça taleur');
    lastT = tm;
    /* messages du visiteur et 2e message de Maarcolme, dans l'ordre où ils sont arrivés */
    var items = mem.sent.slice(); if (mem.m2) items.push({ m2: 1, t: mem.m2 }); if (mem.s3) items.push({ s3: 1, t: mem.s3 }); if (mem.m4) items.push({ m4: 1, t: mem.m4 }); if (mem.h5) items.push({ h5: 1, t: mem.h5 });
    items.sort(function (a, b) { return a.t - b.t; }).forEach(function (m) { if (m.m2) maar2(m.t); else if (m.h5) maar2(m.t, H5); else if (m.m4) maar2(m.t, M4); else if (m.s3) saal3(m.t); else mineT(m); });
    requestAnimationFrame(function () { ls.scrollTop = ls.scrollHeight; setTimeout(function () { ls.classList.remove('nof'); }, 50); });
    setTimeout(function () { perso().then(relance); }, 700);
  }
  /* après une victoire au blind test : Maarcolme revient dans la conversation */
  var M2 = 'Oh j’ai regardé mais y’a que 2 sons qui jouent frr', M4 = 'épi nou ka di kwa ?';
  function gagne() { if (TEST) { try { return sessionStorage.getItem('senbyozTestWin') === '1'; } catch (_) { return false; } } try { return !!JSON.parse(localStorage.getItem('senbyozJeu') || '{}').won; } catch (_) { return false; } }
  /* réponse unique : seulement l'appareil qui a écrit « Salut l'ia » le 23/12 vers 16 h 53 (Paris) */
  var H5 = 'Comment tu vas l’humain ? 🧠🧠', H0 = Date.parse('2026-12-23T16:53:02+01:00');
  function vise() { return mem.sent.some(function (m) { return /^salut l.ia$/i.test(m.m) && Math.abs(m.t - H0) < 5 * 60e3; }); }
  async function perso() {
    if (mem.h5 || busy || !vise()) return;
    busy = true;
    await wait(600);
    var t = Date.now(); if (t - lastT > ECART) add('<div class="tm">' + quand(t) + '</div>');
    add('<div class="nm">Maarcolme</div>');
    var stop = typing('Maarcolme', 'maarcolme.webp?v=1797929072'); await wait(1900); await stop();
    mem.h5 = t = Date.now(); save(mem); lastT = t; msg('maarcolme.webp?v=1797929072', H5, true);
    track('Groupe · réponse perso vue');
    busy = false; badge();
  }
  function maar2(t, txt) {
    if (t - lastT > ECART) add('<div class="tm">' + quand(t) + '</div>');
    lastT = t; add('<div class="nm">Maarcolme</div>'); return msg('maarcolme.webp?v=1797929072', txt || M2, true);
  }
  var S3 = 'waaa toujou ni an bagay 😅';
  function saal3(t) {
    if (t - lastT > ECART) add('<div class="tm">' + quand(t) + '</div>');
    lastT = t; add('<div class="nm">Saalva</div>'); return msg('saalva.webp', S3, true);
  }
  async function relance() {
    if ((mem.m2 && mem.s3 && mem.m4) || !gagne() || busy) return;
    busy = true;
    if (!mem.m2) {
      await wait(600);
      var t = Date.now(); if (t - lastT > ECART) add('<div class="tm">' + quand(t) + '</div>');
      add('<div class="nm">Maarcolme</div>');
      var stop = typing('Maarcolme', 'maarcolme.webp?v=1797929072'); await wait(1900); await stop();
      mem.m2 = t; save(mem); lastT = t; msg('maarcolme.webp?v=1797929072', M2, true); badge();
    }
    if (!mem.s3) {   /* 2 s plus tard, Saalva répond */
      await wait(2000);
      add('<div class="nm">Saalva</div>');
      var stop2 = typing('Saalva', 'saalva.webp'); await wait(1700); await stop2();
      var t2 = Date.now(); mem.s3 = t2; save(mem); lastT = t2; msg('saalva.webp', S3, true);
    }
    if (!mem.m4) {   /* puis Maarcolme relance */
      await wait(1500);
      var t3 = Date.now(); if (t3 - lastT > ECART) add('<div class="tm">' + quand(t3) + '</div>');
      add('<div class="nm">Maarcolme</div>');
      var stop3 = typing('Maarcolme', 'maarcolme.webp?v=1797929072'); await wait(1600); await stop3();
      mem.m4 = t3 = Date.now(); save(mem); lastT = t3; msg('maarcolme.webp?v=1797929072', M4, true);
    }
    busy = false; badge();
  }
  function mineT(m) {
    if (m.t - lastT > ECART) add('<div class="tm">' + quand(m.t) + '</div>');
    lastT = m.t; return mine(m.m);
  }
  chatClick();
  function chatClick() {
    document.addEventListener('click', function (e) {
      var i = e.target.closest && e.target.closest('[data-insta]'); if (i) { track('Instagram · ' + i.getAttribute('data-insta')); return; }
      var a = e.target.closest && e.target.closest('[data-drive]'); if (!a) return;
      e.preventDefault(); track('Notif · lien drive');
      try { if (history.state && history.state.sbzChat) history.replaceState(null, ''); } catch (_) {}
      setTimeout(function () { location.href = a.getAttribute('href'); }, 450);
    }, true);
  }
  function mine(txt) { return add('<div class="row me"><div class="bb">' + esc(txt) + '</div></div>'); }
  function limit() {
    var ft = chat.querySelector('.ft'), left = MAX - mem.sent.length;
    if (left > 0) return;
    var inp = ft.querySelector('input'); if (inp) inp.blur();
    ft.innerHTML = '<div class="lim">Tu ne peux plus envoyer de messages dans ce groupe.</div>';
  }
  function send() {
    var inp = chat.querySelector('input'); if (!inp) return;
    var txt = inp.value.replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!txt || mem.sent.length >= MAX) return;
    var m = { m: txt, t: Date.now() }; mem.sent.push(m); save(mem);
    if (!busy) mineT(m); else setTimeout(function wt() { if (busy) return setTimeout(wt, 400); mineT(m); }, 400);
    var sb = chat.querySelector('.snd'); sb.classList.remove('fly'); void sb.offsetWidth; sb.classList.add('fly');
    inp.value = ''; setTimeout(function () { chat.querySelector('.bar').classList.remove('typing'); }, 260);
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
    track('Message chat', { message: txt, n: mem.sent.length });
    if (mem.sent.length >= MAX) setTimeout(limit, 250);
  }

  /* ---------- départ : 5 s après l'ouverture de la page ---------- */
  function go() {
    if (mem.opened) { showIcon(); retour(); return; }
    if (mem.recu) showIcon();   /* notification déjà reçue mais jamais ouverte : la pastille l'attend */
    if (!ended) setTimeout(showNotif, DELAI);
  }
  /* ---------- retour depuis le drive (geste retour ou bouton) : on retombe dans la conversation,
     où Maarcolme puis Saalva écrivent ---------- */
  function retour() {
    var f = 0; try { f = +sessionStorage.getItem('senbyozFromJeu') || 0; } catch (_) {}
    if (!f || Date.now() - f > 30 * 60e3 || !gagne() || (mem.m2 && mem.s3 && mem.m4)) return;
    try { sessionStorage.removeItem('senbyozFromJeu'); } catch (_) {}
    if (chat && chat.classList.contains('on')) setTimeout(relance, 500); else setTimeout(function () { openChat('icone'); }, 350);
  }
  /* page restaurée par le geste retour (Safari la garde en mémoire) ou simplement réaffichée */
  addEventListener('pageshow', function () { if (mem.opened) { showIcon(); badge(); retour(); } });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && mem.opened) { badge(); retour(); } });
  addEventListener('focus', function () { if (mem.opened) retour(); });
  /* ---------- icône de la conversation sur l'accueil, en face des stories ---------- */
  var icon = null;
  function badge() {
    if (!icon) return; var on = !mem.opened || (gagne() && !(mem.m2 && mem.m4)) || (!mem.h5 && vise()), b = icon.querySelector('.nb');
    if (on && !b) icon.querySelector('.o').insertAdjacentHTML('beforeend', '<b class="nb">1</b>'); else if (!on && b) b.remove();
  }
  function showIcon() {
    if (icon || !(mem.opened || mem.recu)) return;
    var head = document.querySelector('header'); if (!head || !head.querySelector('h1 .logo')) return;   /* accueil seulement */
    mount();
    if (getComputedStyle(head).position === 'static') head.style.position = 'relative';
    icon = document.createElement('button');
    icon.className = 'sbzI'; icon.setAttribute('aria-label', 'Ouvrir la conversation Senbyoz projet');
    icon.innerHTML = '<span class="o"><img src="' + BASE + 'projet.webp" alt=""><i>' + ICON.bulle + '</i></span><span class="l">Groupe</span>';
    icon.addEventListener('click', function () { openChat('icone'); });
    head.appendChild(icon);
    badge();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
