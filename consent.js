/* Faro - aviso de cookies/LGPD (todas as paginas) e modal de convite (pagina inicial) */
(function () {
  'use strict';

  var CONSENT_KEY = 'faro_consent';
  var PROMO_KEY = 'faro_promo_seen';
  var PROMO_DAYS = 7;
  var CONSENT_VERSION = 1;

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* navegador bloqueou: segue sem guardar */ }
  }

  // Estado do consentimento, disponivel para scripts futuros (ex.: analytics)
  var saved = read(CONSENT_KEY);
  window.faroConsent = {
    decided: !!(saved && saved.v === CONSENT_VERSION),
    analytics: !!(saved && saved.v === CONSENT_VERSION && saved.analytics)
  };

  function decide(analytics) {
    write(CONSENT_KEY, { v: CONSENT_VERSION, analytics: analytics, ts: Date.now() });
    window.faroConsent = { decided: true, analytics: analytics };
    try { document.dispatchEvent(new CustomEvent('faro:consent', { detail: window.faroConsent })); } catch (e) { /* ignore */ }
  }

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (html) n.innerHTML = html;
    return n;
  }

  // ---------- Aviso de cookies ----------
  function showCookieBanner(done) {
    var box = el('div', {
      'class': 'faro-cookie',
      role: 'dialog',
      'aria-live': 'polite',
      'aria-labelledby': 'faro-cookie-title'
    }, [
      '<h2 id="faro-cookie-title">Cookies e seus dados</h2>',
      '<p>Usamos cookies e armazenamento local para o site funcionar e, com a sua permissão, entender como ele é usado. ',
      'Tratamos seus dados conforme a LGPD (Lei 13.709/2018). Saiba mais na ',
      '<a href="/privacidade">Política de Privacidade</a> e nos <a href="/termos">Termos de Uso</a>.</p>',
      '<div class="faro-cookie-actions">',
      '<button type="button" class="faro-btn faro-btn-primary" data-act="accept">Aceitar</button>',
      '<button type="button" class="faro-btn faro-btn-secondary" data-act="reject">Recusar</button>',
      '</div>'
    ].join(''));

    box.addEventListener('click', function (e) {
      var act = e.target && e.target.getAttribute && e.target.getAttribute('data-act');
      if (!act) return;
      decide(act === 'accept');
      box.parentNode.removeChild(box);
      done();
    });

    document.body.appendChild(box);
  }

  // ---------- Modal de convite (so na pagina inicial) ----------
  function promoAlreadySeen() {
    var seen = read(PROMO_KEY);
    return !!(seen && seen.ts && (Date.now() - seen.ts) < PROMO_DAYS * 86400000);
  }

  function showPromo() {
    // So existe na pagina inicial, onde ja ha o formulario de cadastro
    if (typeof window.openSignupModal !== 'function') return;
    if (promoAlreadySeen()) return;
    if (/[?&](convite=1|campanha=)/.test(location.search)) return; // link de convite ja abre o cadastro

    var lastFocus = document.activeElement;
    var overlay = el('div', { 'class': 'faro-promo', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'faro-promo-title' }, [
      '<div class="faro-promo-card">',
      '<button type="button" class="faro-promo-close" data-act="close" aria-label="Fechar">×</button>',
      '<span class="faro-promo-badge">Campanha Fundadores</span>',
      '<p class="faro-promo-big">35 vagas<small>R$ <span data-faro-preco="mensal">42,90</span>/mês</small></p>',
      '<h2 id="faro-promo-title">Seja uma loja fundadora</h2>',
      '<p>Todos os recursos do Faro, com preço especial para as 35 primeiras lojas. Teste 14 dias grátis antes.</p>',
      '<button type="button" class="faro-btn faro-btn-primary" data-act="signup">Quero ser fundador</button>',
      '<button type="button" class="faro-promo-later" data-act="close">Agora não</button>',
      '<p class="faro-promo-fine">Você só deixa o nome do pet shop, o seu nome, o WhatsApp e o e-mail.</p>',
      '</div>'
    ].join(''));

    function close(remember) {
      document.removeEventListener('keydown', onKey);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (remember) write(PROMO_KEY, { ts: Date.now() });
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { /* ignore */ } }
    }
    function onKey(e) {
      if (e.key === 'Escape') { close(true); return; }
      if (e.key === 'Tab') { // mantem o foco dentro do modal
        var f = overlay.querySelectorAll('button');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) { close(true); return; }
      var act = e.target && e.target.getAttribute && e.target.getAttribute('data-act');
      if (act === 'close') close(true);
      if (act === 'signup') { close(true); window.openSignupModal(); }
    });

    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    if (window.faroPrecosAplicar) window.faroPrecosAplicar(overlay);
    var cta = overlay.querySelector('[data-act="signup"]');
    if (cta) cta.focus();
  }

  function start() {
    var afterConsent = function () { setTimeout(showPromo, 600); };
    if (window.faroConsent.decided) {
      // Quem ja decidiu sobre cookies ve o convite logo (se ainda nao o dispensou)
      setTimeout(showPromo, 1500);
    } else {
      showCookieBanner(afterConsent);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* Faro - preco do Plano Fundadores lido do app (fonte unica: /saas/ > Planos no app).
 * O valor escrito na pagina fica de reserva: se o app nao responder, nada muda. Os Termos ficam fixos de proposito. */
(function () {
  'use strict';

  var URL_PRECOS = 'https://app.faroagendapet.com.br/api/faro/v1/precos';
  var KEY = 'faro_precos';
  var MAX_IDADE = 5 * 60 * 1000; // 5 minutos
  var VALOR = /^\d{1,3}(\.\d{3})*,\d{2}$/;
  var atual = null;

  function ok(p) { return p && p.mensal && VALOR.test(p.mensal.texto) && (+p.mensal.centavos > 0); }
  function anualOk(p) { return ok(p) && p.anual && VALOR.test(p.anual.texto) && VALOR.test(p.anual.por_mes); }

  function aplicar(raiz) {
    var p = atual; if (!ok(p)) return;
    raiz = raiz || document;
    var temAnual = anualOk(p);
    var mapa = { 'mensal': p.mensal.texto, 'anual': temAnual ? p.anual.texto : '', 'anual-mes': temAnual ? p.anual.por_mes : '' };
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-faro-preco]'), function (el) {
      var v = mapa[el.getAttribute('data-faro-preco')]; if (v) el.textContent = v;
    });
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-faro-anual]'), function (el) { el.hidden = !temAnual; });
    if (raiz !== document) return;
    var reais = /R\$ ?\d{1,3}(\.\d{3})*,\d{2}/g, novo = 'R$ ' + p.mensal.texto;
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', md.getAttribute('content').replace(reais, novo));
    Array.prototype.forEach.call(document.querySelectorAll('script[type="application/ld+json"]'), function (s) {
      var t = s.textContent;
      var n = t.replace(reais, novo).replace(/"price": "\d+\.\d{2}"/g, '"price": "' + (p.mensal.centavos / 100).toFixed(2) + '"');
      if (n !== t) s.textContent = n;
    });
  }
  window.faroPrecosAplicar = aplicar;

  function ler() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

  function buscar() {
    if (!window.fetch) return;
    var ctl = window.AbortController ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { ctl.abort(); }, 5000) : 0;
    fetch(URL_PRECOS, { credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        clearTimeout(tm);
        if (!ok(d)) return;
        atual = d;
        try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
        aplicar();
      })
      .catch(function () { clearTimeout(tm); });
  }

  function start() {
    var c = ler();
    if (c && ok(c.d)) { atual = c.d; aplicar(); }
    if (!c || !c.t || Date.now() - c.t > MAX_IDADE) buscar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* Faro - medicao de visitas
   - Cloudflare Web Analytics: sem cookies, carrega sempre.
   - Google Analytics 4 e Pixel da Meta: so depois que a pessoa aceita os cookies no aviso. */
(function () {
  'use strict';

  var HOST_OK = /(^|\.)faroagendapet\.com\.br$/.test(location.hostname) && location.hostname.indexOf('app.') !== 0;
  if (!HOST_OK) return;

  var CF_TOKEN = 'd21d08f815554bbc88a008782932a924';
  var GA_ID = 'G-PP2GG2XGQR';
  var META_PIXEL_ID = '1893158181882415'; // conjunto de dados "Faro site" (portfolio POMA)

  function addScript(src, attrs) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    Object.keys(attrs || {}).forEach(function (k) { s.setAttribute(k, attrs[k]); });
    document.head.appendChild(s);
  }

  // Cloudflare Web Analytics
  addScript('https://static.cloudflareinsights.com/beacon.min.js', { defer: '', 'data-cf-beacon': JSON.stringify({ token: CF_TOKEN }) });

  var loaded = false;
  function loadConsented() {
    if (loaded) return;
    loaded = true;

    // Google Analytics 4
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    addScript('https://www.googletagmanager.com/gtag/js?id=' + GA_ID);

    // Pixel da Meta (Facebook)
    if (META_PIXEL_ID) {
      /* eslint-disable */
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
    }
  }

  if (window.faroConsent && window.faroConsent.analytics) loadConsented();
  document.addEventListener('faro:consent', function (e) {
    if (e.detail && e.detail.analytics) loadConsented();
  });
})();
