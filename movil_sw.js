const CACHE = "medidas-polco-31";
const ARCHIVOS = ["movil.html", "movil_datos.json", "movil_dibujo.js", "movil_hoja.js", "movil_html2canvas.js", "movil_manifest.json", "logo_polco_amarillo.png",
                  "icono_polco_180.png", "icono_polco_512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  // primero la red (para tener lo último); sin internet, lo guardado
  e.respondWith(fetch(e.request).then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));
});
