# Logos locales opcionales por competición

Por defecto la guía muestra un badge limpio con las siglas y el color oficial de cada competición, sin depender de URLs externas que puedan romperse ni generar peticiones 404.

Si quieres mostrar el logotipo real de alguna competición desde tu propio repositorio:

1. Copia el archivo de imagen (`.svg` o `.png`, recomendado cuadrado o apaisado limpio) dentro de esta carpeta `logos/`, por ejemplo `logos/laliga.svg` o `logos/f1.png`.
2. Registra el nombre del archivo en `logos/logos.json` usando el **ID de competición** como clave:

```json
{
  "laliga-ea-sports": "laliga.svg",
  "premier-league": "premier.png",
  "formula-1": "f1.svg"
}
```

3. También puedes especificar un logo puntual en un evento concreto dentro de `eventos.json` añadiendo `"logo": "mi-archivo.png"`.

Si una imagen no se puede cargar, la aplicación vuelve automáticamente al badge con siglas.

## IDs de competición disponibles

| Deporte | Competición | ID (`competicion`) | Siglas | Color |
| :--- | :--- | :--- | :--- | :--- |
| Fútbol | LaLiga EA Sports | `laliga-ea-sports` | `LL` | `#FF4B44` |
| Fútbol | LaLiga Hypermotion | `laliga-hypermotion` | `LL2` | `#FF7A3D` |
| Fútbol | Copa del Rey (Fútbol) | `futbol-copa-del-rey` | `CDR` | `#C8102E` |
| Fútbol | Supercopa de España | `supercopa-espana` | `SCE` | `#D4AF37` |
| Fútbol | Premier League | `premier-league` | `PL` | `#8B3DFF` |
| Fútbol | FA Cup | `fa-cup` | `FAC` | `#E31B23` |
| Fútbol | Carabao Cup | `carabao-cup` | `EFL` | `#00A859` |
| Fútbol | Serie A | `serie-a` | `SA` | `#008FD7` |
| Fútbol | Ligue 1 | `ligue-1` | `L1` | `#0066FF` |
| Fútbol | Bundesliga | `bundesliga` | `BL` | `#D20515` |
| Fútbol | Champions League | `champions-league` | `UCL` | `#2B6CFF` |
| Fútbol | Europa League | `europa-league` | `UEL` | `#F37021` |
| Fútbol | Conference League | `conference-league` | `UECL` | `#00BE14` |
| Fútbol | Nations League | `nations-league` | `UNL` | `#00B4D8` |
| Fútbol | Eurocopa | `eurocopa` | `EURO` | `#1D4ED8` |
| Fútbol | Mundial | `mundial` | `WC` | `#EAB308` |
| Baloncesto | Liga Endesa | `liga-endesa` | `ACB` | `#FF6B00` |
| Baloncesto | Copa del Rey (Baloncesto) | `baloncesto-copa-del-rey` | `CDR` | `#F59E0B` |
| Baloncesto | Euroliga | `euroliga` | `EL` | `#F26522` |
| Baloncesto | NBA | `nba` | `NBA` | `#C8102E` |
| Baloncesto | Eurobasket | `eurobasket` | `EB` | `#3B82F6` |
| Tenis | Grand Slams | `grand-slams` | `GS` | `#10B981` |
| Tenis | ATP Masters 1000 | `atp-masters-1000` | `1000` | `#2563EB` |
| Tenis | ATP 500 | `atp-500` | `500` | `#0EA5E9` |
| Tenis | ATP 250 | `atp-250` | `250` | `#38BDF8` |
| Motor | Fórmula 1 | `formula-1` | `F1` | `#E10600` |
| Motor | MotoGP | `motogp` | `MGP` | `#DC0032` |
