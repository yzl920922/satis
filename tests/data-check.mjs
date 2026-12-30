import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pack = JSON.parse(await readFile(join(root, "data", "game-data.json"), "utf8"));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const screw = pack.recipes.find((recipe) => recipe.id === "Recipe_Screw_C");
const cast = pack.recipes.find((recipe) => recipe.id === "Recipe_Alternate_Screw_C");
const rip = pack.recipes.find((recipe) => recipe.id === "Recipe_IronPlateReinforced_C");
const belt2 = pack.logistics.belts.find((belt) => belt.throughputPerMin === 120);
const miner2 = pack.mining.miners.find((miner) => miner.id === "Build_MinerMk2_C");
const caterium = pack.items.find((item) => item.id === "Desc_OreGold_C");

assert(screw.outputs[0].perMin === 40, "普通螺丝应为 40/分");
assert(cast.outputs[0].perMin === 50, "铸铁螺丝应为 50/分");
assert(cast.aliases.includes("铸造螺丝"), "铸造螺丝应能作为别名搜到");
assert(rip.outputs[0].perMin === 5, "强化铁板应为 5/分");
assert(belt2, "应有 120 件/分传送带");
assert(miner2.rates.pure === 240, "2级采矿机纯矿应为 240/分");
assert(caterium.aliases.includes("卡特里姆矿石"), "钦金应保留卡特里姆别名");
assert(pack.coverage.wikiChecks.beltMk2 === true, "2级传送带应通过 Wiki 核对");

console.log("数据抽查通过");
