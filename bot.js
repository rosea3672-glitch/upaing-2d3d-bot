const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

// === အခြေခံ Setting များ ===
const BOT_TOKEN = process.env.BOT_TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID || "@upaing2D3Dchannell";
const WORKER_URL = process.env.WORKER_URL || "https://upaing-2d-cron.rosea3672.workers.dev";
const BOT_USERNAME = "@up2d_alert_noti_bot";

const CHANNEL_NAME = "UPaing 2D/3D Channel";
const CHANNEL_LINK = "t.me/upaing2D3Dchannell";
const CHANNEL_URL = "https://t.me/upaing2D3Dchannell";

const CRON_EXPR = (process.env.CRON_EXPR || "").trim();
const MANUAL_MODE = (process.env.MANUAL_MODE || "").trim();

const POWER = [5, 6, 7, 8, 9, 0, 1, 2, 3, 4];
const NATKHAT = { 0: 7, 7: 0, 1: 8, 8: 1, 2: 4, 4: 2, 3: 5, 5: 3, 6: 9, 9: 6 };

// === ဂဏန်းတစ်လုံးချင်းစီ၏ Pw / နက္ခတ် Value ဇယား ===
const DIGIT_VALUE_MAP = {
  0: [5, 7, 9],
  1: [6, 8, 9, 3],
  2: [7, 4, 0, 9],
  3: [8, 5, 1, 0],
  4: [9, 2, 6, 7],
  5: [0, 3, 7, 8],
  6: [1, 9, 8, 4],
  7: [2, 0, 4, 5],
  8: [3, 1, 5, 4],
  9: [4, 6, 0, 1]
};

const MYANMAR_DAYS = [
  "တနင်္ဂနွေနေ့",
  "တနင်္လာနေ့",
  "အင်္ဂါနေ့",
  "ဗုဒ္ဓဟူးနေ့",
  "ကြာသပတေးနေ့",
  "သောကြာနေ့",
  "စနေနေ့"
];

// === မနက်ပိုင်း နှုတ်ခွန်းဆက်စာများ ===
const MORNING_QUOTES = [
  {
    title: "မင်္ဂလာနံနက်ခင်းလေးပါ",
    main: "နိုးထသည့် နံနက်ခင်းတိုင်း\nကိုယ်စိတ်နှစ်ဖြာ\nရွှင်လန်းချမ်းမြေ့ပါစေ",
    bottom: "ခက်ခဲကြပ်တည်းမှု မှန်သမျှကင်းဝေး၍\nအေးငြိမ်းချမ်းသာ ရှိပါစေ"
  },
  {
    title: "မင်္ဂလာနံနက်ခင်းပါ",
    main: "ယနေ့တစ်နေ့တာလုံး\nစိတ်ချမ်းသာ ကိုယ်ကျန်းမာ၍\nလိုရာဆန္ဒ ပြည့်ဝပါစေ",
    bottom: "ကံကောင်းခြင်း လာဘ်လာဘများ\nတိုးပွားရရှိကြပါစေ"
  },
  {
    title: "သာယာသော နံနက်ခင်းပါ",
    main: "မေတ္တာတရား လွှမ်းခြုံ၍\nအေးချမ်းပျော်ရွှင်သော\nနေ့သစ်လေး ဖြစ်ပါစေ",
    bottom: "ဘေးအန္တရာယ်အပေါင်းမှ ကင်းဝေးပြီး\nအလုပ်အကိုင်များ အောင်မြင်ပါစေ"
  },
  {
    title: "မင်္ဂလာရှိသော နံနက်ခင်းပါ",
    main: "နံနက်ခင်း နေရောင်ခြည်နှင့်အတူ\nကျက်သရေမင်္ဂလာအပေါင်း\nပြည့်စုံကြပါစေ",
    bottom: "စိတ်၏ချမ်းသာခြင်း ကိုယ်၏ကျန်းမာခြင်း\nအစဉ်ထာဝရ ပိုင်ဆိုင်ပါစေ"
  },
  {
    title: "မင်္ဂလာနံနက်ခင်းလေးပါ",
    main: "သွားလေရာ လာလေရာတိုင်း\nအဆင်ပြေ ချောမွေ့၍\nမိတ်ကောင်းဆွေကောင်း တွေ့ပါစေ",
    bottom: "စီးပွားလာဘ်လာဘ ဒီရေအလား\nတိုးတက်ကြွယ်ဝကြပါစေ"
  },
  {
    title: "အေးချမ်းသော နံနက်ခင်းပါ",
    main: "ရတနာသုံးပါး ကျေးဇူးတော်ကြောင့်\nအပူအပင် မှန်သမျှကင်းဝေး၍\nစိတ်အေးချမ်းသာ ရှိပါစေ",
    bottom: "ကောင်းကျိုးလိုအင် ဆန္ဒအဝဝ\nပြည့်ဝကြပါစေ"
  },
  {
    title: "မင်္ဂလာနံနက်ခင်းပါ",
    main: "နေ့သစ်တိုင်းမှာ အပြုံးများနှင့်\nကျန်းမာပျော်ရွှင်စွာ\nဖြတ်သန်းနိုင်ကြပါစေ",
    bottom: "ကြံစည်သမျှ လုပ်ကိုင်သမျှ\nအောင်မြင်ဖြစ်ထွန်းပါစေ"
  },
  {
    title: "ရွှင်လန်းသော နံနက်ခင်းပါ",
    main: "ချစ်ခင်ရသူ မိသားစုနှင့်အတူ\nစိတ်ချမ်းသာ ကိုယ်ချမ်းသာ\nအစဉ်ရှိကြပါစေ",
    bottom: "ကံကောင်းခြင်း သတင်းကောင်းများ\nယနေ့ ရောက်ရှိလာပါစေ"
  },
  {
    title: "မင်္ဂလာနံနက်ခင်းလေးပါ",
    main: "အခက်အခဲမှန်သမျှ ကျော်လွှားနိုင်၍\nလုပ်ငန်းကိုင်ငန်းအားလုံး\nအောင်မြင်တိုးတက်ပါစေ",
    bottom: "လာဘ်ရွှင်ငွေဝင် ကံဇာတာများ\nမြင့်မားကြပါစေ"
  },
  {
    title: "ကျက်သရေရှိသော နံနက်ခင်းပါ",
    main: "မေတ္တာစိတ်ဖြင့် နေ့သစ်ကိုစတင်၍\nအေးငြိမ်းချမ်းမြေ့သော\nနေ့ရက်လေး ဖြစ်ပါစေ",
    bottom: "ရောဂါဘယ ကင်းဝေးပြီး\nသက်ရှည်ကျန်းမာ ရှိကြပါစေ"
  }
];

