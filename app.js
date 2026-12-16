/* Gamify: retro RPG hero tracker. All data stays in localStorage on this device. */
(function () {
  "use strict";

  var KEY = "gamify.v1";
  var APP_ID = "gamify";
  var TZ = "America/New_York";
  var ROLLOVER_HOUR = 4;

  var STATS = [
    { id: "STR", name: "Strength", desc: "Lifting & workouts", color: "#F0645A" },
    { id: "VIT", name: "Vitality", desc: "Nutrition, sleep, steps, water", color: "#5EE09A" },
    { id: "INT", name: "Intelligence", desc: "Exam study & learning", color: "#5AA9FF" },
    { id: "DIS", name: "Discipline", desc: "Consistency & doing the hard thing", color: "#C9D1E8" },
    { id: "WEALTH", name: "Wealth", desc: "Saving, budgeting, income work", color: "#F2C14E" },
    { id: "CHA", name: "Charisma", desc: "Social, dates, networking, sales", color: "#D98CF0" }
  ];
  var STAT_IDS = STATS.map(function (s) { return s.id; });
  function statDef(id) { for (var i = 0; i < STATS.length; i++) if (STATS[i].id === id) return STATS[i]; return null; }

  /* Evolution tiers. Each tier-up also needs every stat at or above floor (balance gate). */
  var TIERS = [
    { tier: 1, name: "Novice", min: 1, floor: 1 },
    { tier: 2, name: "Adventurer", min: 5, floor: 2 },
    { tier: 3, name: "Veteran", min: 10, floor: 5 },
    { tier: 4, name: "Legend", min: 20, floor: 10 }
  ];
  var HARMONY_MAX_BONUS = 0.20;

  var SLOTS = ["weapon", "armor", "helm", "accessory"];
  var RARITY = {
    common: { name: "Common", color: "#B8C0D8", bonus: 0.03 },
    rare: { name: "Rare", color: "#5AA9FF", bonus: 0.05 },
    epic: { name: "Epic", color: "#C77DFF", bonus: 0.08 },
    legendary: { name: "Legendary", color: "#FFB347", bonus: 0.12 }
  };

  /* Original gear. shape picks the pixel overlay drawn on the sprite. */
  var ITEMS = [
    { id: "w_oak", slot: "weapon", name: "Oak Training Blade", rarity: "common", stat: "STR", shape: "sword", color: "#B98A52" },
    { id: "w_iron", slot: "weapon", name: "Iron Broadsword", rarity: "rare", stat: "STR", shape: "sword", color: "#C9D1E8" },
    { id: "w_quill", slot: "weapon", name: "Scholar's Quillstaff", rarity: "rare", stat: "INT", shape: "staff", color: "#5AA9FF" },
    { id: "w_ember", slot: "weapon", name: "Emberbrand", rarity: "epic", stat: "STR", shape: "sword", color: "#FF7A3D" },
    { id: "w_star", slot: "weapon", name: "Starlit Rod", rarity: "epic", stat: "INT", shape: "staff", color: "#D98CF0" },
    { id: "w_dawn", slot: "weapon", name: "Dawnbreaker Greatsword", rarity: "legendary", stat: "DIS", shape: "sword", color: "#FFE27A" },
    { id: "a_linen", slot: "armor", name: "Linen Jerkin", rarity: "common", stat: "VIT", shape: "vest", color: "#C8B48A" },
    { id: "a_leather", slot: "armor", name: "Hard Leather Coat", rarity: "common", stat: "DIS", shape: "vest", color: "#8A5A34" },
    { id: "a_scale", slot: "armor", name: "Harbor Scale Mail", rarity: "rare", stat: "VIT", shape: "plate", color: "#4FB3A9" },
    { id: "a_silk", slot: "armor", name: "Merchant's Silk Vest", rarity: "rare", stat: "WEALTH", shape: "vest", color: "#3FAE6A" },
    { id: "a_knight", slot: "armor", name: "Knight's Plate", rarity: "epic", stat: "DIS", shape: "plate", color: "#D6DDF2" },
    { id: "a_aurora", slot: "armor", name: "Aurora Cuirass", rarity: "legendary", stat: "VIT", shape: "plate", color: "#7CF5D0" },
    { id: "h_cap", slot: "helm", name: "Wool Cap", rarity: "common", stat: "VIT", shape: "cap", color: "#A0453A" },
    { id: "h_band", slot: "helm", name: "Bard's Feathered Hat", rarity: "rare", stat: "CHA", shape: "hat", color: "#7B4BC4" },
    { id: "h_iron", slot: "helm", name: "Iron Helm", rarity: "rare", stat: "DIS", shape: "helm", color: "#AEB7D0" },
    { id: "h_circlet", slot: "helm", name: "Sage's Circlet", rarity: "epic", stat: "INT", shape: "circlet", color: "#8FD3FF" },
    { id: "h_crown", slot: "helm", name: "Gilded Circlet", rarity: "legendary", stat: "WEALTH", shape: "circlet", color: "#FFD34D" },
    { id: "c_charm", slot: "accessory", name: "Lucky Pebble Charm", rarity: "common", stat: "CHA", shape: "charm", color: "#9AA3BF" },
    { id: "c_coin", slot: "accessory", name: "Copper Coin Pendant", rarity: "common", stat: "WEALTH", shape: "charm", color: "#C8803C" },
    { id: "c_ring", slot: "accessory", name: "Silver Signet", rarity: "rare", stat: "CHA", shape: "charm", color: "#DDE3F5" },
    { id: "c_amulet", slot: "accessory", name: "Tideglass Amulet", rarity: "epic", stat: "VIT", shape: "charm", color: "#4FD1E8" },
    { id: "c_seal", slot: "accessory", name: "Trader's Seal", rarity: "legendary", stat: "WEALTH", shape: "charm", color: "#FFD34D" }
  ];
  function itemDef(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }

  /* Starter actions (generic wording; editable in the Actions tab). */
  function starterActions() {
    return [
      { id: "workout", name: "Workout done", gains: { STR: 20, DIS: 5 } },
      { id: "protein", name: "Hit protein goal", gains: { VIT: 15, DIS: 5 } },
      { id: "calories", name: "Hit calorie target", gains: { VIT: 15, DIS: 5 } },
      { id: "steps", name: "8k+ steps", gains: { VIT: 10, DIS: 3 } },
      { id: "nosnack", name: "No late-night snacking", gains: { VIT: 10, DIS: 10 } },
      { id: "water", name: "Water goal", gains: { VIT: 8 } },
      { id: "bed", name: "In bed by 1 AM", gains: { VIT: 10, DIS: 10 } },
      { id: "study", name: "Study session 30+ min", gains: { INT: 20, DIS: 5 } },
      { id: "questions", name: "Practice questions set", gains: { INT: 15 } },
      { id: "exam", name: "Full practice exam", gains: { INT: 40, DIS: 10 } },
      { id: "review", name: "Review missed questions", gains: { INT: 12, DIS: 3 } },
      { id: "noimpulse", name: "No impulse spend today", gains: { DIS: 10, WEALTH: 5 } },
      { id: "spending", name: "Logged spending", gains: { WEALTH: 10, DIS: 5 } },
      { id: "savings", name: "Moved money to savings/investing", gains: { WEALTH: 20, DIS: 5 } },
      { id: "sidebiz", name: "Worked on income/side-business task", gains: { WEALTH: 15, INT: 5 } },
      { id: "social", name: "Fun/social thing after work", gains: { CHA: 15, VIT: 5 } },
      { id: "nightout", name: "Night out with friends", gains: { CHA: 15, VIT: 5 } },
      { id: "date", name: "Date night", gains: { CHA: 20 } },
      { id: "network", name: "Networking / sales practice", gains: { CHA: 15, WEALTH: 5 } },
      { id: "tidy", name: "10 min tidy/reset", gains: { DIS: 8 } }
    ];
  }

  /* Unlockable titles (replace the trophy case). test(c) -> progress number; goal. */
  var TITLES = [
    { id: "first", name: "Fresh Recruit", desc: "Log your first action", goal: 1, prog: function (c) { return c.logs.length; } },
    { id: "streak7", name: "Steady Hand", desc: "7-day overall streak", goal: 7, prog: function (c) { return c.overall.best; } },
    { id: "ironwill", name: "Iron Will", desc: "30-day overall streak", goal: 30, prog: function (c) { return c.overall.best; } },
    { id: "xp1000", name: "Rising Star", desc: "Earn 1,000 total XP", goal: 1000, prog: function (c) { return c.totalXp; } },
    { id: "xp5000", name: "Seasoned Hero", desc: "Earn 5,000 total XP", goal: 5000, prog: function (c) { return c.totalXp; } },
    { id: "nightowl", name: "Night Owl", desc: "Log 10 actions between 11 PM and 4 AM", goal: 10, prog: function (c) { return c.nightLogs; } },
    { id: "gymrat", name: "Gym Rat", desc: "Log 20 workouts", goal: 20, prog: function (c) { return c.count("workout"); } },
    { id: "gymweek", name: "Iron Week", desc: "4 workouts in one week", goal: 4, prog: function (c) { return c.bestWeek("workout"); } },
    { id: "scholar", name: "Scholar", desc: "25 study sessions", goal: 25, prog: function (c) { return c.count("study"); } },
    { id: "examiner", name: "Exam Ready", desc: "Complete 3 full practice exams", goal: 3, prog: function (c) { return c.count("exam"); } },
    { id: "butterfly", name: "Social Butterfly", desc: "10 social outings", goal: 10, prog: function (c) { return c.count("social") + c.count("nightout"); } },
    { id: "romantic", name: "Charming Lead", desc: "5 date nights", goal: 5, prog: function (c) { return c.count("date"); } },
    { id: "coinkeeper", name: "Coin Keeper", desc: "8 moves to savings/investing", goal: 8, prog: function (c) { return c.count("savings"); } },
    { id: "sleepguard", name: "Sleep Guardian", desc: "In bed by 1 AM on 14 days", goal: 14, prog: function (c) { return c.days("bed"); } },
    { id: "allrounder", name: "All-Rounder", desc: "Every stat gains XP on the same day", goal: 1, prog: function (c) { return c.allRounder ? 1 : 0; } },
    { id: "tier2", name: "Adventurer", desc: "Evolve to Adventurer", goal: 2, prog: function (c) { return c.tier; } },
    { id: "tier3", name: "Veteran", desc: "Evolve to Veteran", goal: 3, prog: function (c) { return c.tier; } },
    { id: "tier4", name: "Legend", desc: "Evolve to Legend", goal: 4, prog: function (c) { return c.tier; } },
    { id: "wellrounded", name: "Well-Rounded", desc: "Harmony 80%+ with every stat Lv 3+", goal: 1, prog: function (c) { return (c.harmony >= 0.8 && c.minStat >= 3) ? 1 : 0; } },
    { id: "renaissance", name: "Renaissance Hero", desc: "Harmony 90%+ with every stat Lv 5+", goal: 1, prog: function (c) { return (c.harmony >= 0.9 && c.minStat >= 5) ? 1 : 0; } },
    { id: "treasure", name: "Treasure Hunter", desc: "Complete 5 side quests", goal: 5, prog: function (c) { return c.sideDone; } },
    { id: "epicloot", name: "Relic Bearer", desc: "Own an epic or legendary item", goal: 1, prog: function (c) { return c.hasEpic ? 1 : 0; } }
  ];

  /* Side quest pool. metric: count = logs, days = distinct days. */
  var SIDE_POOL = [
    { id: "sq_study3", name: "Study 3 days this week", actions: ["study", "questions", "exam", "review"], metric: "days", target: 3 },
    { id: "sq_protein5", name: "Hit protein 5 days", actions: ["protein"], metric: "days", target: 5 },
    { id: "sq_social2", name: "Do something social twice", actions: ["social", "nightout", "date"], metric: "count", target: 2 },
    { id: "sq_workout4", name: "Log 4 workouts", actions: ["workout"], metric: "count", target: 4 },
    { id: "sq_bed4", name: "In bed by 1 AM on 4 nights", actions: ["bed"], metric: "days", target: 4 },
    { id: "sq_steps5", name: "8k+ steps on 5 days", actions: ["steps"], metric: "days", target: 5 },
    { id: "sq_save1", name: "Move money to savings/investing", actions: ["savings"], metric: "count", target: 1 },
    { id: "sq_noimp4", name: "No impulse spend on 4 days", actions: ["noimpulse"], metric: "days", target: 4 },
    { id: "sq_questions3", name: "Practice questions on 3 days", actions: ["questions"], metric: "days", target: 3 },
    { id: "sq_water5", name: "Water goal on 5 days", actions: ["water"], metric: "days", target: 5 },
    { id: "sq_sidebiz2", name: "Work on income/side-business twice", actions: ["sidebiz"], metric: "count", target: 2 },
    { id: "sq_cal4", name: "Hit calorie target on 4 days", actions: ["calories"], metric: "days", target: 4 }
  ];
  /* v2 side quests: progress = XP gained in that stat this week, from ANY action (custom ones too). */
  var SIDE_POOL_V2 = [
    { id: "sx_str60", name: "Gain 60 STR XP this week", stat: "STR", target: 60 },
    { id: "sx_vit60", name: "Gain 60 VIT XP this week", stat: "VIT", target: 60 },
    { id: "sx_int60", name: "Gain 60 INT XP this week", stat: "INT", target: 60 },
    { id: "sx_dis60", name: "Gain 60 DIS XP this week", stat: "DIS", target: 60 },
    { id: "sx_wealth40", name: "Gain 40 WEALTH XP this week", stat: "WEALTH", target: 40 },
    { id: "sx_cha40", name: "Gain 40 CHA XP this week", stat: "CHA", target: 40 },
    { id: "sx_int100", name: "Gain 100 INT XP this week", stat: "INT", target: 100 },
    { id: "sx_str100", name: "Gain 100 STR XP this week", stat: "STR", target: 100 },
    { id: "sx_vit100", name: "Gain 100 VIT XP this week", stat: "VIT", target: 100 },
    { id: "sx_dis90", name: "Gain 90 DIS XP this week", stat: "DIS", target: 90 }
  ];
  function sideDef(id) {
    for (var j = 0; j < SIDE_POOL_V2.length; j++) if (SIDE_POOL_V2[j].id === id) return SIDE_POOL_V2[j]; for (var i = 0; i < SIDE_POOL.length; i++) if (SIDE_POOL[i].id === id) return SIDE_POOL[i]; return null; }

  /* ---------------- dates (4 AM America/New_York rollover) ---------------- */
  var fmtDT = null;
  function nyParts(ms) {
    if (!fmtDT) fmtDT = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    var o = {};
    fmtDT.formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute };
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(y, m, d) { return y + "-" + pad(m) + "-" + pad(d); }
  function dayKeyOf(ms) {
    var p = nyParts(ms);
    if (p.h < ROLLOVER_HOUR) return addDays(ymd(p.y, p.m, p.d), -1);
    return ymd(p.y, p.m, p.d);
  }
  function addDays(key, n) {
    var a = key.split("-").map(Number);
    var t = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n));
    return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function dayDiff(a, b) { /* b - a in days */
    var x = a.split("-").map(Number), y = b.split("-").map(Number);
    return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000);
  }
  function dow(key) { var a = key.split("-").map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay(); } /* 0=Sun */
  function weekStart(key) { var w = dow(key); return addDays(key, -((w + 6) % 7)); } /* Monday */
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function fmtDay(key) { var a = key.split("-").map(Number); return DOW[dow(key)] + " " + MON[a[1] - 1] + " " + a[2]; }
  function fmtShort(key) { var a = key.split("-").map(Number); return (a[1]) + "/" + a[2]; }
  function fmtTime(ms) { var p = nyParts(ms); var h = p.h % 12 || 12; return h + ":" + pad(p.mi) + (p.h < 12 ? " AM" : " PM"); }
  function today() { return dayKeyOf(Date.now()); }

  /* ---------------- levels ---------------- */
  /* XP needed to go from level L to L+1 = 50*L. Total XP to reach level L = 25*L*(L-1). */
  function xpToReach(L) { return 25 * L * (L - 1); }
  function levelFor(xp) { var L = 1; while (xpToReach(L + 1) <= xp) L++; return L; }
  function levelInfo(xp) {
    xp = Math.max(0, xp);
    var L = levelFor(xp), base = xpToReach(L), next = xpToReach(L + 1);
    return { level: L, xp: xp, base: base, next: next, into: xp - base, need: next - base, pct: Math.max(0, Math.min(1, (xp - base) / (next - base))) };
  }

  /* ---------------- state ---------------- */
  var S = null;
  function uid(prefix) { return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function freshState() {
    return {
      app: APP_ID, v: 2, heroName: "Danny",
      actions: starterActions().map(function (a, i) { return { id: a.id, name: a.name, gains: a.gains, order: i, archived: false }; }),
      logs: [],
      titles: {}, activeTitle: null,
      inventory: [], equip: { weapon: null, armor: null, helm: null, accessory: null },
      side: { weeks: {} },
      sideDoneTotal: 0,
      seenLevel: 1, seenTier: 1, seenTitles: [],
      journey: freshJourney(), side2: true,
      syncApplied: {}, syncCounts: {}
    };
  }
  function cleanGains(g) {
    var out = {};
    if (!g || typeof g !== "object") return out;
    STAT_IDS.forEach(function (s) { var n = Number(g[s]); if (isFinite(n) && n > 0) out[s] = Math.round(n * 10) / 10; });
    return out;
  }
  function normalize(o) {
    if (!o || typeof o !== "object" || o.app !== APP_ID || !Array.isArray(o.actions) || !Array.isArray(o.logs)) return null;
    var f = freshState();
    var st = f;
    st.heroName = typeof o.heroName === "string" && o.heroName.trim() ? o.heroName.trim().slice(0, 20) : "Danny";
    st.actions = o.actions.filter(function (a) { return a && typeof a.id === "string" && typeof a.name === "string"; }).map(function (a, i) {
      return { id: a.id, name: a.name.slice(0, 60), gains: cleanGains(a.gains), order: isFinite(a.order) ? a.order : i, archived: !!a.archived };
    });
    st.logs = o.logs.filter(function (l) { return l && typeof l.id === "string" && typeof l.actionId === "string" && isFinite(l.ts); }).map(function (l) {
      var lg = { id: l.id, actionId: l.actionId, name: String(l.name || ""), day: dayKeyOf(l.ts), ts: l.ts, gains: cleanGains(l.gains) };
        if (l.sync) { lg.sync = true; if (typeof l.syncId === "string") lg.syncId = l.syncId; if (typeof l.source === "string") lg.source = l.source.slice(0, 60);
          if (typeof l.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(l.day)) lg.day = l.day; }
        return lg;
    });
    st.titles = (o.titles && typeof o.titles === "object") ? o.titles : {};
    st.activeTitle = typeof o.activeTitle === "string" ? o.activeTitle : null;
    st.inventory = Array.isArray(o.inventory) ? o.inventory.filter(function (it) { return it && typeof it.uid === "string" && itemDef(it.itemId); }) : [];
    st.equip = { weapon: null, armor: null, helm: null, accessory: null };
    if (o.equip) SLOTS.forEach(function (s) { if (typeof o.equip[s] === "string") st.equip[s] = o.equip[s]; });
    st.side = (o.side && o.side.weeks && typeof o.side.weeks === "object") ? { weeks: o.side.weeks } : { weeks: {} };
    st.sideDoneTotal = isFinite(o.sideDoneTotal) ? o.sideDoneTotal : 0;
    st.seenLevel = isFinite(o.seenLevel) ? o.seenLevel : 1;
    st.seenTier = isFinite(o.seenTier) ? o.seenTier : 1;
    st.seenTitles = Array.isArray(o.seenTitles) ? o.seenTitles : [];
    /* v1 -> v2 migration: keep everything, add journey. v1 side quests stay as they were for
       weeks already started; new weeks use stat-XP quests that count custom actions. */
    st.journey = cleanJourney(o.journey);
    st.v = 2;
    st.side2 = (Number(o.v) >= 2) ? o.side2 !== false : true;
    st.syncApplied = (o.syncApplied && typeof o.syncApplied === "object" && !Array.isArray(o.syncApplied)) ? o.syncApplied : {};
    st.syncCounts = (o.syncCounts && typeof o.syncCounts === "object" && !Array.isArray(o.syncCounts)) ? o.syncCounts : {};
    return st;
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) {
      try {
        var o = JSON.parse(raw);
        var n = normalize(o);
        if (n) {
          if (!(Number(o.v) >= 2)) {
            /* keep an untouched copy of the v1 save before upgrading */
            try { if (!localStorage.getItem(KEY + ".bak-v1")) localStorage.setItem(KEY + ".bak-v1", raw); } catch (e) {}
            try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) {}
          }
          return n;
        }
      } catch (e) {}
      /* unreadable save: never overwrite it with a fresh state automatically */
      try { if (!localStorage.getItem(KEY + ".unreadable")) localStorage.setItem(KEY + ".unreadable", raw); } catch (e) {}
    }
    return freshState();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Could not save. Storage may be full."); } }

  /* ---------------- derived game state ---------------- */
  function gearBonus() {
    var b = {};
    STAT_IDS.forEach(function (s) { b[s] = 0; });
    SLOTS.forEach(function (slot) {
      var u = S.equip[slot]; if (!u) return;
      var inv = S.inventory.filter(function (x) { return x.uid === u; })[0]; if (!inv) return;
      var it = itemDef(inv.itemId); if (!it) return;
      b[it.stat] += RARITY[it.rarity].bonus;
    });
    return b;
  }
  function equippedItem(slot) {
    var u = S.equip[slot]; if (!u) return null;
    var inv = S.inventory.filter(function (x) { return x.uid === u; })[0];
    return inv ? itemDef(inv.itemId) : null;
  }

  /* Compute per-stat XP with drain. Drain: a stat that has gained XP before and then gets no XP for
     7 full days starts losing 2% of its current level progress per inactive day, never below the
     start of its current level. Recomputed from dates every time. */
  function computeStats(todayKey) {
    var logs = S.logs.slice().sort(function (a, b) { return a.ts - b.ts; });
    var res = {};
    STAT_IDS.forEach(function (sid) {
      var byDay = {};
      logs.forEach(function (l) { var g = l.gains[sid]; if (g > 0) byDay[l.day] = (byDay[l.day] || 0) + g; });
      var days = Object.keys(byDay).sort();
      var xp = 0, drained = 0, lastGain = null, weakened = false, drainDays = 0;
      if (days.length) {
        var d = days[0];
        while (dayDiff(d, todayKey) >= 0) {
          if (byDay[d] > 0) { xp += byDay[d]; lastGain = d; }
          else if (lastGain !== null) {
            var gap = dayDiff(lastGain, d);
            if (gap >= 8) {
              var info = levelInfo(xp);
              var floor = info.base;
              var loss = Math.round(info.into * 0.02 * 10) / 10;
              var before = xp;
              xp = Math.max(floor, xp - loss);
              if (before - xp > 0.001) { drained += before - xp; drainDays++; }
            }
          }
          d = addDays(d, 1);
        }
        if (lastGain !== null && dayDiff(lastGain, todayKey) >= 7) weakened = true;
      }
      res[sid] = { xp: Math.round(xp * 10) / 10, raw: days.reduce(function (a, k) { return a + byDay[k]; }, 0), drained: Math.round(drained * 10) / 10, weakened: weakened, lastGain: lastGain, byDay: byDay, daysIdle: lastGain ? dayDiff(lastGain, todayKey) : null };
    });
    return res;
  }

  function streakOf(daySet, todayKey) {
    /* current: consecutive days ending today, or ending yesterday if today has none yet */
    var cur = 0, d = todayKey;
    if (!daySet[d]) d = addDays(d, -1);
    while (daySet[d]) { cur++; d = addDays(d, -1); }
    var best = 0, run = 0, prev = null;
    Object.keys(daySet).sort().forEach(function (k) {
      if (prev !== null && dayDiff(prev, k) === 1) run++; else run = 1;
      if (run > best) best = run;
      prev = k;
    });
    return { cur: cur, best: best };
  }

  /* Harmony = lowest stat level / highest stat level (1.0 = perfectly even). */
  function harmonyOf(levels) {
    var lo = Infinity, hi = 0;
    STAT_IDS.forEach(function (s) { lo = Math.min(lo, levels[s]); hi = Math.max(hi, levels[s]); });
    return { value: hi > 0 ? lo / hi : 1, min: lo, max: hi };
  }
  /* Highest tier whose level AND stat-floor requirements are met (tiers are sequential). */
  function tierFor(level, minStat) {
    var t = TIERS[0];
    for (var i = 1; i < TIERS.length; i++) {
      if (level >= TIERS[i].min && minStat >= TIERS[i].floor) t = TIERS[i]; else break;
    }
    return t;
  }
  function nextTierGate(level, minStat) {
    var cur = tierFor(level, minStat);
    if (cur.tier >= 4) return null;
    var nx = TIERS[cur.tier];
    return { next: nx, levelOk: level >= nx.min };
  }

  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }


  /* ================= JOURNEY: the northern coast =================
     Original world. Distance along the path = total XP. Each region ends at a guardian.
     Journey progress is stored in S.journey and is independent of drain, so a stat drain never
     pushes the hero backwards or un-beats a guardian.
     Open for a future turn-based battle mode: each region lists "foes" (map monsters) and each
     stat is meant to double as a battle attribute (STR attack, VIT HP, INT magic, DIS defense,
     WEALTH gold, CHA charm). Not built yet. */
  var REGIONS = [
    { id: "gullwick", name: "Gullwick", sub: "Fishing village", start: 0, bossAt: 600, hp: 600, boss: "Old Brakka, the Reefback",
      foes: ["Kelp Crawler", "Gull Thief"],
      chapters: [
        { at: 0, title: "The Borrowed Oar", lines: [
          "Gullwick smells of salt, tar and smoked herring.",
          "Maren: \"You've patched every boat in this harbor, {hero}, but never sailed one of your own.\"",
          "{hero}: \"Then I'll earn one. And a trading charter to go with it.\"",
          "Maren: \"Big words. The Harbor Guild doesn't hand charters to dreamers. Start with the tide.\"" ] },
        { at: 200, title: "Nets and Ledgers", lines: [
          "Old Pell spreads a torn net across the dock.",
          "Pell: \"Every knot you fix is a coin you don't lose. That's the first law of trade.\"",
          "Pell hands over a water-stained ledger. \"Write down what you earn. All of it.\"" ] },
        { at: 400, title: "The Tide Bell", lines: [
          "At dusk the tide bell rings on its own, and the gulls go silent.",
          "Something vast turns beneath the harbor mouth. The boats knock against the pilings.",
          "Maren: \"Old Brakka's awake. Nothing leaves Gullwick until someone faces the Reefback.\"" ] }
      ] },
    { id: "pines", name: "Tarrow Pines", sub: "Pine forest", start: 600, bossAt: 1500, hp: 900, boss: "Moss-Crowned Warden",
      foes: ["Pine Sprite", "Thorn Boar"],
      chapters: [
        { at: 600, title: "Under the Pines", lines: [
          "The road north climbs into pines so tall the sky becomes a thin blue thread.",
          "Resin and cold earth. Somewhere a woodpecker keeps time.",
          "{hero}: \"Gullwick is behind me. The charter is still ahead.\"" ] },
        { at: 900, title: "The Tar Camp", lines: [
          "A tar-burner's camp smokes between the trunks.",
          "Sella: \"Good hulls start as good timber. Help me haul, and I'll mark the straightest pine for your keel.\"",
          "By nightfall a keel-pine lies trimmed and ready." ] },
        { at: 1250, title: "Roots Across the Road", lines: [
          "The path ahead twists shut. Roots rise like knuckles from the moss.",
          "A figure of bark and lichen opens two slow green eyes.",
          "Warden: \"The forest does not open for the hurried. Show me you can keep going when it's hard.\"" ] }
      ] },
    { id: "harbor", name: "Saltreach", sub: "Harbor city", start: 1500, bossAt: 2800, hp: 1200, boss: "The Gilded Warden of the Scales",
      foes: ["Dock Rat", "Smuggler's Shade"],
      chapters: [
        { at: 1500, title: "Saltreach", lines: [
          "Saltreach rises from the water in slate roofs and painted shutters.",
          "Masts crowd the quay like a winter forest. Somewhere a bell calls the market open." ] },
        { at: 1900, title: "The Shipwright's Yard", lines: [
          "Master Corran runs a hand along a half-built hull.",
          "Corran: \"Your keel-pine is good. A ship is labor, though, and labor is coin.\"",
          "Corran: \"Bring me proof you can keep a ledger in the black, and I'll lay your planks.\"" ] },
        { at: 2300, title: "The Guild Hall", lines: [
          "The Harbor Guild hall is all brass rails and quiet voices.",
          "Clerk: \"A trading charter needs a sponsor, a ship and a record. You have one of the three.\"",
          "{hero}: \"Then I'll earn the other two.\"" ] },
        { at: 2600, title: "Scales at the Gate", lines: [
          "At the north gate stands a brass figure with a balance in each hand.",
          "Warden: \"Every trader who leaves Saltreach is weighed. Show me your worth, and be quick about it.\"" ] }
      ] },
    { id: "pass", name: "Kestrel Pass", sub: "Mountain pass", start: 2800, bossAt: 4400, hp: 1500, boss: "Skarn the Stoneback",
      foes: ["Rock Goat", "Cliff Harpy"],
      chapters: [
        { at: 2800, title: "The Climb Begins", lines: [
          "Past Saltreach the road turns to switchbacks. Wind tugs at every strap.",
          "Kestrels hang over the drop, perfectly still." ] },
        { at: 3300, title: "The Rope Bridge", lines: [
          "A rope bridge sways over a gorge, one plank missing.",
          "Guide Ansel: \"Step where I step. Slowly is still forward.\"",
          "On the far side Ansel nods. \"Most turn back here.\"" ] },
        { at: 3850, title: "Cairns in the Snow", lines: [
          "Stone cairns mark the way where the path disappears under early snow.",
          "Ansel: \"Someone stacked these for travelers they'd never meet. Remember that when you trade up north.\"" ] },
        { at: 4200, title: "The Pass Closes", lines: [
          "At the top of the pass, boulders grind together into a shape like a sleeping giant.",
          "Skarn: \"The mountain keeps what it catches. Move me, or winter here.\"" ] }
      ] },
    { id: "frozen", name: "Hollowfrost", sub: "Frozen north", start: 4400, bossAt: 6400, hp: 1800, boss: "The Rime Sovereign",
      foes: ["Frost Wolf", "Ice Wisp"],
      chapters: [
        { at: 4400, title: "Hollowfrost", lines: [
          "Beyond the pass the world turns white and blue.",
          "Breath hangs in the air. The sea, far below, is locked in ice along the shore." ] },
        { at: 4900, title: "The Ice Market", lines: [
          "Traders from the north gather in a hall carved from glacier ice.",
          "Trader Ysolde: \"We trade furs and lamp oil for salt and grain. A charter from the south would open every stall here.\"",
          "{hero}: \"Then I'll bring one.\"" ] },
        { at: 5500, title: "The Frozen Fleet", lines: [
          "Hulls of old ships jut from the ice, frozen mid-voyage.",
          "Ysolde: \"They waited for spring and spring never came. Don't wait. Keep moving.\"" ] },
        { at: 6100, title: "A Crown of Ice", lines: [
          "The northern lights fold down out of the sky and settle on a throne of ice.",
          "Sovereign: \"Cross my frost with a warm heart, or not at all.\"" ] }
      ] },
    { id: "citadel", name: "Lanternwatch", sub: "Lighthouse citadel", start: 6400, bossAt: 8800, hp: 2200, boss: "The Keeper's Shadow",
      foes: ["Storm Gull", "Lantern Moth"],
      chapters: [
        { at: 6400, title: "The Light on the Headland", lines: [
          "On the last headland stands Lanternwatch, a lighthouse citadel above the northern sea.",
          "Its lamp turns slowly, sweeping the dark water." ] },
        { at: 7100, title: "The Charter Room", lines: [
          "Inside, the Charter Room holds the seals of every licensed trader on the coast.",
          "Archivist: \"Your ship is built. Your record is written. One trial remains, and it is not mine to give.\"" ] },
        { at: 7800, title: "Storm on the Point", lines: [
          "A storm rolls in from the north. The lamp flickers.",
          "The Keeper's own shadow stretches long across the stair and does not move with the light." ] },
        { at: 8500, title: "The Last Stair", lines: [
          "At the top of the stair, the shadow waits beside the lamp.",
          "Shadow: \"Every keeper faces what follows them. Light the lamp, and the charter is yours.\"" ] }
      ] }
  ];
  var FINALE_XP = 8800;
  var JOURNEY_END_XP = 9600;

  function freshJourney() { return { bosses: {}, seen: {}, arrived: null, finaleSeen: false }; }
  function cleanJourney(j) {
    var f = freshJourney();
    if (!j || typeof j !== "object") return f;
    if (j.bosses && typeof j.bosses === "object") Object.keys(j.bosses).forEach(function (k) {
      var b = j.bosses[k]; if (!b || typeof b !== "object") return;
      f.bosses[k] = {
        attempts: Array.isArray(b.attempts) ? b.attempts.filter(function (a) { return a && typeof a.start === "string"; }).map(function (a) { return { start: a.start, end: typeof a.end === "string" ? a.end : addDays(a.start, 6) }; }) : [],
        defeated: typeof b.defeated === "string" ? b.defeated : null,
        loot: typeof b.loot === "string" ? b.loot : null
      };
    });
    if (j.seen && typeof j.seen === "object") f.seen = j.seen;
    f.arrived = j.arrived && typeof j.arrived === "object" ? j.arrived : null;
    f.finaleSeen = !!j.finaleSeen;
    return f;
  }

  /* Replay the log history in time order to get cumulative journey XP after each log.
     Drain is ignored here on purpose. */
  function journeyTimeline() {
    var logs = S.logs.slice().sort(function (a, b) { return a.ts - b.ts; });
    var cum = 0;
    return logs.map(function (l) {
      var xp = 0; STAT_IDS.forEach(function (s) { xp += l.gains[s] || 0; });
      cum += xp;
      return { log: l, xp: xp, cum: cum };
    });
  }

  /* Boss rules:
     - A region's guardian is reached when journey XP >= bossAt AND the previous guardian is beaten.
     - Each attempt lasts 7 days starting the day the guardian is reached (or the day it returns).
     - Damage = XP of actions logged on days within the attempt (the action that reaches it counts).
     - HP 0 within the 7 days: beaten, drops rare/epic loot, next region opens.
     - Otherwise it escapes at the end of day 7 and returns the next Monday, fully healed. */
  function computeJourney(todayKey) {
    var J = S.journey;
    var events = [], changed = false;
    var tl = journeyTimeline();
    var journeyXp = tl.length ? tl[tl.length - 1].cum : 0;
    function reachDay(threshold, afterDay) {
      /* first day on which cumulative XP reached threshold, not before afterDay (previous boss defeat) */
      for (var i = 0; i < tl.length; i++) {
        if (tl[i].cum >= threshold) { var d = tl[i].log.day; return (afterDay && d < afterDay) ? afterDay : d; }
      }
      return null;
    }
    var current = 0, prevDefeat = null, finished = true;
    var regionStates = [];
    for (var r = 0; r < REGIONS.length; r++) {
      var R = REGIONS[r];
      var open = r === 0 || !!(J.bosses[r - 1] && J.bosses[r - 1].defeated);
      var bs = J.bosses[r] || (J.bosses[r] = { attempts: [], defeated: null, loot: null });
      var st = { open: open, reached: false, status: "locked", hp: R.hp, maxHp: R.hp, attempt: null, daysLeft: null, returns: null, defeated: bs.defeated };
      if (open) {
        var rd = journeyXp >= R.bossAt ? reachDay(R.bossAt, prevDefeat) : null;
        if (rd) {
          st.reached = true;
          if (!bs.attempts.length) {
            /* reached before this feature existed (e.g. migrated save): the first attempt starts today */
            var st0 = dayDiff(rd, todayKey) > 6 ? todayKey : rd;
            bs.attempts.push({ start: st0, end: addDays(st0, 6) }); changed = true;
          }
          /* walk attempts */
          var ai = 0, guard = 0;
          while (guard++ < 500) {
            var at = bs.attempts[ai];
            var dmg = 0;
            tl.forEach(function (e) { if (e.log.day >= at.start && e.log.day <= at.end) dmg += e.xp; });
            var hp = Math.max(0, R.hp - dmg);
            if (bs.defeated && bs.defeated >= at.start && bs.defeated <= at.end) { st.status = "beaten"; st.hp = 0; st.attempt = at; break; }
            if (hp <= 0 && todayKey >= at.start) {
              /* defeat day = day the damage crossed HP */
              var run = 0, dd = at.end;
              for (var k = 0; k < tl.length; k++) { if (tl[k].log.day >= at.start && tl[k].log.day <= at.end) { run += tl[k].xp; if (run >= R.hp) { dd = tl[k].log.day; break; } } }
              if (dd > todayKey) dd = todayKey;
              bs.defeated = dd; changed = true;
              var it = rollBossLoot(R.id);
              var inv = { uid: uid("it"), itemId: it.id, day: dd, from: "boss_" + R.id };
              S.inventory.push(inv); bs.loot = inv.uid;
              events.push({ type: "boss", region: r, item: it });
              st.status = "beaten"; st.hp = 0; st.attempt = at; st.defeated = bs.defeated; break;
            }
            if (todayKey <= at.end) { st.status = todayKey < at.start ? "waiting" : "fighting"; st.hp = hp; st.attempt = at; st.daysLeft = dayDiff(todayKey, at.end) + 1; if (todayKey < at.start) st.returns = at.start; break; }
            /* escaped */
            var ret = addDays(weekStart(at.end), 7);
            if (!bs.attempts[ai + 1]) { bs.attempts.push({ start: ret, end: addDays(ret, 6) }); changed = true; }
            ai++;
          }
        } else st.status = "open";
      }
      regionStates.push(st);
      if (open && st.status !== "beaten" && finished) { current = r; finished = false; }
      if (st.status === "beaten") prevDefeat = bs.defeated; else if (finished) { /* */ }
      if (!open) break;
    }
    if (finished) current = REGIONS.length - 1;
    var allBeaten = REGIONS.every(function (R, i) { return J.bosses[i] && J.bosses[i].defeated; });

    /* position: XP along the path, held at the current guardian until it is beaten */
    var cur = REGIONS[current];
    var pos = journeyXp;
    if (!allBeaten && pos > cur.bossAt) pos = cur.bossAt;
    if (pos > JOURNEY_END_XP) pos = JOURNEY_END_XP;

    /* chapters unlocked */
    var chapters = [];
    REGIONS.forEach(function (R, ri) {
      R.chapters.forEach(function (c, ci) {
        var id = R.id + "_" + ci;
        var unlocked = regionStates[ri] && regionStates[ri].open && journeyXp >= c.at;
        chapters.push({ id: id, region: ri, idx: ci, at: c.at, title: c.title, lines: c.lines, unlocked: !!unlocked, seen: !!J.seen[id] });
      });
    });
    return { xp: journeyXp, pos: pos, current: current, regions: regionStates, chapters: chapters, allBeaten: allBeaten, events: events, changed: changed };
  }
  function rollBossLoot(seedStr) {
    var r = rng(hashStr("boss" + seedStr + S.inventory.length));
    var rar = r() < 0.65 ? "rare" : "epic";
    var pool = ITEMS.filter(function (it) { return it.rarity === rar; });
    var owned = {}; S.inventory.forEach(function (i) { owned[i.itemId] = true; });
    var fresh = pool.filter(function (it) { return !owned[it.id]; });
    if (fresh.length) pool = fresh;
    return pool[Math.floor(r() * pool.length)];
  }
  function storyLines(lines) { return lines.map(function (t) { return t.replace(/\{hero\}/g, S.heroName); }); }

  /* Side quests: 3 per week (Mon-Sun), deterministic per week. Completion checked from logs; loot
     is granted once and recorded in S.side.weeks[week]. */
  function ensureSideWeek(wk) {
    var changed = false;
    if (!S.side.weeks[wk]) {
      var r = rng(hashStr("side" + wk));
      var pool;
      if (S.side2) {
        /* one quest per stat at most */
        pool = SIDE_POOL_V2.slice();
      } else {
        pool = SIDE_POOL.slice();
        /* prefer quests whose actions still exist */
        var alive = {}; S.actions.forEach(function (a) { if (!a.archived) alive[a.id] = true; });
        var pref = pool.filter(function (q) { return q.actions.some(function (a) { return alive[a]; }); });
        if (pref.length >= 3) pool = pref;
      }
      var pick = [];
      var usedStats = {};
      while (pick.length < 3 && pool.length) {
        var cand = pool.splice(Math.floor(r() * pool.length), 1)[0];
        if (cand.stat && usedStats[cand.stat]) continue;
        if (cand.stat) usedStats[cand.stat] = true;
        pick.push(cand.id);
      }
      S.side.weeks[wk] = { quests: pick.map(function (id) { return { id: id, done: false, loot: null }; }) };
      changed = true;
    }
    return changed;
  }
  function sideProgress(q, wk) {
    var def = sideDef(q.id); if (!def) return { n: 0, target: 1 };
    var end = addDays(wk, 6), set = {}, n = 0;
    if (def.stat) {
      S.logs.forEach(function (l) { if (l.day >= wk && l.day <= end) n += l.gains[def.stat] || 0; });
      return { n: Math.round(n * 10) / 10, target: def.target };
    }
    S.logs.forEach(function (l) {
      if (l.day < wk || l.day > end) return;
      if (def.actions.indexOf(l.actionId) < 0) return;
      if (def.metric === "days") set[l.day] = true; else n++;
    });
    if (def.metric === "days") n = Object.keys(set).length;
    return { n: n, target: def.target };
  }
  function rollLoot(seedStr) {
    var r = rng(hashStr(seedStr));
    var x = r();
    var rar = x < 0.55 ? "common" : x < 0.85 ? "rare" : x < 0.97 ? "epic" : "legendary";
    var pool = ITEMS.filter(function (it) { return it.rarity === rar; });
    var owned = {}; S.inventory.forEach(function (i) { owned[i.itemId] = true; });
    var fresh = pool.filter(function (it) { return !owned[it.id]; });
    if (fresh.length) pool = fresh;
    return pool[Math.floor(r() * pool.length)];
  }
  function checkSide(wk, todayKey) {
    var events = [];
    var w = S.side.weeks[wk]; if (!w) return events;
    w.quests.forEach(function (q, i) {
      if (q.done) return;
      var p = sideProgress(q, wk);
      if (p.n >= p.target) {
        q.done = true; q.doneDay = todayKey;
        var it = rollLoot(wk + q.id + i);
        var inv = { uid: uid("it"), itemId: it.id, day: todayKey, from: q.id };
        S.inventory.push(inv);
        q.loot = inv.uid;
        S.sideDoneTotal = (S.sideDoneTotal || 0) + 1;
        events.push({ type: "loot", item: it, quest: sideDef(q.id) });
      }
    });
    return events;
  }

  function titleCtx(G) {
    var counts = {}, daysets = {}, weeks = {};
    var night = 0;
    var byDayStats = {};
    S.logs.forEach(function (l) {
      counts[l.actionId] = (counts[l.actionId] || 0) + 1;
      (daysets[l.actionId] = daysets[l.actionId] || {})[l.day] = true;
      var wk = weekStart(l.day); weeks[l.actionId] = weeks[l.actionId] || {}; weeks[l.actionId][wk] = (weeks[l.actionId][wk] || 0) + 1;
      var h = nyParts(l.ts).h;
      if (h >= 23 || h < ROLLOVER_HOUR) night++;
      var bs = byDayStats[l.day] = byDayStats[l.day] || {};
      STAT_IDS.forEach(function (s) { if (l.gains[s] > 0) bs[s] = true; });
    });
    var allR = Object.keys(byDayStats).some(function (d) { return STAT_IDS.every(function (s) { return byDayStats[d][s]; }); });
    return {
      logs: S.logs, overall: G.overall, totalXp: G.totalXp, nightLogs: night, level: G.hero.level, tier: G.tier.tier, harmony: G.harmony, minStat: G.minStat,
      count: function (a) { return counts[a] || 0; },
      days: function (a) { return daysets[a] ? Object.keys(daysets[a]).length : 0; },
      bestWeek: function (a) { var m = 0; var w = weeks[a] || {}; Object.keys(w).forEach(function (k) { if (w[k] > m) m = w[k]; }); return m; },
      allRounder: allR, sideDone: S.sideDoneTotal || 0,
      hasEpic: S.inventory.some(function (i) { var it = itemDef(i.itemId); return it && (it.rarity === "epic" || it.rarity === "legendary"); })
    };
  }

  var G = null;
  function compute() {
    var tk = today();
    var changed = ensureSideWeek(weekStart(tk));
    var st = computeStats(tk);
    var statXp = {}; STAT_IDS.forEach(function (s) { statXp[s] = st[s].xp; });
    var totalXp = Math.round(STAT_IDS.reduce(function (a, s) { return a + st[s].xp; }, 0) * 10) / 10;
    var hero = levelInfo(totalXp);
    var levels = {}; STAT_IDS.forEach(function (s) { levels[s] = levelInfo(st[s].xp).level; });
    var harm = harmonyOf(levels);
    var tier = tierFor(hero.level, harm.min);
    var allDays = {};
    S.logs.forEach(function (l) { allDays[l.day] = true; });
    var overall = streakOf(allDays, tk);
    var statStreaks = {};
    STAT_IDS.forEach(function (s) { var set = {}; Object.keys(st[s].byDay).forEach(function (d) { set[d] = true; }); statStreaks[s] = streakOf(set, tk); });
    G = { today: tk, week: weekStart(tk), stats: st, statXp: statXp, totalXp: totalXp, hero: hero, tier: tier, levels: levels, harmony: harm.value, minStat: harm.min, harmonyBonus: Math.round(HARMONY_MAX_BONUS * harm.value * 1000) / 1000, gate: nextTierGate(hero.level, harm.min), overall: overall, statStreaks: statStreaks, bonus: gearBonus() };
    var ctx = titleCtx(G);
    var newTitles = [];
    TITLES.forEach(function (t) {
      if (!S.titles[t.id] && t.prog(ctx) >= t.goal) { S.titles[t.id] = tk; newTitles.push(t); }
    });
    G.titles = ctx;
    G.newTitles = newTitles;
    var loot = checkSide(G.week, tk);
    G.loot = loot;
    var jr = computeJourney(tk);
    G.journey = jr;
    G.journeyEvents = jr.events;
    if (changed || newTitles.length || loot.length || jr.changed) save();
    return G;
  }

  /* ---------------- DOM helpers ---------------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else if (k === "style") e.setAttribute("style", v);
      else e.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c === null || c === undefined || c === false) return; e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); });
    return e;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtNum(n) { n = Math.round(n * 10) / 10; return (Math.round(n) === n ? String(n) : n.toFixed(1)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  function toast(msg, ms) {
    var t = h("div", { class: "toast", text: msg });
    $("#toasts").appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 300); }, ms || 2200);
  }

  /* ---------------- pixel sprite ----------------
     26 wide x 28 tall grid. Each stat drives its own visual feature; the feature's size/brightness
     follows that stat's level, and a stat that lags behind the best stat (or is weakened by drain)
     looks dull, so a balanced hero looks complete.
     STR = build + sword (right hand), VIT = healthy glow/skin color, INT = glowing amulet,
     DIS = shield + armor (left arm), WEALTH = gold trim + coin pouch, CHA = cape/banner. */
  var W_ = 26, H_ = 28;
  function featureLevel(lv) { return lv <= 1 ? 0 : lv <= 3 ? 1 : lv <= 6 ? 2 : 3; }
  function spriteSVG(opts) {
    opts = opts || {};
    var tier = opts.tier || 1;
    var gear = opts.gear || {};
    var L = opts.levels || { STR: 1, VIT: 1, INT: 1, DIS: 1, WEALTH: 1, CHA: 1 };
    var weak = opts.weak || {};
    var maxL = 1; STAT_IDS.forEach(function (s) { if (L[s] > maxL) maxL = L[s]; });
    var F = {}, dull = {};
    STAT_IDS.forEach(function (s) {
      F[s] = featureLevel(L[s] || 1);
      dull[s] = !!weak[s] || (maxL >= 3 && (L[s] || 1) < maxL * 0.6);
      if (dull[s] && F[s] > 0) F[s] = Math.max(0, F[s] - 1);
    });
    var grid = [], tone = [];
    for (var y0 = 0; y0 < H_; y0++) { grid.push(new Array(W_).fill(".")); tone.push(new Array(W_).fill(0)); }
    function put(x, y, ch, t) { if (y >= 0 && y < H_ && x >= 0 && x < W_) { grid[y][x] = ch; tone[y][x] = t || 0; } }
    function get(x, y) { return (y >= 0 && y < H_ && x >= 0 && x < W_) ? grid[y][x] : "."; }
    var cx = 13;
    var bw = F.STR; /* build: 0 slim .. 3 broad */
    var tl = cx - 3 - bw, tr = cx + 2 + bw; /* torso span */

    /* CHA: cape / banner behind body */
    if (F.CHA >= 1) {
      var cl = tl - 1, cr = tr + 1;
      var bottom = F.CHA === 1 ? 18 : F.CHA === 2 ? 22 : 24;
      for (var yc = 12; yc <= bottom; yc++) {
        var spread = F.CHA >= 3 ? Math.floor((yc - 12) / 4) : 0;
        for (var xc = cl - spread; xc <= cr + spread; xc++) put(xc, yc, "c", dull.CHA ? -1 : 0);
      }
      if (F.CHA >= 3) { /* banner tips */ put(cl - 3, 24, "c"); put(cr + 3, 24, "c"); }
    }

    /* head */
    for (var xh = cx - 3; xh <= cx + 2; xh++) { put(xh, 4, "o"); put(xh, 11, "o"); }
    put(cx - 4, 5, "o"); put(cx + 3, 5, "o"); put(cx - 4, 6, "o"); put(cx + 3, 6, "o");
    for (var yh = 7; yh <= 10; yh++) { put(cx - 4, yh, "o"); put(cx + 3, yh, "o"); }
    put(cx - 3, 11, "o"); put(cx + 2, 11, "o");
    for (var x1 = cx - 3; x1 <= cx + 2; x1++) { put(x1, 5, "h"); put(x1, 6, "h"); }
    put(cx - 3, 7, "h"); put(cx + 2, 7, "h");
    for (var x2 = cx - 2; x2 <= cx + 1; x2++) { put(x2, 7, "s", dull.VIT ? -1 : F.VIT); put(x2, 9, "s", dull.VIT ? -1 : F.VIT); put(x2, 10, "s", dull.VIT ? -1 : F.VIT); }
    put(cx - 3, 8, "s", dull.VIT ? -1 : F.VIT); put(cx + 2, 8, "s", dull.VIT ? -1 : F.VIT);
    put(cx - 2, 8, "e"); put(cx + 1, 8, "e"); put(cx - 1, 8, "s", dull.VIT ? -1 : F.VIT); put(cx, 8, "s", dull.VIT ? -1 : F.VIT);

    /* neck + torso */
    put(cx - 1, 12, "s", dull.VIT ? -1 : F.VIT); put(cx, 12, "s", dull.VIT ? -1 : F.VIT);
    for (var yt = 13; yt <= 18; yt++) {
      put(tl - 1, yt, "o"); put(tr + 1, yt, "o");
      for (var xt = tl; xt <= tr; xt++) put(xt, yt, "t");
    }
    for (var xb = tl; xb <= tr; xb++) put(xb, 19, "o");
    /* arms */
    for (var ya = 13; ya <= 17; ya++) { put(tl - 2, ya, "o"); put(tl - 1, ya, "s", dull.VIT ? -1 : F.VIT); put(tr + 1, ya, "s", dull.VIT ? -1 : F.VIT); put(tr + 2, ya, "o"); }
    put(tl - 1, 13, "t"); put(tr + 1, 13, "t");
    if (bw >= 2) { /* broader arms */ for (var ya2 = 14; ya2 <= 16; ya2++) { put(tl - 1, ya2, "s", dull.VIT ? -1 : F.VIT); } }
    /* belt */
    for (var xbe = tl; xbe <= tr; xbe++) put(xbe, 18, "d");
    /* legs */
    for (var yl = 19; yl <= 23; yl++) {
      put(cx - 3, yl, "o"); put(cx - 2, yl, "p"); put(cx - 1, yl, "p"); put(cx, yl, "o"); put(cx + 1, yl, "p"); put(cx + 2, yl, "p"); put(cx + 3, yl, "o");
    }
    for (var ybo = 24; ybo <= 25; ybo++) { put(cx - 4, ybo, "o"); put(cx - 3, ybo, "b"); put(cx - 2, ybo, "b"); put(cx - 1, ybo, "b"); put(cx, ybo, "o"); put(cx + 1, ybo, "b"); put(cx + 2, ybo, "b"); put(cx + 3, ybo, "b"); put(cx + 4, ybo, "o"); }
    for (var xf = cx - 4; xf <= cx + 4; xf++) put(xf, 26, "o");

    /* DIS: armor on torso + shield on left arm */
    if (F.DIS >= 1) {
      var armorCh = F.DIS >= 2 ? "a" : "l";
      for (var yd = 13; yd <= 17; yd++) for (var xd = tl + 1; xd <= tr - 1; xd++) if (get(xd, yd) === "t") put(xd, yd, armorCh, dull.DIS ? -1 : 0);
      if (F.DIS >= 2) { put(tl, 13, "m", dull.DIS ? -1 : 0); put(tr, 13, "m", dull.DIS ? -1 : 0); }
      if (F.DIS >= 3) { put(tl - 1, 13, "m"); put(tr + 1, 13, "m"); }
    }
    if (gear.armor) {
      for (var yq = 13; yq <= 17; yq++) for (var xq = tl; xq <= tr; xq++) { var chq = get(xq, yq); if (chq === "t" || chq === "a" || chq === "l" || chq === "d") put(xq, yq, "Q"); }
    }
    var shx = tl - 3;
    if (F.DIS >= 1) {
      var shH = F.DIS === 1 ? 2 : F.DIS === 2 ? 4 : 5;
      var shW = F.DIS >= 3 ? 3 : 2;
      for (var ys = 14; ys < 14 + shH; ys++) for (var xs = shx - shW + 1; xs <= shx; xs++) put(xs, ys, "S", dull.DIS ? -1 : F.DIS);
      if (F.DIS >= 2) put(shx - Math.floor(shW / 2), 14 + Math.floor(shH / 2), "g");
    }

    /* WEALTH: gold trim + coin pouch on belt (right hip) */
    if (F.WEALTH >= 1) {
      for (var xw = tl; xw <= tr; xw++) put(xw, 18, "g", dull.WEALTH ? -1 : 0);
      if (F.WEALTH >= 2) { put(tl, 13, "g", dull.WEALTH ? -1 : 0); put(tr, 13, "g", dull.WEALTH ? -1 : 0); }
      if (F.WEALTH >= 3) { for (var xw2 = tl; xw2 <= tr; xw2++) if (get(xw2, 17) !== "o") put(xw2, 17, "g"); }
      var px = tr + 1;
      put(px, 18, "P", dull.WEALTH ? -1 : 0);
      if (F.WEALTH >= 2) { put(px, 19, "P", dull.WEALTH ? -1 : 0); put(px + 1, 19, "P", dull.WEALTH ? -1 : 0); put(px, 20, "P", dull.WEALTH ? -1 : 0); }
      if (F.WEALTH >= 3) { put(px + 1, 20, "g"); put(px, 19, "g"); }
    }

    /* INT: amulet on chest */
    if (!gear.accessory) {
      put(cx - 1, 14, "M", dull.INT ? -1 : F.INT); put(cx, 14, "M", dull.INT ? -1 : F.INT);
      if (F.INT >= 2) { put(cx - 1, 15, "M", dull.INT ? -1 : F.INT); put(cx, 15, "M", dull.INT ? -1 : F.INT); }
      if (F.INT >= 3) { put(cx - 2, 14, "M"); put(cx + 1, 14, "M"); }
    } else { put(cx - 1, 14, "C"); put(cx, 14, "C"); put(cx - 1, 15, "C"); put(cx, 15, "C"); }

    /* STR: sword in right hand (hero's left? right side of image) */
    var sx = tr + 3;
    var bladeTop = F.STR === 0 ? 12 : F.STR === 1 ? 9 : F.STR === 2 ? 6 : 4;
    var wcol = dull.STR ? -1 : F.STR;
    for (var ysw = bladeTop; ysw <= 16; ysw++) { put(sx, ysw, "W", wcol); if (F.STR >= 3) put(sx + 1, ysw, "W", wcol); }
    put(sx - 1, 17, "g", dull.STR ? -1 : 0); put(sx, 17, "g", dull.STR ? -1 : 0); put(sx + 1, 17, "g", dull.STR ? -1 : 0);
    if (F.STR >= 3) put(sx + 2, 17, "g");
    put(sx, 18, "d");
    if (gear.weapon) { for (var yg = bladeTop; yg <= 16; yg++) { put(sx, yg, "X"); if (F.STR >= 3) put(sx + 1, yg, "X"); } }

    /* tier headwear */
    if (gear.helm) {
      var hs = gear.helm.shape;
      if (hs === "cap") { for (var c1 = cx - 3; c1 <= cx + 2; c1++) { put(c1, 4, "H"); put(c1, 5, "H"); } put(cx - 4, 6, "H"); put(cx + 3, 6, "H"); }
      if (hs === "hat") { for (var c2 = cx - 5; c2 <= cx + 4; c2++) put(c2, 5, "H"); for (var c3 = cx - 3; c3 <= cx + 2; c3++) { put(c3, 3, "H"); put(c3, 4, "H"); } put(cx + 3, 2, "F"); put(cx + 3, 3, "F"); put(cx + 4, 4, "F"); }
      if (hs === "helm") { for (var c4 = cx - 4; c4 <= cx + 3; c4++) { put(c4, 4, "H"); put(c4, 5, "H"); } put(cx - 4, 6, "H"); put(cx - 4, 7, "H"); put(cx + 3, 6, "H"); put(cx + 3, 7, "H"); put(cx - 1, 6, "H"); put(cx, 6, "H"); }
      if (hs === "circlet") { for (var c5 = cx - 3; c5 <= cx + 2; c5++) put(c5, 5, "H"); put(cx - 1, 4, "H"); put(cx, 4, "H"); }
    } else if (tier >= 4) { /* crown */
      for (var xk = cx - 3; xk <= cx + 2; xk++) put(xk, 4, "g");
      put(cx - 3, 3, "g"); put(cx - 1, 3, "g"); put(cx, 2, "g"); put(cx + 2, 3, "g");
    } else if (tier >= 3) { /* headband / circlet */
      for (var xb2 = cx - 3; xb2 <= cx + 2; xb2++) put(xb2, 6, "m");
    }

    function shade(hex, t, isDull) {
      var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
      if (isDull) { var avg = (r + g + b) / 3; r = r * 0.35 + avg * 0.65; g = g * 0.35 + avg * 0.65; b = b * 0.35 + avg * 0.65; r *= 0.75; g *= 0.75; b *= 0.75; }
      else if (t > 0) { var k = t * 0.08; r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
      return "#" + [r, g, b].map(function (v) { v = Math.round(Math.max(0, Math.min(255, v))); return (v < 16 ? "0" : "") + v.toString(16); }).join("");
    }
    var base = {
      o: "#0B0B1A", h: "#5A3A22", s: "#E8B894", e: "#1A1A2E",
      t: tier >= 2 ? "#3E6BB5" : "#8A7A62", d: "#4A2F1E", p: "#3B4366", b: "#4A2F1E",
      c: tier >= 4 ? "#8A2346" : tier >= 3 ? "#2F4BB8" : "#3E8B5A",
      a: tier >= 4 ? "#DDE3F5" : "#9AA6C4", l: "#7A5A3A", m: "#B9C2DA", g: "#F2C14E",
      S: "#5C7CC9", P: "#A8703A", M: "#5AA9FF", W: "#C9D1E8",
      Q: gear.armor ? gear.armor.color : "#999", H: gear.helm ? gear.helm.color : "#999", F: "#F25C5C",
      C: gear.accessory ? gear.accessory.color : "#FFF", X: gear.weapon ? gear.weapon.color : "#DDD"
    };
    var rects = "";
    for (var gy = 0; gy < H_; gy++) for (var gx = 0; gx < W_; gx++) {
      var c = grid[gy][gx];
      if (c === "." || !base[c]) continue;
      var t = tone[gy][gx];
      var col = (c === "o") ? base[c] : shade(base[c], t > 0 ? t : 0, t < 0);
      rects += '<rect x="' + gx + '" y="' + gy + '" width="1.02" height="1.02" fill="' + col + '"/>';
    }
    var aura = "";
    /* VIT healthy glow */
    if (F.VIT >= 1 && !dull.VIT) aura += '<ellipse class="aura" cx="13" cy="15" rx="' + (6 + F.VIT) + '" ry="' + (9 + F.VIT) + '" fill="#5EE09A" opacity="' + (0.06 + F.VIT * 0.05).toFixed(2) + '"/>';
    if (tier >= 4) aura += '<ellipse class="aura legend" cx="13" cy="15" rx="12" ry="13.5" fill="#FFE27A" opacity="0.16"/><ellipse cx="13" cy="0.6" rx="4" ry="0.8" fill="none" stroke="#FFF3B0" stroke-width="0.6"/>';
    else if (tier >= 3) aura += '<ellipse class="aura" cx="13" cy="15" rx="11.5" ry="13" fill="#9FC2FF" opacity="0.10"/>';
    var sil = opts.silhouette ? "<style>.sp rect{fill:#fff !important}</style>" : "";
    return '<svg class="sprite' + (opts.silhouette ? " sil" : "") + '" viewBox="0 0 ' + W_ + " " + H_ + '" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-label="Hero sprite">' + sil + aura + '<g class="sp">' + rects + "</g></svg>";
  }
  function heroGear() {
    return { weapon: equippedItem("weapon"), armor: equippedItem("armor"), helm: equippedItem("helm"), accessory: equippedItem("accessory") };
  }
  function heroSprite(extra) {
    var weak = {};
    STAT_IDS.forEach(function (s) { weak[s] = G.stats[s].weakened; });
    var o = { tier: G.tier.tier, levels: G.levels, weak: weak, gear: heroGear() };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return spriteSVG(o);
  }


  /* ---------------- journey map + screen ---------------- */
  var MAP_W = 300, MAP_H = 760;
  /* path control points from Gullwick (bottom) to Lanternwatch (top) */
  var PATH_PTS = [[70, 712], [150, 672], [222, 624], [170, 576], [84, 540], [70, 492], [140, 452], [226, 414], [190, 366], [96, 330], [80, 282], [160, 246], [228, 206], [170, 160], [120, 118], [150, 62]];
  function pathD() { return "M" + PATH_PTS.map(function (p) { return p[0] + " " + p[1]; }).join(" L"); }
  function mapSVG() {
    var JR = G.journey;
    var svg = '<svg class="map" viewBox="0 0 ' + MAP_W + " " + MAP_H + '" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="World map">';
    /* sea */
    svg += '<rect width="' + MAP_W + '" height="' + MAP_H + '" fill="#0b2a5a"/>';
    for (var wy = 8; wy < MAP_H; wy += 22) for (var wx = (wy / 22) % 2 ? 6 : 16; wx < MAP_W; wx += 28) svg += '<rect x="' + wx + '" y="' + wy + '" width="8" height="2" fill="#17407e"/>';
    /* land masses */
    svg += '<path d="M0 760 L0 640 Q40 600 90 640 T200 650 T300 620 L300 760 Z" fill="#3f7a45"/>'; /* village coast */
    svg += '<path d="M0 640 Q30 560 0 500 L0 470 L300 470 L300 560 Q250 520 210 560 T120 560 T0 600 Z" fill="#245c38"/>';
    svg += '<rect x="0" y="440" width="300" height="180" fill="#245c38" opacity="0.0"/>';
    /* pines */
    var pines = [[20, 600], [40, 560], [250, 600], [270, 540], [30, 520], [260, 500], [120, 600], [200, 590], [50, 470], [240, 460]];
    pines.forEach(function (t) { svg += '<polygon points="' + t[0] + "," + (t[1] - 22) + " " + (t[0] - 9) + "," + t[1] + " " + (t[0] + 9) + "," + t[1] + '" fill="#143d27"/><rect x="' + (t[0] - 1) + '" y="' + t[1] + '" width="3" height="5" fill="#4a2f1e"/>'; });
    /* harbor city */
    svg += '<path d="M0 470 L300 470 L300 380 Q240 400 180 380 T60 390 T0 380 Z" fill="#5d6a55"/>';
    svg += '<rect x="0" y="372" width="300" height="30" fill="#1d4f86"/>';
    [[30, 420, "#b5563f"], [58, 412, "#d8c38a"], [86, 424, "#8d6aa8"], [200, 418, "#c9a15a"], [232, 410, "#b5563f"], [262, 422, "#d8c38a"]].forEach(function (b) {
      svg += '<rect x="' + b[0] + '" y="' + b[1] + '" width="20" height="' + (452 - b[1]) + '" fill="' + b[2] + '"/><polygon points="' + (b[0] - 2) + "," + b[1] + " " + (b[0] + 10) + "," + (b[1] - 10) + " " + (b[0] + 22) + "," + b[1] + '" fill="#3a2a3a"/>';
    });
    for (var mx = 20; mx < 300; mx += 40) svg += '<rect x="' + mx + '" y="384" width="2" height="14" fill="#5a3a22"/><polygon points="' + (mx + 2) + ",384 " + (mx + 2) + ",394 " + (mx + 12) + ",394\" fill=\"#eeeeee\"/>";
    /* mountains */
    svg += '<rect x="0" y="250" width="300" height="124" fill="#6d7386"/>';
    [[40, 370, 70], [120, 372, 100], [210, 372, 80], [280, 372, 60]].forEach(function (m) {
      svg += '<polygon points="' + (m[0] - m[2] / 2) + "," + m[1] + " " + m[0] + "," + (m[1] - m[2]) + " " + (m[0] + m[2] / 2) + "," + m[1] + '" fill="#8a90a6"/>';
      svg += '<polygon points="' + (m[0] - m[2] * 0.15) + "," + (m[1] - m[2] * 0.7) + " " + m[0] + "," + (m[1] - m[2]) + " " + (m[0] + m[2] * 0.15) + "," + (m[1] - m[2] * 0.7) + '" fill="#f2f6ff"/>';
    });
    /* frozen north */
    svg += '<rect x="0" y="110" width="300" height="142" fill="#cfe6f5"/>';
    for (var fy = 122; fy < 250; fy += 26) for (var fx = (fy / 26) % 2 ? 10 : 30; fx < 300; fx += 46) svg += '<rect x="' + fx + '" y="' + fy + '" width="14" height="3" fill="#a9cbe4"/>';
    svg += '<polygon points="20,250 50,200 80,250" fill="#eaf6ff"/><polygon points="230,250 260,190 290,250" fill="#eaf6ff"/>';
    /* aurora */
    svg += '<path d="M0 130 Q75 110 150 128 T300 120" stroke="#7CF5D0" stroke-width="4" fill="none" opacity="0.45"/>';
    /* headland + lighthouse */
    svg += '<path d="M0 110 L300 110 L300 0 L0 0 Z" fill="#0b2a5a"/>';
    svg += '<path d="M70 110 Q90 40 150 36 Q215 40 235 110 Z" fill="#6b7280"/>';
    svg += '<rect x="138" y="40" width="24" height="56" fill="#f4f1e8"/><rect x="138" y="52" width="24" height="8" fill="#c0392b"/><rect x="138" y="74" width="24" height="8" fill="#c0392b"/>';
    svg += '<rect x="140" y="30" width="20" height="10" fill="#ffe27a"/><polygon points="138,30 150,20 162,30" fill="#3a2a3a"/>';
    svg += '<polygon points="140,34 60,20 60,48" fill="#ffe27a" opacity="0.25"/><polygon points="160,34 240,20 240,48" fill="#ffe27a" opacity="0.25"/>';
    /* village houses + boats */
    [[24, 690, "#c0392b"], [52, 700, "#d8c38a"], [230, 694, "#3e6bb5"]].forEach(function (b) {
      svg += '<rect x="' + b[0] + '" y="' + b[1] + '" width="22" height="18" fill="' + b[2] + '"/><polygon points="' + (b[0] - 2) + "," + b[1] + " " + (b[0] + 11) + "," + (b[1] - 10) + " " + (b[0] + 24) + "," + b[1] + '" fill="#3a2a3a"/>';
    });
    svg += '<polygon points="262,736 292,736 286,744 268,744" fill="#7a4a2a"/><rect x="276" y="722" width="2" height="14" fill="#eee"/>';
    /* path */
    svg += '<path d="' + pathD() + '" stroke="#2a1d10" stroke-width="8" fill="none" stroke-linejoin="round"/>';
    svg += '<path id="jpath" d="' + pathD() + '" stroke="#e6c98a" stroke-width="5" fill="none" stroke-dasharray="6 4" stroke-linejoin="round"/>';
    svg += "</svg>";
    return svg;
  }
  function renderJourney() {
    var JR = G.journey;
    var curR = REGIONS[JR.current];
    var curS = JR.regions[JR.current];
    var mapBox = h("div", { class: "mapbox", html: mapSVG() });
    var mapWin = h("section", { class: "win jmap" }, [
      h("h2", { class: "wtitle", text: "Journey" }),
      h("p", { class: "muted small", text: JR.allBeaten ? "The coast is open. Your ship and charter are yours." : "Now: " + curR.name + " · " + curR.sub + " · journey XP " + fmtNum(JR.xp) }),
      mapBox
    ]);
    /* markers + hero placed after layout using path length */
    setTimeout(function () { placeMapMarkers(mapBox); }, 0);

    var bossWin = null;
    if (!JR.allBeaten) {
      var statusTxt = "";
      if (curS.status === "fighting") statusTxt = "Fighting · " + curS.daysLeft + " day" + (curS.daysLeft === 1 ? "" : "s") + " left";
      else if (curS.status === "waiting") statusTxt = "Returns " + fmtDay(curS.returns);
      else statusTxt = "Ahead · guardian waits at " + fmtNum(curR.bossAt) + " XP";
      bossWin = h("section", { class: "win boss" }, [
        h("h2", { class: "wtitle", text: "Guardian: " + curR.boss }),
        h("div", { class: "xphead" }, [h("span", { text: "HP" }), h("span", { text: fmtNum(curS.status === "open" ? curR.hp : curS.hp) + " / " + curR.hp })]),
        h("div", { html: bar((curS.status === "open" ? curR.hp : curS.hp) / curR.hp, "#F0645A", "hp") }),
        h("p", { class: "muted small", text: statusTxt + ". Every action you log deals damage equal to its XP. Beat it within 7 days to open the next region." })
      ]);
    } else {
      bossWin = h("section", { class: "win" }, [h("h2", { class: "wtitle", text: "Journey complete" }), h("p", { text: "Every guardian has fallen. The lighthouse lamp burns for your ship." })]);
    }
    var chapWin = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Story" }),
      h("div", { class: "chapters" }, REGIONS.map(function (R, ri) {
        var rs = JR.regions[ri] || { open: false };
        var chs = JR.chapters.filter(function (c) { return c.region === ri; });
        return h("div", { class: "region" + (rs.open ? "" : " locked") }, [
          h("div", { class: "rname", text: (rs.open ? "" : "🔒 ") + R.name + " · " + R.sub + (rs.defeated ? "  ✔" : "") }),
          h("div", { class: "clist" }, chs.map(function (c) {
            return h("button", { class: "chap" + (c.unlocked ? "" : " locked"), type: "button", "data-chap": c.id, disabled: !c.unlocked, onclick: function () { showScene(c, true); } }, [
              h("span", { text: (c.unlocked ? "▸ " : "· ") + (c.unlocked ? c.title : "???") }),
              h("span", { class: "muted small", text: fmtNum(c.at) + " XP" })
            ]);
          })),
          h("div", { class: "muted small", text: "Guardian: " + R.boss + " at " + fmtNum(R.bossAt) + " XP" + (rs.defeated ? " · beaten " + fmtDay(rs.defeated) : "") })
        ]);
      }))
    ]);
    return [mapWin, bossWin, chapWin];
  }
  function placeMapMarkers(mapBox) {
    var svg = mapBox.querySelector("svg"); if (!svg) return;
    var path = svg.querySelector("#jpath"); if (!path) return;
    var len = path.getTotalLength();
    var JR = G.journey;
    function at(xp) { var f = Math.max(0, Math.min(1, xp / JOURNEY_END_XP)); return path.getPointAtLength(f * len); }
    var ns = "http://www.w3.org/2000/svg";
    REGIONS.forEach(function (R, ri) {
      var rs = JR.regions[ri] || {};
      var p = at(R.bossAt);
      var g = document.createElementNS(ns, "g");
      var c = document.createElementNS(ns, "rect");
      c.setAttribute("x", p.x - 6); c.setAttribute("y", p.y - 6); c.setAttribute("width", 12); c.setAttribute("height", 12);
      c.setAttribute("fill", rs.defeated ? "#5EE09A" : rs.status === "fighting" ? "#F0645A" : "#8d97cc");
      c.setAttribute("stroke", "#0b0b1a"); c.setAttribute("stroke-width", "2");
      c.setAttribute("transform", "rotate(45 " + p.x + " " + p.y + ")");
      g.appendChild(c);
      var t = document.createElementNS(ns, "text");
      var right = p.x < MAP_W / 2;
      t.setAttribute("x", right ? p.x + 12 : p.x - 12); t.setAttribute("y", p.y + 4);
      t.setAttribute("text-anchor", right ? "start" : "end");
      t.setAttribute("font-size", "12"); t.setAttribute("fill", "#ffffff"); t.setAttribute("stroke", "#06082a"); t.setAttribute("stroke-width", "3"); t.setAttribute("paint-order", "stroke");
      t.textContent = R.name;
      g.appendChild(t);
      svg.appendChild(g);
    });
    /* region start labels omitted; hero marker */
    var hp = at(JR.pos);
    var fo = document.createElementNS(ns, "g");
    fo.setAttribute("class", "maphero");
    fo.setAttribute("transform", "translate(" + (hp.x - 13) + " " + (hp.y - 30) + ")");
    var inner = document.createElementNS(ns, "svg");
    inner.setAttribute("width", "26"); inner.setAttribute("height", "28");
    inner.setAttribute("viewBox", "0 0 26 28");
    var tmp = document.createElement("div"); tmp.innerHTML = heroSprite();
    var src = tmp.querySelector("svg");
    inner.innerHTML = src ? src.innerHTML : "";
    fo.appendChild(inner);
    svg.appendChild(fo);
  }

  /* story dialog scene */
  function showScene(ch, manual) {
    var ov = $("#overlay");
    if (!manual) { /* queued */ } else ov.innerHTML = "";
    var R = REGIONS[ch.region];
    var lines = storyLines(ch.lines);
    var i = 0;
    var textEl = h("div", { class: "scene-text" });
    var next = h("span", { class: "scene-next", text: "▼" });
    var box = h("div", { class: "win dialog scene" }, [
      h("div", { class: "dhead", text: R.name + " · " + ch.title }),
      textEl, next
    ]);
    var wrap = h("div", { class: "ov sceneov" }, [box]);
    function show() { textEl.textContent = lines[i]; next.textContent = i < lines.length - 1 ? "▼" : "▶ close"; }
    wrap.addEventListener("click", function () {
      if (i < lines.length - 1) { i++; show(); }
      else {
        S.journey.seen[ch.id] = true; save();
        ov.innerHTML = "";
        if (!manual) nextEvent();
      }
    });
    show();
    ov.appendChild(wrap);
  }
  function unseenChapters() {
    return G.journey.chapters.filter(function (c) { return c.unlocked && !c.seen; });
  }

  /* ---------------- rendering ---------------- */
  var view = "hero";
  var statsRange = 7;
  var editingAction = null; /* id or "new" */

  function bar(pct, color, cls) {
    return '<div class="bar ' + (cls || "") + '"><div class="fill" style="width:' + Math.round(pct * 1000) / 10 + "%;background:" + color + '"></div><div class="shine"></div></div>';
  }

  function renderTabs() {
    var tabs = [["hero", "Hero"], ["log", "Actions"], ["journey", "Journey"], ["stats", "Stats"], ["gear", "Gear"], ["edit", "Edit"]];
    return h("nav", { class: "tabs" }, tabs.map(function (t) {
      return h("button", { class: "tab" + (view === t[0] ? " on" : ""), type: "button", "data-view": t[0], onclick: function () { view = t[0]; editingAction = null; render(); window.scrollTo(0, 0); } }, [t[1]]);
    }));
  }

  function statRow(sid, opts) {
    opts = opts || {};
    var def = statDef(sid), st = G.stats[sid], li = levelInfo(st.xp);
    var todayGain = st.byDay[G.today] || 0;
    return h("div", { class: "statrow" + (st.weakened ? " weak" : ""), "data-stat": sid }, [
      h("div", { class: "statlbl" }, [
        h("span", { class: "statid", style: "color:" + def.color, text: sid }),
        h("span", { class: "statlv", text: "Lv " + li.level }),
        st.weakened ? h("span", { class: "weakbadge", title: "No XP for " + st.daysIdle + " days", text: "▼ weak" }) : null
      ]),
      h("div", { class: "statbarwrap", html: bar(li.pct, st.weakened ? "#7C6A8E" : def.color, "stat") }),
      h("div", { class: "statxp" }, [
        h("span", { text: fmtNum(li.into) + "/" + li.need }),
        todayGain > 0 ? h("span", { class: "todaygain", text: " +" + fmtNum(todayGain) }) : null
      ])
    ]);
  }

  function renderHero() {
    var weak = STAT_IDS.filter(function (s) { return G.stats[s].weakened; });
    var titleObj = S.activeTitle ? TITLES.filter(function (t) { return t.id === S.activeTitle && S.titles[t.id]; })[0] : null;
    var gateTxt = "";
    if (G.gate) {
      var nx = G.gate.next;
      var lag = STAT_IDS.filter(function (s) { return G.levels[s] < nx.floor; });
      gateTxt = "Next: " + nx.name + " at Lv " + nx.min + (lag.length ? ", every stat Lv " + nx.floor + " (needs " + lag.join(", ") + ")" : ", every stat Lv " + nx.floor + " ✓");
    }
    var todayXp = 0, todayCount = 0;
    S.logs.forEach(function (l) { if (l.day === G.today) { todayCount++; STAT_IDS.forEach(function (s) { todayXp += l.gains[s] || 0; }); } });
    var card = h("section", { class: "win hero" }, [
      h("div", { class: "herotop" }, [
        h("div", { class: "spritebox tier" + G.tier.tier, html: heroSprite() }),
        h("div", { class: "herometa" }, [
          h("div", { class: "heroname", text: S.heroName }),
          h("div", { class: "heroclass", text: "Lv " + G.hero.level + " " + G.tier.name + (titleObj ? " · " + titleObj.name : "") }),
          h("div", { class: "xpwrap", html: '<div class="xphead"><span>EXP</span><span>' + fmtNum(G.hero.into) + " / " + G.hero.need + '</span></div>' + bar(G.hero.pct, "#6FD3FF", "xp") }),
          h("div", { class: "heroline" }, [
            h("span", { text: "Total " + fmtNum(G.totalXp) + " XP" }),
            h("span", { class: "streak", text: "🔥 " + G.overall.cur + "d streak" })
          ])
        ])
      ]),
      h("div", { class: "harmony" }, [
        h("div", { class: "hhead" }, [h("span", { text: "HARMONY" }), h("span", { text: Math.round(G.harmony * 100) + "%  ·  XP bonus +" + Math.round(G.harmonyBonus * 100) + "%" })]),
        h("div", { html: bar(G.harmony, "#F2C14E", "harm") }),
        gateTxt ? h("div", { class: "gate muted small", text: gateTxt }) : null
      ]),
      weak.length ? h("div", { class: "warn", text: "⚠ Weakened: " + weak.join(", ") + ". Log something for " + (weak.length > 1 ? "these stats" : "this stat") + " to stop the drain." }) : null,
      h("div", { class: "stats" }, STAT_IDS.map(function (s) { return statRow(s); })),
      h("div", { class: "todayline" }, [
        h("span", { text: fmtDay(G.today) }),
        h("span", { text: "Today: " + todayCount + " action" + (todayCount === 1 ? "" : "s") + " · +" + fmtNum(todayXp) + " XP" })
      ])
    ]);
    var todays = S.logs.filter(function (l) { return l.day === G.today; }).sort(function (a, b) { return b.ts - a.ts; });
    var logWin = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Today's Log" }),
      todays.length ? h("ul", { class: "loglist" }, todays.map(function (l) {
        return h("li", {}, [
          h("span", { class: "lt", text: fmtTime(l.ts) }),
          h("span", { class: "ln" }, [l.name, l.sync ? h("span", { class: "synctag", title: l.source ? "Synced from " + l.source : "Synced", text: "sync" }) : null]),
          h("span", { class: "lg", text: gainsText(l.gains) }),
          h("button", { class: "mini danger", type: "button", "aria-label": "Undo " + l.name, onclick: function () { removeLog(l.id); } }, ["✕"])
        ]);
      })) : h("p", { class: "muted", text: "Nothing logged yet today. Open Actions to start." }),
      h("button", { class: "btn pri", type: "button", onclick: function () { view = "log"; render(); window.scrollTo(0, 0); } }, ["▶ Log an action"])
    ]);
    return [card, logWin];
  }
  function gainsText(g) {
    return STAT_IDS.filter(function (s) { return g[s] > 0; }).map(function (s) { return s + " +" + fmtNum(g[s]); }).join("  ");
  }

  function activeActions() { return S.actions.filter(function (a) { return !a.archived; }).sort(function (a, b) { return a.order - b.order; }); }

  function renderLog() {
    var counts = {};
    S.logs.forEach(function (l) { if (l.day === G.today) counts[l.actionId] = (counts[l.actionId] || 0) + 1; });
    var bonus = G.bonus;
    var bonusTxt = (G.harmonyBonus > 0 ? "Harmony +" + Math.round(G.harmonyBonus * 100) + "% to all" : "");
    var gb = STAT_IDS.filter(function (s) { return bonus[s] > 0; }).map(function (s) { return s + " +" + Math.round(bonus[s] * 100) + "%"; }).join(", ");
    if (gb) bonusTxt += (bonusTxt ? " · " : "") + "Gear: " + gb;
    var menu = h("section", { class: "win menu" }, [
      h("h2", { class: "wtitle", text: "Actions" }),
      bonusTxt ? h("p", { class: "muted small", text: bonusTxt }) : null,
      h("div", { class: "acts" }, activeActions().map(function (a) {
        var n = counts[a.id] || 0;
        return h("div", { class: "actrow" }, [
          h("button", { class: "act" + (n ? " done" : ""), type: "button", "data-action": a.id, onclick: function (ev) { logAction(a.id, ev.currentTarget); } }, [
            h("span", { class: "cursor", text: "▶" }),
            h("span", { class: "an", text: a.name }),
            h("span", { class: "ag", text: gainsText(a.gains) }),
            n ? h("span", { class: "cnt", text: "×" + n }) : null
          ]),
          n ? h("button", { class: "mini undo", type: "button", "aria-label": "Undo last " + a.name, onclick: function () { undoLast(a.id); } }, ["−"]) : null
        ]);
      }))
    ]);
    return [menu];
  }

  function chartFor(sid, range) {
    var def = statDef(sid), st = G.stats[sid];
    var days = [];
    for (var i = range - 1; i >= 0; i--) days.push(addDays(G.today, -i));
    var vals = days.map(function (d) { return st.byDay[d] || 0; });
    var max = Math.max.apply(null, vals.concat([1]));
    var W = 300, H = 64, n = days.length, gap = range === 7 ? 6 : 2;
    var bw = (W - gap * (n - 1)) / n;
    var svg = '<svg class="chart" viewBox="0 0 ' + W + " " + (H + 14) + '" preserveAspectRatio="none" role="img" aria-label="' + sid + " XP last " + range + ' days">';
    svg += '<line x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '" stroke="#6C79B8" stroke-width="1"/>';
    vals.forEach(function (v, i) {
      var bh = v > 0 ? Math.max(2, (v / max) * (H - 4)) : 0;
      var x = i * (bw + gap);
      if (bh) svg += '<rect x="' + x.toFixed(1) + '" y="' + (H - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + def.color + '"/>';
      if (range === 7) svg += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H + 11) + '" font-size="9" text-anchor="middle" fill="#A9B3DC">' + DOW[dow(days[i])].slice(0, 2) + "</text>";
    });
    if (range === 30) {
      svg += '<text x="0" y="' + (H + 11) + '" font-size="9" fill="#A9B3DC">' + fmtShort(days[0]) + "</text>";
      svg += '<text x="' + W + '" y="' + (H + 11) + '" font-size="9" text-anchor="end" fill="#A9B3DC">' + fmtShort(days[n - 1]) + "</text>";
    }
    svg += "</svg>";
    var sum = vals.reduce(function (a, b) { return a + b; }, 0);
    var s = G.statStreaks[sid];
    return h("div", { class: "chartbox" }, [
      h("div", { class: "charthead" }, [
        h("span", { style: "color:" + def.color, text: sid }),
        h("span", { class: "muted small", text: "Lv " + levelInfo(st.xp).level + " · " + fmtNum(sum) + " XP in " + range + "d" }),
        h("span", { class: "muted small", text: "streak " + s.cur + "d · best " + s.best + "d" })
      ]),
      h("div", { html: svg })
    ]);
  }

  function renderStats() {
    var bestAny = G.overall.best;
    var head = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Stats" }),
      h("div", { class: "kv" }, [h("span", { text: "Hero level" }), h("b", { text: "Lv " + G.hero.level + " " + G.tier.name })]),
      h("div", { class: "kv" }, [h("span", { text: "Harmony" }), h("b", { text: Math.round(G.harmony * 100) + "% (+" + Math.round(G.harmonyBonus * 100) + "% XP)" })]),
      h("div", { class: "kv" }, [h("span", { text: "Total XP" }), h("b", { text: fmtNum(G.totalXp) })]),
      h("div", { class: "kv" }, [h("span", { text: "Overall streak" }), h("b", { text: G.overall.cur + " days" })]),
      h("div", { class: "kv" }, [h("span", { text: "Best streak" }), h("b", { text: bestAny + " days" })]),
      h("div", { class: "kv" }, [h("span", { text: "Actions logged" }), h("b", { text: String(S.logs.length) })])
    ]);
    var table = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Training Streaks" }),
      h("table", { class: "streaks" }, [
        h("thead", {}, [h("tr", {}, [h("th", { text: "Stat" }), h("th", { text: "Lv" }), h("th", { text: "XP" }), h("th", { text: "Streak" }), h("th", { text: "Best" })])]),
        h("tbody", {}, STAT_IDS.map(function (s) {
          var d = statDef(s), st = G.stats[s];
          return h("tr", { class: st.weakened ? "weak" : "" }, [
            h("td", { style: "color:" + d.color, text: s + (st.weakened ? " ▼" : "") }),
            h("td", { text: String(levelInfo(st.xp).level) }),
            h("td", { text: fmtNum(st.xp) + (st.drained > 0 ? " (−" + fmtNum(st.drained) + ")" : "") }),
            h("td", { text: G.statStreaks[s].cur + "d" }),
            h("td", { text: G.statStreaks[s].best + "d" })
          ]);
        }))
      ]),
      h("p", { class: "muted small", text: "A stat's training streak counts days in a row it gained XP. (−n) is XP lost to drain." })
    ]);
    var charts = h("section", { class: "win" }, [
      h("div", { class: "seg" }, [7, 30].map(function (r) {
        return h("button", { class: "segbtn" + (statsRange === r ? " on" : ""), type: "button", onclick: function () { statsRange = r; render(); } }, [r + " days"]);
      }))
    ].concat(STAT_IDS.map(function (s) { return chartFor(s, statsRange); })));
    return [head, table, charts, renderTitles()];
  }

  function renderTitles() {
    var ctx = G.titles;
    var earned = TITLES.filter(function (t) { return S.titles[t.id]; }).length;
    return h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Titles & Trophies  " + earned + "/" + TITLES.length }),
      h("p", { class: "muted small", text: "Tap an earned title to wear it under your name." }),
      h("div", { class: "titles" }, TITLES.map(function (t) {
        var got = !!S.titles[t.id];
        var active = S.activeTitle === t.id;
        var p = Math.min(t.goal, t.prog(ctx));
        return h("button", { class: "title" + (got ? " got" : "") + (active ? " active" : ""), type: "button", "data-title": t.id, onclick: function () {
          if (!got) { toast(t.desc + ": " + fmtNum(p) + "/" + t.goal); return; }
          S.activeTitle = active ? null : t.id; save(); render();
          if (!active) toast("Title equipped: " + t.name);
        } }, [
          h("span", { class: "trophy", text: got ? "🏆" : "🔒" }),
          h("span", { class: "tname", text: t.name }),
          h("span", { class: "tdesc", text: t.desc }),
          h("span", { class: "tprog", text: got ? (active ? "★ equipped" : "earned " + fmtDay(S.titles[t.id])) : fmtNum(p) + " / " + t.goal })
        ]);
      }))
    ]);
  }

  function itemLine(it) {
    return RARITY[it.rarity].name + " · " + it.slot + " · +" + Math.round(RARITY[it.rarity].bonus * 100) + "% " + it.stat + " XP";
  }
  function renderGear() {
    var wk = G.week, w = S.side.weeks[wk];
    var side = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Side Quests" }),
      h("p", { class: "muted small", text: "Week of " + fmtDay(wk) + " · new quests every Monday. Completing one drops loot." }),
      h("div", { class: "sides" }, (w ? w.quests : []).map(function (q) {
        var def = sideDef(q.id); if (!def) return null;
        var p = sideProgress(q, wk);
        var loot = q.loot ? S.inventory.filter(function (i) { return i.uid === q.loot; })[0] : null;
        var lit = loot ? itemDef(loot.itemId) : null;
        return h("div", { class: "side" + (q.done ? " done" : "") }, [
          h("div", { class: "sname", text: (q.done ? "✔ " : "◇ ") + def.name }),
          h("div", { html: bar(Math.min(1, p.n / p.target), q.done ? "#5EE09A" : "#F2C14E", "thin") }),
          h("div", { class: "sprog muted small", text: Math.min(p.n, p.target) + " / " + p.target + (lit ? "  ·  loot: " + lit.name + " (" + RARITY[lit.rarity].name + ")" : "") })
        ]);
      }))
    ]);
    var eq = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Equipment" }),
      h("div", { class: "eqgrid" }, [
        h("div", { class: "spritebox small tier" + G.tier.tier, html: heroSprite() }),
        h("div", { class: "slots" }, SLOTS.map(function (slot) {
          var it = equippedItem(slot);
          return h("div", { class: "slot" }, [
            h("span", { class: "slotname", text: slot }),
            it ? h("span", { class: "slotitem", style: "color:" + RARITY[it.rarity].color, text: it.name }) : h("span", { class: "muted", text: "—" }),
            it ? h("button", { class: "mini", type: "button", onclick: function () { S.equip[slot] = null; save(); render(); } }, ["Unequip"]) : null
          ]);
        }))
      ]),
      (function () {
        var b = G.bonus, t = STAT_IDS.filter(function (s) { return b[s] > 0; }).map(function (s) { return s + " +" + Math.round(b[s] * 100) + "%"; }).join(", ");
        return h("p", { class: "muted small", text: t ? "Active bonuses: " + t : "Equipped gear gives a small XP bonus to its stat." });
      })()
    ]);
    var inv = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Inventory  " + S.inventory.length }),
      S.inventory.length ? h("div", { class: "inv" }, S.inventory.slice().reverse().map(function (i) {
        var it = itemDef(i.itemId);
        var on = S.equip[it.slot] === i.uid;
        return h("div", { class: "invitem" + (on ? " on" : ""), style: "border-color:" + RARITY[it.rarity].color }, [
          h("div", { class: "iname", style: "color:" + RARITY[it.rarity].color, text: it.name }),
          h("div", { class: "muted small", text: itemLine(it) }),
          h("button", { class: "mini" + (on ? " on" : ""), type: "button", onclick: function () { S.equip[it.slot] = on ? null : i.uid; save(); render(); } }, [on ? "Equipped" : "Equip"])
        ]);
      })) : h("p", { class: "muted", text: "No loot yet. Finish side quests to find gear." })
    ]);
    return [side, eq, inv];
  }

  function renderEdit() {
    if (editingAction) return [renderActionForm()];
    var list = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Edit Actions" }),
      h("div", { class: "edits" }, S.actions.slice().sort(function (a, b) { return a.order - b.order; }).map(function (a, idx, arr) {
        return h("div", { class: "editrow" + (a.archived ? " arch" : "") }, [
          h("div", { class: "einfo" }, [h("div", { class: "an", text: a.name + (a.archived ? " (hidden)" : "") }), h("div", { class: "ag", text: gainsText(a.gains) || "no XP set" })]),
          h("div", { class: "ebtns" }, [
            h("button", { class: "mini", type: "button", "aria-label": "Move up", disabled: idx === 0, onclick: function () { moveAction(a.id, -1); } }, ["▲"]),
            h("button", { class: "mini", type: "button", "aria-label": "Move down", disabled: idx === arr.length - 1, onclick: function () { moveAction(a.id, 1); } }, ["▼"]),
            h("button", { class: "mini", type: "button", onclick: function () { editingAction = a.id; render(); } }, ["Edit"])
          ])
        ]);
      })),
      h("button", { class: "btn pri", type: "button", onclick: function () { editingAction = "new"; render(); } }, ["+ Add action"])
    ]);
    var name = h("section", { class: "win" }, [
      h("h2", { class: "wtitle", text: "Hero" }),
      (function () {
        var inp = h("input", { type: "text", value: S.heroName, maxlength: "20", "aria-label": "Hero name" });
        return h("div", { class: "row" }, [inp, h("button", { class: "btn sm", type: "button", onclick: function () { var v = inp.value.trim(); if (v) { S.heroName = v.slice(0, 20); save(); render(); toast("Name saved"); } } }, ["Save name"])]);
      })(),
      h("p", { class: "muted small", text: "A day runs 4:00 AM to 4:00 AM Eastern. Stats with no XP for 7 days start losing 2% of their level progress per day (never a level)." })
    ]);
    return [list, name, renderSync(), renderBackup()];
  }

  function renderActionForm() {
    var isNew = editingAction === "new";
    var a = isNew ? { id: null, name: "", gains: {}, archived: false } : S.actions.filter(function (x) { return x.id === editingAction; })[0];
    if (!a) { editingAction = null; return renderEdit()[0]; }
    var nameInp = h("input", { type: "text", value: a.name, maxlength: "60", placeholder: "Action name", "aria-label": "Action name" });
    var inputs = {};
    var rows = STATS.map(function (s) {
      var inp = h("input", { type: "number", inputmode: "numeric", min: "0", step: "1", value: a.gains[s.id] ? String(a.gains[s.id]) : "", placeholder: "0", "aria-label": s.id + " XP", "data-stat": s.id });
      inputs[s.id] = inp;
      return h("label", { class: "gainrow" }, [h("span", { class: "statid", style: "color:" + s.color, text: s.id }), h("span", { class: "muted small", text: s.name }), inp]);
    });
    var kids = [
      h("h2", { class: "wtitle", text: isNew ? "New Action" : "Edit Action" }),
      nameInp,
      h("p", { class: "muted small", text: "XP this action gives to each stat:" }),
      h("div", { class: "gains" }, rows),
      h("div", { class: "row" }, [
        h("button", { class: "btn pri", type: "button", onclick: function () {
          var nm = nameInp.value.trim();
          if (!nm) { toast("Give the action a name."); return; }
          var g = {}; STAT_IDS.forEach(function (s) { var v = Number(inputs[s].value); if (isFinite(v) && v > 0) g[s] = Math.round(v); });
          if (!Object.keys(g).length) { toast("Set XP for at least one stat."); return; }
          if (isNew) {
            var maxO = S.actions.reduce(function (m, x) { return Math.max(m, x.order); }, -1);
            S.actions.push({ id: uid("a"), name: nm.slice(0, 60), gains: g, order: maxO + 1, archived: false });
          } else { a.name = nm.slice(0, 60); a.gains = g; }
          save(); editingAction = null; render(); toast("Saved");
        } }, ["Save"]),
        h("button", { class: "btn sm", type: "button", onclick: function () { editingAction = null; render(); } }, ["Cancel"])
      ])
    ];
    if (!isNew) {
      kids.push(h("div", { class: "row" }, [
        h("button", { class: "btn sm", type: "button", onclick: function () { a.archived = !a.archived; save(); editingAction = null; render(); } }, [a.archived ? "Show in Actions" : "Hide from Actions"]),
        h("button", { class: "btn sm danger", type: "button", onclick: function () {
          if (!window.confirm("Delete \"" + a.name + "\"? XP you already earned from it is kept.")) return;
          S.actions = S.actions.filter(function (x) { return x.id !== a.id; });
          save(); editingAction = null; render(); toast("Deleted");
        } }, ["Delete"])
      ]));
    }
    return h("section", { class: "win" }, kids);
  }
  function moveAction(id, dir) {
    var arr = S.actions.slice().sort(function (a, b) { return a.order - b.order; });
    var i = arr.map(function (a) { return a.id; }).indexOf(id), j = i + dir;
    if (j < 0 || j >= arr.length) return;
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    arr.forEach(function (a, k) { a.order = k; });
    save(); render();
  }

  function exportData() {
    var data = JSON.stringify(S, null, 1);
    var name = "gamify-backup-" + G.today + ".json";
    try {
      var blob = new Blob([data], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = h("a", { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      toast("Exported " + name);
    } catch (e) { toast("Download failed. Use Show backup JSON instead."); }
  }
  function importData(text) {
    var o;
    try { o = JSON.parse(text); } catch (e) { toast("That is not valid JSON."); return; }
    var n = normalize(o);
    if (!n) { toast("That is not a Gamify backup."); return; }
    if (!window.confirm("Replace everything saved on this phone with this backup?")) return;
    S = n; save(); compute();
    S.seenLevel = G.hero.level; S.seenTier = G.tier.tier; S.seenTitles = Object.keys(S.titles); save();
    render(); toast("Backup imported");
  }
  function renderBackup() {
    var ta = h("textarea", { placeholder: "Paste backup JSON here to import", "aria-label": "Backup JSON" });
    var file = h("input", { type: "file", accept: "application/json,.json", class: "file", "aria-label": "Import backup file" });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { importData(String(r.result)); };
      r.readAsText(f);
      file.value = "";
    });
    var body = h("div", { class: "body" }, [
      h("p", { text: "All data stays on this phone. Export a backup now and then." }),
      h("div", { class: "row" }, [
        h("button", { class: "btn sm pri", type: "button", onclick: exportData }, ["Export JSON"]),
        h("button", { class: "btn sm", type: "button", onclick: function () { file.click(); } }, ["Import file"]),
        file
      ]),
      h("div", { class: "row" }, [
        h("button", { class: "btn sm", type: "button", onclick: function () { ta.value = JSON.stringify(S); ta.focus(); ta.select(); } }, ["Show backup JSON"]),
        h("button", { class: "btn sm", type: "button", onclick: function () {
          var t = JSON.stringify(S);
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast("Backup copied"); }, function () { ta.value = t; ta.select(); toast("Select and copy the text"); });
          else { ta.value = t; ta.select(); toast("Select and copy the text"); }
        } }, ["Copy backup JSON"])
      ]),
      ta,
      h("button", { class: "btn sm danger", type: "button", onclick: function () { importData(ta.value); } }, ["Import pasted JSON"])
    ]);
    return h("details", { id: "backup", class: "win" }, [h("summary", { text: "Backup: export / import" }), body]);
  }

  function render() {
    compute();
    var app = $("#app");
    app.innerHTML = "";
    app.appendChild(h("header", {}, [h("h1", { text: "GAMIFY" }), h("span", { class: "hday", text: fmtDay(G.today) })]));
    app.appendChild(renderTabs());
    var parts = view === "hero" ? renderHero() : view === "log" ? renderLog() : view === "stats" ? renderStats() : view === "gear" ? renderGear() : view === "journey" ? renderJourney() : renderEdit();
    parts.forEach(function (p) { app.appendChild(p); });
  }

  /* ---------------- logging + effects ---------------- */
  function logAction(id, btn) {
    var a = S.actions.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    var before = snapshot();
    compute();
    var bonus = gearBonus();
    var hb = G.harmonyBonus || 0;
    var gains = {};
    STAT_IDS.forEach(function (s) { if (a.gains[s] > 0) gains[s] = Math.round(a.gains[s] * (1 + hb) * (1 + bonus[s]) * 10) / 10; });
    var ts = Date.now();
    S.logs.push({ id: uid("l"), actionId: a.id, name: a.name, day: dayKeyOf(ts), ts: ts, gains: gains });
    save();
    compute();
    xpPops(gains, btn);
    render();
    afterChange(before);
  }
  function undoLast(actionId) {
    var tk = today(), last = null;
    S.logs.forEach(function (l) { if (l.actionId === actionId && l.day === tk && (!last || l.ts >= last.ts)) last = l; });
    if (last) removeLog(last.id);
  }
  function removeLog(id) {
    S.logs = S.logs.filter(function (l) { return l.id !== id; });
    save(); render(); toast("Removed");
  }
  function snapshot() { return { level: G.hero.level, tier: G.tier.tier, stats: STAT_IDS.reduce(function (o, s) { o[s] = levelInfo(G.stats[s].xp).level; return o; }, {}), titles: Object.keys(S.titles) }; }

  function xpPops(gains, btn) {
    var fx = $("#fx");
    var r = btn ? btn.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };
    var i = 0;
    STAT_IDS.forEach(function (s) {
      if (!(gains[s] > 0)) return;
      var p = h("div", { class: "xpop", style: "left:" + Math.max(8, Math.min(window.innerWidth - 110, r.left + r.width * 0.5 + (i % 2) * 70)) + "px;top:" + (r.top + 4 - i * 22) + "px;color:" + statDef(s).color, text: "+" + fmtNum(gains[s]) + " " + s });
      fx.appendChild(p);
      setTimeout(function () { p.remove(); }, 1300);
      i++;
    });
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
  }

  var queue = [];
  function afterChange(before) {
    var evs = [];
    if (G.hero.level > before.level || G.tier.tier > before.tier) evs.push({ type: "level", from: before.level, to: G.hero.level, tierUp: G.tier.tier > before.tier });
    STAT_IDS.forEach(function (s) { var L = levelInfo(G.stats[s].xp).level; if (L > before.stats[s]) evs.push({ type: "stat", stat: s, to: L }); });
    G.newTitles.forEach(function (t) { evs.push({ type: "title", title: t }); });
    (G.loot || []).forEach(function (l) { evs.push(l); });
    (G.journeyEvents || []).forEach(function (b) { evs.push(b); });
    unseenChapters().forEach(function (c) { evs.push({ type: "scene", chap: c }); });
    queue = queue.concat(evs);
    S.seenLevel = G.hero.level; S.seenTier = G.tier.tier; save();
    if (!$("#overlay").firstChild) nextEvent();
  }
  function nextEvent() {
    var ov = $("#overlay");
    ov.innerHTML = "";
    var e = queue.shift();
    if (!e) return;
    if (e.type === "level") return showLevelUp(e);
    if (e.type === "stat") { toast(e.stat + " reached Lv " + e.to + "!", 2000); setTimeout(nextEvent, 600); return; }
    if (e.type === "title") return showBox("🏆 Title earned", "〈 " + e.title.name + " 〉", e.title.desc + ". Equip it from Stats.");
    if (e.type === "scene") return showScene(e.chap, false);
    if (e.type === "boss") {
      var nb = REGIONS[e.region + 1];
      return showBox("⚔ Guardian beaten!", REGIONS[e.region].boss, "Loot: " + e.item.name + " (" + RARITY[e.item.rarity].name + "). " + (nb ? nb.name + " is open." : "The charter is yours."), RARITY[e.item.rarity].color);
    }
    if (e.type === "loot") return showBox("🎁 Side quest complete!", e.item.name, (e.quest ? e.quest.name + " · " : "") + itemLine(e.item) + ". Equip it in Gear.", RARITY[e.item.rarity].color);
  }
  function showBox(head, big, sub, color) {
    var ov = $("#overlay");
    var box = h("div", { class: "ov" }, [h("div", { class: "win dialog" }, [
      h("div", { class: "dhead", text: head }),
      h("div", { class: "dbig", style: color ? "color:" + color : "", text: big }),
      h("div", { class: "dsub", text: sub }),
      h("button", { class: "btn pri", type: "button", onclick: nextEvent }, ["OK ▶"])
    ])]);
    ov.appendChild(box);
  }
  function showLevelUp(e) {
    var ov = $("#overlay");
    var ups = STAT_IDS.map(function (s) { var li = levelInfo(G.stats[s].xp); return s + " Lv " + li.level; }).join(" · ");
    var box = h("div", { class: "ov levelup" }, [
      h("div", { class: "win dialog lu" }, [
        h("div", { class: "lutitle", text: "LEVEL UP!" }),
        h("div", { class: "lusprite", html: e.tierUp ? heroSprite({ tier: e.tierUp ? G.tier.tier - 1 : G.tier.tier, silhouette: true }) : heroSprite() }),
        h("div", { class: "dbig", text: "Lv " + e.from + " → Lv " + e.to }),
        h("div", { class: "dsub", text: G.tier.name + " · Harmony " + Math.round(G.harmony * 100) + "%" }),
        h("div", { class: "dsub small", text: ups }),
        h("button", { class: "btn pri luok", type: "button", onclick: nextEvent }, ["OK ▶"])
      ])
    ]);
    ov.appendChild(box);
    if (e.tierUp) {
      var sp = $(".lusprite", box);
      box.classList.add("evolving");
      setTimeout(function () { sp.innerHTML = heroSprite({ silhouette: true }); sp.classList.add("flash"); }, 700);
      setTimeout(function () { sp.classList.remove("flash"); sp.classList.add("reveal"); sp.innerHTML = heroSprite(); box.classList.remove("evolving");
        $(".dsub", box).textContent = "Evolved into " + G.tier.name + "!"; }, 2300);
    }
  }


  /* ---------------- auto-sync from encrypted bot feed ---------------- */
  var SYNC_PASS_KEY = "gamify.sync.pass";
  var SYNC_STATUS_KEY = "gamify.sync.status";
  var SYNC_ITER = 250000;
  function syncPass() { try { return localStorage.getItem(SYNC_PASS_KEY) || ""; } catch (e) { return ""; } }
  function syncStatus() { try { return JSON.parse(localStorage.getItem(SYNC_STATUS_KEY) || "null"); } catch (e) { return null; } }
  function setSyncStatus(ok, msg) { try { localStorage.setItem(SYNC_STATUS_KEY, JSON.stringify({ at: Date.now(), ok: ok, msg: msg })); } catch (e) {} }
  function b64bytes(s) { var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }

  function decryptFeed(obj, pass) {
    if (!obj || obj.v !== 1 || !obj.salt || !obj.iv || !obj.ct) return Promise.reject(new Error("bad-file"));
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]).then(function (base) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64bytes(obj.salt), iterations: SYNC_ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    }).then(function (key) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64bytes(obj.iv) }, key, b64bytes(obj.ct));
    }).then(function (buf) {
      var list = JSON.parse(new TextDecoder().decode(buf));
      if (!Array.isArray(list)) throw new Error("bad-file");
      return list;
    });
  }

  /* noon ET-ish timestamp inside game day d (safe from the 4 AM boundary and DST shifts) */
  function tsForDay(d) { return Date.parse(d + "T12:00:00-05:00"); }

  /* Merge feed entries into the log. Rules:
     - each entry id is applied at most once (S.syncApplied)
     - per actionId + game day: total logs become max(existing logs, synced count); never summed on top of manual logs */
  function applySyncEntries(list) {
    var before = snapshot();
    if (!S.syncApplied || typeof S.syncApplied !== "object") S.syncApplied = {};
    var fresh = [];
    list.forEach(function (e) {
      if (!e || typeof e.id !== "string" || typeof e.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || typeof e.actionId !== "string") return;
      if (S.syncApplied[e.id]) return;
      fresh.push(e);
    });
    fresh.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var added = 0;
    fresh.forEach(function (e) {
      S.syncApplied[e.id] = e.date;
      var a = S.actions.filter(function (x) { return x.id === e.actionId; })[0];
      if (!a) return;
      var count = Math.round(Number(e.count)); if (!isFinite(count) || count < 1) count = 1;
      /* synced count for this action/day = max over applied entries (same id replaced earlier; different ids: sum) */
      var syncedTotal = 0;
      /* synced count for an action/day = largest count reported by any entry (bots reporting the same action don't stack) */
      (S.syncCounts = S.syncCounts || {})[e.date + "|" + e.actionId] = Math.max(S.syncCounts[e.date + "|" + e.actionId] || 0, count);
      syncedTotal = S.syncCounts[e.date + "|" + e.actionId];
      var existing = S.logs.filter(function (l) { return l.actionId === e.actionId && l.day === e.date; }).length;
      var need = syncedTotal - existing;
      for (var k = 0; k < need; k++) {
        compute();
        var bonus = gearBonus(), hb = G.harmonyBonus || 0, gains = {};
        STAT_IDS.forEach(function (s) { if (a.gains[s] > 0) gains[s] = Math.round(a.gains[s] * (1 + hb) * (1 + bonus[s]) * 10) / 10; });
        var ts = tsForDay(e.date);
        var la = e.loggedAt ? Date.parse(e.loggedAt) : NaN;
        if (isFinite(la) && dayKeyOf(la) === e.date) ts = la;
        S.logs.push({ id: uid("s"), actionId: a.id, name: a.name, day: e.date, ts: ts, gains: gains, sync: true, syncId: e.id, source: typeof e.source === "string" ? e.source.slice(0, 60) : "" });
        added++;
      }
    });
    /* prune applied ids older than 90 days */
    var cutoff = addDays(today(), -90);
    Object.keys(S.syncApplied).forEach(function (id) { if (S.syncApplied[id] < cutoff) delete S.syncApplied[id]; });
    if (S.syncCounts) Object.keys(S.syncCounts).forEach(function (key) { if (key.split("|")[0] < cutoff) delete S.syncCounts[key]; });
    save();
    compute();
    return { added: added, processed: fresh.length, before: before };
  }

  var syncBusy = false;
  function runSync(manual) {
    var pass = syncPass();
    if (!pass) { if (manual) toast("Enter the sync passphrase first."); return Promise.resolve(); }
    if (syncBusy) return Promise.resolve();
    if (!window.crypto || !crypto.subtle) { setSyncStatus(false, "Encryption not available in this browser."); return Promise.resolve(); }
    syncBusy = true;
    return fetch("sync.enc.json?t=" + Date.now(), { cache: "no-store" }).then(function (res) {
      if (res.status === 404) throw new Error("nofile");
      if (!res.ok) throw new Error("http");
      return res.json();
    }).then(function (obj) {
      return decryptFeed(obj, pass).catch(function () { throw new Error("pass"); });
    }).then(function (list) {
      var r = applySyncEntries(list);
      setSyncStatus(true, "OK · " + list.length + " in feed");
      syncBusy = false;
      if (r.added > 0) {
        render();
        toast("Synced " + r.added + " action" + (r.added === 1 ? "" : "s") + " from your bots", 3000);
        afterChange(r.before);
      } else {
        if (manual) { render(); toast("Up to date. Nothing new to sync."); }
        else if (view === "edit") render();
      }
    }).catch(function (err) {
      syncBusy = false;
      var msg = err && err.message === "pass" ? "Wrong passphrase (or the feed can't be read). Nothing changed."
        : err && err.message === "nofile" ? "No sync file published yet."
        : "Could not reach the sync file (offline?).";
      setSyncStatus(false, msg);
      if (manual || (err && err.message === "pass")) toast(msg, 3200);
      if (view === "edit") render();
    });
  }

  function renderSync() {
    var st = syncStatus();
    var inp = h("input", { type: "password", value: syncPass(), placeholder: "Sync passphrase", autocomplete: "off", "aria-label": "Sync passphrase" });
    var statusTxt = st ? "Last sync: " + fmtDay(dayKeyOf(st.at)) + " " + fmtTime(st.at) + " · " + st.msg : "Not synced yet on this device.";
    return h("section", { class: "win", id: "autosync" }, [
      h("h2", { class: "wtitle", text: "Auto-sync" }),
      h("p", { class: "muted small", text: "Pulls actions your bots logged, from an encrypted file. The passphrase stays on this phone." }),
      inp,
      h("div", { class: "row" }, [
        h("button", { class: "btn sm", type: "button", onclick: function () { var v = inp.value; try { if (v) localStorage.setItem(SYNC_PASS_KEY, v); else localStorage.removeItem(SYNC_PASS_KEY); } catch (e) {} toast(v ? "Passphrase saved" : "Passphrase cleared"); render(); } }, ["Save passphrase"]),
        h("button", { class: "btn sm pri", type: "button", onclick: function () { if (inp.value !== syncPass()) { try { if (inp.value) localStorage.setItem(SYNC_PASS_KEY, inp.value); } catch (e) {} } runSync(true); } }, ["Sync now"])
      ]),
      h("p", { class: "small " + (st && !st.ok ? "syncbad" : "muted"), id: "syncstatus", text: statusTxt })
    ]);
  }

  /* ---------------- boot ---------------- */
  S = load();
  render();
  (function () {
    var evs = unseenChapters().map(function (c) { return { type: "scene", chap: c }; });
    if (evs.length) { queue = queue.concat(evs); nextEvent(); }
  })();
  /* if the app was closed when a level-up happened elsewhere? nothing; just sync seen */
  if (G.hero.level !== S.seenLevel || G.tier.tier !== S.seenTier) { S.seenLevel = G.hero.level; S.seenTier = G.tier.tier; save(); }

  setTimeout(function () { runSync(false); }, 300);

  var lastDay = G.today;
  function checkDay() { if (today() !== lastDay) { lastDay = today(); render(); } }
  setInterval(checkDay, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkDay(); });
  window.addEventListener("focus", checkDay);

  if ("serviceWorker" in navigator) {
    var hadController = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || reloaded) return;
      reloaded = true; location.reload();
    });
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) {
        r.update();
        document.addEventListener("visibilitychange", function () { if (!document.hidden) r.update(); });
      }).catch(function () {});
    });
  }

  /* exposed for tests */
  window.Gamify = { dayKeyOf: dayKeyOf, levelFor: levelFor, xpToReach: xpToReach, state: function () { return S; }, game: function () { return G; }, render: render, spriteSVG: spriteSVG };
})();
