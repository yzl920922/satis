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
  const itemList = document.getElementById("item-list");
  const detail = document.getElementById("detail");
  const metaLine = document.getElementById("meta-line");

  metaLine.textContent = `数据版本 ${data.meta.gameVersion} · 提取自 ${data.meta.dataExtractedFrom} · 物料 ${data.items.length} · 配方 ${data.recipes.length}`;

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

  function saveUnlocks() {
    localStorage.setItem("satis.unlocks.v1", JSON.stringify(state.unlocks));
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
          sub: building.kind === "belt" || building.kind === "pipe" || building.kind === "miner" ? "物流" : "设备",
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
      if (!query) return true;
      return [item.nameZh, item.nameEn, item.id, ...(item.aliases || [])].some((text) => matches(text, query));
    });
  }

  function linkItem(id) {
    return `<button class="linkish" data-open-item="${id}">${itemName(id)}</button>`;
  }

  function recipeRows(recipes) {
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
          <td>${recipe.outputs.map((row) => `${fmt(row.perMin)} ${linkItem(row.itemId)}`).join("<br>")}</td>
          <td>${fmt(recipe.durationSec)} 秒</td>
        </tr>`).join("")}
      </tbody>
    </table>`;
  }

  function renderItem(id) {
    const item = itemsById[id];
    if (!item) {
      detail.innerHTML = "<p class='empty'>没有找到这个物料。</p>";
      return;
    }
    const sources = producedBy[id] || [];
    const uses = consumedBy[id] || [];
    detail.innerHTML = `
      <div class="chips">
        <span class="chip">${item.category || "物料"}</span>
        <span class="chip">${item.form === "solid" ? "固体" : "流体"}</span>
        ${item.raw ? "<span class='chip'>原始资源</span>" : ""}
        ${item.verify !== "verified" ? "<span class='chip warn'>待核实</span>" : "<span class='chip ok'>已核对</span>"}
      </div>
      <h1>${item.nameZh}</h1>
      <p class="muted">${item.nameEn} · ${item.unit}/分钟 · 别名：${(item.aliases || []).join("、")}</p>
      <h2>从哪里来</h2>
      ${recipeRows(sources)}
      <h2>用到哪里</h2>
      ${recipeRows(uses)}
    `;
  }

  function renderRecipe(id) {
    const recipe = recipesById[id];
    if (!recipe) return;
    const building = buildingsById[recipe.buildingId];
    detail.innerHTML = `
      <p><button class="linkish" data-back="1">返回</button></p>
      <div class="chips">
        <span class="chip">${recipe.kind === "alternate" ? "替代配方" : recipe.kind === "extract" ? "采集" : "默认配方"}</span>
        ${recipe.handcraft ? "<span class='chip'>可手工</span>" : ""}
        ${recipe.verify !== "verified" ? "<span class='chip warn'>待核实</span>" : "<span class='chip ok'>已核对</span>"}
      </div>
      <h1>${recipe.nameZh}</h1>
      <p class="muted">${recipe.nameEn} · ${buildingName(recipe.buildingId)} · 周期 ${fmt(recipe.durationSec)} 秒 · 时钟 100%</p>
      <p>一台满速：${recipe.outputs.map((row) => `${fmt(row.perMin)} ${itemName(row.itemId)}`).join("，")} / 分钟</p>
      <h2>单批投入产出</h2>
      <p>投入：${recipe.inputs.map((row) => `${fmt(row.amount)} ${linkItem(row.itemId)}`).join(" + ") || "无"}</p>
      <p>产出：${recipe.outputs.map((row) => `${fmt(row.amount)} ${linkItem(row.itemId)}`).join(" + ")}</p>
      ${building ? `<p class="muted">设备功率 ${fmt(building.powerMW)} MW。超频与产能核心首版不做。</p>` : ""}
      ${recipe.notes?.length ? `<p class="muted">${recipe.notes.join(" ")}</p>` : ""}
    `;
  }

  function renderList() {
    const query = state.query.trim().toLowerCase();
    if (query) {
      const hits = searchHits(query);
      itemList.innerHTML = hits.map((hit) => `
        <button data-hit-type="${hit.type}" data-hit-id="${hit.id}">
          ${hit.title}<small>${hit.sub}</small>
        </button>
      `).join("") || "<p class='empty' style='padding:12px'>没有匹配结果。</p>";
      return;
    }
    const items = visibleItems();
    itemList.innerHTML = items.map((item) => `
      <button data-open-item="${item.id}" class="${item.id === state.selectedId ? "active" : ""}">
        ${item.nameZh}<small>${item.nameEn}</small>
      </button>
    `).join("");
  }

  function renderBuildings() {
    const view = document.getElementById("view-buildings");
    const production = data.buildings.filter((building) => building.kind === "production");
    view.innerHTML = production.map((building) => {
      const recipes = data.recipes.filter((recipe) => recipe.buildingId === building.id);
      return `<section class="card">
        <h2>${building.nameZh}</h2>
        <p class="muted">${building.nameEn} · ${fmt(building.powerMW)} MW · 默认时钟 100%。不同配方速度不同，不能看成固定设备速度。</p>
        ${recipeRows(recipes)}
      </section>`;
    }).join("");
  }

  function renderLogistics() {
    const view = document.getElementById("view-logistics");
    view.innerHTML = `
      <section class="card">
        <h2>传送带</h2>
        <table>
          <thead><tr><th>等级</th><th>运力</th><th>核对</th></tr></thead>
          <tbody>
            ${data.logistics.belts.map((belt) => `<tr id="logistics-${belt.id}">
              <td>${belt.nameZh}</td>
              <td>${belt.throughputPerMin} 件/分钟</td>
              <td>${belt.verify === "verified" ? "已与 Wiki 核对" : "待核实"}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </section>
      <section class="card">
        <h2>管道</h2>
        <table>
          <thead><tr><th>等级</th><th>运力</th></tr></thead>
          <tbody>
            ${data.logistics.pipes.map((pipe) => `<tr><td>${pipe.nameZh}</td><td>${pipe.throughputPerMin} 立方米/分钟</td></tr>`).join("")}
          </tbody>
        </table>
      </section>
      <section class="card">
        <h2>采矿机，100% 时钟</h2>
        <table>
          <thead><tr><th>设备</th><th>贫瘠</th><th>普通</th><th>纯净</th></tr></thead>
          <tbody>
            ${data.mining.miners.map((miner) => `<tr id="logistics-${miner.id}">
              <td>${miner.nameZh}</td>
              <td>${miner.rates.impure}</td>
              <td>${miner.rates.normal}</td>
              <td>${miner.rates.pure}</td>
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
      <section class="card">
        <h2>数据覆盖</h2>
        <p>目标游戏版本 ${coverage.targetGameVersion}，当前公开提取版本 ${coverage.extractedGameVersion}，默认配方倍率 ${coverage.recipeMultiplier}。</p>
        <p>物料 ${coverage.counts.items}，配方 ${coverage.counts.recipes}，其中替代配方 ${coverage.counts.alternateRecipes}，科技 ${coverage.counts.schematics}。</p>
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

  function setTab(tab) {
    if (state.tab !== tab) {
      state.query = "";
      searchInput.value = "";
    }
    state.tab = tab;
    document.querySelectorAll(".tabs button").forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
    document.getElementById(`view-${tab}`).classList.add("active");
    if (tab === "design") window.SatisDesign?.render();
    if (tab === "buildings") renderBuildings();
    if (tab === "logistics") renderLogistics();
    if (tab === "unlocks") {
      window.SatisUnlocks?.setQuery(state.query);
      renderUnlocks();
    }
    if (tab === "coverage") renderCoverage();
  }

  function openItem(id) {
    if (state.selectedId && state.selectedId !== id) state.history.push(state.selectedId);
    state.selectedId = id;
    setTab("codex");
    renderList();
    renderItem(id);
  }

  document.getElementById("tabs").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-tab]");
    if (button) setTab(button.dataset.tab);
  });

  document.getElementById("item-filters").innerHTML = [
    ["all", "全部"],
    ["raw", "资源"],
    ["part", "固体零件"],
    ["fluid", "流体"],
  ].map(([id, label]) => `<button data-filter="${id}" class="${id === "all" ? "active" : ""}">${label}</button>`).join("");

  document.getElementById("item-filters").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-filter]");
    if (!button) return;
    state.filter = button.dataset.filter;
    document.querySelectorAll("#item-filters button").forEach((entry) => {
      entry.classList.toggle("active", entry.dataset.filter === state.filter);
    });
    renderList();
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    if (state.tab === "unlocks") {
      window.SatisUnlocks?.setQuery(state.query);
      return;
    }
    renderList();
  });

  document.body.addEventListener("click", (event) => {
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
        if (building && (building.kind === "belt" || building.kind === "pipe" || building.kind === "miner")) {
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