// === ညပိုင်း နှုတ်ခွန်းဆက်စာများ ===
const NIGHT_QUOTES = [
  {
    title: "မင်္ဂလာညချမ်းလေးပါ",
    main: "တစ်နေ့တာ ပင်ပန်းသမျှ\nပြေပျောက်အေးချမ်း၍\nနှစ်ခြိုက်စွာ အိပ်စက်နိုင်ပါစေ",
    bottom: "ကောင်းသော အိပ်မက်လှလှများဖြင့်\nအေးငြိမ်းချမ်းသာ ရှိပါစေ"
  },
  {
    title: "အေးချမ်းသော ညချမ်းပါ",
    main: "အပူအပင် သောကများကင်းဝေး၍\nစိတ်အေးချမ်းသာစွာ\nအနားယူနိုင်ကြပါစေ",
    bottom: "မနက်ဖြန်အတွက် အားအင်သစ်များ\nပြည့်ဝကြပါစေ"
  },
  {
    title: "မင်္ဂလာညချမ်းပါ",
    main: "မေတ္တာတရား အေးရိပ်အောက်မှာ\nကိုယ်စိတ်နှစ်ဖြာ ချမ်းသာစွာ\nအိပ်စက်အနားယူပါစေ",
    bottom: "ဘေးရန်ခပ်သိမ်း ကင်းငြိမ်းပြီး\nအိပ်မက်ကောင်းများ မက်ပါစေ"
  },
  {
    title: "သာယာသော ညချမ်းလေးပါ",
    main: "ညအချိန်ခါ အေးမြမှုနှင့်အတူ\nစိတ်နှလုံး အေးချမ်းကြည်လင်\nရှိကြပါစေ",
    bottom: "မနက်ဖြန်တိုင်းဟာ ကံကောင်းခြင်းများ\nယူဆောင်လာပါစေ"
  },
  {
    title: "မင်္ဂလာညချမ်းလေးပါ",
    main: "ရတနာသုံးပါး အရိပ်အောက်မှာ\nလုံခြုံအေးချမ်းစွာ\nအိပ်စက်နိုင်ကြပါစေ",
    bottom: "ချစ်ရသူများနှင့်အတူ\nအစဉ်ကျန်းမာ ပျော်ရွှင်ပါစေ"
  },
  {
    title: "ကောင်းသောညလေး ဖြစ်ပါစေ",
    main: "ယနေ့တစ်နေ့တာ ကုသိုလ်ကောင်းမှုများ\nဝမ်းမြောက်စွာ ဆင်ခြင်ရင်း\nအေးချမ်းစွာ အနားယူပါစေ",
    bottom: "စိတ်ချမ်းသာ ကိုယ်ကျန်းမာ\nအစဉ်ရှိကြပါစေ"
  },
  {
    title: "မင်္ဂလာညချမ်းပါ",
    main: "ကြယ်ရောင် လရောင်အောက်မှာ\nစိတ်ပူပန်မှုအားလုံး လွင့်ပျောက်၍\nငြိမ်းချမ်းစွာ အိပ်စက်ပါစေ",
    bottom: "ကံကောင်းခြင်းများဖြင့် နေ့သစ်ကို\nကြိုဆိုနိုင်ကြပါစေ"
  },
  {
    title: "အေးငြိမ်းသော ညချမ်းပါ",
    main: "မိသားစုအားလုံး ကျန်းမာပျော်ရွှင်ပြီး\nနှစ်နှစ်ခြိုက်ခြိုက်\nအိပ်မောကျနိုင်ကြပါစေ",
    bottom: "အိပ်မက်လှလှ မက်ကြပါစေ"
  },
  {
    title: "မင်္ဂလာညချမ်းလေးပါ",
    main: "စိတ်၏ပင်ပန်းခြင်း ကိုယ်၏ပင်ပန်းခြင်း\nအားလုံးကင်းစင်၍\nအေးချမ်းစွာ အနားယူပါစေ",
    bottom: "မနက်ဖြန်အတွက် လာဘ်လာဘများ\nတိုးပွားပါစေ"
  },
  {
    title: "အိပ်မက်လှလှ မက်ပါစေ",
    main: "ယနေ့ညချမ်းမှသည် နေ့ရက်တိုင်း\nစိတ်ချမ်းသာ ကိုယ်ချမ်းသာ\nပြည့်စုံကြပါစေ",
    bottom: "ကောင်းသောညလေး ဖြစ်ပါစေ"
  }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mod10 = (n) => ((n % 10) + 10) % 10;
const pad2 = (n) => String(n).padStart(2, "0");
const isValid2D = (v) => /^\d{2}$/.test(String(v || "").trim());

function getMMTParts(dateObj = new Date()) {
  const mmt = new Date(dateObj.getTime() + 6.5 * 60 * 60 * 1000);
  const y = mmt.getUTCFullYear();
  const m = pad2(mmt.getUTCMonth() + 1);
  const d = pad2(mmt.getUTCDate());
  const hh = pad2(mmt.getUTCHours());
  const mm = pad2(mmt.getUTCMinutes());
  const startOfYear = Date.UTC(y, 0, 1);
  const dayOfYear = Math.floor((mmt.getTime() - startOfYear) / 86400000);
  return {
    dateStr: `${y}-${m}-${d}`,
    displayDate: `${d}-${m}-${y}`,
    timeStr: `${hh}:${mm}`,
    dayOfWeek: mmt.getUTCDay(),
    dayName: MYANMAR_DAYS[mmt.getUTCDay()],
    dayOfYear,
    mmtDate: mmt
  };
}

function getWeekMondayStr(mmtDate) {
  const dow = mmtDate.getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  const mon = new Date(mmtDate.getTime() + diff * 86400000);
  return `${mon.getUTCFullYear()}-${pad2(mon.getUTCMonth() + 1)}-${pad2(mon.getUTCDate())}`;
}

function getNextWeekRange() {
  const { mmtDate } = getMMTParts();
  const dow = mmtDate.getUTCDay();
  const diffToMon = dow === 0 ? 1 : 1 - dow;
  const mon = new Date(mmtDate.getTime() + diffToMon * 86400000);
  const fri = new Date(mon.getTime() + 4 * 86400000);
  const fmt = (dt) =>
    `${dt.getUTCDate()}.${dt.getUTCMonth() + 1}.${dt.getUTCFullYear()}`;
  return `${fmt(mon)} – ${fmt(fri)}`;
}

function resolveMode() {
  if (MANUAL_MODE) return MANUAL_MODE;
  const map = {
    "30 0 * * *": "good_morning",
    "30 14 * * *": "good_night",
    "30 13 * * 0": "weekly_predict",
    "1 3 * * 1-5": "mi_930",
    "15 4 * * 1-5": "morning_predict",
    "31 5 * * 1-5": "result_1201",
    "31 7 * * 1-5": "mi_200",
    "30 8 * * 1-5": "evening_predict",
    "1 10 * * 1-5": "result_430"
  };
  return map[CRON_EXPR] || "morning_predict";
}

function fileToDataUri(filePath) {
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const mime = ext === "jpg" ? "jpeg" : ext;
  const b64 = fs.readFileSync(filePath).toString("base64");
  return `data:image/${mime};base64,${b64}`;
}

function loadLogoDataUri() {
  const candidates = ["logo.jpg", "logo.jpeg", "logo.png", "logo.webp"];
  for (const file of candidates) {
    const full = path.join(__dirname, file);
    if (fs.existsSync(full)) return fileToDataUri(full);
  }
  return "";
}

function loadGreetingBgDataUri(type, dayIndex) {
  const dirs = [
    path.join(__dirname, "greetings", type),
    path.join(__dirname, "greetings")
  ];
  const exts = [".jpg", ".jpeg", ".png", ".webp"];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs
      .readdirSync(dir)
      .filter((f) => exts.includes(path.extname(f).toLowerCase()))
      .sort();
    if (files.length > 0) {
      const picked = files[dayIndex % files.length];
      return fileToDataUri(path.join(dir, picked));
    }
  }
  return "";
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; UPaing2DBot/1.0)",
      Accept: "application/json"
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchLiveData() {
  return fetchJson("https://api.thaistock2d.com/live");
}

async function fetchHistoryRows() {
  const raw = await fetchJson("https://api.thaistock2d.com/2d_result");
  const rows = [];
  if (Array.isArray(raw)) {
    for (const day of raw) {
      const child = Array.isArray(day.child) ? day.child : [];
      const r12 = child.find((c) => String(c.time || "").startsWith("12:01"));
      const r43 = child.find((c) => String(c.time || "").startsWith("16:30"));
      const am = r12 && isValid2D(r12.twod) ? r12.twod : null;
      const pm = r43 && isValid2D(r43.twod) ? r43.twod : null;
      if (am || pm) {
        rows.push({
          date: day.date,
          am,
          pm,
          amSet: r12 ? r12.set : "--",
          amVal: r12 ? r12.value : "--",
          pmSet: r43 ? r43.set : "--",
          pmVal: r43 ? r43.value : "--",
          c0: am ? Number(am[0]) : null,
          c1: am ? Number(am[1]) : null,
          c2: pm ? Number(pm[0]) : null,
          c3: pm ? Number(pm[1]) : null
        });
      }
    }
  }
  rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return rows;
}

async function fetchModernInternet(session) {
  const isMorning = session === "930";
  const timePrefix = isMorning ? "09:30" : "14:00";

  try {
    const live = await fetchLiveData();
    const resArr = Array.isArray(live.result) ? live.result : [];
    const slot = resArr.find((r) => String(r.open_time || "").startsWith(timePrefix));
    if (slot && isValid2D(slot.modern) && isValid2D(slot.internet)) {
      return {
        date: (live.live && live.live.date) || getMMTParts().dateStr,
        modern: slot.modern,
        internet: slot.internet
      };
    }
    const mKey = isMorning ? "modern_930" : "modern_200";
    const iKey = isMorning ? "internet_930" : "internet_200";
    if (isValid2D(live[mKey]) && isValid2D(live[iKey])) {
      return {
        date: (live.live && live.live.date) || getMMTParts().dateStr,
        modern: live[mKey],
        internet: live[iKey]
      };
    }
  } catch (e) {
    console.warn("thaistock2d live check failed:", e.message);
  }

  try {
    const alt = await fetchJson("https://luke.2dboss.com/api/luke/twod-result-live");
    const d = alt.data || alt;
    const modern = isMorning
      ? d.modern_930 || d.m_930 || d.modern930
      : d.modern_200 || d.m_200 || d.modern200;
    const internet = isMorning
      ? d.internet_930 || d.i_930 || d.internet930
      : d.internet_200 || d.i_200 || d.internet200;
    if (isValid2D(modern) && isValid2D(internet)) {
      return {
        date: d.date || getMMTParts().dateStr,
        modern: String(modern),
        internet: String(internet)
      };
    }
  } catch (e) {
    console.warn("2dboss fallback check failed:", e.message);
  }

  return null;
}

