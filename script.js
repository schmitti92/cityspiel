
const STORAGE_KEY = "stadt_freizeitpark_save_v3";

const HOUR_MS = 60 * 60 * 1000;
const MAX_OFFLINE_HOURS_BASE = 24;

const defaultState = () => ({
  gold: 200,
  diamonds: 0,
  tickets: 0,
  population: 0,
  luckPoints: 0,
  prestigeMultiplier: 1.0,
  prestigeRuns: 0,
  citySlots: Array.from({ length: 12 }, () => null),
  specialSlots: Array.from({ length: 3 }, () => null),
  parkSlots: Array.from({ length: 30 }, () => null),
  researchLevels: Object.fromEntries(Object.keys(RESEARCH_UPGRADES).map(id => [id, 0])),
  missions: {},
  lastIncomeTime: Date.now(),
  lastSaveTime: null,
  lastLoginBonusDay: null,
  spinWindowStart: null,
  spinUses: 0,
  lastEventLoginDay: null,
  eventLoginProgress: 0,
  unlockedSpecialUpgrade: false,
  metaTrophyStage: 0,         // 0 = keine, 1 = Bronze, 2 = Silber, 3 = Gold, 4 = Platin
  prestigeStepBonus: 0,       // +0.1 ab Silber-Stufe
  metaSpecialTrait: false,    // dauerhafte Spezialeigenschaft ab Platin-Stufe
  trophyRewardsClaimed: {},   // gemerkte Belohnungen pro Trophäen-Stufe
});

let state = defaultState();

function formatNumber(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(".", ",") + " Mio.";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(".", ",") + "k";
  return Math.floor(n).toString();
}

function formatTime(ts) {
  if (!ts) return "–";
  const d = new Date(ts);
  return d.toLocaleString("de-DE");
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    state = { ...defaultState(), ...parsed };
    if (state.metaTrophyStage == null) state.metaTrophyStage = 0;
    if (state.prestigeStepBonus == null) state.prestigeStepBonus = 0;
    if (state.metaSpecialTrait == null) state.metaSpecialTrait = false;
    if (!state.trophyRewardsClaimed) state.trophyRewardsClaimed = {};
  } catch (e) {
    console.error("Fehler beim Laden:", e);
  }
}

function saveState() {
  try {
    state.lastSaveTime = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const el = document.getElementById("meta-save");
    if (el) el.textContent = "Gespeichert: " + formatTime(state.lastSaveTime);
  } catch (e) {
    console.error("Fehler beim Speichern:", e);
  }
}

function getResearchMultiplier(id) {
  const lvl = state.researchLevels[id] || 0;
  const u = RESEARCH_UPGRADES[id];
  if (!u) return 0;
  return lvl * u.perTicket;
}

function getPrestigeStep() {
  return 0.3 + (state.prestigeStepBonus || 0);
}

function calcCityIncomePerHour() {
  let baseIncome = 0;
  let luckPoints = 0;
  let population = 0;

  const applyBuilding = (b, level) => {
    if (!b) return;
    const lvl = level || 1;
    const mult = 1 + (lvl - 1) * 0.8;
    const val = b.effectValue * mult;
    if (b.effectType === "income") baseIncome += val;
    if (b.effectType === "luck") luckPoints += val;
    if (b.effectType === "population") population += val;
  };

  state.citySlots.forEach(slot => {
    if (!slot) return;
    const b = CITY_BUILDINGS.find(x => x.id === slot.buildingId);
    if (b) applyBuilding(b, slot.level);
  });
  state.specialSlots.forEach(slot => {
    if (!slot) return;
    const b = CITY_BUILDINGS.find(x => x.id === slot.buildingId);
    if (b) applyBuilding(b, slot.level);
  });

  state.population = Math.floor(population);
  state.luckPoints = Math.floor(luckPoints);

  const luckResearchBonus = getResearchMultiplier("luckBoost");
  const luckBonusPercent = Math.min(200, luckPoints * (0.2 + luckResearchBonus));
  const popBonusPercent = Math.min(200, population * 0.02);

  const luckFactor = 1 + luckBonusPercent / 100;
  const popFactor = 1 + popBonusPercent / 100;
  const incomeResearch = getResearchMultiplier("incomeBoost");
  const researchFactor = 1 + incomeResearch;

  const metaTraitFactor = state.metaSpecialTrait ? 1.1 : 1.0;

  const totalBeforeCap = baseIncome * luckFactor * popFactor * researchFactor * state.prestigeMultiplier * metaTraitFactor;

  const capped = Math.min(Math.floor(totalBeforeCap), state.population || 0);
  return capped;
}

function calcParkIncomePerHour() {
  let entrySum = 0;
  state.parkSlots.forEach(slot => {
    if (!slot) return;
    const p = PARK_BUILDINGS.find(x => x.id === slot.buildingId);
    if (!p) return;
    entrySum += p.entryBoost;
  });
  return Math.floor(entrySum * 10);
}

const LINEAR_MISSIONS = Array.from({ length: 150 }, (_, i) => {
  const n = i + 1;
  if (n <= 30) {
    return {
      id: "build_" + n,
      name: `Baumeister ${n}`,
      description: `Baue insgesamt ${n} Gebäude.`,
      type: "buildingsTotal",
      target: n,
      rewardGold: 100,
    };
  } else if (n <= 60) {
    const target = (n - 30) * 500;
    return {
      id: "gold_" + n,
      name: `Goldsammler ${n - 30}`,
      description: `Erreiche ${target} Gold (einmalig).`,
      type: "goldReach",
      target,
      rewardGold: 100,
    };
  } else if (n <= 90) {
    const target = n - 60;
    return {
      id: "tickets_" + n,
      name: `Forscher ${target}`,
      description: `Setze insgesamt ${target} Forschungstickets ein.`,
      type: "ticketsUsed",
      target,
      rewardGold: 100,
    };
  } else if (n <= 120) {
    const target = n - 90;
    return {
      id: "prestige_" + n,
      name: `Neustart ${target}`,
      description: `Führe ${target} Prestige-Neustart(e) aus.`,
      type: "prestigeRuns",
      target,
      rewardGold: 100,
    };
  } else if (n <= 135) {
    const target = (n - 120) * 50;
    return {
      id: "population_" + n,
      name: `Stadtbewohner ${n - 120}`,
      description: `Erreiche ${target} Einwohner.`,
      type: "populationReach",
      target,
      rewardGold: 100,
    };
  } else {
    const target = (n - 135) * 5;
    return {
      id: "park_" + n,
      name: `Parkbauer ${n - 135}`,
      description: `Baue insgesamt ${target} Attraktionen im Freizeitpark.`,
      type: "parkAttractions",
      target,
      rewardGold: 100,
    };
  }
});

function getMissionProgress(m) {
  switch (m.type) {
    case "buildingsTotal":
      return state.citySlots.filter(Boolean).length + state.specialSlots.filter(Boolean).length;
    case "goldReach":
      return state.gold;
    case "ticketsUsed":
      return state.missions.ticketsUsedTotal || 0;
    case "prestigeRuns":
      return state.prestigeRuns;
    case "populationReach":
      return state.population || 0;
    case "parkAttractions":
      return state.parkSlots.filter(Boolean).length;
    default:
      return 0;
  }
}


const TROPHY_TIERS = ["Bronze", "Silber", "Gold", "Platin"];

const STANDARD_TIER_REWARDS = {
  Bronze: { gold: 100, tickets: 0, diamonds: 0 },
  Silber: { gold: 200, tickets: 1, diamonds: 0 },
  Gold:   { gold: 500, tickets: 3, diamonds: 1 },
  Platin: { gold: 1000, tickets: 5, diamonds: 3 },
};

