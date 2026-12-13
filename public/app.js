"use strict";

// ---------------------------------------------------------------- i18n
const I18N = {
  zh: {
    brand: "月亮睡前故事",
    heroTitle: "今晚，给宝宝讲一个专属故事",
    heroSub: "输入孩子的名字和喜欢的东西，生成一篇 600–800 字的睡前故事，带配图，还能朗读。",
    labelName: "孩子的名字", labelAge: "年龄", labelFavorites: "喜欢的东西",
    hintFavorites: "最多 3 样，用逗号隔开",
    labelTheme: "今晚的主题（可选）",
    generate: "✨ 生成今晚的故事", generating: "🌙 月亮正在编故事…",
    readAloud: "朗读故事", pause: "暂停", resume: "继续", stop: "停止",
    another: "再讲一个", copy: "复制故事", copied: "已复制 ✓",
    storyFoot: "读到互动句时停一停，让孩子跟着一起说。晚安，好梦。🌙",
    footer: "Moonlight Bedtime Stories · 为 2–6 岁小朋友而作 · Merry Shipmas 2026",
    error: "故事没生成出来，请再试一次。",
    defaultName: "宝宝", defaultFavorites: "酸奶",
    themes: ["月亮和星星", "大海边", "小森林", "小火车", "下雨天", "雪地里", "花园里"],
  },
  en: {
    brand: "Moonlight Bedtime Stories",
    heroTitle: "Tonight, a story made just for your little one",
    heroSub: "Enter your child's name and favorite things to get a gentle bedtime story with an illustration and read-aloud.",
    labelName: "Child's name", labelAge: "Age", labelFavorites: "Favorite things",
    hintFavorites: "Up to 3, separated by commas",
    labelTheme: "Tonight's theme (optional)",
    generate: "✨ Tell tonight's story", generating: "🌙 The moon is writing…",
    readAloud: "Read aloud", pause: "Pause", resume: "Resume", stop: "Stop",
    another: "Another one", copy: "Copy story", copied: "Copied ✓",
    storyFoot: "Pause at the echo line and let your child say it with you. Good night, sweet dreams. 🌙",
    footer: "Moonlight Bedtime Stories · Made for ages 2–6 · Merry Shipmas 2026",
    error: "The story didn't come through — please try again.",
    defaultName: "Baby", defaultFavorites: "yogurt",
    themes: ["the moon and stars", "the sea", "the little forest", "a little train", "a rainy day", "the snow", "the garden"],
  },
};

let lang = localStorage.getItem("mbs-lang") || "zh";
let currentStory = null;

const $ = (id) => document.getElementById(id);
const t = () => I18N[lang];

function applyLang() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (t()[key]) el.textContent = t()[key];
  });
  $("langToggle").textContent = lang === "zh" ? "EN" : "中文";
  // Swap untouched defaults when switching language
  const other = I18N[lang === "zh" ? "en" : "zh"];
  if ($("name").value === other.defaultName) $("name").value = t().defaultName;
  if ($("favorites").value === other.defaultFavorites) $("favorites").value = t().defaultFavorites;
  renderChips();
  localStorage.setItem("mbs-lang", lang);
}

function renderChips() {
  const box = $("themeChips");
  box.innerHTML = "";
  t().themes.forEach((theme) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + ($("theme").value === theme ? " active" : "");
    chip.textContent = theme;
    chip.addEventListener("click", () => {
      $("theme").value = $("theme").value === theme ? "" : theme;
      renderChips();
    });
    box.appendChild(chip);
  });
}

$("langToggle").addEventListener("click", () => {
  lang = lang === "zh" ? "en" : "zh";
  stopReading();
  applyLang();
});

// ---------------------------------------------------------------- starfield
(function makeStars() {
  const box = document.querySelector(".stars");
  for (let i = 0; i < 90; i++) {
    const s = document.createElement("i");
    const size = Math.random() * 2.4 + 0.8;
    s.style.width = s.style.height = size + "px";
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 100 + "%";
    s.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
    box.appendChild(s);
  }
})();

