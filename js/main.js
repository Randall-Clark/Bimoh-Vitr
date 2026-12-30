/* Bimoh — interactions du site vitrine (sans dépendance) */
/* Langue : T("texte anglais", "texte français") renvoie le texte de la langue de la page */
var BIMOH_FR = document.documentElement.lang === "fr";
function T(en, fr) { return BIMOH_FR ? fr : en; }
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Menus déroulants (langue) ---------- */
  var menuBtns = document.querySelectorAll(".menu-btn");
  var closeAll = function (except) {
    menuBtns.forEach(function (b) { if (b !== except) b.setAttribute("aria-expanded", "false"); });
  };
  menuBtns.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = btn.getAttribute("aria-expanded") === "true";
      closeAll(btn);
      btn.setAttribute("aria-expanded", String(!open));
    });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".has-menu")) closeAll(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  /* Langue : met à jour le libellé et l'attribut lang.
     Brancher ici la vraie traduction (pages /en/, i18n, etc.). */
  /* Menu de langue : mémorise le choix, puis ouvre la même page dans l'autre langue (href du lien) */
  document.querySelectorAll("#menu-lang a").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var code = a.getAttribute("lang");
      try { localStorage.setItem("bimoh-lang", code); } catch (err) {}
      if (a.getAttribute("aria-current") === "true") { e.preventDefault(); closeAll(); return; }
      if (location.hash) { e.preventDefault(); location.href = a.getAttribute("href") + location.hash; }
    });
  });

  /* ---------- Recherche : exemples qui défilent dans le champ ---------- */
  var q = document.getElementById("q");
  if (q && q.dataset.examples && !reduceMotion) {
    var examples = q.dataset.examples.split("|");
    var e = 0;
    setInterval(function () {
      if (q.value || document.activeElement === q) return;
      e = (e + 1) % examples.length;
      q.setAttribute("placeholder", examples[e]);
    }, 2600);
  }

  /* ---------- Roulette : rotation auto + glisser à la souris / au doigt ---------- */
  var wheel = document.querySelector(".wheel");
  var ring = document.querySelector(".wheel-ring");
  if (wheel && ring) {
    var angle = 0;            // angle actuel (degrés)
    var autoSpeed = -9;       // rotation automatique : un tour en 40 s
    var velocity = 0;         // élan après un lâcher (degrés / s)
    var hovering = false, dragging = false, visible = true;
    var startX = 0, startAngle = 0, lastX = 0, lastT = 0;
    var DRAG = 0.35;          // degrés tournés par pixel glissé

    wheel.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hovering = true; });
    wheel.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hovering = false; });

    wheel.addEventListener("pointerdown", function (e) {
      dragging = true; velocity = 0;
      startX = lastX = e.clientX; startAngle = angle; lastT = performance.now();
      wheel.setPointerCapture(e.pointerId);
      wheel.classList.add("is-dragging");
    });
    wheel.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var now = performance.now(), dt = (now - lastT) / 1000;
      angle = startAngle + (e.clientX - startX) * DRAG;
      if (dt > 0) velocity = ((e.clientX - lastX) * DRAG) / dt;
      lastX = e.clientX; lastT = now;
    });
    var endDrag = function () {
      if (!dragging) return;
      dragging = false;
      wheel.classList.remove("is-dragging");
      if (performance.now() - lastT > 80) velocity = 0; // lâché sans mouvement : pas d'élan
      velocity = Math.max(-400, Math.min(400, velocity));
    };
    wheel.addEventListener("pointerup", endDrag);
    wheel.addEventListener("pointercancel", endDrag);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(wheel);
    }

    var prev = performance.now();
    var loop = function (now) {
      var dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      if (visible && !dragging) {
        if (Math.abs(velocity) > 2) {
          angle += velocity * dt;
          velocity *= Math.pow(0.04, dt);            // l'élan ralentit en douceur
        } else if (!hovering && !reduceMotion) {
          velocity = 0;
          angle += autoSpeed * dt;                   // reprise de la rotation automatique
        }
      }
      ring.style.transform = "rotateY(" + angle + "deg)";
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  /* ---------- Formulaire « Signaler un problème » (page aide.html) ----------
     Ouvre la messagerie avec le signalement prérempli.
     À remplacer par un envoi vers un serveur quand il existera. */
  var sig = document.getElementById("report-form");
  if (sig) {
    sig.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = sig.elements;
      var en = document.documentElement.lang === "en";
      var body = (en ? "Type: " : "Type : ") + f.type.value + "\n" +
                 (en ? "Email: " : "E-mail : ") + f.email.value + "\n" +
                 (en ? "Order / shop: " : "Commande / boutique : ") + (f.ref.value || "-") + "\n\n" +
                 f.message.value;
      window.location.href = "mailto:" + sig.dataset.mailto +
        "?subject=" + encodeURIComponent((en ? "Report: " : "Signalement : ") + f.type.value) +
        "&body=" + encodeURIComponent(body);
    });
  }
  /* ---------- Découvrir : mot qui se réécrit + polaroïds synchronisés ---------- */
  var rot = document.querySelector(".rotator");
  var frames = document.querySelectorAll(".polaroid .shots");
  if (rot && rot.dataset.words && !reduceMotion) {
    var words = rot.dataset.words.split("|");
    var w = 0;
    var pause = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    // Dans chaque cadre, affiche la photo n° n (fondu géré en CSS)
    var show = function (n) {
      frames.forEach(function (f) {
        Array.prototype.forEach.call(f.children, function (shot, k) { shot.classList.toggle("is-active", k === n); });
      });
    };
    (async function () {
      rot.classList.add("is-typing");
      while (true) {
        await pause(2200);
        var cur = words[w];
        for (var k = cur.length; k > 0; k--) { rot.textContent = cur.slice(0, k - 1); await pause(22); }
        w = (w + 1) % words.length;
        show(w);
        var next = words[w];
        for (var j = 1; j <= next.length; j++) { rot.textContent = next.slice(0, j); await pause(38); }
      }
    })();
  }
  /* ---------- Découvrir : carte alignée en haut du texte, qui déborde toujours d'autant ---------- */
  var showSec = document.querySelector(".showcase");
  var solo = document.querySelector(".polaroid-solo");
  var nextSec = showSec && showSec.nextElementSibling;
  if (showSec && solo && nextSec) {
    var fit = function () {
      if (window.innerWidth <= 920) { showSec.style.paddingBottom = ""; nextSec.style.paddingTop = ""; return; }
      var copy = showSec.querySelector(".showcase-copy");
      var cardH = solo.offsetHeight, textH = copy.offsetHeight;
      var ov = Math.min(170, Math.max(80, window.innerWidth * 0.09));   // débordement voulu
      var pb = Math.max(48, cardH - textH - ov);                          // marge sous le texte
      var real = Math.max(0, cardH - textH - pb);                         // débordement obtenu
      showSec.style.paddingBottom = pb + "px";
      nextSec.style.paddingTop = (real + Math.min(120, Math.max(72, window.innerWidth * 0.07))) + "px";
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("load", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }
  /* ---------- Découvrir : carrousel Services (2 diapositives) ---------- */
  var svc = document.querySelector(".svc-carousel");
  if (svc) {
    var slides = svc.querySelectorAll(".svc-slide");
    var dots = document.querySelectorAll(".svc-dots span");
    var cur = 0;
    var go = function (n, dir) {
      n = (n + slides.length) % slides.length;
      if (n === cur) return;
      slides.forEach(function (sl, k) {
        sl.classList.remove("from-left");
        if (k === n && dir < 0) sl.classList.add("from-left");
      });
      // laisse le navigateur appliquer la position de départ avant d'animer
      requestAnimationFrame(function () {
        slides.forEach(function (sl, k) {
          var on = k === n;
          sl.classList.toggle("is-active", on);
          sl.setAttribute("aria-hidden", String(!on));
          if (on) sl.classList.remove("from-left");
        });
      });
      dots.forEach(function (d, k) { d.classList.toggle("is-active", k === n); });
      cur = n;
    };
    svc.querySelector(".svc-prev").addEventListener("click", function () { go(cur - 1, -1); });
    svc.querySelector(".svc-next").addEventListener("click", function () { go(cur + 1, 1); });
    svc.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") go(cur - 1, -1);
      if (e.key === "ArrowRight") go(cur + 1, 1);
    });
  }
  /* ---------- En-tête transparent qui devient blanc au défilement ---------- */
  var overlayHeader = document.querySelector(".site-header--overlay");
  if (overlayHeader) {
    var onScroll = function () { overlayHeader.classList.toggle("is-scrolled", window.scrollY > 10); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  /* ---------- Partenaires : cartes qui s'élargissent (ouverture au clic / toucher / Entrée) ---------- */
  document.querySelectorAll(".xcard").forEach(function (c) {
    var toggle = function () {
      var open = !c.classList.contains("is-open");
      c.parentElement.querySelectorAll(".xcard").forEach(function (o) { o.classList.remove("is-open"); });
      c.classList.toggle("is-open", open);
    };
    c.addEventListener("click", function (e) { if (!e.target.closest("a")) toggle(); });
    c.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
  });
  /* ---------- Partenaires : avantages (liste + carte de détails à droite) ----------
     Survol = la carte change (ordinateur). Toucher / clavier fonctionnent aussi. */
  var advPanel = document.getElementById("adv-panel");
  if (advPanel) {
    var advs = document.querySelectorAll(".adv");
    var swapTimer = null, hoverTimer = null;
    var pick = function (btn) {
      if (btn.classList.contains("is-active")) return;
      advs.forEach(function (x) { x.classList.toggle("is-active", x === btn); x.setAttribute("aria-selected", String(x === btn)); });
      advPanel.setAttribute("aria-labelledby", btn.id);
      advPanel.classList.add("is-changing");
      clearTimeout(swapTimer);
      swapTimer = setTimeout(function () {
        advPanel.querySelector(".adv-panel-icon .adv-num").textContent = btn.querySelector(".adv-num").textContent;
        advPanel.querySelector(".adv-panel-title").innerHTML = btn.querySelector(".adv-title").innerHTML;
        advPanel.querySelector(".adv-panel-short").innerHTML = btn.querySelector(".adv-short").innerHTML;
        advPanel.querySelector(".adv-panel-more").innerHTML = btn.querySelector(".adv-detail").innerHTML;
        advPanel.classList.remove("is-changing");
      }, reduceMotion ? 0 : 160);
    };
    var canHover = window.matchMedia("(hover: hover)").matches;
    advs.forEach(function (btn, i) {
      if (canHover) {
        btn.addEventListener("mouseenter", function () {
          clearTimeout(hoverTimer);
          hoverTimer = setTimeout(function () { pick(btn); }, 70); // évite le clignotement en traversant la liste
        });
      }
      btn.addEventListener("click", function () {
        pick(btn);
        if (!canHover && window.innerWidth <= 920) advPanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
      });
      btn.addEventListener("focus", function () { pick(btn); });
      btn.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") n = advs[(i + 1) % advs.length];
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = advs[(i - 1 + advs.length) % advs.length];
        if (n) { e.preventDefault(); n.focus(); }
      });
    });
  }
  /* ---------- Pilotes : vidéo de fond (mise en pause si l'utilisateur préfère moins d'animations) ---------- */
  var riderVideo = document.querySelector(".rider-video");
  if (riderVideo && reduceMotion) { riderVideo.removeAttribute("autoplay"); riderVideo.pause(); }
})();