// ======================================================
// တစ်ပတ်စာ ကျန်ဂဏန်း + Value (Pw/နက္ခတ်) ဘုံခွဲ Engine
// ======================================================
function computeWeeklyValueAnalysis(rows, todayStr, mmtDate, todayAM, session, headScore, tailScore) {
  const mondayStr = getWeekMondayStr(mmtDate);
  const weekRows = rows.filter((r) => r.date >= mondayStr && r.date <= todayStr);

  const appearedOrder = [];
  const appearedSet = new Set();
  const appearedFreq = Array(10).fill(0);
  const latestDigits = new Set();

  const record2D = (val, isLatest = false) => {
    if (!isValid2D(val)) return;
    const d1 = Number(val[0]);
    const d2 = Number(val[1]);
    [d1, d2].forEach((d) => {
      appearedFreq[d] += 1;
      if (!appearedSet.has(d)) {
        appearedSet.add(d);
        appearedOrder.push(d);
      }
      if (isLatest) latestDigits.add(d);
    });
  };

  let lastResult2D = null;
  for (const r of weekRows) {
    if (r.date < todayStr) {
      if (r.am) {
        record2D(r.am);
        lastResult2D = r.am;
      }
      if (r.pm) {
        record2D(r.pm);
        lastResult2D = r.pm;
      }
    } else if (r.date === todayStr && session === "evening") {
      const amVal = todayAM || r.am;
      if (amVal) {
        record2D(amVal, true);
        lastResult2D = amVal;
      }
    }
  }

  let isFallbackWeek = false;
  if (appearedOrder.length === 0) {
    isFallbackWeek = true;
    const prevRows = rows.filter((r) => r.date < todayStr).slice(-3);
    prevRows.forEach((r, idx) => {
      const isLast = idx === prevRows.length - 1;
      if (r.am) record2D(r.am, isLast && !r.pm);
      if (r.pm) record2D(r.pm, isLast);
    });
  } else if (latestDigits.size === 0 && lastResult2D) {
    latestDigits.add(Number(lastResult2D[0]));
    latestDigits.add(Number(lastResult2D[1]));
  }

  const remainingDigits = [];
  for (let d = 0; d <= 9; d++) {
    if (!appearedSet.has(d)) remainingDigits.push(d);
  }

  const valuePoolFreq = Array(10).fill(0);
  const valuePoolOrder = [];
  const valuePoolSet = new Set();
  const valueBreakdown = [];

  for (const rem of remainingDigits) {
    const rawVals = DIGIT_VALUE_MAP[rem] || [POWER[rem], NATKHAT[rem]];
    const filteredVals = rawVals.filter((v) => appearedSet.has(v));
    valueBreakdown.push({ digit: rem, values: filteredVals });

    filteredVals.forEach((v) => {
      valuePoolFreq[v] += 1;
      if (!valuePoolSet.has(v)) {
        valuePoolSet.add(v);
        valuePoolOrder.push(v);
      }
    });
  }

  const recentRows = rows.slice(-15);
  const remainingRanked = remainingDigits.map((rem) => {
    const rawVals = DIGIT_VALUE_MAP[rem] || [POWER[rem], NATKHAT[rem]];
    const filteredVals = rawVals.filter((v) => appearedSet.has(v));

    let strength = (headScore[rem] + tailScore[rem]) * 0.7;
    strength += filteredVals.length * 4.0;
    filteredVals.forEach((v) => {
      strength += appearedFreq[v] * 1.8;
      if (latestDigits.has(v)) strength += 3.5;
    });
    let absentDays = 0;
    for (let i = recentRows.length - 1; i >= 0; i--) {
      const r = recentRows[i];
      const str = `${r.am || ""}${r.pm || ""}`;
      if (str.includes(String(rem))) break;
      absentDays++;
    }
    strength += Math.min(absentDays, 8) * 1.2;

    return { digit: rem, strength, hitValues: filteredVals };
  });

  remainingRanked.sort((a, b) => b.strength - a.strength);

  let strongRemaining = [];
  let weakRemaining = [];
  if (remainingRanked.length === 1) {
    strongRemaining = [remainingRanked[0].digit];
  } else if (remainingRanked.length > 1) {
    const split = Math.ceil(remainingRanked.length / 2);
    strongRemaining = remainingRanked.slice(0, split).map((x) => x.digit);
    weakRemaining = remainingRanked.slice(split).map((x) => x.digit);
  }

  const valuePairs = [];
  for (let i = 0; i < valuePoolOrder.length; i++) {
    for (let j = i + 1; j < valuePoolOrder.length; j++) {
      const a = valuePoolOrder[i];
      const b = valuePoolOrder[j];
      const pairScore =
        valuePoolFreq[a] * 3 +
        valuePoolFreq[b] * 3 +
        headScore[a] +
        tailScore[b] +
        headScore[b] +
        tailScore[a];
      valuePairs.push({
        num: headScore[a] + tailScore[b] >= headScore[b] + tailScore[a] ? `${a}${b}` : `${b}${a}`,
        a,
        b,
        score: pairScore
      });
    }
  }
  valuePairs.sort((a, b) => b.score - a.score);

  return {
    isFallbackWeek,
    appearedDigits: appearedOrder,
    remainingDigits,
    valueBreakdown,
    valuePool: valuePoolOrder,
    valuePoolSet,
    valuePoolFreq,
    strongRemaining,
    weakRemaining,
    topValuePairs: valuePairs.slice(0, 6).map((p) => p.num)
  };
}

// ======================================================
// 2D ဖော်မြူလာ & မူဆိုက် တွက်ချက်ရေး Engine (Daily + Value)
// ======================================================
function getCell(rows, idx, col) {
  if (idx < 0 || idx >= rows.length) return null;
  const r = rows[idx];
  const val = [r.c0, r.c1, r.c2, r.c3][col];
  return Number.isInteger(val) ? val : null;
}

function addScore(arr, digit, weight) {
  if (Number.isInteger(digit) && digit >= 0 && digit <= 9) {
    arr[digit] += weight;
  }
}

function computeDailyPrediction(rows, live, session) {
  const { dateStr: today, mmtDate } = getMMTParts();
  const completed = rows.filter((r) => r.am && r.pm && r.date !== today);
  const todayRow = rows.find((r) => r.date === today) || {};

  let todayAM = todayRow.am || null;
  if (!todayAM && live && Array.isArray(live.result)) {
    const r12 = live.result.find((x) => String(x.open_time || "").startsWith("12:01"));
    if (r12 && isValid2D(r12.twod)) todayAM = r12.twod;
  }

  const grid = [...completed];
  if (session === "evening") {
    grid.push({
      date: today,
      am: todayAM,
      pm: null,
      c0: todayAM ? Number(todayAM[0]) : null,
      c1: todayAM ? Number(todayAM[1]) : null,
      c2: null,
      c3: null
    });
  } else {
    grid.push({
      date: today,
      am: null,
      pm: null,
      c0: null,
      c1: null,
      c2: null,
      c3: null
    });
  }

  const T = grid.length - 1;
  const headScore = Array(10).fill(1);
  const tailScore = Array(10).fill(1);
  const breakScore = Array(10).fill(1);
  const targetHeadCol = session === "morning" ? 0 : 2;
  const targetTailCol = session === "morning" ? 1 : 3;

  if (session === "evening" && T >= 1) {
    const prevPmHead = getCell(grid, T - 1, 2);
    const curAmHead = getCell(grid, T, 0);
    if (prevPmHead !== null && curAmHead !== null) {
      const predH = mod10(curAmHead - prevPmHead);
      addScore(headScore, predH, 8);
      addScore(headScore, POWER[predH], 4);
      addScore(headScore, NATKHAT[predH], 3);
    }

    const p2 = getCell(grid, T - 1, 2);
    const p3 = getCell(grid, T - 1, 3);
    if (p2 !== null && p3 !== null) {
      const prevBk = mod10(p2 + p3);
      addScore(breakScore, prevBk, 7);
      addScore(breakScore, POWER[prevBk], 6);
      addScore(breakScore, NATKHAT[prevBk], 4);
    }
  }

  if (session === "evening" && T >= 2) {
    const midC0 = getCell(grid, T - 1, 0);
    const midC1 = getCell(grid, T - 1, 1);
    if (midC0 !== null && midC1 !== null) {
      const predH = mod10(midC0 - midC1);
      addScore(headScore, predH, 9);
      addScore(headScore, POWER[predH], 4);
      addScore(headScore, NATKHAT[predH], 3);
    }

    const topC1 = getCell(grid, T - 2, 1);
    const midC2 = getCell(grid, T - 1, 2);
    if (topC1 !== null && midC2 !== null) {
      const predT = mod10(midC2 - topC1);
      addScore(tailScore, predT, 9);
      addScore(tailScore, POWER[predT], 4);
      addScore(tailScore, NATKHAT[predT], 3);
    }
  }

  const steps = [1, 2, 3, 5];
  const scanTargetCol = (tCol, scoreArr) => {
    for (const step of steps) {
      for (let offA = 1; offA <= 3; offA++) {
        for (let colA = 0; colA < 4; colA++) {
          for (let offB = 1; offB <= 3; offB++) {
            for (let colB = 0; colB < 4; colB++) {
              if (offA === offB && colA === colB) continue;

              let exactHits = 0;
              let relatedHits = 0;
              for (let k = 1; k <= 3; k++) {
                const idx = T - k * step;
                const a = getCell(grid, idx - offA, colA);
                const b = getCell(grid, idx - offB, colB);
                const actual = getCell(grid, idx, tCol);
                if (a === null || b === null || actual === null) continue;
                const sum = mod10(a + b);
                if (sum === actual) exactHits++;
                else if (POWER[sum] === actual || NATKHAT[sum] === actual) relatedHits++;
              }

              if (exactHits >= 2 || exactHits + relatedHits >= 3) {
                const curA = getCell(grid, T - offA, colA);
                const curB = getCell(grid, T - offB, colB);
                if (curA !== null && curB !== null) {
                  const pred = mod10(curA + curB);
                  const w = exactHits >= 3 ? 6 : exactHits === 2 ? 3.5 : 2;
                  addScore(scoreArr, pred, w);
                  addScore(scoreArr, POWER[pred], w * 0.45);
                  addScore(scoreArr, NATKHAT[pred], w * 0.35);
                }
              }
            }
          }
        }
      }
    }
  };

  scanTargetCol(targetHeadCol, headScore);
  scanTargetCol(targetTailCol, tailScore);

  const valueInfo = computeWeeklyValueAnalysis(
    rows,
    today,
    mmtDate,
    todayAM,
    session,
    headScore,
    tailScore
  );

  valueInfo.valuePool.forEach((d) => {
    const boost = 3.2 + valueInfo.valuePoolFreq[d] * 1.6;
    addScore(headScore, d, boost);
    addScore(tailScore, d, boost);
  });
  valueInfo.strongRemaining.forEach((d, idx) => {
    const boost = idx === 0 ? 4.8 : 3.4;
    addScore(headScore, d, boost);
    addScore(tailScore, d, boost);
  });

  const recentBreaks = [];
  for (let i = Math.max(0, T - 7); i < T; i++) {
    const h = getCell(grid, i, targetHeadCol);
    const t = getCell(grid, i, targetTailCol);
    if (h !== null && t !== null) recentBreaks.push(mod10(h + t));
  }
  if (recentBreaks.length > 0) {
    const lastBk = recentBreaks[recentBreaks.length - 1];
    addScore(breakScore, lastBk, 5);
    addScore(breakScore, POWER[lastBk], 5.5);
    addScore(breakScore, NATKHAT[lastBk], 3.5);
  }
  if (T >= 5) {
    const wH = getCell(grid, T - 5, targetHeadCol);
    const wT = getCell(grid, T - 5, targetTailCol);
    if (wH !== null && wT !== null) {
      const wBk = mod10(wH + wT);
      addScore(breakScore, wBk, 4.5);
      addScore(breakScore, POWER[wBk], 4);
    }
  }
  if (session === "morning" && T >= 1) {
    const yH = getCell(grid, T - 1, 2);
    const yT = getCell(grid, T - 1, 3);
    if (yH !== null && yT !== null) {
      const yBk = mod10(yH + yT);
      addScore(breakScore, yBk, 5);
      addScore(breakScore, POWER[yBk], 5);
      addScore(breakScore, NATKHAT[yBk], 3);
    }
  }

  const digitTotal = Array.from({ length: 10 }, (_, d) => ({
    d,
    score: headScore[d] + tailScore[d]
  })).sort((a, b) => b.score - a.score);

  const pathee = [digitTotal[0].d, digitTotal[1].d];

  const sortedBreaks = Array.from({ length: 10 }, (_, b) => ({
    b,
    score: breakScore[b]
  })).sort((a, b) => b.score - a.score);

  const primaryBk = sortedBreaks[0].b;
  const secondaryBk =
    breakScore[POWER[primaryBk]] >= sortedBreaks[1].score * 0.85
      ? POWER[primaryBk]
      : sortedBreaks[1].b;
  const breaks = [primaryBk, secondaryBk];

  const strongRemSet = new Set(valueInfo.strongRemaining);
  const candidates = [];
  for (let h = 0; h <= 9; h++) {
    for (let t = 0; t <= 9; t++) {
      const bk = mod10(h + t);
      let s = headScore[h] * 1.15 + tailScore[t] * 1.15 + breakScore[bk] * 0.9;
      if (pathee.includes(h)) s += 2.5;
      if (pathee.includes(t)) s += 2.5;
      if (breaks.includes(bk)) s += 3.0;
      if (mod10(h - t) === 1 || mod10(t - h) === 1) s += 0.6;
      if (POWER[h] === t || NATKHAT[h] === t) s += 0.5;

      if (valueInfo.valuePoolSet.has(h) && valueInfo.valuePoolSet.has(t) && h !== t) {
        s += 5.5;
      }
      if (
        (strongRemSet.has(h) && valueInfo.valuePoolSet.has(t)) ||
        (strongRemSet.has(t) && valueInfo.valuePoolSet.has(h))
      ) {
        s += 3.8;
      }

      candidates.push({ num: `${h}${t}`, h, t, score: s });
    }
  }
  candidates.sort((a, b) => b.score - a.score);

  const mainPick = candidates[0];
  const mainNum = mainPick.num;
  const mainRev = `${mainPick.t}${mainPick.h}`;

  const backups = [];
  const used = new Set([mainNum, mainRev]);
  const addBackup = (numStr) => {
    if (!used.has(numStr) && backups.length < 4) {
      used.add(numStr);
      backups.push(numStr);
    }
  };

  for (const vp of valueInfo.topValuePairs) {
    if (backups.length >= 2) break;
    const rev = `${vp[1]}${vp[0]}`;
    if (!used.has(vp) && !used.has(rev)) {
      used.add(vp);
      used.add(rev);
      backups.push(vp);
    }
  }

  addBackup(`${POWER[mainPick.h]}${mainPick.t}`);
  addBackup(`${mainPick.h}${NATKHAT[mainPick.t]}`);
  for (const c of candidates) {
    if (backups.length >= 4) break;
    const rev = `${c.t}${c.h}`;
    if (!used.has(c.num) && !used.has(rev)) {
      used.add(c.num);
      used.add(rev);
      backups.push(c.num);
    }
  }
  for (const c of candidates) {
    if (backups.length >= 4) break;
    addBackup(c.num);
  }

  return {
    main: mainNum,
    backups,
    pathee,
    breaks,
    valueInfo
  };
}

