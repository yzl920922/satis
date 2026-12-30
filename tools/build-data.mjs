/**
 * 把公开源与旧版 JSON 整理成网页可直接加载的静态数据包。
 *
 *   node tools/build-data.mjs
 *
 * 输出：
 *   data/game-data.json
 *   data/game-data.js
 *   data/coverage.json
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = join(root, "tools", "cache");
const dataDir = join(root, "data");

const EXTRA_ALIASES = {
  Desc_OreGold_C: ["卡特里姆矿石", "Caterium Ore", "钦金矿", "钦金", "卡特里姆"],
  Desc_GoldIngot_C: ["卡特里姆锭", "Caterium Ingot", "钦金锭", "钦金", "卡特里姆"],
  Desc_IronScrew_C: ["螺丝钉"],
  Desc_ModularFrame_C: ["模块框架", "模块化框架"],
  Build_SmelterMk1_C: ["熔炉", "冶炼炉", "Smelter"],
  Build_ConstructorMk1_C: ["建造站", "Constructor"],
  Build_AssemblerMk1_C: ["组装机", "装配机", "Assembler"],
  Recipe_Alternate_Screw_C: ["铸造螺丝", "铸铁螺丝", "Cast Screws"],
  Recipe_Screw_C: ["普通螺丝"],
};

function parseLooseJson(text) {
  const start = text.indexOf("{");
  const startArr = text.indexOf("[");
  const idx = start === -1 ? startArr : startArr === -1 ? start : Math.min(start, startArr);
  if (idx < 0) throw new Error("不是 JSON");
  return JSON.parse(text.slice(idx));
}

function readJson(path) {
  return readFile(path, "utf8").then((text) => parseLooseJson(text));
}

async function readOptional(path) {
  try {
    return await readJson(path);
  } catch {
    return null;
  }
}

function wikiText(doc) {
  return doc?.parse?.wikitext?.["*"] || "";
}

function slug(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/alternate:\s*/g, "")
    .replace(/s\b/g, "")
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "");
}

function almostEqual(a, b, eps = 0.02) {
  return Math.abs(Number(a) - Number(b)) <= eps;
}

function uniq(list) {
  return [...new Set(list.filter(Boolean).map((item) => String(item).trim()).filter(Boolean))];
}

function perMinute(amount, duration) {
  if (!duration) return 0;
  return (Number(amount) * 60) / Number(duration);
}

function batchAmount(rate, duration) {
  return (Number(rate) * Number(duration)) / 60;
}

function zhName(zhMap, english, fallback) {
  return zhMap?.[english] || fallback || english || "";
}

function addAlias(target, values) {
  target.aliases = uniq([...(target.aliases || []), ...values, target.nameZh, target.nameEn]);
}

const ficsit = await readJson(join(cacheDir, "ficsit-gamedata.json"));
const meta = await readJson(join(cacheDir, "ficsit-meta.json"));
const codex = await readJson(join(cacheDir, "ficsit-codex.json"));
const zhMap = await readJson(join(cacheDir, "ficsit-zh-CN.json"));
const mamTree = await readJson(join(cacheDir, "ficsit-mam.json"));
const factorio = await readOptional(join(cacheDir, "factoriolab-data.json"));
const factorioZh = await readOptional(join(cacheDir, "factoriolab-zh.json"));
const legacy = await readJson(join(root, "Satisfactory_1.2_旧站配方数据.json"));
const tools = await readOptional(join(cacheDir, "satisfactorytools-data.json"));
const wikiMilestones = wikiText(await readOptional(join(cacheDir, "wiki-milestones.json")));
const wikiHardDrive = wikiText(await readOptional(join(cacheDir, "wiki-harddrive.json")));
const wikiMam = wikiText(await readOptional(join(cacheDir, "wiki-mam.json")));
const wikiMiner = wikiText(await readOptional(join(cacheDir, "wiki-miner.json")));
const wikiBelts = wikiText(await readOptional(join(cacheDir, "wiki-belts.json")));

const items = [];
const itemById = new Map();
const itemByEn = new Map();

