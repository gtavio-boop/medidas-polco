// Sacado de web/index.html (programa del ordenador) por taller.hoja_js(): no cambiar aquí.
const hojaTaller = (() => {
let resultado = null, obra = null;
const eur = () => "";
let papel = false, barraDesliza = true;  // papel: las barras a lo ancho del A4, para imprimir desde el móvil (27-12-2026)
const anchoBarra = () => papel ? 790 : typeof innerWidth === "number" ? Math.max(270, Math.min(innerWidth, 640) - 52) : 330;
const m2t = n => (+n || 0).toLocaleString("es-ES", {maximumFractionDigits: 3});  // «2,28 m²» con coma (06-12-2026)
const medidasDib = v => ({...v.medidas, ...(v.hueco ? {forma: "descuadrado", AI: v.hueco.alto_izq, AD: v.hueco.alto_der, BA: v.hueco.ancho_arriba, BB: v.hueco.ancho_abajo} : {}), bisagras: v.bisagras, manecilla: v.manecilla, abre: v.abre, apertura: v.apertura_clave || v.apertura, tapajuntas: v.tapajuntas, enmarcado: v.enmarcado, marco: v.marco, hoja: v.hoja, hoja_inc: v.hoja_junquillo_incorporado, fijo_lado: v.fijo_lado, marco_inferior: v.marco_inferior});
const anexosDe = r => (r.anexos || []).map(a => ({tipo: a.tipo, m: {...a.medidas, bisagras: a.bisagras, manecilla: a.manecilla, abre: a.abre, apertura: a.apertura_clave || a.apertura, marco: a.marco, fijo_lado: a.fijo_lado, marco_inferior: a.marco_inferior}, donde: a.donde, junto: a.junto, alinear: a.alinear}));
const notaSinCristal = n => /^(Pieza \d+[^:]*: )?Sin cristal/.test(n);
const sinCristal = v => !v.cristales.length && ((!v.cristal.descripcion && SIN_CRISTAL_CLASES.includes(v.tipo.clase)) ||
  (v.notas_cristal || []).some(notaSinCristal));
const SIN_CRISTAL_CLASES = ["precerco", "remate", "reja", "persiana", "mosquitero", "enmarcado", "herrajes", "celosía", "soporte"];  // no llevan cristal
const esSuelto = t => ["cristal", "herrajes"].includes(t?.clase);
const textoReticula = v => v.reticula?.ancho && (v.reticula.horizontales || v.reticula.verticales) ?
  ` con retícula de ${v.reticula.ancho} mm${v.reticula.color ? " " + v.reticula.color : ""} (${v.reticula.horizontales || 0} horizontales y ${v.reticula.verticales || 0} verticales)` : "";
const LADO = {derecha:"a la derecha", izquierda:"a la izquierda", arriba:"encima", abajo:"debajo"};
// Falta la medida de un perfil y ningún documento la da (28-12-2026, Valentín): en vez de los cortes y del cristal sale el motivo
// Con rellenos distintos por hueco (28-12-2026): el del trabajo solo va en los huecos que no dicen otra cosa, si queda alguno
const huecosOtros = v => divisionCorta(v.medidas).length > 0;
const soloHuecos = v => !v.cristal?.descripcion && huecosOtros(v);
const cajaBloqueo = r => `<div class="aviso error"><b>⛔ NO CORTAR NI PEDIR EL CRISTAL.</b> ${r.bloqueado.map(esc).join("<br>")}</div>`;
function textoCristal(r) {
  if (r.bloqueado?.length) return "medidas bloqueadas";
  if (!r.cristales.length) return `${m2t(r.m2)} m²`;
  return r.cristales.map(p => `${p.uds} × ${mm(p.ancho)} × ${altoCristal(p)}${p.estado === "no cabe" ? " (NO CABE: no pedir)" : p.estado ? " (por confirmar)" : ""}`).join(" + ") + ` = ${m2t(r.m2)} m² por unidad`;
}
function tablaHerrajes(r, conPrecio) {
  if (!r.accesorios.length) return "";
  return "<table style='margin-top:8px'><tr><th>Código</th><th>Herraje / goma</th><th class=n>Cantidad</th>" +
    (conPrecio ? "<th class=n>Precio</th><th class=n>Importe</th>" : "") + "<th class=gris></th></tr>" +
    r.accesorios.map((a, i) => `<tr data-k="herraje:${i}"><td>${esc(a.codigo)}</td><td>${esc(a.descripcion)}</td>` +
      `<td class=n>${mm(a.total_cantidad)} ${esc(a.unidad)}</td>` +
      (conPrecio ? `<td class=n>${a.precio ? eur(a.precio) : "sin precio"}</td><td class=n>${eur(a.importe)}</td>` : "") +
      `<td class=gris>${a.auto ? (a.origen || (r.tipo?.calculado ? "calculado" : "PDF")) : "a mano"}${a.nota ? " · " + esc(a.nota) : ""}</td></tr>`).join("") + "</table>";
}
// Medidas del cristal en una tabla propia en la hoja de trabajo (Valentín, 06-12-2026: «no veo las medidas del cristal»)
// Cada cristal lleva su «estado» (27-12-2026): el que no cabe sale tachado y con «NO PEDIR»; el que está por confirmar, avisado. En un
// conjunto, cada uno con el cristal de su pieza (antes salía el de la pieza 1 en todos).
const estadoCristal = p => p.estado === "no cabe" ? `<b style="color:#c00">NO PEDIR: no cabe en la hoja. Medirlo con la hoja montada</b>` :
  p.estado ? `<b style="color:#c00">Por confirmar: medirlo antes de pedirlo</b>` : "";
const siNoCabe = (p, t) => p.estado === "no cabe" ? `<s style="color:#c00">${t}</s>` : t;
const nombreCristal = (v, p) => (p.cristal ?? v.cristal.descripcion) || (p.cristal_propio ? "— esta pieza, sin cristal —" : "— sin elegir —");
// Las unidades, siempre las del total; con varias unidades del trabajo se dice también cuántas lleva cada una (27-12-2026)
const porCada = (v, p) => v.cantidad > 1 ? `${p.uds} por ${v.anexos?.length ? "conjunto" : "unidad"}` : "";
const holguraCristal = v => { const h = [...new Set(v.cristales.map(p => p.holgura || 0))]; return h.length === 1 && h[0] ? ` (${mm(h[0])} mm por lado)` : ""; };
function tablaCristales(v) {
  if (v.bloqueado?.length || !v.cristales?.length) return "";
  return `<table style="margin-top:8px"><tr><th>Cristal</th><th class=n>Ancho mm</th><th class=n>Alto mm</th><th class=n>Uds</th><th class=gris>Dónde</th></tr>` +
    v.cristales.map((p, i) => `<tr data-k="cristal:${i}"><td>${esc(nombreCristal(v, p))}</td><td class=n><b style="font-size:15px">${siNoCabe(p, mm(p.ancho))}</b></td>` +
      `<td class=n><b style="font-size:15px">${siNoCabe(p, altoCristal(p))}</b>${p.alto2 ? `<br><span class=gris>izq. / der.</span>` : p.lados ? `<br><span class=gris>lo que lo envuelve</span>` : ""}</td><td class=n><b>${p.uds * v.cantidad}</b>${porCada(v, p) ? `<br><span class=gris>${porCada(v, p)}</span>` : ""}</td>` +
      `<td class=gris>${[esc(p.donde && p.donde !== "hojas" ? p.donde : ""), esc(p.sitio || ""), lados4(p), estadoCristal(p)].filter(Boolean).join("<br>")}</td></tr>` +
      (p.explica ? `<tr><td colspan=5>${explica(p.explica)}</td></tr>` : "")).join("") +
    `<tr><td colspan=5 class=gris>Medidas del cristal ya con la holgura${holguraCristal(v)} · ${m2t(v.m2)} m² por unidad</td></tr></table>`;
}
// De dónde sale cada medida, debajo de la pieza (Valentín, 10-12-2026: «desarróllame más las fórmulas, A-38
// de dónde sale el 38»; «pues así con todo»): en el editor y en la hoja de trabajo
const explica = t => t ? `<div class=explica>↳ ${esc(t)}</div>` : "";
// Cristal descuadrado (27-12-2026): sus 4 lados y sus 4 ángulos, para pedirlo
const lados4 = p => p.lados ? `<b style="color:#1f4e79">descuadrado: abajo ${mm(p.lados[0])}, der. ${mm(p.lados[1])}, arriba ${mm(p.lados[2])}, izq. ${mm(p.lados[3])}; ángulos ${p.angulos.map(a => mm(a) + "°").join(", ")}</b>` : "";
// En una ventana torcida (27-12-2026, Valentín: «puedes hacer que los angulos sean iguales que los reales» → «Los dos, junto a
// cada corte»): en cada punta, el ángulo de la esquina y lo que se gira la tronzadora. Las rectas no llevan «esquinas» y se
// ven como siempre. p.esquinas = [[punta, ángulo o null si no llega a ninguna esquina], …], en el orden de p.angulo
function puntasCorte(p) {
  if (!p.esquinas) return null;
  const a = String(p.angulo || "90°").split("/"), l = p.esquinas.map(([punta, esquina], i) => ({punta, esquina, giro: a[i] || a[0]}));
  return p.al_reves ? l.reverse() : l;
}
const textoGiro = q => q.giro === "90°" ? "recto" : "tronzadora " + q.giro;
const textoPunta = q => `${q.punta}: ${q.esquina == null ? "" : `esquina ${mm(q.esquina)}° · `}${textoGiro(q)}`;
const textoCorte = c => c.esquinas ? puntasCorte(c).map(q => `<div style="font-size:11px${barraDesliza ? "" : ";white-space:nowrap"}">${esc(textoPunta(q))}</div>`).join("") : c.angulo;
function tablaCortes(r) {
  if (r.bloqueado?.length) return cajaBloqueo(r);
  if (!r.cortes.length && esSuelto(r.tipo)) return "";  // cristal y herrajes sueltos: sin perfiles
  return "<table><tr><th>Perfil</th><th>Pieza</th><th class=n>Medida mm</th><th class=n>Uds</th><th>Corte</th><th class=gris>Fórmula</th></tr>" +
    r.cortes.map((c, i) => `<tr data-k="corte:${i}"><td><b>${esc(c.perfil)}</b></td><td>${esc(c.nombre)}${c.nota ? ` <span class=gris>(${esc(c.nota)})</span>` : ""}${explica(c.explica)}</td>` +
      `<td class=n><b>${mm(c.medida)}</b></td><td class=n>${c.uds}</td><td>${textoCorte(c)}</td><td class=gris>${esc(c.formula)}</td></tr>`).join("") + "</table>";
}

// Lo que hay que verificar en el taller (26-12-2026, verificaciones.py), en la hoja de trabajo de cada uno
const fechaVerif = t => { const [f, h] = String(t || "").split("T"); return f ? `${f.split("-").reverse().join("/")} ${(h || "").slice(0, 5)}` : ""; };
const resultadoVerif = e => (e.vale ? "las medidas valen" : "las medidas de la hoja <b>no valen</b>" +
  (e.buenas?.length ? `. Buenas: ` + e.buenas.map(b => `${esc(b.que)}: <s>${esc(b.antes)}</s> → <b>${esc(b.ahora)}</b>`).join(" · ") : "")) + (e.nota ? `. «${esc(e.nota)}»` : "");
const textoVerif = e => e ? `<b>✔ VERIFICADO Y HECHO</b> por <b>${esc(e.quien)}</b> (${fechaVerif(e.cuando)}): ${resultadoVerif(e)}`
  : `<b>⚠️ HAY QUE VERIFICAR ANTES DE CORTAR.</b>`;
function avisoVerificar(v) {
  const x = v.verificar; if (!x) return "";
  return `<div data-aviso-verif style="border:3px solid ${x.estado ? "#1f8a5b" : "#c00"};padding:6px 10px;margin:8px 0;border-radius:6px">${textoVerif(x.estado)}` +
    (x.estado ? "" : `<ul style="margin:4px 0 4px 18px;padding:0">${x.textos.map(t => `<li>${esc(t)}</li>`).join("")}</ul>Cuando esté verificado y hecho, apúntalo en POLCO con las medidas buenas.`) + `</div>`;
}
// El cristal de un trabajo en una línea; en un conjunto, también el de las piezas que llevan el suyo
const cristalTrabajo = v => [v.cristal.descripcion || "sin cristal", ...divisionCorta(v.medidas), ...(v.anexos || []).flatMap((a, i) => a.cristal_propio && !a.desconocido ? [`pieza ${i + 2}: ${a.cristal?.descripcion || "sin cristal"}`] : [])].join("; ");
// Trabajos cuyo modelo no está en el programa: en el papel del cliente y en la hoja salen en una lista aparte, nunca se pierden
const cajaDesconocidos = taller => (resultado.desconocidos || []).map(x => `<div class=bloque style="border:2px solid #c00"><b>${taller ? "V" : ""}${x.n}. ${taller ? `Modelo desconocido: ${esc(x.tipo)}` : "Trabajo por definir"}</b>${x.ubicacion ? " — " + esc(x.ubicacion) : ""}` +
  (taller ? `<div class="aviso error">⚠️ ${esc(x.texto)}</div>` : `<br>Pendiente de confirmar el modelo. No está incluido en el total.`) + `</div>`).join("");
const avisosFuertes = v => (v.avisos || []).filter(a => /^(Pieza \d+[^:]*: )?(Techo (sin cristal|con «)|Techo: cada cristal|Hueco muy descuadrado|Falta por confirmar: las medidas de la forma descuadrada|Esquina muy torcida|Esquina torcida del (tapajuntas|enmarcado)|Barandilla de cristal por encima)/.test(a));
function medidasTexto(v) {
  const tr = v.tipo?.clase === "fijo" && !v.anexos?.length ? travFijo(v.medidas) : null;
  const txt = medidasTexto0(v);
  return tr && (tr.nv || tr.nh) ? txt + ` <span class=gris>· ${tr.nv} travesaño${tr.nv === 1 ? "" : "s"} vertical${tr.nv === 1 ? "" : "es"} y ${tr.nh} horizontal${tr.nh === 1 ? "" : "es"}: ${(tr.nv + 1) * (tr.nh + 1)} cristales</span>` : txt;
}
function medidasTexto0(v) {
  if (v.tipo?.clase === "herrajes") { const n = (v.accesorios || []).length; return n ? `${n} herraje${n > 1 ? "s" : ""}` : "sin herrajes todavía"; }
  const m = v.medidas;
  if (v.anexos?.length) { const c = colocar(v.tipo, m, anexosDe(v)); return `${mm(c.ancho)} × ${mm(c.alto)} <span class=gris>(todo junto)</span>`; }
  // techo: «frente × salida» (simulación de techos, 06-12-2026: «4000 × 3000» no decía cuál era cuál)
  if (v.tipo?.clase === "techo") return `frente ${mm(m.B)} × salida ${mm(m.A)}`;
  if (v.tipo?.clase === "fachada") { const [nc, nf] = cuadrosFachada(m); return `${mm(m.B)} × ${mm(m.A)} <span class=gris>· ${nc} × ${nf} cristales</span>`; }
  if (esInclinado(v.tipo, m)) return `${mm(m.B)} × ${mm(m.A)} / ${mm(m.A2)} <span class=gris>(alto a la izquierda / a la derecha, arriba inclinado)</span>`;
  if (esCuad(v.tipo, m)) return `descuadrada: abajo ${mm(m.LAB)}, derecho ${mm(m.LDE)}, arriba ${mm(m.LAR)}, izquierdo ${mm(m.LIZ)} <span class=gris>(ángulos ${CUAD_ANG.map(k => mm(m[k]) + "°").join(", ")}: abajo izq., abajo der., arriba der., arriba izq.)</span>`;
  const h = v.hueco;  // hueco fuera de escuadra (16-12-2026)
  return `${mm(m.B + m.B1)} × ${mm(m.A + m.A1)}` + (m.A1 ? ` <span class=gris>(fijo ${mm(m.A1)})</span>` : "") +
    (h ? ` <span class=gris>(hueco fuera de escuadra: ancho ${mm(h.ancho_arriba)} arriba y ${mm(h.ancho_abajo)} abajo, alto ${mm(h.alto_izq)} a la izquierda y ${mm(h.alto_der)} a la derecha; hecho a la menor)</span>` : "");
}

function paraCliente(desc) {
  const interna = /\bA y B\b|^A1$|mitad del ancho|calculad|^marco de\b|^marcos guía|^\d{4}[A-Z]?$/i;
  // el monobloque es solo el marco con las guías: la persiana no va en su precio (23-12-2026)
  return String(desc || "").replace("con monobloque de persiana", "con marco preparado para persiana").replace(/\s*\(([^()]*)\)/g, (todo, dentro) => {
    const quedan = dentro.split(/[;,]/).map(x => x.trim()).filter(x => x && !interna.test(x));
    return quedan.length ? ` (${quedan.join(", ")})` : "";
  }).trim();
}
const sistemaCliente = tipo => `Sistema Alucan, serie ${esc(tipo.serie)}` +
  (tipo.titulo && !/calculad|libro/i.test(tipo.titulo) ? ` (${esc(tipo.titulo)})` : "");
// Las piezas añadidas, una línea cada una (presupuesto y hoja de trabajo)
function textoPiezas(v, taller) {
  if (!v.anexos?.length) return "";
  const m0 = v.medidas;
  return `<div style="margin:4px 0">Pieza 1: ${taller ? esc(v.tipo.codigo) + " · " + esc(v.tipo.descripcion) : esc(paraCliente(v.tipo.descripcion))}, ${mm(m0.B + m0.B1)} × ${mm(m0.A + m0.A1)}${v.sentido ? ", " + esc(v.sentido) : ""}</div>` +
    v.anexos.map((a, i) => `<div style="margin:4px 0">Pieza ${i + 2} (${LADO[a.donde] || ""} de la pieza ${a.junto + 1}): ` + (a.desconocido ? `<b style="color:#c00">${taller ? `MODELO DESCONOCIDO «${esc(a.tipo.codigo)}»` : "por definir, no incluida en el total"}</b>, ${mm(a.medidas.B + a.medidas.B1)} × ${mm(a.medidas.A + a.medidas.A1)}</div>` :
      `${esc(taller ? a.tipo.descripcion : paraCliente(a.tipo.descripcion))}, serie ${esc(a.tipo.serie)}${taller ? ` (${esc(a.tipo.codigo)}${a.tipo.pagina ? ", pág. " + esc(a.tipo.pagina) : ", calculado"})` : ""}, ` +
      `${esInclinado(a.tipo, a.medidas) ? `${mm(a.medidas.B)} × ${mm(a.medidas.A)} / ${mm(a.medidas.A2)} (arriba inclinado)` : `${mm(a.medidas.B + a.medidas.B1)} × ${mm(a.medidas.A + a.medidas.A1)}`}${a.apertura ? ", " + esc(a.apertura).toLowerCase() : ""}${a.sentido ? ", " + esc(a.sentido) : ""}` +
      `${a.cristal_propio ? ", cristal: " + esc(a.cristal?.descripcion || "sin cristal") : ""}</div>`)).join("");
}
function cabecera(titulo) {
  const a = resultado.ajustes;
  return `<div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1f4e79;padding-bottom:6px">` +
    `<div style="display:flex;gap:16px;align-items:flex-end">` +
    (titulo === "PRESUPUESTO"
      ? `<img src="logo_polco_amarillo.png" alt="POLCO" style="height:90px">`
      : `<img src="logo_polco_amarillo.png" alt="" style="height:42px">`) +
    `<div><h2 style="margin:0">${esc(a.empresa)}</h2>` +
    (titulo === "PRESUPUESTO" ? `<div style="font-size:11px;line-height:1.35;color:#444">${DATOS_EMPRESA}</div>` : "") +
    `<div class=gris>${titulo}</div></div></div>` +
    `<div style="text-align:right">Nº <b>${esc(obra.numero)}</b><br>Fecha ${esc(fechaES(obra.fecha))}</div></div>` +
    `<p>Cliente: <b>${esc(titulo === "PRESUPUESTO" ? conTratamiento(obra.cliente?.nombre) : obra.cliente?.nombre)}</b>${obra.cliente?.nif ? " · NIF " + esc(obra.cliente.nif) : ""}` +
    `${obra.cliente?.telefono ? " · Tel. " + esc(obra.cliente.telefono) : ""}` +
    `${obra.cliente?.direccion ? "<br>Obra: " + esc(obra.cliente.direccion) : ""}</p>`;
}
const fechaES = f => f ? f.split("-").reverse().join("/") : "";
// Tratamiento «D/Dª» delante del nombre del cliente (auditoría 18-12-2026, Valentín: fijo, solo al enseñarlo en el
// presupuesto, la factura y el correo; sin desplegable ni campos nuevos). El nombre guardado, la búsqueda y la lista de
// clientes no cambian. No se pone si ya trae tratamiento (D., Dª, Don, Sra.…) ni si es una empresa o una administración.
const TRATADO = /^(d\/d[ªa]|d\.?ª|dña\.?|doña|don|d\.|sr\.?|sra\.?|sres\.?|srta\.?|señor|señora)(\s|$)/i;
const EMPRESA = /(^C\.?\s?B\.?\s|\bS\.?\s?L\.?\s?U?\.?$|\bS\.?\s?A\.?\s?U?\.?$|\bC\.?\s?B\.?$|\bS\.?\s?C\.?\s?P?\.?$|\bS\.?\s?Coop\.?|\bsociedad\b|\bcomunidad\b|\bayuntamiento\b|\bcabildo\b|\bgobierno\b|\bconsejer[ií]a\b|\basociaci[oó]n\b|\bfundaci[oó]n\b|\bconstrucciones\b|\bpromociones\b|\binmobiliaria\b|\bhotel\b|\bcolegio\b|\bparroquia\b)/i;
const conTratamiento = nombre => {
  const n = String(nombre || "").trim();
  return !n || TRATADO.test(n) || EMPRESA.test(n) ? n : "D/Dª " + n;
};
// Marca «PROVISIONAL» (revisión del 16-12-2026, Valentín: «Sí, con marca PROVISIONAL»). Al cliente, solo que no es el
// precio definitivo; en la hoja de trabajo, la lista entera de lo que falta, para no fabricar lo que no está claro.
const yTexto = l => l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l.join("");
function marcaProvisional(taller) {
  const pend = resultado.pendientes || [];
  if (!pend.length) return "";
  return `<div style="border:3px solid #c00;color:#c00;padding:8px 12px;margin:8px 0 12px;border-radius:6px">` +
    `<div style="font-size:22px;font-weight:bold;letter-spacing:2px">PROVISIONAL</div>` +
    (taller ? `<div style="color:#222">No fabricar lo que dependa de esto hasta verificarlo o resolverlo:<ul style="margin:4px 0 0 18px;padding:0">` +
        pend.map(p => `<li>${p.trabajo ? `V${p.trabajo}: ` : ""}${esc(p.texto)}</li>`).join("") + `</ul></div>`
      : `<div style="color:#222">Presupuesto pendiente de confirmar ${yTexto([...new Set(pend.map(p => ({precio: "algunos precios", cristal: "algún cristal", modelo: "algún modelo", barra: "algunas medidas", medida: "algunas medidas", bloqueo: "algunas medidas", apertura: "algunos perfiles", marco: "algunos perfiles", hoja: "algunos perfiles", tipo: "algunas medidas", materiales: "algunos materiales", rodamiento: "algunos herrajes", peso: "el peso de las hojas", limite: "el tamaño o el peso de las hojas", color: "algunos colores", refuerzo: "algunos refuerzos"})[p.clase] || "algunas medidas"))])}. No es el precio definitivo.</div>`) +
    `</div>`;
}
// La hoja de trabajo entera (con «resultado» y «obra»). El móvil del taller usa este mismo código (25-12-2026, taller.py)
function hojaHTML() {
  const vs = resultado.ventanas;
  return cabecera("HOJA DE TRABAJO (taller)") + marcaProvisional(true) +
    vs.map(v => `<div class="bloque partible" data-v="${v.n}"><div class=cabeza-trabajo><h3 style="margin:0 0 6px">V${v.n}. ${esc(v.tipo.codigo)} · ${esc(v.tipo.descripcion)}${(v.anexos || []).map(a => " + " + esc(a.tipo.codigo)).join("")} ` +
      `<span class=gris>× ${v.cantidad}${v.ubicacion ? " · " + esc(v.ubicacion) : ""}</span></h3>` +
      `<div style="display:flex;gap:14px"><div>${dibujoVistas(v.tipo, medidasDib(v), 220, anexosDe(v))}</div><div style="flex:1">` +
      `Serie <b>${esc(v.tipo.serie)}</b> (${esc(v.tipo.titulo)}${v.tipo.pagina ? `, pág. ${esc(v.tipo.pagina)} del despiece` : ""})<br>` +
      (v.tipo.clase === "herrajes" ? `<b>${medidasTexto(v)}</b>` : v.tipo.clase === "cristal" ? `Medidas del cristal: <b>${medidasTexto(v)}</b> mm` :
        `Medidas: <b>${medidasTexto(v)}</b> mm · Color: <b>${esc(v.color)}</b>`) + textoPiezas(v, true) + divisionDoc(v, true) +
      (v.apertura ? ` · Apertura: <b>${esc(v.apertura)}</b>` : "") + (v.sentido ? ` · Sentido: <b>${esc(v.sentido)}</b>` : "") + (v.tapajuntas ? ` · Tapajuntas: <b>${esc(v.tapajuntas.texto)}</b>${v.tapajuntas.taller ? ` (<b>${esc(v.tapajuntas.taller)}</b>)` : ""}` : "") + (v.enmarcado ? ` · Enmarcado: <b>${esc(v.enmarcado.texto)}</b>` : "") + "<br>" +
      // sin «Cristal: sin cristal», «0 m²» ni el aviso en lo que no lleva cristal (simulación de mosquiteras, 06-12-2026)
      (sinCristal(v) ? "" :
      `Cristal${v.anexos?.some(a => a.cristal_propio) ? " de la pieza 1" : ""}${huecosOtros(v) ? " (donde no se dice otra cosa)" : ""}: <b>${esc(v.cristal.descripcion || "sin cristal")}</b>${esc(textoReticula(v))}<br>` +
      (v.bloqueado?.length ? `Medidas del cristal: <b style="color:#c00">BLOQUEADAS, no pedir</b>` : v.cristales.length ? "Medidas del cristal (ancho × alto, con holgura): " + v.cristales.map(p =>
        `<b>${p.uds * v.cantidad} uds de ${siNoCabe(p, `${mm(p.ancho)} × ${altoCristal(p)}`)}</b>${p.estado === "no cabe" ? ` <b style="color:#c00">NO PEDIR</b>` : p.estado ? " (por confirmar)" : ""}${p.alto2 ? " (inclinado)" : ""}${p.lados ? " (descuadrado: " + lados4(p).replace(/<[^>]+>/g, "").replace(/^descuadrado: /, "") + ")" : ""}${p.donde && p.donde !== "hojas" ? " (" + esc(p.donde) + ")" : ""}${p.sitio ? " (" + esc(p.sitio) + ")" : ""}${p.sitio && p.cristal_propio ? " <b>" + esc(p.cristal || "sin relleno") + "</b>" : ""}`).join(" + ") +
        ` <span class=gris>(con la holgura${holguraCristal(v)}) · ${m2t(v.m2)} m² por unidad</span>` : `${m2t(v.m2)} m²`) +
      v.notas_cristal.map(n => `<div class=aviso>${esc(n)}</div>`).join("")) +
      avisosFuertes(v).map(a => `<div class="aviso error">⚠️ ${esc(a)}</div>`).join("") +
      (v.limites?.validado ? `<div class=aviso>Validación técnica del tamaño y el peso de la hoja: <b>${esc(v.limites.quien)}</b></div>` : "") +
      `</div></div></div>${avisoVerificar(v)}${tablaCortes(v)}${tablaCristales(v)}${tablaHerrajes(v, false)}</div>`).join("") + cajaDesconocidos(true) +
    (resultado.lineas.length ? `<div class=bloque><h3 style="margin:0 0 6px">Otros conceptos</h3>` +
      resultado.lineas.map(l => `<div>• ${esc(l.descripcion)}${l.cantidad !== 1 ? ` <span class=gris>× ${String(l.cantidad).replace(".", ",")}</span>` : ""}</div>`).join("") + `</div>` : "") +
    `<div class="bloque corte-opt" style="page-break-before:always"><h3 style="margin:0">Corte optimizado</h3>` +
    // la hoja del corte se separa de la primera: lleva su propia marca (23-12-2026)
    ((resultado.pendientes || []).length ? `<div style="border:3px solid #c00;color:#c00;padding:4px 12px;margin:6px 0;border-radius:6px"><b style="letter-spacing:2px">PROVISIONAL</b> <span style="color:#222">No cortar lo que dependa de la lista de pendientes de la primera página.</span></div>` : "") +
    vs.filter(v => v.verificar?.estado && !v.verificar.estado.vale).map(v =>
      `<div class="aviso error">⚠️ <b>V${v.n}</b> tiene otras medidas buenas (están en su aviso). Este reparto de barras es el de <b>antes</b>.</div>`).join("") +
    (resultado.barras_enteras?.lineas.length ? `<p><b>Se cobran en barras enteras:</b> ` + resultado.barras_enteras.lineas.map(l =>
      `${esc(l.perfil)} ${esc(l.color)} (${l.barras} × ${mm(l.largo)} mm)`).join(", ") +
      (resultado.barras_enteras.provisional ? ` <b style="color:#c00">(provisional: hay piezas que no caben en la barra)</b>` : "") + `</p>` : "") +
    `<p class=gris>Disco ${resultado.ajustes.corte_disco} mm, despunte ${resultado.ajustes.despunte} mm por barra. Entre paréntesis, la ventana. ` +
    `<span class=leyenda-corte><i style="width:46px;background:#6fa3d6;clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,14px 100%)"></i>corte a 45°</span><span class=leyenda-corte><i></i>corte a 90°</span> ` +
    `Las piezas a 45° van con los ingletes enfrentados: comparten el corte. Los cortes especiales (55,3°, 20,6°…) son lo que se gira ` +
    `la tronzadora desde el corte recto (90° en la hoja = recto) y no comparten corte. El desperdicio cuenta solo lo que se tira (disco, despunte, ` +
    `triángulos de los ingletes sueltos y sobras demasiado cortas); los retales aprovechables no cuentan.</p>` +
    (resultado.optimizado.some(g => g.barras.some(b => b.piezas.some(p => p.esquinas))) ? `<p class=gris><b>Ventanas torcidas:</b> debajo de cada corte, primero ` +
      `<b style="color:${COLOR_ESQ}">esq.</b> = ángulo de la esquina, medido por dentro, y debajo <b style="color:${COLOR_GIRO}">tronz.</b> = lo que se gira la tronzadora desde el corte recto.</p>` : "") +
    resultado.optimizado.map(g => `<div style="margin:10px 0;page-break-inside:avoid"><b>${esc(g.perfil)}</b> ${esc(g.nombre)} · ${esc(g.color)} · ` +
      `${g.barras.length} barra${g.barras.length > 1 ? "s" : ""} de ${mm(g.largo)} mm · desperdicio ${mm(g.desperdicio_pct)} %` +
      (g.sin_confirmar ? `<div class=gris>Largo de barra sin confirmar: se cuentan ${mm(g.largo)} mm. Medir la barra antes de cortar.</div>` : "") +
      g.avisos.map(a => `<div class="aviso error">${esc(a)}</div>`).join("") +
      (g.pendientes?.length ? `<div class="aviso error"><b>Pendientes (fuera del corte):</b> ` +
        g.pendientes.map(p => `${mm(p.medida)} (${esc(p.ref)})`).join(", ") + `</div>` : "") +
      g.barras.map((b, i) => barraSVG(b, g, i) +
        `<div class=gris>Barra ${i + 1}: ${b.piezas.some(p => p.esquinas) ? piezasBarra(b) :
          b.piezas.map(p => mm(p.medida) + (p.angulo && p.angulo !== "90°" ? " ⟋" + angBarra(p) : "")).join(" + ")}` +
        `${b.compartidos ? `${b.piezas.some(p => p.esquinas) ? "" : " · "}${b.compartidos} corte${b.compartidos > 1 ? "s" : ""} a 45° compartido${b.compartidos > 1 ? "s" : ""} (ahorra${b.compartidos > 1 ? "n" : ""} ${mm(b.ahorro)} mm)` : ""}` +
        `${b.piezas.some(p => p.esquinas) && !b.compartidos ? "" : " · "}sobra ${mm(b.sobra)} mm${b.aprovechable ? " (retal aprovechable)" : ""}</div>`).join("") +
      `</div>`).join("") + "</div>" +
    `<p class=gris>Fórmulas de corte del PDF «Despieces Series Alucan» (salvo lo que el libro no trae: precercos, techos, barandillas…, calculado por el programa). Ángulos de corte orientativos.</p>`;
}

// Pieza en la barra del corte optimizado (15-12-2026, Valentín: tapajuntas laterales a 45° arriba y recto abajo,
// ingletes enfrentados que comparten el corte). Una sí y otra no con la cara larga arriba; el triángulo de cada 45° mide
// lo que el ancho del perfil en la barra, y la que comparte corte se monta sobre la de antes ese mismo ancho.
// Ángulos de la pieza en el orden en que va en la barra (izquierda/derecha): si va dada la vuelta, al revés (caso 6)
const angBarra = p => p.al_reves && String(p.angulo || "").includes("/") ? p.angulo.split("/").reverse().join("/") : (p.angulo || "90°");
// Dibujo de una barra (27-12-2026, Valentín: «quiero que los cortes a 45º se vean más inclinados, a 45º»). Antes el triángulo
// iba a la escala del largo de la barra (unos 40 mm de 6000) y el corte salía casi recto, y en el móvil recto del todo.
// Ahora cada corte lleva su ángulo de verdad y el SVG se encoge entero, sin deformarlo. Las piezas van a escala por su
// línea del medio; las muy cortas se ensanchan lo justo para leer el número. Solo dibujo: no cambia medidas ni reparto.
const COLOR_ESQ = "#8a4b08", COLOR_GIRO = "#1f4e79";
// Las piezas de la barra una a una, con sus dos puntas en el orden en que van (izquierda y derecha de la barra)
const piezasBarra = b => b.piezas.map(p => `<div style="margin-left:14px"><b>${mm(p.medida)}</b>${p.ref ? ` (${esc(p.ref)})` : ""} · ` +
  (p.esquinas ? puntasCorte(p).map(q => esc(textoPunta(q))).join(" &nbsp;|&nbsp; ") : p.angulo && p.angulo !== "90°" ? "⟋" + angBarra(p) : "recto") + `</div>`).join("");
function barraSVG(b, g, n) {
  const H = 30, base = anchoBarra(), ancho = (t, px) => String(t).length * px * 0.58;
  const ps = b.piezas.map((p, j) => {
    const [izq, der] = [p.izq, p.der].map(x => x ?? (p.angulo === "45°" ? 45 : 90));
    // 90 = recto, 45 = inglete y los especiales (55,3, 20,6…) con su inclinación (revisión del 16-12-2026, caso 6)
    const tg = x => x === 90 ? 0 : Math.min(2, Math.tan(x * Math.PI / 180)), ti = tg(izq), td = tg(der);
    const num = mm(p.medida), ref = String(p.ref || "");
    const puntas = puntasCorte(p), corto = q => [q.esquina == null ? "" : mm(q.esquina) + "°", q.giro === "90°" ? "recto" : q.giro];
    const rot = puntas && puntas.map(corto), anchoRot = rot ? rot.reduce((s, r) => s + Math.max(...r.map(t => ancho(t, 10))), 14) : 0;
    return {p, ti, td, num, ref, rot, s: j % 2 ? -1 : 1,  // una sí y otra no con la cara larga arriba
      medio: p.medida - (g.ancho_inglete || 0) * (ti + td) / 2,
      min: Math.max(ancho(num, 11) + 6, ancho(ref, 9) + 12 * (ti + td) + 4, H / 2 * (ti + td) + 5, anchoRot)};
  });
  const hueco = j => {  // entre la pieza j y la de antes, en la línea del medio
    const a = ps[j - 1], c = ps[j];
    if (c.p.comparte) return 3;
    return Math.abs(a.s * a.td + c.s * c.ti) * H / 2 + (a.td && c.ti ? 8 : 3);
  };
  const huecos = ps.map((_, j) => j ? hueco(j) : ps[0].ti * H / 2), fin = ps.length ? ps[ps.length - 1].td * H / 2 + 3 : 0;
  const texto = b.sobra >= 150 ? "sobra " + mm(b.sobra) : "", minSobra = texto ? ancho(texto, 11) + 8 : 0;
  const total = e => ps.reduce((t, x, j) => t + huecos[j] + Math.max(x.min, x.medio * e), fin) + minSobra;  // la sobra ocupa lo que quede
  let e = base / g.largo;  // puntos por mm; si no cabe todo, se encoge hasta el 60 % y, si aun así no cabe, la barra se alarga
  if (total(e) > base) {
    let lo = 0.6 * e, hi = e;
    for (let k = 0; k < 25; k++) { const m = (lo + hi) / 2; if (total(m) > base) hi = m; else lo = m; }
    e = lo;
  }
  const W = Math.max(base, Math.ceil(total(e))), r = x => +x.toFixed(1);
  let x = 0;
  // debajo de cada punta: la esquina y el giro; con «esq.» y «tronz.» delante si caben en toda la barra
  const conRot = ps.some(q => q.rot), HT = H + (conRot ? 25 : 0);
  const conNombre = q => q.rot.map(([e, t]) => [e && "esq. " + e, t === "recto" ? t : "tronz. " + t]);
  const caben = ps.every(q => !q.rot || conNombre(q).reduce((s, r) => s + Math.max(...r.map(t => ancho(t, 10))), 14) <= Math.max(q.min, q.medio * e));
  const rotulos = (q, x0, x1) => {
    if (!q.rot) return "";
    return (caben ? conNombre(q) : q.rot).map((r, k) => r.map((t, f) => t && `<text x="${r1(k ? x1 - 3 : x0 + 3)}" y="${H + 11 + 11 * f}" font-size="10" ` +
      `text-anchor="${k ? "end" : "start"}" fill="${f ? COLOR_GIRO : COLOR_ESQ}">${esc(t)}</text>`).join("")).join("");
  }, r1 = v => +v.toFixed(1);
  const piezas = ps.map((q, j) => {
    const x0 = x + huecos[j], w = Math.max(q.min, q.medio * e), x1 = x0 + w, i = q.s * q.ti * H / 2, d = q.s * q.td * H / 2, cx = r((x0 + x1) / 2);
    x = x1;
    const letra = (t, y, px) => `<text x="${cx}" y="${y}" font-size="${px}">${esc(t)}</text>`, junto = `${q.num} (${q.ref})`;
    return `<g><title>${q.num} mm · ${q.p.esquinas ? puntasCorte(q.p).map(z => esc(textoPunta(z))).join(" | ") : "corte a " + esc(angBarra(q.p))}${q.p.comparte ? " · comparte el corte a 45° con la de antes" : ""} · ${esc(q.ref)}</title>` +
      `<polygon points="${r(x0 - i)},0 ${r(x1 + d)},0 ${r(x1 - d)},${H} ${r(x0 + i)},${H}" fill="${q.ti || q.td ? "#6fa3d6" : "#8db6de"}"/>` +
      // el número en una línea si cabe; si no, el número en el lado largo y la ventana en el corto
      (!q.ref ? letra(q.num, 19, 11) : ancho(junto, 11) + 5 * (q.ti + q.td) + 4 <= w ? letra(junto, 19, 11)
        : q.s > 0 || !(q.ti || q.td) ? letra(q.num, 13, 11) + letra(q.ref, 25, 9) : letra(q.ref, 11, 9) + letra(q.num, 24, 11)) + rotulos(q, x0, x1) + `</g>`;
  }).join("");
  const xs = r(x + fin), ws = r(Math.max(0, W - x - fin));
  let rayas = "";
  for (let k = -H; k < ws; k += 11) rayas += `M${k} ${H}l${H} ${-H}`;
  return `<div style="overflow-x:auto;margin:4px 0 2px"><svg viewBox="-1 -1 ${W + 2} ${HT + 2}" role="img" aria-label="Barra ${n + 1}" ` +
    `style="display:block;width:100%;height:auto${barraDesliza ? `;min-width:${W}px` : ""}" text-anchor="middle" fill="#0f2c47">` +
    `<rect x="-0.5" y="-0.5" width="${W + 1}" height="${H + 1}" rx="3" fill="#f6f7f9" stroke="#c7d2de"/>${piezas}` +
    (b.sobra > 0 && ws > 0 ? `<svg x="${xs}" y="0" width="${ws}" height="${H}"><path d="${rayas}" stroke="#e2e6ea" stroke-width="4"/></svg>` +
      (texto ? `<text x="${r(xs + ws / 2)}" y="19" font-size="11" fill="#555">${texto}</text>` : "") : "") +
    `</svg></div>` + (barraDesliza && W > base ? `<div class=gris>↔ Desliza la barra para verla entera.</div>` : "");
}

return (p, enPapel = false) => {
  resultado = p.resultado; obra = p.obra; papel = enPapel; barraDesliza = !enPapel;
  resultado.ventanas.forEach(v => v.accesorios.forEach(a => { a.total_cantidad = a.cuantos; }));
  return hojaHTML();
};
})();