const TROPHIES = [
  {
    id: "trophy_1",
    name: "Erster Stein",
    description: "Baue Gebäude in deiner Stadt.",
    type: "buildingsTotal",
    thresholds: { Bronze: 1, Silber: 5, Gold: 15, Platin: 30 },
  },
  {
    id: "trophy_2",
    name: "Stadt im Aufbau",
    description: "Baue viele Gebäude insgesamt.",
    type: "buildingsTotal",
    thresholds: { Bronze: 10, Silber: 20, Gold: 30, Platin: 40 },
  },
  {
    id: "trophy_3",
    name: "Goldsammler",
    description: "Erreiche einmalig hohe Goldbeträge.",
    type: "goldReach",
    thresholds: { Bronze: 5000, Silber: 20000, Gold: 50000, Platin: 100000 },
  },
  {
    id: "trophy_4",
    name: "Forschergeist",
    description: "Setze Forschungstickets ein.",
    type: "ticketsUsed",
    thresholds: { Bronze: 10, Silber: 25, Gold: 50, Platin: 100 },
  },
  {
    id: "trophy_5",
    name: "Prestige-Neustart",
    description: "Führe Prestige-Neustarts aus.",
    type: "prestigeRuns",
    thresholds: { Bronze: 1, Silber: 3, Gold: 5, Platin: 10 },
  },
  {
    id: "trophy_6",
    name: "Prestige-Profi",
    description: "Noch mehr Prestige-Neustarts.",
    type: "prestigeRuns",
    thresholds: { Bronze: 3, Silber: 6, Gold: 10, Platin: 15 },
  },
  {
    id: "trophy_7",
    name: "Große Stadt",
    description: "Erreiche viele Einwohner.",
    type: "populationReach",
    thresholds: { Bronze: 1000, Silber: 2000, Gold: 5000, Platin: 10000 },
  },
  {
    id: "trophy_8",
    name: "Freizeitpark-Architekt",
    description: "Baue Attraktionen im Freizeitpark.",
    type: "parkAttractions",
    thresholds: { Bronze: 10, Silber: 15, Gold: 25, Platin: 30 },
  },
  {
    id: "trophy_9",
    name: "Forschungsmeister",
    description: "Bringe Forschungsupgrades auf hohe Level.",
    type: "researchLevelMax",
    thresholds: { Bronze: 5, Silber: 10, Gold: 15, Platin: 20 },
  },
  {
    id: "trophy_10",
    name: "Alleskönner",
    description: "Schließe viele Missionen ab.",
    type: "missionsCompleted",
    thresholds: { Bronze: 10, Silber: 25, Gold: 50, Platin: 100 },
  },
];

function getTrophyCurrentValue(trophy) {
  switch (trophy.type) {
    case "buildingsTotal":
    case "goldReach":
    case "ticketsUsed":
    case "prestigeRuns":
    case "populationReach":
    case "parkAttractions":
      return getMissionProgress({ type: trophy.type, target: 0 });
    case "researchLevelMax": {
      const levels = Object.values(state.researchLevels || {});
      if (!levels.length) return 0;
      return Math.max(...levels);
    }
    case "missionsCompleted":
      return Object.values(state.missions || {}).filter(m => m && m.completed).length;
    default:
      return 0;
  }
}

function isTrophyTierUnlocked(trophy, tier) {
  const value = getTrophyCurrentValue(trophy);
  const target = trophy.thresholds[tier] ?? Infinity;
  return value >= target;
}

function getUnlockedTrophyCount() {
  // Zählt, wie viele Trophäen mindestens Bronze erreicht haben (für Meta-Stufen)
  return TROPHIES.filter(t => isTrophyTierUnlocked(t, "Bronze")).length;
}



function grantOfflineIncome() {
  const now = Date.now();
  const last = state.lastIncomeTime || now;
  let diffMs = now - last;
  if (diffMs <= 0) return;

  const offlineCapExtra = getResearchMultiplier("offlineCap");
  const maxHours = MAX_OFFLINE_HOURS_BASE + offlineCapExtra;
  const maxMs = maxHours * HOUR_MS;
  if (diffMs > maxMs) diffMs = maxMs;

  const hoursPassed = Math.floor(diffMs / HOUR_MS);
  if (hoursPassed <= 0) return;

  const cityPerHour = calcCityIncomePerHour();
  const parkPerHour = calcParkIncomePerHour();
  const totalPerHour = cityPerHour + parkPerHour;

  const totalGain = totalPerHour * hoursPassed;
  state.gold += totalGain;
  state.lastIncomeTime = last + hoursPassed * HOUR_MS;
}

function maybeTickIncome() {
  grantOfflineIncome();
  updateTopBar();
}

function applyDailyLoginBonus() {
  const todayKey = new Date().toISOString().slice(0, 10);
  if (state.lastLoginBonusDay === todayKey) return;
  state.lastLoginBonusDay = todayKey;
  state.gold += 50;
  state.diamonds += 1;
  state.tickets += 1;
  saveState();
}

function updateTopBar() {
  document.getElementById("res-gold").textContent = formatNumber(state.gold);
  document.getElementById("res-diamonds").textContent = formatNumber(state.diamonds);
  document.getElementById("res-tickets").textContent = formatNumber(state.tickets);
  document.getElementById("res-pop").textContent = formatNumber(state.population || 0);
  document.getElementById("res-luck").textContent = (state.luckPoints || 0) + "%*";

  const cityPerHour = calcCityIncomePerHour();
  const parkPerHour = calcParkIncomePerHour();
  document.getElementById("meta-income").textContent = formatNumber(cityPerHour + parkPerHour);
  document.getElementById("meta-prestige").textContent = state.prestigeMultiplier.toFixed(1) + "x";
  document.getElementById("meta-last").textContent = formatTime(state.lastIncomeTime);
}

/* ---------- STADT ---------- */

