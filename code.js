// Token Importer (DTCG) — creates Figma variables + text styles from the 4 token JSON files.
// Re-running updates existing variables by name instead of duplicating them.

figma.showUI(__html__, { width: 360, height: 440 });

const log = (text, kind) => figma.ui.postMessage({ type: "log", text, kind: kind || "info" });

// ---------- value helpers ----------
function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}
function toColor(v) {
  if (typeof v === "string") return hexToRgb(v);
  if (v && v.hex) return hexToRgb(v.hex);
  if (v && Array.isArray(v.components)) return { r: v.components[0], g: v.components[1], b: v.components[2] };
  throw new Error("Unsupported color value: " + JSON.stringify(v));
}
function toNumber(v) {
  if (typeof v === "number") return v;
  if (typeof v === "string") return parseFloat(v);
  if (v && typeof v.value === "number") return v.value;
  throw new Error("Unsupported number value: " + JSON.stringify(v));
}
const isAlias = (v) => typeof v === "string" && /^\{.+\}$/.test(v);
const aliasPath = (v) => {
  const parts = v.slice(1, -1).split(".");
  return (parts[0] === "ref" ? parts.slice(1) : parts).join("/");
};

function flatten(node, path, out) {
  for (const key of Object.keys(node)) {
    if (key.startsWith("$")) continue;
    const child = node[key];
    if (child && typeof child === "object") {
      if ("$value" in child) out.push({ path: path.concat(key), type: child.$type, value: child.$value });
      else flatten(child, path.concat(key), out);
    }
  }
  return out;
}

function kindOf(name, json) {
  const d = (json && json.$description) || "";
  if (/^Reference tokens/i.test(d)) return "reference";
  if (/\(light\)/i.test(d)) return "light";
  if (/\(dark\)/i.test(d)) return "dark";
  if (/^Layout tokens/i.test(d)) return "layout";
  const n = name.toLowerCase();
  if (n.includes("reference")) return "reference";
  if (n.includes("light")) return "light";
  if (n.includes("dark")) return "dark";
  if (n.includes("layout")) return "layout";
  return null;
}

// ---------- figma helpers ----------
async function findCollection(name) {
  const all = await figma.variables.getLocalVariableCollectionsAsync();
  return all.find((c) => c.name === name) || null;
}
async function getOrCreateCollection(name) {
  return (await findCollection(name)) || figma.variables.createVariableCollection(name);
}
async function variablesOf(collection) {
  const all = await figma.variables.getLocalVariablesAsync();
  const map = new Map();
  for (const v of all) if (v.variableCollectionId === collection.id) map.set(v.name, v);
  return map;
}
function upsert(collection, map, name, type) {
  let v = map.get(name);
  if (!v) {
    v = figma.variables.createVariable(name, collection, type);
    map.set(name, v);
  }
  return v;
}

// ---------- importers ----------
async function importReference(json) {
  const col = await getOrCreateCollection("Reference");
  col.renameMode(col.modes[0].modeId, "Value");
  const map = await variablesOf(col);
  const modeId = col.modes[0].modeId;
  let n = 0;
  for (const t of flatten(json, [], [])) {
    if (t.type !== "color") continue;
    const v = upsert(col, map, t.path.join("/"), "COLOR");
    v.setValueForMode(modeId, Object.assign(toColor(t.value), { a: 1 }));
    try { v.scopes = []; } catch (e) { /* scopes unsupported: harmless */ }
    n++;
  }
  log("Reference: " + n + " color variables", "ok");
  return map;
}

function applySystem(col, modeId, json, refMap, map, label) {
  let n = 0, missing = 0;
  for (const t of flatten(json, [], [])) {
    if (t.type !== "color") continue;
    const v = upsert(col, map, t.path.join("/"), "COLOR");
    if (isAlias(t.value)) {
      const target = refMap.get(aliasPath(t.value));
      if (!target) { missing++; continue; }
      v.setValueForMode(modeId, figma.variables.createVariableAlias(target));
    } else {
      v.setValueForMode(modeId, Object.assign(toColor(t.value), { a: 1 }));
    }
    n++;
  }
  log(label + ": " + n + " role variables" + (missing ? " (" + missing + " aliases not found — import Reference first)" : ""), missing ? "warn" : "ok");
}

async function importSystem(light, dark, refMap) {
  if (light && dark) {
    // Try one "System" collection with Light + Dark modes (needs a paid plan for 2+ modes).
    const existed = await findCollection("System");
    const sys = existed || figma.variables.createVariableCollection("System");
    let lightId, darkId, ok = true;
    try {
      const byName = (n) => sys.modes.find((m) => m.name === n);
      if (!byName("Light")) sys.renameMode(sys.modes[0].modeId, "Light");
      if (!byName("Dark")) sys.addMode("Dark");
      lightId = byName("Light").modeId;
      darkId = byName("Dark").modeId;
    } catch (e) {
      ok = false;
      if (!existed) sys.remove();
    }
    if (ok) {
      const map = await variablesOf(sys);
      applySystem(sys, lightId, light, refMap, map, "System (Light mode)");
      applySystem(sys, darkId, dark, refMap, map, "System (Dark mode)");
      return;
    }
    log("Only one mode per collection on this plan — creating separate Light and Dark collections.", "warn");
  }
  for (const [json, name] of [[light, "System Light"], [dark, "System Dark"]]) {
    if (!json) continue;
    const col = await getOrCreateCollection(name);
    col.renameMode(col.modes[0].modeId, name.split(" ")[1]);
    const map = await variablesOf(col);
    applySystem(col, col.modes[0].modeId, json, refMap, map, name);
  }
}

