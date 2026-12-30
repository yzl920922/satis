(function (root) {
  const EPS = 1e-8;

  function createSolver(data) {
    const itemsById = Object.fromEntries(data.items.map((item) => [item.id, item]));
    const recipesById = Object.fromEntries(data.recipes.map((recipe) => [recipe.id, recipe]));
    const buildingsById = Object.fromEntries(data.buildings.map((building) => [building.id, building]));
    const producedBy = {};
    for (const recipe of data.recipes) {
      for (const output of recipe.outputs) {
        (producedBy[output.itemId] ||= []).push(recipe);
      }
    }

    const unlockedByBuilding = {};
    const unlockedByRecipe = {};
    for (const schematic of data.schematics) {
      for (const id of schematic.unlocks || []) {
        if (String(id).startsWith("Build_")) (unlockedByBuilding[id] ||= []).push(schematic.id);
        if (String(id).startsWith("Recipe_")) (unlockedByRecipe[id] ||= []).push(schematic.id);
      }
    }

    function itemName(id) {
      return itemsById[id]?.nameZh || id;
    }

    function almostZero(value) {
      return Math.abs(value) <= EPS;
    }

    function ceilMachines(rate, perMin) {
      if (rate <= EPS) return 0;
      return Math.ceil(rate / perMin - 1e-9);
    }

    function schematicOpen(unlocks, ids) {
      if (!ids || !ids.length) return true;
      return ids.some((id) => unlocks[id]);
    }

    function buildingUnlocked(buildingId, unlocks, useUnlocks) {
      if (!useUnlocks) return true;
      const ids = unlockedByBuilding[buildingId];
      if (!ids || !ids.length) return true;
      return schematicOpen(unlocks, ids);
    }

    function recipeUnlocked(recipe, unlocks, useUnlocks) {
      if (!useUnlocks) return true;
      if (recipe.kind === "alternate") {
        const ids = recipe.unlockedBy?.length ? recipe.unlockedBy : unlockedByRecipe[recipe.id];
        return schematicOpen(unlocks, ids);
      }
      if (recipe.unlockedBy?.length) return schematicOpen(unlocks, recipe.unlockedBy);
      return schematicOpen(unlocks, unlockedByRecipe[recipe.id]);
    }

    function recipeAllowed(recipe, plan) {
      if (recipe.kind === "extract") return false;
      if (recipe.ficsmas && !plan.includeFicsmas) return false;
      if ((plan.disabledRecipes || []).includes(recipe.id)) return false;
      if ((plan.disabledBuildings || []).includes(recipe.buildingId)) return false;
      if ((recipe.solverTags || []).includes("fluid") && !plan.allowFluids) return false;
      if ((recipe.solverTags || []).includes("byproduct") && !plan.allowByproducts) return false;
      if (!buildingUnlocked(recipe.buildingId, plan.unlocks || {}, plan.useUnlocks !== false)) return false;
      if (!recipeUnlocked(recipe, plan.unlocks || {}, plan.useUnlocks !== false)) return false;
      return recipe.outputs.some((row) => row.perMin > 0);
    }

    function outputRate(recipe, itemId) {
      return recipe.outputs.find((row) => row.itemId === itemId)?.perMin || 0;
    }

    function inputRate(recipe, itemId) {
      return recipe.inputs.find((row) => row.itemId === itemId)?.perMin || 0;
    }

    function collectGraph(plan, allowed) {
      const needed = new Set();
      const stack = (plan.targets || []).map((row) => row.itemId);
      while (stack.length) {
        const itemId = stack.pop();
        if (needed.has(itemId)) continue;
        needed.add(itemId);
        for (const recipe of producedBy[itemId] || []) {
          if (!allowed.has(recipe.id)) continue;
          for (const input of recipe.inputs) stack.push(input.itemId);
        }
      }
      return needed;
    }

    function detectCycle(needed, allowed) {
      const visiting = new Set();
      const visited = new Set();
      function walk(itemId) {
        if (visited.has(itemId)) return false;
        if (visiting.has(itemId)) return true;
        visiting.add(itemId);
        for (const recipe of producedBy[itemId] || []) {
          if (!allowed.has(recipe.id)) continue;
          for (const input of recipe.inputs) {
            if (needed.has(input.itemId) && walk(input.itemId)) return true;
          }
        }
        visiting.delete(itemId);
        visited.add(itemId);
        return false;
      }
      for (const itemId of needed) {
        if (walk(itemId)) return true;
      }
      return false;
    }

    function productionOrder(needed, allowed) {
      const incoming = {};
      const edges = {};
      for (const itemId of needed) {
        incoming[itemId] = 0;
        edges[itemId] = [];
      }
      for (const itemId of needed) {
        for (const recipe of producedBy[itemId] || []) {
          if (!allowed.has(recipe.id)) continue;
          for (const input of recipe.inputs) {
            if (!needed.has(input.itemId)) continue;
            edges[input.itemId].push(itemId);
            incoming[itemId] += 1;
          }
        }
      }
      const queue = Object.keys(incoming).filter((id) => incoming[id] === 0);
      const order = [];
      while (queue.length) {
        const id = queue.shift();
        order.push(id);
        for (const next of edges[id]) {
          incoming[next] -= 1;
          if (incoming[next] === 0) queue.push(next);
        }
      }
      return order.length === needed.size ? order.reverse() : [...needed];
    }

    function evaluate(plan, allowed, choiceMap) {
      const supplies = {};
      for (const row of plan.supplies || []) {
        supplies[row.itemId] = (supplies[row.itemId] || 0) + Number(row.perMin || 0);
      }
      const required = {};
      const produced = {};
      const usedSupply = {};
      const leftoverSupply = { ...supplies };
      const steps = [];
      const shortages = [];
      const notes = [];

      if (plan.mode === "machines") {
        for (const row of plan.machineTargets || []) {
          const recipe = recipesById[row.recipeId];
          if (!recipe) continue;
          const machines = Number(row.machines || 0);
          for (const output of recipe.outputs) {
            required[output.itemId] = (required[output.itemId] || 0) + machines * output.perMin;
          }
        }
      } else {
        for (const row of plan.targets || []) {
          required[row.itemId] = (required[row.itemId] || 0) + Number(row.perMin || 0);
        }
      }

      const needed = collectGraph({ targets: Object.keys(required).map((itemId) => ({ itemId })) }, allowed);
      if (detectCycle(needed, allowed)) {
        return {
          ok: false,
          reason: "cycle",
          notes: ["当前候选配方存在循环依赖，首版固体求解暂不自动处理循环链。"],
        };
      }

      const order = productionOrder(needed, allowed);
      for (const itemId of order) {
        let need = required[itemId] || 0;
        if (plan.mode === "machines") {
          const locked = (plan.machineTargets || []).filter((row) => {
            const recipe = recipesById[row.recipeId];
            return recipe?.outputs.some((output) => output.itemId === itemId);
          });
          if (locked.length) {
            need = locked.reduce((sum, row) => {
              const recipe = recipesById[row.recipeId];
              return sum + Number(row.machines || 0) * outputRate(recipe, itemId);
            }, 0);
            required[itemId] = need;
          }
        }

        const take = Math.min(need, leftoverSupply[itemId] || 0);
        if (take > EPS) {
          usedSupply[itemId] = take;
          leftoverSupply[itemId] -= take;
          need -= take;
        }
        if (need <= EPS) continue;

        const candidates = (producedBy[itemId] || []).filter((recipe) => allowed.has(recipe.id));
        if (!candidates.length) {
          shortages.push({
            itemId,
            nameZh: itemName(itemId),
            need: required[itemId] || 0,
            supplied: usedSupply[itemId] || 0,
            missing: need,
            reason: leftoverSupply[itemId] > EPS ? "原料不足" : "没有可用配方或设备",
          });
          continue;
        }

        const forced = (plan.forcedRecipes || {})[itemId] || choiceMap[itemId];
        const allocations = [];
        let remaining = need;

        const tryAllocate = (recipe, cap) => {
          const rate = outputRate(recipe, itemId);
          if (rate <= EPS || remaining <= EPS) return;
          const amount = Math.min(remaining, cap);
          if (amount <= EPS) return;
          allocations.push({ recipe, amount });
          remaining -= amount;
        };

        if (forced && forced !== "auto") {
          const recipe = recipesById[forced];
          if (!recipe || !allowed.has(recipe.id)) {
            shortages.push({
              itemId,
              nameZh: itemName(itemId),
              need: required[itemId] || 0,
              supplied: usedSupply[itemId] || 0,
              missing: remaining,
              reason: "指定配方当前不可用",
            });
            continue;
          }
          tryAllocate(recipe, remaining);
        } else {
          const supplyLimited = candidates
            .map((recipe) => {
              let cap = Infinity;
              for (const input of recipe.inputs) {
                const perOut = input.perMin / outputRate(recipe, itemId);
                cap = Math.min(cap, (leftoverSupply[input.itemId] || 0) / perOut);
              }
              return { recipe, cap };
            })
            .filter((row) => row.cap > EPS)
            .sort((a, b) => b.cap - a.cap);
          for (const row of supplyLimited) tryAllocate(row.recipe, row.cap);

          if (remaining > EPS) {
            const preferred = candidates.find((recipe) => recipe.id === choiceMap[itemId])
              || candidates.find((recipe) => recipe.kind === "default")
              || candidates[0];
            tryAllocate(preferred, remaining);
          }
        }

        for (const allocation of allocations) {
          const recipe = allocation.recipe;
          const rate = outputRate(recipe, itemId);
          const factor = allocation.amount / rate;
          produced[itemId] = (produced[itemId] || 0) + allocation.amount;
          const machines = ceilMachines(allocation.amount, rate);
          steps.push({
            recipeId: recipe.id,
            nameZh: recipe.nameZh,
            buildingId: recipe.buildingId,
            buildingZh: buildingsById[recipe.buildingId]?.nameZh || recipe.buildingId,
            itemId,
            rate: allocation.amount,
            machineRate: rate,
            machines,
            theoretical: allocation.amount / rate,
            utilization: machines ? allocation.amount / rate / machines : 0,
            inputs: recipe.inputs.map((input) => ({
              itemId: input.itemId,
              perMin: input.perMin * factor,
            })),
            outputs: recipe.outputs.map((output) => ({
              itemId: output.itemId,
              perMin: output.perMin * factor,
            })),
          });
          for (const input of recipe.inputs) {
            required[input.itemId] = (required[input.itemId] || 0) + input.perMin * factor;
          }
        }
      }

      if (plan.mode === "machines") {
        for (const row of plan.machineTargets || []) {
          const recipe = recipesById[row.recipeId];
          if (!recipe) continue;
          if (!allowed.has(recipe.id)) {
            notes.push(`${recipe.nameZh} 当前不可用，锁定台数无法执行。`);
          }
        }
      }

      const machineTotal = steps.reduce((sum, step) => sum + step.machines, 0);
      const materials = Object.keys({ ...required, ...supplies, ...produced }).map((itemId) => {
        const supply = supplies[itemId] || 0;
        const used = usedSupply[itemId] || 0;
        const made = produced[itemId] || 0;
        const need = required[itemId] || 0;
        const net = Math.max(0, used + made - (need - ((plan.targets || []).find((row) => row.itemId === itemId)?.perMin || 0)));
        const target = (plan.targets || []).find((row) => row.itemId === itemId)?.perMin || 0;
        return {
          itemId,
          nameZh: itemName(itemId),
          supply,
          produced: made,
          consumed: Math.max(0, need - target),
          target,
          leftover: Math.max(0, supply - used),
          missing: Math.max(0, need - used - made),
        };
      }).filter((row) => row.supply || row.produced || row.consumed || row.target || row.missing);

      const ok = shortages.length === 0 && materials.every((row) => row.missing <= EPS);
      return {
        ok,
        reason: ok ? "ok" : "shortage",
        steps,
        materials,
        shortages,
        notes,
        machineTotal,
        usedSupply,
        leftoverSupply,
      };
    }

    function choiceItems(needed, allowed) {
      return [...needed].filter((itemId) => {
        const recipes = (producedBy[itemId] || []).filter((recipe) => allowed.has(recipe.id));
        return recipes.length > 1;
      });
    }

    function enumerateChoices(items, allowed) {
      const options = items.map((itemId) => {
        const recipes = (producedBy[itemId] || []).filter((recipe) => allowed.has(recipe.id));
        return recipes.map((recipe) => recipe.id);
      });
      const results = [{}];
      items.forEach((itemId, index) => {
        const next = [];
        for (const base of results) {
          next.push({ ...base });
          for (const recipeId of options[index]) {
            next.push({ ...base, [itemId]: recipeId });
          }
        }
        results.splice(0, results.length, ...next);
      });
      return results;
    }

    function score(result) {
      if (!result || result.reason === "cycle") return Number.POSITIVE_INFINITY;
      const missing = (result.materials || []).reduce((sum, row) => sum + row.missing, 0);
      return missing * 1e6 + (result.machineTotal || 0) * 100 + (result.steps || []).length;
    }

    function explain(best, others) {
      if (!best?.ok) return best?.notes?.[0] || "当前条件无法满足全部目标。";
      const alt = others.find((row) => row.ok && row.machineTotal !== best.machineTotal);
      if (!alt) return `已找到可行路线，生产设备 ${best.machineTotal} 台。`;
      return `推荐方案生产设备 ${best.machineTotal} 台，备选方案 ${alt.machineTotal} 台。优先选择机器更少的路线。`;
    }

    function solve(planInput) {
      const plan = {
        supplies: [],
        targets: [],
        machineTargets: [],
        unlocks: {},
        useUnlocks: true,
        includeFicsmas: false,
        allowFluids: false,
        allowByproducts: false,
        disabledBuildings: [],
        disabledRecipes: [],
        forcedRecipes: {},
        mode: "net",
        ...planInput,
      };

      if (!(plan.targets || []).length && !(plan.machineTargets || []).length) {
        return { ok: false, reason: "empty", notes: ["请先填写目标产量或机器台数。"] };
      }
      if (plan.mode !== "machines" && !(plan.supplies || []).length && plan.requireSupply !== false) {
        return { ok: false, reason: "no-supply", notes: ["现有供给模式下请先填写工厂输入。若只想反推原料，请改用只反推需求。"] };
      }

      const allowed = new Set(data.recipes.filter((recipe) => recipeAllowed(recipe, plan)).map((recipe) => recipe.id));
      const seedTargets = plan.mode === "machines"
        ? (plan.machineTargets || []).flatMap((row) => (recipesById[row.recipeId]?.outputs || []).map((output) => ({ itemId: output.itemId })))
        : plan.targets;
      const needed = collectGraph({ targets: seedTargets }, allowed);
      const multi = choiceItems(needed, allowed);
      const combinations = multi.length <= 6 ? enumerateChoices(multi, allowed) : [{}, ...multi.flatMap((itemId) => {
        return (producedBy[itemId] || []).filter((recipe) => allowed.has(recipe.id)).map((recipe) => ({ [itemId]: recipe.id }));
      })];

      const evaluated = combinations.map((choiceMap) => {
        const result = evaluate(plan, allowed, choiceMap);
        result.choiceMap = choiceMap;
        return result;
      }).sort((a, b) => score(a) - score(b));

      const best = evaluated[0];
      const feasible = evaluated.filter((row) => row.ok);
      const alternatives = [];
      for (const row of feasible) {
        if (row === best) continue;
        const signature = (row.steps || []).map((step) => step.recipeId).sort().join("|");
        if (alternatives.some((item) => item.signature === signature)) continue;
        alternatives.push({ ...row, signature });
        if (alternatives.length >= 2) break;
      }

      return {
        ...best,
        alternatives,
        explanation: explain(best, alternatives),
        allowedRecipeCount: allowed.size,
        provenOptimal: multi.length <= 6,
      };
    }

    const PRESETS = {
      workshop240: {
        name: "240 铁矿车间",
        mode: "net",
        useUnlocks: true,
        unlocks: {
          Schematic_Tutorial1_C: true,
          Schematic_Tutorial1_5_C: true,
          Schematic_Tutorial2_C: true,
          Schematic_2_1_C: true,
          "Schematic_2-1_C": true,
          Schematic_Alternate_Screw_C: true,
        },
        supplies: [{ itemId: "Desc_OreIron_C", perMin: 240 }],
        targets: [
          { itemId: "Desc_IronPlateReinforced_C", perMin: 12 },
          { itemId: "Desc_ModularFrame_C", perMin: 2 },
          { itemId: "Desc_Rotor_C", perMin: 4 },
        ],
      },
      castScrews50: {
        name: "50 铸造螺丝",
        mode: "net",
        useUnlocks: true,
        unlocks: {
          Schematic_Tutorial1_5_C: true,
          Schematic_Tutorial2_C: true,
          Schematic_Alternate_Screw_C: true,
        },
        supplies: [{ itemId: "Desc_IronIngot_C", perMin: 12.5 }],
        targets: [{ itemId: "Desc_IronScrew_C", perMin: 50 }],
      },
    };

    return { solve, PRESETS, recipeAllowed, itemName };
  }

  root.SatisSolver = { createSolver };
})(typeof globalThis !== "undefined" ? globalThis : window);
