// DuDu Badminton site: the follow-along player, the share buttons and the phone's App Store bar.
// No libraries, no storage and no requests: nothing here sends anything anywhere.
(() => {
  "use strict";

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const lang = document.documentElement.lang;

  // ---- Player ----------------------------------------------------------------------------------
  // Every element with [data-move] inside the list named by data-moves is one step. The list stays
  // the only copy of the routine, so the page and the player can't disagree.

  const GAP = 4; // seconds to get into the next move

  function setUpPlayer(root) {
    const steps = [...document.querySelectorAll(`${root.dataset.moves} [data-move]`)].map((el) => ({
      el,
      id: el.dataset.move,
      seconds: Number(el.dataset.seconds),
      sides: Number(el.dataset.sides || 1),
      name: el.dataset.name,
      cue: el.dataset.cue,
    }));
    const text = root.dataset;
    const $ = (selector) => root.querySelector(selector);
    const main = $(".main");
    const sound = $(".sound");
    const done = $(".ring .done");
    const art = $(".ring img");
    const artStill = $(".ring source");
    const base = art.getAttribute("src").replace(/[^/]+$/, "");

    let index = 0;
    let phase = "move"; // or "gap": the few seconds before a move
    let state = "idle";
    let endsAt = 0;
    let left = steps[0].seconds; // seconds left in this phase while it isn't running
    let lastWhole = null;
    let side = 1;
    let timer = null;
    let audio = null;
    let wakeLock = null;

    const step = () => steps[index];
    const length = () => (phase === "gap" ? GAP : step().seconds * step().sides);
    const soundOn = () => sound.getAttribute("aria-pressed") === "true";

    function beep(frequency, duration = 0.09) {
      if (!audio || !soundOn()) return;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.18, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + duration);
    }

    // Only voices that run on the device, and only in the page's own language.
    function say(words) {
      $(".live").textContent = words;
      if (!soundOn() || !("speechSynthesis" in window)) return;
      const voice = speechSynthesis.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(lang));
      if (!voice) return;
      speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(words);
      speech.voice = voice;
      speech.lang = voice.lang;
      speechSynthesis.speak(speech);
    }

    async function keepAwake(on) {
      try {
        if (on && !wakeLock) wakeLock = await navigator.wakeLock?.request("screen");
        if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
      } catch { wakeLock = null; }
    }

    function draw() {
      const remaining = state === "running" ? Math.max(0, (endsAt - Date.now()) / 1000) : left;
      const whole = Math.ceil(remaining);
      const progress = state === "done" ? 1 : phase === "gap" ? 0 : 1 - remaining / length();
      $(".clock").textContent = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
      done.style.strokeDashoffset = 1 - progress;
      done.classList.toggle("zero", progress <= 0);

      if (state === "running" && whole !== lastWhole) {
        if (whole > 0 && whole <= 3) beep(660);
        lastWhole = whole;
      }
      if (state === "running" && phase === "move" && step().sides === 2 && side === 1 && remaining <= step().seconds) {
        side = 2;
        beep(880, 0.2);
        say(text.switch);
        $(".cue").textContent = text.switch;
      }
    }

    function show() {
      const { id, name, cue } = step();
      const src = reducedMotion.matches ? `${base}${id}-still.webp` : `${base}${id}.webp`;
      if (art.getAttribute("src") !== src) {
        artStill.srcset = `${base}${id}-still.webp`;
        art.src = src;
      }
      $(".name").textContent = phase === "gap" ? `${text.next} ${name}` : name;
      $(".cue").textContent = cue;
      steps.forEach(({ el }, i) => {
        el.classList.toggle("now", i === index && state !== "idle" && state !== "done");
        el.classList.toggle("past", i < index || state === "done");
      });
      root.dataset.state = state;
      main.textContent = { idle: text.start, running: text.pause, paused: text.resume, done: text.again }[state];
      $(".after").hidden = state !== "done";
      draw();
    }

    function enter(newPhase) {
      phase = newPhase;
      side = 1;
      lastWhole = null;
      left = length();
      endsAt = Date.now() + left * 1000;
      if (phase === "gap") {
        say(`${text.next} ${step().name}`);
      } else {
        beep(990, 0.22);
      }
      // Fetch the next drawing while there is time.
      const upcoming = steps[index + 1];
      if (upcoming && !reducedMotion.matches) new Image().src = `${base}${upcoming.id}.webp`;
      show();
    }

    function finish() {
      stopClock();
      state = "done";
      left = 0;
      say(text.finished);
      show();
    }

    function forward() {
      if (phase === "gap") return enter("move");
      if (index === steps.length - 1) return finish();
      index += 1;
      enter("gap");
    }

    function stopClock() {
      clearInterval(timer);
      timer = null;
      keepAwake(false);
    }

    function run() {
      state = "running";
      endsAt = Date.now() + left * 1000;
      timer = setInterval(() => {
        // Read from the clock rather than counted in ticks, so a slow or throttled tab keeps time.
        if (Date.now() >= endsAt) forward();
        else draw();
      }, 100);
      keepAwake(true);
      show();
    }

    main.addEventListener("click", () => {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      if (state === "running") {
        left = Math.max(0, (endsAt - Date.now()) / 1000);
        stopClock();
        state = "paused";
        show();
        return;
      }
      if (state === "idle" || state === "done") {
        index = 0;
        phase = "gap";
        left = GAP;
        side = 1;
        say(`${text.next} ${step().name}`);
      }
      run();
    });

    $(".skip-move").addEventListener("click", () => {
      if (state === "paused") run();
      if (phase === "gap") phase = "move";
      forward();
    });

    sound.addEventListener("click", () => {
      const on = !soundOn();
      sound.setAttribute("aria-pressed", String(on));
      if (!on && "speechSynthesis" in window) speechSynthesis.cancel();
    });

    document.addEventListener("visibilitychange", () => {
      // The browser drops the wake lock whenever the page is hidden.
      if (document.visibilityState === "visible" && state === "running") { wakeLock = null; keepAwake(true); }
    });

    // Some browsers load their voices only once asked.
    if ("speechSynthesis" in window) speechSynthesis.getVoices();
    show();
  }

  document.querySelectorAll("[data-moves]").forEach(setUpPlayer);

  // ---- Share -----------------------------------------------------------------------------------

  document.querySelectorAll("[data-share]").forEach((button) => {
    const label = button.textContent;
    button.hidden = false;
    button.addEventListener("click", async () => {
      const url = new URL(button.dataset.share, location.href).href;
      try {
        if (navigator.share) return await navigator.share({ text: button.dataset.text, url });
        await navigator.clipboard.writeText(url);
        button.textContent = button.dataset.copied;
        setTimeout(() => { button.textContent = label; }, 2500);
      } catch (error) {
        if (error.name !== "AbortError") prompt(label, url);
      }
    });
  });

  // ---- App Store bar on phones -------------------------------------------------------------------

  const reach = document.querySelector(".reach");
  const pitch = document.querySelector("[data-pitch]");
  if (reach && pitch && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      reach.classList.toggle("show", !entry.isIntersecting && entry.boundingClientRect.top < 0);
    }).observe(pitch);
  }
})();