function renderStadt() {
  const content = document.getElementById("content");
  const cityPerHour = calcCityIncomePerHour();
  const parkPerHour = calcParkIncomePerHour();
  const totalBuildings = state.citySlots.filter(Boolean).length;
  const canPrestige = totalBuildings >= 9;
  const prestigeStep = getPrestigeStep();

  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Deine Stadt</div>
          <div class="card-sub">Baue Gebäude, erhalte Einwohner, Glück & Einkommen.</div>
        </div>
        <div class="badge">Stadt-Einnahmen: ${formatNumber(cityPerHour)} 💰/h</div>
      </div>
      <div class="city-layout" id="city-layout">
        ${state.citySlots.map((slot, idx) => renderCitySlot(slot, idx, false)).join("")}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Spezialgebäude</div>
          <div class="card-sub">3 besondere Plätze für starke Boni.</div>
        </div>
        <div class="badge">Spezial-Slots: ${state.specialSlots.filter(Boolean).length}/3</div>
      </div>
      <div class="city-layout">
        ${state.specialSlots.map((slot, idx) => renderCitySlot(slot, idx, true)).join("")}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Freizeitpark – Übersicht</div>
          <div class="card-sub">Gemeinsame Einnahmen aus Fahrgeschäften & Attraktionen.</div>
        </div>
        <div class="badge">Park-Einnahmen: ${formatNumber(parkPerHour)} 💰/h</div>
      </div>
      <div class="card-sub">
        <strong>Hinweis:</strong> Die stündlichen Einnahmen (Stadt + Freizeitpark) werden automatisch gutgeschrieben,
        auch wenn du offline bist (max. 24 Stunden, erweiterbar durch Forschung).
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Prestige – Stadt neustarten</div>
          <div class="card-sub">
            Nach mindestens 9 gebauten Gebäuden kannst du deine Stadt zurücksetzen und einen dauerhaften Gewinn-Multiplikator erhalten.
          </div>
        </div>
        <div class="badge">Prestige-Runs: ${state.prestigeRuns}</div>
      </div>
      <div class="card-sub">
        Aktueller Multiplikator: <strong>${state.prestigeMultiplier.toFixed(1)}x</strong><br/>
        Basis-Schritt: <strong>+0,3x</strong> pro Neustart.<br/>
        Zusätzlicher Bonus durch Trophäen-Stufe: <strong>+${state.prestigeStepBonus.toFixed(1)}x</strong> pro Neustart.<br/>
        <br/>
        <strong>Aktueller Gesamt-Schritt:</strong> +${prestigeStep.toFixed(1)}x pro Prestige.
      </div>
      <button class="btn" ${canPrestige ? "" : "disabled"} id="btn-prestige">
        🔁 Prestige ausführen
      </button>
      ${canPrestige ? "" : "<div class='card-sub' style='margin-top:6px;font-size:11px;'>Tipp: Baue mindestens 9 Gebäude, um Prestige freizuschalten.</div>"}
    </div>
  `;

  content.innerHTML = html;

  document.querySelectorAll("[data-city-slot]").forEach(el => {
    el.addEventListener("click", () => {
      const idx = Number(el.getAttribute("data-index"));
      const special = el.getAttribute("data-special") === "1";
      openBuildDialog(idx, special);
    });
  });

  const btnPrestige = document.getElementById("btn-prestige");
  if (btnPrestige && canPrestige) {
    btnPrestige.addEventListener("click", () => {
      if (!confirm("Bist du sicher? Deine Stadt wird zurückgesetzt, aber du erhältst einen dauerhaften Gewinn-Multiplikator.")) return;
      state.citySlots = Array.from({ length: 12 }, () => null);
      state.specialSlots = Array.from({ length: 3 }, () => null);
      state.population = 0;
      state.luckPoints = 0;
      state.prestigeRuns += 1;
      const step = getPrestigeStep();
      state.prestigeMultiplier = Number((state.prestigeMultiplier + step).toFixed(1));
      state.lastIncomeTime = Date.now();
      saveState();
      updateTopBar();
      renderStadt();
    });
  }

  setTimeout(handleUpgradeOrSellButtons, 0);
}

function renderCitySlot(slot, idx, special) {
  if (!slot) {
    return `
      <div class="${special ? "special-slot" : "city-slot"} empty" data-city-slot="1" data-index="${idx}" data-special="${special ? "1" : "0"}">
        <div class="city-slot-header">
          <span>${special ? "Spezialplatz" : "Bauplatz"} ${idx + 1}</span>
        </div>
      </div>
    `;
  }
  const b = CITY_BUILDINGS.find(x => x.id === slot.buildingId);
  if (!b) return "";
  const icon = b.category === "wohnung" ? "🏠" : (b.category === "geschaeft" ? "🏪" : "🎭");
  let effectLabel = "";
  if (b.effectType === "income") effectLabel = "Einkommen";
  else if (b.effectType === "population") effectLabel = "Einwohner";
  else if (b.effectType === "luck") effectLabel = "Glück";
  else effectLabel = "Spezial";
  const effectValue = b.effectValue * slot.level;

  return `
    <div class="${special ? "special-slot" : "city-slot"}" data-city-slot="1" data-index="${idx}" data-special="${special ? "1" : "0"}">
      <div class="city-slot-header">
        <span>${icon} ${b.name}</span>
        <span>Lvl ${slot.level}</span>
      </div>
      <div class="city-slot-body">
        <div>${effectLabel}: +${effectValue}${b.effectType === "income" ? " 💰/h (Basis)" : ""}</div>
        <div style="margin-top:2px;font-size:10px;">Gekauft für ${formatNumber(slot.costPaid)} 💰</div>
      </div>
      <div class="city-slot-footer">
        <button class="btn small" data-upgrade="${special ? "s" : "n"}-${idx}">⬆️ Upgrade</button>
        <button class="ghost" data-sell="${special ? "s" : "n"}-${idx}">Abreißen</button>
      </div>
    </div>
  `;
}

/* ---------- Gebäude bauen ---------- */


// Freischaltlogik für Stadt-Gebäude (basierend auf Kosten -> Einwohner-/Prestige-Anforderungen)
function getBuildingUnlockRequirement(building) {
  if (!building) return { reqPop: 0, reqPrestige: 0 };

  // Spezialgebäude aus Events: frei, wenn einmal freigeschaltet
  if (building.id === "special_upgrade_discount") {
    return { reqPop: 0, reqPrestige: 0 };
  }

  let reqPop = 0;
  let reqPrestige = 0;

  // einfache Staffel: je teurer, desto mehr Einwohner / Prestige nötig
  if (building.cost >= 80 && building.cost <= 130) {
    reqPop = 200; // mittlere Gebäude: ab 200 Einwohner
  } else if (building.cost >= 170 && building.cost <= 220) {
    reqPop = 400; // starke Gebäude: ab 400 Einwohner
  } else if (building.cost >= 280) {
    reqPop = 800;
    reqPrestige = 1; // High-End: braucht mind. 1 Prestige-Neustart
  }

  return { reqPop, reqPrestige };
}

function isBuildingUnlocked(building) {
  const { reqPop, reqPrestige } = getBuildingUnlockRequirement(building);
  return (state.population || 0) >= reqPop && (state.prestigeRuns || 0) >= reqPrestige;
}

function getBuildingRequirementText(building) {
  const { reqPop, reqPrestige } = getBuildingUnlockRequirement(building);
  if (reqPop === 0 && reqPrestige === 0) {
    return "Freigeschaltet von Beginn an.";
  }
  const parts = [];
  if (reqPop > 0) parts.push(reqPop + " Einwohner");
  if (reqPrestige > 0) parts.push(reqPrestige + " Prestige-Neustart");
  return "Freigabe: ab " + parts.join(" & ");
}

function openBuildDialog(slotIndex, special) {
  const content = document.getElementById("content");
  const headerTitle = special ? "Spezialgebäude auswählen" : `Gebäude für Platz ${slotIndex + 1} wählen`;
  const existing = special ? state.specialSlots[slotIndex] : state.citySlots[slotIndex];

  let html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">${headerTitle}</div>
          <div class="card-sub">Wähle ein Gebäude aus oder reiße das aktuelle ab.</div>
        </div>
        <button class="ghost" id="btn-back-stadt">⬅️ Zurück zur Stadt</button>
      </div>
  `;

  if (existing && existing.buildingId) {
    const b = CITY_BUILDINGS.find(x => x.id === existing.buildingId);
    if (b) {
      let effectLabel = "";
      if (b.effectType === "income") effectLabel = "Einkommen";
      else if (b.effectType === "population") effectLabel = "Einwohner";
      else if (b.effectType === "luck") effectLabel = "Glück";
      else effectLabel = "Spezial";
      html += `
        <div class="card-sub">
          Aktuell: <strong>${b.name}</strong> (Lvl ${existing.level}) – ${effectLabel} +${b.effectValue} (Basis)
        </div>
        <div style="margin-top:6px;">
          <button class="ghost danger" id="btn-demolish">Gebäude abreißen (ohne Erstattung)</button>
        </div>
      `;
    }
  }

  html += `</div>`;

  html += `
    <div class="card">
      <div class="card-header">
        <div class="card-title">Gebäude auswählen</div>
        <div class="card-sub">Sichtbar sind alle Gebäude. Kaufen geht nur, wenn die Freischaltbedingungen erfüllt sind.</div>
      </div>
      <div class="chip-row" id="build-filter">
        <div class="chip active" data-cat="all">Alle</div>
        <div class="chip" data-cat="wohnung">Wohnungen</div>
        <div class="chip" data-cat="geschaeft">Geschäfte</div>
        <div class="chip" data-cat="unterhaltung">Unterhaltung</div>
      </div>
      <div class="shop-grid" id="build-list"></div>
    </div>
  `;

  content.innerHTML = html;

  document.getElementById("btn-back-stadt").onclick = () => renderStadt();

  const demolishBtn = document.getElementById("btn-demolish");
  if (demolishBtn && existing) {
    demolishBtn.onclick = () => {
      if (!confirm("Gebäude wirklich abreißen? Du erhältst kein Gold zurück.")) return;
      if (special) state.specialSlots[slotIndex] = null;
      else state.citySlots[slotIndex] = null;
      saveState();
      renderStadt();
      updateTopBar();
    };
  }

  function renderList(cat) {
    const container = document.getElementById("build-list");
    const filtered = CITY_BUILDINGS.filter(b => {
      if (b.id === "special_upgrade_discount" && !state.unlockedSpecialUpgrade) return false;
      if (special) {
        return cat === "all" || b.category === cat;
      } else {
        return b.id !== "special_upgrade_discount" && (cat === "all" || b.category === cat);
      }
    });

    container.innerHTML = filtered.map(b => {
      const tagClass =
        b.category === "wohnung" ? "wohnung" :
        b.category === "geschaeft" ? "geschaeft" : "unterhaltung";
      const icon =
        b.category === "wohnung" ? "🏠" :
        b.category === "geschaeft" ? "🏪" : "🎭";
      const finalCost = getBuildingCostWithDiscount(b.cost);

      const { reqPop, reqPrestige } = getBuildingUnlockRequirement(b);
      const unlocked = isBuildingUnlocked(b);
      const canAfford = state.gold >= finalCost && unlocked;

      let effectText = "";
      if (b.effectType === "income") effectText = `+${b.effectValue} 💰/h Basis`;
      else if (b.effectType === "population") effectText = `+${b.effectValue} Einwohner`;
      else if (b.effectType === "luck") effectText = `+${b.effectValue} Glückspunkte`;
      else effectText = "Spezialeffekt (z. B. Upgrade-Rabatt)";

      const reqText = getBuildingRequirementText(b);

      return `
        <div class="item-card">
          <div class="item-header">
            <div>${icon} ${b.name}</div>
            <span class="tag ${tagClass}">${b.category}</span>
          </div>
          <div class="item-meta">
            Kosten: ${formatNumber(finalCost)} 💰<br/>
            Effekt: ${effectText}<br/>
            <span style="font-size:11px;color:#a5b4fc;">${reqText}</span>
          </div>
          <button class="btn small" data-buy="${b.id}" ${canAfford ? "" : "disabled"}>
            ${unlocked ? "Bauen" : "Noch gesperrt"}
          </button>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-buy]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-buy");
        const building = CITY_BUILDINGS.find(x => x.id === id);
        if (!building) return;

        const finalCost = getBuildingCostWithDiscount(building.cost);
        if (!isBuildingUnlocked(building)) {
          alert("Dieses Gebäude ist noch nicht freigeschaltet.");
          return;
        }
        if (state.gold < finalCost) {
          alert("Nicht genug Gold!");
          return;
        }

        state.gold -= finalCost;
        const slotObj = {
          buildingId: id,
          level: 1,
          costPaid: finalCost,
        };
        if (special) state.specialSlots[slotIndex] = slotObj;
        else state.citySlots[slotIndex] = slotObj;

        state.lastIncomeTime = Date.now();
        saveState();
        updateTopBar();
        renderStadt();
      });
    });
  }

  document.querySelectorAll("#build-filter .chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#build-filter .chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      renderList(chip.getAttribute("data-cat"));
    });
  });

  renderList("all");
}
function getBuildingCostWithDiscount(base) {
  const discount = getResearchMultiplier("buildingDiscount");
  const totalDiscount = Math.min(0.9, discount);
  return Math.floor(base * (1 - totalDiscount));
}

function getUpgradeCost(base, targetLevel) {
  let mult = 1;
  if (targetLevel === 2) mult = 1;
  if (targetLevel === 3) mult = 2;
  const discount = getResearchMultiplier("upgradeDiscount");
  const hasSpecialUpgradeBuilding =
    state.citySlots.concat(state.specialSlots).some(slot => slot && slot.buildingId === "special_upgrade_discount");
  const specialDiscount = hasSpecialUpgradeBuilding ? 0.05 : 0;
  const totalDiscount = Math.min(0.9, discount + specialDiscount);
  return Math.floor(base * mult * (1 - totalDiscount));
}

function handleUpgradeOrSellButtons() {
  document.querySelectorAll("[data-upgrade]").forEach(btn => {
    btn.addEventListener("click", (evt) => {
      evt.stopPropagation();
      const [type, idxStr] = btn.getAttribute("data-upgrade").split("-");
      const idx = Number(idxStr);
      const special = type === "s";
      const slot = special ? state.specialSlots[idx] : state.citySlots[idx];
      if (!slot) return;
      if (slot.level >= 3) {
        alert("Dieses Gebäude ist bereits auf Level 3.");
        return;
      }
      const b = CITY_BUILDINGS.find(x => x.id === slot.buildingId);
      if (!b) return;
      const targetLevel = slot.level + 1;
      const cost = getUpgradeCost(b.cost, targetLevel);
      if (state.gold < cost) {
        alert("Nicht genug Gold für das Upgrade.");
        return;
      }
      state.gold -= cost;
      slot.level = targetLevel;
      slot.costPaid += cost;
      state.lastIncomeTime = Date.now();
      saveState();
      updateTopBar();
      renderStadt();
    });
  });

  document.querySelectorAll("[data-sell]").forEach(btn => {
    btn.addEventListener("click", (evt) => {
      evt.stopPropagation();
      const [type, idxStr] = btn.getAttribute("data-sell").split("-");
      const idx = Number(idxStr);
      const special = type === "s";
      const slot = special ? state.specialSlots[idx] : state.citySlots[idx];
      if (!slot) return;
      if (!confirm("Gebäude wirklich abreißen? Du erhältst kein Gold zurück.")) return;
      if (special) state.specialSlots[idx] = null;
      else state.citySlots[idx] = null;
      saveState();
      updateTopBar();
      renderStadt();
    });
  });
}

/* ---------- Shop (Übersicht) ---------- */

function renderShop() {
  const content = document.getElementById("content");
  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Gebäude-Shop</div>
          <div class="card-sub">Übersicht aller Gebäude. Kaufen erfolgt über die Stadtplätze.</div>
        </div>
      </div>
      <div class="chip-row" id="shop-filter">
        <div class="chip active" data-cat="all">Alle</div>
        <div class="chip" data-cat="wohnung">Wohnungen</div>
        <div class="chip" data-cat="geschaeft">Geschäfte</div>
        <div class="chip" data-cat="unterhaltung">Unterhaltung</div>
      </div>
      <div class="shop-grid" id="shop-list"></div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">Freizeitpark-Shop (Überblick)</div>
        <div class="badge">Max. 30 Attraktionen platzierbar</div>
      </div>
      <div class="card-sub">
        Die eigentliche Platzierung erfolgt im Reiter <strong>Freizeitpark</strong>, hier siehst du nur eine Übersicht der Attraktionen.
      </div>
      <div class="shop-grid">
        ${PARK_BUILDINGS.map(p => `
          <div class="item-card">
            <div class="item-header">
              <div>${p.kind === "ride" ? "🎠" : p.kind === "coaster" ? "🎢" : p.kind === "food" ? "🌭" : p.kind === "show" ? "🎤" : "🎮"} ${p.name}</div>
              <span class="tag freizeit">${p.kind}</span>
            </div>
            <div class="item-meta">
              Kosten: ${formatNumber(p.cost)} 💎<br/>
              Eintrittsbonus: +${p.entryBoost}
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
  content.innerHTML = html;

  function renderList(cat) {
    const list = document.getElementById("shop-list");
    const filtered = CITY_BUILDINGS.filter(b => cat === "all" || b.category === cat);
    list.innerHTML = filtered.map(b => {
      const tagClass = b.category === "wohnung" ? "wohnung" : (b.category === "geschaeft" ? "geschaeft" : "unterhaltung");
      const icon = b.category === "wohnung" ? "🏠" : (b.category === "geschaeft" ? "🏪" : "🎭");
      let effectText = "";
      if (b.effectType === "income") effectText = `+${b.effectValue} 💰/h Basis`;
      else if (b.effectType === "population") effectText = `+${b.effectValue} Einwohner`;
      else if (b.effectType === "luck") effectText = `+${b.effectValue} Glückspunkte`;
      else effectText = "Spezialeffekt";
      return `
        <div class="item-card">
          <div class="item-header">
            <div>${icon} ${b.name}</div>
            <span class="tag ${tagClass}">${b.category}</span>
          </div>
          <div class="item-meta">
            Basis-Kosten: ${formatNumber(b.cost)} 💰<br/>
            Effekt: ${effectText}
          </div>
        </div>
      `;
    }).join("");
  }

  document.querySelectorAll("#shop-filter .chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#shop-filter .chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      renderList(chip.getAttribute("data-cat"));
    });
  });

  renderList("all");
}