// ---------------------------------------------------------------- illustration
// Day 1: a generated SVG moonlit scene keyed to the story theme.
// Day 2+: replace sceneSVG() with a real image-API call; the API already
// returns illustration.scene / illustration.theme to drive it.
function sceneSVG(scene) {
  const stars = Array.from({ length: 60 }, () => {
    const x = (Math.random() * 800).toFixed(0);
    const y = (Math.random() * 260).toFixed(0);
    const r = (Math.random() * 1.8 + 0.7).toFixed(1);
    const o = (Math.random() * 0.6 + 0.4).toFixed(2);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"/>`;
  }).join("");

  const moon = `
    <circle cx="640" cy="105" r="72" fill="#ffe9a8" opacity="0.25"/>
    <circle cx="640" cy="105" r="52" fill="#ffedb3"/>
    <circle cx="622" cy="92" r="9" fill="#f2d98c"/>
    <circle cx="656" cy="120" r="7" fill="#f2d98c"/>
    <circle cx="640" cy="128" r="5" fill="#f2d98c"/>`;

  const cloud = (x, y, s, o) => `
    <g fill="#ffffff" opacity="${o}" transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="0" rx="46" ry="20"/>
      <ellipse cx="-30" cy="6" rx="32" ry="15"/>
      <ellipse cx="32" cy="6" rx="34" ry="16"/>
    </g>`;

  const house = `
    <g>
      <rect x="118" y="318" width="96" height="72" rx="6" fill="#3d4470"/>
      <path d="M104 322 L166 272 L228 322 Z" fill="#2c3260"/>
      <rect x="152" y="348" width="28" height="42" rx="4" fill="#232946"/>
      <rect x="128" y="334" width="22" height="22" rx="3" fill="#ffd97a"/>
      <rect x="184" y="334" width="22" height="22" rx="3" fill="#ffd97a"/>
      <path d="M139 334 v22 M128 345 h22 M195 334 v22 M184 345 h22" stroke="#3d4470" stroke-width="2.5"/>
    </g>`;

  const pine = (x, y, s) => `
    <g transform="translate(${x} ${y}) scale(${s})">
      <rect x="-4" y="0" width="8" height="18" fill="#4a3520"/>
      <path d="M0 -78 L26 -28 L10 -28 L32 6 L-32 6 L-10 -28 L-26 -28 Z" fill="#2e5d4b"/>
    </g>`;

  const hills = `
    <path d="M0 360 Q 200 310 420 352 T 800 340 V450 H0 Z" fill="#2a3468"/>
    <path d="M0 398 Q 260 356 520 392 T 800 386 V450 H0 Z" fill="#1f2752"/>`;

  const extras = {
    moon: `${house}${pine(300, 392, 1)}${pine(700, 398, 1.25)}${pine(752, 404, 0.9)}`,
    star: `${house}${pine(320, 394, 1.1)}
      <path d="M180 70 l5 14 14 2 -10 10 3 14 -12 -7 -12 7 3 -14 -10 -10 14 -2 Z" fill="#ffe9a8"/>
      <path d="M420 50 l4 11 11 2 -8 8 2 11 -9 -6 -9 6 2 -11 -8 -8 11 -2 Z" fill="#fff3cf"/>`,
    sea: `
      <path d="M0 352 Q 100 336 200 352 T 400 352 T 600 352 T 800 352 V450 H0 Z" fill="#274b7a"/>
      <path d="M0 392 Q 100 378 200 392 T 400 392 T 600 392 T 800 392 V450 H0 Z" fill="#1d3a63"/>
      <g transform="translate(360 330)">
        <path d="M-52 22 L52 22 L36 46 L-36 46 Z" fill="#8a5a3b"/>
        <rect x="-3" y="-52" width="6" height="74" fill="#6b4429"/>
        <path d="M4 -50 L4 16 L46 16 Z" fill="#fdf6e3"/>
        <path d="M-6 -38 L-6 16 L-36 16 Z" fill="#f4c95d"/>
      </g>
      <ellipse cx="640" cy="392" rx="90" ry="8" fill="#ffedb3" opacity="0.35"/>`,
    forest: `${pine(90, 400, 1.4)}${pine(180, 410, 1.1)}${pine(640, 402, 1.35)}${pine(730, 412, 1)}${house}
      <g transform="translate(430 402)" fill="#e8e6f5">
        <ellipse cx="0" cy="0" rx="26" ry="17"/>
        <circle cx="24" cy="-14" r="13"/>
        <ellipse cx="18" cy="-38" rx="5" ry="17" transform="rotate(-10 18 -38)"/>
        <ellipse cx="30" cy="-38" rx="5" ry="17" transform="rotate(8 30 -38)"/>
        <circle cx="-26" cy="-4" r="8" fill="#ffffff"/>
      </g>`,
    train: `${house}
      <rect x="0" y="414" width="800" height="6" fill="#141a3d"/>
      ${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 52 + 8}" y="410" width="26" height="5" rx="2" fill="#4a3520"/>`).join("")}
      <g transform="translate(430 356)">
        <rect x="0" y="0" width="86" height="44" rx="9" fill="#c75146"/>
        <rect x="58" y="-26" width="34" height="30" rx="6" fill="#a93f36"/>
        <rect x="65" y="-20" width="20" height="17" rx="3" fill="#ffd97a"/>
        <rect x="10" y="10" width="18" height="16" rx="3" fill="#ffd97a"/>
        <rect x="34" y="10" width="18" height="16" rx="3" fill="#ffd97a"/>
        <rect x="6" y="-18" width="14" height="20" rx="3" fill="#5b6080"/>
        <circle cx="20" cy="52" r="11" fill="#232946"/><circle cx="66" cy="52" r="11" fill="#232946"/>
        <g fill="#ffffff" opacity="0.75">
          <circle cx="12" cy="-30" r="9"/><circle cx="0" cy="-44" r="12"/><circle cx="-16" cy="-56" r="15"/>
        </g>
      </g>
      <g transform="translate(540 356)">
        <rect x="0" y="0" width="76" height="44" rx="9" fill="#4a5fc1"/>
        <rect x="10" y="10" width="18" height="16" rx="3" fill="#ffd97a"/>
        <rect x="36" y="10" width="18" height="16" rx="3" fill="#ffd97a"/>
        <circle cx="18" cy="52" r="11" fill="#232946"/><circle cx="58" cy="52" r="11" fill="#232946"/>
      </g>`,
    rain: `${house}${pine(700, 400, 1.2)}
      <path d="M120 300 A 190 190 0 0 1 500 300" fill="none" stroke="#e88ca0" stroke-width="13" opacity="0.75"/>
      <path d="M146 300 A 164 164 0 0 1 474 300" fill="none" stroke="#f4c95d" stroke-width="13" opacity="0.75"/>
      <path d="M172 300 A 138 138 0 0 1 448 300" fill="none" stroke="#7fc8a9" stroke-width="13" opacity="0.75"/>
      ${Array.from({ length: 42 }, () => {
        const x = (Math.random() * 800).toFixed(0);
        const y = (Math.random() * 300 + 40).toFixed(0);
        return `<line x1="${x}" y1="${y}" x2="${x - 7}" y2="${+y + 20}" stroke="#a9c6f5" stroke-width="2.4" opacity="0.55" stroke-linecap="round"/>`;
      }).join("")}`,
    snow: `${house}${pine(320, 396, 1.1)}${pine(712, 402, 1.25)}
      <g transform="translate(470 398)">
        <circle cx="0" cy="0" r="27" fill="#f4f6ff"/>
        <circle cx="0" cy="-38" r="19" fill="#fbfcff"/>
        <circle cx="-6" cy="-42" r="2.6" fill="#232946"/><circle cx="6" cy="-42" r="2.6" fill="#232946"/>
        <path d="M0 -38 L16 -34 L0 -31 Z" fill="#f2994a"/>
        <path d="M-17 -24 Q 0 -16 17 -24 L17 -15 Q 0 -8 -17 -15 Z" fill="#c75146"/>
      </g>
      ${Array.from({ length: 70 }, () => {
        const x = (Math.random() * 800).toFixed(0);
        const y = (Math.random() * 420).toFixed(0);
        return `<circle cx="${x}" cy="${y}" r="${(Math.random() * 2.6 + 1.2).toFixed(1)}" fill="#fff" opacity="0.85"/>`;
      }).join("")}`,
    garden: `${house}${pine(716, 400, 1.1)}
      ${Array.from({ length: 26 }, () => {
        const x = (Math.random() * 760 + 20).toFixed(0);
        const y = (Math.random() * 44 + 398).toFixed(0);
        const c = ["#f2a7c3", "#f4c95d", "#c3aef2", "#ffffff"][Math.floor(Math.random() * 4)];
        return `<g transform="translate(${x} ${y})"><line x1="0" y1="0" x2="0" y2="12" stroke="#3f7d5c" stroke-width="2.4"/><circle cx="0" cy="-4" r="5.5" fill="${c}"/><circle cx="0" cy="-4" r="2" fill="#fff3cf"/></g>`;
      }).join("")}
      <g transform="translate(430 210)">
        <ellipse cx="-15" cy="0" rx="17" ry="11" fill="#c3aef2" transform="rotate(-28)"/>
        <ellipse cx="15" cy="0" rx="17" ry="11" fill="#f2a7c3" transform="rotate(28)"/>
        <rect x="-2.5" y="-13" width="5" height="26" rx="2.5" fill="#3d4470"/>
      </g>`,
  };

  return `
  <svg viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#141b45"/>
        <stop offset="0.6" stop-color="#27306e"/>
        <stop offset="1" stop-color="#3b4488"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#sky)"/>
    ${stars}
    ${moon}
    ${cloud(150, 84, 0.9, 0.5)}
    ${cloud(430, 130, 0.7, 0.4)}
    ${cloud(720, 210, 0.8, 0.35)}
    ${hills}
    ${extras[scene] || extras.moon}
  </svg>`;
}

// ---------------------------------------------------------------- generate
async function generate() {
  const btn = $("generateBtn");
  const err = $("formError");
  err.hidden = true;
  btn.disabled = true;
  btn.querySelector("span").textContent = t().generating;
  stopReading();
  try {
    const res = await fetch("/api/story", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: $("name").value,
        age: $("age").value,
        favorites: $("favorites").value,
        theme: $("theme").value,
        language: lang,
      }),
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    currentStory = await res.json();
    renderStory(currentStory);
  } catch {
    err.textContent = t().error;
    err.hidden = false;
  } finally {
    btn.disabled = false;
    btn.querySelector("span").textContent = t().generate;
  }
}

function renderStory(story) {
  $("illustration").innerHTML = sceneSVG(story.illustration?.scene || "moon");
  $("storyTitle").textContent = story.title;
  const body = $("storyBody");
  body.innerHTML = "";
  story.paragraphs.forEach((p) => {
    const el = document.createElement("p");
    el.textContent = p;
    body.appendChild(el);
  });
  $("storySection").hidden = false;
  $("storySection").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("storyForm").addEventListener("submit", (e) => {
  e.preventDefault();
  generate();
});
$("againBtn").addEventListener("click", generate);
$("copyBtn").addEventListener("click", async () => {
  if (!currentStory) return;
  try {
    await navigator.clipboard.writeText(`${currentStory.title}\n\n${currentStory.story}`);
    const span = $("copyBtn").querySelector("span");
    const old = span.textContent;
    span.textContent = t().copied;
    setTimeout(() => { span.textContent = old; }, 1600);
  } catch { /* clipboard unavailable */ }
});

// ---------------------------------------------------------------- read aloud
// Browser speechSynthesis: free, works offline, no API key. Gentle rate,
// paragraph-by-paragraph so we can highlight what's being read.
let reading = false;

function pickVoice(forLang) {
  const voices = speechSynthesis.getVoices();
  const prefix = forLang === "zh" ? "zh" : "en";
  const candidates = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
  if (!candidates.length) return null;
  const gentle = /xiaoxiao|tingting|mei|yuki|female|samantha|zira|aria|jenny/i;
  return candidates.find((v) => gentle.test(v.name)) || candidates[0];
}

function setPlayerState(state) {
  $("playBtn").hidden = state !== "idle";
  $("pauseBtn").hidden = state === "idle";
  $("stopBtn").hidden = state === "idle";
  $("pauseBtn").querySelector("span").textContent =
    state === "paused" ? t().resume : t().pause;
}

function stopReading() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  reading = false;
  document.querySelectorAll("#storyBody p.reading").forEach((p) => p.classList.remove("reading"));
  setPlayerState("idle");
}

$("playBtn").addEventListener("click", () => {
  if (!currentStory || !("speechSynthesis" in window)) return;
  stopReading();
  reading = true;
  setPlayerState("playing");
  const paras = [...document.querySelectorAll("#storyBody p")];
  const voice = pickVoice(currentStory.language);
  currentStory.paragraphs.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = currentStory.language === "zh" ? "zh-CN" : "en-US";
    if (voice) u.voice = voice;
    u.rate = 0.85;
    u.pitch = 1.05;
    u.onstart = () => {
      paras.forEach((p) => p.classList.remove("reading"));
      if (paras[i]) paras[i].classList.add("reading");
    };
    if (i === currentStory.paragraphs.length - 1) {
      u.onend = () => { if (reading) stopReading(); };
    }
    speechSynthesis.speak(u);
  });
});

$("pauseBtn").addEventListener("click", () => {
  if (!("speechSynthesis" in window)) return;
  if (speechSynthesis.paused) {
    speechSynthesis.resume();
    setPlayerState("playing");
  } else if (speechSynthesis.speaking) {
    speechSynthesis.pause();
    setPlayerState("paused");
  }
});
$("stopBtn").addEventListener("click", stopReading);
if ("speechSynthesis" in window) speechSynthesis.getVoices(); // warm up voice list

applyLang();
