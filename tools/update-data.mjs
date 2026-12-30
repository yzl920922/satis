/**
 * 一键更新本地静态数据：先采集公开源，再生成 data/game-data.js。
 *
 *   node tools/update-data.mjs
 */
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const toolsDir = dirname(fileURLToPath(import.meta.url));

function run(script) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(toolsDir, script)], {
      stdio: "inherit",
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${script} 退出码 ${code}`));
    });
  });
}

try {
  await run("fetch-sources.mjs");
} catch (error) {
  console.warn(String(error.message || error));
  console.warn("采集未全部成功，将尽量使用 tools/cache 里已有文件继续生成。");
}

await run("build-data.mjs");
