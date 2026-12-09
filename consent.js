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
    if (/[?&]convite=1/.test(location.search)) return; // link de convite ja abre o cadastro

    var lastFocus = document.activeElement;
    var overlay = el('div', { 'class': 'faro-promo', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'faro-promo-title' }, [
      '<div class="faro-promo-card">',
      '<button type="button" class="faro-promo-close" data-act="close" aria-label="Fechar">×</button>',
      '<span class="faro-promo-badge">Condição especial de lançamento</span>',
      '<p class="faro-promo-big">30 dias<small>grátis</small></p>',
      '<h2 id="faro-promo-title">Entre na lista e garanta seu convite</h2>',
      '<p>O Faro abre em breve. Cadastre seu pet shop agora, avisamos você primeiro e você usa 30 dias sem pagar.</p>',
      '<button type="button" class="faro-btn faro-btn-primary" data-act="signup">Quero meus 30 dias grátis</button>',
      '<button type="button" class="faro-promo-later" data-act="close">Agora não</button>',
      '<p class="faro-promo-fine">Você só deixa o nome do pet shop, o seu nome e o WhatsApp.</p>',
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
      if (act === 'signup') { close(true); window.openSignupModal('Faro Completo'); }
    });

    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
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