/* Pilotes : menu indicatif avec drapeaux (+ villes du pays choisi) */
(function () {
  var cc = document.querySelector('.rf-cc');
  if (!cc) return;
  var btn = cc.querySelector('.rf-cc-btn'), list = cc.querySelector('.rf-cc-list'),
      hidden = cc.querySelector('input[type=hidden]'), opts = [].slice.call(list.querySelectorAll('[role=option]')),
      flag = btn.querySelector('.flag'), val = btn.querySelector('.cc-val'),
      active = 0;

  function setActive(i) {
    active = (i + opts.length) % opts.length;
    opts.forEach(function (o, k) { o.classList.toggle('is-active', k === active); });
    list.setAttribute('aria-activedescendant', opts[active].id);
  }
  function open() {
    list.hidden = false; btn.setAttribute('aria-expanded', 'true');
    setActive(Math.max(0, opts.findIndex(function (o) { return o.getAttribute('aria-selected') === 'true'; })));
    list.focus();
  }
  function close(focusBtn) { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focusBtn) btn.focus(); }
  function choose(o) {
    opts.forEach(function (x) { x.setAttribute('aria-selected', x === o ? 'true' : 'false'); });
    hidden.value = o.dataset.code; val.textContent = o.dataset.code;
    flag.className = 'flag flag--' + o.dataset.flag;
    btn.setAttribute('aria-label', T('Country code: ', 'Indicatif : ') + o.querySelector('.cc-name').textContent + ' ' + o.dataset.code);
    document.dispatchEvent(new CustomEvent('bimoh:pays', { detail: o.dataset.flag }));
    close(true);
  }

  btn.addEventListener('click', function () { list.hidden ? open() : close(true); });
  btn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
  });
  list.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(opts.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(opts[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') { close(false); }
  });
  opts.forEach(function (o, i) {
    o.addEventListener('click', function () { choose(o); });
    o.addEventListener('mousemove', function () { if (active !== i) setActive(i); });
  });
  document.addEventListener('click', function (e) { if (!cc.contains(e.target) && !list.hidden) close(false); });
})();

