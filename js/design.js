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

  function renderRows(kind) {
    const rows = state[kind];
    return rows.map((row, index) => `
      <div class="plan-row">
        <select data-kind="${kind}" data-index="${index}" data-field="itemId">${itemOptions(row.itemId)}</select>
        <input data-kind="${kind}" data-index="${index}" data-field="perMin" type="number" min="0" step="0.1" value="${row.perMin}">
        <span>件/分钟</span>
        <button data-remove="${kind}" data-index="${index}">删除</button>
      </div>
    `).join("");
  }

  function renderResult() {
    const result = state.result;
    if (!result) return "<p class='muted'>填好输入和目标后点计算路径。默认优先少建机器。</p>";
    if (result.reason === "empty" || result.reason === "no-supply") {
      return `<p class="warn-text">${result.notes.join(" ")}</p>`;
    }
    const shortage = (result.materials || []).filter((row) => row.missing > 1e-8);
    return `
      <div class="chips">
        <span class="chip ${result.ok ? "ok" : "warn"}">${result.ok ? "物料平衡已核算" : "尚未达产"}</span>
        <span class="chip">生产设备 ${result.machineTotal || 0} 台</span>
        <span class="chip">${result.provenOptimal ? "已比较候选路线" : "当前推荐"}</span>
      </div>
      <p>${result.explanation || ""}</p>
      ${result.notes?.length ? `<p class="muted">${result.notes.join(" ")}</p>` : ""}
      ${shortage.length ? `<p class="warn-text">${shortage.map((row) => `${row.nameZh} 缺 ${fmt(row.missing)} / 分钟`).join("；")}</p>` : ""}
      <h2>采用工序</h2>
      <table>
        <thead><tr><th>配方</th><th>设备</th><th>目标速度</th><th>理论台数</th><th>建造台数</th><th>平均负载</th></tr></thead>
        <tbody>
          ${(result.steps || []).map((step) => `<tr>
            <td>${step.nameZh}</td>
            <td>${step.buildingZh}</td>
            <td>${fmt(step.rate)} / 分钟</td>
            <td>${fmt(step.theoretical)}</td>
            <td>${step.machines}</td>
            <td>${fmt(step.utilization * 100)}%</td>
          </tr>`).join("") || "<tr><td colspan='6'>没有自产工序，目标由外部供给直接满足。</td></tr>"}
        </tbody>
      </table>
      <h2>物料收支</h2>
      <table>
        <thead><tr><th>物料</th><th>外供</th><th>自产</th><th>内部消耗</th><th>目标</th><th>剩余</th><th>缺口</th></tr></thead>
        <tbody>
          ${(result.materials || []).map((row) => `<tr>
            <td>${row.nameZh}</td>
            <td>${fmt(row.supply)}</td>
            <td>${fmt(row.produced)}</td>
            <td>${fmt(row.consumed)}</td>
            <td>${fmt(row.target)}</td>
            <td>${fmt(row.leftover)}</td>
            <td>${fmt(row.missing)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
      ${(result.alternatives || []).length ? `<h2>备选路线</h2>${result.alternatives.map((alt) => `
        <p>生产设备 ${alt.machineTotal} 台：${(alt.steps || []).map((step) => `${step.nameZh} ${step.machines} 台`).join("，")}</p>
      `).join("")}` : ""}
    `;
  }

  function render() {
    const unlocks = currentUnlocks();
    const unlockedCount = Object.values(unlocks).filter(Boolean).length;
    view.innerHTML = `
      <section class="card">
        <h2>设计产线</h2>
        <p class="muted">先确认解锁，再填写工厂能收到什么、最终要拿走什么。页面会自动选择加工路径。示例进度不会改写你自己的勾选。</p>
        <div class="plan-actions">
          <button data-preset="workshop240">加载 240 铁矿车间</button>
          <button data-preset="castScrews50">加载 50 铸造螺丝</button>
          <label><input type="checkbox" id="demo-unlocks" ${state.useDemoUnlocks ? "checked" : ""}> 使用示例解锁进度</label>
          <span class="muted">当前可用解锁 ${unlockedCount} 项</span>
        </div>
      </section>
      <div class="grid-2">
        <section class="card">
          <h2>工厂输入</h2>
          ${renderRows("supplies")}
          <button data-add="supplies">添加输入</button>
        </section>
        <section class="card">
          <h2>期望净入箱</h2>
          ${renderRows("targets")}
          <button data-add="targets">添加目标</button>
        </section>
      </div>
      <section class="card">
        <button id="solve-btn" class="primary">计算路径</button>
        <div id="solve-result">${renderResult()}</div>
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
  });

  window.SatisDesign = { render, solver };
  render();
})();
