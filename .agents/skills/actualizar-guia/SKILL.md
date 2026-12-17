---
name: actualizar-guia
description: >-
  Actualiza y publica la programación deportiva de los próximos 5 días en eventos.json
  para Guía Deportiva TV (DAZN Premium España, Movistar Plus+ OTT libre y MEGOGO Megopack Ucrania).
  Activar cuando el usuario pida actualizar la guía, buscar partidos de esta semana o renovar eventos.json.
---

# Actualizar Guía Deportiva (`eventos.json`)

Este flujo busca la programación real confirmada de los próximos **5 días completos**, verifica los derechos exactos de las 3 suscripciones del usuario, valida el resultado y publica automáticamente los cambios en `main` para actualizar GitHub Pages.

## Paso 1: Calcular la ventana exacta de 5 días (`Europe/Madrid`)

1. Toma la fecha actual en hora peninsular española (`Europe/Madrid`).
2. Define el rango obligatorio:
   - **Inicio:** hoy a las `00:00` (`YYYY-MM-DDT00:00:00+01:00` o `+02:00` según CET/CEST).
   - **Fin:** dentro de 4 días (`hoy + 4`) a las `23:59`.
3. **No omitas ningún evento del día de hoy**, aunque ya haya terminado o esté en directo (la app necesita los finalizados de hoy y los que están en curso).

## Paso 2: Revisar el catálogo en `js/competitions.js`

Lee [`js/competitions.js`](../../../js/competitions.js) para verificar los IDs válidos de deportes, plataformas y las 27 competiciones:

- **Fútbol (`futbol`):** `laliga-ea-sports`, `laliga-hypermotion`, `futbol-copa-del-rey`, `supercopa-espana`, `premier-league`, `fa-cup`, `carabao-cup`, `serie-a`, `ligue-1`, `bundesliga`, `champions-league`, `europa-league`, `conference-league`, `nations-league`, `eurocopa`, `mundial`.
- **Baloncesto (`baloncesto`):** `liga-endesa`, `baloncesto-copa-del-rey`, `euroliga`, `nba`, `eurobasket`.
- **Tenis (`tenis`):** `grand-slams`, `atp-masters-1000`, `atp-500`, `atp-250`.
- **Motor (`motor`):** `formula-1`, `motogp`.

## Paso 3: Buscar programación real y derechos vigentes

Lanza búsquedas web en paralelo cubriendo todas las competiciones activas en esos 5 días y verifica **ambas** cosas (horario oficial y canal/plataforma):

1. **DAZN Premium España (`dazn`):**
   - Fútbol: los 5 partidos asignados de LaLiga EA Sports, LaLiga Hypermotion completa, Premier League, Serie A y Bundesliga.
   - Baloncesto: Liga Endesa (ACB) completa, Copa del Rey ACB y partidos NBA emitidos en DAZN España.
   - Motor: todas las sesiones relevantes de Fórmula 1 y MotoGP (clasificación, sprint y carrera).
2. **Movistar Plus+ OTT libre (`movistar`):**
   - **Solo** lo incluido en la suscripción OTT abierta (diales *Movistar Plus+*, *#Vamos*, *M+ Deportes*, *LaLiga TV Hypermotion* y eventos OTT equivalentes): partido destacado por jornada de LaLiga EA Sports (Dial 7), LaLiga Hypermotion completa, partidos destacados de Copa del Rey/Supercopa, mejor partido de Champions/Europa League, partidos seleccionados de Liga Endesa, Euroliga y tenis (Grand Slams / ATP Masters 1000 / 500 / 250) cuando formen parte de la parrilla OTT.
   - **Prohibido** incluir encuentros exclusivos de paquetes convergentes de fibra (p. ej. multis cerrados de *M+ LaLiga* o *M+ Liga de Campeones* no incluidos en OTT).
3. **MEGOGO Megopack Ucrania (`megogo`):**
   - LaLiga EA Sports, Serie A, Ligue 1 y competiciones UEFA (Champions League, Europa League, Conference League) emitidas en los canales *MEGOGO Futbol*.
   - **Traduce siempre al español** nombres de equipos, rondas y canales (nunca dejes texto en cirílico).
4. **Verificación anti-errores horarios:**
   - Contrasta siempre las zonas horarias originales: Reino Unido (`GMT`/`BST`, +1h a España), Ucrania (`EET`/`EEST`, -1h a España), EE. UU. (`ET`/`PT`) o sedes internacionales.
   - Convierte todos los `fechaHora` al horario de **Madrid (`Europe/Madrid`)** (`+01:00` CET en invierno, `+02:00` CEST en verano).

## Paso 4: Construir `eventos.json`

Edita [`eventos.json`](../../../eventos.json) manteniendo intacta su estructura:

```json
{
  "actualizado": "YYYY-MM-DDTHH:mm:00+01:00",
  "eventos": [
    {
      "id": "YYYY-MM-DD-comp-local-visitante",
      "deporte": "futbol",
      "competicion": "laliga-ea-sports",
      "jornada": "Jornada 17",
      "titulo": "Equipo Local vs Equipo Visitante",
      "participantes": ["Equipo Local", "Equipo Visitante"],
      "fechaHora": "YYYY-MM-DDTHH:mm:00+01:00",
      "duracionMin": 120,
      "emisiones": [
        { "plataforma": "dazn", "canal": "DAZN LaLiga" },
        { "plataforma": "megogo", "canal": "MEGOGO Futbol 1" }
      ]
    }
  ]
}
```

Reglas de composición:
- Actualiza `"actualizado"` con la fecha y hora peninsular del momento.
- Usa un `id` único y legible por evento.
- Ajusta `duracionMin` si es necesario (p. ej. `90` para clasificación/sprint de F1/MotoGP, `150` NBA, `180`-`210` tenis).
- **Agrupa en una sola entrada** los partidos emitidos en varias de tus plataformas y ordena `emisiones` poniendo primero `dazn` / `movistar` y después `megogo`.
- Ordena el array `eventos` cronológicamente por `fechaHora`.

## Paso 5: Validar antes de publicar

Ejecuta el script de validación incluido en la skill:

```powershell
node .agents/skills/actualizar-guia/scripts/validate-eventos.js
```

El script comprueba sintaxis JSON, IDs únicos, deportes/competiciones válidas según `js/competitions.js`, fechas ISO válidas, prioridad de plataformas (`dazn`/`movistar` antes que `megogo`), ausencia de cirílico, orden cronológico y muestra el resumen de eventos por día en `Europe/Madrid`. Corrige cualquier error antes de continuar.

## Paso 6: Publicación automática en GitHub Pages

Una vez validado sin errores, sube únicamente `eventos.json` (o los archivos modificados si hubiera alguno más) a la rama `main`:

```powershell
git add eventos.json
git commit -m "Actualizar programación deportiva (YYYY-MM-DD a YYYY-MM-DD)"
git push origin main
```

*(Nota en Windows: si `git` no figura en el `PATH` de la sesión actual, invoca `& "C:\Program Files\Git\cmd\git.exe"`).*
