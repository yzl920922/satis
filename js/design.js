(function () {
  const data = window.GAME_DATA;
  if (!data || !window.SatisSolver) return;

  const solver = window.SatisSolver.createSolver(data);
  const itemsById = Object.fromEntries(data.items.map((item) => [item.id, item]));
  const view = document.getElementById("view-design");
  if (!view) return;

  const state = {
    preset: "",
    mode: "net",
    useDemoUnlocks: false,
    supplies: [{ itemId: "Desc_OreIron_C", perMin: 240 }],
    targets: [{ itemId: "Desc_IronPlateReinforced_C", perMin: 12 }],
    result: null,
  };

  function userUnlocks() {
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

  function itemOptions(selected) {
    return data.items
      .filter((item) => item.form === "solid")
      .map((item) => `<option value="${item.id}" ${item.id === selected ? "selected" : ""}>${item.nameZh}</option>`)
      .join("");
  }

  function icon(id, size) {
    return window.SatisIcons?.item(itemsById[id], size || 28) || "";
  }

  function fmt(value) {
    if (value == null || Number.isNaN(value)) return "—";
    const number = Number(value);
    if (Math.abs(number - Math.round(number)) < 1e-9) return String(Math.round(number));
    return String(Math.round(number * 1000) / 1000);
  }

  function currentUnlocks() {
    if (state.useDemoUnlocks) return solver.PRESETS.workshop240.unlocks;
    return userUnlocks();
  }

  function materialOf(itemId) {
    return (state.result?.materials || []).find((row) => row.itemId === itemId) || null;
  }

  function renderTargetCards() {
    return state.targets.map((row, index) => `
      <div class="supply-card">
        <header>
          <div class="mat">${icon(row.itemId, 40)}<select data-kind="targets" data-index="${index}" data-field="itemId">${itemOptions(row.itemId)}</select></div>
          <button data-remove="targets" data-index="${index}">删除</button>
        </header>
        <div class="avail">
          <span>目标净产量</span>
          <label><input data-kind="targets" data-index="${index}" data-field="perMin" type="number" min="0" step="0.1" value="${row.perMin}"> 件/分钟</label>
        </div>
      </div>
    `).join("");
  }

  function renderSupplyCards() {
    return `<div class="board-grid">${state.supplies.map((row, index) => {
      const material = materialOf(row.itemId);
      const available = Number(row.perMin || 0);
      const demand = material ? Math.max(0, (material.supply || 0) - (material.leftover || 0)) : 0;
      const leftover = material ? material.leftover : available;
      const pct = available > 0 ? Math.min(100, (demand / available) * 100) : 0;
      return `
        <div class="supply-card">
          <header>
            <div class="mat">${icon(row.itemId, 40)}<select data-kind="supplies" data-index="${index}" data-field="itemId">${itemOptions(row.itemId)}</select></div>
            <button data-remove="supplies" data-index="${index}">删除</button>
          </header>
          <div class="avail">
            <span>可用</span>
            <label><input data-kind="supplies" data-index="${index}" data-field="perMin" type="number" min="0" step="0.1" value="${row.perMin}"> /分</label>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.max(demand > 0 ? 4 : 0, pct)}%"></div></div>
          <div class="foot"><span>需求 ${fmt(demand)}</span><span>剩余 ${fmt(leftover)}</span></div>
        </div>
      `;
    }).join("")}</div>`;
  }

  function renderResult() {
    const result = state.result;
    if (!result) return "<p class='muted'>填好输入和目标后点计算路径。默认优先少建机器。</p>";
    if (result.reason === "empty" || result.reason === "no-supply") {
      return `<p class="warn-text">${result.notes.join(" ")}</p>`;
    }
    const shortage = (result.materials || []).filter((row) => row.missing > 1e-8);
    const outputTotal = (state.targets || []).reduce((sum, row) => sum + Number(row.perMin || 0), 0);
    return `
      <div class="chips">
        <span class="chip ${result.ok ? "ok" : "warn"}">${result.ok ? "物料平衡已核算" : "尚未达产"}</span>
        <span class="chip">生产设备 ${result.machineTotal || 0} 台</span>
        <span class="chip">${result.provenOptimal ? "已比较候选路线" : "当前推荐"}</span>
      </div>
      <div class="kpi-grid">
        <div class="kpi"><div class="label">目标产出</div><div class="value num lg">${fmt(outputTotal)}</div></div>
        <div class="kpi"><div class="label">生产设备</div><div class="value num lg">${result.machineTotal || 0}</div></div>
        <div class="kpi"><div class="label">缺口物料</div><div class="value num lg ${shortage.length ? "gap" : "ok"}">${shortage.length}</div></div>
        <div class="kpi"><div class="label">核算状态</div><div class="value text">${result.ok ? "已达产" : "未达产"}</div></div>
      </div>
      <p>${result.explanation || ""}</p>
      ${result.notes?.length ? `<p class="muted">${result.notes.join(" ")}</p>` : ""}
      ${shortage.length ? `<p class="warn-text">${shortage.map((row) => `${row.nameZh} 缺 ${fmt(row.missing)} / 分钟`).join("；")}</p>` : ""}
      <h2>采用工序</h2>
      <table>
        <thead><tr><th>配方</th><th>设备</th><th>目标速度</th><th>理论台数</th><th>建造台数</th><th>平均负载</th></tr></thead>
        <tbody>
          ${(result.steps || []).map((step) => {
            const pct = Math.round((step.utilization || 0) * 100);
            return `<tr>
              <td>${step.nameZh}</td>
              <td>${step.buildingZh}</td>
              <td class="num">${fmt(step.rate)} / 分钟</td>
              <td class="num">${fmt(step.theoretical)}</td>
              <td class="num">${step.machines}</td>
              <td><div class="util"><span class="num">${fmt(step.utilization * 100)}%</span><div class="util-track"><div class="util-fill" style="width:${Math.max(4, pct)}%"></div></div></div></td>
            </tr>`;
          }).join("") || "<tr><td colspan='6'>没有自产工序，目标由外部供给直接满足。</td></tr>"}
        </tbody>
      </table>
      <h2>物料收支</h2>
      <div class="balance-grid">
        ${(result.materials || []).map((row) => {
          const available = (row.supply || 0) + (row.produced || 0);
          const used = (row.consumed || 0) + (row.target || 0);
          const pct = available > 0 ? Math.min(100, (used / available) * 100) : 0;
          return `<article class="supply-card balance-card">
            <header>
              <div class="mat">${icon(row.itemId, 36)}<strong>${row.nameZh}</strong></div>
              <span class="num ${row.missing > 1e-8 ? "gap" : "ok"}">${row.missing > 1e-8 ? `缺 ${fmt(row.missing)}` : "平衡"}</span>
            </header>
            <div class="avail"><span>可用</span><span class="num">${fmt(available)} /分</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.max(used > 0 ? 4 : 0, pct)}%"></div></div>
            <div class="foot"><span>需求 ${fmt(used)}</span><span>剩余 ${fmt(row.leftover)}</span></div>
            <p class="muted">外供 ${fmt(row.supply)} · 自产 ${fmt(row.produced)} · 内部消耗 ${fmt(row.consumed)} · 目标 ${fmt(row.target)}</p>
          </article>`;
        }).join("")}
      </div>
      <table>
        <thead><tr><th>物料</th><th>外供</th><th>自产</th><th>内部消耗</th><th>目标</th><th>剩余</th><th>缺口</th></tr></thead>
        <tbody>
          ${(result.materials || []).map((row) => `<tr>
            <td class="mat">${icon(row.itemId, 28)}${row.nameZh}</td>
            <td class="num">${fmt(row.supply)}</td>
            <td class="num">${fmt(row.produced)}</td>
            <td class="num">${fmt(row.consumed)}</td>
            <td class="num">${fmt(row.target)}</td>
            <td class="num">${fmt(row.leftover)}</td>
            <td class="num ${row.missing > 1e-8 ? "gap" : ""}">${fmt(row.missing)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
      ${(result.alternatives || []).length ? `<h2>备选路线</h2>${result.alternatives.map((alt) => `
        <article class="recipe-card">
          <p>生产设备 <span class="num">${alt.machineTotal}</span> 台：${(alt.steps || []).map((step) => `${step.nameZh} ${step.machines} 台`).join("，")}</p>
        </article>
      `).join("")}` : ""}
    `;
  }

  function render() {
    const unlocks = currentUnlocks();
    const unlockedCount = Object.values(unlocks).filter(Boolean).length;
    view.innerHTML = `
      <aside class="design-grid">
        <section class="target-card">
          <div class="target-head">
            <div>
              <h2>目标净产量 / 分</h2>
              <p class="muted">填写工厂最终要拿走的物料。自动选择加工路径，默认优先少建机器。</p>
            </div>
            <button class="add-btn" data-add="targets">添加目标</button>
          </div>
          ${renderTargetCards()}
        </section>
        <section class="panel">
          <h2>设计产线</h2>
          <p class="muted">先确认解锁，再计算。示例进度不会改写你自己的勾选。</p>
          <div class="plan-actions">
            <button data-preset="workshop240">加载 240 铁矿车间</button>
            <button data-preset="castScrews50">加载 50 铸造螺丝</button>
          </div>
          <label class="plan-actions"><input type="checkbox" id="demo-unlocks" ${state.useDemoUnlocks ? "checked" : ""}> 使用示例解锁进度</label>
          <p class="muted">当前可用解锁 ${unlockedCount} 项</p>
          <p><button id="solve-btn" class="primary">计算路径</button></p>
        </section>
      </aside>
      <section class="design-main">
        <div class="page-head">
          <div>
            <h1>产线规划</h1>
            <p class="muted">查看方案总览、物料平衡、设备清单和备选路线。</p>
          </div>
        </div>
        <section class="supply-board">
          <div class="supply-head">
            <div>
              <h2>原料供需 / 分</h2>
              <p class="muted">工厂能收到的输入。计算后会显示需求和剩余。</p>
            </div>
            <button data-add="supplies">添加工厂输入</button>
          </div>
          ${renderSupplyCards()}
        </section>
        <section class="panel">
          <h2>方案总览</h2>
          <div id="solve-result">${renderResult()}</div>
        </section>
      </section>
    `;
  }

  function readPlan() {
    return {
      mode: "net",
      useUnlocks: true,
      unlocks: currentUnlocks(),
      supplies: state.supplies.filter((row) => row.itemId && Number(row.perMin) > 0),
      targets: state.targets.filter((row) => row.itemId && Number(row.perMin) > 0),
    };
  }

  function setTarget(itemId) {
    if (!itemId) return;
    const existing = state.targets.find((row) => row.itemId === itemId);
    if (existing) {
      if (!existing.perMin) existing.perMin = 10;
    } else {
      state.targets = [{ itemId, perMin: 10 }];
    }
    state.result = null;
    render();
  }

  view.addEventListener("click", (event) => {
    const presetBtn = event.target.closest("[data-preset]");
    if (presetBtn) {
      const preset = solver.PRESETS[presetBtn.dataset.preset];
      state.preset = presetBtn.dataset.preset;
      state.useDemoUnlocks = true;
      state.supplies = preset.supplies.map((row) => ({ ...row }));
      state.targets = preset.targets.map((row) => ({ ...row }));
      state.result = solver.solve({ ...preset, useUnlocks: true });
      render();
      return;
    }
    const addBtn = event.target.closest("[data-add]");
    if (addBtn) {
      state[addBtn.dataset.add].push({ itemId: "Desc_OreIron_C", perMin: 0 });
      render();
      return;
    }
    const removeBtn = event.target.closest("[data-remove]");
    if (removeBtn) {
      state[removeBtn.dataset.remove].splice(Number(removeBtn.dataset.index), 1);
      render();
      return;
    }
    if (event.target.id === "solve-btn") {
      state.result = solver.solve(readPlan());
      render();
    }
  });

  view.addEventListener("change", (event) => {
    if (event.target.id === "demo-unlocks") {
      state.useDemoUnlocks = event.target.checked;
      render();
      return;
    }
    const field = event.target.closest("[data-field]");
    if (!field) return;
    const row = state[field.dataset.kind][Number(field.dataset.index)];
    row[field.dataset.field] = field.dataset.field === "perMin" ? Number(field.value) : field.value;
    if (field.dataset.field === "itemId") render();
  });

  window.SatisDesign = { render, solver, setTarget };
  render();
})();