function upsertItem(raw) {
  const existing = itemById.get(raw.id);
  if (existing) {
    Object.assign(existing, raw, {
      aliases: uniq([...(existing.aliases || []), ...(raw.aliases || [])]),
    });
    return existing;
  }
  items.push(raw);
  itemById.set(raw.id, raw);
  if (raw.nameEn) itemByEn.set(slug(raw.nameEn), raw);
  return raw;
}

for (const item of Object.values(ficsit.items)) {
  upsertItem({
    id: item.id,
    nameEn: item.name,
    nameZh: zhName(zhMap, item.name, item.name),
    aliases: [],
    form: item.form || "solid",
    unit: item.form === "solid" ? "件" : "立方米",
    stack: item.stack ?? null,
    sink: item.sink ?? null,
    raw: Boolean(item.raw),
    category: item.raw ? "资源" : "零件",
    sources: ["ficsit_planner"],
    verify: "verified",
  });
}

for (const [id, item] of Object.entries(codex.items || {})) {
  const current = itemById.get(id);
  if (current) {
    current.category = item.kind || current.category;
    current.desc = item.desc || current.desc;
    current.sources = uniq([...current.sources, "ficsit_codex"]);
    continue;
  }
  upsertItem({
    id,
    nameEn: item.name,
    nameZh: zhName(zhMap, item.name, item.name),
    aliases: [],
    form: item.form || "solid",
    unit: item.form === "solid" || !item.form ? "件" : "立方米",
    stack: item.stack ?? null,
    sink: item.sink ?? null,
    raw: item.kind === "resource",
    category: item.kind || "其他",
    desc: item.desc || "",
    sources: ["ficsit_codex"],
    verify: "verified",
  });
}

for (const [id, item] of Object.entries(legacy.items || {})) {
  const matched = itemByEn.get(slug(item.en));
  if (matched) {
    addAlias(matched, [item.name, item.en, id]);
    matched.sources = uniq([...matched.sources, "legacy"]);
  }
}

if (factorioZh?.items) {
  for (const [flId, zh] of Object.entries(factorioZh.items)) {
    const flItem = (factorio?.items || []).find((entry) => entry.id === flId);
    const matched = itemByEn.get(slug(flItem?.name || flId));
    if (matched) addAlias(matched, [zh, flItem?.name, flId]);
  }
}

for (const item of items) {
  addAlias(item, EXTRA_ALIASES[item.id] || []);
  if (!zhMap[item.nameEn]) item.verify = "pending";
}

const buildings = [];
const buildingById = new Map();

function upsertBuilding(raw) {
  buildings.push(raw);
  buildingById.set(raw.id, raw);
  return raw;
}

for (const machine of Object.values(ficsit.machines || {})) {
  upsertBuilding({
    id: machine.id,
    nameEn: machine.name,
    nameZh: zhName(zhMap, machine.name, machine.name),
    aliases: EXTRA_ALIASES[machine.id] || [],
    kind: "production",
    powerMW: machine.power ?? null,
    powerExp: machine.powerExp ?? null,
    variablePower: Boolean(machine.variable),
    somersloopSlots: machine.somersloopSlots ?? 0,
    clockPercent: 100,
    tier: machine.tier ?? null,
    sources: ["ficsit_planner"],
    verify: zhMap[machine.name] ? "verified" : "pending",
  });
}

for (const extractor of ficsit.extractors || []) {
  upsertBuilding({
    id: extractor.id,
    nameEn: extractor.name,
    nameZh: zhName(zhMap, extractor.name, extractor.name),
    aliases: [],
    kind: "extractor",
    powerMW: extractor.power ?? null,
    rateNormal: extractor.rate ?? null,
    usesPurity: Boolean(extractor.purity),
    resources: extractor.resources || [],
    tier: extractor.tier ?? null,
    clockPercent: 100,
    sources: ["ficsit_planner"],
    verify: zhMap[extractor.name] ? "verified" : "pending",
  });
}

