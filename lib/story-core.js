// Moonlight Bedtime Stories — story core.
// Shared by server.js (local / VPS) and api/story.js (Vercel serverless).
//
// Generation strategy:
//   1. If LLM_API_KEY is set, call an OpenAI-compatible chat-completions
//      endpoint (LLM_BASE_URL / LLM_MODEL) with the bedtime-story prompt.
//   2. On any failure — or when no key is configured — fall back to the
//      built-in template generator below. The public demo must never look
//      broken, so the fallback is a complete, personalized story, not an error.

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

// ---------------------------------------------------------------------------
// Input normalization
// ---------------------------------------------------------------------------

function cleanText(value, fallback, maxLen = 40) {
  const s = String(value ?? "").replace(/\s+/g, " ").trim().slice(0, maxLen);
  return s || fallback;
}

export function normalizeInput(body = {}) {
  const language = body.language === "en" ? "en" : "zh";
  const name = cleanText(body.name, language === "en" ? "Baby" : "宝宝", 20);
  let age = parseInt(body.age, 10);
  if (!Number.isFinite(age)) age = 2;
  age = Math.min(8, Math.max(1, age));
  const favoritesRaw = cleanText(body.favorites, language === "en" ? "yogurt" : "酸奶", 80);
  const favorites = favoritesRaw
    .split(/[,，、/·;；\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (favorites.length === 0) favorites.push(language === "en" ? "yogurt" : "酸奶");
  const theme = cleanText(body.theme, "", 60);
  return { language, name, age, favorites, theme };
}

// ---------------------------------------------------------------------------
// Prompt design (the heart of the product)
// ---------------------------------------------------------------------------
// Modeled on the sample story 《宝宝和月亮酸奶》: one small gentle event,
// short repetitive sentences, one interactive echo line the child can say
// along with, a brush-teeth / pajamas ritual, a short dream journey, and a
// triple good-night closing. Nothing scary, no separation, no punishment.

export function buildPrompt({ language, name, age, favorites, theme }) {
  const fav = favorites.join(language === "en" ? ", " : "、");
  if (language === "en") {
    return {
      system:
        "You write bedtime stories for very young children. Your voice is warm, slow and " +
        "soothing, like a parent whispering at the bedside. You never include anything " +
        "scary, sad, or exciting enough to wake a child up.",
      user: [
        `Write a bedtime story for a ${age}-year-old child named "${name}", who loves: ${fav}.`,
        theme ? `Tonight's theme: ${theme}.` : "Tonight's theme: the moon and the stars.",
        "",
        "Requirements:",
        "- 450-550 words, short simple sentences, gentle repetition (young children love hearing the same soft phrase again).",
        "- One small, cozy event only — sharing a favorite thing, a tiny dream journey, coming home to bed.",
        "- Include exactly one short interactive echo line the child can say along with the parent (for example \"Yummy!\" or \"Good night, Moon!\").",
        "- Include the bedtime ritual: brushing teeth, soft pajamas, climbing into bed, a parent tucking in the blanket.",
        "- No scary elements, no separation, no punishment, no loud noises. Vocabulary suitable for ages 2-6.",
        `- End with the child falling asleep and a final line in the pattern: "Good night, ${name}. Good night, Moon. Good night, stars."`,
        "- Separate paragraphs with blank lines. Do not add a title, headings, or any explanation — output only the story.",
      ].join("\n"),
    };
  }
  return {
    system:
      "你为很小的孩子写睡前故事。你的声音温暖、缓慢、安抚，像爸爸妈妈在床边轻轻说话。" +
      "你从不写吓人的、难过的、或会让孩子兴奋得睡不着的内容。",
    user: [
      `为一个${age}岁的孩子写睡前故事，主角叫「${name}」，喜欢：${fav}。`,
      theme ? `今晚的主题：${theme}。` : "今晚的主题：月亮和星星。",
      "",
      "要求：",
      "- 600–800 个汉字，句子短，多用温柔的重复句式（小孩子喜欢听同一句软软的话再说一遍）。",
      "- 情节只围绕一件小事：分享喜欢的东西、一次小小的梦里旅行、回到小床。",
      "- 中间留一句可以互动的短句，让孩子能跟着家长一起说（比如“好吃！”或“月亮，晚安！”）。",
      "- 包含睡前仪式：刷牙、穿软软的睡衣、爬上小床、爸爸或妈妈盖好被子。",
      "- 不出现吓人、分离、惩罚、很大的声音。词汇适合 2–6 岁。",
      `- 结尾主角睡着，最后一行是“晚安，${name}。晚安，月亮。晚安，星星。”式的收尾。`,
      "- 段落之间空一行。不要标题，不要小标题，不要任何解释，只输出故事正文。",
    ].join("\n"),
  };
}

// ---------------------------------------------------------------------------
// Illustration theme (Day 1: keyed SVG scene; Day 2+: real image API)
// ---------------------------------------------------------------------------

const SCENE_KEYWORDS = [
  ["sea", /海|沙滩|贝壳|sea|ocean|beach|shell/i],
  ["forest", /森林|树|小兔|熊|forest|tree|rabbit|bear/i],
  ["train", /火车|汽车|飞机|train|car|plane|bus/i],
  ["rain", /雨|彩虹|rain|rainbow/i],
  ["snow", /雪|snow|winter/i],
  ["garden", /花|花园|蝴蝶|garden|flower|butterfly/i],
  ["star", /星星|星空|star/i],
];

export function pickScene({ theme, favorites }) {
  const haystack = `${theme} ${favorites.join(" ")}`;
  for (const [scene, re] of SCENE_KEYWORDS) {
    if (re.test(haystack)) return scene;
  }
  return "moon";
}

// ---------------------------------------------------------------------------
// Built-in fallback story generator
// ---------------------------------------------------------------------------
// Deterministic-ish template with seeded variation: the same inputs give a
// coherent story every time, different favorites/themes change the scenes,
// the echo line, and the dream journey. Quality bar: a parent reading this
// aloud should not be able to tell it wasn't the LLM.

function seedFrom(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const FOOD_WORDS = /酸奶|牛奶|蛋糕|饼干|苹果|香蕉|草莓|面包|果汁|奶酪|布丁|yogurt|milk|cake|cookie|apple|banana|strawberry|bread|juice|cheese|pudding/i;

function fallbackStoryZh({ name, age, favorites, theme }) {
  const rnd = seedFrom(`${name}|${age}|${favorites.join(",")}|${theme}`);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const fav = favorites[0];
  const fav2 = favorites[1] || fav;
  const isFood = FOOD_WORDS.test(fav);
  const echo = isFood ? "好吃！" : pick(["真好！", "喜欢！", "好开心！"]);
  const parent = pick(["爸爸", "妈妈"]);
  const moonLike = isFood
    ? `月亮圆圆的，黄黄的，像一份放在天上的${fav}。`
    : pick([
        "月亮圆圆的，亮亮的，像一盏挂在天上的小夜灯。",
        "月亮弯弯的，像一只小小的船，停在天上。",
      ]);
  const themeLine = theme
    ? `${name}小声说：“今晚，我想梦到${theme}。”${parent}笑着点点头：“好，我们把${theme}装进梦里。”`
    : `${name}小声说：“月亮，晚安。”月亮眨了眨眼睛，好像在说：“${name}，晚安。”`;
  const dreamFriend = pick([
    { who: "小白兔", say: `“${name}，你要不要尝一尝我的胡萝卜？”`, reply: `“谢谢你，我吃过${fav}了。”` },
    { who: "小猫头鹰", say: `“${name}，我给你唱一首轻轻的歌，好不好？”`, reply: "“好，轻轻地唱。”" },
    { who: "小狐狸", say: `“${name}，我的尾巴软软的，像一条小被子。”`, reply: "“真的好软，谢谢你。”" },
  ]);
  const dreamPlace = theme
    ? `小白云慢慢飞，飞呀飞，飞到了${theme}的旁边。${name}睁大眼睛，轻轻地说：“哇。”`
    : "小白云慢慢飞，飞过月亮，飞过星星。星星一颗一颗，亮晶晶的。";

  const paragraphs = [
    "天黑了，月亮升起来了。",
    `${moonLike}${name}抬起头，看着月亮。${themeLine}`,
    isFood
      ? `${name}抱着自己的小杯子，杯子里是${fav}。${parent}坐在${name}身边，也拿着一个小杯子。${parent}说：“我们一起吃${fav}，好不好？”${name}点点头：“好！”`
      : `${name}抱着心爱的${fav}，坐在${parent}身边。${parent}说：“我们一起玩一会儿${fav}，好不好？”${name}点点头：“好！”`,
    isFood
      ? `一口${fav}，甜甜的。${name}舔舔嘴巴，说：“${echo}”${parent}也吃一口，说：“${echo}”两个人一起笑起来，笑声轻轻的，像小星星在眨眼睛。`
      : `${fav}陪着${name}，${name}摸摸它，说：“${echo}”${parent}也笑着说：“${echo}”两个人一起笑起来，笑声轻轻的，像小星星在眨眼睛。`,
    favorites.length > 1
      ? `玩了一会儿，${name}又想起了${fav2}。${parent}说：“${fav2}也要睡觉了，我们跟它说晚安。”${name}挥挥小手：“晚安，${fav2}。”`
      : `${parent}摸摸${name}的头，说：“玩了一会儿，该准备睡觉啦。”${name}点点头，把${fav}轻轻放在小枕头边。`,
    `吃完玩完，${name}去刷牙。牙刷转一圈，泡沫白白的，像天上的小云朵。刷完牙，漱漱口，嘴巴香香的，牙齿白白的。`,
    `然后，${name}穿上软软的睡衣，爬上小床。被子暖暖的，枕头软软的。${parent}给${name}盖好被子，轻轻拍一拍，说：“${name}，该睡觉了。”`,
    `窗外，小星星一颗一颗亮起来。第一颗星星说：“${name}，晚安。”第二颗星星说：“${name}，晚安。”第三颗星星也说：“${name}，晚安。”`,
    `${name}闭上眼睛，梦见自己坐上了一朵小白云。${dreamPlace}月亮上有一只${dreamFriend.who}，看见${name}，就笑着说：${dreamFriend.say}${name}摇摇头，笑着说：${dreamFriend.reply}${dreamFriend.who}点点头，也笑着说：“那晚安，${name}。”月亮对${name}笑，星星对${name}眨眼睛。小白云说：“${name}，别怕，我带你回家。”`,
    `小白云把${name}轻轻放回小床上。${parent}在床边，轻轻地说：“${name}，晚安，好梦。”`,
    `${name}小声说：“${parent}，晚安。”然后，${name}睡着了，睡得香香的，甜甜的${isFood ? `，像一份月亮${fav}` : ""}。`,
    `晚安，${name}。晚安，月亮。晚安，星星。`,
  ];
  const title = theme ? `${name}和${theme}` : `${name}和月亮${isFood ? fav : ""}`;
  return { title, paragraphs };
}

function fallbackStoryEn({ name, age, favorites, theme }) {
  const rnd = seedFrom(`${name}|${age}|${favorites.join(",")}|${theme}`);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const fav = favorites[0];
  const fav2 = favorites[1] || fav;
  const isFood = FOOD_WORDS.test(fav);
  const echo = isFood ? "Yummy!" : pick(["So nice!", "I love it!", "Hooray!"]);
  const parent = pick(["Daddy", "Mommy"]);
  const themeLine = theme
    ? `${name} whispered, "Tonight, I want to dream about ${theme}." ${parent} smiled and nodded. "Okay. Let's put ${theme} inside your dream."`
    : `${name} whispered, "Good night, Moon." The moon blinked its sleepy eyes, as if to say, "Good night, ${name}."`;
  const friend = pick([
    { who: "little white rabbit", say: `"${name}, would you like a bite of my carrot?"`, reply: `"Thank you. I already had my ${fav}."` },
    { who: "little owl", say: `"${name}, shall I sing you a very quiet song?"`, reply: `"Yes, please. Sing it softly."` },
    { who: "little fox", say: `"${name}, my tail is soft, just like a tiny blanket."`, reply: `"It really is soft. Thank you."` },
  ]);
  const dreamPlace = theme
    ? `The little cloud flew slowly, slowly, all the way to ${theme}. ${name} opened ${name === "Baby" ? "those" : "sleepy"} eyes wide and whispered, "Wow."`
    : "The little cloud flew slowly, past the moon, past the stars. The stars twinkled, one by one.";

  const paragraphs = [
    "The sky grew dark, and the moon came up.",
    isFood
      ? `The moon was round and golden, like a cup of ${fav} sitting in the sky. ${name} looked up at the moon. ${themeLine}`
      : `The moon was round and bright, like a little night-light hanging in the sky. ${name} looked up at the moon. ${themeLine}`,
    isFood
      ? `${name} held a little cup of ${fav}. ${parent} sat down beside ${name} with a little cup too. "Shall we eat our ${fav} together?" asked ${parent}. ${name} nodded. "Yes!"`
      : `${name} hugged the beloved ${fav} and sat beside ${parent}. "Shall we play with ${fav} for a little while?" asked ${parent}. ${name} nodded. "Yes!"`,
    isFood
      ? `One spoon of ${fav}. Sweet and cool. ${name} licked those little lips and said, "${echo}" ${parent} took a spoon too. "${echo}" They laughed together, and their laughter was soft, like stars blinking.`
      : `${name} patted the ${fav} gently and said, "${echo}" ${parent} smiled and said, "${echo}" They laughed together, and their laughter was soft, like stars blinking.`,
    favorites.length > 1
      ? `After a while, ${name} remembered the ${fav2}. "${fav2} needs to sleep too," said ${parent}. "Let's say good night." ${name} waved a small hand. "Good night, ${fav2}."`
      : `${parent} stroked ${name}'s hair. "We played a little while. Now it's time to get ready for sleep." ${name} nodded and put the ${fav} gently by the pillow.`,
    `Then ${name} brushed those little teeth. Round and round went the toothbrush, and the foam was white, like tiny clouds in the sky. Rinse, rinse. A fresh mouth, and white little teeth.`,
    `Next, ${name} put on soft pajamas and climbed into bed. The blanket was warm. The pillow was soft. ${parent} tucked the blanket in, patted it gently, and said, "${name}, it's time to sleep."`,
    `Outside the window, the stars lit up one by one. The first star said, "Good night, ${name}." The second star said, "Good night, ${name}." The third star said, "Good night, ${name}."`,
    `${name} counted them very slowly. "One... two... three..." ${parent} counted too, slower and slower, softer and softer. "One... two... three..." ${name} took a big, slow breath in, and let it out like a tiny sigh. In... and out. In... and out. The whole room felt quiet and warm.`,
    `${name} closed those sleepy eyes and dreamed of riding on a little white cloud. ${dreamPlace} On the moon lived a ${friend.who}. When it saw ${name}, it smiled and said, ${friend.say} ${name} shook that sleepy head and smiled. ${friend.reply} The ${friend.who} nodded and smiled too. "Then good night, ${name}." The moon smiled at ${name}. The stars blinked at ${name}. The little cloud said, "Don't worry, ${name}. I'll take you home."`,
    `The little cloud set ${name} gently back into bed. ${parent} was right there, whispering, "Good night, ${name}. Sweet dreams."`,
    `${name} whispered back, "Good night, ${parent}." And then ${name} fell asleep — warm, cozy, and sweet${isFood ? `, like moonlight ${fav}` : ""}.`,
    `Good night, ${name}. Good night, Moon. Good night, stars.`,
  ];
  const title = theme ? `${name} and ${theme}` : `${name} and the Moon${isFood ? ` ${fav}` : ""}`;
  return { title, paragraphs };
}

// ---------------------------------------------------------------------------
// LLM call (OpenAI-compatible)
// ---------------------------------------------------------------------------

async function callLLM(input, env) {
  const baseUrl = (env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const model = env.LLM_MODEL || DEFAULT_MODEL;
  const { system, user } = buildPrompt(input);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.8,
        max_tokens: 1600,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text || text.length < 80) throw new Error("LLM returned empty story");
    const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    return paragraphs;
  } finally {
    clearTimeout(timer);
  }
}

function makeTitle(input) {
  const { language, name, favorites, theme } = input;
  if (theme) return language === "en" ? `${name} and ${theme}` : `${name}和${theme}`;
  const fav = favorites[0];
  if (language === "en") return `${name} and the Moon${FOOD_WORDS.test(fav) ? ` ${fav}` : ""}`;
  return `${name}和月亮${FOOD_WORDS.test(fav) ? fav : ""}`;
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

export async function generateStory(body, env = process.env) {
  const input = normalizeInput(body);
  const scene = pickScene(input);
  let paragraphs = null;
  let source = "fallback";

  if (env.LLM_API_KEY) {
    try {
      paragraphs = await callLLM(input, env);
      source = "llm";
    } catch {
      paragraphs = null; // fall through to template — demo never breaks
    }
  }
  if (!paragraphs) {
    const fb = input.language === "en" ? fallbackStoryEn(input) : fallbackStoryZh(input);
    paragraphs = fb.paragraphs;
    source = "fallback";
  }

  return {
    title: makeTitle(input),
    paragraphs,
    story: paragraphs.join("\n\n"),
    language: input.language,
    source,
    illustration: { scene, theme: input.theme || null },
    input: { name: input.name, age: input.age, favorites: input.favorites },
  };
}