/* Pilotes : menu des villes (groupé par pays, recherche) */
(function () {
  var input = document.getElementById('rf-city'), list = document.getElementById('rf-city-list');
  if (!input || !list) return;
  var wrap = input.parentNode;
  var pays = [].slice.call(document.querySelectorAll('.rf-cc-list [role=option]')).map(function (o) {
    return { flag: o.dataset.flag, name: o.querySelector('.cc-name').textContent, villes: (o.dataset.cities || '').split('|').filter(Boolean) };
  });
  var current = (pays[0] || {}).flag, items = [], active = -1;
  function norm(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  function render() {
    var q = norm(input.value), html = '', n = 0;
    var ordered = pays.slice().sort(function (a, b) { return (b.flag === current) - (a.flag === current); });
    ordered.forEach(function (p) {
      var vs = p.villes.filter(function (v) { return !q || norm(v).indexOf(q) !== -1; });
      if (!vs.length) return;
      html += '<div role="group" aria-labelledby="cg-' + p.flag + '"><div class="rf-city-head" id="cg-' + p.flag + '" role="presentation"><span class="flag flag--' + p.flag + '"></span>' + esc(p.name) + '</div>';
      vs.forEach(function (v) {
        html += '<div role="option" id="ci-' + (n++) + '" data-v="' + esc(v) + '" aria-selected="' + (v === input.value) + '">' + esc(v) + '</div>';
      });
      html += '</div>';
    });
    list.innerHTML = html || '<div class="rf-city-empty">' + T('No city found', 'Aucune ville trouvée') + '</div>';
    items = [].slice.call(list.querySelectorAll('[role=option]'));
    setActive(items.length ? Math.max(0, items.findIndex(function (i) { return i.dataset.v === input.value; })) : -1, false);
  }
  function setActive(i, scroll) {
    active = i;
    items.forEach(function (el, k) { el.classList.toggle('is-active', k === i); });
    if (i >= 0) {
      input.setAttribute('aria-activedescendant', items[i].id);
      if (scroll !== false) items[i].scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }
  function open() { if (!list.hidden) return; render(); list.hidden = false; input.setAttribute('aria-expanded', 'true'); wrap.classList.add('is-open'); }
  function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); wrap.classList.remove('is-open'); input.removeAttribute('aria-activedescendant'); }
  function validate() {
    var ok = !input.value || pays.some(function (p) { return p.villes.indexOf(input.value) !== -1; });
    input.setCustomValidity(ok ? '' : T('Choose a city from the list.', 'Choisis une ville dans la liste.'));
  }
  function choose(el) { input.value = el.dataset.v; validate(); close(); }

  input.addEventListener('focus', open);
  input.addEventListener('click', open);
  input.addEventListener('input', function () { list.hidden ? open() : render(); validate(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) open(); else if (items.length) setActive(Math.min(active + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (items.length) setActive(Math.max(active - 1, 0)); }
    else if (e.key === 'Enter' && !list.hidden && active >= 0) { e.preventDefault(); choose(items[active]); }
    else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); }
    else if (e.key === 'Tab') close();
  });
  list.addEventListener('mousedown', function (e) { e.preventDefault(); });
  list.addEventListener('click', function (e) { var el = e.target.closest('[role=option]'); if (el) choose(el); });
  list.addEventListener('mousemove', function (e) { var el = e.target.closest('[role=option]'); if (el) { var i = items.indexOf(el); if (i !== active) setActive(i, false); } });
  wrap.addEventListener('click', function (e) { if (e.target === wrap) { input.focus(); open(); } });
  document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
  document.addEventListener('bimoh:pays', function (e) { current = e.detail; if (!list.hidden) render(); });
})();

