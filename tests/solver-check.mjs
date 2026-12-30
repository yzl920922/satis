import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(await readFile(join(root, "data", "game-data.json"), "utf8"));
const sandbox = { console, globalThis: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(await readFile(join(root, "js", "solver.js"), "utf8"), sandbox);

const solver = sandbox.SatisSolver.createSolver(data);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function material(result, itemId) {
  return result.materials.find((row) => row.itemId === itemId);
}

function machines(result, recipeId) {
  return result.steps.filter((step) => step.recipeId === recipeId).reduce((sum, step) => sum + step.machines, 0);
}

const t02 = solver.solve(solver.PRESETS.castScrews50);
assert(t02.ok, "T02 应能完成 50 铸造螺丝");
assert(machines(t02, "Recipe_Alternate_Screw_C") === 1, "T02 应只需 1 台构筑站");
assert(Math.abs((material(t02, "Desc_IronIngot_C")?.supply || 0) - 12.5) < 1e-6, "T02 应消耗 12.5 铁锭");
assert(!t02.steps.some((step) => step.recipeId === "Recipe_IronRod_C"), "T02 不应生产铁棒");

const t03 = solver.solve(solver.PRESETS.workshop240);
assert(t03.ok, "T03 240 车间应达产");
assert(t03.machineTotal === 27, `T03 应为 27 台，实际 ${t03.machineTotal}`);
assert(Math.abs((material(t03, "Desc_OreIron_C")?.supply || 0) - (material(t03, "Desc_OreIron_C")?.leftover || 0) - 237) < 1e-6, "T03 铁矿消耗应为 237");
assert(machines(t03, "Recipe_Alternate_Screw_C") === 6, "T03 铸造螺丝应为 6 台");

const t04 = solver.solve({
  ...solver.PRESETS.workshop240,
  unlocks: {
    ...solver.PRESETS.workshop240.unlocks,
    Schematic_Alternate_Screw_C: false,
  },
});
assert(t04.ok, "T04 普通螺丝路线应达产");
assert(t04.machineTotal === 32, `T04 应为 32 台，实际 ${t04.machineTotal}`);
assert(machines(t04, "Recipe_Screw_C") === 7, "T04 螺丝机应为 7 台");
assert(machines(t04, "Recipe_IronRod_C") === 7, "T04 铁棒机应为 7 台");

const t13 = solver.solve(solver.PRESETS.workshop240);
assert(t13.machineTotal === 27, "T13 勾选铸造螺丝后应推荐 27 台");
assert((t13.alternatives || []).some((row) => row.machineTotal === 32), "T13 应给出 32 台备选");

const t14 = solver.solve({
  mode: "net",
  useUnlocks: true,
  unlocks: solver.PRESETS.castScrews50.unlocks,
  supplies: [{ itemId: "Desc_IronRod_C", perMin: 10 }],
  targets: [{ itemId: "Desc_IronScrew_C", perMin: 40 }],
});
assert(t14.ok, "T14 应使用普通螺丝");
assert(machines(t14, "Recipe_Screw_C") === 1, "T14 应建 1 台普通螺丝机");
assert(!t14.steps.some((step) => step.recipeId === "Recipe_Alternate_Screw_C"), "T14 不应改用铸造螺丝");

const t16 = solver.solve({
  mode: "net",
  useUnlocks: true,
  unlocks: solver.PRESETS.castScrews50.unlocks,
  supplies: [
    { itemId: "Desc_IronRod_C", perMin: 30 },
    { itemId: "Desc_IronIngot_C", perMin: 12.5 },
  ],
  targets: [{ itemId: "Desc_IronScrew_C", perMin: 170 }],
});
assert(t16.ok, "T16 应允许两种螺丝配方同时生产");
assert(t16.machineTotal === 4, `T16 应为 4 台，实际 ${t16.machineTotal}`);
assert(machines(t16, "Recipe_Screw_C") === 3, "T16 普通螺丝应为 3 台");
assert(machines(t16, "Recipe_Alternate_Screw_C") === 1, "T16 铸造螺丝应为 1 台");

console.log("求解抽查通过");