function scopesFor(name) {
  const p = name.split("/");
  if (p[0] === "space") return ["GAP", "WIDTH_HEIGHT"];
  if (p[0] === "shape") return ["CORNER_RADIUS"];
  if (p[0] === "elevation") return ["EFFECT_FLOAT"];
  if (p[0] === "state") return ["OPACITY"];
  if (p[0] === "font") {
    const m = { family: "FONT_FAMILY", weight: "FONT_WEIGHT", size: "FONT_SIZE", "line-height": "LINE_HEIGHT", tracking: "LETTER_SPACING" }[p[1]];
    return m ? [m] : null;
  }
  return null;
}

const WEIGHT_NAMES = { 100: "thin", 200: "extralight", 300: "light", 400: "regular", 500: "medium", 600: "semibold", 700: "bold", 800: "extrabold", 900: "black" };
const norm = (s) => s.toLowerCase().replace(/[\s-]/g, "");

async function importLayout(json) {
  const col = await getOrCreateCollection("Layout");
  col.renameMode(col.modes[0].modeId, "Value");
  const modeId = col.modes[0].modeId;
  const map = await variablesOf(col);
  const tokens = flatten(json, [], []);
  const raw = new Map(); // token name -> plain value (to resolve aliases inside presets)
  let n = 0;
  for (const t of tokens) {
    if (t.type === "typography") continue;
    const name = t.path.join("/");
    const isString = t.type === "fontFamily";
    const value = isString ? t.value : toNumber(t.value);
    // Figma reads opacity variables as percentages (0–100); the tokens stay 0–1 for code.
    const figmaValue = !isString && name.split("/")[0] === "state" ? Math.round(value * 10000) / 100 : value;
    const v = upsert(col, map, name, isString ? "STRING" : "FLOAT");
    v.setValueForMode(modeId, figmaValue);
    const scopes = scopesFor(name);
    if (scopes) { try { v.scopes = scopes; } catch (e) { /* ignore */ } }
    raw.set(name, value);
    n++;
  }
  log("Layout: " + n + " variables (font primitives, spacing, shape, elevation, opacity)", "ok");

  const typo = tokens.filter((t) => t.type === "typography");
  if (!typo.length) return;

  const valueOf = (x) => {
    if (!isAlias(x)) return x;
    const r = raw.get(aliasPath(x));
    if (r === undefined) throw new Error("Unknown token " + x);
    return r;
  };
  const varOf = (x) => (isAlias(x) ? map.get(aliasPath(x)) : null);

  const fonts = (await figma.listAvailableFontsAsync()).map((f) => f.fontName);
  const styles = await figma.getLocalTextStylesAsync();
  let made = 0, skipped = 0, bindFailed = new Set(), missingFamily = new Set();

  for (const t of typo) {
    const val = t.value;
    const name = t.path[t.path.length - 1].split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("/");
    try {
      const family = valueOf(val.fontFamily);
      const weight = Number(valueOf(val.fontWeight));
      const match = fonts.find((f) => f.family === family && norm(f.style) === WEIGHT_NAMES[weight]);
      if (!match) {
        if (!fonts.some((f) => f.family === family)) missingFamily.add(family);
        skipped++;
        continue;
      }
      await figma.loadFontAsync(match);
      const s = styles.find((x) => x.name === name) || figma.createTextStyle();
      s.name = name;
      s.fontName = match;
      s.fontSize = toNumber(valueOf(val.fontSize));
      s.lineHeight = { value: toNumber(valueOf(val.lineHeight)), unit: "PIXELS" };
      s.letterSpacing = { value: toNumber(valueOf(val.letterSpacing)), unit: "PIXELS" };
      for (const field of ["fontFamily", "fontWeight", "fontSize", "lineHeight", "letterSpacing"]) {
        const variable = varOf(val[field]);
        if (!variable) continue;
        try { s.setBoundVariable(field, variable); } catch (e) { bindFailed.add(field); }
      }
      made++;
    } catch (e) {
      skipped++;
      log("Text style '" + name + "' skipped: " + e.message, "warn");
    }
  }
  log("Text styles: " + made + " created/updated (Display / Headline / Title / Body / Label)", made ? "ok" : "warn");
  if (missingFamily.size) log("Font not found in Figma: " + Array.from(missingFamily).join(", ") + ". Text styles using it were skipped; variables were still created.", "warn");
  else if (skipped) log(skipped + " text style(s) skipped: that font weight isn't available in the family.", "warn");
  if (bindFailed.size) log("Could not link these style fields to variables: " + Array.from(bindFailed).join(", ") + ". Styles carry the right values but won't follow the variables.", "warn");
}

// ---------- entry point ----------
figma.ui.onmessage = async (msg) => {
  if (msg.type !== "import") return;
  try {
    const found = {};
    for (const f of msg.files) {
      const k = kindOf(f.name, f.json);
      if (!k) { log("Could not tell what '" + f.name + "' is — skipped.", "warn"); continue; }
      found[k] = f.json;
    }
    let refMap;
    if (found.reference) refMap = await importReference(found.reference);
    if (found.light || found.dark) {
      if (!refMap) {
        const existing = await findCollection("Reference");
        if (!existing) throw new Error("System files need the Reference collection. Include reference.json.");
        refMap = await variablesOf(existing);
      }
      await importSystem(found.light, found.dark, refMap);
    }
    if (found.layout) await importLayout(found.layout);
    log("Done.", "ok");
  } catch (e) {
    log("Error: " + e.message, "error");
  }
  figma.ui.postMessage({ type: "done" });
};
