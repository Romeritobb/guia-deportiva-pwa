/**
 * Catálogo central de deportes, plataformas y competiciones.
 * Fuente única de verdad para colores oficiales, siglas, prioridades y duraciones.
 */
(function (global) {
  'use strict';

  const SPORTS = {
    futbol: {
      id: 'futbol',
      nombre: 'Fútbol',
      icono: '⚽',
      duracionDefaultMin: 120
    },
    baloncesto: {
      id: 'baloncesto',
      nombre: 'Baloncesto',
      icono: '🏀',
      duracionDefaultMin: 135
    },
    tenis: {
      id: 'tenis',
      nombre: 'Tenis',
      icono: '🎾',
      duracionDefaultMin: 180
    },
    motor: {
      id: 'motor',
      nombre: 'Motor',
      icono: '🏁',
      duracionDefaultMin: 120
    }
  };

  const PLATFORMS = {
    dazn: {
      id: 'dazn',
      nombre: 'DAZN Premium España',
      nombreCorto: 'DAZN',
      requiereVpn: false,
      prioridad: 1,
      accent: '#F59E0B'
    },
    movistar: {
      id: 'movistar',
      nombre: 'Movistar Plus+ OTT',
      nombreCorto: 'Movistar+',
      requiereVpn: false,
      prioridad: 2,
      accent: '#00A9E0'
    },
    megogo: {
      id: 'megogo',
      nombre: 'MEGOGO Megopack (UA)',
      nombreCorto: 'MEGOGO',
      requiereVpn: true,
      vpnLabel: 'VPN Ucrania',
      prioridad: 3,
      accent: '#22C55E'
    }
  };

  const COMPETITIONS = {
    // Fútbol (16)
    'laliga-ea-sports': {
      id: 'laliga-ea-sports',
      nombre: 'LaLiga EA Sports',
      deporte: 'futbol',
      siglas: 'LL',
      color: '#FF4B44',
      duracionDefaultMin: 120
    },
    'laliga-hypermotion': {
      id: 'laliga-hypermotion',
      nombre: 'LaLiga Hypermotion',
      deporte: 'futbol',
      siglas: 'LL2',
      color: '#FF7A3D',
      duracionDefaultMin: 120
    },
    'futbol-copa-del-rey': {
      id: 'futbol-copa-del-rey',
      nombre: 'Copa del Rey',
      deporte: 'futbol',
      siglas: 'CDR',
      color: '#C8102E',
      duracionDefaultMin: 125
    },
    'supercopa-espana': {
      id: 'supercopa-espana',
      nombre: 'Supercopa de España',
      deporte: 'futbol',
      siglas: 'SCE',
      color: '#D4AF37',
      duracionDefaultMin: 125
    },
    'premier-league': {
      id: 'premier-league',
      nombre: 'Premier League',
      deporte: 'futbol',
      siglas: 'PL',
      color: '#8B3DFF',
      duracionDefaultMin: 120
    },
    'fa-cup': {
      id: 'fa-cup',
      nombre: 'FA Cup',
      deporte: 'futbol',
      siglas: 'FAC',
      color: '#E31B23',
      duracionDefaultMin: 125
    },
    'carabao-cup': {
      id: 'carabao-cup',
      nombre: 'Carabao Cup',
      deporte: 'futbol',
      siglas: 'EFL',
      color: '#00A859',
      duracionDefaultMin: 125
    },
    'serie-a': {
      id: 'serie-a',
      nombre: 'Serie A',
      deporte: 'futbol',
      siglas: 'SA',
      color: '#008FD7',
      duracionDefaultMin: 120
    },
    'ligue-1': {
      id: 'ligue-1',
      nombre: 'Ligue 1',
      deporte: 'futbol',
      siglas: 'L1',
      color: '#0066FF',
      duracionDefaultMin: 120
    },
    bundesliga: {
      id: 'bundesliga',
      nombre: 'Bundesliga',
      deporte: 'futbol',
      siglas: 'BL',
      color: '#D20515',
      duracionDefaultMin: 120
    },
    'champions-league': {
      id: 'champions-league',
      nombre: 'Champions League',
      deporte: 'futbol',
      siglas: 'UCL',
      color: '#2B6CFF',
      duracionDefaultMin: 125
    },
    'europa-league': {
      id: 'europa-league',
      nombre: 'Europa League',
      deporte: 'futbol',
      siglas: 'UEL',
      color: '#F37021',
      duracionDefaultMin: 125
    },
    'conference-league': {
      id: 'conference-league',
      nombre: 'Conference League',
      deporte: 'futbol',
      siglas: 'UECL',
      color: '#00BE14',
      duracionDefaultMin: 125
    },
    'nations-league': {
      id: 'nations-league',
      nombre: 'Nations League',
      deporte: 'futbol',
      siglas: 'UNL',
      color: '#00B4D8',
      duracionDefaultMin: 120
    },
    eurocopa: {
      id: 'eurocopa',
      nombre: 'Eurocopa',
      deporte: 'futbol',
      siglas: 'EURO',
      color: '#1D4ED8',
      duracionDefaultMin: 125
    },
    mundial: {
      id: 'mundial',
      nombre: 'Mundial',
      deporte: 'futbol',
      siglas: 'WC',
      color: '#EAB308',
      duracionDefaultMin: 125
    },

    // Baloncesto (5)
    'liga-endesa': {
      id: 'liga-endesa',
      nombre: 'Liga Endesa',
      deporte: 'baloncesto',
      siglas: 'ACB',
      color: '#FF6B00',
      duracionDefaultMin: 125
    },
    'baloncesto-copa-del-rey': {
      id: 'baloncesto-copa-del-rey',
      nombre: 'Copa del Rey',
      deporte: 'baloncesto',
      siglas: 'CDR',
      color: '#F59E0B',
      duracionDefaultMin: 125
    },
    euroliga: {
      id: 'euroliga',
      nombre: 'Euroliga',
      deporte: 'baloncesto',
      siglas: 'EL',
      color: '#F26522',
      duracionDefaultMin: 125
    },
    nba: {
      id: 'nba',
      nombre: 'NBA',
      deporte: 'baloncesto',
      siglas: 'NBA',
      color: '#C8102E',
      duracionDefaultMin: 150
    },
    eurobasket: {
      id: 'eurobasket',
      nombre: 'Eurobasket',
      deporte: 'baloncesto',
      siglas: 'EB',
      color: '#3B82F6',
      duracionDefaultMin: 125
    },

    // Tenis (4)
    'grand-slams': {
      id: 'grand-slams',
      nombre: 'Grand Slams',
      deporte: 'tenis',
      siglas: 'GS',
      color: '#10B981',
      duracionDefaultMin: 210
    },
    'atp-masters-1000': {
      id: 'atp-masters-1000',
      nombre: 'ATP Masters 1000',
      deporte: 'tenis',
      siglas: '1000',
      color: '#2563EB',
      duracionDefaultMin: 150
    },
    'atp-500': {
      id: 'atp-500',
      nombre: 'ATP 500',
      deporte: 'tenis',
      siglas: '500',
      color: '#0EA5E9',
      duracionDefaultMin: 140
    },
    'atp-250': {
      id: 'atp-250',
      nombre: 'ATP 250',
      deporte: 'tenis',
      siglas: '250',
      color: '#38BDF8',
      duracionDefaultMin: 130
    },

    // Motor (2)
    'formula-1': {
      id: 'formula-1',
      nombre: 'Fórmula 1',
      deporte: 'motor',
      siglas: 'F1',
      color: '#E10600',
      duracionDefaultMin: 120
    },
    motogp: {
      id: 'motogp',
      nombre: 'MotoGP',
      deporte: 'motor',
      siglas: 'MGP',
      color: '#DC0032',
      duracionDefaultMin: 90
    }
  };

  global.GUIA_CATALOG = {
    SPORTS,
    PLATFORMS,
    COMPETITIONS
  };
})(typeof window !== 'undefined' ? window : globalThis);