// ======================================================
// တစ်ပတ်စာ AI Brain ခန့်မှန်းချက် Engine (Weekly)
// ======================================================
function computeWeeklyPrediction(rows) {
  const recent = rows.slice(-45);
  const digitScore = Array(10).fill(0);
  const breakScore = Array(10).fill(0);
  const recentSet = new Set();

  recent.forEach((r, idx) => {
    const recencyWeight = 1 + (idx / Math.max(1, recent.length)) * 1.5;
    const distFromEnd = recent.length - idx;
    const fiveWeekBonus = distFromEnd % 25 <= 4 ? 1.8 : 1.0;
    const w = recencyWeight * fiveWeekBonus;

    [r.am, r.pm].forEach((val) => {
      if (!isValid2D(val)) return;
      if (idx >= recent.length - 5) recentSet.add(val);
      const a = Number(val[0]);
      const b = Number(val[1]);
      digitScore[a] += w;
      digitScore[b] += w;
      digitScore[POWER[a]] += w * 0.25;
      digitScore[POWER[b]] += w * 0.25;

      const bk = mod10(a + b);
      breakScore[bk] += w;
      breakScore[POWER[bk]] += w * 0.4;
    });
  });

  const rankedDigits = Array.from({ length: 10 }, (_, d) => ({
    d,
    score: digitScore[d]
  })).sort((a, b) => b.score - a.score);

  const khwayDigits = rankedDigits.slice(0, 4).map((x) => x.d).sort((a, b) => a - b);
  const strongPathee = [rankedDigits[0].d, rankedDigits[1].d];

  const rankedBreaks = Array.from({ length: 10 }, (_, b) => ({
    b,
    score: breakScore[b]
  })).sort((a, b) => b.score - a.score);

  const topBk = rankedBreaks[0].b;
  const strongBreaks = [topBk, POWER[topBk]].sort((a, b) => a - b);

  const mwayPool = [];
  for (let h = 0; h <= 9; h++) {
    for (let t = 0; t <= 9; t++) {
      const num = `${h}${t}`;
      const bk = mod10(h + t);
      if (h === t) continue;
      let sc = digitScore[h] + digitScore[t] + breakScore[bk] * 1.2;
      if (strongPathee.includes(h) || strongPathee.includes(t)) sc += 15;
      if (strongBreaks.includes(bk)) sc += 18;
      if (khwayDigits.includes(h) && khwayDigits.includes(t)) sc += 10;
      if (recentSet.has(num)) sc -= 20;
      mwayPool.push({ num, rev: `${t}${h}`, score: sc });
    }
  }
  mwayPool.sort((a, b) => b.score - a.score);

  const mway = [];
  const used = new Set();
  for (const item of mwayPool) {
    if (mway.length >= 3) break;
    if (!used.has(item.num) && !used.has(item.rev)) {
      used.add(item.num);
      used.add(item.rev);
      mway.push(item.num);
    }
  }

  return {
    khway: khwayDigits.join(""),
    pathee: strongPathee,
    breaks: strongBreaks,
    mway
  };
}