/* Careers : mur de photos (duplication pour la boucle), vidéo, recherche d'offres */
(function () {
  document.querySelectorAll('.mosaic-track').forEach(function (t) {
    [].slice.call(t.children).forEach(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); t.appendChild(k); });
  });

  /* Vidéo « Life at Bimoh » : s'ouvre au centre de l'écran */
  var media = document.querySelector('.life-media'), vd = document.getElementById('video-dialog');
  if (media && vd) {
    var src = media.querySelector('source'), player = vd.querySelector('video'), playBtn = media.querySelector('.life-play');
    playBtn.addEventListener('click', function () {
      if (!player.src && src) player.src = src.getAttribute('src');
      if (vd.showModal) vd.showModal(); else vd.setAttribute('open', '');
      document.documentElement.classList.add('has-dialog');
      var pr = player.play(); if (pr && pr.catch) pr.catch(function () {});
      player.focus();
    });
    var closeV = function () { if (vd.close) vd.close(); else vd.removeAttribute('open'); };
    vd.querySelector('[data-close]').addEventListener('click', closeV);
    vd.addEventListener('click', function (e) { if (e.target === vd) closeV(); });
    vd.addEventListener('close', function () {
      player.pause(); document.documentElement.classList.remove('has-dialog'); playBtn.focus();
    });
  }

  var form = document.querySelector('.jobs-search');
  if (!form) return;
  var q = document.getElementById('job-q'), loc = document.getElementById('job-loc'), team = document.getElementById('job-team'),
      jobs = [].slice.call(document.querySelectorAll('.job')), count = document.querySelector('.jobs-count'),
      empty = document.querySelector('.jobs-empty');
  function fill(sel, key) {
    var vals = jobs.map(function (j) { return j.dataset[key]; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort();
    vals.forEach(function (v) { var o = document.createElement('option'); o.value = o.textContent = v; sel.appendChild(o); });
  }
  fill(loc, 'location'); fill(team, 'team');
  function norm(t) { return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function run() {
    var words = norm(q.value).split(/\s+/).filter(Boolean), n = 0;
    jobs.forEach(function (j) {
      var hay = norm(j.textContent + ' ' + j.dataset.id + ' ' + j.dataset.location + ' ' + j.dataset.team);
      var ok = words.every(function (w) { return hay.indexOf(w) !== -1; }) &&
               (!loc.value || j.dataset.location === loc.value) && (!team.value || j.dataset.team === team.value);
      j.hidden = !ok; if (ok) n++;
    });
    count.textContent = n + (n === 1 ? T(' open position', ' poste ouvert') : T(' open positions', ' postes ouverts'));
    empty.textContent = jobs.length ? empty.dataset.nomatch : empty.dataset.none;
    empty.hidden = n !== 0;
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  q.addEventListener('input', run); loc.addEventListener('change', run); team.addEventListener('change', run);
  run();
})();

/* Careers : formulaire de candidature spontanée (fenêtre) */
(function () {
  var dlg = document.getElementById('apply-dialog');
  if (!dlg) return;
  var opener = null, MAX = 5 * 1024 * 1024;
  document.querySelectorAll('[data-open="apply-dialog"]').forEach(function (b) {
    b.addEventListener('click', function () {
      opener = b;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      document.documentElement.classList.add('has-dialog');
      var f = dlg.querySelector('input:not([type=hidden])'); if (f) f.focus();
    });
  });
  function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  dlg.addEventListener('close', function () { document.documentElement.classList.remove('has-dialog'); if (opener) opener.focus(); });
  dlg.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', close); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  dlg.querySelectorAll('input[type=file]').forEach(function (inp) {
    var name = inp.parentNode.querySelector('.apply-file-name');
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (f && f.size > MAX) { inp.setCustomValidity(T('This file is larger than 5 MB.', 'Ce fichier dépasse 5 Mo.')); inp.reportValidity(); }
      else inp.setCustomValidity('');
      name.textContent = f ? f.name : name.dataset.empty;
      inp.parentNode.classList.toggle('has-file', !!f);
    });
  });
})();