/* ---------- Erfolge / Trophäen ---------- */


function renderErfolge() {
  const content = document.getElementById("content");

  const completedMissions = Object.values(state.missions || {})
    .filter(m => m && m.completed)
    .length;

  const unlockedCount = getUnlockedTrophyCount();
  const stageNames = ["Keine", "Bronze", "Silber", "Gold", "Platin"];
  const currentStageName = stageNames[state.metaTrophyStage || 0];
  const prestigeStep = getPrestigeStep();

  const trophiesHtml = TROPHIES.map(t => {
    const currentValue = getTrophyCurrentValue(t);

    const tierRows = TROPHY_TIERS.map(tier => {
      const target = t.thresholds[tier];
      const unlocked = isTrophyTierUnlocked(t, tier);
      const key = `${t.id}_${tier}`;
      const claimed = !!(state.trophyRewardsClaimed && state.trophyRewardsClaimed[key]);
      const reward = STANDARD_TIER_REWARDS[tier] || { gold: 0, tickets: 0, diamonds: 0 };

      const icon =
        tier === "Bronze" ? "🥉" :
        tier === "Silber" ? "🥈" :
        tier === "Gold"   ? "🥇" : "💎";

      const statusText = claimed
        ? "Eingelöst"
        : (unlocked ? "Freigeschaltet" : "Gesperrt");

      const progressText = target != null
        ? `${Math.min(currentValue, target)}/${target}`
        : `${currentValue}`;

      const rewardParts = [];
      if (reward.gold) rewardParts.push(`${reward.gold} Gold`);
      if (reward.tickets) rewardParts.push(`${reward.tickets} Tickets`);
      if (reward.diamonds) rewardParts.push(`${reward.diamonds} Diamanten`);
      const rewardText = rewardParts.length ? rewardParts.join(", ") : "Keine Belohnung";

      return `
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;margin-top:4px;gap:6px;">
          <div>
            ${icon} <strong>${tier}</strong> – Fortschritt: ${progressText}
            <span style="margin-left:6px;color:#a5b4fc;">${statusText}</span>
            <span style="margin-left:6px;color:#fde68a;">Belohnung: ${rewardText}</span>
          </div>
          <button class="btn small" data-trophy-claim="${t.id}|${tier}" ${unlocked && !claimed ? "" : "disabled"}>
            Belohnung einsammeln
          </button>
        </div>
      `;
    }).join("");

    return `
      <div class="item-card">
        <div class="item-header">
          <div>🏆 ${t.name}</div>
          <span class="tag">${t.description}</span>
        </div>
        <div class="item-meta">
          ${tierRows}
        </div>
      </div>
    `;
  }).join("");

  const metaStages = [
    {
      level: 1,
      name: "Bronze",
      required: 3,
      reward: "100 Gold",
      effect: "Ein kleiner Startbonus, um deine Stadt weiter auszubauen."
    },
    {
      level: 2,
      name: "Silber",
      required: 5,
      reward: "Neustartbonus: +0,1x pro Prestige zusätzlich",
      effect: "Dein Prestige-Schritt erhöht sich dauerhaft um +0,1x."
    },
    {
      level: 3,
      name: "Gold",
      required: 7,
      reward: "5 Diamanten, 5 Tickets, 200 Gold",
      effect: "Ein satter Schub für Forschung & Freizeitpark."
    },
    {
      level: 4,
      name: "Platin",
      required: 10,
      reward: "10 Diamanten, 10 Tickets, 500 Gold & dauerhafte Spezialeigenschaft",
      effect: "Dauerhafter Spezialbonus: +10% Stadteinnahmen."
    }
  ];

  const metaHtml = metaStages.map(s => {
    const already = (state.metaTrophyStage || 0) >= s.level;
    const canClaim = unlockedCount >= s.required && !already;
    return `
      <div class="item-card">
        <div class="item-header">
          <div>${already ? "🌟" : "🔒"} Stufe ${s.level}: ${s.name}</div>
          <span class="tag">${already ? "Eingelöst" : "Offen"}</span>
        </div>
        <div class="item-meta">
          Voraussetzung: ${s.required} normale Trophäen (mindestens Bronze) freischalten.<br/>
          Belohnung: ${s.reward}<br/>
          <span style="font-size:11px;color:#a5b4fc;">${s.effect}</span>
        </div>
        <button class="btn small" data-meta-stage="${s.level}" ${canClaim ? "" : "disabled"}>
          Belohnung einsammeln
        </button>
      </div>
    `;
  }).join("");

  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Trophäen & Erfolge</div>
          <div class="card-sub">Sammle Meilensteine und schalte besondere Boni frei.</div>
        </div>
        <div class="badge">Normale Trophäen: ${unlockedCount}/10</div>
      </div>
      <div class="card-sub">
        Jede Trophäe hat jetzt Bronze-, Silber-, Gold- und Platin-Stufen mit eigenen Belohnungen.
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">Normale Trophäen</div>
      </div>
      <div class="shop-grid">
        ${trophiesHtml}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Trophäen-Stufen (Bronze / Silber / Gold / Platin)</div>
          <div class="card-sub">
            Schalte Trophäen frei, um Trophäen-Stufen zu erreichen und starke Bonus-Belohnungen zu bekommen.
          </div>
        </div>
        <div class="badge">Aktuelle Stufe: ${currentStageName}</div>
      </div>
      <div class="card-sub" style="font-size:11px;">
        Aktueller Prestige-Schritt: +${prestigeStep.toFixed(1)}x pro Neustart.<br/>
        Spezialbonus aktiv: ${state.metaSpecialTrait ? "Ja ( +10% Stadteinnahmen )" : "Noch nicht freigeschaltet"}.
      </div>
      <div class="shop-grid">
        ${metaHtml}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">Statistik</div>
      </div>
      <div class="card-sub" style="font-size:12px;">
        Abgeschlossene Missionen: ${completedMissions}<br/>
        Durchgeführte Prestige-Neustarts: ${state.prestigeRuns || 0}<br/>
        Aktueller Prestige-Multiplikator: ${state.prestigeMultiplier.toFixed(1)}x
      </div>
    </div>
  `;

  content.innerHTML = html;

  // Klicks für Trophäen-Stufen (Bronze/Silber/Gold/Platin Meta-Stufen)
  content.querySelectorAll("[data-meta-stage]").forEach(btn => {
    btn.addEventListener("click", () => {
      const level = Number(btn.getAttribute("data-meta-stage"));
      const current = state.metaTrophyStage || 0;
      const unlocked = getUnlockedTrophyCount();
      const stageDef = metaStages.find(s => s.level === level);
      if (!stageDef) return;
      if (current >= level) return;
      if (unlocked < stageDef.required) return;

      if (level === 1) {
        state.gold += 100;
      } else if (level === 2) {
        state.prestigeStepBonus = 0.1;
      } else if (level === 3) {
        state.diamonds += 5;
        state.tickets += 5;
        state.gold += 200;
      } else if (level === 4) {
        state.diamonds += 10;
        state.tickets += 10;
        state.gold += 500;
        state.metaSpecialTrait = true;
      }

      state.metaTrophyStage = level;
      saveState();
      updateTopBar();
      renderErfolge();
    });
  });

  // Klicks für einzelne Trophäen-Stufen-Belohnungen
  content.querySelectorAll("[data-trophy-claim]").forEach(btn => {
    btn.addEventListener("click", () => {
      const [trophyId, tier] = btn.getAttribute("data-trophy-claim").split("|");
      const trophy = TROPHIES.find(tr => tr.id === trophyId);
      if (!trophy) return;

      if (!isTrophyTierUnlocked(trophy, tier)) return;
      const key = `${trophyId}_${tier}`;
      if (!state.trophyRewardsClaimed) state.trophyRewardsClaimed = {};
      if (state.trophyRewardsClaimed[key]) return;

      const reward = STANDARD_TIER_REWARDS[tier] || { gold: 0, tickets: 0, diamonds: 0 };
      state.gold += reward.gold || 0;
      state.tickets += reward.tickets || 0;
      state.diamonds += reward.diamonds || 0;

      state.trophyRewardsClaimed[key] = true;
      saveState();
      updateTopBar();
      renderErfolge();
    });
  });
}


/* ---------- Missionen ---------- */

function renderMissionen() {
  const content = document.getElementById("content");

  const daily = {
    id: "daily_1",
    name: "Tagesmission: Aktiv gewesen",
    description: "Logge dich heute ein und triff eine Bau- oder Forschungsentscheidung.",
    type: "login",
    target: 1,
    rewardGold: 100,
  };
  const weekly = {
    id: "weekly_1",
    name: "Wochenmission: Stadtbauer",
    description: "Baue oder verbessere 5 Gebäude in dieser Woche.",
    type: "weekly_build",
    target: 5,
    rewardGold: 300,
  };
  const monthly = {
    id: "monthly_1",
    name: "Monatsmission: Durchhaltevermögen",
    description: "Führe einen Prestige-Neustart in diesem Monat aus.",
    type: "monthly_prestige",
    target: 1,
    rewardGold: 500,
  };

  const allMissions = [daily, weekly, monthly, ...LINEAR_MISSIONS];

  const sorted = allMissions.slice().sort((a, b) => {
    const ea = state.missions[a.id] || {};
    const eb = state.missions[b.id] || {};
    const pa = getMissionProgress(a);
    const pb = getMissionProgress(b);
    const ra = Math.min(1, pa / a.target);
    const rb = Math.min(1, pb / b.target);
    const doneA = ea.completed;
    const doneB = eb.completed;
    if (!!doneA !== !!doneB) {
      return doneA ? 1 : -1;
    }
    return rb - ra;
  });

  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Missionen</div>
          <div class="card-sub">
            Erledige Aufgaben für Gold-Belohnungen. Tages-, Wochen- und Monatsmissionen werden später mit echten Daten aus der ADHS-App verknüpft.
          </div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">Fortschritt & Herausforderungen</div>
        <div class="badge">Lineare Missionen: 150 Stück</div>
      </div>
      <div id="mission-list" class="shop-grid"></div>
    </div>
  `;

  content.innerHTML = html;

  const missionListEl = document.getElementById("mission-list");
  missionListEl.innerHTML = sorted.map(m => {
    const entry = state.missions[m.id] || {};
    const progress = getMissionProgress(m);
    const done = progress >= m.target || entry.completed;
    const ratio = Math.min(100, Math.floor((progress / m.target) * 100));
    return `
      <div class="item-card">
        <div class="item-header">
          <div>${done ? "✅" : "📝"} ${m.name}</div>
          <span class="tag">+${m.rewardGold} 💰</span>
        </div>
        <div class="item-meta">
          ${m.description}
        </div>
        <div class="progress-row">
          <div class="progress-bar">
            <div class="progress-fill" style="width:${ratio}%;"></div>
          </div>
          <div>${Math.min(progress, m.target)}/${m.target}</div>
        </div>
        <button class="btn small" data-claim="${m.id}" ${done && !entry.claimed ? "" : "disabled"}>
          Belohnung abholen
        </button>
      </div>
    `;
  }).join("");

  missionListEl.querySelectorAll("[data-claim]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-claim");
      const m = allMissions.find(x => x.id === id);
      if (!m) return;
      const entry = state.missions[id] || {};
      const progress = getMissionProgress(m);
      if (progress < m.target || entry.claimed) return;
      state.gold += m.rewardGold;
      state.missions[id] = { ...entry, completed: true, claimed: true };
      saveState();
      updateTopBar();
      renderMissionen();
    });
  });
}