// ======================================================
// 2D Poster HTML/CSS ဒီဇိုင်း (Dark Neon Purple + Gold)
// ======================================================
function buildBaseHtml(logoUri, bodyContent) {
  const logoHtml = logoUri
    ? `<img src="${logoUri}" class="logo-img" />`
    : `<div class="logo-fallback">UP</div>`;

  const footerLogoHtml = logoUri
    ? `<img src="${logoUri}" class="footer-logo" />`
    : `<div class="footer-logo-fallback">UP</div>`;

  return `<!DOCTYPE html>
<html lang="my">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 800px;
    height: 1000px;
    font-family: 'Padauk', 'Noto Sans Myanmar', 'DejaVu Sans', sans-serif;
    background: #06020f;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    overflow: hidden;
  }
  .canvas {
    position: relative;
    width: 756px;
    height: 956px;
    border-radius: 36px;
    background:
      radial-gradient(circle at 20% 15%, rgba(168, 85, 247, 0.36), transparent 46%),
      radial-gradient(circle at 82% 85%, rgba(147, 51, 234, 0.34), transparent 50%),
      radial-gradient(circle at 50% 48%, rgba(88, 28, 135, 0.28), transparent 62%),
      linear-gradient(155deg, #0b051c 0%, #150930 48%, #090315 100%);
    border: 3px solid #a855f7;
    box-shadow:
      0 0 30px rgba(168, 85, 247, 0.55),
      inset 0 0 28px rgba(168, 85, 247, 0.25);
    padding: 30px 38px 24px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .inner-border {
    position: absolute;
    inset: 14px;
    border-radius: 26px;
    border: 1.5px solid rgba(251, 191, 36, 0.45);
    pointer-events: none;
  }
  .sparkle {
    position: absolute;
    color: #e9d5ff;
    opacity: 0.7;
    font-size: 20px;
    pointer-events: none;
  }
  .sp1 { top: 44px; left: 46px; }
  .sp2 { top: 108px; right: 54px; color: #fbbf24; font-size: 24px; }
  .sp3 { bottom: 120px; left: 50px; color: #c084fc; }
  .sp4 { bottom: 104px; right: 48px; }

  .header { text-align: center; z-index: 2; }
  .brand-row {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 6px;
  }
  .logo-img {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    border: 2.5px solid #c084fc;
    box-shadow: 0 0 16px rgba(192, 132, 252, 0.75);
    object-fit: cover;
  }
  .logo-fallback {
    width: 50px; height: 50px; border-radius: 50%;
    background: linear-gradient(135deg, #9333ea, #4c1d95);
    border: 2.5px solid #c084fc;
    display: flex; align-items: center; justify-content: center;
    font-weight: 800; font-size: 20px; color: #fff;
  }
  .brand-name {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 0.6px;
    background: linear-gradient(90deg, #fde68a, #fbbf24, #f59e0b);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .title {
    font-size: 36px;
    font-weight: 800;
    color: #ffffff;
    line-height: 1.28;
    text-shadow: 0 0 18px rgba(192, 132, 252, 0.65);
  }
  .subtitle-pill {
    display: inline-block;
    margin-top: 8px;
    padding: 5px 24px;
    border-radius: 999px;
    background: rgba(168, 85, 247, 0.22);
    border: 1.5px solid rgba(192, 132, 252, 0.55);
    font-size: 21px;
    font-weight: 700;
    color: #f3e8ff;
  }

  .main-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    z-index: 2;
    gap: 14px;
    margin: 10px 0;
  }

  .hero-box {
    width: 100%;
    max-width: 600px;
    border-radius: 26px;
    background: linear-gradient(180deg, rgba(30, 14, 62, 0.92), rgba(15, 7, 34, 0.96));
    border: 2.5px solid #fbbf24;
    box-shadow:
      0 0 26px rgba(251, 191, 36, 0.28),
      inset 0 0 24px rgba(168, 85, 247, 0.22);
    padding: 16px 22px 12px;
    text-align: center;
  }
  .hero-label {
    font-size: 23px;
    font-weight: 700;
    color: #fbbf24;
    margin-bottom: 4px;
  }
  .hero-number-row {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
  }
  .hero-number {
    font-size: 118px;
    font-weight: 900;
    line-height: 1.0;
    letter-spacing: 6px;
    color: #ffffff;
    text-shadow:
      0 0 22px rgba(192, 132, 252, 0.75),
      0 6px 18px rgba(0, 0, 0, 0.65);
  }
  .r-badge {
    width: 58px;
    height: 58px;
    border-radius: 50%;
    background: linear-gradient(135deg, #fde047, #f59e0b);
    color: #140826;
    font-size: 34px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 20px rgba(251, 191, 36, 0.75);
    margin-top: -14px;
  }

  .section-label {
    font-size: 21px;
    font-weight: 700;
    color: #e9d5ff;
    text-align: center;
    margin-bottom: 6px;
  }
  .backup-row { display: flex; gap: 14px; justify-content: center; }
  .backup-pill {
    min-width: 110px;
    padding: 8px 16px;
    border-radius: 16px;
    background: rgba(139, 92, 246, 0.2);
    border: 2px solid rgba(192, 132, 252, 0.65);
    font-size: 34px;
    font-weight: 800;
    text-align: center;
    color: #ffffff;
    letter-spacing: 2px;
  }

  .meta-grid {
    width: 100%;
    max-width: 600px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .meta-card {
    border-radius: 18px;
    background: rgba(24, 11, 52, 0.85);
    border: 1.8px solid rgba(251, 191, 36, 0.55);
    padding: 10px 16px;
    text-align: center;
  }
  .meta-title {
    font-size: 19px;
    font-weight: 700;
    color: #fde68a;
    margin-bottom: 2px;
  }
  .meta-val {
    font-size: 32px;
    font-weight: 900;
    color: #ffffff;
    letter-spacing: 3px;
  }

  .value-box {
    width: 100%;
    max-width: 600px;
    border-radius: 18px;
    background: rgba(18, 9, 44, 0.9);
    border: 1.8px solid rgba(56, 189, 248, 0.6);
    box-shadow: 0 0 18px rgba(56, 189, 248, 0.16);
    padding: 12px 18px;
  }
  .value-header {
    font-size: 19px;
    font-weight: 800;
    color: #38bdf8;
    text-align: center;
    margin-bottom: 8px;
  }
  .value-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px 16px;
    font-size: 20px;
    font-weight: 700;
    color: #f3e8ff;
  }
  .value-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: rgba(139, 92, 246, 0.14);
    border-radius: 10px;
    padding: 5px 12px;
  }
  .v-lbl { color: #cbd5e1; font-size: 18px; }
  .v-num { color: #ffffff; font-weight: 900; letter-spacing: 1.5px; }
  .v-strong { color: #4ade80; font-weight: 900; letter-spacing: 1.5px; }
  .v-weak { color: #fca5a5; font-weight: 800; letter-spacing: 1.5px; }

  .mi-grid {
    width: 100%;
    max-width: 620px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
  }
  .mi-card {
    border-radius: 26px;
    background: linear-gradient(180deg, rgba(30, 14, 62, 0.92), rgba(15, 7, 34, 0.96));
    border: 2.5px solid #fbbf24;
    box-shadow: 0 0 24px rgba(168, 85, 247, 0.32);
    padding: 28px 20px;
    text-align: center;
  }
  .mi-title {
    font-size: 28px;
    font-weight: 800;
    color: #fbbf24;
    margin-bottom: 12px;
  }
  .mi-num {
    font-size: 112px;
    font-weight: 900;
    line-height: 1.05;
    color: #ffffff;
    text-shadow: 0 0 22px rgba(192, 132, 252, 0.75);
  }

  .weekly-grid {
    width: 100%;
    max-width: 640px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
  }
  .wk-card {
    border-radius: 24px;
    background: linear-gradient(180deg, rgba(30, 14, 62, 0.92), rgba(15, 7, 34, 0.96));
    border: 2px solid rgba(192, 132, 252, 0.7);
    padding: 24px 18px;
    text-align: center;
  }
  .wk-card.gold {
    border-color: #fbbf24;
    box-shadow: 0 0 20px rgba(251, 191, 36, 0.22);
  }
  .wk-title {
    font-size: 24px;
    font-weight: 700;
    color: #fde68a;
    margin-bottom: 10px;
  }
  .wk-val {
    font-size: 48px;
    font-weight: 900;
    color: #ffffff;
    letter-spacing: 3px;
  }
  .wk-val.small { font-size: 36px; letter-spacing: 1px; }

  .footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding-top: 12px;
    border-top: 1px solid rgba(192, 132, 252, 0.3);
    z-index: 2;
  }
  .footer-logo {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 2px solid #a855f7;
    object-fit: cover;
  }
  .footer-logo-fallback {
    width: 40px; height: 40px; border-radius: 50%;
    background: #7e22ce; color: #fff; font-weight: 800;
    display: flex; align-items: center; justify-content: center;
  }
  .footer-link {
    font-size: 23px;
    font-weight: 700;
    color: #38bdf8;
    letter-spacing: 0.4px;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="inner-border"></div>
    <div class="sparkle sp1">✦</div>
    <div class="sparkle sp2">★</div>
    <div class="sparkle sp3">✦</div>
    <div class="sparkle sp4">✦</div>
    ${bodyContent.replace("{{LOGO}}", logoHtml)}
    <div class="footer">
      ${footerLogoHtml}
      <div class="footer-link">${CHANNEL_LINK}</div>
    </div>
  </div>
</body>
</html>`;
}