/* Newsroom : « Show more » affiche les articles suivants */
(function () {
  var btn = document.querySelector('[data-more]');
  if (!btn) return;
  var STEP = 3;
  function update() { btn.parentNode.hidden = !document.querySelector('.nr-card[hidden]'); }
  btn.addEventListener('click', function () {
    var next = [].slice.call(document.querySelectorAll('.nr-card[hidden]')).slice(0, STEP);
    next.forEach(function (c) { c.hidden = false; });
    if (next[0]) { var l = next[0].querySelector('a'); if (l) l.focus({ preventScroll: true }); }
    update();
  });
  update();
})();

/* Help Center : recherche dans la FAQ + ouverture de la question visée par un lien */
(function () {
  var input = document.getElementById('hc-q');
  if (!input) return;
  var items = [].slice.call(document.querySelectorAll('.hc-faq details')),
      groups = [].slice.call(document.querySelectorAll('.hc-faq-group')),
      results = document.querySelector('.hc-results'), none = document.querySelector('.hc-noresult'),
      faq = document.getElementById('help-center');
  function norm(t) { return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function run() {
    var words = norm(input.value).split(/\s+/).filter(function (w) { return w.length > 1; }), n = 0;
    items.forEach(function (d) {
      var ok = !words.length || words.every(function (w) { return norm(d.textContent).indexOf(w) !== -1; });
      d.hidden = !ok; if (ok) n++;
    });
    groups.forEach(function (g) { g.hidden = !g.querySelector('details:not([hidden])'); });
    results.textContent = words.length ? n + (n === 1 ? T(' result', ' résultat') : T(' results', ' résultats')) + T(' for “', ' pour « ') + input.value.trim() + T('”', ' »') : '';
    none.hidden = n !== 0;
  }
  input.addEventListener('input', run);
  input.form.addEventListener('submit', function (e) {
    e.preventDefault(); run();
    var first = faq.querySelector('details:not([hidden])');
    faq.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (first && items.filter(function (d) { return !d.hidden; }).length === 1) first.open = true;
  });
  function openFromHash() {
    var t = location.hash && document.getElementById(location.hash.slice(1));
    if (t && t.tagName === 'DETAILS') { input.value = ''; run(); t.open = true; }
  }
  window.addEventListener('hashchange', openFromHash); openFromHash();
})();

/* Accueil : bande de cartes boutiques (duplication pour une boucle continue) */
(function () {
  var t = document.querySelector('.shop-band-track');
  if (!t) return;
  [].slice.call(t.children).forEach(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); t.appendChild(k); });
})();