for (const belt of ficsit.belts || []) {
  upsertBuilding({
    id: belt.id,
    nameEn: `Conveyor Belt ${belt.name}`,
    nameZh: zhName(zhMap, `Conveyor Belt ${belt.name}`, `${belt.name} 传送带`),
    aliases: [
      `${belt.name}传送带`,
      `${belt.name.replace("Mk.", "")}级传送带`,
      `${["", "一", "二", "三", "四", "五", "六"][belt.tier] || belt.tier}级传送带`,
      belt.name,
    ],
    kind: "belt",
    throughputPerMin: belt.rate,
    unit: "件",
    tier: belt.tier ?? null,
    sources: ["ficsit_planner", "wiki"],
    verify: wikiBelts.includes(`|| ${belt.rate} ||`) || wikiBelts.includes(`|| ${belt.name} || ${belt.rate}`)
      ? "verified"
      : "pending",
  });
}

for (const pipe of ficsit.pipes || []) {
  upsertBuilding({
    id: pipe.id,
    nameEn: `Pipeline ${pipe.name}`,
    nameZh: zhName(zhMap, `Pipeline ${pipe.name}`, `${pipe.name} 管道`),
    aliases: [`${pipe.name}管道`],
    kind: "pipe",
    throughputPerMin: pipe.rate,
    unit: "立方米",
    tier: pipe.tier ?? null,
    sources: ["ficsit_planner"],
    verify: "verified",
  });
}

for (const building of buildings) {
  addAlias(building, [building.nameZh, building.nameEn, ...(EXTRA_ALIASES[building.id] || [])]);
}

const recipes = [];
const recipeById = new Map();
const handCraft = new Set(codex.handCraft || []);

function recipeKind(recipe) {
  if (recipe.kind === "alternate") return "alternate";
  if (recipe.kind === "converter") return "converter";
  return "default";
}

function solverTags(recipe, inputs, outputs) {
  const tags = [];
  const forms = [...inputs, ...outputs].map((row) => itemById.get(row.itemId)?.form);
  if (forms.some((form) => form && form !== "solid")) tags.push("fluid");
  else tags.push("solid");
  if (outputs.length > 1) tags.push("byproduct");
  if (recipe.machine === "Build_HadronCollider_C" || recipe.machine === "Build_Converter_C" || recipe.machine === "Build_QuantumEncoder_C") {
    tags.push("nuclear");
  }
  if (recipe.powerRange) tags.push("variablePower");
  return tags;
}

for (const recipe of ficsit.recipes || []) {
  const inputs = (recipe.inputs || []).map((row) => ({
    itemId: row.item,
    amount: batchAmount(row.rate, recipe.duration),
    perMin: row.rate,
  }));
  const outputs = (recipe.outputs || []).map((row) => ({
    itemId: row.item,
    amount: batchAmount(row.rate, recipe.duration),
    perMin: row.rate,
  }));
  const english = recipe.name.replace(/^Alternate:\s*/i, "");
  const record = {
    id: recipe.id,
    nameEn: english,
    nameZh: zhName(zhMap, english, english),
    aliases: [],
    kind: recipeKind(recipe),
    buildingId: recipe.machine,
    durationSec: recipe.duration,
    powerMW: recipe.power ?? null,
    inputs,
    outputs,
    handcraft: handCraft.has(recipe.id),
    ficsmas: false,
    unlockedBy: uniq([codex.recipeUnlock?.[recipe.id]].flat()),
    solverTags: [],
    inEncyclopedia: true,
    inAutoSolverDefault: recipeKind(recipe) !== "alternate",
    sources: ["ficsit_planner"],
    verify: "verified",
    notes: [],
  };
  record.solverTags = solverTags(recipe, inputs, outputs);
  if (record.handcraft) record.notes.push("可在制作台手工合成，自动化产线不把手工作为持续供给。");
  addAlias(record, [record.nameZh, record.nameEn, recipe.name, ...(EXTRA_ALIASES[recipe.id] || [])]);
  recipes.push(record);
  recipeById.set(record.id, record);
}