// ======================================================
// မနက်ပိုင်း / ညပိုင်း နှုတ်ခွန်းဆက် Poster ဒီဇိုင်း
// ======================================================
function buildGreetingHtml(type, logoUri, bgUri, dayName, displayDate, quote) {
  const isMorning = type === "morning";
  const mainLines = quote.main.split("\n").join("<br/>");
  const bottomLines = quote.bottom.split("\n").join("<br/>");

  const builtInMorningSvg = `
    <svg class="scenic-svg" viewBox="0 0 800 1000" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyM" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#134e4a"/>
          <stop offset="35%" stop-color="#1f6f5b"/>
          <stop offset="68%" stop-color="#b45309"/>
          <stop offset="100%" stop-color="#14532d"/>
        </linearGradient>
        <radialGradient id="sunGlow" cx="50%" cy="46%" r="42%">
          <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
          <stop offset="32%" stop-color="#fbbf24" stop-opacity="0.6"/>
          <stop offset="70%" stop-color="#f59e0b" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="waterM" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0f766e" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#064e3b" stop-opacity="0.98"/>
        </linearGradient>
        <linearGradient id="goldStupa" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="50%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#92400e"/>
        </linearGradient>
      </defs>
      <rect width="800" height="1000" fill="url(#skyM)"/>
      <circle cx="400" cy="460" r="340" fill="url(#sunGlow)"/>
      <circle cx="400" cy="460" r="105" fill="#fef9c3" opacity="0.85"/>
      <path d="M0 640 Q200 540 420 620 T800 590 L800 760 L0 760 Z" fill="#065f46" opacity="0.65"/>
      <path d="M0 690 Q240 610 480 680 T800 650 L800 790 L0 790 Z" fill="#064e3b" opacity="0.85"/>
      <g transform="translate(400, 665)" opacity="0.92">
        <rect x="-110" y="0" width="220" height="22" rx="4" fill="url(#goldStupa)"/>
        <rect x="-82" y="-20" width="164" height="22" rx="4" fill="url(#goldStupa)"/>
        <path d="M-56 -20 Q-44 -90 0 -175 Q44 -90 56 -20 Z" fill="url(#goldStupa)"/>
        <polygon points="0,-245 -8,-172 8,-172" fill="#fef08a"/>
        <circle cx="0" cy="-248" r="6" fill="#ffffff"/>
      </g>
      <rect x="0" y="700" width="800" height="300" fill="url(#waterM)"/>
      <ellipse cx="400" cy="760" rx="180" ry="26" fill="#fde047" opacity="0.28"/>
      <ellipse cx="400" cy="830" rx="120" ry="16" fill="#fde047" opacity="0.2"/>
      <g transform="translate(150, 860)">
        <ellipse cx="0" cy="18" rx="72" ry="22" fill="#15803d"/>
        <path d="M0 -36 Q18 -6 0 18 Q-18 -6 0 -36 Z" fill="#fbcfe8"/>
        <path d="M-24 -22 Q-4 -2 0 18 Q-28 12 -24 -22 Z" fill="#f472b6"/>
        <path d="M24 -22 Q4 -2 0 18 Q28 12 24 -22 Z" fill="#f472b6"/>
        <path d="M-42 -4 Q-16 4 0 18 Q-36 22 -42 -4 Z" fill="#ec4899"/>
        <path d="M42 -4 Q16 4 0 18 Q36 22 42 -4 Z" fill="#ec4899"/>
      </g>
      <g transform="translate(650, 875) scale(0.9)">
        <ellipse cx="0" cy="18" rx="72" ry="22" fill="#15803d"/>
        <path d="M0 -36 Q18 -6 0 18 Q-18 -6 0 -36 Z" fill="#fbcfe8"/>
        <path d="M-24 -22 Q-4 -2 0 18 Q-28 12 -24 -22 Z" fill="#f472b6"/>
        <path d="M24 -22 Q4 -2 0 18 Q28 12 24 -22 Z" fill="#f472b6"/>
        <path d="M-42 -4 Q-16 4 0 18 Q-36 22 -42 -4 Z" fill="#ec4899"/>
        <path d="M42 -4 Q16 4 0 18 Q36 22 42 -4 Z" fill="#ec4899"/>
      </g>
      <path d="M0 0 Q140 80 260 20 Q180 120 0 160 Z" fill="#052e16" opacity="0.55"/>
      <path d="M800 0 Q660 80 540 20 Q620 120 800 160 Z" fill="#052e16" opacity="0.55"/>
    </svg>
  `;

  const builtInNightSvg = `
    <svg class="scenic-svg" viewBox="0 0 800 1000" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyN" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#090720"/>
          <stop offset="48%" stop-color="#1e1b4b"/>
          <stop offset="76%" stop-color="#312e81"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
        <radialGradient id="moonGlow" cx="50%" cy="38%" r="36%">
          <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.9"/>
          <stop offset="35%" stop-color="#fde68a" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="1000" fill="url(#skyN)"/>
      <circle cx="400" cy="380" r="280" fill="url(#moonGlow)"/>
      <circle cx="400" cy="380" r="76" fill="#fef9c3" opacity="0.92"/>
      <circle cx="120" cy="140" r="3" fill="#fef08a"/>
      <circle cx="230" cy="210" r="2" fill="#ffffff"/>
      <circle cx="670" cy="160" r="3.5" fill="#fef08a"/>
      <circle cx="590" cy="250" r="2" fill="#ffffff"/>
      <circle cx="160" cy="330" r="2.5" fill="#e0e7ff"/>
      <circle cx="690" cy="360" r="2.5" fill="#fef08a"/>
      <path d="M0 670 Q220 580 440 650 T800 620 L800 760 L0 760 Z" fill="#0f172a" opacity="0.9"/>
      <rect x="0" y="720" width="800" height="280" fill="#020617" opacity="0.92"/>
      <ellipse cx="400" cy="790" rx="160" ry="20" fill="#fde68a" opacity="0.22"/>
      <ellipse cx="400" cy="855" rx="100" ry="14" fill="#fde68a" opacity="0.16"/>
    </svg>
  `;

  const bgLayer = bgUri
    ? `<img src="${bgUri}" class="bg-photo" /><div class="bg-overlay"></div>`
    : `${isMorning ? builtInMorningSvg : builtInNightSvg}<div class="bg-overlay soft"></div>`;

  const footerLogoHtml = logoUri
    ? `<img src="${logoUri}" class="footer-logo" />`
    : `<div class="footer-logo-fallback">UP</div>`;

  return `<!DOCTYPE html>
<html lang="my">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 800px;
    height: 1000px;
    font-family: 'Padauk', 'Noto Sans Myanmar', 'DejaVu Sans', sans-serif;
    background: #090612;
    overflow: hidden;
    position: relative;
  }
  .card {
    position: relative;
    width: 800px;
    height: 1000px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 46px 46px 32px;
  }
  .bg-photo, .scenic-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    z-index: 0;
  }
  .bg-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(0, 0, 0, 0.48) 0%,
      rgba(0, 0, 0, 0.18) 42%,
      rgba(0, 0, 0, 0.28) 68%,
      rgba(0, 0, 0, 0.66) 100%
    );
    z-index: 1;
  }
  .bg-overlay.soft {
    background: linear-gradient(
      180deg,
      rgba(0, 0, 0, 0.36) 0%,
      rgba(0, 0, 0, 0.1) 45%,
      rgba(0, 0, 0, 0.5) 100%
    );
  }
  .frame {
    position: absolute;
    inset: 16px;
    border-radius: 26px;
    border: 2.5px solid rgba(253, 224, 71, 0.65);
    box-shadow: inset 0 0 24px rgba(253, 224, 71, 0.2);
    z-index: 2;
    pointer-events: none;
  }

  .top-section {
    position: relative;
    z-index: 3;
    text-align: center;
  }
  .day-badge {
    display: inline-block;
    padding: 6px 24px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.45);
    border: 1.5px solid rgba(253, 224, 71, 0.75);
    color: #fef08a;
    font-size: 22px;
    font-weight: 700;
    margin-bottom: 14px;
  }
  .greeting-title {
    font-size: 56px;
    font-weight: 900;
    line-height: 1.35;
    color: #fef9c3;
    text-shadow:
      0 3px 0 #78350f,
      -2px -2px 0 #713f12,
      2px -2px 0 #713f12,
      -2px 2px 0 #451a03,
      2px 2px 0 #451a03,
      0 8px 22px rgba(0, 0, 0, 0.85);
  }

  .middle-section {
    position: relative;
    z-index: 3;
    text-align: center;
    padding: 26px 28px;
    border-radius: 28px;
    background: rgba(10, 12, 20, 0.34);
    border: 1.5px solid rgba(254, 240, 138, 0.35);
    backdrop-filter: blur(2px);
  }
  .main-blessing {
    font-size: 46px;
    font-weight: 800;
    line-height: 1.58;
    color: #ffffff;
    text-shadow:
      -2px -2px 0 #451a03,
      2px -2px 0 #451a03,
      -2px 2px 0 #451a03,
      2px 2px 0 #451a03,
      0 6px 18px rgba(0, 0, 0, 0.9);
  }

  .bottom-section {
    position: relative;
    z-index: 3;
    text-align: center;
  }
  .sub-blessing {
    font-size: 34px;
    font-weight: 800;
    line-height: 1.52;
    color: #fef08a;
    text-shadow:
      -2px -2px 0 #451a03,
      2px -2px 0 #451a03,
      -2px 2px 0 #451a03,
      2px 2px 0 #451a03,
      0 5px 16px rgba(0, 0, 0, 0.95);
    margin-bottom: 22px;
  }
  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 8px 22px;
    border-radius: 999px;
    background: rgba(15, 7, 34, 0.72);
    border: 1.5px solid rgba(192, 132, 252, 0.65);
  }
  .footer-logo {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 2px solid #c084fc;
    object-fit: cover;
  }
  .footer-logo-fallback {
    width: 38px; height: 38px; border-radius: 50%;
    background: #7e22ce; color: #fff; font-weight: 800;
    display: flex; align-items: center; justify-content: center;
  }
  .brand-text {
    font-size: 22px;
    font-weight: 700;
    color: #f3e8ff;
  }
</style>
</head>
<body>
  <div class="card">
    ${bgLayer}
    <div class="frame"></div>
    <div class="top-section">
      <div class="day-badge">${dayName}  •  ${displayDate}</div>
      <div class="greeting-title">${quote.title}</div>
    </div>
    <div class="middle-section">
      <div class="main-blessing">${mainLines}</div>
    </div>
    <div class="bottom-section">
      <div class="sub-blessing">${bottomLines}</div>
      <div class="brand-pill">
        ${footerLogoHtml}
        <div class="brand-text">${CHANNEL_NAME}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildDailyPredictHtml(logoUri, sessionLabel, dateStr, pred) {
  const backupHtml = pred.backups
    .map((n) => `<div class="backup-pill">${n}</div>`)
    .join("");

  const vi = pred.valueInfo;
  const remText = vi.remainingDigits.length ? vi.remainingDigits.join("") : "စုံပြီး";
  const poolText = vi.valuePool.length ? vi.valuePool.join("") : "--";
  const strongText = vi.strongRemaining.length ? vi.strongRemaining.join(" / ") : "--";
  const weakText = vi.weakRemaining.length ? vi.weakRemaining.join(" / ") : "--";
  const valueTitle = vi.isFallbackWeek
    ? "AI Value ဘုံခွဲစနစ် (အပတ်သစ်အခြေခံ)"
    : "AI Value ဘုံခွဲသုံးသပ်ချက် (Pw / နက္ခတ်)";

  const body = `
    <div class="header">
      <div class="brand-row">
        {{LOGO}}
        <div class="brand-name">${CHANNEL_NAME}</div>
      </div>
      <div class="title">2D Formula မူဆိုက်</div>
      <div class="subtitle-pill">${dateStr}  •  ${sessionLabel}</div>
    </div>
    <div class="main-content">
      <div class="hero-box">
        <div class="hero-label">★ စိတ်ကြိုက် တစ်ကွက်ကောင်း ★</div>
        <div class="hero-number-row">
          <div class="hero-number">${pred.main}</div>
          <div class="r-badge">R</div>
        </div>
      </div>
      <div>
        <div class="section-label">အရံဂဏန်း (၄) ကွက်</div>
        <div class="backup-row">${backupHtml}</div>
      </div>
      <div class="meta-grid">
        <div class="meta-card">
          <div class="meta-title">ပတ်သီး (၂) လုံး</div>
          <div class="meta-val">${pred.pathee[0]} / ${pred.pathee[1]}</div>
        </div>
        <div class="meta-card">
          <div class="meta-title">ဘရိတ်အရံ</div>
          <div class="meta-val">${pred.breaks[0]} / ${pred.breaks[1]}</div>
        </div>
      </div>
      <div class="value-box">
        <div class="value-header">⚡ ${valueTitle}</div>
        <div class="value-grid">
          <div class="value-item"><span class="v-lbl">ကျန်ဂဏန်း</span><span class="v-num">${remText}</span></div>
          <div class="value-item"><span class="v-lbl">Value ဘုံ</span><span class="v-num">${poolText}</span></div>
          <div class="value-item"><span class="v-lbl">ကျန်အမာ</span><span class="v-strong">${strongText}</span></div>
          <div class="value-item"><span class="v-lbl">အားနည်း</span><span class="v-weak">${weakText}</span></div>
        </div>
      </div>
    </div>
  `;
  return buildBaseHtml(logoUri, body);
}

function buildResultHtml(logoUri, titleText, sessionLabel, dateStr, twod, setVal, valNum) {
  const body = `
    <div class="header">
      <div class="brand-row">
        {{LOGO}}
        <div class="brand-name">${CHANNEL_NAME}</div>
      </div>
      <div class="title">${titleText}</div>
      <div class="subtitle-pill">${dateStr}  •  ${sessionLabel}</div>
    </div>
    <div class="main-content">
      <div class="hero-box" style="padding: 36px 24px;">
        <div class="hero-label">★ ★ ★  OFFICIAL 2D  ★ ★ ★</div>
        <div class="hero-number-row">
          <div class="hero-number" style="font-size: 168px;">${twod}</div>
        </div>
      </div>
      <div class="meta-grid">
        <div class="meta-card">
          <div class="meta-title">SET</div>
          <div class="meta-val" style="font-size: 32px; letter-spacing: 1px;">${setVal || "--"}</div>
        </div>
        <div class="meta-card">
          <div class="meta-title">Value</div>
          <div class="meta-val" style="font-size: 32px; letter-spacing: 1px;">${valNum || "--"}</div>
        </div>
      </div>
    </div>
  `;
  return buildBaseHtml(logoUri, body);
}

function buildModernInternetHtml(logoUri, sessionLabel, dateStr, modern, internet) {
  const body = `
    <div class="header">
      <div class="brand-row">
        {{LOGO}}
        <div class="brand-name">${CHANNEL_NAME}</div>
      </div>
      <div class="title">မော်ဒန် · အင်တာနက်</div>
      <div class="subtitle-pill">${dateStr}  •  ${sessionLabel}</div>
    </div>
    <div class="main-content">
      <div class="mi-grid">
        <div class="mi-card">
          <div class="mi-title">Modern</div>
          <div class="mi-num">${modern}</div>
        </div>
        <div class="mi-card">
          <div class="mi-title">Internet</div>
          <div class="mi-num">${internet}</div>
        </div>
      </div>
    </div>
  `;
  return buildBaseHtml(logoUri, body);
}

function buildWeeklyHtml(logoUri, weekRange, wk) {
  const body = `
    <div class="header">
      <div class="brand-row">
        {{LOGO}}
        <div class="brand-name">${CHANNEL_NAME}</div>
      </div>
      <div class="title">တစ်ပတ်စာ ခန့်မှန်းချက်</div>
      <div class="subtitle-pill">AI Brain  •  ${weekRange}</div>
    </div>
    <div class="main-content">
      <div class="weekly-grid">
        <div class="wk-card gold">
          <div class="wk-title">ခွေပူး</div>
          <div class="wk-val">${wk.khway}</div>
        </div>
        <div class="wk-card">
          <div class="wk-title">ပတ်သီးအားကောင်း</div>
          <div class="wk-val">${wk.pathee[0]} / ${wk.pathee[1]}</div>
        </div>
        <div class="wk-card">
          <div class="wk-title">bk အားကောင်း</div>
          <div class="wk-val">${wk.breaks[0]} / ${wk.breaks[1]}</div>
        </div>
        <div class="wk-card gold">
          <div class="wk-title">မွေးဂဏန်း</div>
          <div class="wk-val small">${wk.mway.join(" - ")}</div>
        </div>
      </div>
    </div>
  `;
  return buildBaseHtml(logoUri, body);
}

async function renderPosterPng(html, width = 800, height = 1000) {
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: "load" });
    const buffer = await page.screenshot({ type: "png" });
    return buffer;
  } finally {
    await browser.close();
  }
}

// ======================================================
// Multi-Channel Public Broadcast Engine
// ======================================================
async function fetchRegisteredChannels() {
  try {
    const res = await fetch(`${WORKER_URL}/channels`, {
      headers: { Authorization: `Bearer ${BOT_TOKEN}` }
    });
    if (!res.ok) {
      console.warn("Could not fetch registered channels:", res.status);
      return [];
    }
    const data = await res.json();
    return Array.isArray(data.channels) ? data.channels : [];
  } catch (e) {
    console.warn("Worker channel fetch error:", e.message);
    return [];
  }
}

async function removeDeadChannel(chatId) {
  try {
    await fetch(`${WORKER_URL}/remove-channel`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${BOT_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ chat_id: chatId })
    });
    console.log("Removed dead channel from KV:", chatId);
  } catch (e) {
    console.warn("Failed to remove dead channel:", e.message);
  }
}

async function sendPhotoBuffer(chatId, pngBuffer, caption) {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("caption", caption);
  form.append("parse_mode", "HTML");
  form.append("photo", new Blob([pngBuffer], { type: "image/png" }), "poster.png");

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
    method: "POST",
    body: form
  });
  return res.json();
}

async function sendPhotoByFileId(chatId, fileId, caption) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: String(chatId),
      photo: fileId,
      caption,
      parse_mode: "HTML"
    })
  });
  return res.json();
}

async function sendTelegramPhoto(pngBuffer, caption) {
  if (!BOT_TOKEN) throw new Error("BOT_TOKEN is missing!");

  const sentChatIds = new Set();
  let cachedFileId = null;
  let successCount = 0;

  // ၁။ ပင်မ Channel (@upaing2D3Dchannell) ဆီ အရင်တင်ပြီး file_id ယူမည်
  const mainRes = await sendPhotoBuffer(CHANNEL_ID, pngBuffer, caption);
  if (mainRes.ok && mainRes.result) {
    successCount++;
    sentChatIds.add(String(CHANNEL_ID));
    if (mainRes.result.chat && mainRes.result.chat.id) {
      sentChatIds.add(String(mainRes.result.chat.id));
    }
    const photos = Array.isArray(mainRes.result.photo) ? mainRes.result.photo : [];
    if (photos.length > 0) {
      cachedFileId = photos[photos.length - 1].file_id;
    }
    console.log("Posted to Main Channel! Message ID:", mainRes.result.message_id);
  } else {
    console.error("Main Channel post failed:", JSON.stringify(mainRes));
  }

  // ၂။ Public Bot ကို Admin ခန့်ထားသော တခြား Channel အားလုံးဆီ ဆက်တိုက်ဖြန့်တင်မည်
  const extraChannels = await fetchRegisteredChannels();
  console.log(`Found ${extraChannels.length} registered public channels.`);

  for (const rawId of extraChannels) {
    const cid = String(rawId).trim();
    if (!cid || sentChatIds.has(cid)) continue;
    sentChatIds.add(cid);

    try {
      const res = cachedFileId
        ? await sendPhotoByFileId(cid, cachedFileId, caption)
        : await sendPhotoBuffer(cid, pngBuffer, caption);

      if (res.ok) {
        successCount++;
        if (!cachedFileId && res.result && Array.isArray(res.result.photo) && res.result.photo.length) {
          cachedFileId = res.result.photo[res.result.photo.length - 1].file_id;
        }
      } else {
        console.warn(`Failed to post to ${cid}:`, res.error_code, res.description);
        if (
          res.error_code === 403 ||
          (res.error_code === 400 &&
            /chat not found|need administrator rights|not enough rights|CHANNEL_PRIVATE/i.test(
              res.description || ""
            ))
        ) {
          await removeDeadChannel(cid);
        }
      }
    } catch (e) {
      console.warn(`Error sending to ${cid}:`, e.message);
    }

    await sleep(120);
  }

  if (successCount === 0) {
    throw new Error("Failed to post to any channel!");
  }
  console.log(`Broadcast completed! Total channels posted: ${successCount}`);
}

async function pollOfficialResult(timePrefix, isManual) {
  const maxTries = isManual ? 1 : 12;
  for (let i = 0; i < maxTries; i++) {
    const live = await fetchLiveData();
    const isHoliday = live.holiday && String(live.holiday.status) === "1";
    if (isHoliday && !isManual) return { skip: true, reason: "Thai Stock Holiday" };

    const list = Array.isArray(live.result) ? live.result : [];
    const slot = list.find((r) => String(r.open_time || "").startsWith(timePrefix));
    if (slot && isValid2D(slot.twod)) {
      return {
        date: (live.live && live.live.date) || getMMTParts().dateStr,
        twod: slot.twod,
        set: slot.set,
        value: slot.value
      };
    }
    if (i < maxTries - 1) await sleep(15000);
  }

  if (isManual) {
    const rows = await fetchHistoryRows();
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (timePrefix === "12:01" && r.am) {
        return { date: r.date, twod: r.am, set: r.amSet, value: r.amVal };
      }
      if (timePrefix === "16:30" && r.pm) {
        return { date: r.date, twod: r.pm, set: r.pmSet, value: r.pmVal };
      }
    }
  }
  return { skip: true, reason: "Result not ready" };
}

function buildFooterCaption() {
  return (
    `📣 <b>${CHANNEL_NAME}</b>\n` +
    `🔗 ${CHANNEL_URL}\n` +
    `🤖 မိမိ Channel တွင် Auto တင်ရန်: ${BOT_USERNAME}`
  );
}

async function main() {
  const mode = resolveMode();
  const isManual = Boolean(MANUAL_MODE);
  const { dateStr, displayDate, dayName, dayOfYear } = getMMTParts();
  const logoUri = loadLogoDataUri();

  console.log(`Running Mode: ${mode} (Manual: ${isManual}, Date: ${dateStr})`);

  // ၀။ မနက်ပိုင်း / ညပိုင်း နှုတ်ခွန်းဆက် Poster
  if (mode === "good_morning" || mode === "good_night") {
    const isMorning = mode === "good_morning";
    const type = isMorning ? "morning" : "night";
    const list = isMorning ? MORNING_QUOTES : NIGHT_QUOTES;
    const quote = list[dayOfYear % list.length];
    const bgUri = loadGreetingBgDataUri(type, dayOfYear);

    const html = buildGreetingHtml(
      type,
      logoUri,
      bgUri,
      dayName,
      displayDate,
      quote
    );
    const png = await renderPosterPng(html, 800, 1000);
    const icon = isMorning ? "🌅" : "🌙";
    const caption =
      `${icon} <b>${quote.title}</b>\n` +
      `📅 <b>${dayName} • ${displayDate}</b>\n\n` +
      `🙏 ${quote.main.replace(/\n/g, " ")}\n` +
      `✨ ${quote.bottom.replace(/\n/g, " ")}\n\n` +
      buildFooterCaption();

    await sendTelegramPhoto(png, caption);
    return;
  }

  // ၁။ မနက် / ညနေ တွက်ဂဏန်း (Pw/နက္ခတ် Value ဘုံခွဲစနစ် အပါအဝင်)
  if (mode === "morning_predict" || mode === "evening_predict") {
    const [live, rows] = await Promise.all([fetchLiveData(), fetchHistoryRows()]);
    const isHoliday = live.holiday && String(live.holiday.status) === "1";
    if (isHoliday && !isManual) {
      console.log("Skipping: Stock market holiday.");
      return;
    }

    const session = mode === "morning_predict" ? "morning" : "evening";
    const sessionLabel =
      session === "morning" ? "မနက်ပိုင်း (12:01)" : "ညနေပိုင်း (4:30)";
    const pred = computeDailyPrediction(rows, live, session);
    const vi = pred.valueInfo;

    const html = buildDailyPredictHtml(logoUri, sessionLabel, dateStr, pred);
    const png = await renderPosterPng(html, 800, 1000);

    const appearedStr = vi.appearedDigits.length ? vi.appearedDigits.join("") : "--";
    const remStr = vi.remainingDigits.length ? vi.remainingDigits.join("") : "စုံပြီး";
    const poolStr = vi.valuePool.length ? vi.valuePool.join("") : "--";
    const strongStr = vi.strongRemaining.length ? vi.strongRemaining.join("/") : "--";
    const weakStr = vi.weakRemaining.length ? vi.weakRemaining.join("/") : "--";
    const pairsStr = vi.topValuePairs.length ? vi.topValuePairs.join(" - ") : "--";

    const caption =
      `🎯 <b>2D Formula မူဆိုက်</b>\n` +
      `📅 <b>${dateStr} • ${sessionLabel}</b>\n\n` +
      `⭐ <b>စိတ်ကြိုက် တစ်ကွက်ကောင်း:</b> <code>${pred.main}R</code>\n` +
      `🔷 <b>အရံဂဏန်း (၄) ကွက်:</b> ${pred.backups.join(", ")}\n` +
      `🔄 <b>ပတ်သီး (၂) လုံး:</b> ${pred.pathee[0]} / ${pred.pathee[1]}\n` +
      `💥 <b>ဘရိတ်အရံ:</b> ${pred.breaks[0]} / ${pred.breaks[1]}\n\n` +
      `🧠 <b>AI Value ဘုံခွဲသုံးသပ်ချက်</b>\n` +
      `• ထွက်ပြီးဂဏန်း: <code>${appearedStr}</code> | ကျန်: <code>${remStr}</code>\n` +
      `• Value ဘုံဂဏန်း: <code>${poolStr}</code>\n` +
      `• ကျန်ဂဏန်းအမာ: <b>${strongStr}</b> | အားနည်း: ${weakStr}\n` +
      `• Value ခွေတွဲ: ${pairsStr}\n\n` +
      buildFooterCaption();

    await sendTelegramPhoto(png, caption);
    return;
  }

  // ၂။ 12:01 / 4:30 ထွက်ဂဏန်း
  if (mode === "result_1201" || mode === "result_430") {
    const isMorning = mode === "result_1201";
    const timePrefix = isMorning ? "12:01" : "16:30";
    const res = await pollOfficialResult(timePrefix, isManual);
    if (res.skip) {
      console.log("Skipping result post:", res.reason);
      return;
    }

    const titleText = isMorning ? "မနက်ပိုင်း ထွက်ဂဏန်း" : "ညနေပိုင်း ထွက်ဂဏန်း";
    const sessionLabel = isMorning ? "မနက်ပိုင်း (12:01)" : "ညနေပိုင်း (4:30)";
    const html = buildResultHtml(
      logoUri,
      titleText,
      sessionLabel,
      res.date,
      res.twod,
      res.set,
      res.value
    );
    const png = await renderPosterPng(html, 800, 1000);
    const caption =
      `🎉 <b>${titleText}: ${res.twod}</b>\n` +
      `📅 <b>${res.date} • ${sessionLabel}</b>\n` +
      `📊 SET: <code>${res.set}</code> | Value: <code>${res.value}</code>\n\n` +
      buildFooterCaption();

    await sendTelegramPhoto(png, caption);
    return;
  }

  // ၃။ 9:30 / 2:00 မော်ဒန် · အင်တာနက်
  if (mode === "mi_930" || mode === "mi_200") {
    const isMorning = mode === "mi_930";
    const sessionKey = isMorning ? "930" : "200";
    let mi = null;
    const tries = isManual ? 2 : 10;
    for (let i = 0; i < tries; i++) {
      mi = await fetchModernInternet(sessionKey);
      if (mi) break;
      if (i < tries - 1) await sleep(15000);
    }
    if (!mi) {
      console.log("Modern/Internet data unavailable today. Skipping.");
      return;
    }

    const sessionLabel = isMorning ? "မနက်ပိုင်း (9:30 AM)" : "ညနေပိုင်း (2:00 PM)";
    const html = buildModernInternetHtml(
      logoUri,
      sessionLabel,
      mi.date,
      mi.modern,
      mi.internet
    );
    const png = await renderPosterPng(html, 800, 1000);
    const caption =
      `⚡ <b>မော်ဒန် · အင်တာနက်</b>\n` +
      `📅 <b>${mi.date} • ${sessionLabel}</b>\n\n` +
      `🔹 <b>Modern:</b> <code>${mi.modern}</code>\n` +
      `🔹 <b>Internet:</b> <code>${mi.internet}</code>\n\n` +
      buildFooterCaption();

    await sendTelegramPhoto(png, caption);
    return;
  }

  // ၄။ တစ်ပတ်စာ AI Brain ခန့်မှန်းချက်
  if (mode === "weekly_predict") {
    const rows = await fetchHistoryRows();
    const wk = computeWeeklyPrediction(rows);
    const weekRange = getNextWeekRange();
    const html = buildWeeklyHtml(logoUri, weekRange, wk);
    const png = await renderPosterPng(html, 800, 1000);
    const caption =
      `🧠 <b>AI Brain • တစ်ပတ်စာ ခန့်မှန်းချက်</b>\n` +
      `📅 <b>${weekRange}</b>\n\n` +
      `🔢 <b>ခွေပူး:</b> <code>${wk.khway}</code> ခွေပူး\n` +
      `🔥 <b>ပတ်သီးအားကောင်း:</b> ${wk.pathee[0]} / ${wk.pathee[1]}\n` +
      `💥 <b>bk အားကောင်း:</b> ${wk.breaks[0]} / ${wk.breaks[1]}\n` +
      `🎯 <b>မွေးဂဏန်း:</b> (${wk.mway.join(" - ")}) မွေး\n\n` +
      buildFooterCaption();

    await sendTelegramPhoto(png, caption);
    return;
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
