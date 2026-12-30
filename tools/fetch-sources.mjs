/**
 * 采集公开数据源到 tools/cache。
 * 运行时网页不访问这些地址；仅在更新游戏版本时重新执行。
 *
 *   node tools/fetch-sources.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = join(root, "tools", "cache");

const sources = [
  {
    file: "factoriolab-data.json",
    url: "https://raw.githubusercontent.com/factoriolab/factoriolab/main/public/data/sfy/data.json",
    note: "Factoriolab Satisfactory 配方与设备",
  },
  {
    file: "factoriolab-zh.json",
    url: "https://raw.githubusercontent.com/factoriolab/factoriolab/main/public/data/sfy/i18n/zh.json",
    note: "Factoriolab 中文译名，仅作别名对照",
  },
  {
    file: "ficsit-gamedata.json",
    url: "https://raw.githubusercontent.com/Albis0/ficsit_planner/main/src/data/gamedata.json",
    note: "GitHub 公开 1.2 游戏数据：物料、配方、建筑、电力",
  },
  {
    file: "ficsit-meta.json",
    url: "https://raw.githubusercontent.com/Albis0/ficsit_planner/main/src/data/meta.json",
    note: "上述数据对应的游戏版本",
  },
  {
    file: "ficsit-codex.json",
    url: "https://raw.githubusercontent.com/Albis0/ficsit_planner/main/src/data/codex.json",
    note: "科技、手工配方、解锁关系",
  },
  {
    file: "ficsit-milestones.json",
    url: "https://raw.githubusercontent.com/Albis0/ficsit_planner/main/src/data/milestones.json",
    note: "里程碑摘要",
  },
  {
    file: "ficsit-mam.json",
    url: "https://raw.githubusercontent.com/Albis0/ficsit_planner/main/src/data/mam.json",
    note: "分子分析机研究树",
  },
  {
    file: "ficsit-zh-CN.json",
    url: "https://raw.githubusercontent.com/Albis0/ficsit_planner/main/src/data/names/zh-CN.json",
    note: "游戏简体中文名称",
  },
  {
    file: "satisfactorytools-data.json",
    url: "https://raw.githubusercontent.com/greeny/SatisfactoryTools/dev/data/data.json",
    note: "SatisfactoryTools 解析参考，版本可能落后，只作交叉核对",
  },
  {
    file: "wiki-milestones.json",
    url: "https://satisfactory.wiki.gg/api.php?action=parse&page=Milestones&prop=wikitext&format=json",
    note: "官方 Wiki 里程碑",
  },
  {
    file: "wiki-harddrive.json",
    url: "https://satisfactory.wiki.gg/api.php?action=parse&page=Hard_Drive&prop=wikitext&format=json",
    note: "官方 Wiki 替代配方说明",
  },
  {
    file: "wiki-mam.json",
    url: "https://satisfactory.wiki.gg/api.php?action=parse&page=MAM&prop=wikitext&format=json",
    note: "官方 Wiki 分子分析机",
  },
  {
    file: "wiki-recipes.json",
    url: "https://satisfactory.wiki.gg/api.php?action=parse&page=Recipes&prop=wikitext&format=json",
    note: "官方 Wiki 配方页",
  },
  {
    file: "wiki-miner.json",
    url: "https://satisfactory.wiki.gg/api.php?action=parse&page=Miner&prop=wikitext&format=json",
    note: "官方 Wiki 采矿机速度",
  },
  {
    file: "wiki-belts.json",
    url: "https://satisfactory.wiki.gg/api.php?action=parse&page=Conveyor_Belts&prop=wikitext&format=json",
    note: "官方 Wiki 传送带速度",
  },
];

async function download(source) {
  const response = await fetch(source.url, {
    headers: {
      "User-Agent": "satis-codex-data-builder/1.0 (local offline planner)",
      Accept: "application/json,text/plain,*/*",
    },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  await writeFile(join(cacheDir, source.file), text);
  return Buffer.byteLength(text);
}

await mkdir(cacheDir, { recursive: true });

const report = [];
for (const source of sources) {
  try {
    const size = await download(source);
    report.push({ ...source, ok: true, size });
    console.log(`OK  ${source.file}  ${size} bytes`);
  } catch (error) {
    report.push({ ...source, ok: false, error: String(error.message || error) });
    console.error(`FAIL ${source.file}  ${error.message || error}`);
  }
}

await writeFile(
  join(cacheDir, "fetch-report.json"),
  JSON.stringify({ fetchedAt: new Date().toISOString(), report }, null, 2),
);

const failed = report.filter((item) => !item.ok);
if (failed.length) {
  console.error(`完成，但有 ${failed.length} 个源下载失败。可保留上次缓存后继续 build-data。`);
  process.exitCode = 1;
} else {
  console.log("全部数据源已写入 tools/cache");
}
