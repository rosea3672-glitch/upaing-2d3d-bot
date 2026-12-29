const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

// === အခြေခံ Setting များ ===
const BOT_TOKEN = process.env.BOT_TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID || "@upaing2D3Dchannell";
const CHANNEL_NAME = "UPaing 2D/3D Channel";
const CHANNEL_LINK = "t.me/upaing2D3Dchannell";
const CHANNEL_URL = "https://t.me/upaing2D3Dchannell";

const CRON_EXPR = (process.env.CRON_EXPR || "").trim();
const MANUAL_MODE = (process.env.MANUAL_MODE || "").trim();

const POWER = [5, 6, 7, 8, 9, 0, 1, 2, 3, 4];
const NATKHAT = { 0: 7, 7: 0, 1: 8, 8: 1, 2: 4, 4: 2, 3: 5, 5: 3, 6: 9, 9: 6 };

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
  return {
    dateStr: `${y}-${m}-${d}`,
    displayDate: `${d}-${m}-${y}`,
    timeStr: `${hh}:${mm}`,
    dayOfWeek: mmt.getUTCDay(),
    mmtDate: mmt
  };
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

function loadLogoDataUri() {
  const candidates = ["logo.jpg", "logo.jpeg", "logo.png", "logo.webp"];
  for (const file of candidates) {
    const full = path.join(__dirname, file);
    if (fs.existsSync(full)) {
      const ext = path.extname(file).slice(1).toLowerCase();
      const mime = ext === "jpg" ? "jpeg" : ext;
      const b64 = fs.readFileSync(full).toString("base64");
      return `data:image/${mime};base64,${b64}`;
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
// 2D ဖော်မြူလာ & မူဆိုက် တွက်ချက်ရေး Engine (Daily)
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
  const today = getMMTParts().dateStr;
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

  // (၁) အပတ်စဉ် ၅ ရက်ခြား မူဆိုက်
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

  // (၂) ၃ ရက်ခြား မူဆိုက်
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

  // (၃) Auto Multi-Pattern Scanner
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

  // (၄) ဘရိတ်မူ စစ်ဆေးခြင်း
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

  // (၅) ပတ်သီး (၂) လုံး & ဘရိတ်အရံ (၂) လုံး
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

  // (၆) စိတ်ကြိုက် (၁) ကွက် + အရံ (၄) ကွက်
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
    breaks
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
// Poster HTML/CSS ဒီဇိုင်း (Dark Neon Purple + Gold)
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
    height: 940px;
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
    width: 760px;
    height: 900px;
    border-radius: 36px;
    background:
      radial-gradient(circle at 20% 15%, rgba(168, 85, 247, 0.36), transparent 46%),
      radial-gradient(circle at 82% 85%, rgba(147, 51, 234, 0.34), transparent 50%),
      radial-gradient(circle at 50% 48%, rgba(88, 28, 135, 0.28), transparent 62%),
      linear-gradient(155deg, #0b051c 0%, #150930 48%, #090315 100%);
    border: 3px solid #a855f7;
    box-shadow:
      0 0 32px rgba(168, 85, 247, 0.55),
      inset 0 0 28px rgba(168, 85, 247, 0.25);
    padding: 34px 40px 28px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .inner-border {
    position: absolute;
    inset: 12px;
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
  .sp1 { top: 44px; left: 48px; }
  .sp2 { top: 110px; right: 56px; color: #fbbf24; font-size: 24px; }
  .sp3 { bottom: 130px; left: 54px; color: #c084fc; }
  .sp4 { bottom: 105px; right: 52px; }

  .header { text-align: center; z-index: 2; }
  .brand-row {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 10px;
  }
  .logo-img {
    width: 58px;
    height: 58px;
    border-radius: 50%;
    border: 2.5px solid #c084fc;
    box-shadow: 0 0 16px rgba(192, 132, 252, 0.75);
    object-fit: cover;
  }
  .logo-fallback {
    width: 58px; height: 58px; border-radius: 50%;
    background: linear-gradient(135deg, #9333ea, #4c1d95);
    border: 2.5px solid #c084fc;
    display: flex; align-items: center; justify-content: center;
    font-weight: 800; font-size: 24px; color: #fff;
  }
  .brand-name {
    font-size: 32px;
    font-weight: 800;
    letter-spacing: 0.6px;
    background: linear-gradient(90deg, #fde68a, #fbbf24, #f59e0b);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    text-shadow: 0 2px 14px rgba(251, 191, 36, 0.25);
  }
  .title {
    font-size: 40px;
    font-weight: 800;
    color: #ffffff;
    line-height: 1.35;
    text-shadow: 0 0 18px rgba(192, 132, 252, 0.65);
    margin-top: 4px;
  }
  .subtitle-pill {
    display: inline-block;
    margin-top: 10px;
    padding: 7px 26px;
    border-radius: 999px;
    background: rgba(168, 85, 247, 0.22);
    border: 1.5px solid rgba(192, 132, 252, 0.55);
    font-size: 23px;
    font-weight: 700;
    color: #f3e8ff;
    letter-spacing: 0.4px;
  }

  .main-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    z-index: 2;
    gap: 20px;
    margin: 14px 0;
  }

  .hero-box {
    width: 100%;
    max-width: 590px;
    border-radius: 28px;
    background: linear-gradient(180deg, rgba(30, 14, 62, 0.92), rgba(15, 7, 34, 0.96));
    border: 2.5px solid #fbbf24;
    box-shadow:
      0 0 26px rgba(251, 191, 36, 0.28),
      inset 0 0 24px rgba(168, 85, 247, 0.22);
    padding: 22px 24px 18px;
    text-align: center;
  }
  .hero-label {
    font-size: 26px;
    font-weight: 700;
    color: #fbbf24;
    margin-bottom: 6px;
  }
  .hero-number-row {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
  }
  .hero-number {
    font-size: 138px;
    font-weight: 900;
    line-height: 1.02;
    letter-spacing: 6px;
    color: #ffffff;
    text-shadow:
      0 0 22px rgba(192, 132, 252, 0.75),
      0 6px 18px rgba(0, 0, 0, 0.65);
  }
  .r-badge {
    width: 66px;
    height: 66px;
    border-radius: 50%;
    background: linear-gradient(135deg, #fde047, #f59e0b);
    color: #140826;
    font-size: 38px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 20px rgba(251, 191, 36, 0.75);
    margin-top: -18px;
  }

  .section-label {
    font-size: 24px;
    font-weight: 700;
    color: #e9d5ff;
    text-align: center;
    margin-bottom: 10px;
  }
  .backup-row { display: flex; gap: 18px; justify-content: center; }
  .backup-pill {
    min-width: 112px;
    padding: 12px 16px;
    border-radius: 18px;
    background: rgba(139, 92, 246, 0.2);
    border: 2px solid rgba(192, 132, 252, 0.65);
    box-shadow: 0 0 14px rgba(168, 85, 247, 0.25);
    font-size: 40px;
    font-weight: 800;
    text-align: center;
    color: #ffffff;
    letter-spacing: 2px;
  }

  .meta-grid {
    width: 100%;
    max-width: 590px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }
  .meta-card {
    border-radius: 20px;
    background: rgba(24, 11, 52, 0.85);
    border: 1.8px solid rgba(251, 191, 36, 0.55);
    padding: 14px 18px;
    text-align: center;
  }
  .meta-title {
    font-size: 22px;
    font-weight: 700;
    color: #fde68a;
    margin-bottom: 4px;
  }
  .meta-val {
    font-size: 38px;
    font-weight: 900;
    color: #ffffff;
    letter-spacing: 3px;
  }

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
    box-shadow: 0 0 18px rgba(168, 85, 247, 0.25);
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
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2px solid #a855f7;
    object-fit: cover;
  }
  .footer-logo-fallback {
    width: 44px; height: 44px; border-radius: 50%;
    background: #7e22ce; color: #fff; font-weight: 800;
    display: flex; align-items: center; justify-content: center;
  }
  .footer-link {
    font-size: 25px;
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

function buildDailyPredictHtml(logoUri, sessionLabel, dateStr, pred) {
  const backupHtml = pred.backups
    .map((n) => `<div class="backup-pill">${n}</div>`)
    .join("");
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

async function renderPosterPng(html) {
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 800, height: 940, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: "load" });
    const buffer = await page.screenshot({ type: "png" });
    return buffer;
  } finally {
    await browser.close();
  }
}

async function sendTelegramPhoto(pngBuffer, caption) {
  if (!BOT_TOKEN) throw new Error("BOT_TOKEN is missing!");
  const form = new FormData();
  form.append("chat_id", CHANNEL_ID);
  form.append("caption", caption);
  form.append("parse_mode", "HTML");
  form.append("photo", new Blob([pngBuffer], { type: "image/png" }), "poster.png");

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
    method: "POST",
    body: form
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(`Telegram API Error: ${JSON.stringify(data)}`);
  }
  console.log("Posted successfully! Message ID:", data.result.message_id);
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

async function main() {
  const mode = resolveMode();
  const isManual = Boolean(MANUAL_MODE);
  const { dateStr } = getMMTParts();
  const logoUri = loadLogoDataUri();

  console.log(`Running Mode: ${mode} (Manual: ${isManual}, Date: ${dateStr})`);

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

    const html = buildDailyPredictHtml(logoUri, sessionLabel, dateStr, pred);
    const png = await renderPosterPng(html);
    const caption =
      `🎯 <b>2D Formula မူဆိုက်</b>\n` +
      `📅 <b>${dateStr} • ${sessionLabel}</b>\n\n` +
      `⭐ <b>စိတ်ကြိုက် တစ်ကွက်ကောင်း:</b> <code>${pred.main}R</code>\n` +
      `🔷 <b>အရံဂဏန်း (၄) ကွက်:</b> ${pred.backups.join(", ")}\n` +
      `🔄 <b>ပတ်သီး (၂) လုံး:</b> ${pred.pathee[0]} / ${pred.pathee[1]}\n` +
      `💥 <b>ဘရိတ်အရံ:</b> ${pred.breaks[0]} / ${pred.breaks[1]}\n\n` +
      `📣 <b>${CHANNEL_NAME}</b>\n` +
      `🔗 ${CHANNEL_URL}`;

    await sendTelegramPhoto(png, caption);
    return;
  }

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
    const png = await renderPosterPng(html);
    const caption =
      `🎉 <b>${titleText}: ${res.twod}</b>\n` +
      `📅 <b>${res.date} • ${sessionLabel}</b>\n` +
      `📊 SET: <code>${res.set}</code> | Value: <code>${res.value}</code>\n\n` +
      `📣 <b>${CHANNEL_NAME}</b>\n` +
      `🔗 ${CHANNEL_URL}`;

    await sendTelegramPhoto(png, caption);
    return;
  }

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
    const png = await renderPosterPng(html);
    const caption =
      `⚡ <b>မော်ဒန် · အင်တာနက်</b>\n` +
      `📅 <b>${mi.date} • ${sessionLabel}</b>\n\n` +
      `🔹 <b>Modern:</b> <code>${mi.modern}</code>\n` +
      `🔹 <b>Internet:</b> <code>${mi.internet}</code>\n\n` +
      `📣 <b>${CHANNEL_NAME}</b>\n` +
      `🔗 ${CHANNEL_URL}`;

    await sendTelegramPhoto(png, caption);
    return;
  }

  if (mode === "weekly_predict") {
    const rows = await fetchHistoryRows();
    const wk = computeWeeklyPrediction(rows);
    const weekRange = getNextWeekRange();
    const html = buildWeeklyHtml(logoUri, weekRange, wk);
    const png = await renderPosterPng(html);
    const caption =
      `🧠 <b>AI Brain • တစ်ပတ်စာ ခန့်မှန်းချက်</b>\n` +
      `📅 <b>${weekRange}</b>\n\n` +
      `🔢 <b>ခွေပူး:</b> <code>${wk.khway}</code> ခွေပူး\n` +
      `🔥 <b>ပတ်သီးအားကောင်း:</b> ${wk.pathee[0]} / ${wk.pathee[1]}\n` +
      `💥 <b>bk အားကောင်း:</b> ${wk.breaks[0]} / ${wk.breaks[1]}\n` +
      `🎯 <b>မွေးဂဏန်း:</b> (${wk.mway.join(" - ")}) မွေး\n\n` +
      `📣 <b>${CHANNEL_NAME}</b>\n` +
      `🔗 ${CHANNEL_URL}`;

    await sendTelegramPhoto(png, caption);
    return;
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