for (const rawId of Object.keys(ficsit.items || {})) {
  const item = itemById.get(rawId);
  if (!item?.raw) continue;
  const extractId = `extract:${rawId}`;
  if (recipeById.has(extractId)) continue;
  const record = {
    id: extractId,
    nameEn: `${item.nameEn} Extraction`,
    nameZh: `${item.nameZh}采集`,
    aliases: [item.nameZh, item.nameEn],
    kind: "extract",
    buildingId: item.form === "solid" ? "Build_MinerMk1_C" : item.id === "Desc_LiquidOil_C" ? "Build_OilPump_C" : "Build_WaterPump_C",
    durationSec: 1,
    inputs: [],
    outputs: [{ itemId: rawId, amount: 1, perMin: null }],
    handcraft: false,
    ficsmas: false,
    unlockedBy: [],
    solverTags: item.form === "solid" ? ["solid"] : ["fluid"],
    inEncyclopedia: true,
    inAutoSolverDefault: item.form === "solid",
    sources: ["ficsit_planner"],
    verify: "verified",
    notes: ["采集速度取决于矿机等级、纯度和出口带速，不按固定单机配方速度计算。"],
  };
  recipes.push(record);
  recipeById.set(record.id, record);
}

const factorioByKey = new Map();
for (const recipe of factorio?.recipes || []) {
  factorioByKey.set(slug(recipe.name), recipe);
}

const legacyByKey = new Map();
for (const recipe of legacy.recipes || []) {
  legacyByKey.set(slug(recipe.name), recipe);
}

const toolsRecipes = tools?.recipes ? Object.values(tools.recipes) : [];
const toolsByKey = new Map();
for (const recipe of toolsRecipes) {
  toolsByKey.set(slug(recipe.name), recipe);
}

for (const recipe of recipes) {
  if (recipe.kind === "extract") continue;
  const key = slug(recipe.nameEn);
  const fl = factorioByKey.get(key) || factorioByKey.get(slug(`Alternate: ${recipe.nameEn}`));
  const old = legacyByKey.get(key) || legacyByKey.get(slug(recipe.nameZh));
  const oldSafe = old && (slug(old.name) === slug(recipe.nameZh) || slug(old.name) === key) ? old : null;
  const st = toolsByKey.get(key);
  const checks = [];

  if (fl) {
    recipe.sources = uniq([...recipe.sources, "factoriolab"]);
    const durationOk = almostEqual(fl.time, recipe.durationSec);
    checks.push(durationOk ? "factoriolab-duration" : "factoriolab-duration-mismatch");
    if (!durationOk) {
      recipe.verify = "conflict";
      recipe.notes.push(`Factoriolab 周期为 ${fl.time} 秒，当前记录为 ${recipe.durationSec} 秒。`);
    }
  }

  if (oldSafe) {
    recipe.sources = uniq([...recipe.sources, "legacy"]);
    addAlias(recipe, [oldSafe.name, oldSafe.id]);
    if (!almostEqual(oldSafe.time, recipe.durationSec)) {
      recipe.notes.push(`旧站周期为 ${oldSafe.time} 秒，当前记录为 ${recipe.durationSec} 秒。`);
      if (recipe.verify === "verified") recipe.verify = "pending";
    }
  }

  if (st) {
    recipe.sources = uniq([...recipe.sources, "satisfactorytools"]);
  }

  if (!fl && !oldSafe) {
    recipe.verify = recipe.verify === "conflict" ? "conflict" : "pending";
    recipe.notes.push("尚未用 Factoriolab 或旧站配方交叉核对。");
  }

  recipe.checks = checks;
}

const SHOP_GROUP_ZH = {
  Electronics: "电子元器件",
  "Standard Parts": "标准部件",
  Storage: "存储",
  Biomass: "生物质",
  Minerals: "矿物",
  Ammunition: "弹药",
  Communications: "通信",
  Conveyors: "传送带",
  "Industrial Parts": "工业部件",
  Vehicles: "载具",
  Containers: "容器",
  Consumables: "消耗品",
  Pioneering: "开拓",
  "Oil Products": "石油产物",
  Traversal: "电梯",
  Power: "电力",
};

