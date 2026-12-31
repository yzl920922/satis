(function (root) {
  const cache = {};

  function hash(text) {
    let value = 2166136261;
    const source = String(text || "");
    for (let i = 0; i < source.length; i += 1) {
      value ^= source.charCodeAt(i);
      value = Math.imul(value, 16777619);
    }
    return value >>> 0;
  }

  function clamp(n) {
    return Math.max(0, Math.min(255, Math.round(n)));
  }

  function hexToRgb(hex) {
    const raw = String(hex || "#888888").replace("#", "");
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    return `#${[r, g, b].map((n) => clamp(n).toString(16).padStart(2, "0")).join("")}`;
  }

  function shade(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHex(r + amount, g + amount, b + amount);
  }

  function mix(a, b, t) {
    const left = hexToRgb(a);
    const right = hexToRgb(b);
    return rgbToHex(
      left.r + (right.r - left.r) * t,
      left.g + (right.g - left.g) * t,
      left.b + (right.b - left.b) * t
    );
  }

  const PALETTE = {
    iron: "#6f7c8a",
    copper: "#c46a32",
    steel: "#4d5c6a",
    caterium: "#c49a22",
    aluminum: "#8fa0ad",
    limestone: "#b59a68",
    coal: "#2f3338",
    quartz: "#b089c9",
    sulfur: "#c4ad22",
    uranium: "#4ea336",
    oil: "#3b2a1c",
    water: "#2f7fbf",
    plastic: "#8ea0b0",
    rubber: "#3a3f46",
    sam: "#7a4ad1",
    ficsite: "#e07a2f",
    nuclear: "#8fdb4a",
    biomass: "#6b8f3a",
    wood: "#8a5a32",
    leaf: "#4f8a3a",
    circuit: "#2f6f4f",
    computer: "#3d6d9a",
    ammo: "#b54a32",
    equipment: "#4d6278",
    festive: "#c23b4a",
    generic: "#6d7c8b",
  };

  function familyOf(item) {
    const id = item?.id || "";
    const name = `${item?.nameZh || ""} ${item?.nameEn || ""} ${id}`.toLowerCase();
    if (/iron|铁矿|铁锭|铁板|铁棒|螺丝|强化铁/.test(name) && !/steel|钢/.test(name)) return "iron";
    if (/copper|铜/.test(name)) return "copper";
    if (/steel|钢/.test(name)) return "steel";
    if (/gold|caterium|钦金/.test(name)) return "caterium";
    if (/aluminum|bauxite|铝/.test(name)) return "aluminum";
    if (/stone|limestone|cement|石灰|混凝土|硅/.test(name)) return "limestone";
    if (/coal|煤|焦/.test(name)) return "coal";
    if (/quartz|石英/.test(name)) return "quartz";
    if (/sulfur|硫/.test(name)) return "sulfur";
    if (/uranium|plutonium|ficsonium|铀|钚|镄|核/.test(name)) return "uranium";
    if (/oil|fuel|原油|燃油|燃料|石油/.test(name)) return "oil";
    if (/water|水/.test(name)) return "water";
    if (/plastic|塑料|树脂/.test(name)) return "plastic";
    if (/rubber|橡胶/.test(name)) return "rubber";
    if (/sam/.test(name)) return "sam";
    if (/ficsite|f金/.test(name)) return "ficsite";
    if (/leaf|wood|mycelia|biomass|树叶|木材|菌|生物/.test(name)) return "biomass";
    if (/circuit|电路|计算机|电脑/.test(name)) return "circuit";
    if (item?.category === "ammo") return "ammo";
    if (item?.category === "equipment") return "equipment";
    if (/xmas|ficsmas|candy|snow|gift|圣诞|雪/.test(name)) return "festive";
    if (item?.form === "liquid") return "water";
    if (item?.form === "gas") return "aluminum";
    return "generic";
  }

  function shapeOf(item) {
    const id = item?.id || "";
    const name = `${item?.nameZh || ""} ${item?.nameEn || ""}`;
    if (item?.form === "liquid") return item.id && /Packaged/.test(id) ? "canister" : "flask";
    if (item?.form === "gas") return /Packaged|瓶装|桶装/.test(name) ? "canister" : "tank";
    if (/Ore|矿/.test(name) || item?.raw && item.form === "solid" && /ore|coal|stone|quartz|sulfur|sam|uranium|bauxite|铁矿|铜矿|石灰|煤|石英|硫|铀|铝土|钦金矿|SAM/.test(name + id)) return "ore";
    if (/Ingot|锭/.test(name)) return "ingot";
    if (/Plate|板|梁|散热器/.test(name)) return "plate";
    if (/Rod|棒|杆/.test(name)) return "rod";
    if (/Screw|螺丝/.test(name)) return "screw";
    if (/Wire|电线/.test(name)) return "wire";
    if (/Cable|电缆|线缆/.test(name)) return "cable";
    if (/Pipe|管/.test(name)) return "pipe";
    if (/Screw|螺丝/.test(name)) return "screw";
    if (/Frame|框架/.test(name)) return "frame";
    if (/Rotor|Stator|Motor|转子|定子|马达/.test(name)) return "motor";
    if (/Circuit|电路|限制器/.test(name)) return "circuit";
    if (/Computer|计算机|处理器|振荡器/.test(name)) return "computer";
    if (/Crystal|Diamond|石英晶体|钻石|水晶|碎片|蛞蝓/.test(name)) return "crystal";
    if (/Canister|桶|瓶|罐/.test(name) || /Packaged/.test(id)) return "canister";
    if (/Powder|Dust|粉|火药|焦/.test(name)) return "powder";
    if (/Leaf|Wood|Mycelia|Biomass|树叶|木材|菌|生物质/.test(name)) return "organic";
    if (item?.category === "ammo") return "ammo";
    if (item?.category === "equipment") return "tool";
    if (item?.category === "consumable") return "food";
    if (/Cartridge|数据卡/.test(name)) return "card";
    if (/Gift|礼物|挂饰|花环|星|蝴蝶结/.test(name)) return "gift";
    return "part";
  }

  function svgWrap(inner, uid) {
    return `<svg class="satis-ico" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hi-${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="56" rx="18" ry="4" fill="#1a2430" opacity="0.16"/>
      <g>${inner}</g>
    </svg>`;
  }

  function isoCube(color, uid, mark) {
    const top = shade(color, 38);
    const left = shade(color, -18);
    const right = shade(color, -42);
    return `
      <polygon points="32,10 54,22 32,34 10,22" fill="${top}"/>
      <polygon points="10,22 32,34 32,54 10,42" fill="${left}"/>
      <polygon points="54,22 32,34 32,54 54,42" fill="${right}"/>
      <polygon points="32,12 50,22 32,24 16,22" fill="url(#hi-${uid})" opacity="0.55"/>
      ${mark || ""}
    `;
  }

  function drawOre(color, uid, seed) {
    const spots = [];
    for (let i = 0; i < 5; i += 1) {
      const x = 18 + ((seed >> (i * 3)) % 28);
      const y = 22 + ((seed >> (i * 2 + 1)) % 22);
      spots.push(`<circle cx="${x}" cy="${y}" r="${2 + (i % 2)}" fill="${shade(color, 40)}" opacity="0.7"/>`);
    }
    return `
      <polygon points="10,44 16,26 30,18 46,24 54,38 42,52 22,52" fill="${shade(color, -14)}"/>
      <polygon points="16,40 22,20 40,14 50,28 42,44 24,48" fill="${shade(color, -6)}"/>
      <polygon points="22,20 40,14 44,26 26,30" fill="${shade(color, 30)}"/>
      <polygon points="40,14 50,28 42,34 44,26" fill="${shade(color, -28)}"/>
      ${spots.join("")}
    `;
  }

  function drawIngotBar(color, uid, oy) {
    return `
      <polygon points="12,${36 + oy} 22,${24 + oy} 50,${24 + oy} 42,${36 + oy}" fill="${shade(color, 34)}"/>
      <polygon points="12,${36 + oy} 42,${36 + oy} 42,${46 + oy} 12,${46 + oy}" fill="${shade(color, -16)}"/>
      <polygon points="42,${36 + oy} 50,${24 + oy} 50,${34 + oy} 42,${46 + oy}" fill="${shade(color, -40)}"/>
      <polygon points="20,${28 + oy} 46,${28 + oy} 42,${33 + oy} 18,${33 + oy}" fill="url(#hi-${uid})" opacity="0.65"/>
    `;
  }

  function drawIngot(color, uid) {
    return drawIngotBar(color, uid, -12) + drawIngotBar(color, uid, -2) + drawIngotBar(color, uid, 8);
  }

  function drawPlateLayer(color, y, lift) {
    return `
      <polygon points="7,${y} 32,${y - 11} 57,${y} 32,${y + 11}" fill="${shade(color, 26 + lift)}"/>
      <polygon points="7,${y} 32,${y + 11} 32,${y + 15} 7,${y + 4}" fill="${shade(color, -18)}"/>
      <polygon points="57,${y} 32,${y + 11} 32,${y + 15} 57,${y + 4}" fill="${shade(color, -40)}"/>
      <polygon points="16,${y} 32,${y - 7} 48,${y} 32,${y + 7}" fill="${shade(color, 46)}" opacity="0.35"/>
    `;
  }

  function drawPlate(color, uid) {
    return drawPlateLayer(color, 20, 10) + drawPlateLayer(color, 30, 2) + drawPlateLayer(color, 40, -6);
  }

  function drawRod(color) {
    return `
      <ellipse cx="32" cy="16" rx="10" ry="5" fill="${shade(color, 30)}"/>
      <rect x="22" y="16" width="20" height="34" fill="${color}"/>
      <rect x="22" y="16" width="7" height="34" fill="${shade(color, 22)}"/>
      <rect x="35" y="16" width="7" height="34" fill="${shade(color, -28)}"/>
      <ellipse cx="32" cy="50" rx="10" ry="5" fill="${shade(color, -20)}"/>
    `;
  }

  function drawScrew(color) {
    return `
      <polygon points="24,12 40,12 44,20 20,20" fill="${shade(color, 28)}"/>
      <rect x="26" y="20" width="12" height="30" fill="${color}"/>
      <path d="M26 24 H38 M26 29 H38 M26 34 H38 M26 39 H38 M26 44 H38" stroke="${shade(color, -36)}" stroke-width="1.6"/>
      <polygon points="26,50 38,50 32,56" fill="${shade(color, -18)}"/>
    `;
  }

  function drawWire(color) {
    return `
      <ellipse cx="32" cy="34" rx="18" ry="14" fill="none" stroke="${shade(color, -20)}" stroke-width="6"/>
      <ellipse cx="32" cy="32" rx="18" ry="14" fill="none" stroke="${color}" stroke-width="5"/>
      <ellipse cx="32" cy="30" rx="12" ry="9" fill="none" stroke="${shade(color, 30)}" stroke-width="3"/>
    `;
  }

  function drawCable(color) {
    return `
      <path d="M14 40 C14 20, 50 20, 50 40" fill="none" stroke="${shade(color, -24)}" stroke-width="8" stroke-linecap="round"/>
      <path d="M14 38 C14 20, 50 20, 50 38" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="14" cy="40" r="5" fill="${shade(color, 20)}"/>
      <circle cx="50" cy="40" r="5" fill="${shade(color, -10)}"/>
    `;
  }

  function drawPipe(color) {
    return `
      <rect x="12" y="24" width="40" height="18" rx="3" fill="${color}"/>
      <rect x="12" y="24" width="40" height="6" fill="${shade(color, 28)}"/>
      <rect x="12" y="36" width="40" height="6" fill="${shade(color, -28)}"/>
      <ellipse cx="12" cy="33" rx="5" ry="9" fill="${shade(color, 16)}"/>
      <ellipse cx="52" cy="33" rx="5" ry="9" fill="${shade(color, -30)}"/>
    `;
  }

  function drawFrame(color) {
    return `
      <rect x="14" y="16" width="36" height="34" fill="none" stroke="${color}" stroke-width="6"/>
      <path d="M14 16 L50 50 M50 16 L14 50" stroke="${shade(color, -20)}" stroke-width="3"/>
      <rect x="20" y="22" width="24" height="22" fill="${shade(color, 30)}" opacity="0.25"/>
    `;
  }

  function drawMotor(color, seed) {
    const ring = seed % 2 ? shade(color, 20) : shade(color, -10);
    return `
      <circle cx="32" cy="32" r="18" fill="${shade(color, -18)}"/>
      <circle cx="32" cy="32" r="13" fill="${color}"/>
      <circle cx="32" cy="32" r="6" fill="${ring}"/>
      <rect x="30" y="10" width="4" height="10" fill="${shade(color, 24)}"/>
      <rect x="30" y="44" width="4" height="10" fill="${shade(color, -30)}"/>
      <rect x="10" y="30" width="10" height="4" fill="${shade(color, 24)}"/>
      <rect x="44" y="30" width="10" height="4" fill="${shade(color, -30)}"/>
    `;
  }

  function drawCircuit(color, seed) {
    return `
      <rect x="12" y="16" width="40" height="32" rx="3" fill="${shade(color, -10)}"/>
      <rect x="16" y="20" width="32" height="24" rx="2" fill="${color}"/>
      <circle cx="22" cy="26" r="2.2" fill="${shade(color, 50)}"/>
      <circle cx="42" cy="26" r="2.2" fill="${shade(color, 50)}"/>
      <path d="M20 34 H44 M24 40 H40" stroke="${shade(color, 40)}" stroke-width="1.6"/>
      <rect x="${20 + (seed % 8)}" y="30" width="8" height="6" fill="${shade(color, -30)}"/>
    `;
  }

  function drawComputer(color) {
    return `
      <rect x="12" y="14" width="40" height="28" rx="3" fill="${shade(color, -16)}"/>
      <rect x="16" y="18" width="32" height="20" fill="${shade(color, 18)}"/>
      <rect x="20" y="44" width="24" height="6" rx="1" fill="${color}"/>
      <circle cx="32" cy="28" r="4" fill="${shade(color, -30)}"/>
    `;
  }

  function drawCrystal(color, uid) {
    return `
      <polygon points="32,8 46,24 32,56 18,24" fill="${color}"/>
      <polygon points="32,8 46,24 32,28" fill="${shade(color, 36)}"/>
      <polygon points="32,8 18,24 32,28" fill="${shade(color, 12)}"/>
      <polygon points="32,28 46,24 32,56" fill="${shade(color, -24)}"/>
      <polygon points="32,12 38,22 32,24" fill="url(#hi-${uid})"/>
    `;
  }

  function drawFlask(color, uid) {
    return `
      <rect x="27" y="10" width="10" height="12" rx="2" fill="${shade(color, 20)}"/>
      <path d="M24 22 H40 L48 50 H16 Z" fill="${mix(color, "#ffffff", 0.15)}" stroke="${shade(color, -20)}" stroke-width="1.5"/>
      <path d="M20 40 H44 L48 50 H16 Z" fill="${color}"/>
      <ellipse cx="28" cy="34" rx="4" ry="7" fill="url(#hi-${uid})" opacity="0.5"/>
    `;
  }

  function drawTank(color) {
    return `
      <ellipse cx="32" cy="16" rx="14" ry="6" fill="${shade(color, 26)}"/>
      <rect x="18" y="16" width="28" height="32" fill="${color}"/>
      <rect x="18" y="16" width="8" height="32" fill="${shade(color, 18)}"/>
      <rect x="38" y="16" width="8" height="32" fill="${shade(color, -26)}"/>
      <ellipse cx="32" cy="48" rx="14" ry="6" fill="${shade(color, -18)}"/>
      <rect x="28" y="10" width="8" height="6" fill="${shade(color, 10)}"/>
    `;
  }

  function drawCanister(color) {
    return `
      <rect x="20" y="14" width="24" height="38" rx="4" fill="${color}"/>
      <rect x="20" y="14" width="8" height="38" fill="${shade(color, 22)}"/>
      <rect x="36" y="14" width="8" height="38" fill="${shade(color, -24)}"/>
      <rect x="24" y="10" width="16" height="6" rx="2" fill="${shade(color, 8)}"/>
      <rect x="24" y="26" width="16" height="10" fill="${shade(color, 36)}" opacity="0.35"/>
    `;
  }

  function drawPowder(color, seed) {
    return `
      <ellipse cx="32" cy="44" rx="18" ry="8" fill="${shade(color, -16)}"/>
      <path d="M16 42 Q22 22 32 24 Q44 20 48 42 Z" fill="${color}"/>
      <circle cx="${24 + (seed % 6)}" cy="34" r="3" fill="${shade(color, 28)}"/>
      <circle cx="${34 + (seed % 5)}" cy="30" r="2.4" fill="${shade(color, 40)}"/>
    `;
  }

  function drawOrganic(color) {
    return `
      <ellipse cx="32" cy="36" rx="16" ry="14" fill="${color}"/>
      <path d="M32 18 C40 24, 42 34, 32 46 C22 34, 24 24, 32 18 Z" fill="${shade(color, 24)}"/>
      <path d="M32 20 V46" stroke="${shade(color, -24)}" stroke-width="1.6"/>
    `;
  }

  function drawAmmo(color) {
    return `
      <rect x="26" y="18" width="12" height="30" rx="2" fill="${color}"/>
      <polygon points="26,18 38,18 32,8" fill="${shade(color, 28)}"/>
      <rect x="26" y="40" width="12" height="8" fill="${shade(color, -24)}"/>
      <rect x="28" y="22" width="3" height="14" fill="${shade(color, 30)}"/>
    `;
  }

  function drawTool(color) {
    return `
      <rect x="28" y="10" width="8" height="28" rx="2" fill="${shade(color, 10)}"/>
      <rect x="18" y="34" width="28" height="16" rx="3" fill="${color}"/>
      <circle cx="32" cy="42" r="4" fill="${shade(color, 30)}"/>
    `;
  }

  function drawFood(color) {
    return `
      <ellipse cx="32" cy="36" rx="16" ry="14" fill="${color}"/>
      <ellipse cx="28" cy="30" rx="6" ry="5" fill="${shade(color, 30)}"/>
      <path d="M32 18 C36 22 36 26 32 28" stroke="${shade(color, -20)}" stroke-width="2" fill="none"/>
    `;
  }

  function drawCard(color) {
    return `
      <rect x="16" y="14" width="32" height="38" rx="3" fill="${color}"/>
      <rect x="20" y="20" width="24" height="12" fill="${shade(color, 28)}"/>
      <rect x="20" y="36" width="16" height="3" fill="${shade(color, -20)}"/>
      <rect x="20" y="42" width="20" height="3" fill="${shade(color, -20)}"/>
    `;
  }

  function drawGift(color) {
    return isoCube(color, "gift", `
      <rect x="30" y="16" width="4" height="36" fill="${shade(color, 40)}"/>
      <rect x="14" y="30" width="36" height="4" fill="${shade(color, 40)}"/>
    `);
  }

  function drawPart(color, uid, seed) {
    const variant = seed % 4;
    if (variant === 0) return isoCube(color, uid);
    if (variant === 1) return drawPlate(color, uid);
    if (variant === 2) return drawIngot(color, uid);
    return `
      <polygon points="16,44 22,18 42,14 50,28 46,48 24,52" fill="${color}"/>
      <polygon points="22,18 42,14 40,26 24,28" fill="${shade(color, 30)}"/>
      <polygon points="42,14 50,28 42,32 40,26" fill="${shade(color, -26)}"/>
    `;
  }

  function itemSvg(item) {
    if (!item) return itemSvg({ id: "unknown", nameZh: "未知", form: "solid", category: "part" });
    const key = `item:${item.id}`;
    if (cache[key]) return cache[key];
    const uid = (hash(item.id) % 100000).toString(16);
    const color = PALETTE[familyOf(item)] || PALETTE.generic;
    const shape = shapeOf(item);
    const seed = hash(item.id);
    const drawers = {
      ore: () => drawOre(color, uid, seed),
      ingot: () => drawIngot(color, uid),
      plate: () => drawPlate(color, uid),
      rod: () => drawRod(color),
      screw: () => drawScrew(color),
      wire: () => drawWire(color),
      cable: () => drawCable(color),
      pipe: () => drawPipe(color),
      frame: () => drawFrame(color),
      motor: () => drawMotor(color, seed),
      circuit: () => drawCircuit(color, seed),
      computer: () => drawComputer(color),
      crystal: () => drawCrystal(color, uid),
      flask: () => drawFlask(color, uid),
      tank: () => drawTank(color),
      canister: () => drawCanister(color),
      powder: () => drawPowder(color, seed),
      organic: () => drawOrganic(color),
      ammo: () => drawAmmo(color),
      tool: () => drawTool(color),
      food: () => drawFood(color),
      card: () => drawCard(color),
      gift: () => drawGift(color),
      part: () => drawPart(color, uid, seed),
    };
    cache[key] = svgWrap((drawers[shape] || drawers.part)(), uid);
    return cache[key];
  }

  function buildingColor(building) {
    const kind = building?.kind;
    if (kind === "belt") return "#d4892a";
    if (kind === "pipe") return "#3d8fd1";
    if (kind === "extractor" || kind === "miner") return "#6d7c8b";
    return "#e87722";
  }

  function drawMachine(color, uid, kind) {
    if (kind === "belt") {
      return `
        <rect x="8" y="24" width="48" height="18" rx="3" fill="${shade(color, -16)}"/>
        <rect x="10" y="27" width="44" height="12" fill="${color}"/>
        <circle cx="18" cy="33" r="4" fill="${shade(color, 30)}"/>
        <circle cx="32" cy="33" r="4" fill="${shade(color, 20)}"/>
        <circle cx="46" cy="33" r="4" fill="${shade(color, 10)}"/>
      `;
    }
    if (kind === "pipe") {
      return drawPipe(color);
    }
    if (kind === "extractor" || kind === "miner") {
      return `
        <polygon points="18,46 22,22 42,22 46,46" fill="${color}"/>
        <polygon points="22,22 42,22 38,14 26,14" fill="${shade(color, 24)}"/>
        <rect x="29" y="8" width="6" height="10" fill="${shade(color, -20)}"/>
        <rect x="14" y="46" width="36" height="6" fill="${shade(color, -30)}"/>
      `;
    }
    return `
      <polygon points="12,46 12,26 32,14 52,26 52,46" fill="${shade(color, -8)}"/>
      <polygon points="12,26 32,14 52,26 32,36" fill="${shade(color, 26)}"/>
      <rect x="22" y="32" width="20" height="14" fill="${shade(color, -28)}"/>
      <rect x="26" y="20" width="12" height="8" fill="url(#hi-${uid})"/>
    `;
  }

  function buildingSvg(building) {
    const id = building?.id || "machine";
    const key = `building:${id}`;
    if (cache[key]) return cache[key];
    const uid = (hash(id) % 100000).toString(16);
    cache[key] = svgWrap(drawMachine(buildingColor(building), uid, building?.kind), uid);
    return cache[key];
  }

  function html(svg, size) {
    const px = size || 28;
    return `<span class="ico" style="width:${px}px;height:${px}px">${svg}</span>`;
  }

  root.SatisIcons = {
    itemSvg,
    buildingSvg,
    item(item, size) {
      return html(itemSvg(item), size);
    },
    building(building, size) {
      return html(buildingSvg(building), size);
    },
  };
})(window);
