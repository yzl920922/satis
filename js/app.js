(function () {
  const data = window.GAME_DATA;
  if (!data) {
    document.body.innerHTML = "<p style='padding:24px'>未找到本地数据文件 data/game-data.js。</p>";
    return;
  }

  const itemsById = Object.fromEntries(data.items.map((item) => [item.id, item]));
  const recipesById = Object.fromEntries(data.recipes.map((recipe) => [recipe.id, recipe]));
  const buildingsById = Object.fromEntries(data.buildings.map((building) => [building.id, building]));
  const producedBy = {};
  const consumedBy = {};

  for (const recipe of data.recipes) {
    for (const output of recipe.outputs) {
      (producedBy[output.itemId] ||= []).push(recipe);
    }
    for (const input of recipe.inputs) {
      (consumedBy[input.itemId] ||= []).push(recipe);
    }
  }

  const state = {
    tab: "design",
    query: "",
    filter: "all",
    selectedId: "Desc_IronScrew_C",
    history: [],
    unlocks: loadUnlocks(),
  };

  const searchInput = document.getElementById("search");
  const codexSearch = document.getElementById("codex-search");
  const itemList = document.getElementById("item-list");
  const detail = document.getElementById("detail");
  const metaLine = document.getElementById("meta-line");
  const itemCount = document.getElementById("item-count");
  const filterSelect = document.getElementById("item-filter-select");

  metaLine.textContent = `数据 ${data.meta.gameVersion} · 物料 ${data.items.length} · 配方 ${data.recipes.length}`;

  function loadUnlocks() {
    try {
      if (!localStorage.getItem("satis.unlocks.reset.20261230")) {
        localStorage.removeItem("satis.unlocks.v1");
        localStorage.setItem("satis.unlocks.reset.20261230", "1");
        return {};
      }
      return JSON.parse(localStorage.getItem("satis.unlocks.v1") || "{}");
    } catch {
      return {};
    }
  }

  function itemName(id) {
    return itemsById[id]?.nameZh || id;
  }

  function buildingName(id) {
    return buildingsById[id]?.nameZh || id;
  }

  function fmt(value) {
    if (value == null || Number.isNaN(value)) return "—";
    const number = Number(value);
    if (Math.abs(number - Math.round(number)) < 1e-9) return String(Math.round(number));
    return String(Math.round(number * 1000) / 1000);
  }

  function matches(text, query) {
    return String(text || "").toLowerCase().includes(query);
  }

  function iconItem(id, size) {
    return window.SatisIcons?.item(itemsById[id] || { id, nameZh: itemName(id) }, size) || "";
  }

  function iconBuilding(id, size) {
    return window.SatisIcons?.building(buildingsById[id] || { id, kind: "production" }, size) || "";
  }

  function searchHits(query) {
    if (!query) return [];
    const hits = [];
    for (const item of data.items) {
      if ([item.nameZh, item.nameEn, item.id, ...(item.aliases || [])].some((text) => matches(text, query))) {
        hits.push({ type: "item", id: item.id, title: item.nameZh, sub: item.nameEn });
      }
    }
    for (const recipe of data.recipes) {
      if ([recipe.nameZh, recipe.nameEn, recipe.id, ...(recipe.aliases || [])].some((text) => matches(text, query))) {
        hits.push({ type: "recipe", id: recipe.id, title: recipe.nameZh, sub: "配方" });
      }
    }
    for (const building of data.buildings) {
      if ([building.nameZh, building.nameEn, building.id, ...(building.aliases || [])].some((text) => matches(text, query))) {
        hits.push({
          type: "building",
          id: building.id,
          title: building.nameZh,
          sub: building.kind === "belt" || building.kind === "pipe" || building.kind === "miner" || building.kind === "extractor" ? "物流" : "设备",
        });
      }
    }
    return hits.slice(0, 80);
  }

  function visibleItems() {
    const query = state.query.trim().toLowerCase();
    return data.items.filter((item) => {
      if (state.filter === "raw" && !item.raw) return false;
      if (state.filter === "fluid" && item.form === "solid") return false;
      if (state.filter === "part" && (item.raw || item.form !== "solid")) return false;
      if (state.filter === "ammo" && item.category !== "ammo") return false;
      if (state.filter === "equipment" && item.category !== "equipment") return false;
      if (state.filter === "consumable" && item.category !== "consumable") return false;
      if (!query) return true;
      return [item.nameZh, item.nameEn, item.id, ...(item.aliases || [])].some((text) => matches(text, query));
    });
  }

  function linkItem(id) {
    return `<button class="linkish" data-open-item="${id}">${iconItem(id, 28)}<span>${itemName(id)}</span></button>`;
  }

  function eqNode(row, mode, kind) {
    const qty = fmt(mode === "batch" ? row.amount : row.perMin);
    return `
      <button class="eq-node" data-open-item="${row.itemId}">
        ${iconItem(row.itemId, 72)}
        <span class="${kind === "out" ? "qty-out" : "qty-in"}">${qty}</span>
        <span>${itemName(row.itemId)}</span>
      </button>
    `;
  }

  function recipeEquation(recipe, mode) {
    const outputs = (recipe.outputs || []).map((row) => eqNode(row, mode, "out")).join(`<span class="eq-op">+</span>`) || `<span class="muted">无</span>`;
    const inputs = (recipe.inputs || []).map((row) => eqNode(row, mode, "in")).join(`<span class="eq-op">+</span>`) || `<span class="muted">无</span>`;
    return `
      <div class="recipe-eq">
        ${outputs}
        <span class="eq-op">=</span>
        ${inputs}
      </div>
    `;
  }

  function preferredRecipe(itemId) {
    const sources = producedBy[itemId] || [];
    return sources.find((recipe) => recipe.kind === "default") || sources.find((recipe) => recipe.kind !== "alternate") || sources[0] || null;
  }

  function refreshMachineRow(row) {
    if (row.raw) return;
    const perMin = row.perMin || 1;
    row.theoretical = row.rate / perMin;
    row.machines = Math.max(1, Math.ceil(row.theoretical - 1e-9));
    row.utilization = row.machines ? row.theoretical / row.machines : 0;
  }

  function expandLine(itemId, rate, stack, bag) {
    if (stack.has(itemId)) return;
    const item = itemsById[itemId];
    const recipe = preferredRecipe(itemId);
    const existing = bag.map[itemId];
    if (!item || item.raw || !recipe) {
      if (existing) existing.rate += rate;
      else {
        const row = {
          itemId,
          rate,
          building: item?.raw ? "采矿机 / 抽取设备" : "外部供给",
          buildingId: "",
          recipeName: item?.raw ? "采集" : "原料",
          theoretical: 0,
          machines: 0,
          utilization: 0,
          raw: true,
        };
        bag.map[itemId] = row;
        bag.order.push(row);
      }
      return;
    }
    stack.add(itemId);
    const output = recipe.outputs.find((row) => row.itemId === itemId) || recipe.outputs[0];
    const perMin = output?.perMin || 1;
    if (existing) {
      existing.rate += rate;
      refreshMachineRow(existing);
    } else {
      const row = {
        itemId,
        rate,
        perMin,
        building: recipe.kind === "extract" ? "采矿机 / 抽取设备" : buildingName(recipe.buildingId),
        buildingId: recipe.buildingId,
        recipeName: recipe.nameZh,
        recipeId: recipe.id,
        theoretical: 0,
        machines: 0,
        utilization: 0,
        raw: false,
      };
      refreshMachineRow(row);
      bag.map[itemId] = row;
      bag.order.push(row);
    }
    const theoretical = rate / perMin;
    for (const input of recipe.inputs || []) {
      expandLine(input.itemId, input.perMin * theoretical, stack, bag);
    }
    stack.delete(itemId);
  }

  function lineTable(itemId, rate) {
    const bag = { map: {}, order: [] };
    expandLine(itemId, rate, new Set(), bag);
    const rows = bag.order;
    if (!rows.length) return "";
    return `
      <section class="card">
        <h2>产线明细</h2>
        <table>
          <thead>
            <tr>
              <th>生产物料</th>
              <th>应产量 / 分</th>
              <th>所用配方</th>
              <th>生产设备</th>
              <th>等效台数</th>
              <th>实际台数</th>
              <th>利用率</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((row) => {
              const pct = Math.round((row.utilization || 0) * 100);
              return `<tr>
                <td>${linkItem(row.itemId)}</td>
                <td class="num">${fmt(row.rate)}</td>
                <td>${row.recipeId ? `<button class="linkish" data-open-recipe="${row.recipeId}">${row.recipeName}</button>` : row.recipeName}</td>
                <td class="mat">${row.buildingId ? iconBuilding(row.buildingId, 24) : ""}${row.building}</td>
                <td class="num">${row.raw ? "—" : fmt(row.theoretical)}</td>
                <td class="num">${row.raw ? "—" : row.machines}</td>
                <td>
                  ${row.raw ? "<span class='muted'>—</span>" : `<div class="util"><span class="num">${pct}%</span><div class="util-track"><div class="util-fill" style="width:${Math.max(4, pct)}%"></div></div></div>`}
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </section>
    `;
  }

  function recipeRows(recipes) {
    if (!recipes.length) return "<p class='muted'>没有记录。</p>";
    return recipes.map((recipe) => `
      <article class="recipe-card">
        <header>
          <button class="linkish" data-open-recipe="${recipe.id}">${recipe.nameZh}</button>
          <span>
            ${recipe.kind === "alternate" ? "<span class='chip'>替代</span>" : ""}
            ${recipe.handcraft ? "<span class='chip'>可手工</span>" : ""}
            ${recipe.verify !== "verified" ? "<span class='chip warn'>待核实</span>" : ""}
          </span>
        </header>
        <p class="muted">${recipe.kind === "extract" ? "采矿机 / 抽取设备" : `${iconBuilding(recipe.buildingId, 28)} ${buildingName(recipe.buildingId)}`} · 周期 ${fmt(recipe.durationSec)} 秒</p>
        ${recipeEquation(recipe, "rate")}
        <p class="muted">投入 / 分：${recipe.inputs.map((row) => `${fmt(row.perMin)} ${linkItem(row.itemId)}`).join(" + ") || "—"}</p>
        <p>产出 / 分：${recipe.outputs.map((row) => `<span class="num">${fmt(row.perMin)}</span> ${linkItem(row.itemId)}`).join(" + ")}</p>
      </article>
    `).join("");
  }

  function categoryLabel(item) {
    return {
      part: "零件",
      resource: "资源",
      ammo: "弹药",
      equipment: "装备",
      consumable: "消耗品",
    }[item.category] || item.category || "物料";
  }

  function recipeHero(recipe, item) {
    const building = buildingsById[recipe.buildingId];
    const output = item
      ? recipe.outputs.find((row) => row.itemId === item.id) || recipe.outputs[0]
      : recipe.outputs[0];
    return `
      <section class="card">
        <div class="eq-mode">
          <span class="chip">${recipe.kind === "alternate" ? "替代配方" : recipe.kind === "extract" ? "采集" : "标准配方"}</span>
          ${recipe.handcraft ? "<span class='chip'>可手工</span>" : ""}
        </div>
        ${recipeEquation(recipe, "batch")}
        <div class="meta-row">
          <div>
            <div class="label">目标产量</div>
            <div class="num">${fmt(output?.perMin)} ${itemName(output?.itemId)}/分</div>
          </div>
          <div>
            <div class="label">生产设备</div>
            <div class="mat">${recipe.buildingId ? iconBuilding(recipe.buildingId, 24) : ""}${recipe.kind === "extract" ? "采矿机 / 抽取设备" : buildingName(recipe.buildingId)}</div>
          </div>
          <div>
            <div class="label">单机产出</div>
            <div class="num">${fmt(output?.perMin)} /分</div>
          </div>
          <div>
            <div class="label">所需设备</div>
            <div class="num">1 台</div>
          </div>
        </div>
        <p class="muted">周期 ${fmt(recipe.durationSec)} 秒 · 时钟 100%${building ? ` · 设备功率 ${fmt(building.powerMW)} MW` : ""}。点物料名称可继续查看上下游。</p>
      </section>
    `;
  }

  function renderItem(id) {
    const item = itemsById[id];
    if (!item) {
      detail.innerHTML = "<p class='empty'>没有找到这个物料。</p>";
      return;
    }
    const sources = producedBy[id] || [];
    const uses = consumedBy[id] || [];
    const primary = preferredRecipe(id);
    const best = primary?.outputs.find((row) => row.itemId === id);
    detail.innerHTML = `
      <div class="item-hero">
        <div class="hero-copy">
          ${iconItem(id, 56)}
          <div>
            <h1>${item.nameZh}</h1>
            <p class="muted">${item.nameEn}</p>
            <div class="chips">
              <span class="chip">${categoryLabel(item)}</span>
              <span class="chip">${item.form === "solid" ? "固体" : "流体"}</span>
              ${item.raw ? "<span class='chip'>原始资源</span>" : ""}
              ${item.verify !== "verified" ? "<span class='chip warn'>待核实</span>" : "<span class='chip ok'>已核对</span>"}
            </div>
          </div>
        </div>
        <div class="hero-actions">
          <button class="primary" data-add-line="${id}">加入产线</button>
        </div>
      </div>
      ${primary ? recipeHero(primary, item) : `<section class="card"><p class="muted">${item.raw ? "这是原始资源，通常由采矿或抽取设备直接获得。" : "没有记录到生产配方。"}</p></section>`}
      ${best ? lineTable(id, best.perMin) : (item.raw ? lineTable(id, 60) : "")}
      <div class="kpi-grid">
        <div class="kpi"><div class="label">来源配方</div><div class="value num lg">${sources.length}</div></div>
        <div class="kpi"><div class="label">下游用途</div><div class="value num lg">${uses.length}</div></div>
        <div class="kpi"><div class="label">代表单机产出</div><div class="value num lg">${best ? fmt(best.perMin) : "—"}</div></div>
        <div class="kpi"><div class="label">形态</div><div class="value">${item.form === "solid" ? "固体件" : item.form === "gas" ? "气体" : "液体"}</div></div>
      </div>
      <section class="card">
        <h2>从哪里来</h2>
        ${recipeRows(sources)}
      </section>
      <section class="card">
        <h2>用到哪里</h2>
        ${recipeRows(uses)}
      </section>
    `;
  }

  function renderRecipe(id) {
    const recipe = recipesById[id];
    if (!recipe) return;
    const building = buildingsById[recipe.buildingId];
    const outputId = recipe.outputs[0]?.itemId;
    detail.innerHTML = `
      <p><button class="linkish" data-back="1">返回</button></p>
      <div class="item-hero">
        <div class="hero-copy">
          ${iconBuilding(recipe.buildingId, 56)}
          <div>
            <h1>${recipe.nameZh}</h1>
            <p class="muted">${recipe.nameEn}</p>
            <div class="chips">
              <span class="chip">${recipe.kind === "alternate" ? "替代配方" : recipe.kind === "extract" ? "采集" : "默认配方"}</span>
              ${recipe.handcraft ? "<span class='chip'>可手工</span>" : ""}
              ${recipe.verify !== "verified" ? "<span class='chip warn'>待核实</span>" : "<span class='chip ok'>已核对</span>"}
            </div>
          </div>
        </div>
        ${outputId ? `<div class="hero-actions"><button class="primary" data-add-line="${outputId}">加入产线</button></div>` : ""}
      </div>
      ${recipeHero(recipe)}
      ${outputId ? lineTable(outputId, recipe.outputs[0].perMin) : ""}
      <section class="card">
        <h2>一台满速 / 分钟</h2>
        ${recipeEquation(recipe, "rate")}
        ${building ? `<p class="muted">设备功率 ${fmt(building.powerMW)} MW。超频与产能核心首版不做。</p>` : ""}
        ${recipe.notes?.length ? `<p class="muted">${recipe.notes.join(" ")}</p>` : ""}
      </section>
    `;
  }

  const GROUP_ORDER = ["基础资源", "基础制造", "铜材与动力", "钢材", "石油化工", "铝材", "电子元件", "核能", "流体", "弹药", "装备", "消耗品", "节日", "其他"];

  function libraryGroup(item) {
    const name = `${item.nameZh} ${item.nameEn} ${item.id}`;
    if (item.raw) return "基础资源";
    if (item.form !== "solid") return "流体";
    if (item.category === "ammo") return "弹药";
    if (item.category === "equipment") return "装备";
    if (item.category === "consumable") return "消耗品";
    if (/Copper|铜/.test(name)) return "铜材与动力";
    if (/Steel|钢/.test(name)) return "钢材";
    if (/Plastic|Rubber|Circuit|塑料|橡胶|燃油|燃料|石油|Heavy Oil|Polymer/.test(name) && !/铜/.test(name)) return "石油化工";
    if (/Alumin|铝/.test(name)) return "铝材";
    if (/Computer|Processor|Oscillator|计算机|处理器|振荡器|超级计算机/.test(name)) return "电子元件";
    if (/Nuclear|Uranium|Plutonium|Ficsonium|铀|钚|核|镄/.test(name)) return "核能";
    if (/Xmas|Ficsmas|Candy|Gift|Snow|圣诞|礼物|雪/.test(name)) return "节日";
    if (item.category === "part") return "基础制造";
    return "其他";
  }

  function renderList() {
    const query = state.query.trim().toLowerCase();
    if (query) {
      const hits = searchHits(query);
      if (itemCount) itemCount.textContent = `${hits.length} 条结果`;
      itemList.innerHTML = hits.map((hit) => `
        <button data-hit-type="${hit.type}" data-hit-id="${hit.id}">
          ${hit.type === "item" ? iconItem(hit.id, 28) : hit.type === "building" ? iconBuilding(hit.id, 28) : "<span class='ico' style='width:28px;height:28px'></span>"}
          <span>${hit.title}<small>${hit.sub}</small></span>
        </button>
      `).join("") || "<p class='empty' style='padding:12px'>没有匹配结果。</p>";
      return;
    }
    const items = visibleItems();
    if (itemCount) itemCount.textContent = `${items.length} 种物料`;
    const groups = {};
    for (const item of items) {
      const group = libraryGroup(item);
      (groups[group] ||= []).push(item);
    }
    itemList.innerHTML = GROUP_ORDER.filter((group) => groups[group]?.length).map((group) => `
      <div class="group-label">${group}</div>
      ${groups[group].map((item) => `
        <button data-open-item="${item.id}" class="${item.id === state.selectedId ? "active" : ""}">
          ${iconItem(item.id, 28)}
          <span>${item.nameZh}</span>
        </button>
      `).join("")}
    `).join("");
  }

  function recipeTable(recipes) {
    if (!recipes.length) return "<p class='muted'>没有记录。</p>";
    return `<table>
      <thead><tr><th>配方</th><th>设备</th><th>投入 / 分</th><th>产出 / 分</th><th>周期</th></tr></thead>
      <tbody>
        ${recipes.map((recipe) => `<tr>
          <td><button class="linkish" data-open-recipe="${recipe.id}">${recipe.nameZh}</button>
            ${recipe.kind === "alternate" ? "<span class='chip'>替代</span>" : ""}
            ${recipe.handcraft ? "<span class='chip'>可手工</span>" : ""}
            ${recipe.verify !== "verified" ? "<span class='chip warn'>待核实</span>" : ""}
          </td>
          <td>${recipe.kind === "extract" ? "采矿机 / 抽取设备" : buildingName(recipe.buildingId)}</td>
          <td>${recipe.inputs.map((row) => `${fmt(row.perMin)} ${linkItem(row.itemId)}`).join("<br>") || "—"}</td>
          <td>${recipe.outputs.map((row) => `<span class="num">${fmt(row.perMin)}</span> ${linkItem(row.itemId)}`).join("<br>")}</td>
          <td>${fmt(recipe.durationSec)} 秒</td>
        </tr>`).join("")}
      </tbody>
    </table>`;
  }

  function renderBuildings() {
    const view = document.getElementById("view-buildings");
    const production = data.buildings.filter((building) => building.kind === "production");
    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1>生产设备</h1>
          <p class="muted">每台设备的功率和可执行配方。不同配方速度不同，不能看成固定设备速度。</p>
        </div>
      </div>
    ` + production.map((building) => {
      const recipes = data.recipes.filter((recipe) => recipe.buildingId === building.id);
      return `<section class="card machine-card">
        ${iconBuilding(building.id, 64)}
        <div>
          <h2>${building.nameZh}</h2>
          <p class="muted">${building.nameEn} · ${fmt(building.powerMW)} MW · 默认时钟 100%。不同配方速度不同，不能看成固定设备速度。</p>
          ${recipeTable(recipes)}
        </div>
      </section>`;
    }).join("");
  }

  function barRows(rows, max, unit) {
    return rows.map((row) => `
      <div class="bar-row"${row.anchor ? ` id="${row.anchor}"` : ""}>
        <div class="mat">${row.icon || ""}${row.name}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.max(6, (row.value / max) * 100)}%"></div></div>
        <div class="num">${row.value} ${unit}</div>
      </div>
    `).join("");
  }

  function renderLogistics() {
    const view = document.getElementById("view-logistics");
    const beltMax = Math.max(...data.logistics.belts.map((belt) => belt.throughputPerMin));
    const pipeMax = Math.max(...data.logistics.pipes.map((pipe) => pipe.throughputPerMin));
    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1>物流与采集</h1>
          <p class="muted">按等级对比传送带、管道运力，以及采矿机在不同矿脉纯度下的产量。</p>
        </div>
      </div>
      <section class="card">
        <h2>传送带运力对比</h2>
        ${barRows(data.logistics.belts.map((belt) => ({
          name: belt.nameZh,
          value: belt.throughputPerMin,
          icon: iconBuilding(belt.id, 36),
          anchor: `logistics-${belt.id}`,
        })), beltMax, "件/分钟")}
        <table>
          <thead><tr><th>等级</th><th>运力</th><th>核对</th></tr></thead>
          <tbody>
            ${data.logistics.belts.map((belt) => `<tr id="logistics-table-${belt.id}">
              <td class="mat">${iconBuilding(belt.id, 24)}${belt.nameZh}</td>
              <td class="num">${belt.throughputPerMin} 件/分钟</td>
              <td>${belt.verify === "verified" ? "已与 Wiki 核对" : "待核实"}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </section>
      <section class="card">
        <h2>管道运力对比</h2>
        ${barRows(data.logistics.pipes.map((pipe) => ({
          name: pipe.nameZh,
          value: pipe.throughputPerMin,
          icon: iconBuilding(pipe.id, 36),
        })), pipeMax, "立方米/分钟")}
        <table>
          <thead><tr><th>等级</th><th>运力</th></tr></thead>
          <tbody>
            ${data.logistics.pipes.map((pipe) => `<tr><td class="mat">${iconBuilding(pipe.id, 24)}${pipe.nameZh}</td><td class="num">${pipe.throughputPerMin} 立方米/分钟</td></tr>`).join("")}
          </tbody>
        </table>
      </section>
      <section class="card">
        <h2>采矿机，100% 时钟</h2>
        <table>
          <thead><tr><th>设备</th><th>贫瘠</th><th>普通</th><th>纯净</th></tr></thead>
          <tbody>
            ${data.mining.miners.map((miner) => `<tr id="logistics-${miner.id}">
              <td class="mat">${iconBuilding(miner.id, 24)}${miner.nameZh}</td>
              <td class="num">${miner.rates.impure}</td>
              <td class="num">${miner.rates.normal}</td>
              <td class="num">${miner.rates.pure}</td>
            </tr>`).join("")}
          </tbody>
        </table>
        <p class="muted">实际送出量还要再看出矿口传送带上限。出口后再分带，不能消除原来的出口瓶颈。</p>
      </section>
    `;
  }

  function renderUnlocks() {
    window.SatisUnlocks?.render();
  }

  function renderCoverage() {
    const coverage = data.coverage;
    const view = document.getElementById("view-coverage");
    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1>数据说明</h1>
          <p class="muted">本地数据包的版本、覆盖范围和待核实项。未核实内容不会被编造补全。</p>
        </div>
      </div>
      <section class="card">
        <h2>数据覆盖</h2>
        <p>目标游戏版本 ${coverage.targetGameVersion}，当前公开提取版本 ${coverage.extractedGameVersion}，默认配方倍率 ${coverage.recipeMultiplier}。</p>
        <div class="stat-grid">
          <div class="stat-card"><span class="label muted">物料</span><span class="num lg">${coverage.counts.items}</span></div>
          <div class="stat-card"><span class="label muted">配方</span><span class="num lg">${coverage.counts.recipes}</span></div>
          <div class="stat-card"><span class="label muted">替代配方</span><span class="num lg">${coverage.counts.alternateRecipes}</span></div>
          <div class="stat-card"><span class="label muted">科技</span><span class="num lg">${coverage.counts.schematics}</span></div>
        </div>
        <p>待核实 ${coverage.counts.pending}，冲突 ${coverage.counts.conflict}。未核实项不会被编造补全。</p>
      </section>
      <section class="card">
        <h2>来源</h2>
        <p>${coverage.sources.primary}</p>
        <p>交叉核对：${coverage.sources.crossCheck.join("、")}</p>
        <p>中文名：${coverage.sources.chineseNames}</p>
      </section>
      <section class="card">
        <h2>缺失与待核实</h2>
        ${coverage.missing.map((row) => `<p><strong>${row.id}</strong> · ${row.status}<br><span class="muted">${row.detail}</span></p>`).join("")}
        ${coverage.pendingRecipes.map((row) => `<p>${row.nameZh} · ${row.verify}<br><span class="muted">${(row.notes || []).join(" ")}</span></p>`).join("")}
      </section>
    `;
  }

  function setTab(tab, options = {}) {
    if (state.tab !== tab && !options.keepQuery) {
      state.query = "";
      searchInput.value = "";
      if (codexSearch) codexSearch.value = "";
    }
    state.tab = tab;
    document.querySelectorAll(".tabs button").forEach((button) => {
      const key = button.dataset.tab;
      button.classList.toggle("active", key === tab || (key === "buildings" && tab === "logistics"));
    });
    document.querySelectorAll("#equip-switch button").forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
    if (tab === "buildings" || tab === "logistics") {
      document.getElementById("view-equipment").classList.add("active");
      document.getElementById(`view-${tab}`).classList.add("active");
      renderBuildings();
      renderLogistics();
    } else {
      document.getElementById(`view-${tab}`).classList.add("active");
    }
    if (tab === "design") window.SatisDesign?.render();
    if (tab === "unlocks") {
      window.SatisUnlocks?.setQuery(state.query);
      renderUnlocks();
    }
    if (tab === "coverage") renderCoverage();
    if (tab === "codex") {
      renderList();
    }
  }

  function openItem(id) {
    if (state.selectedId && state.selectedId !== id) state.history.push(state.selectedId);
    state.selectedId = id;
    setTab("codex");
    renderList();
    renderItem(id);
  }

  function applyQuery(value) {
    state.query = value;
    searchInput.value = value;
    if (codexSearch) codexSearch.value = value;
    if (state.tab === "unlocks") {
      window.SatisUnlocks?.setQuery(state.query);
      return;
    }
    if (state.tab !== "codex") setTab("codex", { keepQuery: true });
    else renderList();
  }

  document.getElementById("tabs").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-tab]");
    if (button) setTab(button.dataset.tab);
  });
  document.getElementById("equip-switch").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-tab]");
    if (button) setTab(button.dataset.tab);
  });

  if (filterSelect) {
    filterSelect.value = state.filter;
    filterSelect.addEventListener("change", () => {
      state.filter = filterSelect.value;
      renderList();
    });
  }

  searchInput.addEventListener("input", () => applyQuery(searchInput.value));
  if (codexSearch) {
    codexSearch.addEventListener("input", () => applyQuery(codexSearch.value));
  }

  document.body.addEventListener("click", (event) => {
    const addLine = event.target.closest("[data-add-line]");
    if (addLine) {
      window.SatisDesign?.setTarget(addLine.dataset.addLine);
      setTab("design");
      return;
    }
    const itemBtn = event.target.closest("[data-open-item]");
    if (itemBtn) {
      openItem(itemBtn.dataset.openItem);
      return;
    }
    const recipeBtn = event.target.closest("[data-open-recipe]");
    if (recipeBtn) {
      setTab("codex");
      renderRecipe(recipeBtn.dataset.openRecipe);
      return;
    }
    const hitBtn = event.target.closest("[data-hit-type]");
    if (hitBtn) {
      if (hitBtn.dataset.hitType === "item") openItem(hitBtn.dataset.hitId);
      if (hitBtn.dataset.hitType === "recipe") {
        setTab("codex");
        renderRecipe(hitBtn.dataset.hitId);
      }
      if (hitBtn.dataset.hitType === "building") {
        const building = buildingsById[hitBtn.dataset.hitId];
        if (building && (building.kind === "belt" || building.kind === "pipe" || building.kind === "miner" || building.kind === "extractor")) {
          setTab("logistics");
          document.getElementById(`logistics-${building.id}`)?.scrollIntoView({ block: "center" });
        } else {
          setTab("buildings");
        }
      }
      return;
    }
    if (event.target.closest("[data-back]")) {
      renderItem(state.selectedId);
    }
  });

  renderList();
  renderItem(state.selectedId);
})();
