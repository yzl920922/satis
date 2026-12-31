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

  const C = {
    iron: "#8b98a6",
    copper: "#d07a3c",
    steel: "#6a7a8a",
    caterium: "#e0b43a",
    aluminum: "#c5d0d8",
    limestone: "#d2bc86",
    coal: "#2a3036",
    quartz: "#c49ae0",
    sulfur: "#e0c83a",
    uranium: "#57c247",
    oil: "#2a2118",
    water: "#3aa0e0",
    plastic: "#e6eef4",
    rubber: "#2c3238",
    sam: "#9a5cf0",
    ficsite: "#e8883a",
    wood: "#8a5a32",
    leaf: "#4f9a3a",
    circuit: "#2f8a58",
    computer: "#3d6d9a",
    ammo: "#c04a32",
    equipment: "#4d6278",
    festive: "#d24552",
    concrete: "#cbb98a",
  };

  function svgWrap(inner, uid) {
    return `<svg class="satis-ico" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hi-${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="57.5" rx="16" ry="3.2" fill="#1a2430" opacity="0.16"/>
      <g>${inner}</g>
    </svg>`;
  }

  function rock(points, color, hi) {
    return `<polygon points="${points}" fill="${color}"/>${hi ? `<polygon points="${hi}" fill="${shade(color, 32)}" opacity="0.92"/>` : ""}`;
  }

  function drawOreIron() {
    const color = C.iron;
    return `
      ${rock("7,47 13,29 25,22 34,34 28,50 12,51", shade(color, -20), "13,29 25,22 23,32 15,35")}
      ${rock("25,49 31,26 47,20 57,34 50,52 32,53", color, "31,26 47,20 45,31 35,34")}
      ${rock("18,27 26,12 41,15 42,28 30,32", shade(color, 12), "26,12 41,15 37,23 28,23")}
      <polygon points="36,38 41,34 44,39 39,42" fill="${shade(color, 48)}"/>
      <polygon points="20,40 24,36 27,41 22,43" fill="${shade(color, -36)}"/>
    `;
  }

  function drawOreCopper() {
    const color = C.copper;
    return `
      ${rock("9,47 15,27 29,21 38,34 30,51 13,51", shade(color, -18), "15,27 29,21 27,31 17,34")}
      ${rock("27,49 33,25 51,23 57,38 46,53 30,53", color, "33,25 51,23 47,33 36,36")}
      ${rock("19,25 28,11 43,15 40,28 27,30", shade(color, 14), "28,11 43,15 39,22 30,22")}
      <circle cx="24" cy="37" r="2.1" fill="#3aa38a"/>
      <circle cx="43" cy="40" r="1.8" fill="#2f8f78"/>
      <circle cx="34" cy="30" r="1.5" fill="${shade(color, 42)}"/>
    `;
  }

  function drawOreStone() {
    const color = C.limestone;
    return `
      <polygon points="9,49 15,25 32,18 37,36 24,51" fill="${shade(color, -14)}"/>
      <polygon points="15,25 32,18 30,31 18,34" fill="${shade(color, 30)}"/>
      <polygon points="28,51 34,23 53,21 57,40 44,53" fill="${color}"/>
      <polygon points="34,23 53,21 49,32 36,34" fill="${shade(color, 28)}"/>
      <polygon points="21,23 30,10 45,15 40,26 28,28" fill="${shade(color, 10)}"/>
      <path d="M20 40 H28 M38 42 H48" stroke="${shade(color, -28)}" stroke-width="1.2"/>
    `;
  }

  function drawOreCoal() {
    const color = C.coal;
    return `
      ${rock("7,47 12,27 24,16 34,30 28,51 13,51", shade(color, -6), "12,27 24,16 22,27 14,31")}
      ${rock("24,51 28,23 47,14 58,30 50,53 32,54", color, "28,23 47,14 45,27 34,30")}
      ${rock("17,25 26,9 43,13 40,26 28,30", shade(color, 22), "26,9 43,13 38,20 28,20")}
      <polygon points="37,34 43,29 47,36 40,40" fill="#6a7380"/>
    `;
  }

  function drawOreQuartz() {
    const color = C.quartz;
    return `
      <polygon points="11,51 17,35 27,40 23,53" fill="${shade(color, -22)}"/>
      <polygon points="21,51 28,20 39,16 36,51" fill="${color}"/>
      <polygon points="28,20 39,16 36,28 30,31" fill="${shade(color, 38)}"/>
      <polygon points="34,53 41,14 53,21 48,53" fill="${shade(color, -10)}"/>
      <polygon points="41,14 53,21 48,29 43,27" fill="${shade(color, 30)}"/>
      <polygon points="15,48 22,27 30,32 26,51" fill="${shade(color, 10)}"/>
    `;
  }

  function drawOreBauxite() {
    const rust = "#b45a32";
    return `
      ${rock("9,49 14,29 28,21 36,34 28,53 13,53", shade(rust, -14), "14,29 28,21 26,32 16,34")}
      ${rock("26,51 32,25 51,21 57,38 46,53 30,54", rust, "32,25 51,21 46,32 36,34")}
      ${rock("19,25 28,11 43,15 38,28 26,30", shade(rust, 18), "28,11 43,15 38,22 30,22")}
      <circle cx="33" cy="36" r="2" fill="#e0b070"/>
    `;
  }

  function drawOreCaterium() {
    const gold = C.caterium;
    return `
      ${rock("9,49 15,31 28,25 34,38 26,53 13,53", "#6d5a32", "15,31 28,25 26,34 18,36")}
      <polygon points="22,36 28,16 41,14 47,30 38,43 25,43" fill="${gold}"/>
      <polygon points="28,16 41,14 38,25 30,27" fill="${shade(gold, 38)}"/>
      <polygon points="36,49 42,27 55,30 52,47 42,53" fill="${shade(gold, -14)}"/>
      <circle cx="34" cy="29" r="2.1" fill="${shade(gold, 50)}"/>
    `;
  }

  function drawOreSulfur() {
    const color = C.sulfur;
    return `
      <polygon points="11,51 17,33 30,29 28,51" fill="${shade(color, -18)}"/>
      <polygon points="21,51 28,18 43,16 47,36 36,53" fill="${color}"/>
      <polygon points="28,18 43,16 40,27 32,30" fill="${shade(color, 36)}"/>
      <polygon points="36,51 42,27 57,32 52,51 42,54" fill="${shade(color, -10)}"/>
      <polygon points="17,36 24,21 32,26 28,38" fill="${shade(color, 14)}"/>
    `;
  }

  function drawOreUranium() {
    const rockC = "#3d4a38";
    const glow = C.uranium;
    return `
      ${rock("9,49 15,29 30,23 36,38 26,53 13,53", shade(rockC, -8), "15,29 30,23 28,33 18,36")}
      ${rock("24,51 30,25 49,21 57,36 48,53 32,54", rockC, "30,25 49,21 44,32 34,34")}
      ${rock("19,25 28,11 43,15 40,28 28,30", shade(rockC, 16), "28,11 43,15 38,22 30,22")}
      <polygon points="28,34 36,28 42,36 34,42" fill="${glow}"/>
      <polygon points="36,28 42,36 38,37 34,32" fill="${shade(glow, 40)}"/>
      <circle cx="24" cy="40" r="2" fill="${shade(glow, 20)}"/>
    `;
  }

  function drawOreSam() {
    const color = C.sam;
    return `
      <polygon points="13,51 19,33 30,38 25,53" fill="${shade(color, -20)}"/>
      <polygon points="22,51 30,14 43,19 38,53" fill="${color}"/>
      <polygon points="30,14 43,19 38,29 32,27" fill="${shade(color, 40)}"/>
      <polygon points="36,53 43,23 55,28 50,53" fill="${shade(color, -12)}"/>
      <polygon points="15,46 22,25 30,30 26,49" fill="${shade(color, 12)}"/>
      <polygon points="32,30 36,34 32,40 28,34" fill="${shade(color, 50)}"/>
    `;
  }

  function drawCoke() {
    return `
      ${rock("10,48 16,30 30,24 36,38 26,52 14,52", "#1c2126", "16,30 30,24 28,34 18,36")}
      ${rock("26,50 32,26 50,24 56,38 46,52 30,54", "#2c333a", "32,26 50,24 46,34 36,36")}
      <circle cx="28" cy="40" r="2.4" fill="#4a5560"/>
      <circle cx="40" cy="36" r="1.8" fill="#11161a"/>
    `;
  }

  function drawScrap() {
    return `
      <polygon points="12,44 20,22 34,26 28,48" fill="${shade(C.aluminum, -18)}"/>
      <polygon points="26,46 34,18 50,24 46,48 32,52" fill="${C.aluminum}"/>
      <polygon points="34,18 50,24 46,32 36,30" fill="${shade(C.aluminum, 28)}"/>
      <polygon points="18,36 24,28 30,34 22,42" fill="${shade(C.aluminum, 12)}"/>
    `;
  }

  function drawDrop(color, uid) {
    return `
      <path d="M32 7 C32 7 13 30 13 41 C13 51 21 57 32 57 C43 57 51 51 51 41 C51 30 32 7 32 7 Z" fill="${color}"/>
      <path d="M32 12 C32 12 19 31 19 41 C19 47 24 51 30 52 C23 46 24 37 28 29 Z" fill="${shade(color, 38)}" opacity="0.72"/>
      <ellipse cx="26" cy="34" rx="4" ry="7" fill="url(#hi-${uid})" opacity="0.75"/>
    `;
  }

  function drawBarrel(color, band) {
    return `
      <ellipse cx="32" cy="16" rx="14" ry="6" fill="${shade(color, 30)}"/>
      <rect x="18" y="16" width="28" height="34" fill="${color}"/>
      <rect x="18" y="16" width="8" height="34" fill="${shade(color, 18)}"/>
      <rect x="38" y="16" width="8" height="34" fill="${shade(color, -26)}"/>
      <ellipse cx="32" cy="50" rx="14" ry="6" fill="${shade(color, -18)}"/>
      <rect x="18" y="26" width="28" height="4" fill="${band || shade(color, 40)}"/>
      <rect x="18" y="38" width="28" height="4" fill="${band || shade(color, 40)}"/>
    `;
  }

  function drawTank(color, accent) {
    return `
      <ellipse cx="32" cy="16" rx="13" ry="6" fill="${shade(color, 26)}"/>
      <rect x="19" y="16" width="26" height="32" fill="${color}"/>
      <rect x="19" y="16" width="7" height="32" fill="${shade(color, 18)}"/>
      <rect x="38" y="16" width="7" height="32" fill="${shade(color, -26)}"/>
      <ellipse cx="32" cy="48" rx="13" ry="6" fill="${shade(color, -18)}"/>
      <rect x="28" y="8" width="8" height="8" rx="2" fill="${accent || shade(color, 10)}"/>
      <rect x="24" y="28" width="16" height="8" rx="2" fill="${accent || shade(color, 30)}" opacity="0.75"/>
    `;
  }

  function drawFlask(color, liquid, uid) {
    return `
      <rect x="27" y="8" width="10" height="12" rx="2" fill="${shade(color, 18)}"/>
      <path d="M24 20 H40 L49 50 H15 Z" fill="${mix(color, "#ffffff", 0.35)}" stroke="${shade(color, -10)}" stroke-width="1.4"/>
      <path d="M19 38 H45 L49 50 H15 Z" fill="${liquid}"/>
      <ellipse cx="27" cy="32" rx="3.5" ry="6" fill="url(#hi-${uid})" opacity="0.55"/>
    `;
  }

  function drawIngotBar(color, uid, oy) {
    return `
      <polygon points="11,${34 + oy} 21,${22 + oy} 51,${22 + oy} 43,${34 + oy}" fill="${shade(color, 36)}"/>
      <polygon points="11,${34 + oy} 43,${34 + oy} 43,${44 + oy} 11,${44 + oy}" fill="${shade(color, -14)}"/>
      <polygon points="43,${34 + oy} 51,${22 + oy} 51,${32 + oy} 43,${44 + oy}" fill="${shade(color, -40)}"/>
      <polygon points="19,${26 + oy} 47,${26 + oy} 43,${31 + oy} 17,${31 + oy}" fill="url(#hi-${uid})" opacity="0.7"/>
    `;
  }

  function drawIngot(color, uid) {
    return drawIngotBar(color, uid, -12) + drawIngotBar(color, uid, -2) + drawIngotBar(color, uid, 8);
  }

  function drawSamIngot(uid) {
    return drawIngot(C.sam, uid) + `<polygon points="30,18 34,24 30,30 26,24" fill="${shade(C.sam, 46)}"/>`;
  }

  function drawPlateLayer(color, y, lift) {
    return `
      <polygon points="6,${y} 32,${y - 12} 58,${y} 32,${y + 12}" fill="${shade(color, 28 + lift)}"/>
      <polygon points="6,${y} 32,${y + 12} 32,${y + 16} 6,${y + 4}" fill="${shade(color, -16)}"/>
      <polygon points="58,${y} 32,${y + 12} 32,${y + 16} 58,${y + 4}" fill="${shade(color, -40)}"/>
      <polygon points="16,${y} 32,${y - 8} 48,${y} 32,${y + 8}" fill="${shade(color, 48)}" opacity="0.38"/>
    `;
  }

  function drawPlate(color) {
    return drawPlateLayer(color, 18, 12) + drawPlateLayer(color, 29, 2) + drawPlateLayer(color, 40, -8);
  }

  function drawPlateRivet(color) {
    return `
      ${drawPlate(color)}
      <circle cx="20" cy="30" r="2.2" fill="${shade(color, -42)}"/>
      <circle cx="32" cy="25" r="2.2" fill="${shade(color, -42)}"/>
      <circle cx="44" cy="30" r="2.2" fill="${shade(color, -42)}"/>
      <circle cx="26" cy="36" r="2.2" fill="${shade(color, -42)}"/>
      <circle cx="38" cy="36" r="2.2" fill="${shade(color, -42)}"/>
      <circle cx="20" cy="30" r="0.8" fill="${shade(color, 30)}"/>
      <circle cx="32" cy="25" r="0.8" fill="${shade(color, 30)}"/>
      <circle cx="44" cy="30" r="0.8" fill="${shade(color, 30)}"/>
    `;
  }

  function drawHeatSink() {
    const color = C.aluminum;
    let fins = "";
    for (let i = 0; i < 6; i += 1) {
      const x = 12 + i * 7;
      fins += `<rect x="${x}" y="14" width="4.2" height="34" rx="1" fill="${i % 2 ? shade(color, -16) : color}"/>`;
      fins += `<rect x="${x}" y="14" width="1.4" height="34" fill="${shade(color, 28)}"/>`;
    }
    return `
      <polygon points="10,48 32,38 54,48 32,56" fill="${shade(color, -22)}"/>
      ${fins}
      <rect x="10" y="46" width="44" height="6" fill="${shade(color, -28)}"/>
    `;
  }

  function drawBeam(color) {
    return `
      <polygon points="10,22 32,12 54,22 32,32" fill="${shade(color, 28)}"/>
      <polygon points="10,22 32,32 32,50 10,40" fill="${shade(color, -16)}"/>
      <polygon points="54,22 32,32 32,50 54,40" fill="${shade(color, -38)}"/>
      <polygon points="18,24 32,18 46,24 32,30" fill="${shade(color, 10)}"/>
      <polygon points="18,24 32,30 32,46 18,40" fill="${shade(color, -24)}"/>
      <polygon points="46,24 32,30 32,46 46,40" fill="${shade(color, -44)}"/>
    `;
  }

  function drawBeamConcrete() {
    const color = C.concrete;
    const steel = C.steel;
    return `
      <polygon points="8,24 32,12 56,24 32,36" fill="${shade(color, 24)}"/>
      <polygon points="8,24 32,36 32,52 8,40" fill="${shade(color, -14)}"/>
      <polygon points="56,24 32,36 32,52 56,40" fill="${shade(color, -32)}"/>
      <polygon points="18,26 32,20 46,26 32,32" fill="${shade(steel, 20)}"/>
      <polygon points="18,26 32,32 32,46 18,40" fill="${steel}"/>
      <polygon points="46,26 32,32 32,46 46,40" fill="${shade(steel, -28)}"/>
    `;
  }

  function drawRod(color) {
    return `
      <ellipse cx="24" cy="16" rx="7" ry="4" fill="${shade(color, 30)}"/>
      <rect x="17" y="16" width="14" height="34" fill="${color}"/>
      <rect x="17" y="16" width="5" height="34" fill="${shade(color, 22)}"/>
      <ellipse cx="24" cy="50" rx="7" ry="4" fill="${shade(color, -20)}"/>
      <ellipse cx="42" cy="20" rx="7" ry="4" fill="${shade(color, 24)}"/>
      <rect x="35" y="20" width="14" height="30" fill="${shade(color, -6)}"/>
      <rect x="35" y="20" width="5" height="30" fill="${shade(color, 16)}"/>
      <ellipse cx="42" cy="50" rx="7" ry="4" fill="${shade(color, -24)}"/>
    `;
  }

  function drawScrew(color) {
    const one = (x, y, s) => `
      <polygon points="${x - 8 * s},${y} ${x + 8 * s},${y} ${x + 9 * s},${y + 6 * s} ${x - 9 * s},${y + 6 * s}" fill="${shade(color, 30)}"/>
      <rect x="${x - 5 * s}" y="${y + 6 * s}" width="${10 * s}" height="${22 * s}" fill="${color}"/>
      <path d="M${x - 5 * s} ${y + 10 * s} H${x + 5 * s} M${x - 5 * s} ${y + 14 * s} H${x + 5 * s} M${x - 5 * s} ${y + 18 * s} H${x + 5 * s} M${x - 5 * s} ${y + 22 * s} H${x + 5 * s}" stroke="${shade(color, -36)}" stroke-width="1.3"/>
      <polygon points="${x - 5 * s},${y + 28 * s} ${x + 5 * s},${y + 28 * s} ${x},${y + 34 * s}" fill="${shade(color, -16)}"/>
      <rect x="${x - 2 * s}" y="${y + 1.5 * s}" width="${4 * s}" height="${2.4 * s}" fill="${shade(color, -20)}"/>
    `;
    return one(22, 9, 0.82) + one(41, 15, 0.82) + one(30, 21, 1);
  }

  function drawWire(color) {
    return `
      <ellipse cx="32" cy="34" rx="18" ry="12" fill="${shade(color, -18)}"/>
      <ellipse cx="32" cy="30" rx="18" ry="12" fill="${color}"/>
      <ellipse cx="32" cy="30" rx="10" ry="6" fill="${shade(color, -30)}"/>
      <ellipse cx="32" cy="28" rx="7" ry="4" fill="${shade(color, 20)}"/>
      <path d="M46 24 C54 20 56 34 48 40" fill="none" stroke="${shade(color, 10)}" stroke-width="3"/>
    `;
  }

  function drawCable(color) {
    return `
      <ellipse cx="32" cy="36" rx="20" ry="13" fill="${shade(color, -22)}"/>
      <ellipse cx="32" cy="32" rx="20" ry="13" fill="${color}"/>
      <ellipse cx="32" cy="32" rx="11" ry="7" fill="${shade(color, -34)}"/>
      <ellipse cx="32" cy="30" rx="7" ry="4" fill="${shade(color, 16)}"/>
      <path d="M48 24 C58 18 60 36 50 42" fill="none" stroke="${shade(color, 8)}" stroke-width="4"/>
    `;
  }

  function drawAutoWire() {
    return drawCable("#3d6d9a") + `<rect x="26" y="22" width="12" height="8" rx="1" fill="#d4a62a"/>`;
  }

  function drawPipe(color) {
    return `
      <rect x="10" y="22" width="36" height="20" rx="3" fill="${color}"/>
      <rect x="10" y="22" width="36" height="6" fill="${shade(color, 28)}"/>
      <rect x="10" y="36" width="36" height="6" fill="${shade(color, -26)}"/>
      <ellipse cx="46" cy="32" rx="8" ry="12" fill="${shade(color, -18)}"/>
      <ellipse cx="46" cy="32" rx="4.5" ry="7" fill="${shade(color, 24)}"/>
      <ellipse cx="10" cy="32" rx="6" ry="10" fill="${shade(color, 12)}"/>
    `;
  }

  function drawConcrete(color) {
    const block = (x, y) => `
      <polygon points="${x + 10},${y} ${x + 20},${y + 6} ${x + 10},${y + 12} ${x},${y + 6}" fill="${shade(color, 26)}"/>
      <polygon points="${x},${y + 6} ${x + 10},${y + 12} ${x + 10},${y + 22} ${x},${y + 16}" fill="${color}"/>
      <polygon points="${x + 20},${y + 6} ${x + 10},${y + 12} ${x + 10},${y + 22} ${x + 20},${y + 16}" fill="${shade(color, -28)}"/>
    `;
    return block(12, 28) + block(32, 28) + block(22, 16);
  }

  function drawFrame(color) {
    return `
      <polygon points="32,10 54,22 32,34 10,22" fill="${shade(color, 26)}"/>
      <polygon points="10,22 32,34 32,54 10,42" fill="${shade(color, -16)}"/>
      <polygon points="54,22 32,34 32,54 54,42" fill="${shade(color, -38)}"/>
      <polygon points="32,18 46,26 32,34 18,26" fill="#eef2f5"/>
      <polygon points="18,26 32,34 32,48 18,40" fill="${shade(color, 8)}"/>
      <polygon points="46,26 32,34 32,48 46,40" fill="${shade(color, -22)}"/>
    `;
  }

  function drawFrameHeavy(color) {
    return drawFrame(color) + `
      <rect x="28" y="14" width="8" height="8" fill="${shade(color, 20)}"/>
      <rect x="14" y="30" width="6" height="10" fill="${shade(color, -8)}"/>
      <rect x="44" y="30" width="6" height="10" fill="${shade(color, -28)}"/>
    `;
  }

  function drawFrameFused(color) {
    return drawFrame(color) + `
      <path d="M18 28 L32 36 L46 28" fill="none" stroke="${shade(color, 40)}" stroke-width="2"/>
      <circle cx="32" cy="36" r="2.4" fill="#f0d24a"/>
    `;
  }

  function drawRotor(color) {
    return `
      <circle cx="32" cy="32" r="18" fill="${shade(color, -16)}"/>
      <circle cx="32" cy="32" r="7" fill="${shade(color, 20)}"/>
      <polygon points="32,12 37,28 32,32 27,28" fill="${color}"/>
      <polygon points="52,32 36,37 32,32 36,27" fill="${shade(color, -8)}"/>
      <polygon points="32,52 27,36 32,32 37,36" fill="${color}"/>
      <polygon points="12,32 28,27 32,32 28,37" fill="${shade(color, 10)}"/>
    `;
  }

  function drawStator(color) {
    return `
      <circle cx="32" cy="32" r="20" fill="${shade(color, -20)}"/>
      <circle cx="32" cy="32" r="14" fill="${color}"/>
      <circle cx="32" cy="32" r="7" fill="${shade(color, -30)}"/>
      <rect x="30" y="10" width="4" height="10" fill="${shade(color, 24)}"/>
      <rect x="30" y="44" width="4" height="10" fill="${shade(color, -24)}"/>
      <rect x="10" y="30" width="10" height="4" fill="${shade(color, 24)}"/>
      <rect x="44" y="30" width="10" height="4" fill="${shade(color, -24)}"/>
    `;
  }

  function drawMotor(color) {
    return `
      <rect x="14" y="20" width="30" height="26" rx="6" fill="${color}"/>
      <rect x="14" y="20" width="30" height="8" rx="4" fill="${shade(color, 22)}"/>
      <rect x="44" y="28" width="10" height="10" fill="${shade(color, -20)}"/>
      <circle cx="29" cy="33" r="7" fill="${shade(color, -28)}"/>
      <circle cx="29" cy="33" r="3" fill="${shade(color, 30)}"/>
    `;
  }

  function drawTurboMotor(color) {
    return drawMotor(color) + `<ellipse cx="22" cy="18" rx="8" ry="4" fill="${shade(color, 30)}"/>`;
  }

  function drawCircuit(color, accent) {
    return `
      <rect x="10" y="16" width="44" height="34" rx="3" fill="${shade(color, -12)}"/>
      <rect x="14" y="20" width="36" height="26" rx="2" fill="${color}"/>
      <circle cx="20" cy="26" r="2" fill="${shade(color, 50)}"/>
      <circle cx="44" cy="26" r="2" fill="${shade(color, 50)}"/>
      <circle cx="20" cy="40" r="2" fill="${shade(color, 50)}"/>
      <circle cx="44" cy="40" r="2" fill="${shade(color, 50)}"/>
      <path d="M22 32 H42 M24 38 H40" stroke="${shade(color, 40)}" stroke-width="1.6"/>
      <rect x="26" y="28" width="12" height="8" fill="${accent || shade(color, -28)}"/>
    `;
  }

  function drawComputer(color) {
    return `
      <rect x="12" y="12" width="40" height="28" rx="3" fill="${shade(color, -16)}"/>
      <rect x="16" y="16" width="32" height="20" fill="${shade(color, 22)}"/>
      <rect x="20" y="42" width="24" height="6" rx="1" fill="${color}"/>
      <rect x="24" y="48" width="16" height="3" fill="${shade(color, -20)}"/>
      <circle cx="32" cy="26" r="4" fill="${shade(color, -28)}"/>
    `;
  }

  function drawCrystal(color, uid) {
    return `
      <polygon points="32,6 48,24 32,56 16,24" fill="${color}"/>
      <polygon points="32,6 48,24 32,28" fill="${shade(color, 38)}"/>
      <polygon points="32,6 16,24 32,28" fill="${shade(color, 14)}"/>
      <polygon points="32,28 48,24 32,56" fill="${shade(color, -24)}"/>
      <polygon points="32,12 38,22 32,24" fill="url(#hi-${uid})"/>
    `;
  }

  function drawDiamond(uid) {
    return `
      <polygon points="32,10 50,26 32,54 14,26" fill="#e8eef4"/>
      <polygon points="32,10 50,26 32,28" fill="#ffffff"/>
      <polygon points="32,10 14,26 32,28" fill="#d5dee8"/>
      <polygon points="32,28 50,26 32,54" fill="#c5d0dc"/>
      <polygon points="32,16 40,26 32,28" fill="url(#hi-${uid})"/>
    `;
  }

  function drawPowder(color) {
    return `
      <ellipse cx="32" cy="46" rx="18" ry="7" fill="${shade(color, -18)}"/>
      <path d="M14 44 Q20 22 32 24 Q46 18 50 44 Z" fill="${color}"/>
      <circle cx="24" cy="34" r="3" fill="${shade(color, 28)}"/>
      <circle cx="38" cy="30" r="2.4" fill="${shade(color, 42)}"/>
    `;
  }

  function drawLeaf(color) {
    return `
      <path d="M32 10 C46 18 50 34 32 54 C14 34 18 18 32 10 Z" fill="${color}"/>
      <path d="M32 14 C40 22 42 34 32 50" fill="none" stroke="${shade(color, -24)}" stroke-width="1.6"/>
      <path d="M32 22 L40 28 M32 30 L24 36 M32 38 L40 42" stroke="${shade(color, -20)}" stroke-width="1.3"/>
    `;
  }

  function drawLog(color) {
    return `
      <ellipse cx="18" cy="32" rx="8" ry="12" fill="${shade(color, 18)}"/>
      <rect x="18" y="20" width="30" height="24" fill="${color}"/>
      <ellipse cx="48" cy="32" rx="8" ry="12" fill="${shade(color, -22)}"/>
      <ellipse cx="18" cy="32" rx="4" ry="6" fill="${shade(color, 36)}"/>
      <path d="M22 24 H44 M22 40 H44" stroke="${shade(color, -18)}" stroke-width="1.4"/>
    `;
  }

  function drawMycelia(color) {
    return `
      <path d="M18 50 C16 30 24 18 32 14 C40 20 48 34 46 50" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
      <path d="M24 48 C28 32 30 24 34 18" fill="none" stroke="${shade(color, 20)}" stroke-width="3"/>
      <circle cx="32" cy="14" r="4" fill="${shade(color, 28)}"/>
      <circle cx="20" cy="28" r="3" fill="${shade(color, -10)}"/>
      <circle cx="44" cy="32" r="3.2" fill="${shade(color, 12)}"/>
    `;
  }

  function drawBiomass(color) {
    return `
      <polygon points="32,12 52,24 32,36 12,24" fill="${shade(color, 24)}"/>
      <polygon points="12,24 32,36 32,52 12,40" fill="${color}"/>
      <polygon points="52,24 32,36 32,52 52,40" fill="${shade(color, -26)}"/>
      <path d="M22 28 C26 22 30 30 34 24 C38 20 42 28 40 32" fill="none" stroke="${shade(color, 40)}" stroke-width="2"/>
    `;
  }

  function drawPellet(color) {
    return `
      <ellipse cx="22" cy="28" rx="8" ry="6" fill="${shade(color, 10)}"/>
      <ellipse cx="40" cy="26" rx="8" ry="6" fill="${color}"/>
      <ellipse cx="30" cy="40" rx="9" ry="7" fill="${shade(color, -12)}"/>
      <ellipse cx="20" cy="26" rx="3" ry="2" fill="#ffffff" opacity="0.55"/>
    `;
  }

  function drawRubber(color) {
    return `
      <polygon points="10,40 22,18 50,18 42,40" fill="${shade(color, 28)}"/>
      <polygon points="10,40 42,40 42,50 10,50" fill="${color}"/>
      <polygon points="42,40 50,18 50,28 42,50" fill="${shade(color, -28)}"/>
      <polygon points="12,28 24,12 48,14 40,30" fill="${shade(color, 16)}"/>
      <polygon points="20,16 44,18 40,24 18,22" fill="${shade(color, 36)}" opacity="0.5"/>
    `;
  }

  function drawCanister(color, liquid) {
    return `
      <rect x="20" y="14" width="24" height="38" rx="4" fill="${shade(color, 8)}"/>
      <rect x="20" y="14" width="8" height="38" fill="${shade(color, 24)}"/>
      <rect x="36" y="14" width="8" height="38" fill="${shade(color, -22)}"/>
      <rect x="24" y="10" width="16" height="6" rx="2" fill="${shade(color, 4)}"/>
      <rect x="24" y="26" width="16" height="14" rx="2" fill="${liquid || shade(color, 36)}"/>
    `;
  }

  function drawAmmo(color, tip) {
    return `
      <rect x="26" y="18" width="12" height="30" rx="2" fill="${color}"/>
      <polygon points="26,18 38,18 32,8" fill="${tip || shade(color, 28)}"/>
      <rect x="26" y="40" width="12" height="8" fill="${shade(color, -24)}"/>
      <rect x="28" y="22" width="3" height="14" fill="${shade(color, 30)}"/>
    `;
  }

  function drawRebar(tip) {
    return `${drawRod(C.iron)}<polygon points="40,10 50,20 40,24" fill="${tip || C.ammo}"/>`;
  }

  function drawNobelisk(body, band) {
    return `
      <circle cx="32" cy="34" r="16" fill="${body}"/>
      <circle cx="26" cy="28" r="5" fill="${shade(body, 30)}"/>
      <rect x="30" y="12" width="4" height="10" fill="#3a332c"/>
      <circle cx="32" cy="12" r="3" fill="${band || "#d4a62a"}"/>
      <rect x="18" y="32" width="28" height="4" fill="${band || shade(body, -20)}"/>
    `;
  }

  function drawBattery(color) {
    return `
      <rect x="18" y="16" width="28" height="38" rx="3" fill="${color}"/>
      <rect x="26" y="10" width="12" height="6" rx="1" fill="${shade(color, 20)}"/>
      <rect x="22" y="24" width="20" height="8" fill="${shade(color, 36)}"/>
      <rect x="22" y="36" width="20" height="4" fill="${shade(color, -20)}"/>
    `;
  }

  function drawNuclearRod(color) {
    return `
      <rect x="26" y="10" width="12" height="44" rx="3" fill="${shade(color, -10)}"/>
      <rect x="28" y="14" width="8" height="36" fill="${color}"/>
      <rect x="24" y="20" width="16" height="4" fill="${shade(color, 30)}"/>
      <rect x="24" y="32" width="16" height="4" fill="${shade(color, 30)}"/>
      <rect x="24" y="44" width="16" height="4" fill="${shade(color, 30)}"/>
    `;
  }

  function drawCard(color, stripe) {
    return `
      <rect x="16" y="12" width="32" height="40" rx="3" fill="${color}"/>
      <rect x="20" y="18" width="24" height="12" fill="${stripe || shade(color, 28)}"/>
      <rect x="20" y="36" width="16" height="3" fill="${shade(color, -20)}"/>
      <rect x="20" y="42" width="20" height="3" fill="${shade(color, -20)}"/>
    `;
  }

  function drawGift(color) {
    return `
      <polygon points="32,12 52,22 32,32 12,22" fill="${shade(color, 28)}"/>
      <polygon points="12,22 32,32 32,52 12,42" fill="${color}"/>
      <polygon points="52,22 32,32 32,52 52,42" fill="${shade(color, -28)}"/>
      <rect x="30" y="16" width="4" height="34" fill="${shade(color, 42)}"/>
      <rect x="14" y="30" width="36" height="4" fill="${shade(color, 42)}"/>
    `;
  }

  function drawToolHandle(color) {
    return `
      <rect x="28" y="10" width="8" height="28" rx="2" fill="${shade(color, 10)}"/>
      <rect x="16" y="34" width="32" height="16" rx="3" fill="${color}"/>
      <circle cx="32" cy="42" r="4" fill="${shade(color, 30)}"/>
    `;
  }

  function drawFood(color) {
    return `
      <ellipse cx="32" cy="38" rx="16" ry="14" fill="${color}"/>
      <ellipse cx="27" cy="32" rx="6" ry="5" fill="${shade(color, 30)}"/>
      <path d="M32 16 C36 22 36 26 32 28" stroke="${shade(color, -20)}" stroke-width="2" fill="none"/>
    `;
  }

  function drawFilter(color) {
    return `
      <rect x="20" y="12" width="24" height="40" rx="6" fill="${color}"/>
      <rect x="24" y="18" width="16" height="8" fill="${shade(color, 30)}"/>
      <path d="M24 32 H40 M24 38 H40 M24 44 H40" stroke="${shade(color, -24)}" stroke-width="1.6"/>
    `;
  }

  function drawRemains(color) {
    return `
      <ellipse cx="32" cy="36" rx="18" ry="14" fill="${color}"/>
      <ellipse cx="24" cy="30" rx="6" ry="5" fill="${shade(color, 24)}"/>
      <circle cx="40" cy="34" r="3" fill="${shade(color, -24)}"/>
      <path d="M18 42 C24 48 40 48 46 40" fill="none" stroke="${shade(color, -20)}" stroke-width="2"/>
    `;
  }

  function drawCapsule(liquid) {
    return `
      <rect x="24" y="10" width="16" height="44" rx="8" fill="#dfe6ec"/>
      <rect x="24" y="28" width="16" height="26" rx="8" fill="${liquid}"/>
      <rect x="28" y="14" width="8" height="8" rx="2" fill="#ffffff" opacity="0.7"/>
    `;
  }

  function drawSphere(color, ring) {
    return `
      <circle cx="32" cy="34" r="16" fill="${color}"/>
      <circle cx="26" cy="28" r="5" fill="${shade(color, 36)}"/>
      <ellipse cx="32" cy="34" rx="20" ry="7" fill="none" stroke="${ring || shade(color, 20)}" stroke-width="2.2"/>
    `;
  }

  function drawSloop(uid) {
    return `
      <path d="M18 40 C18 18 46 18 46 34 C46 46 28 50 22 40 C18 34 28 22 40 26" fill="none" stroke="#d4a62a" stroke-width="6" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="5" fill="#f0d24a"/>
      <ellipse cx="28" cy="28" rx="3" ry="2" fill="url(#hi-${uid})"/>
    `;
  }

  function drawCart(color) {
    return `
      <rect x="12" y="24" width="36" height="16" rx="3" fill="${color}"/>
      <rect x="16" y="18" width="18" height="10" fill="${shade(color, 20)}"/>
      <circle cx="20" cy="44" r="5" fill="#2c3238"/>
      <circle cx="42" cy="44" r="5" fill="#2c3238"/>
    `;
  }

  function drawPasta() {
    return `
      <rect x="16" y="18" width="32" height="30" rx="4" fill="${C.copper}"/>
      <path d="M22 26 C28 22 28 34 34 30 C40 26 40 38 46 34" fill="none" stroke="${shade(C.copper, 30)}" stroke-width="3"/>
      <path d="M22 34 C28 30 28 42 34 38 C40 34 40 46 46 42" fill="none" stroke="${shade(C.copper, -16)}" stroke-width="3"/>
    `;
  }

  function drawTrigon() {
    return `
      <polygon points="32,10 54,48 10,48" fill="${C.ficsite}"/>
      <polygon points="32,10 54,48 32,40" fill="${shade(C.ficsite, -18)}"/>
      <polygon points="32,18 46,42 18,42" fill="${shade(C.ficsite, 28)}"/>
    `;
  }

  function drawConnector() {
    return `
      <rect x="18" y="20" width="28" height="24" rx="3" fill="${C.steel}"/>
      <rect x="14" y="26" width="6" height="4" fill="${C.caterium}"/>
      <rect x="14" y="34" width="6" height="4" fill="${C.caterium}"/>
      <rect x="44" y="26" width="6" height="4" fill="${C.caterium}"/>
      <rect x="44" y="34" width="6" height="4" fill="${C.caterium}"/>
      <rect x="26" y="28" width="12" height="8" fill="${shade(C.steel, 24)}"/>
    `;
  }

  function drawCooling() {
    return `
      <rect x="14" y="18" width="36" height="28" rx="3" fill="${C.aluminum}"/>
      <rect x="18" y="22" width="6" height="20" fill="${shade(C.aluminum, -16)}"/>
      <rect x="28" y="22" width="6" height="20" fill="${shade(C.aluminum, -8)}"/>
      <rect x="38" y="22" width="6" height="20" fill="${shade(C.aluminum, -16)}"/>
      <rect x="22" y="12" width="6" height="8" fill="${C.water}"/>
      <rect x="36" y="12" width="6" height="8" fill="${C.water}"/>
    `;
  }

  function drawRadio() {
    return `
      <rect x="14" y="22" width="36" height="26" rx="3" fill="${C.computer}"/>
      <rect x="18" y="26" width="20" height="12" fill="${shade(C.computer, 24)}"/>
      <circle cx="44" cy="32" r="4" fill="#d4a62a"/>
      <rect x="30" y="10" width="3" height="14" fill="${C.steel}"/>
      <circle cx="31.5" cy="10" r="3" fill="#c04a32"/>
    `;
  }

  function drawCube() {
    return `
      <polygon points="32,10 54,22 32,34 10,22" fill="#9ad0ff"/>
      <polygon points="10,22 32,34 32,54 10,42" fill="#3a7ad1"/>
      <polygon points="54,22 32,34 32,54 54,42" fill="#2458a0"/>
      <circle cx="32" cy="34" r="5" fill="#e8f4ff"/>
    `;
  }

  function drawWaste(color) {
    return `${drawBarrel("#4a5560", color)}<circle cx="32" cy="34" r="6" fill="${color}" opacity="0.9"/>`;
  }

  function drawPelletNuclear(color) {
    return `
      <ellipse cx="24" cy="30" rx="7" ry="10" fill="${color}"/>
      <ellipse cx="40" cy="28" rx="7" ry="10" fill="${shade(color, -10)}"/>
      <ellipse cx="32" cy="42" rx="8" ry="10" fill="${shade(color, 12)}"/>
    `;
  }

  function drawFluctuator() {
    return `${drawFrame(C.sam)}<polygon points="32,22 38,32 32,42 26,32" fill="${shade(C.sam, 40)}"/>`;
  }

  function drawOscillator(color) {
    return `${drawComputer(color)}<polygon points="32,18 38,26 32,34 26,26" fill="${C.quartz}"/>`;
  }

  function drawServer() {
    return `
      <rect x="16" y="10" width="32" height="44" rx="3" fill="#2a3a4c"/>
      <rect x="20" y="16" width="24" height="8" fill="#3d6d9a"/>
      <rect x="20" y="28" width="24" height="8" fill="#3d6d9a"/>
      <rect x="20" y="40" width="24" height="8" fill="#3d6d9a"/>
      <circle cx="40" cy="20" r="1.6" fill="#7ad07a"/>
      <circle cx="40" cy="32" r="1.6" fill="#7ad07a"/>
    `;
  }

  function drawMagnet() {
    return `
      <path d="M18 20 V36 A14 14 0 0 0 46 36 V20" fill="none" stroke="#c04a32" stroke-width="8"/>
      <rect x="14" y="16" width="10" height="10" fill="#dfe6ec"/>
      <rect x="40" y="16" width="10" height="10" fill="#dfe6ec"/>
    `;
  }

  function drawEngine() {
    return `${drawMotor(C.steel)}<rect x="18" y="14" width="10" height="8" fill="${C.copper}"/><rect x="32" y="14" width="10" height="8" fill="${C.copper}"/>`;
  }

  function drawRocket() {
    return `
      <polygon points="32,8 44,28 44,46 20,46 20,28" fill="#c5d0d8"/>
      <polygon points="32,8 44,28 32,28" fill="#ffffff"/>
      <polygon points="20,46 32,56 44,46" fill="#c04a32"/>
      <rect x="28" y="32" width="8" height="10" fill="#3a7ad1"/>
    `;
  }

  function drawBioSculptor() {
    return `
      <ellipse cx="32" cy="40" rx="16" ry="12" fill="#6b8f3a"/>
      <ellipse cx="32" cy="28" rx="12" ry="10" fill="#8fbf4a"/>
      <circle cx="32" cy="24" r="5" fill="#d4e8a0"/>
    `;
  }

  function drawDirector() {
    return `
      <rect x="12" y="20" width="40" height="28" rx="3" fill="#3d4a5c"/>
      <rect x="16" y="24" width="18" height="12" fill="#7ad0e0"/>
      <circle cx="44" cy="34" r="6" fill="#d4a62a"/>
      <rect x="20" y="40" width="24" height="4" fill="#8a98a8"/>
    `;
  }

  function drawAlienMatrix() {
    return `
      <polygon points="32,8 52,32 32,56 12,32" fill="#7a4ad1"/>
      <polygon points="32,8 52,32 32,32" fill="#b08af0"/>
      <circle cx="32" cy="32" r="6" fill="#f0d24a"/>
    `;
  }

  function drawControlRod() {
    return `
      ${drawRod(C.steel)}
      <ellipse cx="32" cy="18" rx="14" ry="6" fill="none" stroke="${C.caterium}" stroke-width="3"/>
      <ellipse cx="32" cy="30" rx="14" ry="6" fill="none" stroke="${C.caterium}" stroke-width="3"/>
    `;
  }

  function drawSolidBiofuel() {
    return `
      <rect x="16" y="22" width="32" height="24" rx="3" fill="#6b5a32"/>
      <rect x="16" y="22" width="32" height="8" fill="#8a7440"/>
      <path d="M22 36 H42" stroke="#c4b070" stroke-width="2"/>
    `;
  }

  function drawCompactedCoal() {
    return `
      <polygon points="12,40 20,18 50,18 44,40" fill="#2a3036"/>
      <polygon points="12,40 44,40 44,50 12,50" fill="#1c2126"/>
      <polygon points="44,40 50,18 50,28 44,50" fill="#11161a"/>
      <polygon points="20,24 42,24 40,32 18,32" fill="#4a5560"/>
    `;
  }

  function liquidOf(item) {
    const name = `${item?.nameZh || ""} ${item?.nameEn || ""} ${item?.id || ""}`;
    if (/水|Water/.test(name)) return C.water;
    if (/原油|Oil/.test(name) && !/残渣|Residue/.test(name)) return "#1d1712";
    if (/残渣|Residue/.test(name)) return "#3a2a18";
    if (/火箭|Rocket/.test(name)) return "#d45422";
    if (/电离|Ionized/.test(name)) return "#3a7ad1";
    if (/涡轮|Turbo/.test(name)) return "#d47a22";
    if (/燃料|Fuel|Biofuel/.test(name)) return "#c47a22";
    if (/硝酸|Nitric/.test(name)) return "#8fbf3a";
    if (/硫酸|Sulfuric/.test(name)) return "#c4ad22";
    if (/氧化铝|Alumina/.test(name)) return "#d8c27a";
    if (/硅|Silica/.test(name)) return "#b7c4ce";
    if (/氮|Nitrogen/.test(name)) return "#9eb6c8";
    return "#6d8aa0";
  }

  function drawItem(item, uid) {
    const id = item?.id || "";
    const name = `${item?.nameZh || ""} ${item?.nameEn || ""} ${id}`;
    const DRAW = {
      Desc_OreIron_C: drawOreIron,
      Desc_OreCopper_C: drawOreCopper,
      Desc_Stone_C: drawOreStone,
      Desc_Coal_C: drawOreCoal,
      Desc_RawQuartz_C: drawOreQuartz,
      Desc_OreBauxite_C: drawOreBauxite,
      Desc_OreGold_C: drawOreCaterium,
      Desc_Sulfur_C: drawOreSulfur,
      Desc_OreUranium_C: drawOreUranium,
      Desc_SAM_C: drawOreSam,
      Desc_Water_C: () => drawDrop(C.water, uid),
      Desc_LiquidOil_C: () => drawBarrel(C.oil, "#c4a15a"),
      Desc_NitrogenGas_C: () => drawTank("#9eb6c8", "#dfe8ef"),
      Desc_HeavyOilResidue_C: () => drawFlask("#8a8178", "#2a2118", uid),
      Desc_LiquidFuel_C: () => drawFlask("#c4b08a", "#c47a22", uid),
      Desc_LiquidTurboFuel_C: () => drawFlask("#c4b08a", "#d45a22", uid),
      Desc_LiquidBiofuel_C: () => drawFlask("#c4b08a", "#6b8f3a", uid),
      Desc_NitricAcid_C: () => drawFlask("#c4b08a", "#7aa82a", uid),
      Desc_SulfuricAcid_C: () => drawFlask("#c4b08a", "#c4ad22", uid),
      Desc_AluminaSolution_C: () => drawFlask("#c4b08a", "#d8c27a", uid),
      Desc_DissolvedSilica_C: () => drawFlask("#c4b08a", "#b7c4ce", uid),
      Desc_RocketFuel_C: () => drawTank("#c45a2a", "#f0c08a"),
      Desc_IonizedFuel_C: () => drawTank("#3a7ad1", "#9ad0ff"),
      Desc_QuantumEnergy_C: () => drawDrop("#f0d24a", uid),
      Desc_DarkEnergy_C: () => drawDrop("#3a2a58", uid),
      Desc_IronIngot_C: () => drawIngot(C.iron, uid),
      Desc_CopperIngot_C: () => drawIngot(C.copper, uid),
      Desc_SteelIngot_C: () => drawIngot(C.steel, uid),
      Desc_GoldIngot_C: () => drawIngot(C.caterium, uid),
      Desc_AluminumIngot_C: () => drawIngot(C.aluminum, uid),
      Desc_FicsiteIngot_C: () => drawIngot(C.ficsite, uid),
      Desc_SAMIngot_C: () => drawSamIngot(uid),
      Desc_IronPlate_C: () => drawPlate(C.iron),
      Desc_CopperSheet_C: () => drawPlate(C.copper),
      Desc_AluminumPlate_C: () => drawPlate(C.aluminum),
      Desc_IronPlateReinforced_C: () => drawPlateRivet(C.iron),
      Desc_AluminumPlateReinforced_C: drawHeatSink,
      Desc_SteelPlate_C: () => drawBeam(C.steel),
      Desc_SteelPlateReinforced_C: drawBeamConcrete,
      Desc_IronRod_C: () => drawRod(C.iron),
      Desc_IronScrew_C: () => drawScrew(C.iron),
      Desc_Cement_C: () => drawConcrete(C.concrete),
      Desc_SteelPipe_C: () => drawPipe(C.steel),
      Desc_Wire_C: () => drawWire(C.copper),
      Desc_HighSpeedWire_C: () => drawWire(C.caterium),
      Desc_Cable_C: () => drawCable("#2f343a"),
      Desc_SpaceElevatorPart_3_C: drawAutoWire,
      Desc_Leaves_C: () => drawLeaf(C.leaf),
      Desc_Wood_C: () => drawLog(C.wood),
      Desc_Mycelia_C: () => drawMycelia("#c9b27a"),
      Desc_GenericBiomass_C: () => drawBiomass("#6b8f3a"),
      Desc_Plastic_C: () => drawPellet(C.plastic),
      Desc_Rubber_C: () => drawRubber(C.rubber),
      Desc_PolymerResin_C: () => drawPowder("#c4a06a"),
      Desc_Silica_C: () => drawPowder("#e8eef2"),
      Desc_CopperDust_C: () => drawPowder(C.copper),
      Desc_PetroleumCoke_C: drawCoke,
      Desc_CompactedCoal_C: drawCompactedCoal,
      Desc_AluminumScrap_C: drawScrap,
      Desc_ModularFrame_C: () => drawFrame(C.iron),
      Desc_ModularFrameFused_C: () => drawFrameFused(C.steel),
      Desc_ModularFrameHeavy_C: () => drawFrameHeavy(C.steel),
      Desc_SpaceElevatorPart_2_C: () => drawFrame(C.aluminum),
      Desc_AluminumCasing_C: () => drawFrame(shade(C.aluminum, -8)),
      Desc_Rotor_C: () => drawRotor(C.iron),
      Desc_Stator_C: () => drawStator(C.steel),
      Desc_Motor_C: () => drawMotor(C.steel),
      Desc_MotorLightweight_C: () => drawTurboMotor(C.aluminum),
      Desc_CircuitBoard_C: () => drawCircuit(C.circuit),
      Desc_CircuitBoardHighSpeed_C: () => drawCircuit("#2f5f8a", "#d4a62a"),
      Desc_SpaceElevatorPart_1_C: () => drawCircuit("#3a7a62", C.iron),
      Desc_Computer_C: () => drawComputer(C.computer),
      Desc_ComputerSuper_C: () => drawComputer("#2a4f78"),
      Desc_SpaceElevatorPart_5_C: () => drawComputer("#4a5a8a"),
      Desc_QuartzCrystal_C: () => drawCrystal(C.quartz, uid),
      Desc_CrystalOscillator_C: () => drawOscillator("#6a5a9a"),
      Desc_QuantumOscillator_C: () => drawOscillator("#3a8aa0"),
      Desc_TemporalProcessor_C: () => drawComputer("#5a4a8a"),
      Desc_Diamond_C: () => drawDiamond(uid),
      Desc_TimeCrystal_C: () => drawCrystal("#7ad0e0", uid),
      Desc_DarkMatter_C: () => drawCrystal("#4a3a6a", uid),
      Desc_CrystalShard_C: () => drawCrystal("#e0c84a", uid),
      Desc_Fabric_C: () => drawRubber("#d8c8a0"),
      Desc_Battery_C: () => drawBattery("#3d6d4a"),
      Desc_HardDrive_C: () => drawCard("#3a4450", "#8ab4d4"),
      Desc_ResourceSinkCoupon_C: () => drawCard("#d4a017", "#fff3c0"),
      Desc_SpikedRebar_C: () => drawRebar("#8b98a6"),
      Desc_Rebar_Stunshot_C: () => drawRebar("#3aa0e0"),
      Desc_Rebar_Spreadshot_C: () => drawRebar("#d4a62a"),
      Desc_Rebar_Explosive_C: () => drawRebar("#c04a32"),
      Desc_NobeliskExplosive_C: () => drawNobelisk(C.ammo, "#d4a62a"),
      Desc_NobeliskShockwave_C: () => drawNobelisk("#3a7ad1", "#9ad0ff"),
      Desc_NobeliskGas_C: () => drawNobelisk("#6b8f3a", "#c4e08a"),
      Desc_NobeliskCluster_C: () => `${drawNobelisk(C.ammo, "#d4a62a")}<circle cx="20" cy="44" r="7" fill="${shade(C.ammo, -10)}"/><circle cx="44" cy="44" r="7" fill="${shade(C.ammo, 10)}"/>`,
      Desc_NobeliskNuke_C: () => drawNobelisk("#57c247", "#d4f0a0"),
      Desc_CartridgeStandard_C: () => drawAmmo("#b54a32", "#d4a62a"),
      Desc_CartridgeChaos_C: () => drawAmmo("#6a3a8a", "#d4a62a"),
      Desc_CartridgeSmartProjectile_C: () => drawAmmo("#2f6d9a", "#9ad0ff"),
      Desc_Fireworks_Projectile_01_C: () => drawAmmo("#d24552", "#f0d24a"),
      Desc_Fireworks_Projectile_02_C: () => drawAmmo("#3a7ad1", "#f0d24a"),
      Desc_Fireworks_Projectile_03_C: () => drawAmmo("#d4a62a", "#ffffff"),
      Desc_SnowballProjectile_C: () => `<circle cx="32" cy="34" r="16" fill="#e8eef4"/><circle cx="26" cy="28" r="5" fill="#ffffff"/><circle cx="38" cy="38" r="3" fill="#c5d0d8"/>`,
      Desc_Crystal_C: () => drawCrystal("#3d8fd1", uid),
      Desc_Crystal_mk2_C: () => drawCrystal("#d4bc2a", uid),
      Desc_Crystal_mk3_C: () => drawCrystal("#8a4fe0", uid),
      Desc_WAT1_C: () => drawSloop(uid),
      Desc_WAT2_C: () => drawSphere("#2a2438", "#d4a62a"),
      Desc_XmasStar_C: () => `<polygon points="32,8 37,24 54,24 40,34 46,50 32,40 18,50 24,34 10,24 27,24" fill="#f0d24a"/>`,
      Desc_XmasBow_C: () => `<polygon points="32,28 14,18 18,34" fill="${C.festive}"/><polygon points="32,28 50,18 46,34" fill="${shade(C.festive, -16)}"/><circle cx="32" cy="30" r="5" fill="#f0d24a"/>`,
      Desc_XmasWreath_C: () => `<circle cx="32" cy="34" r="18" fill="none" stroke="${C.leaf}" stroke-width="8"/><circle cx="32" cy="34" r="10" fill="#eef1f5"/><circle cx="32" cy="18" r="4" fill="${C.festive}"/>`,
      Desc_XmasBranch_C: () => `${drawLeaf(C.leaf)}<circle cx="40" cy="22" r="3" fill="${C.festive}"/>`,
      Desc_Gift_C: () => drawGift(C.festive),
      Desc_CandyCane_C: () => `<path d="M24 50 C24 28 40 28 40 16" fill="none" stroke="#f4f6f8" stroke-width="8" stroke-linecap="round"/><path d="M24 50 C24 28 40 28 40 16" fill="none" stroke="${C.festive}" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 6"/>`,
      Desc_Snow_C: () => `<ellipse cx="32" cy="40" rx="18" ry="10" fill="#e8eef4"/><ellipse cx="24" cy="34" rx="8" ry="6" fill="#ffffff"/><ellipse cx="40" cy="36" rx="7" ry="5" fill="#f4f7fa"/>`,
      Desc_XmasBall1_C: () => `<circle cx="32" cy="36" r="14" fill="#d24552"/><rect x="29" y="16" width="6" height="8" fill="#d4a62a"/><circle cx="27" cy="32" r="4" fill="#ffffff" opacity="0.45"/>`,
      Desc_XmasBall2_C: () => `<circle cx="32" cy="36" r="14" fill="#3a7ad1"/><rect x="29" y="16" width="6" height="8" fill="#d4a62a"/><circle cx="27" cy="32" r="4" fill="#ffffff" opacity="0.45"/>`,
      Desc_XmasBall3_C: () => `<circle cx="32" cy="36" r="14" fill="${C.copper}"/><rect x="29" y="16" width="6" height="8" fill="#d4a62a"/><circle cx="27" cy="32" r="4" fill="#ffffff" opacity="0.45"/>`,
      Desc_XmasBall4_C: () => `<circle cx="32" cy="36" r="14" fill="${C.iron}"/><rect x="29" y="16" width="6" height="8" fill="#d4a62a"/><circle cx="27" cy="32" r="4" fill="#ffffff" opacity="0.45"/>`,
      Desc_XmasBallCluster_C: () => `<circle cx="24" cy="38" r="10" fill="#d24552"/><circle cx="40" cy="36" r="10" fill="#3a7ad1"/><circle cx="32" cy="26" r="9" fill="#d4a62a"/>`,
      Desc_XmasDataCartridge1_C: () => drawCard("#c23b4a", "#f0d24a"),
      Desc_XmasDataCartridge2_C: () => drawCard("#2f6d9a", "#f0d24a"),
      Desc_XmasDataCartridge3_C: () => drawCard("#2f8a58", "#f0d24a"),
      Desc_XmasDataCartridge4_C: () => drawCard("#8a4fe0", "#f0d24a"),
      Desc_Shroom_C: () => `<ellipse cx="32" cy="28" rx="16" ry="10" fill="#c46a32"/><rect x="26" y="28" width="12" height="18" rx="3" fill="#e8d7b0"/><circle cx="24" cy="26" r="2.4" fill="#f4e2c4"/><circle cx="38" cy="28" r="2" fill="#f4e2c4"/>`,
      Desc_Berry_C: () => drawFood("#d8c8e8"),
      Desc_Nut_C: () => drawFood("#8fbf4a"),
      Desc_Medkit_C: () => drawCanister("#d24552", "#ffffff"),
      BP_EquipmentDescriptorRifle_C: () => `<rect x="10" y="28" width="40" height="8" rx="2" fill="${C.equipment}"/><rect x="42" y="24" width="12" height="6" fill="${shade(C.equipment, 20)}"/><rect x="18" y="36" width="8" height="12" fill="${shade(C.equipment, -16)}"/>`,
      Desc_RebarGunProjectile_C: () => `<rect x="12" y="26" width="34" height="10" rx="2" fill="${C.equipment}"/><rect x="40" y="22" width="12" height="8" fill="${C.iron}"/><rect x="18" y="36" width="8" height="12" fill="${shade(C.equipment, -16)}"/>`,
      Desc_Chainsaw_C: () => `<rect x="12" y="30" width="28" height="10" rx="2" fill="${C.equipment}"/><polygon points="40,26 54,35 40,44" fill="#c5d0d8"/><rect x="16" y="40" width="8" height="10" fill="${shade(C.equipment, -16)}"/>`,
      BP_EquipmentDescriptorJetPack_C: () => `<rect x="18" y="16" width="28" height="34" rx="6" fill="${C.equipment}"/><rect x="22" y="22" width="20" height="10" fill="${shade(C.equipment, 24)}"/><rect x="14" y="24" width="6" height="16" rx="2" fill="${shade(C.equipment, -16)}"/><rect x="44" y="24" width="6" height="16" rx="2" fill="${shade(C.equipment, -16)}"/>`,
      BP_EquipmentDescriptorHoverPack_C: () => `<rect x="16" y="18" width="32" height="28" rx="8" fill="#3a6d8a"/><ellipse cx="32" cy="48" rx="16" ry="5" fill="#9ad0ff"/><rect x="22" y="24" width="20" height="10" fill="#dfe8ef"/>`,
      BP_EquipmentDescriptorGasmask_C: () => `<ellipse cx="32" cy="32" rx="16" ry="14" fill="${C.equipment}"/><circle cx="26" cy="30" r="4" fill="#9ad0ff"/><circle cx="38" cy="30" r="4" fill="#9ad0ff"/><rect x="28" y="38" width="8" height="8" rx="2" fill="${shade(C.equipment, -20)}"/>`,
      Desc_Parachute_C: () => `<path d="M12 28 C12 12 52 12 52 28" fill="${C.ammo}"/><path d="M18 28 L32 50 L46 28" fill="none" stroke="${C.equipment}" stroke-width="2"/>`,
      BP_ItemDescriptorPortableMiner_C: () => `<polygon points="18,46 22,22 42,22 46,46" fill="${C.equipment}"/><polygon points="22,22 42,22 38,14 26,14" fill="${shade(C.equipment, 24)}"/><rect x="29" y="8" width="6" height="10" fill="${shade(C.equipment, -20)}"/><rect x="14" y="46" width="36" height="6" fill="${shade(C.equipment, -30)}"/>`,
      BP_EquipmentDescriptorShockShank_C: () => `<rect x="29" y="10" width="6" height="36" fill="${C.equipment}"/><polygon points="26,46 38,46 32,56" fill="#3aa0e0"/><rect x="24" y="18" width="16" height="6" fill="#d4a62a"/>`,
      BP_EquipmentDescriptorStunSpear_C: () => `<rect x="29" y="8" width="6" height="42" fill="${C.steel}"/><polygon points="26,50 38,50 32,58" fill="${C.iron}"/><circle cx="32" cy="14" r="5" fill="#3aa0e0"/>`,
      BP_EquipmentDescriptorObjectScanner_C: () => `<rect x="18" y="20" width="28" height="20" rx="3" fill="${C.equipment}"/><circle cx="32" cy="30" r="6" fill="#9ad0ff"/><rect x="28" y="40" width="8" height="10" fill="${shade(C.equipment, -16)}"/>`,
      BP_EquipmentDescriptorNobeliskDetonator_C: () => `<rect x="20" y="16" width="24" height="34" rx="4" fill="#c04a32"/><circle cx="32" cy="28" r="6" fill="#d4a62a"/><rect x="26" y="40" width="12" height="6" fill="#3a332c"/>`,
      BP_EquipmentDescriptorHazmatSuit_C: () => `<rect x="20" y="14" width="24" height="36" rx="6" fill="#d4c24a"/><circle cx="32" cy="18" r="8" fill="#c5d0d8"/><rect x="26" y="30" width="12" height="8" fill="#8a9a3a"/>`,
      Desc_GolfCart_C: () => drawCart("#c04a32"),
      Desc_GolfCartGold_C: () => drawCart("#d4a62a"),
      BP_EquipmentDescriptorCandyCane_C: () => `<path d="M24 52 C24 28 42 28 42 16" fill="none" stroke="#f4f6f8" stroke-width="7" stroke-linecap="round"/><path d="M24 52 C24 28 42 28 42 16" fill="none" stroke="${C.festive}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="6 6"/>`,
      BP_EquipmentDescriptorJumpingStilts_C: () => `<path d="M20 16 L18 50" stroke="${C.equipment}" stroke-width="5"/><path d="M44 16 L46 50" stroke="${C.equipment}" stroke-width="5"/><path d="M16 50 H24 M40 50 H50" stroke="#c5d0d8" stroke-width="4"/>`,
      BP_EqDescZipLine_C: () => `<circle cx="32" cy="22" r="10" fill="none" stroke="${C.steel}" stroke-width="4"/><path d="M32 32 V50" stroke="${C.copper}" stroke-width="3"/><rect x="24" y="46" width="16" height="6" rx="2" fill="${C.equipment}"/>`,
      Desc_NuclearFuelRod_C: () => drawNuclearRod(C.uranium),
      Desc_PlutoniumFuelRod_C: () => drawNuclearRod("#3d8f4a"),
      Desc_FicsoniumFuelRod_C: () => drawNuclearRod("#7a4ad1"),
      Desc_UraniumCell_C: () => drawCanister("#6d7c8b", C.uranium),
      Desc_PlutoniumCell_C: () => drawCanister("#6d7c8b", "#3d8f4a"),
      Desc_Gunpowder_C: () => drawPowder("#3a332c"),
      Desc_GunpowderMK2_C: () => drawPowder("#6a6258"),
      Desc_FluidCanister_C: () => drawCanister("#8a9098", "#dfe6ec"),
      Desc_GasTank_C: () => drawTank("#c5d0d8", "#eef3f6"),
      Desc_ElectromagneticControlRod_C: drawControlRod,
      Desc_PlutoniumPellet_C: () => drawPelletNuclear("#3d8f4a"),
      Desc_NonFissibleUranium_C: () => drawPelletNuclear("#6a8a58"),
      Desc_NuclearWaste_C: () => drawWaste(C.uranium),
      Desc_PlutoniumWaste_C: () => drawWaste("#3d8f4a"),
      Desc_Ficsonium_C: () => drawCrystal("#7a4ad1", uid),
      Desc_SingularityCell_C: () => drawSphere("#1a1424", "#7a4ad1"),
      Desc_SpaceElevatorPart_9_C: drawPasta,
      Desc_FicsiteMesh_C: drawTrigon,
      Desc_SAMFluctuator_C: drawFluctuator,
      Desc_HighSpeedConnector_C: drawConnector,
      Desc_CoolingSystem_C: drawCooling,
      Desc_ModularFrameLightweight_C: drawRadio,
      Desc_PressureConversionCube_C: drawCube,
      Desc_SpaceElevatorPart_7_C: drawDirector,
      Desc_SpaceElevatorPart_10_C: drawBioSculptor,
      Desc_SpaceElevatorPart_6_C: drawMagnet,
      Desc_SpaceElevatorPart_12_C: drawServer,
      Desc_SpaceElevatorPart_4_C: drawEngine,
      Desc_SpaceElevatorPart_8_C: drawRocket,
      Desc_SpaceElevatorPart_11_C: () => drawTurboMotor("#5a6d8a"),
      Desc_AlienPowerFuel_C: drawAlienMatrix,
      Desc_StingerParts_C: () => drawRemains("#8a5a32"),
      Desc_HatcherParts_C: () => drawRemains("#6a8a3a"),
      Desc_SpitterParts_C: () => drawRemains("#c4a06a"),
      Desc_HogParts_C: () => drawRemains("#c4786a"),
      Desc_AlienProtein_C: () => drawFood("#c46a6a"),
      Desc_AlienDNACapsule_C: () => drawCapsule("#3aa0e0"),
      Desc_Filter_C: () => drawFilter("#8a98a8"),
      Desc_HazmatFilter_C: () => drawFilter("#d4c24a"),
      Desc_Biofuel_C: drawSolidBiofuel,
      Desc_PackagedWater_C: () => drawCanister("#8a9098", C.water),
      Desc_PackagedOil_C: () => drawCanister("#8a9098", "#1d1712"),
      Desc_PackagedOilResidue_C: () => drawCanister("#8a9098", "#3a2a18"),
      Desc_Fuel_C: () => drawCanister("#8a9098", "#c47a22"),
      Desc_TurboFuel_C: () => drawCanister("#8a9098", "#d45a22"),
      Desc_PackagedBiofuel_C: () => drawCanister("#8a9098", "#6b8f3a"),
      Desc_PackagedAlumina_C: () => drawCanister("#8a9098", "#d8c27a"),
      Desc_PackagedNitricAcid_C: () => drawCanister("#8a9098", "#7aa82a"),
      Desc_PackagedSulfuricAcid_C: () => drawCanister("#8a9098", "#c4ad22"),
      Desc_PackagedNitrogenGas_C: () => drawTank("#c5d0d8", "#9eb6c8"),
      Desc_PackagedRocketFuel_C: () => drawCanister("#8a9098", "#d45422"),
      Desc_PackagedIonizedFuel_C: () => drawCanister("#8a9098", "#3a7ad1"),
    };

    if (DRAW[id]) return DRAW[id]();
    if (/Packaged|桶装|瓶装/.test(name)) return drawCanister("#8a9098", liquidOf(item));
    if (item?.form === "liquid") return drawFlask("#c4b08a", liquidOf(item), uid);
    if (item?.form === "gas") return drawTank("#9eb6c8", "#dfe8ef");
    if (item?.category === "equipment") return drawToolHandle(C.equipment);
    if (item?.category === "ammo") return drawAmmo(C.ammo);
    if (item?.category === "consumable") return drawFood("#c4a06a");
    if (/Ingot|锭/.test(name)) return drawIngot(C.iron, uid);
    if (/Plate|板/.test(name)) return drawPlate(C.iron);
    return drawFrame(C.steel);
  }

  function itemSvg(item) {
    const safe = item || { id: "unknown", nameZh: "未知", form: "solid", category: "part" };
    const key = `item:${safe.id}`;
    if (cache[key]) return cache[key];
    const uid = (hash(safe.id) % 100000).toString(16);
    cache[key] = svgWrap(drawItem(safe, uid), uid);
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
    if (kind === "pipe") return drawPipe(color);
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
