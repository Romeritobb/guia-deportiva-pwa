# Guía Deportiva TV — PWA Personalizada

Aplicación web progresiva (**PWA**) sin paso de compilación (HTML + CSS + JS puro) diseñada para consultar de un vistazo los eventos deportivos emitidos exclusivamente en tus tres suscripciones:

1. **DAZN Premium España**
2. **Movistar Plus+ OTT** (tarifa abierta, no paquetes exclusivos de fibra)
3. **MEGOGO (plan Megopack) Ucrania** — con etiqueta visual destacada **`VPN Ucrania`**

## Características principales

- **Datos desacoplados en [`eventos.json`](eventos.json):** edita o amplía la parrilla sin tocar el diseño ni el código.
- **Conversión automática a hora peninsular española (`Europe/Madrid` / CET-CEST):** puedes escribir `fechaHora` con cualquier zona horaria ISO (`+01:00`, `+02:00` de Ucrania, `Z` de Reino Unido, etc.) y la app lo mostrará siempre en hora de Madrid, incluso si tienes conectada la VPN de Ucrania.
- **Tarjetas únicas multiplataforma:** si un evento se emite a la vez en España y en MEGOGO, aparece en una única tarjeta priorizando las opciones sin VPN.
- **Identidad visual por competición:** barra lateral con el color oficial de cada competición + badge con siglas (y soporte opcional para logotipos locales en [`logos/`](logos/README.md)).
- **Estado en directo y finalizados:** indicador pulsante **`En directo`** en cada partido y contador en tiempo real en la cabecera. Los eventos finalizados del día permanecen en orden cronológico atenuados visualmente.
- **Filtros rápidos y buscador:** por día (`Hoy`, `Mañana`, `Fin de semana`, `Todos`), deporte, competición, plataforma, **`En directo`**, **`Mi agenda`** (favoritos guardados en el dispositivo) y buscador instantáneo por equipo, piloto, jugador o canal.
- **Instalable y offline:** Service Worker con estrategia *Network-First* para `eventos.json` y caché del shell para funcionar sin conexión, más botón de actualización manual.

> **Nota sobre la programación precargada:** `eventos.json` viene cargado con partidos reales verificados del **17 al 21 de diciembre de 2026** (además del *NBA Christmas Day* del 25 de diciembre). En estas fechas concretas no hay torneos ATP ni Grandes Premios de Fórmula 1/MotoGP en curso (pretemporada / descanso invernal), ni jornada de Ligue 1 (parón invernal), aunque todas estas competiciones están configuradas con sus colores, siglas y filtros listos para cuando añadas sus eventos.

## Estructura del proyecto

```text
guia-deportiva-pwa/
├── index.html
├── eventos.json
├── manifest.webmanifest
├── sw.js
├── README.md
├── css/
│   └── styles.css
├── js/
│   ├── competitions.js
│   └── app.js
├── icons/
│   ├── icon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   └── icon-maskable-512.png
└── logos/
    ├── logos.json
    └── README.md
```

## Cómo actualizar `eventos.json`

Cada entrada dentro de `"eventos"` sigue esta estructura:

```json
{
  "id": "2026-12-20-ll-dep-rma",
  "deporte": "futbol",
  "competicion": "laliga-ea-sports",
  "jornada": "Jornada 17",
  "titulo": "RC Deportivo de La Coruña vs Real Madrid",
  "participantes": ["RC Deportivo de La Coruña", "Real Madrid"],
  "fechaHora": "2026-12-20T21:00:00+01:00",
  "duracionMin": 120,
  "notas": "Opcional: comentario breve",
  "emisiones": [
    { "plataforma": "dazn", "canal": "DAZN LaLiga" },
    { "plataforma": "megogo", "canal": "MEGOGO Futbol 1" }
  ]
}
```

- `id`: identificador único (se usa también para guardar tus favoritos en `Mi agenda`).
- `deporte`: `futbol`, `baloncesto`, `tenis` o `motor`.
- `competicion`: uno de los 27 IDs definidos en [`js/competitions.js`](js/competitions.js) y listados en [`logos/README.md`](logos/README.md) (nota: `futbol-copa-del-rey` y `baloncesto-copa-del-rey` están separados).
- `fechaHora`: fecha y hora en formato ISO 8601 con offset (`+01:00`, `+02:00`, `Z`, etc.).
- `duracionMin` *(opcional)*: duración en minutos para calcular el estado `En directo`. Si se omite, se usa la duración por defecto de la competición/deporte.
- `emisiones`: lista de objetos con `plataforma` (`dazn`, `movistar` o `megogo`) y `canal` *(opcional)*.

## Cómo probarla en local

Las PWAs y `fetch('./eventos.json')` requieren servirse por HTTP/HTTPS (no abrir `index.html` con doble clic como `file://`). Desde la carpeta del proyecto:

```powershell
python -m http.server 8080
```

Después abre `http://localhost:8080` en tu navegador.

## Cómo publicarla e instalarla como PWA en móvil y escritorio

Para instalarla en Android, iOS o escritorio necesita servirse por **HTTPS**:

1. **GitHub Pages (gratis):** sube esta carpeta a un repositorio de GitHub y activa *Settings → Pages → Deploy from a branch* (`main` / raíz). Todas las rutas son relativas (`./`), así que funciona directamente incluso bajo `https://tu-usuario.github.io/tu-repo/`.
2. **Netlify / Cloudflare Pages:** arrastra la carpeta del proyecto en su panel web y obtendrás una URL HTTPS al instante.
3. En **Android/Chrome** o **Escritorio (Chrome/Edge)** pulsa el botón **Instalar** de la cabecera o *Añadir a pantalla de inicio* desde el menú del navegador. En **iOS (Safari)** pulsa *Compartir → Añadir a pantalla de inicio*.