const schematics = (codex.schematics || []).map((entry) => {
  const nameZh = zhName(zhMap, entry.name, entry.name);
  return {
    id: entry.id,
    nameEn: entry.name,
    nameZh,
    aliases: uniq([nameZh, entry.name]),
    type: entry.type,
    tier: entry.tier ?? null,
    group: entry.group || null,
    groupZh: entry.group ? (SHOP_GROUP_ZH[entry.group] || zhMap[entry.group] || entry.group) : null,
    time: entry.time ?? null,
    cost: entry.cost || [],
    unlocks: entry.unlocks || [],
    gives: entry.gives || [],
    extras: entry.extras || [],
    after: entry.after || [],
    affectsProduction: (entry.unlocks || []).some((id) => recipeById.has(id) || buildingById.has(id) || String(id).startsWith("Recipe_") || String(id).startsWith("Build_")),
    sources: ["ficsit_codex"],
    verify: zhMap[entry.name] ? "verified" : "pending",
  };
});

const unlockIndex = {};
function addUnlockable(id, nameEn, kind) {
  if (!id || unlockIndex[id]) return;
  unlockIndex[id] = {
    id,
    nameEn: nameEn || id,
    nameZh: zhName(zhMap, nameEn, nameEn || id),
    kind,
    verify: nameEn && zhMap[nameEn] ? "verified" : "pending",
  };
}
for (const item of items) addUnlockable(item.id, item.nameEn, "item");
for (const recipe of recipes) addUnlockable(recipe.id, recipe.nameEn, "recipe");
for (const building of buildings) addUnlockable(building.id, building.nameEn, building.kind || "building");
for (const [id, building] of Object.entries(codex.buildings || {})) addUnlockable(id, building.name, "building");
for (const [id, vehicle] of Object.entries(codex.vehicles || {})) addUnlockable(id, vehicle.name, "vehicle");
for (const schematic of schematics) {
  for (const id of schematic.unlocks || []) {
    if (!unlockIndex[id]) addUnlockable(id, id, "unknown");
  }
  for (const row of schematic.gives || []) addUnlockable(row.item, items.find((item) => item.id === row.item)?.nameEn, "item");
}

const mam = Object.entries(mamTree || {}).map(([treeName, tree]) => ({
  id: treeName,
  nameEn: treeName,
  nameZh: zhName(zhMap, treeName, treeName),
  cols: tree.cols || 1,
  rows: tree.rows || 1,
  nodes: (tree.nodes || []).map((node) => {
    const schematic = schematics.find((entry) => entry.id === node.id);
    return {
      id: node.id,
      nameZh: schematic?.nameZh || node.id,
      nameEn: schematic?.nameEn || node.id,
      parents: node.parents || [],
      x: node.x ?? 0,
      y: node.y ?? 0,
      roads: node.roads || [],
    };
  }),
}));

const minerWikiOk =
  /Miner Mk\.1 \|\| 30 \|\| 60 \|\| 120/.test(wikiMiner) &&
  /Miner Mk\.2 \|\| 60 \|\| 120 \|\| 240/.test(wikiMiner) &&
  /Miner Mk\.3 \|\| 120 \|\| 240 \|\| 480/.test(wikiMiner);

const mining = {
  purity: { impure: 0.5, normal: 1, pure: 2 },
  miners: (ficsit.extractors || [])
    .filter((entry) => String(entry.id).includes("MinerMk"))
    .map((entry) => ({
      id: entry.id,
      nameZh: zhName(zhMap, entry.name, entry.name),
      normalRate: entry.rate,
      rates: {
        impure: entry.rate * 0.5,
        normal: entry.rate,
        pure: entry.rate * 2,
      },
      verify: minerWikiOk ? "verified" : "pending",
    })),
};

const wikiAltCount = /total of 106 alternate recipes/i.test(wikiHardDrive) ? 106 : null;
const wikiMilestoneNames = [...wikiMilestones.matchAll(/\|name = ([^\n]+)/g)].map((match) => match[1].trim());

