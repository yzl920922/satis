import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const port = 9223;
const profile = await mkdtemp(join(tmpdir(), "satis-edge-"));
const child = spawn(edge, [
  "--headless=new",
  "--disable-gpu",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  "about:blank",
], { stdio: "ignore" });

async function waitForCdp() {
  for (let i = 0; i < 30; i += 1) {
    try {
      const tabs = await fetch(`http://127.0.0.1:${port}/json`).then((res) => res.json());
      const page = tabs.find((tab) => tab.type === "page") || tabs[0];
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // retry
    }
    await sleep(200);
  }
  throw new Error("无法连接无头浏览器");
}

const ws = new WebSocket(await waitForCdp());
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let nextId = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) pending.get(message.id)(message);
};

function send(method, params = {}) {
  const id = ++nextId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}

async function evaluate(expression) {
  const response = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (response.result?.exceptionDetails) {
    const detail = response.result.exceptionDetails;
    throw new Error(detail.exception?.description || detail.text || "页面脚本执行失败");
  }
  return response.result.result.value;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function documentMamHasNode(text) {
  return text.includes("钦金锭") || text.includes("急速电线") || text.includes("Caterium");
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:8765/" });
  await sleep(1200);
  const ready = await evaluate("Boolean(window.GAME_DATA && window.SatisSolver && document.getElementById('solve-btn'))");
  assert(ready, "页面脚本未完成加载");

  const home = await evaluate("document.querySelector('.tabs button.active')?.textContent");
  assert(home === "设计产线", "首页应打开设计产线");

  await evaluate("document.querySelector('[data-preset=castScrews50]').click()");
  await sleep(150);
  const t02 = await evaluate("document.getElementById('solve-result').innerText");
  assert(t02.includes("生产设备 1 台"), `T02 页面结果异常：${t02}`);
  assert(t02.includes("铸铁螺丝"), "T02 应使用铸铁螺丝");

  await evaluate("document.querySelector('[data-preset=workshop240]').click()");
  await sleep(150);
  const t03 = await evaluate("document.getElementById('solve-result').innerText");
  assert(t03.includes("生产设备 27 台"), `T03 页面结果异常：${t03}`);
  assert(t03.includes("32 台"), "T03 应给出 32 台备选");

  await evaluate("document.querySelector('[data-tab=codex]').click()");
  await evaluate("(() => { const input=document.getElementById('search'); input.value='二级传送带'; input.dispatchEvent(new Event('input')); })()");
  const beltHit = await evaluate("document.getElementById('item-list').innerText");
  assert(beltHit.includes("2级传送带"), "应能搜到二级传送带");
  await evaluate("document.querySelector('[data-hit-type=building]').click()");
  await sleep(100);
  const logisticsActive = await evaluate("document.getElementById('view-logistics').classList.contains('active')");
  const beltRow = await evaluate("document.getElementById('logistics-Build_ConveyorBeltMk2_C')?.innerText || ''");
  assert(logisticsActive, "点击传送带应进入物流速度页");
  assert(beltRow.includes("120"), "2级传送带应显示 120 件/分钟");

  await evaluate("document.querySelector('[data-tab=codex]').click()");
  await evaluate("(() => { const input=document.getElementById('search'); input.value='钦金'; input.dispatchEvent(new Event('input')); })()");
  const caterium = await evaluate("document.getElementById('item-list').innerText");
  assert(caterium.includes("钦金"), "搜索钦金应有结果");

  await evaluate("(() => { const input=document.getElementById('search'); input.value=''; input.dispatchEvent(new Event('input')); })()");
  await evaluate("document.querySelector('[data-tab=unlocks]').click()");
  await sleep(150);
  const milestoneText = await evaluate("document.getElementById('view-unlocks').innerText");
  assert(milestoneText.includes("零件组装"), "里程碑页应显示零件组装");
  assert(milestoneText.includes("装配站"), "零件组装应写出解锁的装配站");
  assert(milestoneText.includes("转子"), "零件组装应写出解锁的转子配方");

  await evaluate("document.querySelector('[data-unlock-section=mam]').click()");
  await sleep(100);
  const mamText = await evaluate("document.getElementById('view-unlocks').innerText");
  assert(mamText.includes("钦金 研究树") || mamText.includes("钦金研究树") || mamText.includes("研究树"), "分子分析机应显示研究树");
  assert(documentMamHasNode(mamText), "钦金研究树应显示钦金锭或急速电线");

  await evaluate("document.querySelector('[data-unlock-section=alternate]').click()");
  await sleep(100);
  const altText = await evaluate("document.getElementById('view-unlocks').innerText");
  assert(altText.includes("铸铁螺丝"), "硬盘页应显示铸铁螺丝");
  assert(altText.includes("12.5") && altText.includes("50"), "铸铁螺丝应写出单机投入产出");
  assert(!altText.includes("勾选当前列出的替代配方"), "硬盘页不应再提供全选按钮");
  assert(altText.indexOf("铸铁螺丝") < altText.indexOf("粘合铁板"), "铸铁螺丝应按发展顺序排在石油阶段配方前面");
  const cleared = await evaluate("Object.values(JSON.parse(localStorage.getItem('satis.unlocks.v1') || '{}')).filter(Boolean).length === 0");
  assert(cleared, "打开页面后误保存的勾选应被清空");

  await evaluate("document.querySelector('[data-unlock-section=shop]').click()");
  await sleep(100);
  const shopText = await evaluate("document.getElementById('view-unlocks').innerText");
  assert(shopText.includes("电子元器件"), "商店分类应显示中文：电子元器件");
  assert(shopText.includes("标准部件"), "商店分类应显示中文：标准部件");
  assert(!shopText.includes("Standard Parts") && !shopText.includes("Electronics"), "商店分类不应再显示英文");

  await evaluate("document.querySelector('[data-unlock-section=milestone]').click()");
  await sleep(100);
  await evaluate("document.querySelector('[data-unlock=\"Schematic_2-1_C\"]').click()");
  await sleep(100);
  const saved = await evaluate("JSON.parse(localStorage.getItem('satis.unlocks.v1') || '{}')['Schematic_2-1_C'] === true");
  assert(saved, "勾选里程碑后应写入本地进度");

  console.log("页面交互抽查通过");
} finally {
  ws.close();
  child.kill();
}
