#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const competitionsPath = path.join(repoRoot, 'js', 'competitions.js');
const eventosPath = path.join(repoRoot, 'eventos.json');

require(competitionsPath);
const { SPORTS, PLATFORMS, COMPETITIONS } = globalThis.GUIA_CATALOG;

let raw;
try {
  raw = fs.readFileSync(eventosPath, 'utf8');
} catch (err) {
  console.error(`ERROR: No se pudo leer ${eventosPath}: ${err.message}`);
  process.exit(1);
}

let data;
try {
  data = JSON.parse(raw);
} catch (err) {
  console.error(`ERROR de sintaxis JSON en eventos.json: ${err.message}`);
  process.exit(1);
}

const errors = [];

if (!data || typeof data !== 'object' || Array.isArray(data)) {
  errors.push('La raíz de eventos.json debe ser un objeto.');
}

if (!data.actualizado || Number.isNaN(new Date(data.actualizado).getTime())) {
  errors.push('El campo "actualizado" falta o no es una fecha ISO válida.');
}

if (!Array.isArray(data.eventos) || data.eventos.length === 0) {
  errors.push('El campo "eventos" debe ser un array no vacío.');
}

const cyrillicRe = /[\u0400-\u04FF]/;
const seenIds = new Set();
const madridDayFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

const dayCounts = new Map();
let prevMs = -Infinity;

if (Array.isArray(data.eventos)) {
  data.eventos.forEach((ev, idx) => {
    const label = ev && ev.id ? ev.id : `índice ${idx}`;

    if (!ev || typeof ev !== 'object') {
      errors.push(`Evento en ${label} no es un objeto.`);
      return;
    }

    if (!ev.id || typeof ev.id !== 'string') {
      errors.push(`Falta "id" válido en ${label}.`);
    } else if (seenIds.has(ev.id)) {
      errors.push(`ID duplicado: "${ev.id}".`);
    } else {
      seenIds.add(ev.id);
    }

    if (!SPORTS[ev.deporte]) {
      errors.push(`Deporte inválido "${ev.deporte}" en ${label}.`);
    }

    const comp = COMPETITIONS[ev.competicion];
    if (!comp) {
      errors.push(`Competición inválida "${ev.competicion}" en ${label}.`);
    } else if (comp.deporte !== ev.deporte) {
      errors.push(`La competición "${ev.competicion}" pertenece a "${comp.deporte}", no a "${ev.deporte}" (${label}).`);
    }

    if (!ev.titulo || typeof ev.titulo !== 'string') {
      errors.push(`Falta "titulo" en ${label}.`);
    }

    const dt = new Date(ev.fechaHora);
    if (!ev.fechaHora || Number.isNaN(dt.getTime())) {
      errors.push(`Fecha ISO inválida "${ev.fechaHora}" en ${label}.`);
    } else {
      const ms = dt.getTime();
      if (ms < prevMs) {
        errors.push(`Orden cronológico roto en ${label} (${ev.fechaHora} es anterior al evento previo).`);
      }
      prevMs = ms;

      const dayKey = madridDayFmt.format(dt);
      dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + 1);
    }

    if (ev.duracionMin !== undefined && (typeof ev.duracionMin !== 'number' || ev.duracionMin <= 0)) {
      errors.push(`"duracionMin" debe ser un número positivo en ${label}.`);
    }

    if (!Array.isArray(ev.emisiones) || ev.emisiones.length === 0) {
      errors.push(`Falta array no vacío "emisiones" en ${label}.`);
    } else {
      const seenPlatforms = new Set();
      let lastPriority = -Infinity;
      for (const em of ev.emisiones) {
        const plat = em && PLATFORMS[em.plataforma];
        if (!plat) {
          errors.push(`Plataforma inválida "${em && em.plataforma}" en ${label}.`);
          continue;
        }
        if (seenPlatforms.has(plat.id)) {
          errors.push(`Plataforma duplicada "${plat.id}" dentro del mismo evento ${label}.`);
        }
        seenPlatforms.add(plat.id);
        if (plat.prioridad < lastPriority) {
          errors.push(`Orden de plataformas incorrecto en ${label}: España (dazn/movistar) debe ir antes que megogo.`);
        }
        lastPriority = plat.prioridad;
      }
    }

    const textToInspect = [
      ev.titulo,
      ev.jornada,
      ev.notas,
      ...(Array.isArray(ev.participantes) ? ev.participantes : []),
      ...(Array.isArray(ev.emisiones) ? ev.emisiones.map((e) => e && e.canal) : [])
    ]
      .filter(Boolean)
      .join(' ');

    if (cyrillicRe.test(textToInspect)) {
      errors.push(`Texto sin traducir (caracteres cirílicos detectados) en ${label}.`);
    }
  });
}

if (errors.length > 0) {
  console.error(`Validación FALLIDA (${errors.length} errores):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`OK: ${data.eventos.length} eventos válidos en eventos.json (actualizado: ${data.actualizado}).`);
console.log('Distribución por día (Europe/Madrid):');
for (const [day, count] of [...dayCounts.entries()].sort()) {
  console.log(`  - ${day}: ${count} eventos`);
}