const coverage = {
  generatedAt: new Date().toISOString(),
  targetGameVersion: "1.2.5.3",
  extractedGameVersion: meta.gameVersion,
  extractedChangelist: meta.changelist,
  recipeMultiplier: 1,
  counts: {
    items: items.length,
    recipes: recipes.length,
    defaultRecipes: recipes.filter((recipe) => recipe.kind === "default").length,
    alternateRecipes: recipes.filter((recipe) => recipe.kind === "alternate").length,
    extractRecipes: recipes.filter((recipe) => recipe.kind === "extract").length,
    buildings: buildings.length,
    schematics: schematics.length,
    mamTrees: mam.length,
    pending: [...items, ...recipes, ...buildings, ...schematics].filter((row) => row.verify === "pending").length,
    conflict: [...items, ...recipes, ...buildings, ...schematics].filter((row) => row.verify === "conflict").length,
  },
  sources: {
    primary: "Albis0/ficsit_planner 公开数据，标注提取自 Satisfactory " + meta.gameVersion,
    crossCheck: ["Factoriolab Satisfactory 1.2", "旧站 JSON 152/291", "SatisfactoryTools data.json", "官方 Wiki"],
    chineseNames: "ficsit_planner names/zh-CN.json，来源于游戏简体中文",
    docsOptional: "游戏 CommunityResources/Docs 仅作为后续可选更新源，不是当前前置条件",
  },
  wikiChecks: {
    minerTableMatched: minerWikiOk,
    beltMk1: wikiBelts.includes("Mk.1 || 60"),
    beltMk2: wikiBelts.includes("Mk.2 || 120"),
    beltMk3: wikiBelts.includes("Mk.3 || 270"),
    hardDriveAlternateCount: wikiAltCount,
    mamPageLoaded: wikiMam.length > 0,
    milestoneNamesFound: wikiMilestoneNames.length,
  },
  missing: [
    {
      id: "ficsmas",
      status: "pending",
      detail: "当前公开 1.2 数据包未收录 FICSMAS 季节配方。图鉴保留季节分类，但不编造条目。",
    },
    {
      id: "game-docs",
      status: "optional",
      detail: "本机未安装游戏，未使用 Docs/zh-Hans.json。若以后提供 Docs，可再提高核对等级。",
    },
    {
      id: "satisfactorytools-version",
      status: tools ? "reference-only" : "missing",
      detail: "SatisfactoryTools 开源 data.json 仅作解析参考，不作为 1.2.5 的最终依据。",
    },
  ],
  pendingItems: items.filter((item) => item.verify !== "verified").map((item) => item.id),
  pendingRecipes: recipes.filter((recipe) => recipe.verify !== "verified").map((recipe) => ({
    id: recipe.id,
    nameZh: recipe.nameZh,
    verify: recipe.verify,
    notes: recipe.notes,
  })),
  conflictRecipes: recipes.filter((recipe) => recipe.verify === "conflict").map((recipe) => recipe.id),
  legacyOnlyItems: Object.values(legacy.items || {})
    .filter((item) => !itemByEn.get(slug(item.en)))
    .map((item) => item.en),
  notes: [
    "配方条数以当前公开 1.2 数据核实结果为准，不受旧站 152/291 限制。",
    "中文显示优先使用游戏简体名称；旧站译名和常用叫法保留为搜索别名。",
    "圣诞活动配方默认不参与自动选路；当前数据包尚未收录这些配方。",
  ],
};

const pack = {
  meta: {
    gameVersion: "1.2.5.3",
    dataExtractedFrom: meta.gameVersion,
    changelist: meta.changelist,
    builtAt: coverage.generatedAt,
    recipeMultiplier: 1,
    clockPercent: 100,
    sources: coverage.sources,
  },
  items,
  recipes,
  buildings,
  schematics,
  mam,
  unlockIndex,
  logistics: {
    belts: buildings.filter((building) => building.kind === "belt"),
    pipes: buildings.filter((building) => building.kind === "pipe"),
  },
  mining,
  coverage,
};

await mkdir(dataDir, { recursive: true });
await writeFile(join(dataDir, "game-data.json"), JSON.stringify(pack, null, 2));
await writeFile(join(dataDir, "coverage.json"), JSON.stringify(coverage, null, 2));
await writeFile(
  join(dataDir, "game-data.js"),
  `window.GAME_DATA = ${JSON.stringify(pack)};\n`,
);

console.log("已生成 data/game-data.js");
console.log(JSON.stringify(coverage.counts, null, 2));
if (coverage.counts.conflict) {
  console.warn(`有 ${coverage.counts.conflict} 条冲突记录，已标记为 conflict。`);
}
