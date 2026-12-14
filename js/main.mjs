// Page entry: picks the saved language, mounts the player once, and keeps the
// page chrome, lab and quiz in the same language as the narration.

import { mountInteractive } from "./engine.mjs";
import { adapter, locateTo } from "./stage.mjs";
import { initLab, setLabLang } from "./lab.mjs";
import { initQuiz, setQuizLang } from "./quiz.mjs";
import { STRINGS } from "./i18n.mjs";

const QA = new URLSearchParams(location.search).get("qa") === "1";
const langKey = (QA ? "qa:" : "") + "lesson-lang:global-routing-lesson02";
const saved = localStorage.getItem(langKey);
const lang = saved === "zh" || saved === "en" ? saved : "zh";

const S = (l) => STRINGS[l] || STRINGS.zh;

function applyPage(l) {
  const P = S(l).page;
  const PL = S(l).player;
  document.documentElement.lang = l === "en" ? "en" : "zh-CN";
  document.title = l === "en" ? "Global Routing Lesson 02 · The GCell Routing Graph" : "Global Routing 第 2 课 · GCell 布线图";
  document.getElementById("brand-text").textContent = P.brand;
  document.getElementById("nav-watch").textContent = P.nav.watch;
  document.getElementById("nav-lab").textContent = P.nav.lab;
  document.getElementById("nav-quiz").textContent = P.nav.quiz;
  document.getElementById("page-eyebrow").textContent = P.eyebrow;
  document.getElementById("page-h1").textContent = P.h1;
  document.getElementById("page-subtitle").textContent = P.subtitle;
  document.getElementById("page-footer").textContent = P.byline;
  document.getElementById("page-colophon").textContent = P.colophon;
  document.getElementById("fact-list").innerHTML = P.facts
    .map((f) => `<dt>${f.k}</dt><dd>${f.v}</dd>`)
    .join("");
  document.getElementById("lbl-speed").textContent = PL.speed;
  const audioEl = document.getElementById("interactive-audio");
  document.getElementById("mute").textContent = audioEl?.muted ? PL.unmute : PL.mute;
  document.getElementById("cc").textContent = PL.cc;
  document.getElementById("fullscreen").textContent = PL.full;
  document.getElementById("ckpt-label").textContent = PL.checkpoint;
  document.getElementById("continue").textContent = l === "en" ? "Continue" : "继续";
  document.getElementById("hold").textContent = l === "en" ? "Stay here" : "留在这里";
  document.getElementById("return").textContent = PL.play === "Play" ? "Back to the lesson" : "回到讲解";
  for (const b of document.querySelectorAll("[data-lang]")) {
    b.setAttribute("aria-pressed", String(b.dataset.lang === l));
  }
  setLabLang(l);
  setQuizLang(l);
}

async function boot() {
  let data;
  try {
    data = (await import(`./data-${lang}.mjs?v=5`)).default;
  } catch (err) {
    document.getElementById("play").textContent = "音频数据未找到";
    return;
  }

  initLab(document.getElementById("lab"), lang);
  initQuiz(document.getElementById("quiz-section"), lang);
  applyPage(lang);

  let player = null;
  const a = {
    ...adapter,
    applyI18n: (d) => {
      applyPage(d.lang);
    },
  };
  player = mountInteractive({
    data,
    lang: data.lang,
    audioUrl: `media/${data.lang}.m4a?v=${data.audioSha256.slice(0, 10)}`,
    adapter: a,
  });

  // Authoring hook: ?t=SECONDS parks the page on one moment so a reviewer can
  // screenshot an exact frame without scrubbing by hand.
  const tParam = Number(new URLSearchParams(location.search).get("t"));
  if (Number.isFinite(tParam) && tParam > 0) {
    const park = () => locateTo(Math.min(tParam, data.duration - 0.1));
    const audio = document.getElementById("interactive-audio");
    audio?.addEventListener("loadedmetadata", () => setTimeout(park, 40), { once: true });
    setTimeout(park, 500);
  }

  // Starting the lab or the quiz freezes the narration: students cannot read and
  // listen to two clocks at once.
  const freeze = () => player.pauseForPractice();
  for (const el of [document.getElementById("lab"), document.getElementById("quiz-section")]) {
    el.addEventListener("pointerdown", freeze, { once: false, passive: true });
    el.addEventListener("focusin", freeze, { once: false });
  }
}

boot();