/* Partenaires : formulaire « Get more info » (envoi vers l'adresse action du formulaire, sans quitter la page) */
(function () {
  var f = document.getElementById('merchant-form');
  if (!f) return;
  var country = f.querySelector('#mi-country'), phone = f.querySelector('#mi-phone'), status = f.querySelector('.mi-status');
  country.addEventListener('change', function () {
    var o = country.options[country.selectedIndex], c = o && o.getAttribute('data-code');
    if (c) { phone.placeholder = c + ' …'; if (!phone.value || /^\+\d{3}\s?$/.test(phone.value)) phone.value = c + ' '; }
  });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = f.querySelector('button[type="submit"]');
    btn.disabled = true; status.className = 'mi-status'; status.textContent = T('Sending…', 'Envoi en cours…');
    fetch(f.getAttribute('action') || '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        f.reset(); status.className = 'mi-status is-ok';
        status.textContent = T('Thank you! Your request has been sent. Our team will contact you shortly.', 'Merci ! Ta demande a bien été envoyée. Notre équipe te contactera très vite.');
      })
      .catch(function () {
        status.className = 'mi-status is-err';
        status.textContent = T('Sorry, your request could not be sent. Please try again or write to support@bimoh.app.', 'Désolé, ta demande n’a pas pu être envoyée. Réessaie ou écris-nous à support@bimoh.app.');
      })
      .then(function () { btn.disabled = false; });
  });
})();

/* Newsroom : formulaire newsletter (envoi JSON vers Cloudflare Worker) */
(function () {
  var form = document.querySelector('form[data-form="newsletter"]');
  if (!form) return;
  var status = form.parentElement.querySelector('[data-form-status]');
  var emailInput = form.querySelector('input[name="email"]');
  var btn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = (emailInput.value || '').trim();
    if (!email) return;

    btn.disabled = true;
    if (status) {
      status.className = 'nl-status';
      status.textContent = T('Subscribing…', 'Inscription en cours…');
    }

    fetch('https://bimoh-forms-api.ops-dd6.workers.dev/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        formType: 'newsletter',
        email: email
      })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok || data.ok === false) throw new Error(data.error || r.status);
          return data;
        });
      })
      .then(function () {
        form.reset();
        if (status) {
          status.className = 'nl-status is-ok';
          status.textContent = T(
            'Thank you! You are subscribed to the Bimoh newsletter.',
            'Merci ! Tu es bien inscrit(e) à la newsletter Bimoh.'
          );
        }
      })
      .catch(function (err) {
        console.error(err);
        if (status) {
          status.className = 'nl-status is-err';
          status.textContent = T(
            'Sorry, something went wrong. Please try again.',
            'Désolé, une erreur est survenue. Réessaie dans un instant.'
          );
        }
      })
      .then(function () {
        btn.disabled = false;
      });
  });
})();