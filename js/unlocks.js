(function () {
  const data = window.GAME_DATA;
  const view = document.getElementById("view-unlocks");
  if (!data || !view) return;

  const itemsById = Object.fromEntries(data.items.map((item) => [item.id, item]));
  const recipesById = Object.fromEntries(data.recipes.map((recipe) => [recipe.id, recipe]));
  const buildingsById = Object.fromEntries(data.buildings.map((building) => [building.id, building]));
  const schematicsById = Object.fromEntries(data.schematics.map((entry) => [entry.id, entry]));
  const unlockIndex = data.unlockIndex || {};
  const mamNodeById = {};
  for (const tree of data.mam || []) {
    for (const node of tree.nodes) mamNodeById[node.id] = { ...node, treeId: tree.id };
  }

  const ui = {
    section: "milestone",
    query: "",
    filter: "all",
    selectedId: "Schematic_2-1_C",
    mamTree: "Caterium",
    unlocks: loadUnlocks(),
  };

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
    localStorage.setItem("satis.unlocks.v1", JSON.stringify(ui.unlocks));
  }

  function escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmt(value) {
    if (value == null || Number.isNaN(value)) return "—";
    const number = Number(value);
    if (Math.abs(number - Math.round(number)) < 1e-9) return String(Math.round(number));
    return String(Math.round(number * 1000) / 1000);
  }

  function itemName(id) {
    return itemsById[id]?.nameZh || unlockIndex[id]?.nameZh || id;
  }

  function iconItem(id, size) {
    return window.SatisIcons?.item(itemsById[id] || { id, nameZh: itemName(id), form: "solid", category: "part" }, size || 22) || "";
  }

  function iconBuilding(id, size) {
    return window.SatisIcons?.building(buildingsById[id] || { id, kind: "production" }, size || 22) || "";
  }

  function unlockName(id) {
    return unlockIndex[id]?.nameZh || recipesById[id]?.nameZh || buildingsById[id]?.nameZh || itemsById[id]?.nameZh || id;
  }

  function extraText(extra) {
    if (extra.k === "scan") {
      const names = (extra.items || []).map(itemName).filter(Boolean);
      return names.length ? `可扫描 ${names.join("、")}` : "解锁扫描";
    }
    if (extra.k === "slots") return `背包增加 ${extra.n} 格`;
    if (extra.k === "arm") return `装备栏增加 ${extra.n} 格`;
    if (extra.k === "depot") return "提升中央仓库容量";
    if (extra.k === "sloops") return "解锁产能核心相关功能";
    if (extra.k === "map") return "解锁地图功能";
    if (extra.k === "overclock") return "解锁超频";
    if (extra.k === "blueprints") return "解锁蓝图功能";
    return extra.k;
  }

  function recipeSummary(recipe) {
    if (!recipe) return "";
    const inputs = recipe.inputs.map((row) => `${fmt(row.amount)} ${itemName(row.itemId)}`).join(" + ") || "无";
    const outputs = recipe.outputs.map((row) => `${fmt(row.amount)} ${itemName(row.itemId)}`).join(" + ");
    const building = buildingsById[recipe.buildingId]?.nameZh || recipe.buildingId;
    const rate = recipe.outputs[0] ? `${fmt(recipe.outputs[0].perMin)} ${itemName(recipe.outputs[0].itemId)}/分` : "";
    return `${building} · ${inputs} → ${outputs} · ${fmt(recipe.durationSec)} 秒 · 一台 ${rate}`;
  }

  function effectLines(entry) {
    const lines = [];
    for (const id of entry.unlocks || []) {
      const recipe = recipesById[id];
      if (recipe) {
        lines.push({
          kind: "recipe",
          id,
          title: recipe.nameZh,
          detail: recipeSummary(recipe),
        });
        continue;
      }
      const building = buildingsById[id] || unlockIndex[id];
      lines.push({
        kind: building?.kind || "unlock",
        id,
        title: unlockName(id),
        detail: building?.kind === "belt"
          ? `${building.throughputPerMin || buildingsById[id]?.throughputPerMin || ""} 件/分钟`
          : building?.kind === "extractor" || building?.kind === "miner"
            ? "采集设备"
            : building?.kind === "vehicle"
              ? "载具"
              : "建筑或设备",
      });
    }
    for (const row of entry.gives || []) {
      lines.push({
        kind: "give",
        id: row.item,
        title: itemName(row.item),
        detail: `商店直接获得 ${row.amount} 件`,
      });
    }
    for (const extra of entry.extras || []) {
      lines.push({
        kind: "extra",
        id: extra.k,
        title: extraText(extra),
        detail: "研究附加效果",
      });
    }
    if (!lines.length) {
      lines.push({
        kind: "none",
        id: entry.id,
        title: "没有单独列出的新配方",
        detail: "这项研究主要用于开启后续节点，或提供扫描、栏位等非配方效果。",
      });
    }
    return lines;
  }

  function costText(entry) {
    if (!(entry.cost || []).length) return "无交付物";
    return entry.cost.map((row) => `${row.amount} ${itemName(row.item)}`).join(" · ");
  }

  function costHtml(entry) {
    if (!(entry.cost || []).length) return "<span class='muted'>无交付物</span>";
    return `<div class="cost-line">${entry.cost.map((row) => `
      <button class="cost-pill linkish" data-open-item="${row.item}">${iconItem(row.item, 20)}<span>${row.amount} ${escapeHtml(itemName(row.item))}</span></button>
    `).join("")}</div>`;
  }

  function parentLinks(entry) {
    const ids = parentsOf(entry);
    if (!ids.length) return "<span class='muted'>无额外前置</span>";
    return `<div class="prereq-links">${ids.map((id) => {
      const name = schematicsById[id]?.nameZh || id;
      const on = ui.unlocks[id];
      return `<button type="button" data-select-unlock="${id}" class="${on ? "chip ok" : "chip warn"}">${escapeHtml(name)}</button>`;
    }).join("")}</div>`;
  }

  function parentsOf(entry) {
    const ids = [...(entry.after || [])];
    const node = mamNodeById[entry.id];
    if (node) ids.push(...(node.parents || []));
    return [...new Set(ids)];
  }

  function missingParents(entry) {
    return parentsOf(entry).filter((id) => !ui.unlocks[id]);
  }

  function matchesQuery(entry) {
    const query = ui.query.trim().toLowerCase();
    if (!query) return true;
    const hay = [
      entry.nameZh,
      entry.nameEn,
      entry.id,
      ...(entry.aliases || []),
      ...(entry.unlocks || []).map(unlockName),
      ...(entry.gives || []).map((row) => itemName(row.item)),
    ].join(" ").toLowerCase();
    return hay.includes(query);
  }

  function visible(entry) {
    if (!matchesQuery(entry)) return false;
    if (ui.filter === "on" && !ui.unlocks[entry.id]) return false;
    if (ui.filter === "off" && ui.unlocks[entry.id]) return false;
    return true;
  }

  function typeLabel(type) {
    return {
      hub: "枢纽升级",
      milestone: "里程碑",
      mam: "分子分析机",
      alternate: "硬盘替代",
      shop: "AWESOME 商店",
    }[type] || type;
  }

  function summaryChips() {
    const unlocked = data.schematics.filter((entry) => ui.unlocks[entry.id]);
    const buildings = new Set();
    const recipes = new Set();
    let belt = 0;
    for (const entry of unlocked) {
      for (const id of entry.unlocks || []) {
        if (recipesById[id]) recipes.add(id);
        if (buildingsById[id] || String(id).startsWith("Build_")) buildings.add(id);
        const beltMatch = String(id).match(/ConveyorBeltMk(\d)/);
        if (beltMatch) belt = Math.max(belt, Number(beltMatch[1]));
      }
    }
    return `
      <span class="chip">已勾选 ${unlocked.length} / ${data.schematics.length}</span>
      <span class="chip">设备 ${buildings.size}</span>
      <span class="chip">配方 ${recipes.size}</span>
      <span class="chip">${belt ? `最高 ${belt} 级传送带` : "尚未记录传送带等级"}</span>
    `;
  }

  function effectChips(entry, limit = 4) {
    const lines = effectLines(entry).filter((line) => line.kind !== "none");
    if (!lines.length) return `<span class="muted">开启后续研究</span>`;
    return lines.slice(0, limit).map((line) => `<span class="chip">${escapeHtml(line.title)}</span>`).join("")
      + (lines.length > limit ? `<span class="chip">+${lines.length - limit}</span>` : "");
  }

  function card(entry, extraClass = "") {
    const checked = Boolean(ui.unlocks[entry.id]);
    const missing = missingParents(entry);
    return `
      <article class="unlock-card ${checked ? "is-on" : ""} ${ui.selectedId === entry.id ? "is-selected" : ""} ${extraClass}" data-select-unlock="${entry.id}">
        <label class="unlock-card-head">
          <input type="checkbox" data-unlock="${entry.id}" ${checked ? "checked" : ""}>
          <strong>${escapeHtml(entry.nameZh)}</strong>
        </label>
        <p class="muted">${escapeHtml(entry.nameEn)}${entry.tier != null ? ` · 阶段 ${entry.tier}` : ""}</p>
        <div class="unlock-cost">交付：${costHtml(entry)}</div>
        <div class="chips">${effectChips(entry)}</div>
        ${parentsOf(entry).length ? `<p class="muted">前置研究</p>${parentLinks(entry)}` : ""}
        ${missing.length ? `<p class="warn-text">前置未勾选：${missing.map((id) => escapeHtml(schematicsById[id]?.nameZh || id)).join("、")}</p>` : ""}
        ${entry.affectsProduction ? "" : `<p class="muted">不影响产线</p>`}
      </article>
    `;
  }

  function renderHub() {
    const rows = data.schematics.filter((entry) => entry.type === "hub" && visible(entry));
    return `
      <section class="card">
        <div class="unlock-section-head">
          <h2>枢纽升级</h2>
          <button data-unlock-group="hub">勾选全部枢纽升级</button>
        </div>
        <p class="muted">对应游戏开局的枢纽终端。每一级都会给出设备和基础配方。</p>
        <div class="hub-track">
          ${rows.map((entry, index) => `
            <div class="hub-step">
              ${card(entry)}
              ${index < rows.length - 1 ? `<div class="hub-arrow">↓</div>` : ""}
            </div>
          `).join("") || "<p class='muted'>没有匹配的枢纽升级。</p>"}
        </div>
      </section>
    `;
  }

  function renderMilestones() {
    const tiers = [...new Set(data.schematics.filter((entry) => entry.type === "milestone").map((entry) => entry.tier))].sort((a, b) => a - b);
    return tiers.map((tier) => {
      const rows = data.schematics.filter((entry) => entry.type === "milestone" && entry.tier === tier && visible(entry));
      if (!rows.length) return "";
      return `
        <section class="card">
          <div class="unlock-section-head">
            <h2>阶段 ${tier}</h2>
            <button data-unlock-group="milestone:${tier}">勾选本阶段</button>
          </div>
          <div class="milestone-grid">${rows.map((entry) => card(entry)).join("")}</div>
        </section>
      `;
    }).join("") || "<section class='card'><p class='muted'>没有匹配的里程碑。</p></section>";
  }

  function renderMam() {
    const trees = data.mam || [];
    const tree = trees.find((entry) => entry.id === ui.mamTree) || trees[0];
    const cellW = 128;
    const cellH = 92;
    const width = tree.cols * cellW;
    const height = tree.rows * cellH;
    const lines = [];
    for (const node of tree.nodes) {
      for (const road of node.roads || []) {
        const points = [[node.x, node.y], ...(road.points || [])];
        const target = tree.nodes.find((entry) => entry.id === road.to);
        if (target) points.push([target.x, target.y]);
        const d = points.map((point, index) => `${index ? "L" : "M"} ${point[0] * cellW + 64} ${point[1] * cellH + 40}`).join(" ");
        lines.push(`<path d="${d}" />`);
      }
    }
    const treeIds = new Set(tree.nodes.map((node) => node.id));
    const extras = data.schematics.filter((entry) => entry.type === "mam" && entry.group === tree.id && !treeIds.has(entry.id) && visible(entry));
    return `
      <section class="card">
        <div class="unlock-tabs" id="mam-trees">
          ${trees.map((entry) => `<button data-mam-tree="${entry.id}" class="${entry.id === tree.id ? "active" : ""}">${escapeHtml(entry.nameZh)}</button>`).join("")}
        </div>
        <div class="unlock-section-head">
          <h2>${escapeHtml(tree.nameZh)} 研究树</h2>
          <button data-unlock-group="mam:${tree.id}">勾选本树已显示节点</button>
        </div>
        <p class="muted">节点位置按游戏内分子分析机研究树排列。点节点可查看效果，勾选表示已经研究完成。</p>
        <div class="mam-scroll">
          <div class="mam-board" style="width:${width}px;height:${height}px">
            <svg class="mam-roads" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${lines.join("")}</svg>
            ${tree.nodes.map((node) => {
              const entry = schematicsById[node.id];
              if (!entry || !visible(entry)) return "";
              const checked = Boolean(ui.unlocks[entry.id]);
              return `
                <article class="mam-node ${checked ? "is-on" : ""} ${ui.selectedId === entry.id ? "is-selected" : ""}" style="left:${node.x * cellW + 8}px;top:${node.y * cellH + 8}px" data-select-unlock="${entry.id}">
                  <label>
                    <input type="checkbox" data-unlock="${entry.id}" ${checked ? "checked" : ""}>
                    <strong>${escapeHtml(entry.nameZh)}</strong>
                  </label>
                  <small>${escapeHtml(effectLines(entry).filter((line) => line.kind !== "none").slice(0, 2).map((line) => line.title).join(" · ") || "开启后续")}</small>
                </article>
              `;
            }).join("")}
          </div>
        </div>
        ${extras.length ? `<h3>未排进这棵树的相关研究</h3><div class="milestone-grid">${extras.map((entry) => card(entry)).join("")}</div>` : ""}
      </section>
    `;
  }

  function alternateRank(entry) {
    const parents = (entry.after || []).map((id) => schematicsById[id]).filter(Boolean);
    if (parents.length) return Math.max(...parents.map((item) => Number(item.tier) || 0), Number(entry.tier) || 0);
    return Number(entry.tier) || 0;
  }

  function alternateStageLabel(rank) {
    if (rank <= 1) return "前期 · 零件组装前就能抽到";
    const milestone = data.schematics.find((entry) => entry.type === "milestone" && entry.tier === rank);
    return milestone ? `阶段 ${rank} 前后 · 多在解锁相关里程碑后出现` : `阶段 ${rank}`;
  }

  function recipeIo(recipe, side) {
    if (!recipe) return "—";
    return recipe[side].map((row) => `${fmt(row.perMin)} ${itemName(row.itemId)}`).join(" + ") || "无";
  }

  function renderAlternates() {
    const rows = data.schematics
      .filter((entry) => entry.type === "alternate" && visible(entry))
      .sort((a, b) => alternateRank(a) - alternateRank(b) || a.nameZh.localeCompare(b.nameZh, "zh-CN"));
    const ranks = [...new Set(rows.map(alternateRank))];
    return `
      <section class="card">
        <div class="unlock-section-head">
          <h2>硬盘替代配方 · ${rows.length}</h2>
        </div>
        <p class="muted">按前置发展阶段排列。前期配方在最上面，例如铸铁螺丝。勾选只记录你已经扫到的硬盘，不会一次全开。</p>
        <div class="stage-jumps">
          ${ranks.map((rank) => `<a href="#alt-stage-${rank}">${escapeHtml(alternateStageLabel(rank))}</a>`).join("")}
        </div>
        ${ranks.map((rank) => {
          const group = rows.filter((entry) => alternateRank(entry) === rank);
          return `
            <section class="alt-stage" id="alt-stage-${rank}">
              <h3>${escapeHtml(alternateStageLabel(rank))} · ${group.length}</h3>
              <table class="alt-table">
                <thead>
                  <tr>
                    <th></th>
                    <th>替代配方</th>
                    <th>设备</th>
                    <th>投入 / 分</th>
                    <th>产出 / 分</th>
                    <th>前置</th>
                  </tr>
                </thead>
                <tbody>
                  ${group.map((entry) => {
                    const recipe = recipesById[(entry.unlocks || [])[0]];
                    const parents = (entry.after || []).map((id) => schematicsById[id]?.nameZh || id);
                    const extra = (entry.extras || []).map(extraText).join("、");
                    return `
                      <tr class="${ui.unlocks[entry.id] ? "is-on" : ""} ${ui.selectedId === entry.id ? "is-selected" : ""}" data-select-unlock="${entry.id}">
                        <td><input type="checkbox" data-unlock="${entry.id}" ${ui.unlocks[entry.id] ? "checked" : ""}></td>
                        <td><strong>${escapeHtml(entry.nameZh)}</strong><br><small class="muted">${escapeHtml(entry.nameEn)}</small></td>
                        <td>${recipe ? `${iconBuilding(recipe.buildingId, 20)} ${escapeHtml(buildingsById[recipe.buildingId]?.nameZh || recipe.buildingId)}` : extra ? "非生产配方" : "待核实"}</td>
                        <td>${recipe ? escapeHtml(recipeIo(recipe, "inputs")) : "—"}</td>
                        <td>${recipe ? escapeHtml(recipeIo(recipe, "outputs")) : escapeHtml(extra || "—")}</td>
                        <td>${parents.length ? (entry.after || []).map((id) => `<button type="button" class="linkish" data-select-unlock="${id}">${escapeHtml(schematicsById[id]?.nameZh || id)}</button>`).join("、") : "无额外前置"}</td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </section>
          `;
        }).join("") || "<p class='muted'>没有匹配的替代配方。</p>"}
      </section>
    `;
  }

  function shopGroupLabel(entry) {
    return entry.groupZh || entry.group || "其他";
  }

  function renderShop() {
    const groups = [...new Set(data.schematics.filter((entry) => entry.type === "shop").map((entry) => entry.group || "其他"))];
    return groups.map((group) => {
      const rows = data.schematics.filter((entry) => entry.type === "shop" && (entry.group || "其他") === group && visible(entry));
      if (!rows.length) return "";
      return `
        <section class="card">
          <div class="unlock-section-head">
            <h2>${escapeHtml(shopGroupLabel(rows[0]))}</h2>
            <button data-unlock-group="shop:${group}">勾选本组</button>
          </div>
          <div class="milestone-grid">${rows.map((entry) => card(entry)).join("")}</div>
        </section>
      `;
    }).join("") || "<section class='card'><p class='muted'>没有匹配的商店项目。</p></section>";
  }

  function renderDetail() {
    const entry = schematicsById[ui.selectedId] || data.schematics[0];
    if (!entry) return "";
    const missing = missingParents(entry);
    return `
      <aside class="unlock-detail card">
        <div class="chips">
          <span class="chip">${typeLabel(entry.type)}</span>
          ${ui.unlocks[entry.id] ? "<span class='chip ok'>已勾选</span>" : "<span class='chip'>未勾选</span>"}
          ${entry.affectsProduction ? "<span class='chip'>影响产线</span>" : "<span class='chip'>不影响产线</span>"}
        </div>
        <h2>${escapeHtml(entry.nameZh)}</h2>
        <p class="muted">${escapeHtml(entry.nameEn)}${entry.time != null ? ` · ${entry.type === "mam" ? "研究" : "完成后等待"} ${entry.time} 秒` : ""}</p>
        <h3>完成条件</h3>
        ${costHtml(entry)}
        <h3>研究树前置</h3>
        ${parentLinks(entry)}
        <h3>解锁效果</h3>
        <ul class="effect-list">
          ${effectLines(entry).map((line) => `
            <li>
              ${line.kind === "recipe" ? `<button class="linkish" data-open-recipe="${line.id}">${iconBuilding(recipesById[line.id]?.buildingId, 20)}${escapeHtml(line.title)}</button>` : line.kind === "give" ? `<span class="mat">${iconItem(line.id, 20)}<strong>${escapeHtml(line.title)}</strong></span>` : `<strong>${escapeHtml(line.title)}</strong>`}
              <div class="muted">${escapeHtml(line.detail)}</div>
            </li>
          `).join("")}
        </ul>
        ${missing.length ? `<p class="warn-text">前置未勾选：${missing.map((id) => escapeHtml(schematicsById[id]?.nameZh || id)).join("、")}</p>` : "<p class='muted'>前置已满足，或这项没有前置。</p>"}
        <label class="unlock-card-head">
          <input type="checkbox" data-unlock="${entry.id}" ${ui.unlocks[entry.id] ? "checked" : ""}>
          <span>记录为已解锁</span>
        </label>
      </aside>
    `;
  }

  function render() {
    ui.unlocks = loadUnlocks();
    const scroll = window.scrollY;
    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1>科技解锁</h1>
          <p class="muted">按游戏里的枢纽、里程碑、研究树、硬盘和商店记录进度。勾选结果保存在本机。</p>
        </div>
      </div>
      <section class="card">
        <h2>我的存档进度</h2>
        <div class="chips">${summaryChips()}</div>
        <p class="muted">按游戏里的枢纽、里程碑、分子分析机、硬盘和商店来勾选。每张卡片都会写出交付物和实际解锁效果。勾选结果保存在本机。</p>
        <div class="plan-actions">
          <button type="button" data-clear-unlocks>清空全部勾选</button>
        </div>
        <div class="unlock-toolbar">
          <div class="unlock-tabs" id="unlock-sections">
            ${[
              ["hub", "枢纽升级"],
              ["milestone", "里程碑"],
              ["mam", "分子分析机"],
              ["alternate", "硬盘替代"],
              ["shop", "AWESOME 商店"],
            ].map(([id, label]) => `<button data-unlock-section="${id}" class="${ui.section === id ? "active" : ""}">${label}</button>`).join("")}
          </div>
          <div class="filters">
            ${[["all", "全部"], ["on", "已解锁"], ["off", "未解锁"]].map(([id, label]) => `<button data-unlock-filter="${id}" class="${ui.filter === id ? "active" : ""}">${label}</button>`).join("")}
          </div>
        </div>
      </section>
      <div class="unlock-layout">
        <div class="unlock-main">
          ${ui.section === "hub" ? renderHub() : ""}
          ${ui.section === "milestone" ? renderMilestones() : ""}
          ${ui.section === "mam" ? renderMam() : ""}
          ${ui.section === "alternate" ? renderAlternates() : ""}
          ${ui.section === "shop" ? renderShop() : ""}
        </div>
        ${renderDetail()}
      </div>
    `;
    window.scrollTo(0, scroll);
  }

  function setQuery(query) {
    ui.query = query || "";
    if (view.classList.contains("active") || document.getElementById("view-unlocks").classList.contains("active")) render();
  }

  function groupEntries(token) {
    if (token === "hub") return data.schematics.filter((entry) => entry.type === "hub");
    if (token === "alternate") return data.schematics.filter((entry) => entry.type === "alternate" && visible(entry));
    if (token.startsWith("milestone:")) {
      const tier = Number(token.split(":")[1]);
      return data.schematics.filter((entry) => entry.type === "milestone" && entry.tier === tier);
    }
    if (token.startsWith("mam:")) {
      const tree = data.mam.find((entry) => entry.id === token.slice(4));
      const ids = new Set((tree?.nodes || []).map((node) => node.id));
      return data.schematics.filter((entry) => ids.has(entry.id));
    }
    if (token.startsWith("shop:")) {
      const group = token.slice(5);
      return data.schematics.filter((entry) => entry.type === "shop" && (entry.group || "其他") === group);
    }
    return [];
  }

  view.addEventListener("click", (event) => {
    const sectionBtn = event.target.closest("[data-unlock-section]");
    if (sectionBtn) {
      ui.section = sectionBtn.dataset.unlockSection;
      const first = ui.section === "alternate"
        ? data.schematics.filter((entry) => entry.type === "alternate").sort((a, b) => alternateRank(a) - alternateRank(b) || a.nameZh.localeCompare(b.nameZh, "zh-CN"))[0]
        : data.schematics.find((entry) => {
          if (ui.section === "mam") return entry.type === "mam" && entry.group === ui.mamTree;
          return entry.type === ui.section;
        });
      if (first) ui.selectedId = first.id;
      render();
      return;
    }
    const filterBtn = event.target.closest("[data-unlock-filter]");
    if (filterBtn) {
      ui.filter = filterBtn.dataset.unlockFilter;
      render();
      return;
    }
    const treeBtn = event.target.closest("[data-mam-tree]");
    if (treeBtn) {
      ui.mamTree = treeBtn.dataset.mamTree;
      render();
      return;
    }
    if (event.target.closest("[data-clear-unlocks]")) {
      if (window.confirm("清空后，当前页记录的科技、研究和硬盘勾选都会取消。确定清空吗？")) {
        ui.unlocks = {};
        saveUnlocks();
        render();
      }
      return;
    }
    const groupBtn = event.target.closest("[data-unlock-group]");
    if (groupBtn) {
      for (const entry of groupEntries(groupBtn.dataset.unlockGroup)) ui.unlocks[entry.id] = true;
      saveUnlocks();
      render();
      return;
    }
    const select = event.target.closest("[data-select-unlock]");
    if (select && !event.target.closest("input[data-unlock]")) {
      ui.selectedId = select.dataset.selectUnlock;
      render();
    }
  });

  view.addEventListener("change", (event) => {
    const input = event.target.closest("[data-unlock]");
    if (!input) return;
    ui.unlocks[input.dataset.unlock] = input.checked;
    ui.selectedId = input.dataset.unlock;
    saveUnlocks();
    render();
  });

  window.SatisUnlocks = {
    render,
    setQuery,
    getUnlocks: () => ui.unlocks,
  };
})();
