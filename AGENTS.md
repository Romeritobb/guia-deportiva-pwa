# Reglas permanentes del proyecto — Guía Deportiva TV PWA

Estas reglas aplican siempre que trabajes dentro de este repositorio, especialmente al actualizar la programación en `eventos.json` o modificar la PWA.

## 1. Criterios obligatorios de actualización de programación (`eventos.json`)

1. **Rango de 5 días completos (`Europe/Madrid`):**
   - Busca **SIEMPRE** todos los partidos y sesiones confirmadas en un rango de **5 días completos**: desde **hoy a las 00:00** hasta **dentro de 4 días a las 23:59** en hora peninsular española.
   - Incluye **TODOS** los eventos del día de hoy sin omitir ninguno (ni los ya finalizados ni los que están en directo), manteniendo el orden cronológico completo.
2. **Cobertura exclusiva de las 3 suscripciones y 27 competiciones:**
   - Cubre todas las competiciones configuradas en `js/competitions.js` que tengan actividad en esos 5 días, **únicamente** para estas 3 suscripciones:
     - `dazn`: **DAZN Premium España**
     - `movistar`: **Movistar Plus+ OTT libre** (tarifa abierta; **nunca** incluir partidos o canales exclusivos de fibra como multis de *M+ LaLiga* o *M+ Liga de Campeones* fuera de la oferta OTT)
     - `megogo`: **MEGOGO Megopack Ucrania**
   - Usa los IDs exactos de `js/competitions.js` (distinguiendo siempre `futbol-copa-del-rey` de `baloncesto-copa-del-rey`).
3. **Formato, traducción y horarios:**
   - Verifica y convierte todos los horarios a **hora peninsular española (`Europe/Madrid`)** en formato ISO 8601 (`+01:00` en invierno CET / `+02:00` en verano CEST).
   - **Traduce al español** cualquier texto o título procedente de MEGOGO (sin caracteres cirílicos; usa nombres de canal limpios como `MEGOGO Futbol 1`).
   - **Agrupa plataformas duplicadas** en un único evento dentro de `emisiones`, priorizando siempre las plataformas españolas sin VPN (`dazn`, `movistar`) antes que `megogo`.
   - Mantén intacta la estructura JSON de `eventos.json` (`actualizado` + array `eventos` ordenado cronológicamente).
4. **Validación y publicación automática:**
   - Tras actualizar `eventos.json`, valida sintaxis y reglas ejecutando:
     `node .agents/skills/actualizar-guia/scripts/validate-eventos.js`
   - Si pasa sin errores, ejecuta automáticamente `git add eventos.json`, `git commit` y `git push origin main` para actualizar GitHub Pages.

## 2. Invariantes técnicas de la PWA

- **Sin paso de build:** mantén HTML, CSS y JavaScript puro con rutas relativas (`./`) para compatibilidad con subcarpetas de GitHub Pages (`https://romeritobb.github.io/guia-deportiva-pwa/`).
- **Zona horaria fija:** cualquier cálculo de fechas, días y horas en `js/app.js` debe usar `Intl.DateTimeFormat` con `timeZone: 'Europe/Madrid'`, nunca la zona horaria local del navegador.
- **Logos locales:** no añadas URLs externas de logotipos; los iconos opcionales se registran localmente en `logos/logos.json`.
