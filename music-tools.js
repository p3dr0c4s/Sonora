(function (global) {
  "use strict";

  // Funções musicais puras (sem DOM nem áudio): afinador, treino de ouvido
  // e escada de andamento. O script principal cuida da interface.

  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const SOLFEGE_NAMES = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];

  // Cordas soltas do violão/guitarra em afinação padrão (número MIDI).
  const GUITAR_STRINGS = Object.freeze([
    { number: 6, midi: 40, name: "Mi grave" },
    { number: 5, midi: 45, name: "Lá" },
    { number: 4, midi: 50, name: "Ré" },
    { number: 3, midi: 55, name: "Sol" },
    { number: 2, midi: 59, name: "Si" },
    { number: 1, midi: 64, name: "Mi agudo" }
  ]);

  function midiToFrequency(midi, a4 = 440) {
    return a4 * Math.pow(2, (midi - 69) / 12);
  }

  function frequencyToNote(frequency, a4 = 440) {
    if (!(frequency > 0) || !(a4 > 0)) return null;

    const exactMidi = 69 + 12 * Math.log2(frequency / a4);
    const midi = Math.round(exactMidi);
    const pitchClass = ((midi % 12) + 12) % 12;

    return {
      midi,
      exactMidi,
      name: NOTE_NAMES[pitchClass],
      solfege: SOLFEGE_NAMES[pitchClass],
      octave: Math.floor(midi / 12) - 1,
      // "+ 0" troca -0 por 0, para não exibir "-0 cents".
      cents: Math.round((exactMidi - midi) * 1000) / 10 + 0,
      targetFrequency: midiToFrequency(midi, a4)
    };
  }

  // Corda solta mais próxima, se a nota estiver a no máximo 2,5 semitons dela.
  function nearestGuitarString(exactMidi) {
    let best = null;
    GUITAR_STRINGS.forEach(string => {
      const distance = Math.abs(exactMidi - string.midi);
      if (distance <= 2.5 && (!best || distance < best.distance)) {
        best = { ...string, distance };
      }
    });
    return best;
  }

  // Detecção de altura pela função de diferença quadrada normalizada (NSDF,
  // método de McLeod). Escolher o primeiro pico "forte" — e não o maior —
  // evita o erro clássico de oitava em sons com muitos harmônicos.
  function detectPitch(buffer, sampleRate, options = {}) {
    const minFrequency = options.minFrequency || 60;
    const maxFrequency = options.maxFrequency || 1200;
    const size = buffer.length;
    const maxLag = Math.min(size - 1, Math.ceil(sampleRate / minFrequency));
    const minLag = Math.max(1, Math.floor(sampleRate / maxFrequency));

    let energy = 0;
    for (let index = 0; index < size; index += 1) {
      energy += buffer[index] * buffer[index];
    }
    const rms = Math.sqrt(energy / size);
    if (rms < (options.minRms || 0.01)) return null;

    const nsdf = new Float64Array(maxLag + 1);
    for (let lag = 0; lag <= maxLag; lag += 1) {
      let correlation = 0;
      let squares = 0;
      for (let index = 0; index < size - lag; index += 1) {
        const a = buffer[index];
        const b = buffer[index + lag];
        correlation += a * b;
        squares += a * a + b * b;
      }
      nsdf[lag] = squares > 0 ? (2 * correlation) / squares : 0;
    }

    // Picos de cada região positiva, depois do primeiro cruzamento negativo.
    const peaks = [];
    let lag = 1;
    while (lag <= maxLag && nsdf[lag] > 0) lag += 1;
    while (lag <= maxLag) {
      while (lag <= maxLag && nsdf[lag] <= 0) lag += 1;
      let peakLag = -1;
      while (lag <= maxLag && nsdf[lag] > 0) {
        if (peakLag < 0 || nsdf[lag] > nsdf[peakLag]) peakLag = lag;
        lag += 1;
      }
      if (peakLag > 0 && peakLag < maxLag) peaks.push(peakLag);
    }
    if (peaks.length === 0) return null;

    const highest = Math.max(...peaks.map(peak => nsdf[peak]));
    const threshold = highest * 0.9;
    const chosen = peaks.find(peak => nsdf[peak] >= threshold && peak >= minLag);
    if (chosen === undefined) return null;

    // Interpolação parabólica para precisão abaixo de uma amostra.
    const left = nsdf[chosen - 1];
    const center = nsdf[chosen];
    const right = nsdf[chosen + 1];
    const denominator = left - 2 * center + right;
    const shift = denominator === 0 ? 0 : (left - right) / (2 * denominator);
    const clarity = center - ((left - right) * shift) / 4;

    if (clarity < (options.minClarity || 0.8)) return null;

    return {
      frequency: sampleRate / (chosen + shift),
      clarity: Math.min(1, clarity)
    };
  }

  const INTERVALS = Object.freeze([
    { semitones: 1, name: "Segunda menor", short: "2m" },
    { semitones: 2, name: "Segunda maior", short: "2M" },
    { semitones: 3, name: "Terça menor", short: "3m" },
    { semitones: 4, name: "Terça maior", short: "3M" },
    { semitones: 5, name: "Quarta justa", short: "4J" },
    { semitones: 6, name: "Trítono", short: "4A" },
    { semitones: 7, name: "Quinta justa", short: "5J" },
    { semitones: 8, name: "Sexta menor", short: "6m" },
    { semitones: 9, name: "Sexta maior", short: "6M" },
    { semitones: 10, name: "Sétima menor", short: "7m" },
    { semitones: 11, name: "Sétima maior", short: "7M" },
    { semitones: 12, name: "Oitava justa", short: "8J" }
  ]);

  const EAR_TRAINING_LEVELS = Object.freeze({
    basico: [4, 5, 7, 12],
    intermediario: [2, 3, 4, 5, 7, 9, 12],
    avancado: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  });

  function getIntervalsForLevel(level) {
    const semitones = EAR_TRAINING_LEVELS[level] || EAR_TRAINING_LEVELS.basico;
    return INTERVALS.filter(interval => semitones.includes(interval.semitones));
  }

  // Nota base entre Dó3 (48) e Sol4 (67): confortável em qualquer alto-falante.
  function createIntervalQuestion(level, direction = "asc", random = Math.random) {
    const options = getIntervalsForLevel(level);
    const interval = options[Math.floor(random() * options.length) % options.length];
    const rootMidi = 48 + Math.floor(random() * 20);
    const secondMidi = direction === "desc"
      ? rootMidi - interval.semitones
      : rootMidi + interval.semitones;

    return {
      interval,
      direction: ["asc", "desc", "harm"].includes(direction) ? direction : "asc",
      notes: [rootMidi, secondMidi],
      options
    };
  }

  // Escada de andamento: começa em `start` e sobe `step` BPM a cada
  // `barsPerStep` compassos, sem passar do alvo.
  function getLadderTempo(config, barsElapsed) {
    const start = Number(config.start);
    const target = Number(config.target);
    const step = Number(config.step);
    const barsPerStep = Number(config.barsPerStep);
    if (!(step > 0) || !(barsPerStep > 0) || !(target > start)) return start;

    const steps = Math.floor(Math.max(0, barsElapsed) / barsPerStep);
    return Math.min(target, start + steps * step);
  }

  global.SONORA_MUSIC = Object.freeze({
    NOTE_NAMES,
    SOLFEGE_NAMES,
    GUITAR_STRINGS,
    INTERVALS,
    EAR_TRAINING_LEVELS,
    midiToFrequency,
    frequencyToNote,
    nearestGuitarString,
    detectPitch,
    getIntervalsForLevel,
    createIntervalQuestion,
    getLadderTempo
  });
})(typeof window !== "undefined" ? window : globalThis);