/* ---------- Forschung ---------- */

function renderForschung() {
  const content = document.getElementById("content");
  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Forschung – Tickets aus der ADHS-App</div>
          <div class="card-sub">
            Jede erledigte Haushaltsaufgabe in deiner ADHS-App kann dir ein Ticket geben. Mit Tickets schaltest du hier dauerhafte Upgrades frei.
          </div>
        </div>
        <div class="badge">Verfügbare Tickets: ${state.tickets}</div>
      </div>
      <div class="card-sub" style="font-size:11px;">
        Hinweis: Im echten Einsatz kommen die Tickets ausschließlich aus deinem Alltag (Haushalt, To-Dos, Routinen).
        Für Tests gibt es unten Debug-Buttons.
      </div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">Verfügbare Upgrades</div>
      </div>
      <div class="shop-grid">
        ${Object.values(RESEARCH_UPGRADES).map(u => {
          const lvl = state.researchLevels[u.id] || 0;
          const max = u.maxLevel;
          const mult = lvl * u.perTicket;
          let descExtra = "";
          if (u.type === "multiplier") descExtra = `Aktuell: +${(mult*100).toFixed(1)}% Gewinn`;
          if (u.type === "discount_build") descExtra = `Aktuell: ${(mult*100).toFixed(1)}% Baukosten-Rabatt`;
          if (u.type === "discount_upgrade") descExtra = `Aktuell: ${(mult*100).toFixed(1)}% Upgrade-Rabatt`;
          if (u.type === "luck_bonus") descExtra = `Glückseffekt verstärkt um ${(mult*100).toFixed(1)}%`;
          if (u.type === "offline_cap") descExtra = `Offline-Limit +${(mult).toFixed(1)} Stunden`;
          return `
            <div class="item-card">
              <div class="item-header">
                <div>🔬 ${u.name}</div>
                <span class="tag">${lvl}/${max}</span>
              </div>
              <div class="item-meta">
                ${u.description}<br/>
                <span style="font-size:11px;color:#a5b4fc;">${descExtra}</span>
              </div>
              <button class="btn small" data-upgrade-id="${u.id}" ${state.tickets > 0 && lvl < max ? "" : "disabled"}>
                🎫 Ticket einsetzen
              </button>
            </div>
          `;
        }).join("")}
      </div>
      <div style="margin-top:10px;font-size:11px;display:flex;gap:8px;flex-wrap:wrap;">
        <button class="ghost" id="btn-debug-ticket">Debug: +1 Test-Ticket</button>
        <button class="ghost" id="btn-debug-gold">Debug: +1.000 Gold</button>
        <button class="ghost" id="btn-debug-diamonds">Debug: +5 Diamanten</button>
      </div>
    </div>
  `;
  content.innerHTML = html;

  document.querySelectorAll("[data-upgrade-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-upgrade-id");
      const u = RESEARCH_UPGRADES[id];
      if (!u) return;
      const lvl = state.researchLevels[id] || 0;
      if (lvl >= u.maxLevel) return;
      if (state.tickets <= 0) return;
      state.tickets -= 1;
      state.researchLevels[id] = lvl + 1;
      state.missions.ticketsUsedTotal = (state.missions.ticketsUsedTotal || 0) + 1;
      saveState();
      updateTopBar();
      renderForschung();
    });
  });

  const dbg = document.getElementById("btn-debug-ticket");
  if (dbg) {
    dbg.addEventListener("click", () => {
      state.tickets += 1;
      saveState();
      updateTopBar();
      renderForschung();
    });
  }

  const dbgGold = document.getElementById("btn-debug-gold");
  if (dbgGold) {
    dbgGold.addEventListener("click", () => {
      state.gold += 1000;
      saveState();
      updateTopBar();
      renderForschung();
    });
  }

  const dbgDia = document.getElementById("btn-debug-diamonds");
  if (dbgDia) {
    dbgDia.addEventListener("click", () => {
      state.diamonds += 5;
      saveState();
      updateTopBar();
      renderForschung();
    });
  }
}

/* ---------- Freizeitpark ---------- */


function openParkBuildDialog(slotIndex) {
  const content = document.getElementById("content");
  const existing = state.parkSlots[slotIndex];

  let html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Attraktion für Parkfeld ${slotIndex + 1}</div>
          <div class="card-sub">Wähle eine Attraktion aus oder entferne die bestehende.</div>
        </div>
        <button class="ghost" id="btn-back-park">⬅️ Zurück zum Freizeitpark</button>
      </div>
  `;

  if (existing && existing.buildingId) {
    const p = PARK_BUILDINGS.find(x => x.id === existing.buildingId);
    if (p) {
      const icon =
        p.kind === "ride" ? "🎠" :
        p.kind === "coaster" ? "🎢" :
        p.kind === "food" ? "🌭" :
        p.kind === "show" ? "🎤" : "🎮";
      html += `
        <div class="card-sub">
          Aktuell: <strong>${icon} ${p.name}</strong><br/>
          Eintrittsbonus: +${p.entryBoost}<br/>
          Bezahlt: ${formatNumber(existing.costPaid)} 💎
        </div>
        <div style="margin-top:6px;">
          <button class="ghost danger" id="btn-park-demolish">Attraktion entfernen (keine Erstattung)</button>
        </div>
      `;
    }
  }

  html += `</div>`;

  html += `
    <div class="card">
      <div class="card-header">
        <div class="card-title">Attraktion auswählen</div>
        <div class="card-sub">Kauf kostet Diamanten. Attraktionen erhöhen den Eintritt pro Stunde.</div>
      </div>
      <div class="chip-row" id="park-filter">
        <div class="chip active" data-kind="all">Alle</div>
        <div class="chip" data-kind="ride">Fahrgeschäfte</div>
        <div class="chip" data-kind="coaster">Achterbahnen</div>
        <div class="chip" data-kind="show">Shows</div>
        <div class="chip" data-kind="food">Essen & Trinken</div>
        <div class="chip" data-kind="fun">Unterhaltung</div>
      </div>
      <div class="shop-grid" id="park-list"></div>
    </div>
  `;

  content.innerHTML = html;

  document.getElementById("btn-back-park").onclick = () => renderFreizeitpark();

  const demolishBtn = document.getElementById("btn-park-demolish");
  if (demolishBtn && existing) {
    demolishBtn.onclick = () => {
      if (!confirm("Attraktion wirklich entfernen? Du erhältst keine Diamanten zurück.")) return;
      state.parkSlots[slotIndex] = null;
      saveState();
      updateTopBar();
      renderFreizeitpark();
    };
  }

  function renderParkList(kind) {
    const list = document.getElementById("park-list");
    const filtered = PARK_BUILDINGS.filter(p => kind === "all" || p.kind === kind);

    list.innerHTML = filtered.map(p => {
      const icon =
        p.kind === "ride" ? "🎠" :
        p.kind === "coaster" ? "🎢" :
        p.kind === "food" ? "🌭" :
        p.kind === "show" ? "🎤" : "🎮";
      const can = state.diamonds >= p.cost;
      return `
        <div class="item-card">
          <div class="item-header">
            <div>${icon} ${p.name}</div>
            <span class="tag freizeit">${p.kind}</span>
          </div>
          <div class="item-meta">
            Kosten: ${formatNumber(p.cost)} 💎<br/>
            Eintrittsbonus: +${p.entryBoost}
          </div>
          <button class="btn small" data-park-buy="${p.id}" ${can ? "" : "disabled"}>
            Kaufen & auf Feld setzen
          </button>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-park-buy]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-park-buy");
        const p = PARK_BUILDINGS.find(x => x.id === id);
        if (!p) return;
        if (state.diamonds < p.cost) {
          alert("Nicht genug Diamanten!");
          return;
        }
        state.diamonds -= p.cost;
        state.parkSlots[slotIndex] = { buildingId: id, costPaid: p.cost };
        saveState();
        updateTopBar();
        renderFreizeitpark();
      });
    });
  }

  document.querySelectorAll("#park-filter .chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#park-filter .chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      renderParkList(chip.getAttribute("data-kind"));
    });
  });

  renderParkList("all");
}

function renderFreizeitpark() {
  const content = document.getElementById("content");
  const parkIncome = calcParkIncomePerHour();
  const used = state.parkSlots.filter(Boolean).length;

  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Freizeitpark</div>
          <div class="card-sub">
            Klick auf ein Parkfeld, um eine Attraktion zu wählen oder zu ändern.
          </div>
        </div>
        <div class="badge">Attraktionen: ${used}/30 – ${formatNumber(parkIncome)} 💰/h</div>
      </div>
      <div class="city-layout" id="park-layout">
        ${state.parkSlots.map((slot, idx) => {
          if (!slot) {
            return `
              <div class="city-slot empty" data-park-slot="${idx}">
                <div class="city-slot-header"><span>Parkfeld ${idx + 1}</span></div>
              </div>
            `;
          }
          const p = PARK_BUILDINGS.find(x => x.id === slot.buildingId);
          if (!p) return "";
          const icon =
            p.kind === "ride" ? "🎠" :
            p.kind === "coaster" ? "🎢" :
            p.kind === "food" ? "🌭" :
            p.kind === "show" ? "🎤" : "🎮";
          return `
            <div class="city-slot" data-park-slot="${idx}">
              <div class="city-slot-header">
                <span>${icon} ${p.name}</span>
              </div>
              <div class="city-slot-body">
                Eintrittsbonus: +${p.entryBoost}<br/>
                Diamanten bezahlt: ${formatNumber(slot.costPaid)} 💎
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  content.innerHTML = html;

  document.querySelectorAll("[data-park-slot]").forEach(el => {
    el.addEventListener("click", () => {
      const idx = Number(el.getAttribute("data-park-slot"));
      openParkBuildDialog(idx);
    });
  });
}
function renderEvents() {
  const content = document.getElementById("content");
  const ev = getLoginEventState();
  const day1Available = canClaimLoginEventDay(1);
  const day2Available = canClaimLoginEventDay(2);

  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Login-Event</div>
          <div class="card-sub">
            Logge dich an zwei verschiedenen Tagen ein und sichere dir Belohnungen.
          </div>
        </div>
        <div class="badge">Fortschritt: ${ev.progress}/2</div>
      </div>
      <div class="card-sub">
        <ul style="padding-left:18px;font-size:12px;margin:0;">
          <li><strong>Tag 1:</strong> 100 Münzen.</li>
          <li><strong>Tag 2:</strong> Spezialgebäude <em>Werkstatt der Meister</em> (dauerhaft -5% Upgrade-Kosten nach Bau).</li>
        </ul>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">Belohnungen einsammeln</div>
      </div>
      <div class="shop-grid">
        <div class="item-card">
          <div class="item-header">
            <div>Tag 1 – 100 Münzen</div>
            <span class="tag">${ev.progress >= 1 ? "Abgeholt" : "Offen"}</span>
          </div>
          <div class="item-meta">
            Logge dich ein und hole diese Belohnung ab.
          </div>
          <button class="btn small" id="btn-event-day1" ${day1Available ? "" : "disabled"}>
            100 Münzen abholen
          </button>
        </div>

        <div class="item-card">
          <div class="item-header">
            <div>Tag 2 – Spezialgebäude: Werkstatt der Meister</div>
            <span class="tag">${ev.progress >= 2 ? "Abgeholt" : "Offen"}</span>
          </div>
          <div class="item-meta">
            Dieses Spezialgebäude kann später gebaut werden und reduziert Upgrade-Kosten dauerhaft um 5%,
            solange es in deiner Stadt steht.
          </div>
          <button class="btn small" id="btn-event-day2" ${day2Available ? "" : "disabled"}>
            Spezialgebäude freischalten
          </button>
        </div>
      </div>
    </div>
  `;
  content.innerHTML = html;

  const btn1 = document.getElementById("btn-event-day1");
  if (btn1) {
    btn1.addEventListener("click", () => {
      claimLoginEventDay(1);
      updateTopBar();
      renderEvents();
    });
  }
  const btn2 = document.getElementById("btn-event-day2");
  if (btn2) {
    btn2.addEventListener("click", () => {
      claimLoginEventDay(2);
      updateTopBar();
      renderEvents();
    });
  }
}

/* ---------- Glücksrad ---------- */

const WHEEL_REWARDS = [
  { label: "+10 💰", type: "gold", amount: 10 },
  { label: "+10 💰", type: "gold", amount: 10 },
  { label: "+50 💰", type: "gold", amount: 50 },
  { label: "+50 💰", type: "gold", amount: 50 },
  { label: "+100 💰", type: "gold", amount: 100 },
  { label: "+100 💰", type: "gold", amount: 100 },
  { label: "+200 💰", type: "gold", amount: 200 },
  { label: "+500 💰", type: "gold", amount: 500 },
  { label: "+1 💎", type: "diamond", amount: 1 },
  { label: "+1 🎫", type: "ticket", amount: 1 },
];

function renderGluecksrad() {
  const content = document.getElementById("content");
  const now = Date.now();
  const windowLength = 4 * 60 * 60 * 1000;

  if (!state.spinWindowStart) {
    state.spinWindowStart = now - windowLength - 1000;
    state.spinUses = 0;
  }
  if (now - state.spinWindowStart > windowLength) {
    state.spinWindowStart = now;
    state.spinUses = 0;
  }

  const spinsLeft = Math.max(0, 2 - (state.spinUses || 0));
  const remainingMs = windowLength - (now - state.spinWindowStart);
  const remainingHours = remainingMs > 0 ? (remainingMs / (60 * 60 * 1000)) : 0;

  const canSpin = spinsLeft > 0;
  const remainingText = canSpin
    ? `Verfügbare Drehs: ${spinsLeft}/2`
    : "Nächste Drehs verfügbar in ca. " + remainingHours.toFixed(1).replace(".", ",") + " Stunden";

  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Glücksrad</div>
          <div class="card-sub">
            Alle 4 Stunden kannst du bis zu 2-mal drehen und Gold, Diamanten oder Tickets gewinnen.
          </div>
        </div>
        <div class="badge">${remainingText}</div>
      </div>
      <div class="wheel-wrapper">
        <div class="wheel-pointer"></div>
        <div class="wheel" id="wheel">
          <div class="wheel-labels" id="wheel-labels"></div>
          <div class="wheel-inner" id="wheel-inner">
            ${canSpin ? "Tippe auf Drehen" : "Bitte warten..."}
          </div>
        </div>
        <button class="btn" id="btn-spin" ${canSpin ? "" : "disabled"}>🎡 Drehen</button>
      </div>
    </div>
  `;
  content.innerHTML = html;

  const labelsContainer = document.getElementById("wheel-labels");
  const segmentAngle = 360 / WHEEL_REWARDS.length;
  WHEEL_REWARDS.forEach((r, index) => {
    const angle = segmentAngle * index + segmentAngle / 2;
    const rad = (angle - 90) * Math.PI / 180;
    const radius = 120;
    const x = Math.cos(rad) * radius;
    const y = Math.sin(rad) * radius;
    const label = document.createElement("div");
    label.className = "wheel-label";
    label.textContent = r.label;
    label.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${angle}deg)`;
    labelsContainer.appendChild(label);
  });

  const btnSpin = document.getElementById("btn-spin");
  const wheel = document.getElementById("wheel");
  const inner = document.getElementById("wheel-inner");

  if (btnSpin && wheel && inner) {
    btnSpin.addEventListener("click", () => {
      if (!canSpin) return;

      const rewardIndex = Math.floor(Math.random() * WHEEL_REWARDS.length);
      const spins = 4 + Math.floor(Math.random() * 4);
      const targetAngle = 360 * spins + rewardIndex * segmentAngle + segmentAngle / 2;

      wheel.style.transition = "transform 6s cubic-bezier(0.19, 1, 0.22, 1)";
      wheel.style.transform = `rotate(-${targetAngle}deg)`;

      btnSpin.disabled = true;
      inner.textContent = "Dreht...";

      setTimeout(() => {
        const r = WHEEL_REWARDS[rewardIndex];
        if (r.type === "gold") state.gold += r.amount;
        if (r.type === "diamond") state.diamonds += r.amount;
        if (r.type === "ticket") state.tickets += r.amount;

        state.spinUses = (state.spinUses || 0) + 1;
        saveState();
        updateTopBar();

        inner.textContent = "Gewonnen: " + r.label;
        setTimeout(() => {
          renderGluecksrad();
        }, 800);
      }, 6200);
    });
  }
}

/* ---------- Sonstiges ---------- */

function renderSonstiges1() {
  const content = document.getElementById("content");
  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Sonstiges 1 – Ideen & Notizen</div>
          <div class="card-sub">
            Platz für zukünftige Features: Profile, Design-Themes, ADHS-Statistiken usw.
          </div>
        </div>
      </div>
      <div class="card-sub">
        <ul style="padding-left:18px;font-size:12px;margin:0;">
          <li>Eigene Stadtnamen vergeben.</li>
          <li>Visuelle Themes wechseln (z. B. Nachtmodus, Pixelstil, Retro).</li>
          <li>Verknüpfung mit detaillierten ADHS-Statistiken.</li>
        </ul>
      </div>
    </div>
  `;
  content.innerHTML = html;
}

function renderSonstiges2() {
  const content = document.getElementById("content");
  const html = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Sonstiges 2 – Zukunftsplan</div>
          <div class="card-sub">
            Hier können später Multiplayer, Ranglisten oder Cloud-Speicher eingebaut werden.
          </div>
        </div>
      </div>
      <div class="card-sub">
        <ul style="padding-left:18px;font-size:12px;margin:0;">
          <li>Freunde besuchen und deren Städte / Freizeitparks anschauen.</li>
          <li>Gemeinsame Community-Events.</li>
          <li>Synchronisation über mehrere Geräte hinweg.</li>
        </ul>
      </div>
    </div>
  `;
  content.innerHTML = html;
}

/* ---------- Tab-Wechsel ---------- */

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId);
  });

  if (tabId === "stadt") renderStadt();
  if (tabId === "erfolge") renderErfolge();
  if (tabId === "missionen") renderMissionen();
  if (tabId === "forschung") renderForschung();
  if (tabId === "freizeitpark") renderFreizeitpark();
  if (tabId === "gluecksrad") renderGluecksrad();

  setTimeout(handleUpgradeOrSellButtons, 0);
}

window.addEventListener("DOMContentLoaded", () => {
  loadState();
  grantOfflineIncome();
  applyDailyLoginBonus();
  updateTopBar();
  switchTab("stadt");

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const tabId = btn.getAttribute("data-tab");
      switchTab(tabId);
    });
  });

  document.getElementById("btn-save").addEventListener("click", () => {
    saveState();
  });

  document.getElementById("btn-hard-reset").addEventListener("click", () => {
    if (!confirm("Wirklich ALLES zurücksetzen? Dies löscht deinen kompletten Fortschritt.")) return;
    state = defaultState();
    saveState();
    updateTopBar();
    switchTab("stadt");
  });

  const metaSave = document.getElementById("meta-save");
  if (metaSave && state.lastSaveTime) {
    metaSave.textContent = "Gespeichert: " + formatTime(state.lastSaveTime);
  } else if (metaSave) {
    metaSave.textContent = "Noch nicht gespeichert";
  }

  setInterval(maybeTickIncome, 30 * 1000);
});
