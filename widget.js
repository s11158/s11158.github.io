(function () {
  // tlnt.ae still answers on plain http, but the lead worker only accepts the https origin (CORS),
  // so every form on an http:// page failed with "Не получилось отправить". Move visitors to https.
  if (location.protocol === "http:" && /(^|\.)tlnt\.ae$/.test(location.hostname)) {
    location.replace("https://" + location.host + location.pathname + location.search + location.hash);
    return;
  }
  // this widget fires Meta Lead itself (employer leads only); tells the shared a.js not to fire its own
  window.TLNT_OWN_LEAD = true;
  var PAGE_EN = /^\/en(\/|$)/.test(location.pathname);

  // ---- Meta Pixel ----
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  // 1911110180275408 - dataset "TLNT.ae Pixel" in the tlnt.ae portfolio (1494093171973370).
  // Replaced 1742307803770070 on 2026-08-02: the old pixel lived in portfolio 216952248957641,
  // which Meta flagged as Russian and which can no longer take payments, so its data is unusable.
  try { fbq('init', '1911110180275408'); fbq('track', 'PageView'); } catch (e) {}

  // ---- Google tag (gtag.js) ----
  try {
    var gt = document.createElement("script");
    gt.async = true; gt.src = "https://www.googletagmanager.com/gtag/js?id=AW-18241263216";
    document.head.appendChild(gt);
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", "AW-18241263216");
  } catch (e) {}

  // ---- Cloudflare Web Analytics ----
  try {
    var cf = document.createElement("script");
    cf.defer = true;
    cf.src = "https://static.cloudflareinsights.com/beacon.min.js";
    cf.setAttribute("data-cf-beacon", '{"token": "d83e13984a6f48269e27fb3b111092dc"}');
    document.head.appendChild(cf);
  } catch (e) {}

  var PHONE = "971509851420";
  // Russian pages are also read by people who don't speak Russian: they must understand the prefilled
  // WhatsApp text they are about to send. Static links carry a bilingual greeting; for non-Russian
  // browsers any Cyrillic prefill is swapped for English on click (see the click handler below).
  var RU_READER = (navigator.languages || [navigator.language || ""]).some(function (l) {
    return /^(ru|uk|be|kk)\b/i.test(l || "");
  });
  var WA_URL = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(PAGE_EN || !RU_READER ? "Hello, " : "Hello! Добрый день! ");
  var TG_URL = "https://t.me/+" + PHONE;
  var WORKER = "https://tlnt-lead-bot.b3gg.workers.dev";

  // ---- source attribution: explicit ?from= / utm_source for this session, else the FIRST touch
  // (external referrer or "direct" + landing page), kept 90 days in localStorage (18.12.2026)
  var SRC = "", LAND = "";
  function srcName(h) {
    h = (h || "").toLowerCase().replace(/^www\./, "");
    var m = [[/(^|\.)(chatgpt\.com|openai\.com)$/, "chatgpt.com"], [/perplexity\.ai$/, "perplexity.ai"], [/claude\.ai$/, "claude.ai"],
      [/gemini\.google\.com$/, "gemini"], [/copilot\.microsoft\.com$/, "copilot"], [/deepseek\.com$/, "deepseek"],
      [/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"], [/(^|\.)yandex\./, "yandex"], [/duckduckgo\.com$/, "duckduckgo"],
      [/(linkedin\.com|lnkd\.in)$/, "linkedin"], [/facebook\.com$/, "facebook"], [/instagram\.com$/, "instagram"],
      [/(^|\.)t\.me$|telegram/, "telegram"], [/medium\.com$/, "medium"], [/quora\.com$/, "quora"]];
    for (var i = 0; i < m.length; i++) if (m[i][0].test(h)) return m[i][1];
    return h.slice(0, 30);
  }
  try {
    var qs = new URLSearchParams(location.search);
    var explicit = (qs.get("from") || qs.get("utm_source") || "").slice(0, 60);
    if (explicit) { try { sessionStorage.setItem("tlnt_src", explicit); } catch (e) {} }
    else { try { explicit = sessionStorage.getItem("tlnt_src") || ""; } catch (e) {} }
    var ft = null;
    try { ft = JSON.parse(localStorage.getItem("tlnt_ft") || "null"); } catch (e) {}
    if (!ft || !ft.s || (Date.now() - ft.t) > 90 * 864e5) {
      var rh = ""; try { rh = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
      if (rh && /(^|\.)tlnt\.ae$/.test(rh)) rh = "";
      ft = { s: explicit ? srcName(explicit) : (rh ? srcName(rh) : "direct"), p: location.pathname.slice(0, 80), t: Date.now() };
      try { localStorage.setItem("tlnt_ft", JSON.stringify(ft)); } catch (e) {}
    }
    SRC = explicit || ft.s; LAND = ft.p;
  } catch (e) {}

  // ---- Google click id (gclid/gbraid/wbraid) capture - for offline conversion import ----
  var GCLID = "";
  try {
    var gq = new URLSearchParams(location.search);
    var gid = (gq.get("gclid") || gq.get("gbraid") || gq.get("wbraid") || "").slice(0, 120);
    if (gid) {
      GCLID = gid;
      try { localStorage.setItem("tlnt_gclid", JSON.stringify({ v: GCLID, t: Date.now() })); } catch (e) {}
    } else {
      try {
        var gsaved = JSON.parse(localStorage.getItem("tlnt_gclid") || "null");
        if (gsaved && gsaved.v && (Date.now() - gsaved.t) < 90 * 864e5) GCLID = gsaved.v; // 90-day click window
      } catch (e) {}
    }
  } catch (e) {}
  try { window.TLNT_GCLID = GCLID; window.TLNT_SRC = SRC; window.TLNT_LAND = LAND; } catch (e) {}

  // one "visit" ping per source per session, so seeded visits are logged even без клика
  try {
    if (SRC && SRC === (sessionStorage.getItem("tlnt_src") || "")) {   // only explicit campaign links, as before
      var vkey = "tlnt_vis_" + SRC;
      if (!sessionStorage.getItem(vkey)) {
        sessionStorage.setItem(vkey, "1");
        var vp = JSON.stringify({ type: "visit", from: SRC, page: location.pathname, gclid: GCLID });
        navigator.sendBeacon(WORKER, new Blob([vp], { type: "text/plain" }));
      }
    }
  } catch (e) {}

  // ---- styles ----
  var css =
    ".tlnt-fab{position:fixed;right:20px;bottom:24px;z-index:9999;display:flex;flex-direction:column;gap:12px}" +
    ".tlnt-fab a{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;" +
    "box-shadow:0 8px 22px rgba(0,0,0,.18);transition:transform .18s ease;text-decoration:none}" +
    ".tlnt-fab a:hover{transform:scale(1.08)}" +
    ".tlnt-fab .wa{background:#25D366}.tlnt-fab .tg{background:#229ED9}" +
    ".tlnt-fab .wa{animation:tlntPulse 2.4s infinite}" +
    "@keyframes tlntPulse{0%{box-shadow:0 8px 22px rgba(0,0,0,.18),0 0 0 0 rgba(37,211,102,.5)}" +
    "70%{box-shadow:0 8px 22px rgba(0,0,0,.18),0 0 0 14px rgba(37,211,102,0)}" +
    "100%{box-shadow:0 8px 22px rgba(0,0,0,.18),0 0 0 0 rgba(37,211,102,0)}}" +
    "@media(max-width:820px){.tlnt-fab{bottom:90px;right:16px}}" +
    "a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid #9a7038;outline-offset:2px;border-radius:3px}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  // ---- icons ----
  var WA_SVG =
    '<svg viewBox="0 0 32 32" width="30" height="30" fill="#fff" aria-hidden="true"><path d="M16 .4C7.4.4.5 7.3.5 15.9c0 2.8.7 5.4 2 7.8L.4 31.6l8.1-2.1c2.3 1.2 4.8 1.9 7.5 1.9 8.6 0 15.5-6.9 15.5-15.5S24.6.4 16 .4zm0 28.3c-2.4 0-4.7-.6-6.7-1.8l-.5-.3-4.8 1.3 1.3-4.7-.3-.5c-1.3-2.1-2-4.5-2-7 0-7.2 5.9-13.1 13.1-13.1S29.1 8.7 29.1 16 23.2 28.7 16 28.7zm7.2-9.8c-.4-.2-2.3-1.1-2.7-1.3-.4-.1-.6-.2-.9.2-.3.4-1 1.3-1.2 1.5-.2.2-.4.3-.8.1-.4-.2-1.7-.6-3.2-2-1.2-1.1-2-2.4-2.2-2.8-.2-.4 0-.6.2-.8.2-.2.4-.4.5-.7.2-.3.1-.5 0-.7-.1-.2-.9-2.2-1.3-3-.3-.7-.6-.6-.9-.6h-.7c-.2 0-.6.1-1 .5s-1.4 1.3-1.4 3.3 1.4 3.8 1.6 4.1c.2.3 2.8 4.3 6.8 6 .9.4 1.7.6 2.2.8.9.3 1.8.3 2.4.2.7-.1 2.3-.9 2.6-1.9.3-.9.3-1.7.2-1.9-.1-.1-.3-.2-.7-.4z"/></svg>';
  var TG_SVG =
    '<svg viewBox="0 0 24 24" width="27" height="27" fill="#fff" aria-hidden="true"><path d="M21.9 4.3l-3.1 14.7c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.6 13.1l-4.7-1.5c-1-.3-1-1 .2-1.5l18.4-7.1c.8-.3 1.6.2 1.4 1.3z"/></svg>';

  // ---- floating buttons ----
  var box = document.createElement("div");
  box.className = "tlnt-fab";
  box.innerHTML =
    '<a class="tg" href="' + TG_URL + '" target="_blank" rel="noopener" aria-label="' + (PAGE_EN ? "Message us on Telegram" : "Написать в Telegram") + '">' + TG_SVG + "</a>" +
    '<a class="wa" href="' + WA_URL + '" target="_blank" rel="noopener" aria-label="' + (PAGE_EN ? "Message us on WhatsApp" : "Написать в WhatsApp") + '">' + WA_SVG + "</a>";
  document.body.appendChild(box);

  // ---- inject lead form + sticky mobile CTA on pages that lack them ----
  // name and contact are required: a lead without a contact reached Telegram as "Контакт: -" and nobody could reply
  function tlntInput(n, ph, extra) {
    return '<input name="' + n + '" placeholder="' + ph + '" aria-label="' + ph + '"' + (extra || "") +
      ' style="padding:14px 16px;border:1px solid #e6dccc;border-radius:12px;font-size:15px;font-family:inherit;background:#fff;color:#3f3a33">';
  }
  try {
    var LEAD_EN = /^\/en(\/|$)/.test(location.pathname);
    function LT(ru, en) { return LEAD_EN ? en : ru; }
    var hasForm = !!document.querySelector("form");
    var hasMcta = !!document.querySelector(".tlnt-mcta");
    if (!hasForm) {
      var sec = document.createElement("section");
      sec.id = "tlnt-lead";
      sec.style.cssText = "background:radial-gradient(120% 130% at 50% 0%,#f6e3df 0%,#f4ece2 50%,#fbf8f3 85%);padding:56px 22px;text-align:center";
      sec.innerHTML =
        '<div style="max-width:520px;margin:0 auto">' +
        '<h2 style="font-family:\'Cormorant Garamond\',serif;font-weight:500;font-size:clamp(28px,4vw,40px);color:#3f3a33;margin:0 0 10px">' + LT("Расскажите, кого вы ищете", "Tell us who you are hiring") + '</h2>' +
        '<p style="color:#6b6155;margin:0 0 22px">' + LT("Ответим в течение дня, без спама и обязательств.", "We reply within a day. No spam, no obligations.") + '</p>' +
        '<form id="tlnt-lf" style="display:flex;flex-direction:column;gap:12px;text-align:left">' +
        tlntInput("lname", LT("Ваше имя", "Your name"), ' required autocomplete="name"') +
        tlntInput("lpos", LT("Кого ищете? Напр. администратор салона", "Who are you hiring? e.g. clinic receptionist")) +
        tlntInput("lcontact", LT("Ваш WhatsApp / телефон / Telegram", "Your WhatsApp / phone / Telegram"), ' required minlength="5" autocomplete="tel"') +
        '<button type="submit" id="tlnt-lb" style="background:#986e35;color:#fff;font-weight:700;font-size:16px;padding:15px;border:none;border-radius:100px;cursor:pointer;font-family:inherit;box-shadow:0 10px 24px rgba(152,110,53,.28)">' + LT("Отправить заявку", "Send request") + '</button>' +
        '<p style="text-align:center;font-size:13px;line-height:1.6;color:#7a7266;margin:2px 0 0">' + LT("Ответим в течение дня. Удобнее напрямую?", "We reply within a day. Prefer to message directly?") + ' <a href="' + WA_URL + '" style="color:#986e35;font-weight:600">WhatsApp</a> · <a href="' + TG_URL + '" style="color:#986e35;font-weight:600">Telegram</a> · <a href="mailto:cv@tlnt.ae" style="color:#986e35;font-weight:600">cv@tlnt.ae</a></p>' +
        "</form>" +
        '<div id="tlnt-ok" style="display:none;padding:16px 0"><div style="font-family:\'Cormorant Garamond\',serif;font-size:28px;color:#3f3a33;margin-bottom:6px">' + LT("Спасибо! 🤍", "Thank you! 🤍") + '</div><div style="color:#6b6155;font-size:15px">' + LT("Заявка получена - свяжемся с вами в течение дня.", "Request received - we will be in touch within a day.") + '</div></div>' +
        "</div>";
      var ft = document.querySelector("footer");
      if (ft && ft.parentNode) ft.parentNode.insertBefore(sec, ft);
      else document.body.appendChild(sec);
      var lf = document.getElementById("tlnt-lf");
      lf.addEventListener("submit", function (e) {
        e.preventDefault();
        var b = document.getElementById("tlnt-lb");
        b.disabled = true; b.textContent = LT("Отправляем…", "Sending…");
        var payload = JSON.stringify({ name: lf.lname.value, position: lf.lpos.value, contact: lf.lcontact.value, message: "страница: " + location.pathname + (LAND && LAND !== location.pathname ? "; первый вход: " + LAND : ""), from: SRC, gclid: GCLID });
        fetch(WORKER, { method: "POST", headers: { "Content-Type": "application/json" }, body: payload })
          .then(function (r) { return r.json(); })
          .then(function (d) { if (!d || !d.ok) throw 0; lf.style.display = "none"; document.getElementById("tlnt-ok").style.display = "block"; })
          .catch(function () { b.disabled = false; b.textContent = LT("Отправить заявку", "Send request"); alert(LT("Не получилось отправить. Напишите, пожалуйста, в WhatsApp.", "Could not send. Please message us on WhatsApp.")); });
      });
    }
    if (!hasMcta) {
      var bar = document.createElement("div");
      bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9998;background:rgba(251,248,243,.96);backdrop-filter:blur(8px);border-top:1px solid #ece4d8;padding:10px 14px;justify-content:center;gap:10px";
      var anchor = document.getElementById("tlnt-lead") ? "#tlnt-lead" : (WA_URL);
      bar.innerHTML = '<a href="' + anchor + '" style="flex:1;max-width:420px;text-align:center;background:#986e35;color:#fff;font-weight:700;padding:13px;border-radius:100px;text-decoration:none">' + LT("Оставить заявку", "Send a request") + '</a>';
      document.body.appendChild(bar);
      var mq = window.matchMedia("(max-width:820px)");
      function tlntMctaUpd() { bar.style.display = mq.matches ? "flex" : "none"; document.body.style.paddingBottom = mq.matches ? "66px" : ""; }
      tlntMctaUpd();
      try { mq.addEventListener("change", tlntMctaUpd); } catch (e) { mq.addListener(tlntMctaUpd); }
    }
  } catch (e) {}

  // ---- structured data now lives STATICALLY in each page <head> (not JS-injected) ----

  // ---- click tracking (one ping per channel+page per session) ----
  // candidate-facing pages (/candidates, /cv, /resume): job seekers, NOT employer leads -
  // keep the Telegram beacon but never fire ad-platform conversions from them
  // vacancy lists are for job seekers too: their "reply via WhatsApp" taps are not employer leads
  var IS_CANDIDATE_PAGE = /^\/(en\/)?(candidates|cv|resume|vakansii|vacancies)(\/|$)/.test(location.pathname);

  // ---- lead qualification: employer or job seeker? ----
  // Job seekers converting on employer forms inflated Google Ads conversions ~2-3x and
  // trained Smart Bidding on the wrong audience. One required question splits the traffic:
  // employers submit as before, job seekers are sent to /candidates/ without firing a conversion.
  var IS_EN = /^\/en(\/|$)/.test(location.pathname);
  var ROLE_T = IS_EN ? {
    q: "Who are you?", employer: "I'm hiring", candidate: "I'm looking for a job",
    hint: "Please choose one option - it takes a second.",
    title: "You're in the right place - just one page over",
    text: "We help companies hire staff, so we can't hire you ourselves. Send your CV through the candidates page: it goes straight into the TLNT CV database and reaches employers.",
    cta: "Go to the candidates page", back: "I actually need to hire someone", href: "/en/candidates/"
  } : {
    q: "Вы ищете сотрудника или работу?", employer: "Ищу сотрудника", candidate: "Ищу работу",
    hint: "Выберите, пожалуйста, один вариант - это займёт секунду.",
    title: "Вы почти там - вам на соседнюю страницу",
    text: "Мы подбираем сотрудников для компаний, поэтому сами вас не нанимаем. Отправьте резюме на странице для соискателей: оттуда оно попадает в нашу базу и доходит до работодателей.",
    cta: "Перейти на страницу для соискателей", back: "Нет, мне нужен сотрудник", href: "/candidates/"
  };

  function roleValue(form) {
    try {
      var el = form && form.querySelector && form.querySelector("[name=tlnt_role]");
      return el ? el.value : "";
    } catch (e) { return ""; }
  }

  function addRoleGate(form) {
    if (!form || form.querySelector("[name=tlnt_role]")) return;
    var wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-direction:column;gap:9px;margin-bottom:2px";
    var btnCss = "flex:1;padding:13px 10px;border:1.5px solid #e6dccc;border-radius:14px;background:#fdfbf7;" +
      "font-family:inherit;font-size:15px;font-weight:600;color:#6b6155;cursor:pointer;transition:.18s;line-height:1.3";
    wrap.innerHTML =
      '<span style="font-size:13.5px;color:#7a7266">' + ROLE_T.q + '</span>' +
      '<div style="display:flex;gap:10px">' +
      '<button type="button" data-role="employer" style="' + btnCss + '">' + ROLE_T.employer + '</button>' +
      '<button type="button" data-role="candidate" style="' + btnCss + '">' + ROLE_T.candidate + '</button>' +
      '</div>' +
      '<input type="hidden" name="tlnt_role" value="">' +
      '<span data-role-hint style="display:none;font-size:13px;color:#b4553f"></span>';
    form.insertBefore(wrap, form.firstChild);

    var hidden = wrap.querySelector("[name=tlnt_role]");
    var hint = wrap.querySelector("[data-role-hint]");
    var buttons = wrap.querySelectorAll("button[data-role]");

    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        var role = this.getAttribute("data-role");
        hidden.value = role;
        // remember the choice for the session: messenger clicks must not fire an
        // employer conversion once the visitor told us they are a job seeker
        try { sessionStorage.setItem("tlnt_role_sel", role); } catch (e) {}
        // Secondary (non-bidding) conversions - they turn the gate into a traffic-quality
        // meter: the employer share per campaign is readable in days, not quarters.
        // Fired once per session so a visitor toggling the buttons is not counted twice.
        try {
          if (!sessionStorage.getItem("tlnt_role_sent_" + role) && window.gtag) {
            sessionStorage.setItem("tlnt_role_sent_" + role, "1");
            gtag("event", "conversion", {
              send_to: role === "employer"
                ? "AW-18241263216/HQq8CLi59NQcEPCsjvpD"
                : "AW-18241263216/aD2aCLu59NQcEPCsjvpD"
            });
          }
        } catch (e) {}
        // Same signal for Meta: without it the pixel only sees clicks, and Meta will
        // happily optimise towards job seekers because they are cheaper and far more numerous.
        try {
          if (!sessionStorage.getItem("tlnt_role_fb_" + role) && window.fbq) {
            sessionStorage.setItem("tlnt_role_fb_" + role, "1");
            fbq("trackCustom", role === "employer" ? "RoleEmployer" : "RoleCandidate");
          }
        } catch (e) {}
        hint.style.display = "none";
        for (var j = 0; j < buttons.length; j++) {
          var on = buttons[j] === this;
          buttons[j].style.borderColor = on ? "#986e35" : "#e6dccc";
          buttons[j].style.background = on ? "#986e35" : "#fdfbf7";
          buttons[j].style.color = on ? "#fff" : "#6b6155";
        }
        if (role === "candidate") showCandidateBlock(form);
      });
    }
  }

  function showCandidateBlock(form) {
    if (form.parentNode.querySelector("[data-tlnt-candidate]")) return;
    var box = document.createElement("div");
    box.setAttribute("data-tlnt-candidate", "1");
    box.style.cssText = "background:#fdfbf7;border:1.5px solid #e6dccc;border-radius:16px;padding:22px;text-align:left";
    box.innerHTML =
      '<div style="font-family:\'Cormorant Garamond\',serif;font-size:24px;color:#3f3a33;margin-bottom:8px">' + ROLE_T.title + '</div>' +
      '<p style="font-size:15px;color:#6b6155;line-height:1.6;margin:0 0 18px">' + ROLE_T.text + '</p>' +
      '<a href="' + ROLE_T.href + '" style="display:inline-block;background:#986e35;color:#fff;font-weight:700;font-size:15px;' +
      'padding:13px 24px;border-radius:100px;text-decoration:none">' + ROLE_T.cta + '</a>' +
      '<button type="button" data-role-back style="display:block;margin-top:14px;background:none;border:none;padding:0;' +
      'font-family:inherit;font-size:13.5px;color:#7a7266;text-decoration:underline;cursor:pointer">' + ROLE_T.back + '</button>';
    form.style.display = "none";
    form.parentNode.insertBefore(box, form.nextSibling);
    box.querySelector("[data-role-back]").addEventListener("click", function () {
      box.parentNode.removeChild(box);
      form.style.display = "";
      var employer = form.querySelector('button[data-role="employer"]');
      if (employer) employer.click();
    });
  }

  try {
    if (!IS_CANDIDATE_PAGE) {
      var leadForms = document.querySelectorAll("form");
      for (var fi = 0; fi < leadForms.length; fi++) {
        var f = leadForms[fi];
        if (f.querySelector("[name=fpos], [name=lpos]")) addRoleGate(f);
      }
    }
  } catch (e) {}

  function track(ch) {
    try {
      var key = "tlnt_clk_" + ch + "_" + location.pathname;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      var payload = JSON.stringify({ type: "click", channel: ch, page: location.pathname, from: SRC, gclid: GCLID });
      navigator.sendBeacon(WORKER, new Blob([payload], { type: "text/plain" }));
      if (IS_CANDIDATE_PAGE) return;
      // visitor already identified as a job seeker in the role gate - keep the beacon
      // (we still want the contact) but never report it to the ad platforms as a lead
      try { if (sessionStorage.getItem("tlnt_role_sel") === "candidate") return; } catch (e) {}
      try { if (window.fbq) fbq("track", "Lead", { content_name: ch }); } catch (e) {}
      try { if (window.gtag) gtag("event", "conversion", { send_to: "AW-18241263216/suk6CJf-ksgcEPCsjvpD" }); } catch (e) {}
    } catch (e) {}
  }
  // fire Lead on lead-form submit too - with Enhanced Conversions (hashed phone/email)
  document.addEventListener("submit", function (e) {
    if (IS_CANDIDATE_PAGE) return; // job-seeker forms are not employer leads

    // qualification gate - runs in capture phase, so it can stop the form's own submit handler.
    // Any failure here must fall through to the normal submit rather than block a real lead.
    try {
      var gated = e && e.target && e.target.querySelector && e.target.querySelector("[name=tlnt_role]");
      if (gated) {
        var role = roleValue(e.target);
        if (!role) {
          e.preventDefault(); e.stopPropagation();
          var h = e.target.querySelector("[data-role-hint]");
          if (h) { h.textContent = ROLE_T.hint; h.style.display = "block"; }
          return;
        }
        if (role === "candidate") {
          e.preventDefault(); e.stopPropagation();
          showCandidateBlock(e.target);
          return; // job seeker: no employer lead, no ad conversion
        }
      }
    } catch (err) {}
    // Enhanced Conversions: hand the Google tag the user-provided contact so it can hash & match
    try {
      var form = e && e.target;
      if (form && form.querySelector && window.gtag) {
        var pick = function (sel) { var el = form.querySelector(sel); return el ? (el.value || "").trim() : ""; };
        var contact = pick("[name=fcontact]") || pick("[name=lcontact]") || pick("[name*=contact]") || pick("input[type=tel]") || "";
        var ud = {};
        if (contact.indexOf("@") > -1) {
          ud.email = contact.toLowerCase();
        } else {
          var d = contact.replace(/\D/g, ""), ph = "";
          if (d.length === 9 && d[0] === "5") ph = "+971" + d;                       // 5XXXXXXXX
          else if (d.length === 10 && d.slice(0, 2) === "05") ph = "+971" + d.slice(1); // 05XXXXXXXX
          else if (d.length === 12 && d.slice(0, 3) === "971") ph = "+" + d;          // 9715XXXXXXXX
          else if (contact.charAt(0) === "+" && d) ph = "+" + d;                       // already E.164
          if (ph) ud.phone_number = ph;
        }
        if (ud.email || ud.phone_number) gtag("set", "user_data", ud);
      }
    } catch (e) {}
    try { if (window.fbq) fbq("track", "Lead", { content_name: "form" }); } catch (e) {}
    try { if (window.gtag) gtag("event", "conversion", { send_to: "AW-18241263216/suk6CJf-ksgcEPCsjvpD" }); } catch (e) {}
    try { if (window.trackGoal) window.trackGoal("lead"); } catch (e) {}   // Metrika/GA4 goal, only for real employer leads
  }, true);
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var h = a.getAttribute("href") || "";
      if (h.indexOf("wa.me") > -1 || h.indexOf("api.whatsapp") > -1) {
        if (!RU_READER) {
          try {
            var u = new URL(a.href);
            if (/[Ѐ-ӿ]/.test(u.searchParams.get("text") || "")) {
              u.searchParams.set("text", "Hello! ");
              a.href = u.toString();
            }
          } catch (er) {}
        }
        try {   // the source rides in the prefilled text, so the chat in MOST shows where the client came from
          if (SRC && SRC !== "direct") {
            var wu = new URL(a.href), wt = wu.searchParams.get("text") || "";
            if (wt.indexOf("(ref:") < 0) { wu.searchParams.set("text", wt + " (ref: " + SRC + " " + LAND + ")"); a.href = wu.toString(); }
          }
        } catch (er) {}
        track("whatsapp");
      }
      else if (h.indexOf("t.me") > -1 || h.indexOf("telegram.me") > -1) track("telegram");
      else if (h.indexOf("instagram.com") > -1) track("instagram");
      else if (h.indexOf("linkedin.com") > -1) track("linkedin");
      else if (h.indexOf("facebook.com") > -1) track("facebook");
    },
    true
  );

  // ---- brand lockup in the header: "TLNT.ae" + what we do ----
  // A first-time visitor should read who we are from the logo alone, so the bare
  // "TLNT" in every page header becomes "TLNT.ae | Talent Search UAE", as in all our profiles.
  try {
    var lg = document.querySelector("nav .logo, header .logo, a.logo, nav a[href='#top']");
    if (lg && !lg.querySelector(".tlnt-ae") && /^\s*TLNT\.?\s*$/.test(lg.textContent)) {
      var brCss =
        ".tlnt-ae{font-size:.66em;letter-spacing:.02em;margin-left:-.3em}" +
        ".tlnt-ae i{font-style:normal;color:#c8a878}" +
        ".tlnt-tag{display:inline-block;margin-left:14px;vertical-align:middle;font:600 11px/1.2 'Nunito Sans',sans-serif;" +
        "letter-spacing:.16em;text-transform:uppercase;color:#7a7266;white-space:nowrap}" +
        "@media(max-width:640px){.tlnt-tag{display:block;margin:2px 0 0;max-width:100px;white-space:normal;" +
        "font-size:8.5px;line-height:1.25;letter-spacing:.06em}.tlnt-lockup{letter-spacing:.1em!important}.tlnt-ae{font-size:.6em}}" +
        "@media(max-width:360px){.tlnt-lockup{letter-spacing:.05em!important}.tlnt-tag{max-width:86px}}";
      var bs = document.createElement("style");
      bs.textContent = brCss;
      document.head.appendChild(bs);
      lg.classList.add("tlnt-lockup");
      var word = lg.querySelector("b") && lg.querySelector("b").textContent.trim() === "TLNT" ? lg.querySelector("b") : null;
      var ae = '<span class="tlnt-ae"><i>.</i>ae</span>';
      if (word) word.insertAdjacentHTML("afterend", ae);
      else lg.innerHTML = "TLNT" + ae;
      var tag = document.createElement("span");
      tag.className = "tlnt-tag";
      tag.textContent = "Talent Search UAE"; // the brand line is English on every page, as in all our profiles
      // the home page had its own "Дубай · Абу-Даби" label (hidden on phones); the tag replaces it
      var loc = document.querySelector(".tlnt-navloc");
      if (loc) loc.style.display = "none";
      lg.appendChild(tag);
    }
  } catch (e) {}

  // ---- "we're reachable everywhere" strip in the footer ----
  // One place for every channel we actually answer on. Injected here rather than
  // pasted into 24 pages, so adding a channel is a one-line change.
  try {
    var EN = (document.documentElement.getAttribute("lang") || "ru").toLowerCase().indexOf("en") === 0;
    // Brand glyphs, single-path each so they scale cleanly and cost no requests.
    var IC = {
      wa: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12.05 21.785h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884",
      tg: "M21.8 4.3 2.9 11.6c-.9.35-.9.86-.16 1.09l4.84 1.51 1.87 5.72c.23.63.11.88.77.88.51 0 .74-.23 1.02-.51l2.32-2.26 4.83 3.57c.89.49 1.53.24 1.75-.82l3.17-14.93c.32-1.3-.5-1.89-1.51-1.55zM7.9 14.06 18.4 7.44c.52-.32 1-.15.6.2l-8.98 8.1-.35 3.72-1.77-5.4z",
      ig: "M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.8 3.8 0 0 1-1.38-.9 3.8 3.8 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07zM12 6.85A5.15 5.15 0 1 0 17.15 12 5.15 5.15 0 0 0 12 6.85zm0 8.49A3.34 3.34 0 1 1 15.34 12 3.34 3.34 0 0 1 12 15.34zm6.54-8.69a1.2 1.2 0 1 1-1.2-1.2 1.2 1.2 0 0 1 1.2 1.2z",
      li: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.65h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21H9z",
      fb: "M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z",
      ml: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm8 7.2 8-4.8H4l8 4.8zM4 18h16V9.1l-8 4.8-8-4.8V18z",
      gm: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z",
      ph: "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.2.4 2.4.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"
    };
    var CHANNELS = [
      { t: "WhatsApp",         h: WA_URL,  i: "wa", c: "#25D366" },
      { t: "Telegram",         h: TG_URL,  i: "tg", c: "#229ED9" },
      { t: "Instagram",        h: "https://www.instagram.com/tlnt.ae/", i: "ig", c: "#E1306C" },
      { t: "LinkedIn",         h: "https://www.linkedin.com/company/talent4match", i: "li", c: "#0A66C2" },
      { t: "Facebook",         h: "https://www.facebook.com/profile.php?id=61592691063350", i: "fb", c: "#1877F2" },
      { t: EN ? "Google Maps" : "Google Карты", h: "https://maps.google.com/?cid=10712360622712653937", i: "gm", c: "#EA4335" },
      { t: "cv@tlnt.ae",       h: "mailto:cv@tlnt.ae",   i: "ml", c: "#986e35" },
      { t: "+971 50 985 1420", h: "tel:+971509851420",   i: "ph", c: "#986e35" }
    ];

    var soCss =
      ".tlnt-so{max-width:1240px;margin:0 auto;padding:30px 22px 6px;text-align:center}" +
      ".tlnt-so-t{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#a79e90;margin-bottom:18px}" +
      ".tlnt-so-l{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 18px}" +
      ".tlnt-so-l a{display:flex;flex-direction:column;align-items:center;gap:7px;width:76px;" +
      "text-decoration:none;color:#8a8175;font-size:12px;font-weight:600;line-height:1.25;word-break:break-word}" +
      ".tlnt-so-i{width:46px;height:46px;border-radius:15px;background:#fdfbf7;border:1px solid #e6dccc;" +
      "display:flex;align-items:center;justify-content:center;transition:transform .18s,box-shadow .18s,border-color .18s}" +
      ".tlnt-so-i svg{width:23px;height:23px;display:block}" +
      ".tlnt-so-l a:hover .tlnt-so-i{transform:translateY(-3px);border-color:transparent;box-shadow:0 10px 22px rgba(90,70,45,.18)}" +
      ".tlnt-so-l a:hover{color:#4b463f}" +
      "@media(max-width:420px){.tlnt-so-l{gap:12px}.tlnt-so-l a{width:64px;font-size:11px}" +
      ".tlnt-so-i{width:42px;height:42px;border-radius:13px}}";
    var ss = document.createElement("style");
    ss.textContent = soCss;
    document.head.appendChild(ss);

    var foots = document.querySelectorAll("footer");
    var foot = foots.length ? foots[foots.length - 1] : null;
    if (foot && !document.querySelector(".tlnt-so")) {
      var box = document.createElement("div");
      box.className = "tlnt-so";
      var html = '<div class="tlnt-so-t">' +
        (EN ? "Reach us wherever you like" : "Мы на связи там, где удобно вам") +
        '</div><div class="tlnt-so-l">';
      for (var i = 0; i < CHANNELS.length; i++) {
        var c = CHANNELS[i];
        var ext = c.h.indexOf("http") === 0 ? ' target="_blank" rel="noopener"' : "";
        html += '<a href="' + c.h + '"' + ext + ' aria-label="' + c.t + '">' +
          '<span class="tlnt-so-i"><svg viewBox="0 0 24 24" fill="' + c.c + '" aria-hidden="true">' +
          '<path d="' + IC[c.i] + '"/></svg></span><span>' + c.t + "</span></a>";
      }
      box.innerHTML = html + "</div>";
      foot.parentNode.insertBefore(box, foot);
    }
  } catch (e) {}

  // ---- scroll-reveal animations + smooth anchor scroll (progressive, respects reduced-motion) ----
  try {
    var animCss =
      ".tlnt-reveal{opacity:0;transform:translateY(22px);transition:opacity .75s cubic-bezier(.2,.65,.2,1),transform .75s cubic-bezier(.2,.65,.2,1)}" +
      ".tlnt-reveal.tlnt-in{opacity:1;transform:none}" +
      "@media(prefers-reduced-motion:reduce){.tlnt-reveal{opacity:1!important;transform:none!important;transition:none!important}}";
    var as = document.createElement("style");
    as.textContent = animCss;
    document.head.appendChild(as);

    if ("IntersectionObserver" in window &&
        !(window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches)) {
      var vh = window.innerHeight || 800;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("tlnt-in"); io.unobserve(en.target); }
        });
      }, { threshold: 0.06, rootMargin: "0px 0px -48px 0px" });
      var nodes = document.querySelectorAll("section, article, footer");
      Array.prototype.forEach.call(nodes, function (el) {
        var r = el.getBoundingClientRect();
        // leave above-the-fold content visible immediately (no flash), animate the rest on scroll
        if (r.top < vh * 0.88) return;
        el.classList.add("tlnt-reveal");
        io.observe(el);
      });
    }
  } catch (e) {}
})();

/* site menu link */
(function () {
  try {
    var menu = document.getElementById("sitenav"); if (!menu) return;
    var nav = document.querySelector("nav"); if (!nav || nav.id === "sitenav") return;
    var box = nav.querySelector(".navr") || nav.querySelector(".in") || nav.querySelector(".wrap") || nav;
    var en = /^\/en(\/|$)/.test(location.pathname);
    var a = document.createElement("a");
    a.href = "#sitenav"; a.textContent = en ? "Menu" : "Меню";
    a.style.cssText = "margin-left:10px;font-size:13px;font-weight:700;color:#986e35;border:1px solid #e6dccc;border-radius:100px;padding:4px 12px;text-decoration:none;white-space:nowrap";
    box.appendChild(a);
  } catch (e) {}
})();
