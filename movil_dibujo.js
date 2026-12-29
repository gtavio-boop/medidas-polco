// Sacado de web/index.html (programa del ordenador) por movil.dibujo_js(): no cambiar aquí.
const mm = n => (Math.round(n * 10) / 10).toLocaleString("es-ES");
// ------------------------------------------------------------ dibujo
// Travesaños dentro de un fijo (16-12-2026, Valentín, obra 518/2026 de OPERA): TV verticales y TH horizontales,
// repartidos (o el horizontal a la altura HT, al centro, desde abajo). Como en OPERA: los horizontales enteros y los
// verticales entre ellos. yTopIn(x) = y de la cara de dentro del marco de arriba (recto o inclinado).
const travFijo = m0 => { const z = m0?.division?.fijo, m = z && !z.luz ? {TV: z.nv, TH: z.nh, HT: z.ph?.[0]} : m0; return {nv: Math.max(0, Math.min(20, Math.floor(+m?.TV || 0))), nh: Math.max(0, Math.min(20, Math.floor(+m?.TH || 0))), ht: +m?.HT || 0}; };
function travesanosSVG(m, x0, yb, w, yTopIn, d, k, o) {
  const {nv, nh, ht} = travFijo(m), xl = x0 + d, xr = x0 + w - d, ybi = yb - d, tv = Math.max(3, 30 * k);
  const cw = (xr - xl - nv * tv) / (nv + 1), xs = Array.from({length: nv + 1}, (_, i) => xl + i * (cw + tv));
  const luzMin = ybi - Math.max(yTopIn(xl), yTopIn(xr));
  let tops = [];  // y de arriba de cada travesaño horizontal, del de abajo al de arriba
  if (nh === 1 && ht > 0 && yb - ht * k - tv / 2 > ybi - luzMin + 3 && yb - ht * k + tv / 2 < ybi - 3) tops = [yb - ht * k - tv / 2];
  else { const fh = (luzMin - nh * tv) / (nh + 1); tops = Array.from({length: nh}, (_, i) => ybi - (i + 1) * fh - (i + 1) * tv); }
  const pts = l => l.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ");
  const est = `fill="${o.fondo}" stroke="${o.hoja}"`;
  let s = "";
  const filas = [ybi, ...tops].map((abajo, r) => ({abajo, arriba: r < nh ? (x => tops[r] + tv) : yTopIn}));
  for (const f of filas) {
    for (let i = 1; i <= nv; i++) {
      const xa = xs[i - 1] + cw, xb = xa + tv;
      s += `<polygon points="${pts([[xa, f.abajo], [xb, f.abajo], [xb, f.arriba(xb)], [xa, f.arriba(xa)]])}" ${est}/>`;
    }
    for (const xa of xs) {  // un reflejo en cada cristal
      const xb = xa + cw, alto = f.abajo - Math.max(f.arriba(xa), f.arriba(xb));
      if (alto > 8 && cw > 8) s += `<line x1="${(xa + cw * 0.3).toFixed(1)}" y1="${(f.abajo - alto * 0.3).toFixed(1)}" x2="${(xa + cw * 0.62).toFixed(1)}" y2="${(f.abajo - alto * 0.62).toFixed(1)}" stroke="${o.hoja}" stroke-opacity=".45"/>`;
    }
  }
  for (const y of tops) s += `<rect x="${xl}" y="${y.toFixed(1)}" width="${Math.max(0, xr - xl)}" height="${tv.toFixed(1)}" ${est}/>`;
  return s;
}
// ------ Metopas, rellenos y unidades dentro de una hoja o de un fijo
// 28-12-2026, Valentín: «1-Permitir poner metopas interiores horizontales o verticales en los cerramientos y elegir que metopa
// quieres poner. 2-poder poner varios rellenos en una misma Ud de obra, por ejemplo una puerta con una metopa central con bichapa en
// parte inferior y cristal en la parte superior. 3-insertar dentro de una misma Ud de obra otras Uds, por ejemplo dentro de un marco
// fijo con varias metopas intercalar ventanillos en el hueco que yo quiera». El dato es x.division (explicado en metopas.py): lo usan
// igual el trabajo, las piezas añadidas y la app del móvil, con este mismo panel y este mismo dibujo.
const metopasDe = t => (t && (t.campos?.metopas || tipoActualDe(t)?.campos?.metopas)) || {};
const ZONAS_DIV = ["hojas", "fijo"], MAX_METOPAS = 12;
const nMetopas = v => Math.max(0, Math.min(MAX_METOPAS, Math.floor(+v || 0)));
const hayDivision = z => !!z && (nMetopas(z.nh) > 0 || nMetopas(z.nv) > 0 || Object.values(z.filas || {}).some(n => +n > 0) || Object.keys(z.huecos || {}).length > 0);
const filasDiv = z => {  // metopas entre las enteras en cada franja
  const enh = z.enteras !== "v", llenas = nMetopas(enh ? z.nh : z.nv), otras = nMetopas(enh ? z.nv : z.nh);
  return Array.from({length: llenas + 1}, (_, i) => z.filas?.[i] == null || z.filas[i] === "" ? otras : nMetopas(z.filas[i]));
};
// Igual que metopas.repartir y metopas.celdas (Python): lo que se dibuja es lo que se corta
function repartirDiv(largo, n, ancho, centros, desde) {
  const p = Array.from({length: n}, (_, i) => +centros?.[i] > 0 ? +centros[i] - desde - ancho / 2 : null);
  for (let i = 0; i < n;) {
    if (p[i] != null) { i++; continue; }
    let j = i; while (j < n && p[j] == null) j++;
    const a = i ? p[i - 1] + ancho : 0, b = j < n ? p[j] : largo, libre = (b - a - (j - i) * ancho) / (j - i + 1);
    for (let k = i; k < j; k++) p[k] = a + (k - i + 1) * libre + (k - i) * ancho;
    i = j;
  }
  const bordes = [0, ...p.flatMap(q => [q, q + ancho]), largo];
  for (let k = 0; k < bordes.length; k += 2) if (!(bordes[k + 1] - bordes[k] > 1)) return null;
  return p;
}
function celdasDiv(z, W, H, t, ox = 0, oy = 0) {  // {huecos, metopas} desde la esquina de abajo a la izquierda, o null si no caben
  const enh = z.enteras !== "v", [largo, ancho] = enh ? [H, W] : [W, H], cuantas = filasDiv(z);
  const [p1, p2, o1, o2] = enh ? [z.ph, z.pv, oy, ox] : [z.pv, z.ph, ox, oy];
  const enteras = repartirDiv(largo, cuantas.length - 1, t, p1, o1);
  if (!enteras) return null;
  const caja = (a, b, c, d) => enh ? {x: c, y: a, w: d - c, h: b - a} : {x: a, y: c, w: b - a, h: d - c};
  const huecos = [], metopas = enteras.map(e => ({...caja(e, e + t, 0, ancho), eje: enh ? "h" : "v", entera: true}));
  const bordes = [0, ...enteras.flatMap(e => [e, e + t]), largo], nc = nMetopas(enh ? z.nv : z.nh);
  for (let i = 0; i < cuantas.length; i++) {
    const c = cuantas[i], a = bordes[2 * i], b = bordes[2 * i + 1], cortas = repartirDiv(ancho, c, t, c === nc ? p2 : [], o2);
    if (!cortas) return null;
    for (const e of cortas) metopas.push({...caja(a, b, e, e + t), eje: enh ? "v" : "h", entera: false});
    const lados = [0, ...cortas.flatMap(e => [e, e + t]), ancho];
    for (let k = 0; k <= c; k++)
      huecos.push({...caja(a, b, lados[2 * k], lados[2 * k + 1]), clave: enh ? `${i},${k}` : `${k},${i}`,
        fila: enh ? i : k, col: enh ? k : i, filas: enh ? cuantas.length : c + 1, cols: enh ? c + 1 : cuantas.length});
  }
  [...huecos].sort((p, q) => Math.round(q.y + q.h) - Math.round(p.y + p.h) || Math.round(p.x) - Math.round(q.x)).forEach((h, i) => h.n = i + 1);
  return {huecos, metopas};
}
function sitioDiv(h, total) {  // «arriba», «abajo, a la derecha»…
  if (total === 1) return "";
  const en = (i, de, a, b, medio, resto) => de === 1 ? "" : i === 0 ? a : i === de - 1 ? b : de === 3 ? medio : resto(i + 1);
  return [en(h.fila, h.filas, "abajo", "arriba", "en medio", n => `fila ${n} desde abajo`),
          en(h.col, h.cols, "a la izquierda", "a la derecha", "en el centro", n => `columna ${n} desde la izquierda`)].filter(Boolean).join(", ");
}
const anchoMetopa = (t, zona, z) => { const l = metopasDe(t)[zona] || []; return +z.ancho || (l.find(q => q.codigo === z.metopa) || l.find(q => q.de_siempre) || l[0])?.ancho || 30; };
// Hueco libre de la zona: el del cálculo (luz y fuera) o, mientras se escribe, uno muy parecido
function luzDiv(t, x, zona, z) {
  if (z.luz) return [...z.luz, ...(z.fuera || [0, 0])];
  const arriba = zona === "fijo" && t.clase !== "fijo", m = arriba ? 0 : zona === "hojas" ? 75 : 45;
  return [(+x.B || 0) / (zona === "hojas" ? Math.max(1, t.hojas || 1) : 1) - 2 * m, (arriba ? +x.A1 || 0 : +x.A || 0) - 2 * m, m, m];
}
const celdasZona = (t, x, zona, z) => {
  const [W, H, ox, oy] = luzDiv(t, x, zona, z), a = anchoMetopa(t, zona, z);
  return {W, H, ox, oy, a, c: W > 0 && H > 0 ? celdasDiv(z, W, H, a, ox, oy) : null};
};
const esOpaco = c => !!c?.codigo && (/^CH/i.test(c.codigo) || ["Panel / chapa", TIPO_PANEL_PUERTA, "Madera"].includes(c.tipo || datosCristal(c)?.tipo || ""));
// La zona partida, dibujada en el rectángulo (px, py, pw, ph) de la pantalla
function divisionSVG(t, x, zona, px, py, pw, ph, k, o) {
  const z = x.division?.[zona];
  if (!hayDivision(z) || pw < 6 || ph < 6) return "";
  const {W, H, a, c} = celdasZona(t, x, zona, z);
  if (!c) return o.textos ? `<text x="${px + pw / 2}" y="${py + ph / 2}" text-anchor="middle" font-size="10" fill="#c00">las metopas no caben</text>` : "";
  const sx = pw / W, sy = ph / H, X = v => px + v * sx, Y = v => py + ph - v * sy, r = v => +v.toFixed(1);
  let s = "", textos = "";
  for (const h of c.huecos) {
    const q = z.huecos?.[h.clave] || {}, hx = X(h.x), hy = Y(h.y + h.h), hw = h.w * sx, hh = h.h * sy;
    const u = q.modo === "unidad" ? q.unidad || {} : null, tu = u && (u.info || tipoActualDe({codigo: u.tipo}));
    s += `<g data-hueco="${zona}|${h.clave}">`;
    if (tu) s += ventanaSVG(tu, {A: hh / k, B: hw / k, A1: 0, B1: 0, bisagras: u.bisagras, manecilla: u.manecilla, abre: u.abre, apertura: u.apertura},
      hx, hy, k, {...o, textos: false, ins: Math.min(o.ins, 3), parteHoja: "", cotasFuera: false, fondo: "#fff"});
    else if (q.modo === "relleno" ? (q.opaco ?? esOpaco(q.cristal)) : (q.opaco ?? esOpaco(x.cristal)))
      s += `<rect x="${r(hx)}" y="${r(hy)}" width="${r(hw)}" height="${r(hh)}" fill="#c9d1d8" stroke="${o.hoja}" stroke-width=".6" data-opaco="1"/>`;
    else s += `<rect x="${r(hx)}" y="${r(hy)}" width="${r(hw)}" height="${r(hh)}" fill="${q.modo === "relleno" ? "#dcebd9" : o.fondo}" stroke="${o.hoja}" stroke-width=".6"/>` + (hw > 10 && hh > 10 ?
      `<line x1="${r(hx + hw * 0.3)}" y1="${r(hy + hh * 0.7)}" x2="${r(hx + hw * 0.62)}" y2="${r(hy + hh * 0.38)}" stroke="${o.hoja}" stroke-opacity=".45"/>` : "");
    s += `</g>`;
    if (o.textos && c.huecos.length > 1 && hw > 14 && hh > 14)
      textos += `<text x="${r(hx + 8)}" y="${r(hy + 12)}" text-anchor="middle" font-size="10" font-weight="700" fill="#8a4b08" stroke="#fff" stroke-width="3" paint-order="stroke" data-hueco="${zona}|${h.clave}">${h.n}</text>`;
  }
  for (const q of [...c.metopas].sort((p, q) => p.entera - q.entera)) {
    const g = Math.max(q.eje === "h" ? a * sy : a * sx, 3);
    s += q.eje === "h" ? `<rect x="${r(X(q.x))}" y="${r(Y(q.y + a / 2) - g / 2)}" width="${r(q.w * sx)}" height="${r(g)}" fill="${o.fondo}" stroke="${o.col}" data-metopa="h"/>`
      : `<rect x="${r(X(q.x + a / 2) - g / 2)}" y="${r(Y(q.y + q.h))}" width="${r(g)}" height="${r(q.h * sy)}" fill="${o.fondo}" stroke="${o.col}" data-metopa="v"/>`;
  }
  return s + textos;
}
// ------ el panel para elegirlo: el mismo en el ordenador y en el móvil
const movilDiv = () => typeof CRISTALES === "undefined";
const cristalesDiv = () => typeof CRISTALES !== "undefined" ? CRISTALES : cristales();
const campoDiv = (txt, el, tit = "") => movilDiv() ? `<label>${txt}</label>${el}` : `<label${tit ? ` title="${tit}"` : ""}>${txt} ${el}</label>`;
const opcDiv = (l, v) => l.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v ?? "") ? " selected" : ""}>${esc(n)}</option>`).join("");
const zonaNueva = () => ({metopa: "", enteras: "h", nh: 0, nv: 0, ph: [], pv: [], filas: {}, huecos: {}});
const valeDentro = t => !!t && ["ventana", "puerta", "fijo", "corredera"].includes(t.clase) && (t.medidas || []).every(k => k === "A" || k === "B") && !/-(PH|PV|TL)/.test(t.codigo);
const directoDiv = (t, zona, tu) => zona === "fijo" && tu?.clase === "ventana" && tu.serie === t?.serie;
const nombreZona = (t, zona) => zona === "hojas" ? (t.hojas > 1 ? "En las hojas (igual en todas)" : "En la hoja") : t.clase === "fijo" ? "En el fijo" : "En el fijo de arriba";
function unidadNueva(t) {
  const de = s => DATOS.tipos.filter(q => q.serie === s && valeDentro(q)), suyos = de(t.serie);
  const l = suyos.length ? suyos : de("AL16"), q = l.find(x => /-V1P$/.test(x.codigo)) || l.find(x => x.clase === "ventana") || l[0];
  return {tipo: q?.codigo || "", montaje: "directo", holgura: 0, bisagras: "izq", manecilla: "der", abre: "dentro", apertura: "practicable", cristal_propio: false, cristal: null};
}
const nuevoCristalDiv = (q, antes) => !q ? null : typeof cristalObj === "function" ? cristalObj(q, antes) : cristalDe(q);
function cristalDivHTML(at, c, t, x, conIgual) {  // conIgual: true = va el del trabajo (o la pieza)
  const C = [...cristalesDiv()], modo = conIgual ? "igual" : c ? datosCristal(c)?.tipo || c.tipo || "" : "", d = c ? datosCristal(c) : null, tope = topeCristal(t, x);
  if (d && !C.some(q => q.codigo === d.codigo)) C.push({...d, composicion: d.composicion || d.descripcion || d.codigo});
  const precio = q => typeof precioCristal === "function" ? ` · ${precioCristal(q)}` : "";
  let h = campoDiv(conIgual == null ? "Relleno" : "Cristal o relleno", `<select ${at("cri-tipo")} style="max-width:240px">` + (conIgual == null ? "" : `<option value="igual"${conIgual ? " selected" : ""}>— El mismo del trabajo —</option>`) +
    `<option value=""${modo === "" ? " selected" : ""}>— Sin nada —</option>` + opcionesConMotivo(valoresCristal(C, "tipo", t, x), modo, t) + `</select>`);
  if (!d || conIgual) return h;
  h += campoDiv("Color / acabado", `<select ${at("cri-acab")} style="max-width:200px">` + opcionesConMotivo(valoresCristal(C.filter(q => q.tipo === d.tipo), "acabado", t, x), d.acabado, t) + `</select>`) +
    campoDiv("Composición (mm)", `<select ${at("cri-comp")} style="max-width:260px">` + opcionesConMotivo(C.filter(q => q.tipo === d.tipo && q.acabado === d.acabado)
      .map(q => [q.codigo, `${q.composicion}${precio(q)}`, motivoCristal(t, x, q, tope)]), d.codigo, t) + `</select>`);
  if (!movilDiv() && d.sin_precio) h += campoDiv("Precio del proveedor (€/m²)", `<input class="num" type="number" min="0" step="0.01" ${at("cri-precio")} value="${c.precio || ""}">`, "Lo que cobra el proveedor, sin aumentarlo") +
    `<span class=gris>${c.con_margen || esOpaco(d) ? "" : esc(textoEnergia(d).slice(2))}</span>`;
  return h;
}
function huecoDivHTML(t, x, zona, z, h, total) {
  const q = z.huecos?.[h.clave] || {}, modo = q.modo || "igual", at = k => `data-div="${zona}|hueco|${h.clave}|${k}"`;
  const nombre = total === 1 ? "Relleno" : `<span><b>${h.n}</b> · ${sitioDiv(h, total)}</span>`;
  let s = campoDiv(nombre, `<select ${at("modo")} style="max-width:270px">${opcDiv([["igual", "el mismo cristal del trabajo"], ["relleno", "otro cristal, panel o bichapa"], ["unidad", "una ventana, ventanillo o puerta"]], modo)}</select>`);
  if (modo === "relleno") s += cristalDivHTML(at, q.cristal, t, x, null);
  if (modo === "unidad") {
    const u = q.unidad || {}, tu = tipoActualDe({codigo: u.tipo}), suyos = DATOS.tipos.filter(valeDentro), serie = tu?.serie || t.serie;
    s += (tu ? "" : `<div class="aviso error">El modelo «${esc(u.tipo)}» no se puede poner aquí: elige otro.</div>`) +
      campoDiv("Serie", `<select ${at("serie")}>${tu ? "" : `<option value="">— Elige —</option>`}${opcionesSeries(ordenSeries(unicos(suyos.map(y => y.serie))), tu ? serie : "")}</select>`) +
      campoDiv("Tipo", `<select ${at("tipo")} style="max-width:300px">${opcDiv([...(tu ? [] : [["", "— Elige —"]]), ...suyos.filter(y => y.serie === serie).map(y => [y.codigo, `${y.codigo} · ${y.descripcion}`])], tu?.codigo || "")}</select>`);
    if (tu) {
      const dir = directoDiv(t, zona, tu), con = !dir || u.montaje === "marco";
      s += (dir ? campoDiv("Se monta", `<select ${at("montaje")}>${opcDiv([["directo", "la hoja directa sobre las metopas"], ["marco", "con su propio marco"]], u.montaje || "directo")}</select>`) : "") +
        (con ? campoDiv("Holgura por lado (mm)", `<input class="num" type="number" min="0" inputmode="numeric" ${at("holgura")} value="${+u.holgura || 0}">`, "Entre el marco de la ventana y las metopas") : "") +
        (tu.apertura ? campoDiv("Apertura", `<select ${at("apertura")}>${opcDiv([["practicable", "Practicable"], ["oscilo", "Oscilobatiente"], ["exterior", "Apertura exterior"]], u.apertura || "practicable")}</select>`) : "") +
        (conBisagras(tu) ? campoDiv("Bisagras", `<select ${at("bisagras")}>${opcDiv([["izq", "a la izquierda"], ["der", "a la derecha"]], u.bisagras || "izq")}</select>`) : "") +
        (conManecilla(tu) ? campoDiv("Manecilla en la hoja", `<select ${at("manecilla")}>${opcDiv([["der", "de la derecha"], ["izq", "de la izquierda"]], u.manecilla || "der")}</select>`) : "") +
        (conAbre(tu) ? campoDiv("Abre hacia", `<select ${at("abre")}>${opcDiv([["dentro", "dentro"], ["fuera", "fuera"]], u.abre || "dentro")}</select>`) : "") +
        (llevaCristal(tu) ? cristalDivHTML(at, u.cristal, tu, u, !u.cristal_propio) : "");
    }
  }
  return `<div class="hueco-div" data-hueco-panel="${zona}|${h.clave}" style="border-top:1px dashed #d8c9a8;padding:5px 0">${s}</div>`;
}
// x: el trabajo o la pieza añadida (con sus medidas A, B, A1); vacío donde no se puede
function panelDivision(t, x) {
  const van = metopasDe(t), zonas = ZONAS_DIV.filter(k => van[k]);
  if (!zonas.length) return "";
  const caja = d => `<div class="anexo" data-panel-div style="border-color:#d8c9a8;background:#fdfaf3"><h4 style="color:#7a5a1e;margin:0 0 4px">Metopas, rellenos y ventanillos</h4>${d}</div>`;
  if (x.forma === "cuadrilatero") return hayDivision(x.division?.hojas) || hayDivision(x.division?.fijo) ? caja(`<div class="aviso">En una descuadrada de 4 lados el programa todavía no calcula metopas: sale sin ellas y PROVISIONAL.</div>`) : "";
  if (t.clase === "fijo" && (+x.TV || +x.TH)) return caja(`<div class=gris>Este fijo lleva ${+x.TV || 0} travesaño(s) vertical(es) y ${+x.TH || 0} horizontal(es) puestos como antes. Para elegir la metopa y lo que va en cada hueco, pásalos aquí.</div>` +
    `<button type="button" data-div-pasar>Pasar a metopas a elegir</button>`);
  return caja(zonas.map(zona => {
    const z = {...zonaNueva(), ...x.division?.[zona]}, at = k => `data-div="${zona}|${k}"`, num = (k, v, tope = "") => `<input class="num" type="number" min="0"${tope} inputmode="numeric" ${at(k)} value="${v || 0}" style="width:70px">`;
    const nh = nMetopas(z.nh), nv = nMetopas(z.nv), enh = z.enteras !== "v", lista = van[zona], arriba = zona === "fijo" && t.clase !== "fijo";
    const inclinado = x.forma === "inclinado";
    let s = (zonas.length > 1 || t.hojas > 1 ? `<div style="margin:6px 0 2px"><b>${nombreZona(t, zona)}</b></div>` : "") +
      campoDiv("Metopas horizontales", num("nh", nh, ` max="${MAX_METOPAS}"`)) + campoDiv("Metopas verticales", num("nv", nv, ` max="${MAX_METOPAS}"`));
    if (arriba && !(+x.A1 > 0)) s += `<div class=gris>Pon el alto del fijo de arriba.</div>`;
    if (nh || nv) {
      const puesta = z.metopa || (lista.find(q => q.de_siempre) || lista[0]).codigo;
      s += campoDiv("Metopa", `<select ${at("metopa")} style="max-width:340px">${lista.map(q => `<option value="${esc(q.codigo)}"${q.codigo === puesta ? " selected" : ""}>${esc(q.texto)}${q.union ? "" : " — unión por confirmar"}</option>`).join("")}</select>`);
      if (nh && nv && !inclinado) s += campoDiv("Van enteras", `<select ${at("enteras")}>${opcDiv([["h", "las horizontales"], ["v", "las verticales"]], enh ? "h" : "v")}</select>`);
      const desde = zona === "hojas" ? ["abajo de la hoja", "la izquierda de la hoja"] : arriba ? ["el borde de abajo del hueco del fijo", "el borde izquierdo del hueco del fijo"] : ["abajo del marco", "la izquierda del marco"];
      const pos = (n, k, nom, de) => !n || inclinado && (k === "pv" || n > 1) ? "" : `<div>${campoDiv(`${nom} (mm, al centro, desde ${de}; 0 = repartida)`, `<span>` + Array.from({length: n}, (_, i) =>
        `<input class="num" type="number" min="0" inputmode="numeric" ${at(`${k}|${i}`)} value="${+z[k]?.[i] || 0}" style="width:80px"${n > 1 ? ` title="metopa ${i + 1}"` : ""}>`).join(" ") + `</span>`)}</div>`;
      s += pos(nh, "ph", nh > 1 ? "Alturas de las horizontales, de abajo arriba" : "Altura de la horizontal", desde[0]) +
           pos(nv, "pv", nv > 1 ? "Distancias de las verticales, de izquierda a derecha" : "Distancia de la vertical", desde[1]);
      if (nh && nv && !inclinado) {
        const f = filasDiv(z), orden = f.map((_, i) => i); if (enh) orden.reverse();
        s += `<div>${campoDiv(enh ? "Verticales en cada franja, de arriba abajo" : "Horizontales en cada franja, de izquierda a derecha", `<span>` + orden.map(i =>
          `<input class="num" type="number" min="0" max="${MAX_METOPAS}" inputmode="numeric" ${at(`filas|${i}`)} value="${f[i]}" style="width:60px">`).join(" ") + `</span>`)}</div>`;
      }
    }
    if (inclinado) return s + (nh || nv ? `<div class=gris>Con la parte de arriba inclinada, todos los huecos llevan el cristal del trabajo.</div>` : "");
    if (nh || nv || zona === "fijo") {
      const {c} = celdasZona(t, x, zona, z);
      const hs = c?.huecos || celdasDiv({...z, ph: [], pv: []}, 1e5, 1e5, 1).huecos;
      if (!c && +x.B > 0 && (nh || nv) && !(arriba && !(+x.A1 > 0))) s += `<div class="aviso error">Con estas medidas las metopas no caben o se cruzan: revisa cuántas son y dónde van.</div>`;
      s += (hs.length > 1 ? `<div style="margin-top:6px"><b>Qué va en cada hueco</b> <span class=gris>(los números del dibujo)</span></div>` : "") +
        [...hs].sort((a, b) => a.n - b.n).map(h => huecoDivHTML(t, x, zona, z, h, hs.length)).join("");
    }
    return s;
  }).join(""));
}
// Un campo del panel cambiado → al dato. Devuelve true si hay que volver a pintar el panel
function ponerDivision(t, x, ruta, valor) {
  const [zona, campo, a, b] = ruta.split("|");
  x.division = x.division || {};
  const z = x.division[zona] = {...zonaNueva(), ...x.division[zona]}, n = Math.max(0, +String(valor).replace(",", ".") || 0);
  let pintar = true;
  if (campo === "nh" || campo === "nv") {
    if (nMetopas(z[campo]) === nMetopas(n)) return false;
    z[campo] = nMetopas(n); z.filas = {};
  }
  else if (campo === "ph" || campo === "pv") {
    const l = Array.from({length: Math.max(+a + 1, nMetopas(campo === "ph" ? z.nh : z.nv))}, (_, i) => +z[campo]?.[i] || 0);
    l[+a] = n; z[campo] = l; pintar = false;
  }
  else if (campo === "filas") z.filas = {...z.filas, [a]: nMetopas(n)};
  else if (campo === "enteras") { z.enteras = valor === "v" ? "v" : "h"; z.filas = {}; z.huecos = {}; }
  else if (campo === "metopa") z.metopa = valor;
  else if (campo === "hueco") {
    z.huecos = {...z.huecos};
    const h = z.huecos[a] = {...z.huecos[a]};
    if (b === "modo") {
      if (valor === "igual") delete z.huecos[a];
      else {
        h.modo = valor;
        if (valor === "relleno" && !h.cristal) { const C = cristalesDiv(), chapa = q => /BICHAPA|BIPANEL/i.test(q.composicion + q.descripcion), l = C.filter(chapa); h.cristal = nuevoCristalDiv(primerCristal(l.length ? l : C, t, x)); }
        if (valor === "unidad" && !h.unidad) h.unidad = unidadNueva(t);
      }
    } else {
      const u = h.unidad = h.modo === "unidad" ? {...h.unidad} : h.unidad, de = h.modo === "unidad" ? u : h, tu = h.modo === "unidad" ? tipoActualDe({codigo: u.tipo}) : t, C = cristalesDiv();
      if (!h.unidad) delete h.unidad;
      const mio = h.modo === "unidad" ? u : x;
      if (b === "cri-tipo") {
        if (h.modo === "unidad") u.cristal_propio = valor !== "igual";
        de.cristal = valor && valor !== "igual" ? nuevoCristalDiv(primerCristal(C.filter(q => q.tipo === valor), tu, mio), de.cristal) : null;
      }
      else if (b === "cri-acab") de.cristal = nuevoCristalDiv(primerCristal(C.filter(q => q.tipo === (datosCristal(de.cristal)?.tipo) && q.acabado === valor), tu, mio), de.cristal);
      else if (b === "cri-comp") de.cristal = nuevoCristalDiv(C.find(q => q.codigo === valor), de.cristal);
      else if (b === "cri-precio") { ponerPrecioCristal(de.cristal, valor); pintar = false; }
      else if (b === "serie") {
        const l = DATOS.tipos.filter(q => q.serie === valor && valeDentro(q));
        if (l.length) u.tipo = (l.find(q => /-V1P$/.test(q.codigo)) || l.find(q => q.clase === "ventana") || l[0]).codigo;
      }
      else if (b === "holgura") { u.holgura = n; pintar = false; }
      else { u[b] = valor; pintar = ["tipo", "montaje", "apertura", "abre"].includes(b); }
    }
  }
  limpiarDivision(x);
  return pintar;
}
function limpiarDivision(x) {  // sin nada pedido, sin dato: el trabajo queda como los de siempre
  for (const k of Object.keys(x.division || {})) if (!hayDivision(x.division[k])) delete x.division[k];
  if (x.division && !Object.keys(x.division).length) delete x.division;
}
// Los travesaños de antes (TV, TH, HT) pasados a metopas. m: donde están las medidas (en el móvil, h.medidas)
function pasarTravesanos(x, m = x) {
  const {nv, nh, ht} = travFijo({TV: m.TV, TH: m.TH, HT: m.HT});
  x.division = {...x.division, fijo: {...zonaNueva(), nh: nMetopas(nh), nv: nMetopas(nv), ph: nh === 1 && ht > 0 ? [ht] : []}};
  for (const k of ["TV", "TH", "HT"]) delete m[k];
}
// Al cambiar de modelo: fuera, diciéndolo, lo que el nuevo no admite. rec: lo que se recuerda por si se vuelve
function ajustarDivision(x, t, rec, dicho) {
  if (!t?.campos) return;
  const van = metopasDe(t);
  if (!x.division && rec.division && Object.keys(rec.division).every(k => van[k])) { x.division = rec.division; rec.division = null; dicho.push("Se vuelven a poner las metopas que habías elegido."); }
  if (!x.division) return;
  const no = Object.keys(x.division).filter(k => !van[k] && hayDivision(x.division[k]));
  if (no.length) {
    rec.division = JSON.parse(JSON.stringify(x.division));
    for (const k of no) delete x.division[k];
    dicho.push(`${t.codigo} no admite metopas en ${no.map(k => k === "hojas" ? "la hoja" : "el fijo").join(" ni en ")}: se quitan (si vuelves al otro modelo, se ponen otra vez).`);
  }
  for (const [k, z] of Object.entries(x.division)) if (z.metopa && !van[k]?.some(q => q.codigo === z.metopa)) {
    dicho.push(`La metopa ${z.metopa} no es de ${t.codigo}: se pone la de su serie.`); z.metopa = "";
  }
  limpiarDivision(x);
}
// ------ en palabras, para el presupuesto y la hoja de trabajo (con lo que devuelve el cálculo)
function divisionTexto(t, m, taller) {
  return ZONAS_DIV.filter(k => m?.division?.[k]?.luz).map(zona => {
    const z = m.division[zona], {c, a, ox, oy} = celdasZona(t, m, zona, z);
    if (!c) return "";
    const donde = zona === "hojas" ? (t.hojas > 1 ? "en cada hoja" : "en la hoja") : t.clase === "fijo" ? "" : "en el fijo de arriba";
    const hs = [...c.huecos].sort((p, q) => p.n - q.n).map(h => ({...h, d: z.huecos?.[h.clave] || {}}));
    const cab = c.metopas.length ? `${taller ? `Metopas ${esc(z.metopa)}` : c.metopas.length > 1 ? "Con divisiones interiores" : "Con división interior"}${donde ? " " + donde : ""}: ${esc(z.texto || "")}` : `Relleno ${donde || "del fijo"}`;
    if (!taller) {  // al cliente, lo distinto y dónde va
      const otros = hs.filter(h => h.d.modo && h.d.modo !== "igual"), sitio = h => sitioDiv(h, hs.length);
      return `<div style="margin:3px 0">${cab}${otros.length ? ". " + otros.map(h => `${sitio(h) ? esc(_may1(sitio(h))) + ": " : ""}${esc(h.d.modo === "unidad" ? paraCliente(h.d.texto) : h.d.texto || "")}`).join("; ") : ""}</div>`;
    }
    const centro = (eje, k, o) => [...new Set(c.metopas.filter(q => q.eje === eje).map(q => Math.round((q[k] + a / 2 + o) * 10) / 10))].sort((p, q) => p - q);
    const ref = zona === "hojas" ? "por fuera de la hoja" : t.clase === "fijo" ? "por fuera del marco" : "desde el hueco libre del fijo";
    const alt = centro("h", "y", oy), dis = centro("v", "x", ox);
    return `<div style="margin:4px 0"><b>${cab}</b>` + (alt.length ? `<br>Altura al centro, desde abajo ${ref}: <b>${alt.map(mm).join(" · ")}</b> mm` : "") +
      (dis.length ? `<br>Distancia al centro, desde la izquierda vista por dentro, ${ref}: <b>${dis.map(mm).join(" · ")}</b> mm` : "") +
      hs.map(h => `<br>${hs.length > 1 ? `Hueco <b>${h.n}</b> (${esc(sitioDiv(h, hs.length))})` : "Hueco"}, libre ${mm(h.d.ancho ?? Math.round(h.w))} × ${mm(h.d.alto ?? Math.round(h.h))}: ${esc(h.d.taller || h.d.texto || "")}`).join("") + `</div>`;
  }).join("");
}
const _may1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const divisionDoc = (v, taller) => { const p = divisionTexto(v.tipo, v.medidas, taller), as = (v.anexos || []).map((a, i) => { const s = a.desconocido ? "" : divisionTexto(a.tipo, a.medidas, taller); return s && `<div>Pieza ${i + 2}: ${s}</div>`; }).join("");
  return (p && as || p && v.anexos?.length ? `<div>Pieza 1: ${p}</div>` : p) + as; };
const divisionCorta = m => ZONAS_DIV.flatMap(k => Object.values(m?.division?.[k]?.huecos || {})).filter(h => h.modo && h.modo !== "igual").sort((a, b) => a.n - b.n)
  .map(h => `hueco ${h.n}: ${h.unidad?.tipo || h.texto || "sin relleno"}`);
// Una ventana o puerta dibujada en (x0, y0) a escala k (px por mm). o: {col, fondo, hoja, flecha, ins}
// Ventanillos AL-7 de apertura superior (17-12-2026, Valentín: «En la AL-7 falta el ventanillo apertura superior con
// junquillo (hoja 0721) y sin junquillo (hoja 0723)»): bisagras abajo y cierre arriba (18-12-2026). Igual que calculo.apertura_superior.
const aperturaSuperior = t => !!t && /-V1(P|OS)$/.test(t.codigo || "");
// Lo que el dibujo saca del despiece (calculo.info_dibujo; 21-12-2026, Valentín, informe Revision_dibujos: «Corrige los
// fallos de representación gráfica detectados, especialmente los fijos laterales, los montantes de los fijos superiores
// y la representación de las lamas»): fijo lateral, montantes del fijo de arriba, cristal del fijo sin medir, lamas,
// bisagras según el alto y la hoja de los ventanillos. Si el tipo viene de un trabajo guardado (sin «dibujo»), se busca
// por su código en los tipos de ahora, así los presupuestos y hojas viejos se dibujan igual sin tocarlos.
const tipoActualDe = t => (t && typeof DATOS !== "undefined" && DATOS && Array.isArray(DATOS.tipos) && DATOS.tipos.find(x => x.codigo === t.codigo)) || null;
const infoDibujo = t => (t && (t.dibujo || tipoActualDe(t)?.dibujo)) || {};
// Lado del fijo lateral, visto desde dentro (21-12-2026, Valentín: «incorpora la posibilidad de elegir el fijo lateral a
// la izquierda o a la derecha en AL67RPT-HO1F y AL19RPT-C1F»): «der» por defecto (y en los presupuestos de antes, sin dato)
const conFijoLado = t => !!infoDibujo(t).fijo_lateral;
const fijoIzq = m => m?.fijo_lado === "izq";
// Marco inferior de las puertas (23-12-2026, Valentín: «que se pueda poner elegir un marco inferior en la puerta»): lo que
// deja cada tipo lo da calculo.marcos_inferiores; sin elegir nada, sin marco abajo, como siempre.
const marcosInf = t => t?.marcos_inferiores || [];
const opcionesMarcoInf = (t, x) => [["", "no, sin marco abajo"], ...marcosInf(t).map(q => [q.codigo, q.texto])]
  .map(([v, n]) => `<option value="${v}"${v === (x?.marco_inferior || "") ? " selected" : ""}>${n}</option>`).join("");
const ponerMarcoInf = (x, v) => { if (v) x.marco_inferior = v; else delete x.marco_inferior; };
// Al pasar el fijo al otro lado, la pieza se da la vuelta entera: las bisagras de la hoja también cambian de lado
// (la manilla sigue junto al fijo). Lo usan el editor y el móvil al pulsar el fijo o cambiar el desplegable.
function cambiarFijoLado(t, x, lado) {
  if (!x || !conFijoLado(t)) return;
  const antes = fijoIzq(x) ? "izq" : "der", nuevo = lado || (antes === "izq" ? "der" : "izq");
  if (nuevo === antes) return;
  x.fijo_lado = nuevo;
  if (t.clase !== "corredera") x.bisagras = x.bisagras === "der" ? "izq" : "der";
}
// Un modelo que no está en el programa (27-12-2026): ocupa su sitio con «?», nunca desaparece. Igual que calculo.tipo_desconocido()
const tipoDesconocido = codigo => ({codigo: String(codigo || "").trim() || "sin modelo", serie: "", titulo: "", descripcion: "MODELO DESCONOCIDO", clase: "desconocido", hojas: 0, medidas: ["A", "B"]});
function ventanaSVG(tipo, m, x0, y0, k, o) {
  if (tipo?.clase === "desconocido") {
    const w = ((+m.B || 0) + (+m.B1 || 0)) * k, h = ((+m.A || 0) + (+m.A1 || 0)) * k;
    return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#fdeaea" stroke="#c00" stroke-width="2" stroke-dasharray="5 4"/>` +
      `<text x="${x0 + w / 2}" y="${y0 + h / 2 + 7}" text-anchor="middle" fill="#c00" font-size="20" font-weight="bold">?</text>`;
  }
  if (esInclinado(tipo, m)) {  // fijo con la parte de arriba inclinada (16-12-2026)
    const w = (+m.B || 0) * k, hl = (+m.A || 0) * k, hr = (+m.A2 || 0) * k, h = Math.max(hl, hr), d = o.ins, yb = y0 + h;
    const yTop = x => yb - hl + (hl - hr) * (x - x0) / Math.max(1, w), sec = Math.hypot(w, hl - hr) / Math.max(1, w);
    const pts = l => l.map(p => p.join(",")).join(" ");
    let s = `<polygon points="${pts([[x0, yTop(x0)], [x0 + w, yTop(x0 + w)], [x0 + w, yb], [x0, yb]])}" fill="${o.fondo}" stroke="${o.col}" stroke-width="2"/>` +
      `<polygon points="${pts([[x0 + d, yTop(x0 + d) + d * sec], [x0 + w - d, yTop(x0 + w - d) + d * sec], [x0 + w - d, yb - d], [x0 + d, yb - d]])}" fill="none" stroke="${o.hoja}"/>` +
      (travFijo(m).nv || travFijo(m).nh ? travesanosSVG(m, x0, yb, w, x => yTop(x) + d * sec, d, k, o) :
      `<line x1="${x0 + w * 0.3}" y1="${yb - h * 0.3}" x2="${x0 + w * 0.55}" y2="${yb - Math.min(hl, hr) * 0.6}" stroke="${o.hoja}" stroke-opacity=".45"/>`);
    if (o.textos) s += `<text x="${x0 + w / 2}" y="${yb - d - 8}" text-anchor="middle" fill="#666">fijo inclinado</text>`;
    // los dos altos dentro solo en un conjunto; solo, van por fuera como cotas (16-12-2026, Valentín: «quiero que el
    // 1200 lo marque por fuera como el 1400 y el 3000»)
    if (o.textos && !o.cotasFuera) s += `<text x="${x0 + d + 4}" y="${yb - Math.min(hl, 2 * h / 3) / 2}" fill="#1f4e79" font-size="10">${mm(+m.A)}</text>` +
      `<text x="${x0 + w - d - 4}" y="${yb - Math.min(hr, 2 * h / 3) / 2}" text-anchor="end" fill="#1f4e79" font-size="10">${mm(+m.A2)}</text>`;
    return s;
  }
  const conN = (tipo?.medidas || []).includes("N"), inf = infoDibujo(tipo);
  // Fijo lateral (21-12-2026, informe Revision_dibujos, «Dos fijos laterales que no se ven»): el cálculo lleva dos
  // cristales y el dibujo salía con una sola hoja de todo el ancho. AL67RPT-HO1F: B = hoja y B1 = fijo; AL19RPT-C1F: B
  // entero, mitad hoja y mitad fijo (hoja ruleta (B/2)−41 y junquillo del fijo (B/2)−38,5). La hoja (flecha, bisagras,
  // manilla) se dibuja solo en su parte y el fijo a la derecha visto desde dentro (desde fuera, en espejo).
  // El lado se elige (21-12-2026): «izq» pone el fijo a la izquierda visto desde dentro; la hoja va al otro lado y la
  // flecha de la corredera apunta siempre hacia el fijo. Pulsando el fijo (data-fijo-lado = nº de pieza) se cambia.
  if (inf.fijo_lateral && !o.parteHoja) {
    const Bm = +m.B || 0, bh = inf.fijo_lateral === "B1" ? Bm : Bm / 2, bf = inf.fijo_lateral === "B1" ? (+m.B1 || 0) : Bm / 2;
    if (bh > 0 && bf > 0) {
      const izqF = fijoIzq(m), wf = bf * k, xf = izqF ? x0 : x0 + bh * k, xh = izqF ? x0 + wf : x0, xt = izqF ? xf + wf : xf;
      const hf = ((+m.A || 0) + (+m.A1 || 0)) * k, d = o.ins;
      let s = ventanaSVG(tipo, {...m, B: bh, B1: 0}, xh, y0, k, {...o, parteHoja: izqF ? "izq" : "der"});
      s += `<g data-fijo-lado="${o.pieza ?? 0}" style="cursor:pointer"><title>Fijo lateral (pulsa para pasarlo al otro lado)</title>` +
           `<rect x="${xf}" y="${y0}" width="${wf}" height="${hf}" fill="${o.fondo}" stroke="${o.col}" stroke-width="2" data-fijo-lateral="${izqF ? "izq" : "der"}"/>` +
           `<line x1="${xt}" y1="${y0}" x2="${xt}" y2="${y0 + hf}" stroke="${o.col}" stroke-width="3"/>` +  // travesaño (1971R, 6755R)
           `<rect x="${xf + d}" y="${y0 + d}" width="${Math.max(0, wf - 2 * d)}" height="${Math.max(0, hf - 2 * d)}" fill="none" stroke="${o.hoja}"/>` +
           `<line x1="${xf + wf * 0.3}" y1="${y0 + hf * 0.62}" x2="${xf + wf * 0.62}" y2="${y0 + hf * 0.3}" stroke="${o.hoja}" stroke-opacity=".45"/>` +
           `<line x1="${xf + wf * 0.42}" y1="${y0 + hf * 0.7}" x2="${xf + wf * 0.7}" y2="${y0 + hf * 0.42}" stroke="${o.hoja}" stroke-opacity=".45"/>` +
           (o.textos ? `<text x="${xf + wf / 2}" y="${y0 + hf / 2 + 4}" text-anchor="middle" fill="#666">fijo</text>` : "") + `</g>`;
      return s;
    }
  }
  const w = ((+m.B || 0) + (conN ? 0 : (+m.B1 || 0))) * k, h = ((+m.A || 0) + (+m.A1 || 0) + subeEscalera(tipo, m)) * k, a1 = (+m.A1 || 0) * k, d = o.ins;
  let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${o.fondo}" stroke="${o.col}" stroke-width="2"/>`;
  if (a1 > 0) {
    s += `<line x1="${x0}" y1="${y0 + a1}" x2="${x0 + w}" y2="${y0 + a1}" stroke="${o.col}" stroke-width="2"/>`;
    // Montantes del fijo de arriba (21-12-2026, informe Revision_dibujos): los travesaños verticales del despiece (2941
    // A1−50 en AL14/AL15-C2F…) parten solo el fijo de arriba, repartidos; las hojas de abajo no se copian arriba.
    const nm = Math.min(6, Math.max(0, Math.floor(+inf.montantes_fijo || 0))), tv = Math.max(2, 30 * k), sec = w / (nm + 1);
    for (let j = 1; j <= nm; j++)
      s += `<rect x="${x0 + j * sec - tv / 2}" y="${y0}" width="${tv}" height="${a1}" fill="${o.col}" fill-opacity=".35" stroke="${o.col}" data-montante="1"/>`;
    if (hayDivision(m.division?.fijo)) s += divisionSVG(tipo, m, "fijo", x0 + 2, y0 + 2, Math.max(0, w - 4), Math.max(0, a1 - 4), k, o);  // 28-12-2026
    else if (o.textos) {
      // el cálculo no saca el cristal del fijo de arriba: el aviso también junto al dibujo (no está en el precio)
      const sinMedir = inf.fijo_sin_medir, dos = sinMedir && a1 >= 24, fs = Math.max(7, Math.min(11, (sec - 6) / 9.5));
      s += `<text x="${x0 + sec / 2}" y="${y0 + a1 / 2 + (dos ? -2 : 4)}" text-anchor="middle" fill="#666"${sinMedir && !dos ? ` font-size="${Math.max(7, Math.min(11, (sec - 6) / 11))}"` : ""}>fijo${sinMedir && !dos ? " · cristal sin medir" : ""}</text>` +
           (dos ? `<text x="${x0 + sec / 2}" y="${y0 + a1 / 2 + 11}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="#b5651d" stroke="#fff" stroke-width="3" paint-order="stroke">cristal sin medir</text>` : "");
      for (let j = 1; j <= nm; j++) s += `<text x="${x0 + (j + 0.5) * sec}" y="${y0 + a1 / 2 + 4}" text-anchor="middle" fill="#666">fijo</text>`;
    }
  }
  if (tipo.clase === "mosquitero") {  // mosquitera: marco y tela en cuadrícula (y la Kombo con su travesaño: antes salía como ventana, 06-12-2026)
    let t = "";
    const paso = Math.max(5, 60 * k);
    for (let x = x0 + d + paso; x < x0 + w - d; x += paso) t += `<line x1="${x}" y1="${y0 + d}" x2="${x}" y2="${y0 + h - d}"/>`;
    for (let y = y0 + d + paso; y < y0 + h - d; y += paso) t += `<line x1="${x0 + d}" y1="${y}" x2="${x0 + w - d}" y2="${y}"/>`;
    s += `<rect x="${x0 + d}" y="${y0 + d}" width="${Math.max(0, w - 2 * d)}" height="${Math.max(0, h - 2 * d)}" fill="none" stroke="${o.hoja}"/>` +
         `<g stroke="${o.hoja}" stroke-opacity=".3" stroke-width=".6">${t}</g>` +
         (tipo.serie === "KOMBO" ? `<line x1="${x0 + d}" y1="${y0 + h / 2}" x2="${x0 + w - d}" y2="${y0 + h / 2}" stroke="${o.hoja}" stroke-width="${Math.max(2, 3 * k * 10)}"/>` : "") +
         (o.textos ? `<text x="${x0 + w / 2}" y="${y0 + h - d - 8}" text-anchor="middle" fill="#666">mosquitera</text>` : "");
    return s;
  }
  if (tipo.clase === "cristal") {  // cristal suelto (07-12-2026): el cristal solo, con dos reflejos
    s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#e3f1f8" stroke="#7fa7bb" stroke-width="1.5"/>` +
        `<line x1="${x0 + w * .15}" y1="${y0 + h * .45}" x2="${x0 + w * .45}" y2="${y0 + h * .15}" stroke="#fff" stroke-width="3"/>` +
        `<line x1="${x0 + w * .25}" y1="${y0 + h * .55}" x2="${x0 + w * .55}" y2="${y0 + h * .25}" stroke="#fff" stroke-width="2"/>`;
    return s + (o.textos ? `<text x="${x0 + w / 2}" y="${y0 + h - 8}" text-anchor="middle" fill="#666">cristal</text>` : "");
  }
  if (tipo.clase === "enmarcado") {  // enmarcado solo: el tubo alrededor, A y B por fuera (05-12-2026)
    const v = Math.max(2, (m.enmarcado?.perfil ? (+m.enmarcado.vista || vistaTubo(m.enmarcado.perfil)) : 40) * k);
    s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#8d7aa8" fill-opacity=".55" stroke="${o.col}" stroke-width="1.5"/>` +
        `<rect x="${x0 + v}" y="${y0 + v}" width="${Math.max(0, w - 2 * v)}" height="${Math.max(0, h - 2 * v)}" fill="${o.fondo}" stroke="${o.col}"/>`;
    if (o.textos) s += `<text x="${x0 + w / 2}" y="${y0 + h / 2 + 4}" text-anchor="middle" fill="#666">enmarcado${m.enmarcado?.perfil ? " " + esc(m.enmarcado.perfil) : ""}</text>`;
    return s;
  }
  if (tipo.clase === "barandilla") {  // barandilla (05-12-2026): patas cada 1,25 m como mucho, pasamano, guías y barrotes o cristal
    const cod = tipo.codigo.split("-").pop(), B = +m.B || 0;
    if (cod === "B13") {  // balcón francés (25-12-2026): un cristal entre dos perfiles de pie, uno a cada lado
      const p = Math.max(4, 44 * k);
      return `<rect x="${x0 + p / 2}" y="${y0}" width="${Math.max(0, w - p)}" height="${h}" fill="#dfeef5" fill-opacity=".5" stroke="${o.hoja}"/>` +
        `<line x1="${x0 + w * 0.35}" y1="${y0 + h * 0.65}" x2="${x0 + w * 0.6}" y2="${y0 + h * 0.3}" stroke="${o.hoja}" stroke-opacity=".45"/>` +
        [x0, x0 + w - p].map(x => `<rect x="${x}" y="${y0}" width="${p}" height="${h}" fill="${o.col}" fill-opacity=".6" stroke="${o.col}"/>`).join("");
    }
    if (cod === "B14" || cod === "B15") {  // ALB5 Classic (25-12-2026): pilares metidos en los extremos y pasamanos por encima; barrotes o cristal
      const vid = cod === "B15", ext = vid ? 75 : 50, T2 = Math.max(1, Math.ceil((B - 2 * ext) / (vid ? 1100 : 1200) - 1e-9)), pt = Math.max(2, 40 * k), ph = Math.max(3, 40 * k);
      const px = i => x0 + (ext + (B - 2 * ext) * i / T2) * k, tp = Math.max(2, 25 * k), yv = y0 + ph + tp, ya = y0 + h - Math.max(3, 90 * k);
      s = "";
      if (vid) {
        const nv = Math.max(1, Math.ceil(B / 1250 - 1e-9)), sv = Math.max(1.5, 10 * k), av = (w - (nv - 1) * sv) / nv;
        for (let i = 0; i < nv; i++) { const x = x0 + i * (av + sv);
          s += `<rect x="${x}" y="${yv}" width="${av}" height="${Math.max(0, ya - yv)}" fill="#dfeef5" fill-opacity=".5" stroke="${o.hoja}"/>` +
               `<line x1="${x + av * 0.35}" y1="${yv + (ya - yv) * 0.65}" x2="${x + av * 0.6}" y2="${yv + (ya - yv) * 0.3}" stroke="${o.hoja}" stroke-opacity=".45"/>`; }
      } else for (let i = 0; i < T2; i++) {
        const nb = Math.max(1, Math.ceil((B - 2 * ext) / T2 / 120 - 1e-9) - 1), bw = Math.max(1.2, 20 * k);
        for (let j = 1; j <= nb; j++) s += `<rect x="${px(i) + (px(i + 1) - px(i)) * j / (nb + 1) - bw / 2}" y="${yv}" width="${bw}" height="${Math.max(0, ya - yv)}" fill="${o.hoja}" fill-opacity=".5"/>`;
      }
      s += `<rect x="${x0}" y="${ya}" width="${w}" height="${tp}" fill="${o.fondo}" stroke="${o.col}"/>`;
      for (let i = 0; i <= T2; i++) s += `<rect x="${px(i) - pt / 2}" y="${y0 + ph}" width="${pt}" height="${Math.max(0, h - ph)}" fill="${o.col}" fill-opacity=".5" stroke="${o.col}"/>`;
      return s + `<rect x="${x0}" y="${y0}" width="${w}" height="${ph + tp}" fill="${o.col}" fill-opacity=".35" stroke="${o.col}"/>`;
    }
    if (/^B([789]|1[012])$/.test(cod)) {  // ALB5 Glass (22-12-2026): sin patas, cristales de 2 m como mucho con 1 cm entre ellos y el perfil abajo
      const n = Math.max(1, Math.ceil(B / 2000 - 1e-9)), sep = Math.max(1.5, 10 * k), aw = (w - (n - 1) * sep) / n, ph = Math.max(4, (cod === "B10" ? 80 : 120) * k);
      s = "";
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (aw + sep);
        s += `<rect x="${x}" y="${y0}" width="${aw}" height="${h}" fill="#dfeef5" fill-opacity=".5" stroke="${o.hoja}"/>` +
             `<line x1="${x + aw * 0.35}" y1="${y0 + h * 0.6}" x2="${x + aw * 0.6}" y2="${y0 + h * 0.25}" stroke="${o.hoja}" stroke-opacity=".45"/>`;
      }
      return s + `<rect x="${x0}" y="${y0 + h - ph}" width="${w}" height="${ph}" fill="${o.col}" fill-opacity=".6" stroke="${o.col}"/>`;
    }
    const D = cod === "B4" ? +m.D || 0 : 0;
    const T = Math.max(1, Math.ceil(Math.hypot(B, D) / 1250));  // apoyos cada 1250 mm (Gustavo, 07-12-2026)  // en la escalera, los tramos por el largo inclinado, como el cálculo (06-12-2026)
    const pw = Math.max(2, ({B4: 70, B6: 70, B5: 60})[cod] * k || 40 * k), gh = Math.max(2, 48 * k);
    const lt = (w - (T + 1) * pw) / T, cristal = cod === "B3", bw = Math.max(1.5, ({B2: 30, B6: 32})[cod] * k || 15 * k);
    if (cod === "B5") {  // horizontal (05-12-2026): pies 60x60 y tubos 60x20 con 100 mm libres como mucho
      const n = Math.max(1, Math.ceil(((+m.A || 0) - 100) / 120)), th = Math.max(1.5, 20 * k), gap = (h - n * th) / (n + 1);
      s = "";
      for (let i = 0; i <= T; i++) s += `<rect x="${x0 + i * (lt + pw)}" y="${y0}" width="${pw}" height="${h}" fill="${o.col}" fill-opacity=".5" stroke="${o.col}"/>`;
      for (let i = 0; i < T; i++) for (let j = 0; j < n; j++)
        s += `<rect x="${x0 + pw + i * (lt + pw)}" y="${y0 + gap + j * (gap + th)}" width="${lt}" height="${th}" fill="${o.hoja}" fill-opacity=".5" stroke="${o.hoja}"/>`;
      return s;
    }
    if (cod === "B4") {  // escalera (11-12-2026, Valentín: «la barandilla de escalera no está mal dibujada???»): sube D de izquierda a
      // derecha; patas y barrotes verticales, pasamano y guías inclinados, cada punto a A del escalón que tiene debajo
      const Hh = Math.max(0, (+m.A || 0) * k), Ds = h - Hh, yb = x => y0 + h - (x - x0) / Math.max(1, w) * Ds, yt = x => yb(x) - Hh;
      const banda = (xa, xb, da, db, col, op) => `<polygon points="${xa},${yt(xa) + da} ${xb},${yt(xb) + da} ${xb},${yt(xb) + db} ${xa},${yt(xa) + db}" fill="${col}" fill-opacity="${op}" stroke="${col}"/>`;
      const bandaAbajo = (xa, xb, g) => `<polygon points="${xa},${yb(xa) - g} ${xb},${yb(xb) - g} ${xb},${yb(xb)} ${xa},${yb(xa)}" fill="none" stroke="${o.col}"/>`;
      s = "";
      for (let i = 0; i < T; i++) {
        const xa = x0 + pw + i * (lt + pw), xb = xa + lt, ga = 30 * k + gh, gb = 30 * k + 2 * gh;
        s += banda(xa, xb, ga, gb, o.col, 0) + bandaAbajo(xa, xb, gh);
        const n = Math.max(1, Math.ceil((lt / k - 100) / (100 + bw / k))), gap = (lt - n * bw) / (n + 1);
        for (let j = 0; j < n; j++) {
          const xc = xa + gap + j * (gap + bw) + bw / 2, ya = yt(xc) + gb, yz = yb(xc) - gh;
          s += `<rect x="${xc - bw / 2}" y="${ya}" width="${bw}" height="${Math.max(0, yz - ya)}" fill="${o.hoja}" fill-opacity=".5"/>`;
        }
      }
      for (let i = 0; i <= T; i++) { const xp = x0 + i * (lt + pw), xc = xp + pw / 2;
        s += `<rect x="${xp}" y="${yt(xc)}" width="${pw}" height="${Hh}" fill="${o.col}" fill-opacity=".5" stroke="${o.col}"/>`; }
      s += banda(x0, x0 + w, 0, Math.max(3, 70 * k), o.col, .35);  // pasamano por encima de las patas
      if (o.textos && D > 0) {  // diagonal de la escalera, marcada encima del pasamano (11-12-2026, Valentín)
        const xa = x0 + pw * 1.5, xb = x0 + w * 0.82, off = 12, ya = yt(xa) - off, yb2 = yt(xb) - off, ang = Math.atan2(yb2 - ya, xb - xa) * 180 / Math.PI;
        const xm = (xa + xb) / 2, ym = (ya + yb2) / 2, diag = Math.round(Math.hypot(+m.B || 0, D));
        s += `<line x1="${xa}" y1="${ya}" x2="${xb}" y2="${yb2}" stroke="#1f4e79"/>` +
             [xa, xb].map(x => `<line x1="${x}" y1="${yt(x) - off - 4}" x2="${x}" y2="${yt(x) - off + 4}" stroke="#1f4e79"/>`).join("") +
             `<text x="${xm}" y="${ym - 3}" text-anchor="middle" font-size="10" font-weight="700" fill="#1f4e79" transform="rotate(${ang} ${xm} ${ym})">${mm(diag)}</text>`;
      }
      // el texto, en el hueco de abajo a la derecha (debajo de la escalera)
      // «alto · sube» va debajo de la medida del largo (en `dibujo`): dentro se montaba sobre la barandilla con poco desnivel
      if (o.textos && !(D > 0)) s += `<text x="${x0 + w / 2}" y="${y0 + h * 0.55}" text-anchor="middle" font-size="11" font-weight="600" fill="#b42318" paint-order="stroke" stroke="#fff" stroke-width="3">pon el desnivel D</text>`;
      return s;
    }
    const hc = cod === "B6" ? Math.min(h * 0.7, (+m.C || 0) * k) : 0;  // panel de cojinete abajo
    s = `<rect x="${x0}" y="${y0}" width="${w}" height="${Math.max(3, 70 * k)}" fill="${o.col}" fill-opacity=".35" stroke="${o.col}"/>`;
    for (let i = 0; i <= T; i++) s += `<rect x="${x0 + i * (lt + pw)}" y="${y0}" width="${pw}" height="${h}" fill="${o.col}" fill-opacity=".5" stroke="${o.col}"/>`;
    for (let i = 0; i < T; i++) {
      const x = x0 + pw + i * (lt + pw);
      s += `<rect x="${x}" y="${y0 + 30 * k + gh}" width="${lt}" height="${gh}" fill="none" stroke="${o.col}"/>` +
           `<rect x="${x}" y="${y0 + h - gh}" width="${lt}" height="${gh}" fill="none" stroke="${o.col}"/>`;
      const yt = y0 + 30 * k + 2 * gh, yb = y0 + h - gh - hc;
      if (hc > 0) {
        s += `<rect x="${x}" y="${yb}" width="${lt}" height="${hc}" fill="${o.col}" fill-opacity=".2" stroke="${o.col}"/>`;
        const nc = Math.max(1, Math.ceil(lt / k / 500)), cw = Math.max(3, 46 * k), ch = Math.max(3, 57 * k);
        for (let j = 0; j < nc; j++) s += `<rect x="${x + (j + 0.5) * lt / nc - cw / 2}" y="${yb + hc / 2 - ch / 2}" width="${cw}" height="${ch}" rx="2" fill="${o.hoja}" fill-opacity=".55"/>`;
      }
      if (cristal) s += `<rect x="${x + 4}" y="${yt}" width="${Math.max(0, lt - 8)}" height="${Math.max(0, yb - yt)}" fill="none" stroke="${o.hoja}"/>` +
                        `<line x1="${x + lt * 0.3}" y1="${yt + (yb - yt) * 0.7}" x2="${x + lt * 0.6}" y2="${yt + (yb - yt) * 0.3}" stroke="${o.hoja}" stroke-opacity=".45"/>`;
      else {
        const n = Math.ceil((lt / k - 100) / (100 + bw / k)), gap = (lt - n * bw) / (n + 1);
        for (let j = 0; j < n; j++) s += `<rect x="${x + gap + j * (gap + bw)}" y="${yt}" width="${bw}" height="${Math.max(0, yb - yt)}" fill="${o.hoja}" fill-opacity=".5"/>`;
      }
    }
    return s;
  }
  if (tipo.clase === "reja") {  // rejas (05-12-2026): cerco de 40x20 y barrotes con 100 mm libres como mucho
    const suf = tipo.codigo.split("-").pop(), horiz = suf === "RJ4", g = Math.max(2, 40 * k);
    const bw = Math.max(1.5, ({RJ1: 32, RJ2: 30, RJ3: 30, RJ4: 32})[suf] * k), L = (horiz ? h : w) - 2 * g;
    const n = Math.max(1, Math.floor((L / k - 100) / ((bw / k) + 100)) + 1), gap = (L - n * bw) / (n + 1);
    s = `<path d="M${x0 + g / 2} ${y0 + g / 2}H${x0 + w - g / 2}V${y0 + h - g / 2}H${x0 + g / 2}Z" fill="none" stroke="${o.col}" stroke-width="${g}" stroke-opacity=".55"/>`;
    for (let j = 0; j < n; j++) s += horiz
      ? `<rect x="${x0 + g}" y="${y0 + g + gap + j * (gap + bw)}" width="${Math.max(0, w - 2 * g)}" height="${bw}" fill="${o.hoja}" fill-opacity=".5"/>`
      : `<rect x="${x0 + g + gap + j * (gap + bw)}" y="${y0 + g}" width="${bw}" height="${Math.max(0, h - 2 * g)}" fill="${o.hoja}" fill-opacity=".5"/>`;
    return s;
  }
  if (/-G2$/.test(tipo.codigo)) {  // guillotina (05-12-2026): dos hojas, una encima de otra, que suben y bajan
    const hh = h / 2;
    for (let i = 0; i < 2; i++) {
      const y = y0 + i * hh, xc = x0 + w / 2, yc = y + hh / 2, l = Math.min(o.textos ? 14 : 10, hh / 4), dir = i ? -1 : 1;
      s += `<rect x="${x0 + d}" y="${y + d}" width="${Math.max(0, w - 2 * d)}" height="${Math.max(0, hh - 2 * d)}" fill="none" stroke="${o.hoja}"/>` +
           `<line x1="${xc}" y1="${yc - l * dir}" x2="${xc}" y2="${yc + l * dir}" stroke="${o.flecha}" stroke-width="2"/>` +
           `<path d="M${xc} ${yc + l * dir} l-${l / 3} ${-l / 2 * dir} h${2 * l / 3}z" fill="${o.flecha}"/>`;
    }
    return s;
  }
  if (tipo.clase === "precerco" || tipo.clase === "remate") {  // precercos, premarcos y remates (05-12-2026): solo el marco
    const sufV = tipo.codigo.split("-").pop(), suf = sufV.replace(/V$/, ""), sin_abajo = /^R[13-7]$/.test(sufV);  // R1, R3–R7: dos jambas y el dintel (de puerta); R1V, R4V…: de ventana, todo el perímetro (Gustavo, 07-12-2026)
    const g = Math.max(2, ({K39: 40, K72: 72, PM30: 30, PM60: 60, R1: 60, R2: 20, R3: 40, R4: 40, R5: 30, R6: 80, R7: 70})[suf] * k || 30 * k);
    const L = x0 + g / 2, T = y0 + g / 2, R = x0 + w - g / 2, Bm = sin_abajo ? y0 + h : y0 + h - g / 2;
    s = `<path d="M${L} ${Bm}V${T}H${R}V${Bm}${sin_abajo ? "" : "Z"}" fill="none" stroke="${o.col}" stroke-width="${g}" stroke-opacity=".55"/>` +
        `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="${o.col}" stroke-dasharray="${sin_abajo ? "4 3" : ""}"/>`;
    // nombre corto: el largo («Forro de jambas J0412 (dos jambas y el dintel)») se salía del dibujo y tapaba la cota (06-12-2026)
    const corto = /^R[13]$/.test(suf) ? "forro" : /^R/.test(suf) ? "ángulo" : /^PM/.test(suf) ? "premarco" : "precerco";
    if (o.textos && w > 6 * corto.length + 2 * g) s += `<text x="${x0 + w / 2}" y="${y0 + h / 2 + 4}" text-anchor="middle" fill="#666">${corto}</text>`;
    return s;
  }
  if (tipo.clase === "celosía") {  // celosías de lamas (25-12-2026): L1 lamas CH en su marco de tubo; L2 lamas tubulares y sus soportes de atrás
    const tub = /-L2$/.test(tipo.codigo), A = +m.A || 0, B = +m.B || 0;
    s = "";
    if (tub) {
      const nm = Math.max(1, Math.ceil(B / 1400 - 1e-9)), g = Math.max(2, 30 * k), paso = Math.max(3, 50 * k), al = paso * 0.5;
      for (let i = 0; i <= nm; i++) s += `<rect x="${x0 + (w - g) * i / nm}" y="${y0}" width="${g}" height="${h}" fill="${o.col}" fill-opacity=".45" stroke="${o.col}"/>`;
      for (let y = y0 + paso - al; y < y0 + h; y += paso) s += `<rect x="${x0}" y="${y}" width="${w}" height="${Math.min(al, y0 + h - y)}" fill="${o.fondo}" stroke="${o.hoja}" stroke-width=".7"/>`;
      return s;
    }
    const g = Math.max(2, 40 * k), n = Math.max(1, Math.ceil((A - 266) / 170 - 1e-9) + 1), paso = (A - 266) / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) {
      const yc = y0 + (n > 1 ? 133 + i * paso : A / 2) * k, al = Math.max(2, 120 * k);
      s += `<rect x="${x0 + g}" y="${yc - al / 2}" width="${Math.max(0, w - 2 * g)}" height="${al}" fill="${o.hoja}" fill-opacity=".25" stroke="${o.hoja}"/>`;
    }
    return s + `<path d="M${x0 + g / 2} ${y0 + g / 2}H${x0 + w - g / 2}V${y0 + h - g / 2}H${x0 + g / 2}Z" fill="none" stroke="${o.col}" stroke-width="${g}" stroke-opacity=".55"/>`;
  }
  if (tipo.clase === "fachada") {  // muro cortina AL-30 (25-12-2026): montantes de arriba abajo y travesaños entre ellos
    const [nc, nf] = cuadrosFachada(m), v = Math.max(2, 60 * k), cw = (w - v) / nc, ch = (h - v) / nf;
    s = "";
    for (let i = 0; i < nc; i++) for (let j = 0; j < nf; j++) {
      const x = x0 + v + i * cw, y = y0 + v + j * ch, aw = Math.max(0, cw - v), ah = Math.max(0, ch - v);
      s += `<rect x="${x}" y="${y}" width="${aw}" height="${ah}" fill="#dfeef5" fill-opacity=".5" stroke="${o.hoja}"/>` +
           `<line x1="${x + aw * 0.3}" y1="${y + ah * 0.62}" x2="${x + aw * 0.62}" y2="${y + ah * 0.3}" stroke="${o.hoja}" stroke-opacity=".45"/>`;
    }
    for (let i = 0; i < nc; i++) for (let j = 0; j <= nf; j++) s += `<rect x="${x0 + v + i * cw}" y="${y0 + j * ch}" width="${Math.max(0, cw - v)}" height="${v}" fill="${o.col}" fill-opacity=".3" stroke="${o.col}" stroke-width=".7"/>`;
    for (let i = 0; i <= nc; i++) s += `<rect x="${x0 + i * cw}" y="${y0}" width="${v}" height="${h}" fill="${o.col}" fill-opacity=".5" stroke="${o.col}" stroke-width=".7"/>`;
    return s;
  }
  if (tipo.clase === "soporte") {  // soportes solares (25-12-2026), vistos desde arriba: vigas o carriles a lo ancho y traviesas o bastidores
    const cub = /-SP2$/.test(tipo.codigo), n = cub ? 5 : 8, nv = cub ? 2 : 4, a = Math.max(2, (cub ? 80 : 68) * k), b = Math.max(2, 70 * k);
    const barra = (x, y, an, al, op) => `<rect x="${x}" y="${y}" width="${an}" height="${al}" fill="${o.col}" fill-opacity="${op}" stroke="${o.col}" stroke-width=".7"/>`;
    s = "";
    for (let i = 0; i < nv; i++) s += barra(x0, y0 + (h - b) * i / (nv - 1), w, b, .3);
    for (let i = 0; i < n; i++) s += barra(x0 + (w - a) * i / (n - 1), y0, a, h, .55);
    if (cub) for (let i = 0; i < 3; i++) s += `<rect x="${x0 + 45 * k + i * 1005 * k}" y="${y0 + h * 0.05}" width="${997 * k}" height="${h * 0.9}" fill="#3b6ea5" fill-opacity=".25" stroke="${o.hoja}"/>`;
    return s;
  }
  if (/^AL90-/.test(tipo.codigo)) {  // puerta enrollable AL-90 (25-12-2026): guías de 98 y lamas; el alto es el de la guía, sin cajón
    const g = Math.max(3, 98 * k), paso = Math.max(3, ({PR1: 90, PR80: 80.3, PR100: 100.3})[tipo.codigo.split("-")[1]] * k || 90 * k), zo = Math.max(3, 100 * k);
    let t = "";
    for (let y = y0 + h - zo; y > y0 + 1; y -= paso) t += `<line x1="${x0 + g}" y1="${y}" x2="${x0 + w - g}" y2="${y}"/>`;
    return `<rect x="${x0 + g}" y="${y0}" width="${Math.max(0, w - 2 * g)}" height="${h}" fill="${o.fondo}" stroke="${o.hoja}"/>` +
      `<g stroke="${o.hoja}" stroke-opacity=".5" stroke-width=".7">${t}</g>` +
      `<rect x="${x0 + g}" y="${y0 + h - zo}" width="${Math.max(0, w - 2 * g)}" height="${zo}" fill="${o.hoja}" fill-opacity=".35"/>` +
      [x0, x0 + w - g].map(x => `<rect x="${x}" y="${y0}" width="${g}" height="${h}" fill="${o.col}" fill-opacity=".45" stroke="${o.col}"/>`).join("");
  }
  if (tipo.clase === "persiana") {  // persiana enrollable (05-12-2026): cajón de 165 arriba, guías H25 a los lados y lamas de 40,5
    const cj = Math.min(h * 0.4, Math.max(4, 165 * k)), g = Math.max(2, 25 * k), paso = Math.max(3, 40.5 * k);
    s = `<rect x="${x0}" y="${y0}" width="${w}" height="${cj}" fill="${o.col}" fill-opacity=".45" stroke="${o.col}" stroke-width="1.5"/>` +
        `<rect x="${x0}" y="${y0 + cj}" width="${g}" height="${Math.max(0, h - cj)}" fill="${o.col}" fill-opacity=".35" stroke="${o.col}"/>` +
        `<rect x="${x0 + w - g}" y="${y0 + cj}" width="${g}" height="${Math.max(0, h - cj)}" fill="${o.col}" fill-opacity=".35" stroke="${o.col}"/>` +
        `<rect x="${x0 + g}" y="${y0 + cj}" width="${Math.max(0, w - 2 * g)}" height="${Math.max(0, h - cj)}" fill="${o.fondo}" stroke="${o.hoja}"/>`;
    let t = "";
    for (let y = y0 + cj + paso; y < y0 + h - 1; y += paso) t += `<line x1="${x0 + g}" y1="${y}" x2="${x0 + w - g}" y2="${y}"/>`;
    if (tipo.codigo.endsWith("PED")) s += `<rect x="${x0 + w / 2 - g}" y="${y0 + cj}" width="${2 * g}" height="${Math.max(0, h - cj)}" fill="${o.col}" fill-opacity=".45" stroke="${o.col}"/>`;  // doble: guía central
    s += `<g stroke="${o.hoja}" stroke-opacity=".5" stroke-width=".7">${t}</g>` +
         `<rect x="${x0 + g}" y="${y0 + h - Math.max(2, 20 * k)}" width="${Math.max(0, w - 2 * g)}" height="${Math.max(2, 20 * k)}" fill="${o.hoja}" fill-opacity=".45"/>`;
    if (o.textos) s += `<text x="${x0 + w / 2}" y="${y0 + cj / 2 + 4}" text-anchor="middle" fill="#fff">cajón${({PEM: " · motor", PED: " · doble (dos paños)", PES: " · seguridad, motor"})[tipo.codigo.split("-").pop()] || ""}</text>`;
    return s;
  }
  if (tipo.clase === "techo") {  // techo visto desde arriba: B = frente, A = salida; un cristal por módulo (05-12-2026)
    const n = Math.max(1, tipo.hojas || 1), mw = w / n;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * mw;
      if (i) s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + h}" stroke="${o.col}" stroke-width="2"/>`;
      s += `<rect x="${x + d}" y="${y0 + d}" width="${Math.max(0, mw - 2 * d)}" height="${Math.max(0, h - 2 * d)}" fill="none" stroke="${o.hoja}"/>` +
           `<line x1="${x + mw * 0.3}" y1="${y0 + h * 0.62}" x2="${x + mw * 0.62}" y2="${y0 + h * 0.3}" stroke="${o.hoja}" stroke-opacity=".45"/>`;
    }
    if (o.textos) s += `<text x="${x0 + w / 2}" y="${y0 + h / 2 + 4}" text-anchor="middle" fill="#666">techo de ${n} módulo${n > 1 ? "s" : ""} (visto desde arriba)</text>`;
    return s;
  }
  const partido = (zona, x, y, aw, ah) => m.division?.[zona] ? divisionSVG(tipo, m, zona, x, y, Math.max(0, aw), Math.max(0, ah), k, o) : "";
  if (tipo.clase === "fijo" && hayDivision(m.division?.fijo)) {  // metopas, rellenos y ventanillos (28-12-2026)
    s += `<rect x="${x0 + d}" y="${y0 + d}" width="${Math.max(0, w - 2 * d)}" height="${Math.max(0, h - 2 * d)}" fill="none" stroke="${o.hoja}"/>` + partido("fijo", x0 + d, y0 + d, w - 2 * d, h - 2 * d);
    return s;
  }
  if (tipo.clase === "fijo" && (travFijo(m).nv || travFijo(m).nh)) {  // fijo con travesaños (16-12-2026)
    s += `<rect x="${x0 + d}" y="${y0 + d}" width="${Math.max(0, w - 2 * d)}" height="${Math.max(0, h - 2 * d)}" fill="none" stroke="${o.hoja}"/>` +
         travesanosSVG(m, x0, y0 + h, w, () => y0 + d, d, k, o);
    return s;
  }
  if (tipo.clase === "fijo") {  // fijo: solo el cristal dentro del marco, sin hojas (05-12-2026)
    s += `<rect x="${x0 + d}" y="${y0 + d}" width="${Math.max(0, w - 2 * d)}" height="${Math.max(0, h - 2 * d)}" fill="none" stroke="${o.hoja}"/>` +
         `<line x1="${x0 + w * 0.3}" y1="${y0 + h * 0.62}" x2="${x0 + w * 0.62}" y2="${y0 + h * 0.3}" stroke="${o.hoja}" stroke-opacity=".45"/>` +
         `<line x1="${x0 + w * 0.42}" y1="${y0 + h * 0.7}" x2="${x0 + w * 0.7}" y2="${y0 + h * 0.42}" stroke="${o.hoja}" stroke-opacity=".45"/>` +
         (o.textos ? `<text x="${x0 + w / 2}" y="${y0 + h - d - 8}" text-anchor="middle" fill="#666">fijo</text>` : "");
    return s;
  }
  const tramaLamas = (x, y, aw, ah) => {  // lamas en vez de cristal (21-12-2026): trama a paso fijo, no el número real
    const paso = o.textos ? 7 : 5;
    let t = "";
    for (let q = y + paso; q < y + ah - 1; q += paso) t += `<line x1="${x + 2}" y1="${q.toFixed(1)}" x2="${x + aw - 2}" y2="${q.toFixed(1)}"/>`;
    return `<g stroke="${o.hoja}" stroke-opacity=".35" stroke-width=".8" data-lamas="1">${t}</g>`;
  };
  if (/-C1(L[MF])?$/.test(tipo.codigo)) {  // corredera de 1 hoja y 1 carril (05-12-2026): la hoja es la mitad y corre por delante de la pared
    const hw = w / 2, x = x0 + hw, yc = y0 + h / 2, l = Math.min(o.textos ? 14 : 10, hw / 4), xc = x + hw / 2;
    s += `<rect x="${x + d}" y="${y0 + d}" width="${Math.max(0, hw - 2 * d)}" height="${Math.max(0, h - 2 * d)}" fill="none" stroke="${o.hoja}"/>` +
         (inf.lamas ? tramaLamas(x + d, y0 + d, hw - 2 * d, h - 2 * d) : "") +
         `<line x1="${xc + l}" y1="${yc}" x2="${xc - l}" y2="${yc}" stroke="${o.flecha}" stroke-width="2"/>` +
         `<path d="M${xc - l} ${yc} l${l / 2} -${l / 3} v${2 * l / 3}z" fill="${o.flecha}"/>` +
         (o.textos ? `<text x="${x0 + hw / 2}" y="${yc + 4}" text-anchor="middle" fill="#999">pared</text>` : "");
    return s;
  }
  const n = Math.max(1, conN ? (+m.N || 2) : tipo.hojas), hw = w / n, yi = y0 + a1, hh = h - a1;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * hw;
    s += `<rect x="${x + d}" y="${yi + d}" width="${Math.max(0, hw - 2 * d)}" height="${Math.max(0, hh - 2 * d)}" fill="${/-TL1$/.test(tipo.codigo) ? "#dcd6cb" : "none"}" stroke="${o.hoja}"/>` +  // tapaluz: chapa
      partido("hojas", x + d, yi + d, hw - 2 * d, hh - 2 * d);
    // AL13 y AL14 de lamas (21 y 22-12-2026): trama simbólica, para no dar a entender cuántas lamas lleva
    if (inf.lamas) s += tramaLamas(x + d, yi + d, hw - 2 * d, hh - 2 * d);
    if (tipo.clase === "corredera") {
      const yc = yi + hh / 2, dir = o.parteHoja === "izq" ? -1 : i % 2 ? -1 : 1, xc = x + hw / 2, l = Math.min(o.textos ? 14 : 10, hw / 4);  // con fijo a la izquierda, hacia él
      s += `<line x1="${xc - l * dir}" y1="${yc}" x2="${xc + l * dir}" y2="${yc}" stroke="${o.flecha}" stroke-width="2"/>` +
           `<path d="M${xc + l * dir} ${yc} l${-l / 2 * dir} -${l / 3} v${2 * l / 3}z" fill="${o.flecha}"/>`;
    } else if (aperturaSuperior(tipo)) {  // ventanillo de apertura superior: bisagras ABAJO y cierre arriba, la hoja se
      // abre por arriba hacia dentro y un compás a un lado la sujeta (Valentín, 18-12-2026: «si es de apertura superior, entiendo que las bisagras iran por debajo […] lleva un herraje por un lado para que la ventana no cuelgue hasta abajo […] y el cierre que lleva como el de la foto»).
      // Triángulo con los picos en las esquinas de abajo (bisagras) y la punta arriba, en el cierre. Antes (17-12) al revés.
      const yb = yi + hh - d, yt = yi + d, xa = x + d, xb = x + hw - d;
      s += `<polyline points="${xa},${yb} ${x + hw / 2},${yt} ${xb},${yb}" fill="none" stroke="${o.triangulo}" stroke-dasharray="4 3"/>`;
      const abreFuera = m.abre === "fuera";
      if (!o.vista || (o.vista === "fuera") === abreFuera) {
        const e = o.textos ? 1 : 0.6, bh = 5 * e, bw = Math.min(16 * e, (hw - 2 * d) / 5);
        for (const xc of [xa + Math.max(bw, 180 * k), xb - Math.max(bw, 180 * k)])
          s += `<rect x="${xc - bw / 2}" y="${yb - bh / 2}" width="${bw}" height="${bh}" rx="${1.2 * e}" fill="${o.col}" fill-opacity=".85"/>`;
      }
      if (o.vista !== "fuera") {  // cierre arriba, en el centro (como el de la foto de Valentín)
        const e = o.textos ? 1 : 0.6, xm = x + hw / 2, ym = yt + 6 * e;
        s += `<rect x="${xm - 9 * e}" y="${ym - 2.5 * e}" width="${18 * e}" height="${5 * e}" rx="${2 * e}" fill="${o.col}"/>`;
      }
    } else {  // abatible: la punta del triángulo en el lado de la manecilla y los otros dos picos en las esquinas
      // de las bisagras (09-12-2026, Valentín: «las líneas que se ven en la puerta están al revés, la punta del
      // triángulo va en la manecilla y los bordes en las esquinas donde van las bisagras»)
      const izq = n === 1 ? m.bisagras !== "der" : i % 2 === 0;
      const bis = izq ? x + d : x + hw - d, otro = izq ? x + hw - d : x + d;
      s += `<polyline points="${bis},${yi + d} ${otro},${yi + hh / 2} ${bis},${yi + hh - d}" fill="none" stroke="${o.triangulo}" stroke-dasharray="4 3"/>`;
      if (oscila(tipo, m, n, i)) s += `<polyline points="${x + d},${yi + hh - d} ${x + hw / 2},${yi + d} ${x + hw - d},${yi + hh - d}" fill="none" stroke="${o.triangulo}" stroke-dasharray="4 3" data-oscila="1"/>`;
      // Bisagras (11-12-2026, Valentín: «quiero que en las puertas y ventanas se dibujen las bisagras»): en el lado de
      // las bisagras, tantas como pone el cálculo: puertas 3 por hoja; ventanas 2 por hoja; hojas del medio (3 o más
      // hojas) 2 hasta 1,50 m de alto y 1 más cada 25 cm (Gustavo, 07-12-2026). Las de vaivén no llevan (pivotes).
      // Vista desde dentro / desde fuera (11-12-2026, Valentín: «que las bisagras se vean solo en el lado que se ven»):
      // si abre hacia dentro, solo en la vista desde dentro; si abre hacia fuera, solo en la de fuera.
      const abreFuera = /-TL1$/.test(tipo.codigo) || (tipo.apertura ? m.apertura === "exterior" : m.abre === "fuera");
      const seVen = !o.vista || (o.vista === "fuera") === abreFuera;
      if (tipo.clase !== "vaivén" && seVen) {
        const medio = n > 2 && i > 0 && i < n - 1, altoMm = +m.A || 0;  // A = alto de la hoja (A1 va aparte)
        // tipos con las bisagras según el alto en su despiece (tapaluz AL9-TL1: 2 + A//1201 → 3 a partir de 1201;
        // 21-12-2026, informe Revision_dibujos: el dibujo ponía 2 y el cálculo 3). El sitio es orientativo.
        const porAlto = n === 1 && Array.isArray(inf.bisagras_alto) ? inf.bisagras_alto.filter(p => altoMm >= p[0]).pop() : null;
        const nb = porAlto ? porAlto[1] : tipo.clase === "puerta" ? 3 : medio ? 2 + Math.max(0, Math.ceil((altoMm - 1500) / 250)) : 2;
        const e = o.textos ? 1 : 0.6, bw = 5 * e, bh = Math.min(16 * e, (hh - 2 * d) / (nb * 2.2));
        const ya = yi + d + Math.max(bh, 180 * k), yb = yi + hh - d - Math.max(bh, 180 * k);  // a unos 18 cm de cada punta
        for (let j = 0; j < nb; j++) {
          const yc = nb === 1 ? (ya + yb) / 2 : ya + (yb - ya) * j / (nb - 1);
          s += `<rect x="${bis - bw / 2}" y="${yc - bh / 2}" width="${bw}" height="${bh}" rx="${1.2 * e}" fill="${o.col}" fill-opacity=".85"/>`;
        }
      }
      // Manecilla (Valentín, 04-12-2026: «quiero que me pinte la manecilla en puerta»): en el lado
      // contrario a las bisagras; en las de varias hojas, una por cada pareja de hojas, en la de la
      // derecha o la de la izquierda según «Manecilla en la hoja» (y en la última si son impares).
      const puertaM = tipo.clase === "puerta" || tipo.clase === "vaivén";
      if ((o.vista !== "fuera" || puertaM) && hojaConManecilla(m, n, i)) {
        const e = o.textos ? 1 : 0.6, puerta = puertaM;
        const ym = puerta ? Math.max(yi + hh * 0.3, yi + hh - 1050 * k) : yi + hh / 2;   // puerta: a 1,05 m del suelo
        const xm = izq ? x + hw - d - 6 * e : x + d + 6 * e, dir = izq ? -1 : 1;           // la palanca mira a las bisagras
        s += `<rect x="${xm - 2.5 * e}" y="${ym - 9 * e}" width="${5 * e}" height="${18 * e}" rx="${2 * e}" fill="${o.col}"/>` +
             `<line x1="${xm}" y1="${ym - 4 * e}" x2="${xm + dir * 15 * e}" y2="${ym - 4 * e}" stroke="${o.col}" stroke-width="${3.5 * e}" stroke-linecap="round"/>`;
      }
    }
  }
  // Marco inferior (23-12-2026): una banda abajo; el umbral, más fina (16,5 mm)
  if (tipo.clase === "puerta" && m.marco_inferior) {
    const g = m.marco_inferior === "umbral" ? Math.max(2, 16.5 * k) : Math.max(3, Math.min(d, 40 * k));
    s += `<rect x="${x0}" y="${y0 + h - g}" width="${w}" height="${g}" fill="${o.col}" fill-opacity=".45" stroke="${o.col}" data-marco-inferior="${esc(m.marco_inferior)}"/>`;
  }
  // Hacia dónde abre (11-12-2026, Valentín: «y también en las puertas y ventanas si abre hacia el interior o hacia el
  // exterior»): igual que calculo.py, con la lista de Apertura manda «Apertura exterior»; si no, «Abre hacia»; el
  // tapaluz (contraventana) abre siempre hacia fuera. Las de vaivén abren a los dos lados.
  if (o.textos && ["ventana", "puerta", "vaivén"].includes(tipo.clase)) {
    const fuera = /-TL1$/.test(tipo.codigo) || (tipo.apertura ? m.apertura === "exterior" : m.abre === "fuera");
    const txt = tipo.clase === "vaivén" ? "abre a los dos lados"
      : (m.apertura === "oscilo" && tipo.apertura ? "oscilobatiente, " : "") + "abre hacia " + (fuera ? "fuera" : "dentro");
    const fs = Math.max(8, Math.min(12, (w - 2 * d) / (txt.length * 0.56))), ty = aperturaSuperior(tipo) ? yi + hh * 0.62 : yi + hh - d - Math.max(6, 0.5 * fs);  // ventanillo: arriba va el cierre y abajo las bisagras
    const rotulo = (t, y, f) => `<text x="${x0 + w / 2}" y="${y}" text-anchor="middle" font-size="${f}" font-weight="600" fill="${fuera ? "#b5651d" : "#1f4e79"}"` +
         ` stroke="#fff" stroke-width="3" paint-order="stroke">${t}</text>`;
    // «oscilobatiente, abre hacia dentro» no cabía en las ventanas pequeñas y salía apretado (28-12-2026, fotos de Valentín): en dos líneas
    const lineas = txt.split(", "), f2 = Math.max(8, Math.min(12, (w - 2 * d) / (Math.max(...lineas.map(t => t.length)) * 0.56)));
    if (lineas.length > 1 && fs < 11 && hh > 4 * f2) lineas.forEach((t, j) => { s += rotulo(t, yi + hh - d - 6 - (lineas.length - 1 - j) * (f2 + 1), f2); });
    else s += rotulo(txt, ty, fs);
    // Ventanillos AL7-V1P / V1OS (21-12-2026, informe Revision_dibujos): la silueta es igual; se dice qué hoja lleva
    if (aperturaSuperior(tipo) && inf.hoja) {
      const hj = m.hoja || inf.hoja, inc = m.hoja && m.hoja !== inf.hoja ? /junquillo incorporado/.test((tipoActualDe(tipo)?.perfiles_hoja || []).find(x => x.codigo === m.hoja)?.texto || "") || !!m.hoja_inc : !inf.con_junquillo;
      s += `<text x="${x0 + w / 2}" y="${ty + fs + 3}" text-anchor="middle" font-size="${Math.max(8, fs - 2)}" fill="#555" stroke="#fff" stroke-width="3" paint-order="stroke">hoja ${esc(hj)} ${inc ? "sin junquillo aparte" : "con junquillo"}</text>`;
    }
  }
  if (o.textos && inf.lamas) {  // tipo de lama arriba; el número, por confirmar
    const txt = `lamas ${inf.lamas} · n.º por confirmar`, fs = Math.max(8, Math.min(11, (w - 2 * d) / (txt.length * 0.56)));
    s += `<text x="${x0 + w / 2}" y="${yi + d + fs + 4}" text-anchor="middle" font-size="${fs}" fill="#555" stroke="#fff" stroke-width="3" paint-order="stroke">${txt}</text>`;
  }
  if (o.textos && /-PH$/.test(tipo.codigo)) {  // hoja de paño: una hoja suelta de corredera (el aviso del cálculo se queda)
    s += `<text x="${x0 + w / 2}" y="${yi + d + 14}" text-anchor="middle" font-size="10" fill="#8a4b08" stroke="#fff" stroke-width="3" paint-order="stroke">hoja suelta (de paño)</text>`;
  }
  return s;
}
// Tapajuntas (Valentín, 05-12-2026: «un botón de añadir tapajuntas y poder elegir dónde ponerlos, a
// veces no se ponen en todo el perímetro»). m.tapajuntas = {perfil, cara: exterior|interior|dos, lados: [...]}.
// Va por fuera del contorno de verdad del conjunto (con las piezas añadidas; Valentín, 05-12-2026, con
// una foto: «me dibujó los tapajuntas mal», cuando el conjunto no es un rectángulo). «Arriba» son todos
// los tramos del contorno que miran hacia arriba, etc. El tapajuntas monta 10 mm sobre el perfil (norma de
// Polco, 11-12-2026; el 1461, nada: 29-12-2026): los cortes los saca calculo.py (esquina hacia fuera + ancho − 10; hacia dentro + 10; recto
// si el tramo de al lado no lleva). El dibujo lo pone por fuera del marco, sin el solape.
// Igual que calculo.contorno_tapajuntas (que saca los cortes).
const LADOS_TJ = [["arriba", "Arriba"], ["abajo", "Abajo"], ["izquierda", "Izquierda"], ["derecha", "Derecha"]];
const DIR_TJ = {arriba: [0, -1], abajo: [0, 1], izquierda: [-1, 0], derecha: [1, 0]};
const horizTJ = l => l === "arriba" || l === "abajo";
function ladosTJ(m) {
  const tj = m && m.tapajuntas;
  const p = tj && (DATOS?.tapajuntas || []).find(x => x.codigo === tj.perfil);
  return {w: tj ? (p ? (p.ancho || 40) : 70) : 0,  // sin ancho conocido (1461): 40 solo para dibujarlo
          lados: tj && Array.isArray(tj.lados) ? tj.lados : LADOS_TJ.map(([k]) => k),
          quitados: tj && Array.isArray(tj.quitados) ? tj.quitados.map(Number) : []};
}
// Tramos del contorno numerados 1, 2, 3… siguiendo el borde como las agujas del reloj, empezando por el
// de arriba a la izquierda (Valentín, 05-12-2026: «lo más fácil es numerarlos y que yo pudiera quitar los
// que no necesitara»). Igual que calculo.contorno_tapajuntas.
function contornoTJ(piezas) {
  const xs = unicos(piezas.flatMap(p => [p.x, p.x + p.w])).sort((a, b) => a - b);
  const ys = unicos(piezas.flatMap(p => [p.y, p.y + p.h])).sort((a, b) => a - b);
  const dentro = (i, j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < ys.length - 1 && piezas.some(p => {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    return cx > p.x && cx < p.x + p.w && cy > p.y && cy < p.y + p.h;
  });
  const bruto = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    if (!dentro(i, j)) continue;
    if (!dentro(i, j - 1)) bruto.push({lado: "arriba", c: ys[j], a: xs[i], b: xs[i + 1]});
    if (!dentro(i, j + 1)) bruto.push({lado: "abajo", c: ys[j + 1], a: xs[i], b: xs[i + 1]});
    if (!dentro(i - 1, j)) bruto.push({lado: "izquierda", c: xs[i], a: ys[j], b: ys[j + 1]});
    if (!dentro(i + 1, j)) bruto.push({lado: "derecha", c: xs[i + 1], a: ys[j], b: ys[j + 1]});
  }
  bruto.sort((p, q) => p.lado.localeCompare(q.lado) || p.c - q.c || p.a - q.a);
  const segs = [];
  for (const t of bruto) {
    const u = segs[segs.length - 1];
    if (u && u.lado === t.lado && u.c === t.c && Math.abs(u.b - t.a) < 1e-6) u.b = t.b; else segs.push({...t});
  }
  // recorrido como las agujas del reloj: punto de salida y de llegada de cada tramo
  const cerca = (p, q) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
  for (const t of segs) {
    const A_ = horizTJ(t.lado) ? [t.a, t.c] : [t.c, t.a], B_ = horizTJ(t.lado) ? [t.b, t.c] : [t.c, t.b];
    [t.sale, t.llega] = t.lado === "arriba" || t.lado === "derecha" ? [A_, B_] : [B_, A_];
  }
  const orden = [], quedan = new Set(segs);
  while (quedan.size) {
    let t = [...quedan].filter(x => x.lado === "arriba").sort((p, q) => p.c - q.c || p.a - q.a)[0] || [...quedan][0];
    while (t && quedan.has(t)) { quedan.delete(t); orden.push(t); t = [...quedan].find(x => cerca(x.sale, t.llega)); }
  }
  orden.forEach((t, i) => t.n = i + 1);
  for (const t of orden) {
    const hz = horizTJ(t.lado);
    t.puntas = [t.a, t.b].map((v, e) => {
      const pt = hz ? [v, t.c] : [t.c, v];
      const o = orden.find(o => horizTJ(o.lado) !== hz && (cerca(o.sale, pt) || cerca(o.llega, pt)));
      if (!o) return {vecino: 0, fuera: true};
      const d = DIR_TJ[o.lado][hz ? 0 : 1];
      return {vecino: o.n, fuera: e === 0 ? d < 0 : d > 0};
    });
  }
  return orden;
}
// Las puertas salen sin el tapajuntas de abajo (23-12-2026, Valentín: «quiero que por defecto las puertas salgan sin el
// tapajunta inferior cuando le ponga tapajuntas»): números de los tramos de abajo que dan a una puerta. Una ventana pegada
// que no llega al suelo conserva el suyo. Mientras no se toque ninguno a mano (tapajuntas.auto) se rehace al cambiar de
// modelo o al pegar piezas, que cambian los números. Lo usa también el móvil.
function tramosBajoPuerta(piezas) {
  return contornoTJ(piezas).filter(t => t.lado === "abajo" && piezas.some(p => ["puerta", "vaivén"].includes(p.tipo?.clase) &&
    Math.abs(p.y + p.h - t.c) < 1e-6 && Math.min(t.b, p.x + p.w) - Math.max(t.a, p.x) > 1e-6)).map(t => t.n);
}
// Pieza sola que no es un rectángulo: fijo inclinado o descuadrada (27-12-2026, Valentín: «no me sale el tapajuntas en el
// dibujo»). Sus 4 esquinas por fuera del marco en mm, y hacia abajo: arriba izq., arriba der., abajo der., abajo izq. Así el
// lado i (arriba, derecha, abajo, izquierda) va de la esquina i a la i+1, en el orden de los números del tapajuntas.
function figuraSola(piezas) {
  if (piezas.length !== 1) return null;
  const {tipo, m} = piezas[0];
  if (esCuad(tipo, m)) {
    const f = formaCuad(m); if (!f.ok) return null;
    const x1 = Math.min(...f.P.map(p => p[0])), y2 = Math.max(...f.P.map(p => p[1]));
    return [3, 2, 1, 0].map(i => [f.P[i][0] - x1, y2 - f.P[i][1]]);
  }
  if (!esInclinado(tipo, m)) return null;
  const b = +m.B || 0, hl = +m.A || 0, hr = +m.A2 || 0, h = Math.max(hl, hr);
  return b > 0 && hl > 0 && hr > 0 ? [[0, h - hl], [b, h - hr], [b, h], [0, h]] : null;
}
// Bandas por fuera de esa figura: w[i] = lo que sale cada lado (0 = no lleva). En las esquinas el corte va de la de dentro a
// la de fuera; si el lado de al lado no lleva, recto (o siguiendo su línea, si «sigue»). Igual que calculo.contorno_poligono.
const LADOS_FIG = ["arriba", "derecha", "abajo", "izquierda"];
function bandasFigura(P, w, sigue = false) {
  const L = P.map((p, i) => { const q = P[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    return {l, u, n: [u[1], -u[0]]}; });  // n: hacia fuera (y hacia abajo)
  const fuera = (i, j, k) => {  // la línea de fuera del lado i, donde llega al lado j, junto a la esquina k
    const a = [P[k][0] + w[i] * L[i].n[0], P[k][1] + w[i] * L[i].n[1]];
    if (!w[j] && !sigue) return a;
    const den = L[i].u[0] * L[j].n[0] + L[i].u[1] * L[j].n[1];
    if (Math.abs(den) < 1e-9) return a;
    const t = (w[j] - w[i] * (L[i].n[0] * L[j].n[0] + L[i].n[1] * L[j].n[1])) / den;
    return [a[0] + t * L[i].u[0], a[1] + t * L[i].u[1]];
  };
  return LADOS_FIG.map((lado, i) => {
    const k = (i + 1) % 4, e0 = fuera(i, (i + 3) % 4, i), e1 = fuera(i, k, k);
    return {n: i + 1, lado, q: [P[i], P[k], e1, e0], largo: Math.round(L[i].l * 10) / 10, nor: L[i].n, fuera: [e0, e1],
            medio: [(P[i][0] + P[k][0]) / 2 + L[i].n[0] * w[i] / 2, (P[i][1] + P[k][1]) / 2 + L[i].n[1] * w[i] / 2]};
  });
}
// Trapecios del tapajuntas en mm (mismas coordenadas que colocar()); activo = lleva tapajuntas
function tramosTJ(piezas, tj) {
  if (!tj.w) return [];
  const w = tj.w, segs = contornoTJ(piezas);
  const activo = t => tj.lados.includes(t.lado) && !tj.quitados.includes(t.n);
  const act = new Set(segs.filter(activo).map(t => t.n)), fig = figuraSola(piezas);
  if (fig) {  // inclinado o descuadrada: los tramos siguen los lados de verdad; los que no lleva, sueltos y rectos
    const con = bandasFigura(fig, LADOS_FIG.map((_, i) => act.has(i + 1) ? w : 0)), sin = i => bandasFigura(fig, LADOS_FIG.map((_, j) => j === i ? w : 0))[i];
    return con.map((t, i) => { const x = act.has(t.n) ? t : sin(i); return {n: t.n, lado: t.lado, q: x.q, activo: act.has(t.n), ancho: w, largo: t.largo, centro: x.medio, nor: t.nor}; });
  }
  return segs.map(t => {
    const hz = horizTJ(t.lado), [nx, ny] = DIR_TJ[t.lado], [dx, dy] = hz ? [1, 0] : [0, 1];
    const e = t.puntas.map(p => act.has(t.n) && act.has(p.vecino) ? (p.fuera ? 1 : -1) : 0);
    const P0 = hz ? [t.a, t.c] : [t.c, t.a], P1 = hz ? [t.b, t.c] : [t.c, t.b];
    const q = [P0, P1, [P1[0] + nx * w + dx * e[1] * w, P1[1] + ny * w + dy * e[1] * w],
                       [P0[0] + nx * w - dx * e[0] * w, P0[1] + ny * w - dy * e[0] * w]];
    return {n: t.n, lado: t.lado, q, activo: act.has(t.n), ancho: w, largo: t.b - t.a, centro: [(P0[0] + P1[0]) / 2 + nx * w / 2, (P0[1] + P1[1]) / 2 + ny * w / 2]};
  });
}
// o: {fino, quitados (dibujar en discontinuo los que no llevan)}
function tapajuntasSVG(tramos, x0, y0, k, o = {}) {
  const est = `fill="#c9d3dc" stroke="#6b7c8c" stroke-width="${o.fino ? 0.6 : 1}"`;
  const pts = q => q.map(([x, y]) => `${x0 + x * k},${y0 + y * k}`).join(" ");
  let s = tramos.filter(t => t.activo).map(t => `<polygon points="${pts(t.q)}" ${est}/>`).join("");
  if (o.quitados) s += tramos.filter(t => !t.activo).map(t => `<polygon points="${pts(t.q)}" fill="none" stroke="#b0b8c0" stroke-dasharray="3 3"/>`).join("");
  return s;
}
// Los números del tapajuntas, aparte: se ponen al final, encima de la ventana, y siempre por fuera del marco aunque el
// tapajuntas salga estrecho (23-12-2026: el marco los tapaba a medias).
function numerosTJSVG(tramos, x0, y0, k, o = {}) {
  return tramos.filter(t => t.activo || o.quitados).map(t => {
    const [nx, ny] = t.nor || DIR_TJ[t.lado], mas = Math.max(0, 9 - t.ancho * k / 2);
    const cx = x0 + t.centro[0] * k + nx * mas, cy = y0 + t.centro[1] * k + ny * mas;
    return `<g${o.quitados ? ` data-tj-n="${t.n}" style="cursor:pointer"><title>${t.activo ? "Quitar" : "Poner"} el tapajuntas ${t.n}</title>` : ">"}` +
           `<circle cx="${cx}" cy="${cy}" r="7.5" fill="${t.activo ? "#34495e" : "#fff"}" stroke="#34495e"/>` +
           `<text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="${t.activo ? "#fff" : "#34495e"}">${t.n}</text></g>`;
  }).join("");
}
// Enmarcado de tubo (05-12-2026): por fuera del contorno, como los tapajuntas, con la vista del tubo.
// En el enmarcado solo (clase «enmarcado") A y B ya son la medida de fuera: lo dibuja ventanaSVG.
function ladosEnm(m, tipo) {
  const en = m && m.enmarcado;
  return {w: en && en.perfil && tipo?.clase !== "enmarcado" ? (+en.vista || vistaTubo(en.perfil)) : 0,
          lados: en && Array.isArray(en.lados) ? en.lados : LADOS_TJ.map(([k]) => k), quitados: []};
}
function vistaTubo(codigo) {
  const p = (DATOS?.perfiles_union || []).find(x => x.codigo === codigo), d = p && p.descripcion.match(/(\d+)\s*[x*]\s*(\d+)/);
  return d ? Math.min(+d[1], +d[2]) : 20;
}
function enmarcadoSVG(tramos, x0, y0, k, fino) {
  const pts = q => q.map(([x, y]) => `${x0 + x * k},${y0 + y * k}`).join(" ");
  return tramos.filter(t => t.activo).map(t => `<polygon points="${pts(t.q)}" fill="#8d7aa8" fill-opacity=".55" stroke="#4b3b63" stroke-width="${fino ? 0.6 : 1}"/>`).join("");
}
// Caja que ocupa todo: conjunto + tapajuntas (mm)
function cajaTJ(c, tramos) {
  const P = tramos.flatMap(t => t.q).concat([[0, 0], [c.ancho, c.alto]]);
  return {x1: Math.min(...P.map(p => p[0])), y1: Math.min(...P.map(p => p[1])), x2: Math.max(...P.map(p => p[0])), y2: Math.max(...P.map(p => p[1]))};
}
// Piezas añadidas (Valentín, 04-12-2026): cada una va pegada a un lado de otra pieza.
// anexos: [{tipo (objeto), m (medidas), donde: derecha|izquierda|arriba|abajo, junto: nº de pieza (0 = la principal),
// alinear: arriba|abajo (si va al lado) o izquierda|derecha (si va arriba o abajo)}] → rectángulos en mm.
// Barandilla de escalera: lo que sube (D), que el dibujo añade al alto (11-12-2026)
// Muro cortina: columnas y filas; a 0, cuadros de 1,5 × 3 m como mucho (la misma cuenta que calculo._calcular_una, 25-12-2026)
const cuadrosFachada = m => [Math.floor(+m.N || 0) || Math.max(1, Math.ceil(((+m.B || 0) - 60) / 1500 - 1e-9)), Math.floor(+m.M || 0) || Math.max(1, Math.ceil(((+m.A || 0) - 60) / 3000 - 1e-9))];
const esEscalera = t => t?.clase === "barandilla" && /-B4$/.test(t.codigo || "");
// Desnivel en grados (11-12-2026, Valentín: «necesito poder poner el desnivel también en grados»): D = B · tan(grados)
const gradosEscalera = (B, D) => +B > 0 ? Math.round(Math.atan2(+D || 0, +B) * 1800 / Math.PI) / 10 : 0;
const desnivelDeGrados = (B, g) => Math.round((+B || 0) * Math.tan(Math.min(80, Math.max(0, +g || 0)) * Math.PI / 180));
// Casilla de grados junto al desnivel; `caja` = donde están las casillas, `campo(k)` da la casilla de B o D.
function enlazarGrados(caja, campo) {
  const g = caja.querySelector("[data-grados]"); if (!g) return;
  const poner = () => { if (document.activeElement !== g) g.value = gradosEscalera(campo("B")?.value, campo("D")?.value) || ""; };
  poner();
  g.addEventListener("input", () => { const d = campo("D"); if (!d) return; d.value = desnivelDeGrados(campo("B")?.value, g.value); d.dispatchEvent(new Event("input", {bubbles: true})); d.dispatchEvent(new Event("change", {bubbles: true})); });
  for (const k of ["B", "D"]) campo(k)?.addEventListener("input", poner);
}
// Lo que sube en el dibujo: el desnivel D, pero como poco un 30 % del largo, para que siempre se vea inclinada
// (11-12-2026, Valentín: «el dibujo debería de salir inclinado», con D = 25). Las medidas que se escriben son las reales.
const subeEscalera = (t, mm_) => esEscalera(t) ? Math.max(Math.max(0, +mm_.D || 0), 0.3 * (+mm_.B || 0)) : 0;
// Fuera de escuadra (16-12-2026, Valentín: «quiero poder hacer fuera de tiros, en las carpinterias de aluminio» → «Las dos
// cosas»). forma "descuadrado": el hueco mide distinto en cada sitio (AI, AD altos; BA, BB anchos) y se hace a la menor.
// forma "inclinado" (solo fijos): A = alto de la izquierda, A2 = alto de la derecha.
const esInclinado = (t, m) => t?.clase === "fijo" && m?.forma === "inclinado" && +m.A2 > 0;
// El hueco de verdad (forma «descuadrado») alrededor de la carpintería, que va a la medida menor: centrado y apoyado
// abajo; si la diferencia es pequeña se exagera para que se vea (las medidas escritas son las reales). Puntos en mm,
// como el dibujo (y hacia abajo): arriba-izq., arriba-der., abajo-der., abajo-izq.
function huecoTorcido(m, B, A) {
  if (m?.forma !== "descuadrado") return null;
  // si falta una medida (0 o vacía) se toma la otra del mismo par (16-12-2026, Valentín: «no entiendo porque no sale
  // el dibujo fuera de escuadra», con el ancho de arriba vacío)
  const par = (x, y) => (+x || 0) > 0 ? +x : (+y || 0);
  const AI = par(m.AI, m.AD), AD = par(m.AD, m.AI), BA = par(m.BA, m.BB), BB = par(m.BB, m.BA);
  if (!(AI > 0 && AD > 0 && BA > 0 && BB > 0) || B <= 0 || A <= 0) return null;
  const mA = Math.min(AI, AD), mB = Math.min(BA, BB), dmax = Math.max(Math.abs(AI - AD), Math.abs(BA - BB), BA - B, BB - B, AI - A, AD - A, 1);
  const f = Math.max(1, Math.min(25, 0.15 * Math.max(A, B) / dmax)), g = 0.03 * Math.max(A, B);
  const ba = (BA - mB) * f + (mB - B), bb = (BB - mB) * f + (mB - B), ai = (AI - mA) * f + (mA - A), ad = (AD - mA) * f + (mA - A);
  const p = [[-ba / 2 - g, -ai - g], [B + ba / 2 + g, -ad - g], [B + bb / 2 + g, A + g], [-bb / 2 - g, A + g]];
  return {p, f, AI, AD, BA, BB, x1: Math.min(p[0][0], p[3][0]), x2: Math.max(p[1][0], p[2][0]), y1: Math.min(p[0][1], p[1][1]), y2: A + g};
}
// Descuadrada de verdad: 4 lados y 4 ángulos (27-12-2026, Valentín: «quiero poder hacer una ventana descuadrada, donde
// yo pueda meter los 4 angulos y las medidas de los 4 lados» → «Torcida también la que abre»). forma "cuadrilatero":
// LAB, LDE, LAR, LIZ (lados por fuera: abajo, derecho, arriba, izquierdo) y GAI, GAD, GRD, GRI (ángulos de dentro: abajo
// izq., abajo der., arriba der., arriba izq.). La misma cuenta que programa/cuadrilatero.py (resolver): con 5 datos se hace
// la figura y los demás se comprueban. Aquí solo para dibujar y rellenar lo que falta; el cálculo lo hace el programa.
const CUAD_LADOS = ["LAB", "LDE", "LAR", "LIZ"], CUAD_ANG = ["GAI", "GAD", "GRD", "GRI"];
const CUAD_PRIOR = ["LAB", "LIZ", "LDE", "LAR", "GAI", "GAD", "GRI", "GRD"];  // primero los lados, como cuadrilatero.PRIORIDAD
const CUAD_NOMBRES = {LAB: "Lado de abajo", LDE: "Lado derecho", LAR: "Lado de arriba", LIZ: "Lado izquierdo",
  GAI: "Ángulo abajo izquierda", GAD: "Ángulo abajo derecha", GRD: "Ángulo arriba derecha", GRI: "Ángulo arriba izquierda"};
const CLASES_CUAD = ["ventana", "puerta", "fijo", "vaivén"];
const puedeCuad = t => !!t && CLASES_CUAD.includes(t.clase) && !(t.medidas || []).some(x => x === "A1" || x === "B1");
const esCuad = (t, m) => puedeCuad(t) && m?.forma === "cuadrilatero";
function cuadAngulos(P) {
  return P.map((p, k) => {
    const b = P[(k + 1) % 4], c = P[(k + 3) % 4], u = [b[0] - p[0], b[1] - p[1]], w = [c[0] - p[0], c[1] - p[1]];
    return ((Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]) * 180 / Math.PI) % 360 + 360) % 360;
  });
}
function cuadValores(P) {
  const L = P.map((p, i) => Math.hypot(P[(i + 1) % 4][0] - p[0], P[(i + 1) % 4][1] - p[1])), a = cuadAngulos(P), v = {};
  CUAD_LADOS.forEach((k, i) => v[k] = L[i]); CUAD_ANG.forEach((k, i) => v[k] = a[i]);
  return v;
}
const cuadPuntos = p => [[0, 0], [p[0], 0], [p[1], p[2]], [p[3], p[4]]];
function cuadSolve(M, b) {
  const n = b.length, A = M.map((r, i) => [...r, b[i]]), esc = Math.max(1e-12, ...A.flatMap(r => r.slice(0, n).map(Math.abs)));
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    if (Math.abs(A[piv][c]) < 1e-7 * esc) return null;
    [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  return A.map((r, i) => r[n] / r[i]);
}
function cuadProbar(claves, d, p0) {
  const res = p => { const v = cuadValores(cuadPuntos(p)); return claves.map(k => (v[k] - d[k]) * (CUAD_LADOS.includes(k) ? 1 : 17.45)); };
  let p = [...p0], r = res(p);
  for (let it = 0; it < 80 && Math.max(...r.map(Math.abs)) >= 1e-6; it++) {
    const J = claves.map(() => []);
    for (let i = 0; i < 5; i++) {
      const h = 1e-4 * Math.max(1, Math.abs(p[i])), q = [...p]; q[i] += h;
      const ri = res(q); ri.forEach((x, j) => J[j][i] = (x - r[j]) / h);
    }
    const dd = cuadSolve(J, r.map(x => -x));
    if (!dd) return null;
    let paso = 1, n0 = r.reduce((s, x) => s + x * x, 0), ok = false;
    while (paso > 1e-4) {
      const q = p.map((x, i) => x + paso * dd[i]), rq = res(q);
      if (rq.reduce((s, x) => s + x * x, 0) < n0) { p = q; r = rq; ok = true; break; }
      paso /= 2;
    }
    if (!ok) return null;
  }
  return Math.max(...r.map(Math.abs)) > 1e-3 ? null : p;
}
const CUAD_MEMO = new Map();
function formaCuad(m) {
  const d = {}; [...CUAD_LADOS, ...CUAD_ANG].forEach(k => d[k] = Math.max(0, +m?.[k] || 0));
  const clave = JSON.stringify(d);
  if (CUAD_MEMO.has(clave)) return CUAD_MEMO.get(clave);
  const puestos = CUAD_PRIOR.filter(k => d[k] > 0), r = {ok: false, puestos, no_cuadra: []};
  if (puestos.length >= 5 && !CUAD_ANG.some(k => d[k] >= 180)) {
    const W = d.LAB || d.LAR || 1000, H = d.LIZ && d.LDE ? (d.LIZ + d.LDE) / 2 : (d.LIZ || d.LDE || 1000), rad = x => x * Math.PI / 180;
    const a0 = rad(d.GAI || (d.GRI ? 180 - d.GRI : 90)), a1 = rad(d.GAD || (d.GRD ? 180 - d.GRD : 90)), hl = d.LIZ || H, hr = d.LDE || H;
    const p0 = [W, W - hr * Math.cos(a1), hr * Math.sin(a1), hl * Math.cos(a0), hl * Math.sin(a0)];
    const comb = (l, n) => n === 0 ? [[]] : l.flatMap((x, i) => comb(l.slice(i + 1), n - 1).map(c => [x, ...c]));
    for (const cl of comb(puestos, 5)) {
      if (!cl.some(k => CUAD_LADOS.includes(k))) continue;
      const p = cuadProbar(cl, d, p0);
      if (!p) continue;
      const P = cuadPuntos(p), v = cuadValores(P);
      if (CUAD_ANG.some(k => !(v[k] > 0.5 && v[k] < 179.5)) || CUAD_LADOS.some(k => v[k] <= 1)) continue;
      Object.assign(r, {ok: true, P, v, usados: cl});
      r.no_cuadra = puestos.filter(k => !cl.includes(k) && Math.abs(v[k] - d[k]) > (CUAD_LADOS.includes(k) ? 1 : 0.2));
      break;
    }
  }
  CUAD_MEMO.set(clave, r);
  return r;
}
// Ancho y alto de la ventana recta media (como cuadrilatero.medida_media)
function cuadMedia(P) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return [Math.round(dist(mid(P[3], P[0]), mid(P[1], P[2])) * 10) / 10, Math.round(dist(mid(P[0], P[1]), mid(P[2], P[3])) * 10) / 10];
}
// Que cuadre solo (27-12-2026, Valentín: «quiero que sea mas facil colocar las medidas y los angulos, y que cuando se
// modifique una cosa se modifique la otra para que cuadre»). Una figura de 4 lados queda fijada con 5 datos. Mandan, por
// este orden: lo último que se ha escrito (nunca se cambia), los que llevan candado (m.cuad_candados: medida tomada en
// obra) y los escritos más recientemente (m.cuad_orden, el último primero), hasta tener 5 que la definan; el resto lo
// calcula el programa (lo más parecido a como estaba). Si lo que manda no puede cerrar, lo dice y propone lo más cercano.
// los lados a la décima de mm y los ángulos a la centésima de grado: con décimas de grado, en 1 m se desviaría ~1 mm
const gradoCuad = x => Math.floor(x * 10 + 0.5 + 1e-6) / 10;  // como cuadrilatero.decima: el dibujo y los cortes, el mismo número
const cuadRed = (k, x) => CUAD_LADOS.includes(k) ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100;
const CUAD_TODAS = [...CUAD_LADOS, ...CUAD_ANG], CUAD_PESO = k => CUAD_LADOS.includes(k) ? 1 : 17.45;
function cuadFilas(p, claves) {  // derivadas de cada dato respecto a los 5 números de la figura
  const v0 = cuadValores(cuadPuntos(p));
  return claves.map(k => p.map((x, i) => { const q = [...p], h = 1e-3 * Math.max(1, Math.abs(x)); q[i] += h;
    return (cuadValores(cuadPuntos(q))[k] - v0[k]) * CUAD_PESO(k) / h; }));
}
function cuadMinimos(p0, duros, blandos) {  // duros/blandos: {clave: valor}; los duros pesan mucho más
  // de lo que no manda, se tocan antes los ángulos que los lados (los lados se miden con metro; los ángulos, peor)
  const claves = [...Object.keys(duros), ...Object.keys(blandos)], peso = k => (k in duros ? 1000 : CUAD_LADOS.includes(k) ? 100 : 1) * CUAD_PESO(k);
  const objetivo = k => k in duros ? duros[k] : blandos[k];
  const res = p => { const v = cuadValores(cuadPuntos(p)); return claves.map(k => (v[k] - objetivo(k)) * peso(k)); };
  const coste = r => r.reduce((s, x) => s + x * x, 0);
  let p = [...p0], r = res(p), lam = 1e-3;
  for (let it = 0; it < 120; it++) {
    const J = cuadFilas(p, claves).map((f, j) => f.map(x => x * peso(claves[j]) / CUAD_PESO(claves[j])));
    const A = [0, 1, 2, 3, 4].map(a => [0, 1, 2, 3, 4].map(b => J.reduce((s, f) => s + f[a] * f[b], 0)));
    const g = [0, 1, 2, 3, 4].map(a => -J.reduce((s, f, j) => s + f[a] * r[j], 0));
    let mejor = false;
    for (let t = 0; t < 12 && !mejor; t++) {
      const d = cuadSolve(A.map((f, a) => f.map((x, b) => x + (a === b ? lam * (A[a][a] || 1) : 0))), g);
      if (d) { const q = p.map((x, i) => x + d[i]), rq = res(q);
        if (rq.every(Number.isFinite) && coste(rq) < coste(r)) { const paso = Math.max(...d.map(Math.abs)); p = q; r = rq; lam = Math.max(1e-9, lam / 3); mejor = true; if (paso < 1e-7) it = 999; } }
      if (!mejor) lam *= 10;
    }
    if (!mejor) break;
  }
  return p;
}
function cuadAjustar(m, ultimo, base = m) {
  const val = k => Math.max(0, +m[k] || 0), candados = (m.cuad_candados || []).filter(k => val(k) > 0);
  const orden = [ultimo, ...(m.cuad_orden || [])].filter(Boolean);
  const prio = [...new Set([ultimo, ...orden.filter(k => candados.includes(k)), ...candados, ...orden])].filter(k => k && val(k) > 0);
  // de partida, la figura de antes (o un rectángulo)
  const fb = formaCuad(base), W = +base.LAB || +base.LAR || 1000, H = +base.LIZ || +base.LDE || 1000;
  const p0 = fb.ok ? [fb.P[1][0], fb.P[2][0], fb.P[2][1], fb.P[3][0], fb.P[3][1]] : [W, W, H, 0, H];
  // los que mandan: por orden, mientras aporten algo nuevo (hasta 5)
  const filas = cuadFilas(p0, prio), duros = [], sobran = [], base5 = [];
  prio.forEach((k, j) => {
    let f = [...filas[j]];
    for (const b of base5) { const pr = f.reduce((s, x, i) => s + x * b[i], 0); f = f.map((x, i) => x - pr * b[i]); }
    const n = Math.hypot(...f), n0 = Math.hypot(...filas[j]) || 1;
    if (base5.length < 5 && n > 1e-4 * n0) { base5.push(f.map(x => x / n)); duros.push(k); } else sobran.push(k);
  });
  const blando = {};
  for (const k of CUAD_TODAS) if (!duros.includes(k)) blando[k] = Math.max(0, +base[k] || 0) || (CUAD_LADOS.includes(k) ? (CUAD_LADOS.includes(k) && k === "LAR" ? W : k === "LDE" ? H : 0) || 1000 : 90);
  const D = Object.fromEntries(duros.map(k => [k, val(k)]));
  const p = cuadMinimos(p0, D, blando), P = cuadPuntos(p), v = cuadValores(P);
  const tol = k => CUAD_LADOS.includes(k) ? 0.5 : 0.1;
  const malos = [...duros, ...sobran.filter(k => candados.includes(k))].filter(k => Math.abs(v[k] - val(k)) > tol(k));
  const torcida = CUAD_ANG.some(k => !(v[k] > 0.5 && v[k] < 179.5)) || CUAD_LADOS.some(k => !(v[k] > 1));
  const r = {v, P, mandan: duros, calculados: CUAD_TODAS.filter(k => !duros.includes(k) && !(candados.includes(k) && !malos.includes(k))), conflicto: "", propuesta: null};
  if (malos.length || torcida) {
    const angs = CUAD_ANG.filter(k => duros.includes(k) || candados.includes(k));
    const suma = CUAD_ANG.reduce((s, k) => s + val(k), 0);
    r.conflicto = angs.length === 4 && Math.abs(suma - 360) > 0.1 ? `Los 4 ángulos suman ${mm(Math.round(suma * 10) / 10)}° y tienen que sumar 360°.`
      : torcida ? "Con esas medidas la figura no puede cerrar (saldría un lado de 0 o una esquina de 180° o más)."
      : "Con lo que has puesto y lo fijado con candado (" + [...new Set([...duros, ...candados])].map(k => `${CUAD_CORTO[k].replace("∠ ", "ángulo ").toLowerCase()} ${mm(val(k))}${CUAD_LADOS.includes(k) ? "" : "°"}`).join(", ") +
        ") la figura no puede cerrar: hay medidas de más que no casan entre sí.";
    // lo más cercano: se quedan los lados que mandan o tienen candado (se miden con metro) y lo último escrito si es un lado;
    // los ángulos, lo más parecido a lo puesto
    const fijos = Object.fromEntries([...new Set([...duros, ...candados, ultimo])].filter(k => k && CUAD_LADOS.includes(k) && val(k) > 0).map(k => [k, val(k)]));
    const q = cuadMinimos(p0, fijos, Object.fromEntries(CUAD_TODAS.filter(k => !(k in fijos)).map(k => [k, val(k) || blando[k]])));
    const vq = cuadValores(cuadPuntos(q));
    if (CUAD_ANG.every(k => vq[k] > 0.5 && vq[k] < 179.5) && CUAD_LADOS.every(k => vq[k] > 1)) r.propuesta = vq;
  }
  return r;
}
// Recuadro para escribir los lados y los ángulos (27-12-2026, Valentín, con su boceto «CREAR VENTANA»): partido en dos.
// Arriba «LADOS» en el centro y los 4 lados en cruz (arriba encima, izquierda y derecha a los lados, abajo debajo); abajo
// «ÁNGULOS» en el centro y los 4 ángulos en las esquinas. Al lado (en el móvil, encima) un dibujo pequeño que se tuerce al
// escribir, con la marca de cada casilla (lados 1 a 4, esquinas A a D). Las casillas van en la página en el orden del
// tabulador (primero los 4 lados: abajo, derecha, arriba, izquierda; luego los 4 ángulos) y la rejilla las pone en su
// sitio. «atr(k)» da el atributo de la casilla (data-medida en el ordenador, data-k en el móvil).
const CUAD_TAB = ["LAB", "LDE", "LAR", "LIZ", "GAI", "GAD", "GRD", "GRI"];
const CUAD_MARCA = {LAB: "1", LDE: "2", LAR: "3", LIZ: "4", GAI: "A", GAD: "B", GRD: "C", GRI: "D"};
const CUAD_CORTO = {LAB: "Abajo", LDE: "Derecha", LAR: "Arriba", LIZ: "Izquierda", GAI: "Abajo izq.", GAD: "Abajo der.", GRD: "Arriba der.", GRI: "Arriba izq."};
const CUAD_SITIO = {LAR: "1/2", LIZ: "2/1", LDE: "2/3", LAB: "3/2", GRI: "1/1", GRD: "1/3", GAI: "3/1", GAD: "3/3"};
function cuadEsquemaHTML(m, atr, estrecho = false) {
  const cand = m.cuad_candados || [], calc = new Set(m.cuad_calculados || []);
  const casilla = k => `<div class="cq-celda" style="grid-area:${CUAD_SITIO[k]};display:flex;flex-direction:column;align-items:center;gap:1px">` +
    `<span style="font-size:11px;color:#555"><b style="color:#8a4b08">${CUAD_MARCA[k]}</b> ${CUAD_CORTO[k]}${CUAD_LADOS.includes(k) ? " (mm)" : " (°)"}</span>` +
    `<span style="display:flex;align-items:center;gap:2px"><input class="num cq-in${calc.has(k) ? " cq-calc" : ""}" type="number" min="0" ${CUAD_ANG.includes(k) ? `max="179" step="0.01" inputmode="decimal"` : `step="0.1" inputmode="decimal"`} ${atr(k)} data-cq="${k}" value="${+m[k] ? cuadRed(k, +m[k]) : ""}" style="width:${estrecho ? 84 : 78}px;text-align:center;${estrecho ? "font-size:17px;padding:6px 4px" : ""}"${calc.has(k) ? ` title="Calculado por el programa"` : ""}>` +
    `<button type="button" class="cq-candado" data-candado="${k}" tabindex="-1" title="${cand.includes(k) ? "Medida tomada en obra: no se toca. Pulsa para quitar el candado" : "Pulsa para fijarla (medida tomada en obra: el programa no la tocará)"}" style="border:0;background:none;cursor:pointer;font-size:15px;padding:0">${cand.includes(k) ? "🔒" : "🔓"}</button></span>` +
    `<span class="cq-nota" data-cq-nota="${k}" style="font-size:10px;color:#2a6fb0;font-style:italic;min-height:12px">${calc.has(k) ? "calculado" : cand.includes(k) ? "fijado" : ""}</span></div>`;
  const mitad = (palabra, ks, borde) => `<div style="display:grid;grid-template-columns:1fr auto 1fr;grid-template-rows:auto auto auto;gap:2px 6px;align-items:center;justify-items:center;padding:8px 6px${borde ? ";border-bottom:2px solid #1f4e79" : ""}">` +
    ks.map(casilla).join("") + `<div style="grid-area:2/2;font:700 ${estrecho ? 13 : 15}px sans-serif;letter-spacing:1px;color:#1f4e79">${palabra}</div></div>`;
  const recuadro = `<div style="border:2px solid #1f4e79;border-radius:8px;background:#fbfdff;${estrecho ? "" : "min-width:330px;"}flex:${estrecho ? "none" : "1 1 330px"};max-width:${estrecho ? "100%" : "440px"}">` +
    mitad("LADOS", CUAD_LADOS, true) + mitad("ÁNGULOS", CUAD_ANG, false) + `</div>`;
  const dib = `<div class="cq-dib" style="width:${estrecho ? "100%" : "190px"};height:${estrecho ? 140 : 180}px;flex:none"></div>`;
  return `<div style="font:700 13px sans-serif;color:#1f4e79;margin-top:6px">CREAR VENTANA</div>` +
    `<div class="cq" style="display:flex;${estrecho ? "flex-direction:column;" : "flex-wrap:wrap;"}gap:10px;align-items:${estrecho ? "stretch" : "center"};margin:4px 0 6px">` +
    (estrecho ? dib : "") + recuadro + (estrecho ? "" : dib) + `</div>` +
    `<div class="cq-msg" style="font-size:12px;margin:2px 0 6px"></div>`;
}
function cuadEsquemaSVG(m, w, h) {  // la figura que se tuerce al escribir, con la marca de cada casilla (1-4 lados, A-D esquinas)
  const f = formaCuad(m), base = f.ok ? f : formaCuad({LAB: 1000, LDE: 1000, LAR: 1000, LIZ: 1000, GAI: 90, GAD: 90, GRD: 90, GRI: 90});
  const P = base.P, xs = P.map(p => p[0]), ys = P.map(p => p[1]), x1 = Math.min(...xs), y2 = Math.max(...ys), mg = 24;
  const k = Math.min((w - 2 * mg) / (Math.max(...xs) - x1), (h - 2 * mg) / (y2 - Math.min(...ys)));
  const ox = (w - (Math.max(...xs) - x1) * k) / 2, oy = (h - (y2 - Math.min(...ys)) * k) / 2;
  const T = p => [ox + (p[0] - x1) * k, oy + (y2 - p[1]) * k], Q = P.map(T), c = [Q.reduce((s, q) => s + q[0], 0) / 4, Q.reduce((s, q) => s + q[1], 0) / 4];
  let s = `<svg width="${w}" height="${h}" style="font:bold 12px sans-serif"><polygon points="${Q.map(q => q.map(x => x.toFixed(1)).join(",")).join(" ")}" fill="${f.ok ? "#eef5fb" : "#f3f3f3"}" stroke="${f.ok ? "#1f4e79" : "#bbb"}" stroke-width="2"${f.ok ? "" : ` stroke-dasharray="5 3"`}/>`;
  Q.forEach((q, i) => {  // lados: el número por fuera, en el centro del lado; esquinas: la letra por dentro
    const r = Q[(i + 1) % 4], mx = (q[0] + r[0]) / 2, my = (q[1] + r[1]) / 2, dx = mx - c[0], dy = my - c[1], l = Math.hypot(dx, dy) || 1;
    s += `<text x="${(mx + dx / l * 12).toFixed(1)}" y="${(my + dy / l * 12 + 4).toFixed(1)}" text-anchor="middle" fill="#8a4b08">${CUAD_MARCA[CUAD_LADOS[i]]}</text>`;
    const ex = c[0] - q[0], ey = c[1] - q[1], le = Math.hypot(ex, ey) || 1;
    s += `<text x="${(q[0] + ex / le * 14).toFixed(1)}" y="${(q[1] + ey / le * 14 + 4).toFixed(1)}" text-anchor="middle" fill="#1f4e79">${CUAD_MARCA[CUAD_ANG[i]]}</text>`;
  });
  return s + "</svg>";
}
// Engancha el esquema: al escribir, recalcula lo demás al momento; el candado fija o suelta. «avisar()» se llama con el
// trabajo ya cuadrado (para que la página pinte A, B y el dibujo grande).
function cuadEnlazar(cont, m, avisar = () => {}) {
  if (!cont) return;
  const ins = [...cont.querySelectorAll("[data-cq]")], msg = cont.querySelector(".cq-msg"), dib = cont.querySelector(".cq-dib");
  let base = {...m}, editando = null, propuesta = null;
  const pintar = (r, menos) => {
    for (const i of ins) {
      const k = i.dataset.cq, calc = !(m.cuad_candados || []).includes(k) && (r && !r.conflicto ? r.calculados : (m.cuad_calculados || [])).includes(k);
      if (i !== menos) i.value = +m[k] ? cuadRed(k, +m[k]) : "";
      i.classList.toggle("cq-calc", calc); i.title = calc ? "Calculado por el programa" : "";
      const n = cont.querySelector(`[data-cq-nota="${k}"]`); if (n) n.textContent = calc ? "calculado" : (m.cuad_candados || []).includes(k) ? "fijado" : "";
    }
    if (dib) dib.innerHTML = cuadEsquemaSVG(m, dib.clientWidth || 200, dib.clientHeight || 150);
    if (msg) msg.innerHTML = r?.conflicto ? `<b style="color:#c00">⚠ No puede ser: ${esc(r.conflicto)}</b>` +
      (r.propuesta ? ` <span>Lo más cercano: abajo ${mm(Math.round(r.propuesta.LAB))}, derecha ${mm(Math.round(r.propuesta.LDE))}, arriba ${mm(Math.round(r.propuesta.LAR))}, izquierda ${mm(Math.round(r.propuesta.LIZ))}; ángulos ${CUAD_ANG.map(q => mm(Math.round(r.propuesta[q] * 10) / 10) + "°").join(", ")}.</span> <button type="button" class="cq-usar">Usar lo más cercano</button>` : "")
      : `<span class=gris>Escribe lo que has medido: el programa calcula lo demás (en azul, «calculado») para que cuadre. 🔒 = medida tomada en obra, no se toca.</span>`;
    const b = msg?.querySelector(".cq-usar");
    if (b) b.onclick = () => { for (const q of CUAD_TODAS) m[q] = cuadRed(q, propuesta[q]);
      m.cuad_candados = (m.cuad_candados || []).filter(q => Math.abs(propuesta[q] - (+m[q] || 0)) < 0.5);
      m.cuad_calculados = []; base = {...m}; pintar(null); avisar(m); };
  };
  const ajustar = (k, i) => {
    const antes = {...m};
    m[k] = cuadRed(k, +String(i.value).replace(",", ".") || 0);
    const r = cuadAjustar(m, k, base);
    propuesta = r.propuesta;
    if (!r.conflicto) { for (const q of CUAD_TODAS) if (q !== k) m[q] = cuadRed(q, r.v[q]); m.cuad_calculados = r.calculados.filter(q => q !== k); }
    else for (const q of CUAD_TODAS) if (q !== k) m[q] = antes[q];
    pintar(r, i); avisar(m, r);
  };
  for (const i of ins) {
    const k = i.dataset.cq;
    i.addEventListener("focus", () => { base = {...m}; editando = k; });
    i.addEventListener("input", () => ajustar(k, i));
    i.addEventListener("change", () => { m.cuad_orden = [k, ...(m.cuad_orden || []).filter(q => q !== k)].slice(0, 8); base = {...m}; });
  }
  for (const b of cont.querySelectorAll("[data-candado]")) b.onclick = () => {
    const k = b.dataset.candado, c = new Set(m.cuad_candados || []);
    c.has(k) ? c.delete(k) : c.add(k); m.cuad_candados = [...c];
    b.textContent = c.has(k) ? "🔒" : "🔓";
    if (c.has(k)) { m.cuad_calculados = (m.cuad_calculados || []).filter(q => q !== k); m.cuad_orden = [k, ...(m.cuad_orden || []).filter(q => q !== k)]; }
    const r = cuadAjustar(m, null, m); pintar(r); avisar(m, r);
  };
  pintar(null);
}
// Polígono corrido hacia dentro d (mm) en cada lado
function cuadDentro(Q, d) {
  const L = Q.map((p, i) => { const q = Q[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const n = [-u[1], u[0]], e = Array.isArray(d) ? d[i] : d; return [[p[0] + e * n[0], p[1] + e * n[1]], u]; });
  const cruce = ([a, u], [b, v]) => { const den = u[0] * v[1] - u[1] * v[0]; if (Math.abs(den) < 1e-12) return a;
    const t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / den; return [a[0] + t * u[0], a[1] + t * u[1]]; };
  return L.map((_, i) => cruce(L[(i + 3) % 4], L[i]));
}
function cuadPartes(P, n) {
  const pb = f => [P[0][0] + f * (P[1][0] - P[0][0]), P[0][1] + f * (P[1][1] - P[0][1])], pt = f => [P[3][0] + f * (P[2][0] - P[3][0]), P[3][1] + f * (P[2][1] - P[3][1])];
  return Array.from({length: n}, (_, k) => [pb(k / n), pb((k + 1) / n), pt((k + 1) / n), pt(k / n)]);
}
// Oscilobatiente (28-12-2026, Valentín: «debería verse su simbología de apertura para diferenciarla de la abatible normal»):
// además del triángulo de lado, otro con la punta arriba y los picos en las esquinas de abajo. Solo en la hoja que lleva la
// manecilla, que es la que oscila (en 2 hojas, la otra solo abre de lado).
const hojaConManecilla = (m, n, i) => { const par = i % 2 === 0 ? i + 1 : i - 1; return n === 1 || par >= n || (m.manecilla === "izq" ? i < par : i > par); };
const oscila = (tipo, m, n, i) => !!tipo.apertura && m.apertura === "oscilo" && hojaConManecilla(m, n, i);
// El dibujo: marco, hojas (triángulo, bisagras y manecilla sobre los lados torcidos), los 4 lados por fuera y los 4 ángulos
function cuadSVG(tipo, m, ancho = 340, vista = "", mini = false, alto = 260) {
  const f = formaCuad(m);
  if (!f.ok) return "";
  const P = f.P, xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const bx1 = Math.min(...xs), bx2 = Math.max(...xs), by1 = Math.min(...ys), by2 = Math.max(...ys);
  // Tapajuntas, marco con tapajuntas y enmarcado, torcidos (27-12-2026, Valentín: «no me sale el tapajuntas en el dibujo»).
  // Como en la recta: el tapajuntas solo se ve desde dentro, pero guarda su sitio en las dos vistas.
  const c0 = {...colocar(tipo, m), ancho: bx2 - bx1, alto: by2 - by1}, fig = figuraSola(c0.piezas), v = f.v, fuera = vista === "fuera", editando = !mini && m === actual;
  const tramosV = tramosTJ(c0.piezas, ladosTJ(m)), tramosE = tramosTJ(c0.piezas, ladosEnm(m, tipo));
  const otros = tramosV.filter(t => t.activo || editando).concat(tramosE.filter(t => t.activo));
  const r1 = x => mm(Math.round(x * 10) / 10), anchoTxt = (t, fs = 11) => String(t).length * fs * 0.56;
  const px = mini ? 4 : 20 + anchoTxt("1000,0"), py = mini ? 4 : 34;
  const escala = j => Math.min((ancho - 2 * px) / (j.x2 - j.x1), (mini ? alto - 8 : 260) / (j.y2 - j.y1));
  const amplia = ampliaMarcoTJ(c0, otros, escala, mini ? 5 : 9), mt = tramosMarcoTJ(c0, amplia), mtAct = mt.tramos.filter(t => t.activo);
  const cj = cajaTJ(c0, otros.concat(mtAct)), k = escala(cj);
  // Cotas: por fuera con el tapajuntas en la vista donde se ve, y debajo el hueco (norma del 18-12-2026)
  const tjAct = tramosV.filter(t => t.activo), pTJ = tjAct.length ? (DATOS?.tapajuntas || []).find(x => x.codigo === m.tapajuntas.perfil) : null;
  const solTJ = pTJ && pTJ.grapa ? ({standard: 10, minima: 4}[m.tapajuntas.grapa || pTJ.grapa] ?? 10) : pTJ?.solape ?? 10;
  const sale = LADOS_FIG.map(l => Math.max(0, tjAct.some(t => t.lado === l) && pTJ?.ancho > solTJ ? pTJ.ancho - solTJ : 0, mt.info?.dato ? mtAct.find(t => t.lado === l)?.w || 0 : 0));
  const conFuera = sale.some(x => x > 0), sinDato = (mtAct.length && !mt.info.dato) || (tjAct.length && !(pTJ?.ancho > solTJ));
  const notas = [];
  if (conFuera) notas.push(`hueco: arriba ${r1(v.LAR)} · abajo ${r1(v.LAB)}`, `izquierda ${r1(v.LIZ)} · derecha ${r1(v.LDE)}`);
  if (mtAct.length) notas.push(`tapajuntas del marco ${mt.info.codigos.join(", ")}`);
  if (sinDato) notas.push("tapajuntas: medida por confirmar");
  const conHojas = ["ventana", "puerta", "vaivén"].includes(tipo.clase), pie = 8 + 14 * notas.length + (conHojas ? 15 : 0) + 15;
  const wd = (cj.x2 - cj.x1) * k, hd = (cj.y2 - cj.y1) * k, W = mini ? ancho : Math.max(wd + 2 * px, 210), H = mini ? alto : hd + 2 * py + pie;
  const ox = (W - wd) / 2 - cj.x1 * k, oy = (mini ? (alto - hd) / 2 : py) - cj.y1 * k;
  const T = p => [ox + (p[0] - bx1) * k, oy + (by2 - p[1]) * k];  // y hacia abajo
  const pts = Q => Q.map(T).map(q => q.map(x => x.toFixed(1)).join(",")).join(" ");
  const col = mini ? "#a0805a" : "#333", hojaC = mini ? "#a0805a" : "#555", tri = mini ? "#a0805a" : "#999", ins = (mini ? 3 : 4) / k;
  let s = mini ? `<svg width="${W}" height="${H}">` : `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font:11px sans-serif">`;
  s += enmarcadoSVG(tramosE, ox, oy, k, mini) + (fuera ? "" : marcoTJSVG(mt, ox, oy, k, mini) + tapajuntasSVG(tramosV, ox, oy, k, {fino: mini, quitados: editando}));
  s += `<polygon points="${pts(P)}" fill="${mini ? "#fffdf8" : "#eef5fb"}" stroke="${col}" stroke-width="2"/>`;
  const n = conHojas ? Math.max(1, (tipo.medidas || []).includes("N") ? (+m.N || 2) : tipo.hojas || 1) : 1;
  const comps = n > 1 ? cuadPartes(P, n) : [P];
  const abreFuera = /-TL1$/.test(tipo.codigo) || (tipo.apertura ? m.apertura === "exterior" : m.abre === "fuera");
  comps.forEach((Q, i) => {
    const H0 = cuadDentro(Q, ins);
    s += `<polygon points="${pts(H0)}" fill="none" stroke="${hojaC}"/>`;
    if (!conHojas) {  // fijo: dos reflejos
      const c = [0, 1].map(j => (H0[0][j] + H0[1][j] + H0[2][j] + H0[3][j]) / 4), dl = Math.min(bx2 - bx1, by2 - by1) * 0.18;
      s += `<line x1="${T([c[0] - dl, c[1] - dl])[0]}" y1="${T([c[0] - dl, c[1] - dl])[1]}" x2="${T([c[0] + dl / 2, c[1] + dl / 2])[0]}" y2="${T([c[0] + dl / 2, c[1] + dl / 2])[1]}" stroke="${hojaC}" stroke-opacity=".45"/>`;
      if (!mini) s += `<text x="${T(c)[0]}" y="${T(c)[1] + 22}" text-anchor="middle" fill="#666">fijo descuadrado</text>`;
      return;
    }
    // bisagras: 1 hoja, el lado elegido; varias, las de los lados por fuera y las del medio a la izquierda
    const izq = n === 1 ? m.bisagras !== "der" : i === n - 1 ? false : i === 0 ? true : i % 2 === 0;
    const H1 = cuadDentro(Q, 2 * ins), bisL = izq ? [H1[3], H1[0]] : [H1[1], H1[2]], otro = izq ? [H1[1], H1[2]] : [H1[3], H1[0]];
    const mid = (a, b, t = 0.5) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    const punta = mid(otro[0], otro[1]);
    if (tipo.clase !== "vaivén") s += `<polyline points="${pts([bisL[0], punta, bisL[1]])}" fill="none" stroke="${tri}" stroke-dasharray="4 3"/>`;
    if (oscila(tipo, m, n, i)) s += `<polyline points="${pts([H1[0], mid(H1[3], H1[2]), H1[1]])}" fill="none" stroke="${tri}" stroke-dasharray="4 3" data-oscila="1"/>`;
    const seVen = !vista || (vista === "fuera") === abreFuera;
    if (tipo.clase !== "vaivén" && seVen) {
      const nb = tipo.clase === "puerta" ? 3 : 2, e = mini ? 0.6 : 1;
      for (let j = 0; j < nb; j++) {
        const t = 0.15 + 0.7 * (nb === 1 ? 0.5 : j / (nb - 1)), c = T(mid(bisL[0], bisL[1], t));
        s += `<rect x="${c[0] - 2.5 * e}" y="${c[1] - 8 * e}" width="${5 * e}" height="${16 * e}" rx="${1.2 * e}" fill="${col}" fill-opacity=".85"/>`;
      }
    }
    const puertaM = tipo.clase !== "ventana";
    if ((vista !== "fuera" || puertaM) && hojaConManecilla(m, n, i)) {
      const e = mini ? 0.6 : 1, alt = Math.hypot(otro[1][0] - otro[0][0], otro[1][1] - otro[0][1]);
      const t = puertaM && tipo.clase === "puerta" ? Math.min(0.7, 1050 / Math.max(1, alt)) : 0.5;
      const c = T(izq ? mid(otro[0], otro[1], t) : mid(otro[1], otro[0], t)), dir = izq ? -1 : 1;
      s += `<rect x="${c[0] - 2.5 * e + dir * 6 * e}" y="${c[1] - 9 * e}" width="${5 * e}" height="${18 * e}" rx="${2 * e}" fill="${col}"/>` +
           `<line x1="${c[0] + dir * 6 * e}" y1="${c[1] - 4 * e}" x2="${c[0] + dir * 21 * e}" y2="${c[1] - 4 * e}" stroke="${col}" stroke-width="${3.5 * e}" stroke-linecap="round"/>`;
    }
  });
  if (mini) return s + "</svg>";
  if (!fuera) s += numerosTJSVG(tramosV, ox, oy, k, {quitados: editando});
  // Los 4 lados y los ángulos, por fuera de todo (27-12-2026: el ángulo se montaba con la bisagra y la cota con su línea).
  // Cada texto se separa de su línea lo que ocupa en esa dirección. La línea va a 12 puntos de lo que haya dibujado en su lado.
  const S = p => [ox + p[0] * k, oy + p[1] * k];
  const dibujado = LADOS_FIG.map(l => Math.max(0, ...otros.filter(t => t.lado === l).map(t => t.ancho), ...mtAct.filter(t => t.lado === l).map(t => t.w * amplia)));
  const E = bandasFigura(fig, fuera ? [0, 0, 0, 0] : sale, true), D = bandasFigura(fig, dibujado, true), nombres = ["LAR", "LDE", "LAB", "LIZ"];
  const angs = ["GRI", "GRD", "GAD", "GAI"], ocupa = (nx, ny, txt, fs) => Math.abs(nx) * anchoTxt(txt, fs) / 2 + Math.abs(ny) * fs / 2;
  E.forEach((t, i) => {
    const [nx, ny] = t.nor, o = (dibujado[i] - (fuera ? 0 : sale[i])) * k + 12, [a, b] = t.fuera.map(S).map(q => [q[0] + nx * o, q[1] + ny * o]);
    const medida = Math.hypot(t.fuera[1][0] - t.fuera[0][0], t.fuera[1][1] - t.fuera[0][1]), txt = r1(fuera || !conFuera ? v[nombres[i]] : medida), e = 5 + ocupa(nx, ny, txt, 11);
    s += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#1f4e79"/>` +
         `<text x="${((a[0] + b[0]) / 2 + nx * e).toFixed(1)}" y="${((a[1] + b[1]) / 2 + ny * e + 4).toFixed(1)}" text-anchor="middle" fill="#1f4e79" data-cota="${nombres[i]}">${txt}</text>`;
  });
  D.forEach((t, i) => {  // el ángulo de la esquina i, en la diagonal por fuera
    const a = S(t.fuera[0]), n0 = D[(i + 3) % 4].nor, l = Math.hypot(n0[0] + t.nor[0], n0[1] + t.nor[1]) || 1, nx = (n0[0] + t.nor[0]) / l, ny = (n0[1] + t.nor[1]) / l;
    const g = v[angs[i]], txt = mm(gradoCuad(g)) + "°", e = 11 + ocupa(nx, ny, txt, 10);
    s += `<text x="${(a[0] + nx * e).toFixed(1)}" y="${(a[1] + ny * e + 3.5).toFixed(1)}" text-anchor="middle" font-size="10" fill="${Math.abs(g - 90) > 10 ? "#c00" : "#8a4b08"}" data-angulo="${angs[i]}">${txt}</text>`;
  });
  if (!fuera) s += notas.map((t, i) => `<text x="${W / 2}" y="${H - pie + 12 + 14 * i}" text-anchor="middle" font-size="10" fill="#4f6070">${t}</text>`).join("");
  if (conHojas) {
    const txt = tipo.clase === "vaivén" ? "abre a los dos lados" : (m.apertura === "oscilo" && tipo.apertura ? "oscilobatiente, " : "") + "abre hacia " + (abreFuera ? "fuera" : "dentro");
    s += `<text x="${W / 2}" y="${H - 22}" text-anchor="middle" font-size="12" font-weight="600" fill="${abreFuera ? "#b5651d" : "#1f4e79"}">${txt}</text>`;
  }
  s += `<text x="${W / 2}" y="${H - 7}" text-anchor="middle" font-size="10" fill="${f.no_cuadra.length ? "#c00" : "#4f6070"}">descuadrada${f.no_cuadra.length ? ": las medidas no cuadran (mira el aviso)" : ""}</text>`;
  return vista === "fuera" ? espejoSVG(s + "</svg>", W) : s + "</svg>";
}
const altoPieza = (t, m) => esInclinado(t, m) ? Math.max(+m.A || 0, +m.A2 || 0) : (+m.A || 0);
const CLASES_FORMA = ["ventana", "puerta", "corredera", "fijo", "vaivén"];
const altoCristal = p => p.alto2 ? `${mm(p.alto)} / ${mm(p.alto2)}` : mm(p.alto);
function colocar(tipo, m, anexos = []) {
  const tam = (t, mm_) => ({w: (+mm_.B || 0) + ((t?.medidas || []).includes("N") ? 0 : (+mm_.B1 || 0)), h: altoPieza(t, mm_) + (+mm_.A1 || 0) + subeEscalera(t, mm_)});
  const piezas = [{tipo, m, x: 0, y: 0, ...tam(tipo, m)}];
  for (const a of anexos) {
    const r = piezas[Math.min(+a.junto || 0, piezas.length - 1)], t = tam(a.tipo, a.m);
    let x = r.x, y = r.y;
    if (a.donde === "derecha" || a.donde === "izquierda") {
      x = a.donde === "derecha" ? r.x + r.w : r.x - t.w;
      y = a.alinear === "abajo" ? r.y + r.h - t.h : r.y;
    } else {
      y = a.donde === "abajo" ? r.y + r.h : r.y - t.h;
      x = a.alinear === "derecha" ? r.x + r.w - t.w : r.x;
    }
    piezas.push({tipo: a.tipo, m: a.m, x, y, ...t, donde: a.donde, junto: +a.junto || 0});
  }
  const x0 = Math.min(...piezas.map(p => p.x)), y0 = Math.min(...piezas.map(p => p.y));
  for (const p of piezas) { p.x -= x0; p.y -= y0; }
  return {piezas, ancho: Math.max(...piezas.map(p => p.x + p.w)), alto: Math.max(...piezas.map(p => p.y + p.h))};
}
// Marco con tapajuntas incorporado (18-12-2026, Valentín: «si elijo con tapajuntas, no debería de salir en el dibujo el
// tapajuntas???»): 1314 (37 mm por punta), 1613 y 2913 (30), 0915 (22,5) y los que aún no tienen medida (2903R, 1613E, 6705R: se
// dibujan con 30, «medida por confirmar»). Se dibuja como el tapajuntas aparte (banda por fuera del marco, solo en la
// vista desde dentro), en todos los lados menos abajo en las puertas. A × B siguen siendo el hueco.
function marcoTJ(tipo, m) {
  const cod = (m && m.marco) || tipo?.marco_libro || ((tipo?.marcos || []).find(x => x.texto.includes("(el del libro)")) || {}).codigo;
  if (!cod) return null;
  const tm = DATOS?.tapajuntas_marco || {}, sd = DATOS?.tapajuntas_marco_sin_dato || [];
  if (tm[cod]) return {codigo: cod, w: +tm[cod], dato: true};
  if (sd.includes(cod)) return {codigo: cod, w: 30, dato: false};
  return null;
}
// En un conjunto va solo por los bordes de fuera, y cada trozo de borde con el ancho del marco de la pieza que da a él
// (18-12-2026, revisión que trajo Valentín, «Fallos encontrados»: en dos ventanas pegadas desaparecía arriba y abajo,
// porque se miraba el centro del tramo y caía justo en la junta; y con marcos distintos se usaba el mayor para todo).
// Cada trozo es un trapecio; en las esquinas el corte va de la esquina de dentro a la de fuera (con anchos distintos,
// no es a 45°). Entre dos piezas pegadas no hay tapajuntas del marco.
// «f» agranda la banda solo para dibujarla (ampliaMarcoTJ); las medidas (w) y las cotas siguen siendo las de verdad.
function tramosMarcoTJ(c, f = 1) {
  const con = c.piezas.map(p => ({p, t: marcoTJ(p.tipo, p.m)})).filter(x => x.t);
  if (!con.length) return {tramos: [], info: null};
  const e = 1e-6, segs = contornoTJ(c.piezas), trozos = [];
  for (const s of segs) {
    const hz = horizTJ(s.lado);
    for (const p of c.piezas) {
      const borde = s.lado === "arriba" ? p.y : s.lado === "abajo" ? p.y + p.h : s.lado === "izquierda" ? p.x : p.x + p.w;
      const [p0, p1] = hz ? [p.x, p.x + p.w] : [p.y, p.y + p.h], a = Math.max(s.a, p0), b = Math.min(s.b, p1);
      if (Math.abs(borde - s.c) > e || b - a <= e) continue;
      const t = marcoTJ(p.tipo, p.m), sinAbajo = s.lado === "abajo" && ["puerta", "vaivén"].includes(p.tipo?.clase) && p.m?.marco_inferior !== "entero";
      trozos.push({lado: s.lado, c: s.c, a, b, w: t && !sinAbajo ? t.w * f : 0, t});
    }
  }
  // ancho del trozo que llega a un punto del borde por el otro lado (esquina), 0 si no lleva
  const vecino = (tz, v) => {
    const hz = horizTJ(tz.lado), pt = hz ? [v, tz.c] : [tz.c, v];
    const [linea, a_lo_largo] = hz ? [pt[0], pt[1]] : [pt[1], pt[0]];  // el de la esquina va en perpendicular
    return trozos.find(o => horizTJ(o.lado) !== hz && o.w > 0 && Math.abs(o.c - linea) < e && [o.a, o.b].some(u => Math.abs(u - a_lo_largo) < e));
  };
  const tramos = trozos.map((tz, n) => {
    const hz = horizTJ(tz.lado), [nx, ny] = DIR_TJ[tz.lado], d = hz ? [1, 0] : [0, 1];
    const P0 = hz ? [tz.a, tz.c] : [tz.c, tz.a], P1 = hz ? [tz.b, tz.c] : [tz.c, tz.b];
    // lo que se alarga (o se acorta) en cada punta para llegar al borde de fuera del de la esquina
    const ext = v => { const o = tz.w > 0 && vecino(tz, v); if (!o) return 0; const [mx, my] = DIR_TJ[o.lado]; return (mx * d[0] + my * d[1]) * o.w; };
    const e0 = ext(tz.a), e1 = ext(tz.b), w = tz.w;
    const q = [P0, P1, [P1[0] + nx * w + d[0] * e1, P1[1] + ny * w + d[1] * e1], [P0[0] + nx * w + d[0] * e0, P0[1] + ny * w + d[1] * e0]];
    return {n: n + 1, lado: tz.lado, q, activo: w > 0, w: w / f, largo: tz.b - tz.a};
  });
  // fijo inclinado o descuadrada: la banda sigue los lados de verdad (27-12-2026)
  const fig = figuraSola(c.piezas);
  if (fig) for (const t of bandasFigura(fig, LADOS_FIG.map(l => { const x = tramos.find(y => y.lado === l); return x?.activo ? x.w * f : 0; }), true)) {
    const x = tramos.find(y => y.lado === t.lado); if (x) { x.q = t.q; x.largo = t.largo; }
  }
  const anchos = unicos(tramos.filter(t => t.activo).map(t => t.w));
  return {tramos, info: {codigos: unicos(con.map(x => x.t.codigo)), dato: con.every(x => x.t.dato),
                         distintos: anchos.length > 1 ? con.filter((x, k, l) => l.findIndex(y => y.t.codigo === x.t.codigo) === k).map(x => `${x.t.codigo} ${mm(x.t.w)}`) : null}};
}
// El tapajuntas del marco sale de 22,5 a 37 mm: a escala quedaba una raya de 3 o 4 puntos que se confundía con el marco
// (27-12-2026, Valentín: «cuando utilice un perfil con tapajuntas hay que dibujar el tapajuntas por dentro»). Se agranda,
// solo en el dibujo, hasta «min» puntos; escala(caja) da los puntos por mm. Todas las bandas por igual: se sigue viendo cuál es más ancha.
function ampliaMarcoTJ(c, otros, escala, min) {
  let f = 1;
  for (let n = 0; n < 12; n++) {
    const act = tramosMarcoTJ(c, f).tramos.filter(t => t.activo);
    if (!act.length) return 1;
    const px = Math.min(...act.map(t => t.w)) * f * escala(cajaTJ(c, otros.concat(act)));
    if (px >= min - 0.05) break;
    f *= min / px;
  }
  return f;
}
function marcoTJSVG(mt, x0, y0, k, fino) {
  const pts = q => q.map(([x, y]) => `${x0 + x * k},${y0 + y * k}`).join(" ");
  const est = `fill="#b9c6d2" stroke="#4f6070" stroke-width="${fino ? 0.6 : 1}"${mt.info && !mt.info.dato ? ' stroke-dasharray="4 2" fill-opacity=".6"' : ""}`;
  return mt.tramos.filter(t => t.activo).map(t => `<polygon points="${pts(t.q)}" ${est}/>`).join("");
}
// Dibujo con cotas. Con «puntos», un ＋ en cada lado de cada pieza para elegir dónde añadir otra.
function dibujo(tipo, m, ancho = 340, anexos = [], puntos = false, vista = "", margen = puntos ? 18 : 10) {
  if (!tipo || tipo.clase === "herrajes") return "";  // herrajes sueltos: sin dibujo
  if (!anexos.length && esCuad(tipo, m) && formaCuad(m).ok) return cuadSVG(tipo, m, ancho, vista);  // descuadrada (27-12-2026)
  const c = colocar(tipo, m, anexos), B = c.ancho, A = c.alto;
  if (B <= 0 || A <= 0 || c.piezas.some(p => p.w <= 0 || p.h <= 0)) return "";
  // fijo inclinado solo: los dos altos con cota por fuera, el de la izquierda a la izquierda (16-12-2026)
  const incl = !anexos.length && esInclinado(tipo, m);
  // Cotas parciales (21-12-2026, informe Revision_dibujos: «Añadir cotas parciales A y A1»): con fijo de arriba, A1 y A a
  // la izquierda; con fijo lateral, debajo del total, lo que es hoja y lo que es fijo (cotas de reparto, no de cristal).
  const infD = infoDibujo(tipo), parcA = !anexos.length && !incl && !esEscalera(tipo) && (+m.A1 || 0) > 0 && (+m.A || 0) > 0;
  const fl = !anexos.length && infD.fijo_lateral ? (infD.fijo_lateral === "B1" ? [+m.B || 0, +m.B1 || 0] : [(+m.B || 0) / 2, (+m.B || 0) / 2]) : null;
  const parcB = !!fl && fl[0] > 0 && fl[1] > 0, mi = incl || parcA ? 50 : 0;
  // El tapajuntas va solo por dentro: en la vista desde fuera no se dibuja (11-12-2026, Valentín: «el tapajuntas
  // solo lo lleva por dentro y solo se ve por dentro»). El enmarcado de tubo sí se ve por los dos lados.
  // Pero su sitio se guarda igual en las dos vistas, para que la ventana salga del mismo tamaño y a la misma altura
  // (23-12-2026, Valentín: «haz que los dos dibujos salgan del mismo tamaño», «para todo»): `tramosV` y `mtV` son los de
  // la vista desde dentro y con ellos se calculan la escala y los márgenes; `tramos` y `mt`, lo que se dibuja en esta.
  const fuera = vista === "fuera", tramosV = tramosTJ(c.piezas, ladosTJ(m)), mtV = tramosMarcoTJ(c), mtVAct = mtV.tramos.filter(t => t.activo);
  const tramos = fuera ? [] : tramosV, tramosE = tramosTJ(c.piezas, ladosEnm(m, tipo));
  const tramosN = tramosV.filter(t => t.activo || m === actual), mar = tramosN.length ? Math.max(margen, 18) : margen;
  const otros = tramosN.concat(tramosE.filter(t => t.activo)), escala = j => Math.min((ancho - 60 - mar - mi) / (j.x2 - j.x1), 260 / (j.y2 - j.y1));
  const mtD = tramosMarcoTJ(c, ampliaMarcoTJ(c, otros, escala, 9)), mtDAct = mtD.tramos.filter(t => t.activo);  // la banda del marco como se dibuja
  const mt = fuera ? {tramos: [], info: null} : mtD, mtAct = fuera ? [] : mtDAct;
  const cj = cajaTJ(c, otros.concat(mtDAct));
  // Hueco fuera de escuadra (16-12-2026): el hueco de verdad, detrás, en gris y discontinuo, con sus 4 medidas
  const hq = anexos.length ? null : huecoTorcido(m, B, A);
  if (hq) {
    const k0 = Math.min((ancho - 60 - mar) / (cj.x2 - cj.x1), 260 / (cj.y2 - cj.y1)), lx = 34 / k0, ly = 14 / k0;
    cj.x1 = Math.min(cj.x1, hq.x1 - lx); cj.x2 = Math.max(cj.x2, hq.x2 + lx);
    cj.y1 = Math.min(cj.y1, hq.y1 - ly); cj.y2 = Math.max(cj.y2, hq.y2 + ly);
  }
  const Bt = cj.x2 - cj.x1, At = cj.y2 - cj.y1;
  const k = Math.min((ancho - 60 - mar - mi) / Bt, 260 / At), w = B * k, h = A * k;
  const x0 = mar + mi - cj.x1 * k, y0 = mar - cj.y1 * k;
  // barandilla de escalera: una línea más abajo para «alto A · sube D mm» (11-12-2026)
  const sube = !anexos.length && esEscalera(tipo) ? Math.max(0, +m.D || 0) : 0, aEsc = sube > 0 && subeEscalera(tipo, m) > sube;
  // Cotas por fuera con el tapajuntas (18-12-2026, Valentín: «quiero que en la vista que sale el tapajuntas salgan las
  // medidas exteriores con tapajuntas incluido»): en la vista donde se ve el tapajuntas (del marco o puesto aparte) las
  // líneas de cota van de borde a borde por fuera y debajo pone «hueco: B × A». El tapajuntas aparte sale por fuera su
  // ancho menos lo que monta sobre el perfil (10 mm; grapa mínima 4; el 1461, nada: calculo.solape_tj). Sin medida conocida, las
  // cotas siguen con el hueco y «tapajuntas: medida por confirmar».
  const tjAct = tramosV.filter(t => t.activo), pTJ = tjAct.length ? (DATOS?.tapajuntas || []).find(x => x.codigo === m.tapajuntas.perfil) : null;
  const solTJ = pTJ && pTJ.grapa ? ({standard: 10, minima: 4}[m.tapajuntas.grapa || pTJ.grapa] ?? 10) : pTJ?.solape ?? 10;
  const tjFuera = pTJ && pTJ.ancho > solTJ ? tramosTJ(c.piezas, {...ladosTJ(m), w: pTJ.ancho - solTJ}).filter(t => t.activo) : [];
  const sinDato = (mtVAct.length && mtV.info && !mtV.info.dato) || (tjAct.length && !tjFuera.length);
  const conFuera = (mtV.info?.dato ? mtVAct : []).concat(tjFuera);
  const exV = conFuera.length && !incl && !esEscalera(tipo) ? cajaTJ(c, conFuera) : null, ex = fuera ? null : exV;
  const exD = ex && mtV.info?.dato && mtDAct.length ? cajaTJ(c, mtDAct.concat(tjFuera)) : ex;  // las líneas de cota, hasta el borde de la banda dibujada
  const notas = [];  // las de la vista desde dentro; en la de fuera no se escriben, solo dejan el mismo sitio
  if (exV) notas.push(`<tspan>hueco: <tspan font-weight="700">${mm(B)} × ${mm(A)}</tspan></tspan>`);
  if (exV && mtV.info?.distintos && mtVAct.length) notas.push(`<tspan font-size="10">distinto ancho: ${mtV.info.distintos.join(" mm, ")} mm (cota con el mayor)</tspan>`);
  if (mtVAct.length) notas.push(`<tspan font-size="10">tapajuntas del marco ${mtV.info.codigos.join(", ")}</tspan>`);
  if (sinDato) notas.push(`tapajuntas: medida por confirmar`);
  const lmt = notas.length ? 16 + 14 * (notas.length - 1) : 0;
  const W = Bt * k + 60 + mar + mi, H = At * k + 45 + mar + (sube > 0 ? 32 : 0) + lmt + (parcB ? 30 : 0), dy = (cj.y2 - A) * k, dx = (cj.x2 - B) * k;
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font:11px sans-serif">` + enmarcadoSVG(tramosE, x0, y0, k) + marcoTJSVG(mt, x0, y0, k) + tapajuntasSVG(tramos, x0, y0, k, {quitados: m === actual});
  if (hq) {
    const P = ([x, y]) => [x0 + x * k, y0 + y * k], [tl, tr, br, bl] = hq.p.map(P), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const gris = `fill="#666" font-size="10"`;
    s += `<polygon points="${[tl, tr, br, bl].map(q => q.map(n => n.toFixed(1)).join(",")).join(" ")}" fill="#e6e6e6" stroke="#6f6f6f" stroke-width="1.6" stroke-dasharray="6 3"/>` +
         `<text x="${mid(tl, tr)[0]}" y="${mid(tl, tr)[1] - 4}" text-anchor="middle" ${gris}>hueco: arriba ${mm(hq.BA)}${hq.f > 1.05 ? " (torcido exagerado)" : ""}</text>` +
         `<text x="${mid(bl, br)[0]}" y="${mid(bl, br)[1] + 11}" text-anchor="middle" ${gris}>abajo ${mm(hq.BB)}</text>` +
         `<text x="${mid(tl, bl)[0] - 3}" y="${mid(tl, bl)[1]}" text-anchor="end" ${gris}>${mm(hq.AI)}</text>` +
         `<text x="${mid(tr, br)[0] + 3}" y="${mid(tr, br)[1]}" ${gris}>${mm(hq.AD)}</text>`;
  }
  const varias = c.piezas.length > 1;
  c.piezas.forEach((p, i) => {
    s += ventanaSVG(p.tipo, p.m, x0 + p.x * k, y0 + p.y * k, k, {col:"#333", fondo:"#eef5fb", hoja:"#555", flecha:"#1f4e79", triangulo:"#999", ins:4, textos:true, vista, cotasFuera: incl, pieza: i});
    if (varias) s += `<text x="${x0 + (p.x + p.w / 2) * k}" y="${y0 + (p.y + p.h) * k - 6}" text-anchor="middle" fill="#8a4b08" font-size="10">` +
                     `${i + 1} · ${mm(p.w)}×${mm(p.h)}</text>`;
  });
  if (!puntos) s += numerosTJSVG(tramos, x0, y0, k, {quitados: m === actual});
  const [cx1, cx2] = exD ? [x0 + exD.x1 * k, x0 + exD.x2 * k] : [x0, x0 + w], [cy1, cy2] = exD ? [y0 + exD.y1 * k, y0 + exD.y2 * k] : [y0, y0 + h];
  s += `<line x1="${cx1}" y1="${y0 + h + dy + 15}" x2="${cx2}" y2="${y0 + h + dy + 15}" stroke="#1f4e79"/>` +
       `<text x="${(cx1 + cx2) / 2}" y="${y0 + h + dy + 30}" text-anchor="middle" fill="#1f4e79">${mm(ex ? ex.x2 - ex.x1 : B)}</text>` +
       (incl ? (() => {  // alto de la derecha (A2) a la derecha y el de la izquierda (A) a la izquierda, cada uno a su largo
         const hr = (+m.A2 || 0) * k, hl = (+m.A || 0) * k, xi = x0 + (cj.x1 * k) - 15;
         return `<line x1="${x0 + w + dx + 15}" y1="${y0 + h - hr}" x2="${x0 + w + dx + 15}" y2="${y0 + h}" stroke="#1f4e79"/>` +
                `<text x="${x0 + w + dx + 20}" y="${y0 + h - hr / 2}" fill="#1f4e79">${mm(+m.A2)}</text>` +
                `<line x1="${xi}" y1="${y0 + h - hl}" x2="${xi}" y2="${y0 + h}" stroke="#1f4e79"/>` +
                `<text x="${xi - 5}" y="${y0 + h - hl / 2}" text-anchor="end" fill="#1f4e79">${mm(+m.A)}</text>`;
       })() :
       `<line x1="${x0 + w + dx + 15}" y1="${cy1}" x2="${x0 + w + dx + 15}" y2="${cy2}" stroke="#1f4e79"/>` +
       `<text x="${x0 + w + dx + 20}" y="${(cy1 + cy2) / 2}" fill="#1f4e79">${mm(ex ? ex.y2 - ex.y1 : esEscalera(tipo) && !anexos.length ? (+m.A || 0) + sube : A)}</text>`) +
       (sube > 0 ? `<text x="${x0 + w / 2}" y="${y0 + h + dy + 45}" text-anchor="middle" fill="#555">alto ${mm(+m.A || 0)} · sube ${mm(sube)} mm (${mm(gradosEscalera(B, sube))}°)</text>` +
                   `<text x="${x0 + w / 2}" y="${y0 + h + dy + 60}" text-anchor="middle" fill="#555">diagonal <tspan font-weight="700" fill="#1f4e79">${mm(Math.round(Math.hypot(B, sube)))} mm</tspan>${aEsc ? " · subida no a escala" : ""}</text>` : "");
  if (parcA) {  // A1 (fijo de arriba) y A, a la izquierda
    const xl = x0 + cj.x1 * k - 15, a1 = (+m.A1 || 0) * k, tick = y => `<line x1="${xl - 4}" y1="${y}" x2="${xl + 4}" y2="${y}" stroke="#1f4e79"/>`;
    s += `<line x1="${xl}" y1="${y0}" x2="${xl}" y2="${y0 + h}" stroke="#1f4e79"/>` + tick(y0) + tick(y0 + a1) + tick(y0 + h) +
         `<text x="${xl - 5}" y="${y0 + a1 / 2 + 4}" text-anchor="end" fill="#1f4e79" font-size="10" data-cota="A1">${mm(+m.A1)}</text>` +
         `<text x="${xl - 5}" y="${y0 + a1 + (h - a1) / 2 + 4}" text-anchor="end" fill="#1f4e79" font-size="10" data-cota="A">${mm(+m.A)}</text>`;
  }
  if (parcB) {  // hoja + fijo, debajo de la cota total, en el orden del dibujo (fijo a la izquierda o a la derecha)
    const izqF = fijoIzq(m), yl = y0 + h + dy + 38, xm = x0 + (izqF ? fl[1] : fl[0]) * k, tick = x => `<line x1="${x}" y1="${yl - 4}" x2="${x}" y2="${yl + 4}" stroke="#1f4e79"/>`;
    const izq = izqF ? ["fijo", fl[1]] : ["hoja", fl[0]], der = izqF ? ["hoja", fl[0]] : ["fijo", fl[1]];
    s += `<line x1="${x0}" y1="${yl}" x2="${x0 + w}" y2="${yl}" stroke="#1f4e79"/>` + tick(x0) + tick(xm) + tick(x0 + w) +
         `<text x="${(x0 + xm) / 2}" y="${yl + 13}" text-anchor="middle" fill="#1f4e79" font-size="10" data-cota="${izq[0]}">${izq[0]} ${mm(izq[1])}</text>` +
         `<text x="${(xm + x0 + w) / 2}" y="${yl + 13}" text-anchor="middle" fill="#1f4e79" font-size="10" data-cota="${der[0]}">${der[0]} ${mm(der[1])}</text>`;
  }
  if (lmt && !fuera) {  // debajo: el hueco (las cotas ya van por fuera) o «medida por confirmar» (18-12-2026)
    const yy = y0 + h + dy + 45 + (sube > 0 ? 32 : 0) + (parcB ? 30 : 0), tit = [mt.info && mtAct.length ? `Tapajuntas del marco ${mt.info.codigos.join(", ")}` : "",
      tjAct.length ? `Tapajuntas ${m.tapajuntas.perfil}` : ""].filter(Boolean).join(" · ");
    s += notas.map((t, n) => `<text x="${x0 + w / 2}" y="${yy + 14 * n}" text-anchor="middle" fill="#4f6070">${n ? "" : `<title>${tit}${ex ? " · cotas por fuera con el tapajuntas" : ""}</title>`}${t}</text>`).join("");
  }
  if (puntos) c.piezas.forEach((p, i) => {
    const px = x0 + p.x * k, py = y0 + p.y * k, pw = p.w * k, ph = p.h * k;
    for (const [lado, cx, cy] of [["izquierda", px, py + ph / 2], ["derecha", px + pw, py + ph / 2], ["arriba", px + pw / 2, py], ["abajo", px + pw / 2, py + ph]])
      s += `<g class=punto data-anadir="${i}:${lado}" style="cursor:pointer"><title>Añadir ${lado === "arriba" || lado === "abajo" ? lado : "a la " + lado} de la pieza ${i + 1}</title>` +
           `<circle cx="${cx}" cy="${cy}" r="11" fill="#e8892b" stroke="#fff" stroke-width="2"/>` +
           `<text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">+</text></g>`;
  });
  return vista === "fuera" ? espejoSVG(s + "</svg>", W) : s + "</svg>";
}
// La vista desde fuera es la de dentro en espejo (lo de la izquierda pasa a la derecha); los textos se sacan del
// espejo y se ponen en su sitio para que se lean bien.
function espejoSVG(svg, W) {
  const i = svg.indexOf(">") + 1, j = svg.lastIndexOf("</svg>"), textos = [];
  const dentro = svg.slice(i, j).replace(/<text\b([^>]*)>([\s\S]*?)<\/text>/g, (_, at, txt) => {
    const x = +((at.match(/\bx="([-\d.e]+)"/) || [])[1] || 0), anc = (at.match(/text-anchor="(\w+)"/) || [])[1] || "start";
    const nuevo = anc === "middle" ? "middle" : anc === "end" ? "start" : "end";
    let a = at.replace(/\bx="[-\d.e]+"/, `x="${W - x}"`);
    a = /text-anchor=/.test(a) ? a.replace(/text-anchor="\w+"/, `text-anchor="${nuevo}"`) : a + ` text-anchor="${nuevo}"`;
    textos.push(`<text${a}>${txt}</text>`); return "";
  });
  return svg.slice(0, i) + `<g transform="translate(${W},0) scale(-1,1)">${dentro}</g>` + textos.join("") + "</svg>";
}
// Puertas y ventanas abisagradas: dos dibujos, visto desde dentro y visto desde fuera (11-12-2026, Valentín: «quiero que
// salgan los dos dibujos visto desde dentro y visto desde fuera»). Lo demás, un dibujo como siempre.
function dibujoVistas(tipo, m, ancho = 340, anexos = [], puntos = false) {
  // y los fijos con un marco que trae tapajuntas, que solo se ve por dentro (27-12-2026)
  const conVistas = (t, x) => t && (["ventana", "puerta", "vaivén"].includes(t.clase) || t.clase === "fijo" && !!marcoTJ(t, x));
  if (!conVistas(tipo, m) && !anexos.some(a => conVistas(a.tipo, a.m))) return dibujo(tipo, m, ancho, anexos, puntos);
  const d = dibujo(tipo, m, ancho, anexos, puntos, "dentro"), f = dibujo(tipo, m, ancho, anexos, false, "fuera", puntos ? 18 : 10);
  if (!d) return "";
  // Uno al lado del otro; si no caben, se encogen los dos (el SVG tiene viewBox).
  const fig = (titulo, svg) => `<div style="flex:1 1 0;min-width:0;text-align:center"><div style="font:600 12px sans-serif;color:#1f4e79;margin-bottom:2px">${titulo}</div>` +
                               svg.replace('style="font:11px sans-serif"', 'style="max-width:100%;height:auto;font:11px sans-serif"') + `</div>`;
  return `<div class="vistas" style="display:flex;gap:8px;justify-content:center;align-items:flex-start">` +
         fig("Visto desde dentro", d) + fig("Visto desde fuera", f) + "</div>";
}
// ------------------------------------------------------------ qué campos salen y cuáles dependen de otros
// 22-12-2026, Valentín: «necesito que el programa de POLCO adapte los campos que hay que rellenar según serie» y «si
// cuando elijo otra cosa tiene que modificar otros campos que así lo haga». Va en este trozo para que el ordenador y el
// móvil sigan las MISMAS reglas (movil.dibujo_js). Los datos de cada tipo los da calculo.campos_de (t.campos).
// Un trabajo ya guardado no se toca al abrirlo: lo que tuviera puesto («asi») se queda hasta que se cambie a mano.
const TIPO_PANEL_PUERTA = "Panel de puerta Alucansa";
const llevaCristal = t => !!t && (t.campos ? !!t.campos.cristal : true);  // sin el dato (móvil a medio actualizar) no se quita nada
const esDobleCristal = c => /^Doble/.test(c?.tipo || "");
const gomasCristal = () => {
  const a = typeof obra !== "undefined" && obra ? obra.ajustes?.gomas_cristal : undefined;
  const g = [a, DATOS.ajustes?.gomas_cristal, DATOS.gomas_cristal, 3].find(v => v !== undefined && v !== null && v !== "");
  return +g || 0;
};
const datosCristal = c => c ? ((typeof CRISTALES !== "undefined" ? CRISTALES : cristales()).find(q => q.codigo === c.codigo) || c) : null;
const mmTxt = n => String(Math.round(n * 10) / 10).replace(".", ",");
const abreFuera = (t, x) => !!t && ["ventana", "puerta"].includes(t.clase) && !/-TL1$/.test(t.codigo) &&
  (t.apertura ? x.apertura === "exterior" : x.abre === "fuera");
// mm libres con cada junquillo en la hoja y en el fijo: {hoja: {libro, lista: [[mm, junquillo]…]}, fijo: …}
function huecosCristal(t, x) {
  const h = {...((t?.campos?.huecos || {})[abreFuera(t, x) ? "fuera" : "dentro"] || {})};
  if ((t?.perfiles_hoja || []).find(p => p.codigo === x.hoja)?.incorporado) delete h.hoja;  // no está en la tabla de Alucan
  return h;
}
// Grueso mayor de cristal que cabe (con las gomas), o null si la tabla de Alucan no trae la serie
function topeCristal(t, x) {
  const topes = Object.values(huecosCristal(t, x)).map(g => Math.max(...g.lista.map(l => l[0])) - gomasCristal());
  const b = t?.campos?.bocas;  // correderas y hoja oculta: la boca más ancha de las hojas de la serie (25-12-2026)
  if (b) topes.push(Math.max(...b.lista.map(l => l[0])) - b.gomas);
  return topes.length ? Math.min(...topes) : null;
}
// Por qué un cristal no vale en un tipo; vacío = vale (o no se sabe). No lo prohíbe: va aparte, al final de la lista.
function motivoCristal(t, x, c, tope = topeCristal(t, x)) {
  if (!t || !c) return "";
  if (t.clase === "techo" && c.techo === false) return "en un techo tiene que ser laminar o policarbonato";
  if (c.tipo === TIPO_PANEL_PUERTA && t.clase !== "puerta") return "solo para puertas";
  if (tope !== null && c.espesor && c.espesor > tope + 0.001) return `no cabe: máximo ${mmTxt(tope)} mm`;
  return "";
}
// Lo que se dice debajo del cristal elegido si no cabe, con lo que se sugiere (25-12-2026, Valentín: «que avise que no cabe y
// sugiera»). No cambia nada solo. Igual que calculo.aviso_boca y sugerencia_cristal; vacío = cabe o no se sabe.
const listaO = l => l.length > 1 ? l.slice(0, -1).join(", ") + " o " + l[l.length - 1] : l.join("");
function consejoCristal(t, x, c) {
  if (!t || !c?.espesor || !llevaCristal(t)) return "";
  const tope = topeCristal(t, x), b = t.campos?.bocas;
  if (tope === null) return "";
  if (c.espesor > tope + 0.001) {
    const modelo = q => q.codigo.split("-").slice(1).join("-"), pref = seriesPreferidas(), lugar = s => pref.includes(s) ? pref.indexOf(s) : pref.length;
    const otras = DATOS.tipos.filter(q => q.serie !== t.serie && q.clase === t.clase && modelo(q) === modelo(t) &&
      (topeCristal(q, {...x, hoja: ""}) ?? 0) >= c.espesor).map(q => q.serie).sort((p, q) => lugar(p) - lugar(q));
    const ideas = [...(otras.length ? [`la serie ${listaO(otras.slice(0, 3))}, donde sí cabe`] : []), ...(tope > 0 ? [`un cristal de ${mmTxt(tope)} mm como mucho en esta`] : [])];
    return `No cabe el cristal de ${mmTxt(c.espesor)} mm en la ${t.serie}.` + (ideas.length ? ` Sugerencia: ${ideas.join(", o ")}.` : "");
  }
  if (!b) return "";
  const suya = b.lista.find(l => l[1] === (x.hoja || b.libro)) || b.lista[0], otra = b.lista.find(l => l[0] >= c.espesor + b.gomas);
  return c.espesor + b.gomas > suya[0] + 0.001 && otra ? `El cristal de ${mmTxt(c.espesor)} mm no cabe en la hoja ${suya[1]}, de boca ${mmTxt(suya[0])}. ` +
    `Sugerencia: elige en «Tipo de hoja» la ${otra[1]}, de boca ${mmTxt(otra[0])}.` : "";
}
const junquilloSirve = (t, x, j, c) => !c?.espesor || Object.values(huecosCristal(t, x)).every(g => {
  const l = [...g.lista, ...(g.a_mano || [])].find(q => q[1] === j); return !l || l[0] >= c.espesor + gomasCristal(); });
// El junquillo que pone solo el cálculo para ese cristal («» = no se sabe)
function junquilloSolo(t, x, c) {
  if (!c?.espesor) return "";
  const r = Object.entries(huecosCristal(t, x)).map(([g, h]) => {
    const l = h.lista.find(q => q[0] >= c.espesor + gomasCristal());
    return l ? [g, l[1] === h.libro.replace(/E$/, "") ? h.libro : l[1]] : null; });
  if (!r.length || r.includes(null)) return "";
  return unicos(r.map(q => q[1])).length === 1 ? r[0][1] : r.map(([g, j]) => `${j} en ${g === "fijo" ? "el fijo" : "la hoja"}`).join(" y ");
}
// Junquillos del desplegable: [código, texto]; dice cuál va solo y cuáles no dejan sitio al cristal elegido
function opcionesJunquillo(t, x) {
  const c = llevaCristal(t) ? datosCristal(x.cristal) : null, solo = junquilloSolo(t, x, c), js = t?.junquillos || [];
  return [["", solo ? `Automático: ${solo} (para cristal de ${mmTxt(c.espesor)} mm)` : "Automático (según el grueso del cristal)"],
    ...js.map(j => [j.codigo, j.texto + (junquilloSirve(t, x, j.codigo, c) ? "" : ` — no cabe el cristal de ${mmTxt(c.espesor)} mm`)]),
    ...(x.junquillo && !js.some(j => j.codigo === x.junquillo) ? [[x.junquillo, `${x.junquillo} · el que estaba guardado`]] : [])];
}
// Marcos, hojas… del desplegable, con el que estuviera guardado aunque ya no esté en la lista
const conElGuardado = (lista, valor) => !valor || lista.some(q => q.codigo === valor) ? lista :
  [...lista, {codigo: valor, texto: `${valor} · el que estaba guardado`}];
// Hojas del desplegable: [código, texto]; en las correderas dice en qué boca no cabe el cristal elegido (25-12-2026)
function opcionesHoja(t, x) {
  const c = llevaCristal(t) ? datosCristal(x.cristal) : null, gomas = t?.campos?.bocas?.gomas || 0;
  return conElGuardado(t?.perfiles_hoja || [], x.hoja).map(h => [h.codigo, h.texto +
    (h.boca && c?.espesor && c.espesor + gomas > h.boca + 0.001 ? ` — no cabe el cristal de ${mmTxt(c.espesor)} mm` : "")]);
}
const llevaReticula = (t, x) => esDobleCristal(x.cristal);  // la retícula va dentro de la cámara
const herrajesSolos = (t, x, med = x) => !t?.campos?.sin_auto || !!(+med.TV || +med.TH || x.anexos?.length || x.enmarcado);
// El cristal de la pieza 1 vale también para las añadidas que no llevan el suyo, aunque la pieza 1 no lleve cristal
const piezaConCristal1 = x => (x.anexos || []).some(a => !a.cristal_propio && llevaCristal(DATOS.tipos.find(q => q.codigo === a.tipo)));
const pideCristal = (t, x) => llevaCristal(t) || piezaConCristal1(x);
// Opciones de un desplegable de cristal: [valor, texto, motivo]; las que no valen, en un grupo al final
function opcionesConMotivo(lista, elegido, t) {
  const op = ([v, n, m]) => `<option value="${esc(v)}"${v === elegido ? " selected" : ""}>${esc(n)}${m ? ` — ${esc(m)}` : ""}</option>`;
  const no = lista.filter(o => o[2]);
  return lista.filter(o => !o[2]).map(op).join("") + (no.length ? `<optgroup label="⚠ No valen en ${esc(t?.codigo || "")}">${no.map(op).join("")}</optgroup>` : "");
}
// Valores de un campo del cristal (tipo o acabado): no vale si no vale ninguno de los suyos
function valoresCristal(lista, campo, t, x) {
  const tope = topeCristal(t, x), g = new Map();
  for (const c of lista) { const m = motivoCristal(t, x, c, tope); g.set(c[campo], g.has(c[campo]) ? g.get(c[campo]) && m : m); }
  return [...g].map(([v, m]) => [v, v, m]);
}
const primerCristal = (lista, t, x) => { const tope = topeCristal(t, x); return lista.find(c => !motivoCristal(t, x, c, tope)) || lista[0]; };

// Lo que se deja atrás al cambiar de tipo se recuerda, por si se vuelve. med: donde están las medidas (en el móvil, h.medidas)
// Rodillos que se pueden elegir en un tipo. La AL14-C1K no lleva: cuelga de la guía Klein (23-12-2026)
const rodillosDe = t => t?.clase !== "corredera" || t.codigo === "AL14-C1K" ? [] :
  (DATOS.rodamientos_serie || {})[t.serie] || (t.serie === "AL19RPT" ? DATOS.rodamientos_al19 || [] : []);
const LISTAS_TIPO = ["junquillo", "marco", "hoja", "rodamiento", "opcion_herraje", "marco_inferior"], MEDIDAS_TIPO = ["A1", "B1", "N", "M", "C", "D", "TV", "TH", "HT"];
// Tapajuntas que se añade: el de la serie si lo tiene (1461 en las correderas AL14 y AL15, calculo.tapajuntas_de_serie), si no
// el primero de la lista. de_serie: es el de la serie; al pasar a un modelo que no lo lleva se quita solo (27-12-2026)
const tapajuntasNuevo = t => ({perfil: t?.campos?.tapajuntas || (DATOS.tapajuntas || [])[0]?.codigo || "J0212", cara: "interior",
  lados: LADOS_TJ.map(([k]) => k), quitados: [], auto: true, ...(t?.campos?.tapajuntas ? {de_serie: true} : {})});
function cambiarPerfilTJ(tj, perfil, t) {  // con la grapa que le toca (o ninguna)
  tj.perfil = perfil;
  if (grapaTJ(perfil)) tj.grapa = grapaTJ(perfil); else delete tj.grapa;
  if (perfil === t?.campos?.tapajuntas) tj.de_serie = true; else delete tj.de_serie;
}
function recordarCampos(x, rec, med = x) {
  if (DATOS.tipos.find(q => q.codigo === x.tipo)?.campos?.tapajuntas) rec.tj = x.tapajuntas || false;  // false: quitado a mano
  rec.porTipo = rec.porTipo || {}; rec.med = rec.med || {};
  rec.porTipo[x.tipo] = Object.fromEntries(LISTAS_TIPO.map(k => [k, x[k] || ""]));
  for (const k of MEDIDAS_TIPO) if (+med[k] && k !== "M") rec.med[k] = +med[k];
  rec.M = {...rec.M, [x.tipo]: +med.M || 0};  // filas o lamas puestas a mano: solo valen en su modelo (27-12-2026)
}
function restaurarCampos(x, t, rec, med = x) {  // x.tipo ya es el nuevo
  const usa = [...(t?.medidas || []), ...(t?.clase === "fijo" ? ["TV", "TH", "HT"] : [])];
  for (const k of MEDIDAS_TIPO) if (usa.includes(k) && !+med[k] && rec.med?.[k]) med[k] = rec.med[k];
  if (usa.includes("M")) med.M = rec.M?.[x.tipo] || 0;
  for (const [k, v] of Object.entries(rec.porTipo?.[x.tipo] || {})) if (v) x[k] = v;
}
const fotoCampos = x => JSON.parse(JSON.stringify({tipo: x.tipo, cristal: x.cristal || null, reticula: x.reticula || null,
  ...Object.fromEntries(LISTAS_TIPO.map(k => [k, x[k] || ""]))}));
// Pone de acuerdo unos campos con otros y devuelve, en frases, lo que ha cambiado. asi: fotoCampos del trabajo al abrirlo
// guardado ({} si es nuevo): lo que ya estaba así en su mismo tipo no se cambia solo.
function ajustarCampos(x, t, asi, rec) {
  const dicho = [];
  if (!t) return dicho;
  const igual = k => asi.tipo === x.tipo && JSON.stringify(asi[k] || "") === JSON.stringify(x[k] || "");
  const mismoCristal = asi.tipo === x.tipo && (asi.cristal?.codigo || "") === (x.cristal?.codigo || "");
  const rods = rodillosDe(t);
  for (const [k, lista, que, queda] of [["marco", t.marcos || [], "El marco", "queda el del libro"], ["hoja", t.perfiles_hoja || [], "La hoja", "queda la del libro"],
    ["junquillo", t.junquillos || [], "El junquillo", "queda el automático"], ["rodamiento", rods, "El rodamiento", "queda el automático"],
    ["opcion_herraje", t.opcion?.lista || [], "El herraje", "queda el de siempre"]]) {
    if (!x[k] || lista.some(q => q.codigo === x[k]) || igual(k)) continue;
    dicho.push(`${que} ${x[k]} no es de ${t.codigo}: ${lista.length ? queda : "se quita"}.`); x[k] = "";
  }
  if (x.marco_inferior && !marcosInf(t).some(q => q.codigo === x.marco_inferior) && !igual("marco_inferior")) {
    dicho.push(`${x.marco_inferior === "umbral" ? "El umbral bajo" : "El marco inferior"} no se puede poner en ${t.codigo}: se quita.`); ponerMarcoInf(x, "");
  }
  ajustarDivision(x, t, rec, dicho);  // metopas y rellenos por hueco (28-12-2026)
  // cristal
  if (x.cristal && !pideCristal(t, x) && !mismoCristal) {
    rec.cristal = x.cristal; x.cristal = null;
    dicho.push(`${t.codigo} no lleva cristal: se quita (si vuelves a un modelo con cristal, se pone otra vez).`);
  } else if (!x.cristal && rec.cristal && pideCristal(t, x)) {
    x.cristal = rec.cristal; rec.cristal = null; dicho.push("Se vuelve a poner el cristal que habías elegido.");
  }
  // retícula: solo dentro de un cristal con cámara
  if (x.reticula?.ancho && !llevaReticula(t, x) && !(mismoCristal && igual("reticula"))) {
    rec.reticula = x.reticula; x.reticula = null;
    if (x.cristal) dicho.push("La retícula va dentro de la cámara y este cristal no tiene: se quita.");
  } else if (!x.reticula?.ancho && rec.reticula && llevaReticula(t, x)) {
    x.reticula = rec.reticula; rec.reticula = null; dicho.push("Se vuelve a poner la retícula que habías elegido.");
  }
  // tapajuntas de la serie (27-12-2026, Valentín: «ponerlo automatico y que se pueda editar»): solo al elegir el modelo. Un
  // trabajo guardado se queda como estaba, y el que se quita o se cambia a mano no vuelve
  if (rec.tjTipo !== x.tipo) {
    const va = t.campos?.tapajuntas, abierto = rec.tjTipo === undefined && asi.tipo === x.tipo;
    rec.tjTipo = x.tipo;
    if (!abierto && va && !x.tapajuntas && rec.tj !== false) {
      x.tapajuntas = rec.tj?.de_serie ? rec.tj : tapajuntasNuevo(t);
      dicho.push(`${t.codigo} lleva el tapajuntas ${va}: ya está puesto, por dentro y en los cuatro lados. Se puede quitar o cambiar.`);
    } else if (!abierto && !va && x.tapajuntas?.de_serie) {
      dicho.push(`El tapajuntas ${x.tapajuntas.perfil} no es de ${t.codigo}: se quita.`); x.tapajuntas = null;
    }
  }
  // junquillo a mano que no deja sitio al cristal
  const c = llevaCristal(t) ? datosCristal(x.cristal) : null;
  if (x.junquillo && c && !junquilloSirve(t, x, x.junquillo, c) && !(mismoCristal && igual("junquillo"))) {
    const solo = junquilloSolo(t, x, c);
    dicho.push(`El junquillo ${x.junquillo} no deja sitio al cristal de ${mmTxt(c.espesor)} mm: ${solo ? `va el ${solo}, automático` : "queda el automático"}.`);
    x.junquillo = "";
  }
  return dicho;
}
// Pieza añadida que cambia de serie o de tipo: fuera lo que el nuevo no usa
function limpiarPieza(a, t) {
  for (const q of ["A1", "B1", "N"]) if (!t?.medidas.includes(q)) a[q] = 0;
  a.M = 0;  // filas o lamas puestas a mano: eran del otro modelo
  if (t?.clase !== "fijo") for (const q of ["TV", "TH", "HT"]) delete a[q];
  if (!marcosInf(t).some(q => q.codigo === a.marco_inferior)) delete a.marco_inferior;
  if (!llevaCristal(t)) { a.cristal_propio = false; a.cristal = null; }
  ajustarDivision(a, t, {}, []);
}
