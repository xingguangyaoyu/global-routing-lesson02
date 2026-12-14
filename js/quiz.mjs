// Short post-lesson questions. Click an option, get an immediate reply with the
// reason. Wrong options are answered with what specifically breaks.

import { STRINGS } from "./i18n.mjs";

let host = null;
let lang = "zh";
let picked = {}; // question index → option index

function render() {
  if (!host) return;
  const P = (STRINGS[lang] || STRINGS.zh).quiz;
  const Q = (STRINGS[lang] || STRINGS.zh).questions;
  host.innerHTML = `
    <h2>${P.title}</h2>
    <p class="muted">${P.intro}</p>
    <ol class="quiz">
      ${Q.map((item, qi) => {
        const sel = picked[qi];
        const answered = sel != null;
        const ok = answered && sel === item.answer;
        return `<li class="q ${answered ? (ok ? "ok" : "bad") : ""}">
          <p class="stem">${item.q}</p>
          <div class="opts">
            ${item.options
              .map(
                (o, oi) =>
                  `<button type="button" data-q="${qi}" data-o="${oi}" aria-pressed="${sel === oi}">${o}</button>`
              )
              .join("")}
          </div>
          ${
            answered
              ? `<p class="reply">${ok ? P.correct : P.wrong}${item.why}</p>`
              : ""
          }
        </li>`;
      }).join("")}
    </ol>`;
  for (const b of host.querySelectorAll("button[data-q]")) {
    b.onclick = () => {
      picked[Number(b.dataset.q)] = Number(b.dataset.o);
      render();
    };
  }
}

export function initQuiz(el, language) {
  host = el;
  lang = language;
  render();
}

export function setQuizLang(language) {
  lang = language;
  render();
}
