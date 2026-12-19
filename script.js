/* ============================================================
   STARK INDUSTRIES TERMINAL — script.js
   Plain JavaScript, no build step, no APIs, no accounts.
   Search "EDIT ME" for the spots you'll most likely personalize.
   ============================================================ */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- sound engine (synthesized, no audio files) ---------- */
  let audioCtx = null;
  let muted = false;
  function beep(freq = 440, dur = 0.08, type = "sine", vol = 0.05) {
    if (muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.stop(audioCtx.currentTime + dur);
    } catch (e) { /* audio unavailable, fail silently */ }
  }
  const sfx = {
    tick: () => beep(900, 0.03, "square", 0.03),
    open: () => beep(300, 0.14, "sawtooth", 0.045),
    confirm: () => beep(560, 0.12, "sine", 0.06),
    notify: () => beep(720, 0.08, "triangle", 0.045),
    accept: () => { beep(440, 0.1); setTimeout(() => beep(660, 0.14), 90); setTimeout(() => beep(880, 0.2), 180); },
    decline: () => beep(180, 0.2, "triangle", 0.05),
  };

  /* ---------- JARVIS voice (SpeechSynthesis, with text fallback) ---------- */
  const caption = document.getElementById("jarvisCaption");
  let speechUnlocked = false;
  let jarvisVoice = null;

  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    jarvisVoice =
      voices.find(v => /male|daniel|david|alex/i.test(v.name) && /en/i.test(v.lang)) ||
      voices.find(v => /en/i.test(v.lang)) ||
      voices[0] || null;
  }
  if ("speechSynthesis" in window) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }
  // iOS Safari requires a user gesture before any audio (speech or WebAudio) can play.
  function unlockSpeechOnce() {
    if (speechUnlocked) return;
    speechUnlocked = true;
    if ("speechSynthesis" in window) {
      const warm = new SpeechSynthesisUtterance(" ");
      warm.volume = 0;
      window.speechSynthesis.speak(warm);
    }
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    document.removeEventListener("touchend", unlockSpeechOnce);
    document.removeEventListener("click", unlockSpeechOnce);
  }
  document.addEventListener("touchend", unlockSpeechOnce, { once: true });
  document.addEventListener("click", unlockSpeechOnce, { once: true });

  let captionTimer = null;
  function sayJarvis(text, { duration = 3400 } = {}) {
    // Always show the line as text (works even if speech is unavailable or muted).
    caption.textContent = text;
    caption.classList.add("show");
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => caption.classList.remove("show"), duration);

    if (muted) return;
    if ("speechSynthesis" in window && speechUnlocked) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        if (jarvisVoice) utter.voice = jarvisVoice;
        utter.rate = 0.98;
        utter.pitch = 0.9;
        window.speechSynthesis.speak(utter);
      } catch (e) { /* speech failed, caption text already shown */ }
    }
  }

  const muteBtn = document.getElementById("muteBtn");
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇" : "🔊";
    if (muted && "speechSynthesis" in window) window.speechSynthesis.cancel();
  });

  document.getElementById("voiceTestBtn").addEventListener("click", () => {
    unlockSpeechOnce();
    sayJarvis("Voice systems are functioning within normal parameters.");
  });

  /* ---------- notifications ---------- */
  const notifyStack = document.getElementById("notifyStack");
  function notify(text) {
    sfx.notify();
    const el = document.createElement("div");
    el.className = "notify";
    el.textContent = text;
    notifyStack.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  /* ---------- screen manager ---------- */
  const screens = Array.from(document.querySelectorAll(".screen"));
  function goTo(name) {
    const current = screens.find(s => s.classList.contains("active"));
    const next = screens.find(s => s.dataset.screen === name);
    if (!next || next === current) return;
    if (current) current.classList.remove("active", "entering");
    next.classList.add("active", "entering");
    window.scrollTo(0, 0);
  }
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => { sfx.tick(); goTo("desktop"); });
  });

  /* ---------- typed-line helper ---------- */
  function typeLines(container, lines, { delay = 500, onDone } = {}) {
    container.innerHTML = "";
    let i = 0;
    function next() {
      if (i >= lines.length) { if (onDone) onDone(); return; }
      const p = document.createElement("div");
      p.className = "line";
      p.textContent = lines[i];
      container.appendChild(p);
      sfx.tick();
      i++;
      setTimeout(next, reduceMotion ? 30 : delay);
    }
    next();
  }

  /* =========================================================
     BOOT SEQUENCE
     ========================================================= */
  const bootLog = document.getElementById("bootLog");
  let bootDone = false;
  function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    buildSysinfo();
    goTo("desktop");
  }
  typeLines(bootLog, [
    "> initializing operating system...",
    "> connecting to Stark Industries network...",
    "> loading artificial intelligence...",
    "> J.A.R.V.I.S. online.",
  ], {
    delay: 700,
    onDone: () => {
      sayJarvis("Good evening. Welcome to Mr. Stark's personal terminal.");
      setTimeout(finishBoot, reduceMotion ? 200 : 1600);
    }
  });
  document.getElementById("skipBtn").addEventListener("click", () => {
    unlockSpeechOnce();
    finishBoot();
  });

  /* ---------- clock ---------- */
  const clockEl = document.getElementById("clock");
  function tickClock() {
    clockEl.textContent = new Date().toLocaleTimeString([], { hour12: false });
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ---------- sysinfo strip ---------- */
  function buildSysinfo() {
    const items = [
      { label: "SYSTEM STATUS", value: "OPERATIONAL", ok: true },
      { label: "SECURITY LEVEL", value: "ALPHA PRIORITY", ok: false },
      { label: "NETWORK", value: "SECURE LINK ACTIVE", ok: true },
      { label: "A.I. STATUS", value: "J.A.R.V.I.S. ONLINE", ok: true },
    ];
    const strip = document.getElementById("sysinfoStrip");
    strip.innerHTML = items.map(it => `
      <div class="sysinfo-item">
        <div class="label">${it.label}</div>
        <div class="value ${it.ok ? "ok" : ""}">${it.value}</div>
      </div>
    `).join("");
  }

  /* ---------- app tile navigation ---------- */
  document.getElementById("appGrid").querySelectorAll(".app-tile").forEach(tile => {
    tile.addEventListener("click", () => {
      sfx.open();
      const target = tile.dataset.open;
      if (target === "avengers") renderAvengersList();
      if (target === "quiz") startQuiz();
      if (target === "archives") renderArchivesList();
      if (target === "terminal") { /* just open, log already seeded below */ }
      goTo(target);
    });
  });

  /* =========================================================
     AVENGERS DATABASE
     ========================================================= */
  // EDIT ME: edit bios, stats or add/remove teammates here.
  const AVENGERS = [
    { id: "stark", glyph: "⚛", name: "Tony Stark", role: "Iron Man",
      stats: { "Status": "Active", "Specialty": "Engineering, tactical armor", "Clearance": "Omega" },
      bio: "Founder of Stark Industries. Built a suit of armor in a cave, then kept building better ones. Allergic to taking the simple path." },
    { id: "rogers", glyph: "★", name: "Steve Rogers", role: "Captain America",
      stats: { "Status": "Active", "Specialty": "Close combat, leadership", "Clearance": "Omega" },
      bio: "Super-soldier serum recipient. Will absolutely lecture you about doing the right thing, and will absolutely be correct." },
    { id: "thor", glyph: "⚡", name: "Thor Odinson", role: "God of Thunder",
      stats: { "Status": "Active", "Specialty": "Weather manipulation, hitting things very hard", "Clearance": "Asgardian" },
      bio: "Prince of Asgard. Owns a hammer with opinions about who can lift it. Enthusiastic about Earth customs, mostly food." },
    { id: "romanoff", glyph: "◆", name: "Natasha Romanoff", role: "Black Widow",
      stats: { "Status": "Active", "Specialty": "Espionage, infiltration", "Clearance": "Omega" },
      bio: "Former Red Room operative. Always has an exit plan, usually three of them, usually better than yours." },
    { id: "banner", glyph: "☢", name: "Bruce Banner", role: "Hulk",
      stats: { "Status": "Active", "Specialty": "Gamma radiation research, controlled anger", "Clearance": "Omega" },
      bio: "Brilliant physicist with an understandably complicated relationship with his own stress levels." },
    { id: "barton", glyph: "➹", name: "Clint Barton", role: "Hawkeye",
      stats: { "Status": "Active", "Specialty": "Precision marksmanship", "Clearance": "Alpha" },
      bio: "Never misses. Also somehow always the last one told about major plot developments. Has a farm. It's complicated." },
    { id: "parker", glyph: "✦", name: "Peter Parker", role: "Spider-Man",
      stats: { "Status": "Active, in training", "Specialty": "Agility, web fluid chemistry, homework avoidance", "Clearance": "Beta" },
      bio: "Youngest recruit. Earnest to a fault. Will panic at exactly the wrong moment and somehow still save the day." },
  ];
  const seenAvengers = new Set();
  let hiddenFileUnlocked = false;

  function renderAvengersList() {
    const wrap = document.getElementById("avengersList");
    wrap.innerHTML = AVENGERS.map(a => `
      <button class="avenger-card ${seenAvengers.has(a.id) ? "seen" : ""}" data-id="${a.id}">
        <span class="glyph">${a.glyph}</span>
        <span>
          <span class="name" style="display:block;">${a.name}</span>
          <span class="role">${a.role}</span>
        </span>
      </button>
    `).join("");
    wrap.querySelectorAll(".avenger-card").forEach(card => {
      card.addEventListener("click", () => {
        sfx.tick();
        openProfile(card.dataset.id);
      });
    });
  }

  function openProfile(id) {
    const a = AVENGERS.find(x => x.id === id);
    if (!a) return;
    seenAvengers.add(id);
    document.getElementById("profileHeading").textContent = a.name.toUpperCase();
    const statsHtml = Object.entries(a.stats).map(([k, v]) => `
      <div><dt>${k}</dt><dd>${v}</dd></div>
    `).join("");
    document.getElementById("profileBody").innerHTML = `
      <div class="profile-glyph">${a.glyph}</div>
      <dl class="profile-stats">${statsHtml}</dl>
      <p class="profile-bio">${a.bio}</p>
    `;
    goTo("profile");
    checkHiddenFileUnlock();
  }
  document.getElementById("profileBack").addEventListener("click", () => {
    sfx.tick();
    renderAvengersList();
    goTo("avengers");
  });

  function checkHiddenFileUnlock() {
    if (hiddenFileUnlocked) return;
    if (seenAvengers.size >= AVENGERS.length) {
      hiddenFileUnlocked = true;
      setTimeout(() => {
        notify("New file detected in Personal Archives.");
        sayJarvis("Sir, a new file has appeared in your personal archives.");
      }, 600);
    }
  }

  /* =========================================================
     QUIZ
     ========================================================= */
  // EDIT ME: add, remove, or reword questions freely.
  const QUIZ = [
    { q: "What metal keeps Tony Stark's chest injury in check before the arc reactor upgrade?",
      opts: ["Palladium", "Vibranium", "Adamantium"], correct: 0 },
    { q: "What is Captain America's shield primarily made of?",
      opts: ["Steel", "Vibranium alloy", "Titanium"], correct: 1 },
    { q: "What is the name of Thor's hammer?",
      opts: ["Stormbreaker", "Gungnir", "Mjolnir"], correct: 2 },
    { q: "Which Infinity Stone is hidden inside the Tesseract?",
      opts: ["Power Stone", "Space Stone", "Reality Stone"], correct: 1 },
    { q: "Loki is the adopted brother of which Avenger's ally?",
      opts: ["Thor", "Steve Rogers", "Bruce Banner"], correct: 0 },
    { q: "What does S.H.I.E.L.D. stand for, in part?",
      opts: ["Strategic Homeland Intervention, Enforcement and Logistics Division", "Special Heroes International Elite League Division", "Secret Heroic Intelligence and Espionage League Division"], correct: 0 },
  ];
  let quizIndex = 0;
  let quizScore = 0;
  const quizStage = document.getElementById("quizStage");
  const quizFill = document.getElementById("quizFill");

  function startQuiz() {
    quizIndex = 0;
    quizScore = 0;
    renderQuizQuestion();
  }
  function renderQuizQuestion() {
    quizFill.style.width = `${(quizIndex / QUIZ.length) * 100}%`;
    const item = QUIZ[quizIndex];
    quizStage.innerHTML = "";
    const qEl = document.createElement("p");
    qEl.className = "quiz-q";
    qEl.textContent = `Q${quizIndex + 1}. ${item.q}`;
    quizStage.appendChild(qEl);
    const optsWrap = document.createElement("div");
    optsWrap.className = "quiz-opts";
    item.opts.forEach((text, i) => {
      const b = document.createElement("button");
      b.className = "opt-btn";
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", () => {
        Array.from(optsWrap.children).forEach(c => c.disabled = true);
        if (i === item.correct) {
          b.classList.add("correct");
          quizScore++;
          sfx.confirm();
        } else {
          b.classList.add("wrong");
          optsWrap.children[item.correct].classList.add("correct");
          beep(180, 0.2, "triangle", 0.05);
        }
        setTimeout(() => {
          quizIndex++;
          if (quizIndex < QUIZ.length) renderQuizQuestion();
          else finishQuiz();
        }, 700);
      });
      optsWrap.appendChild(b);
    });
    quizStage.appendChild(optsWrap);
  }
  function finishQuiz() {
    quizFill.style.width = "100%";
    const pct = Math.round((quizScore / QUIZ.length) * 100);
    let verdict = "Initiate-level clearance recommended.";
    if (pct === 100) verdict = "Full marks. The Director has been notified.";
    else if (pct >= 70) verdict = "Impressive. Field-ready.";
    else if (pct >= 40) verdict = "Respectable. A little more file review wouldn't hurt.";
    quizStage.innerHTML = `
      <div class="quiz-result">
        <div class="score">${quizScore} / ${QUIZ.length}</div>
        <p>${verdict}</p>
      </div>
    `;
    sfx.confirm();
  }

  /* =========================================================
     PERSONAL ARCHIVES
     ========================================================= */
  // EDIT ME: edit the archive documents' text here.
  const DOCS = [
    { id: "memo1", name: "MEMO_R&D_Q3.txt", meta: "Internal memo",
      body: "Reminder: the prototype repulsor housing is NOT a coaster. Please stop using it as one. — Facilities" },
    { id: "memo2", name: "SECURITY_LOG_0417.txt", meta: "Security log",
      body: "0417: Unauthorized access attempt detected. Source: J.A.R.V.I.S., testing own security protocols again. No action required." },
    { id: "memo3", name: "SUIT_NOTES.txt", meta: "Engineering notes",
      body: "Mark LXII repulsor calibration holding steady. Paint job: still red and gold. Some things don't need fixing." },
    { id: "memo4", name: "PERSONNEL_FUN_FACTS.txt", meta: "HR document, allegedly",
      body: "Did you know Dr. Banner prefers tea to coffee? Did you know nobody asked? — Anonymous" },
  ];
  function renderArchivesList() {
    const wrap = document.getElementById("archivesList");
    const docs = [...DOCS];
    if (hiddenFileUnlocked) {
      docs.push({ id: "subject_unknown", name: "SUBJECT_UNKNOWN.enc", meta: "Classified — access granted", hidden: true });
    }
    wrap.innerHTML = docs.map(d => `
      <button class="doc-card ${d.hidden ? "hidden-unlocked" : ""}" data-id="${d.id}">
        <span>
          <span class="name" style="display:block;">${d.name}</span>
          <span class="meta">${d.meta}</span>
        </span>
      </button>
    `).join("");
    wrap.querySelectorAll(".doc-card").forEach(card => {
      card.addEventListener("click", () => {
        sfx.tick();
        if (card.dataset.id === "subject_unknown") openSecretFile();
        else openDoc(card.dataset.id);
      });
    });
  }
  function openDoc(id) {
    const d = DOCS.find(x => x.id === id);
    if (!d) return;
    document.getElementById("docHeading").textContent = d.name;
    document.getElementById("docBody").innerHTML = `<p class="doc-body-text">${d.body}</p>`;
    goTo("doc");
  }
  document.getElementById("docBack").addEventListener("click", () => {
    sfx.tick();
    renderArchivesList();
    goTo("archives");
  });

  function openSecretFile() {
    document.getElementById("docHeading").textContent = "SUBJECT_UNKNOWN.enc";
    const body = document.getElementById("docBody");
    body.innerHTML = `<div class="doc-body-text" id="secretLines"></div>`;
    goTo("doc");
    const lines = [
      "Sir, I have detected an unusual amount of interest in this person.",
      "Analyzing available information...",
      "After reviewing the available data, I have reached a rather interesting conclusion.",
      "Mr. Stark appears to be interested in her.",
    ];
    const container = document.getElementById("secretLines");
    typeLines(container, lines, {
      delay: 1500,
      onDone: () => {
        sayJarvis("Mr. Stark appears to be interested in her.", { duration: 4000 });
        setTimeout(() => { goTo("mission"); runMission(); }, reduceMotion ? 300 : 2200);
      }
    });
  }

  /* =========================================================
     JARVIS TERMINAL
     ========================================================= */
  const terminalLog = document.getElementById("terminalLog");
  const terminalForm = document.getElementById("terminalForm");
  const terminalInput = document.getElementById("terminalInput");

  function logLine(text, who = "jarvis") {
    const p = document.createElement("div");
    p.className = `line ${who === "you" ? "you" : ""}`;
    p.textContent = who === "you" ? `> ${text}` : text;
    terminalLog.appendChild(p);
    terminalLog.scrollTop = terminalLog.scrollHeight;
  }
  logLine("J.A.R.V.I.S. terminal ready. Type \"help\" for a list of commands.");

  function runCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    logLine(raw, "you");
    sfx.tick();
    if (cmd === "help") {
      logLine("Commands: help, status, scan, archives, avengers, quiz, mute, unmute, clear");
    } else if (cmd === "status") {
      logLine("All systems operational. Security level: Alpha priority. No intrusions detected.");
      sayJarvis("All systems operational.");
    } else if (cmd === "scan") {
      logLine("Scanning... scan complete. No anomalies, aside from the usual.");
      sayJarvis("Scan complete.");
    } else if (cmd === "archives") {
      logLine(hiddenFileUnlocked
        ? "Archives contain 5 files, including one recently unlocked classified entry."
        : "Archives contain 4 files. Further files may require additional clearance.");
    } else if (cmd === "avengers") {
      logLine(`Database contains ${AVENGERS.length} active profiles. ${seenAvengers.size} reviewed so far.`);
    } else if (cmd === "quiz") {
      logLine("Launching MCU Knowledge Test.");
      sfx.open();
      startQuiz();
      setTimeout(() => goTo("quiz"), 300);
    } else if (cmd === "mute") {
      muted = true; muteBtn.textContent = "🔇";
      logLine("Audio muted.");
    } else if (cmd === "unmute") {
      muted = false; muteBtn.textContent = "🔊";
      logLine("Audio restored.");
    } else if (cmd === "clear") {
      terminalLog.innerHTML = "";
    } else {
      logLine("Command not recognized. Type \"help\" for available commands.");
    }
  }
  terminalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    unlockSpeechOnce();
    const val = terminalInput.value;
    terminalInput.value = "";
    runCommand(val);
  });

  /* =========================================================
     FINAL MISSION
     ========================================================= */
  const missionBody = document.getElementById("missionBody");

  // EDIT ME: this is the actual invitation and sign-off.
  const INVITE_TEXT = "Ask someone special to have coffee.";
  const SIGNATURE = "— From someone who shares your love of the MCU.";

  function runMission() {
    missionBody.innerHTML = "";
    const lineWrap = document.createElement("div");
    missionBody.appendChild(lineWrap);
    const lines = [
      "STARK INDUSTRIES",
      "NEW MISSION DETECTED",
      "OBJECTIVE:",
    ];
    let i = 0;
    function nextLine() {
      if (i >= lines.length) { showInvite(); return; }
      const p = document.createElement("p");
      p.className = "mission-line";
      p.textContent = lines[i];
      lineWrap.appendChild(p);
      i++;
      setTimeout(nextLine, reduceMotion ? 50 : 850);
    }
    nextLine();
  }
  function showInvite() {
    const box = document.createElement("div");
    box.className = "invite-box";
    box.innerHTML = `
      <p class="invite-text">${INVITE_TEXT}</p>
      <div class="mission-choices">
        <button class="btn btn-primary" id="acceptBtn">ACCEPT MISSION</button>
        <button class="btn btn-decline" id="declineBtn">DECLINE MISSION</button>
      </div>
    `;
    missionBody.appendChild(box);
    document.getElementById("acceptBtn").addEventListener("click", onAccept);
    document.getElementById("declineBtn").addEventListener("click", onDecline);
  }
  function burstEffect() {
    if (reduceMotion) return;
    const wrap = document.createElement("div");
    wrap.className = "pulse-burst";
    for (let i = 0; i < 28; i++) {
      const s = document.createElement("span");
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 160;
      s.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      s.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      s.style.animationDelay = `${Math.random() * 0.15}s`;
      wrap.appendChild(s);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1400);
  }
  function onAccept() {
    sfx.accept();
    burstEffect();
    sayJarvis("Mission accepted. I'll clear Mr. Stark's calendar.", { duration: 4000 });
    renderMissionResult("MISSION STATUS: ACCEPTED",
      "Confirmed. Calendar cleared, reservations are the normal kind of problem now — made in person, not by an AI.",
      true);
  }
  function onDecline() {
    sfx.decline();
    sayJarvis("Understood. No further action required.");
    renderMissionResult("MISSION STATUS: STOOD DOWN",
      "Noted and respected, no debrief required. The file's quietly closed, no penalty attached. Thanks for exploring the terminal either way.",
      false);
  }
  function renderMissionResult(title, body, celebratory) {
    missionBody.innerHTML = `
      <div class="result-wrap">
        <h3 class="result-title">${title}</h3>
        <p>${body}</p>
        ${celebratory ? `<p>Some missions are worth taking a chance on.</p>` : ``}
        <p class="signature">${SIGNATURE}</p>
      </div>
    `;
  }

})();
