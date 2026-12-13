const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

process.env.TZ = "America/New_York";

const appSource = fs.readFileSync(
  path.join(__dirname, "..", "script.js"),
  "utf8"
);

function createElement(value = "") {
  return {
    value,
    hidden: false,
    disabled: false,
    required: false,
    innerHTML: "",
    textContent: "",
    dataset: {},
    style: {},
    files: [],
    classList: {
      toggle() {},
      add() {},
      remove() {}
    },
    addEventListener() {},
    append() {},
    appendChild() {},
    click() {},
    dispatchEvent() {},
    focus() {},
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    remove() {},
    reset() {
      this.value = "";
    },
    setAttribute() {}
  };
}

function createHarness({ now, storage = new Map(), initialMode = "free" } = {}) {
  let currentTime = now ?? new Date(2026, 2, 10, 12).getTime();
  let nextIntervalId = 0;
  const intervals = new Map();
  const elements = {
    timer: createElement(),
    sessionMode: createElement(initialMode),
    plannedInstrument: createElement(),
    plannedObjective: createElement(),
    plannedContent: createElement(),
    sessionInstrument: createElement(),
    sessionObjective: createElement(),
    sessionContent: createElement(),
    sessionDifficulty: createElement(),
    sessionNotes: createElement(),
    sessionDetailsForm: createElement(),
    freeSessionDetails: createElement(),
    weeklyGoal: createElement(),
    timerControls: createElement()
  };

  class ControlledDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [currentTime]));
    }

    static now() {
      return currentTime;
    }
  }

  const wakeLockCalls = { requested: 0, released: 0 };
  const navigatorStub = {
    wakeLock: {
      async request() {
        wakeLockCalls.requested += 1;
        return {
          addEventListener() {},
          async release() {
            wakeLockCalls.released += 1;
          }
        };
      }
    }
  };

  const document = {
    body: createElement(),
    addEventListener() {},
    createElement,
    createTextNode: text => ({ textContent: text }),
    getElementById: id => elements[id] || null,
    querySelector: selector =>
      selector === ".timer-controls" ? elements.timerControls : null,
    querySelectorAll: () => []
  };
  const localStorage = {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key)
  };
  const window = {
    clearTimeout() {},
    setTimeout() {}
  };
  const context = vm.createContext({
    Date: ControlledDate,
    Event: class {},
    navigator: navigatorStub,
    clearInterval: id => intervals.delete(id),
    confirm: () => true,
    console: { error() {}, log() {} },
    document,
    localStorage,
    setInterval: callback => {
      const id = ++nextIntervalId;
      intervals.set(id, callback);
      return id;
    },
    window
  });

  vm.runInContext(
    `${appSource}
      globalThis.__sonoraTest = {
        createBackupSnapshot,
        finishSession,
        getLocalDayStartOffset,
        getPracticeChords: () => CHORD_LIBRARY,
        getPracticePlaylist: () => PRACTICE_PLAYLIST,
        getPracticeRoutines: () => PRACTICE_ROUTINES,
        calculateRhythmAccuracy,
        getState: () => ({
          elapsedSeconds,
          instruments,
          pendingSessionPlan,
          practiceGoals,
          sessionActive,
          timerRunning: timerInterval !== null
        }),
        calculatePracticeStreak,
        buildPracticeInsights,
        buildPracticeHeatmap,
        findRecurringDifficulty,
        getEarTrainingStats: () => earTrainingStats,
        getMetronomeLookahead,
        calculateTapTempo,
        deleteInstrument,
        getStageSongIndex,
        getWeeklySessionTotals,
        normalizeBackup,
        pauseTimer,
        persistRestoredBackup,
        resetTimer,
        saveShows,
        saveFinishedSession,
        getShows: () => shows,
        setSessions(value) { sessions = value; },
        startTimer
      };
    `,
    context
  );

  return {
    app: context.__sonoraTest,
    elements,
    setNow(value) {
      currentTime = value;
    },
    storage,
    wakeLockCalls
  };
}

function loadMusicTools() {
  const source = fs.readFileSync(
    path.join(__dirname, "..", "music-tools.js"),
    "utf8"
  );
  const context = vm.createContext({ window: {} });
  vm.runInContext(source, context);
  return context.window.SONORA_MUSIC;
}

function loadDataTools() {
  const source = fs.readFileSync(
    path.join(__dirname, "..", "data-tools.js"),
    "utf8"
  );
  const context = vm.createContext({ window: {} });
  vm.runInContext(source, context);
  return context.window.SONORA_DATA_TOOLS;
}

test("playlist de estudo contém dez faixas em andamentos variados", () => {
  const { app } = createHarness();
  const playlist = app.getPracticePlaylist();
  const bpms = playlist.map(song => song.bpm);

  assert.equal(playlist.length, 10);
  assert.equal(new Set(bpms).size, 10);
  assert.ok(Math.min(...bpms) <= 60);
  assert.ok(Math.max(...bpms) >= 160);
  assert.ok(playlist.every(song => song.title && song.artist));
});

test("rotinas rápidas oferecem planos completos e durações úteis", () => {
  const { app } = createHarness();
  const routines = app.getPracticeRoutines();

  assert.equal(routines.length, 3);
  assert.ok(routines.every(routine =>
    routine.id &&
    routine.title &&
    routine.duration >= 10 &&
    routine.objective &&
    routine.content
  ));
  assert.equal(new Set(routines.map(routine => routine.id)).size, 3);
});

test("desafio de ritmo calcula precisão pelo intervalo entre pulsos", () => {
  const { app } = createHarness();

  assert.equal(app.calculateRhythmAccuracy(80, [0, 750, 1500, 2250]), 100);
  assert.equal(app.calculateRhythmAccuracy(80, [0, 600, 1200, 1800]), 80);
  assert.equal(app.calculateRhythmAccuracy(80, [0, 1500, 3000, 4500]), 0);
  assert.equal(app.calculateRhythmAccuracy(80, [0, 750, 1500]), null);
  assert.equal(app.calculateRhythmAccuracy(80, [0, 750, -1, 2250]), null);
});

test("guia de acordes tem diagramas para seis cordas e progressão acessível", () => {
  const { app } = createHarness();
  const chords = app.getPracticeChords();

  assert.ok(chords.length >= 8);
  assert.ok(chords.some(chord => chord.name === "Am"));
  assert.ok(chords.some(chord => chord.name === "F"));
  assert.ok(chords.every(chord => chord.frets.length === 6));
});

test("recupera práticas ativas e pausadas após recarregar", () => {
  const storage = new Map([
    ["sonora_instruments", JSON.stringify([{ id: "piano", name: "Piano" }])]
  ]);
  const startedAt = new Date(2026, 2, 10, 9).getTime();
  const first = createHarness({
    now: startedAt,
    storage,
    initialMode: "planned"
  });
  first.elements.plannedInstrument.value = "piano";
  first.elements.plannedObjective.value = "Praticar escalas";
  first.elements.plannedContent.value = "Dó maior";

  first.app.startTimer();
  assert.equal(first.app.getState().timerRunning, true);

  const reloaded = createHarness({
    now: startedAt + 90_500,
    storage
  });
  assert.equal(reloaded.app.getState().elapsedSeconds, 90);
  assert.equal(reloaded.app.getState().timerRunning, true);
  assert.equal(reloaded.app.getState().pendingSessionPlan.objective, "Praticar escalas");
  assert.equal(reloaded.elements.plannedContent.value, "Dó maior");

  reloaded.app.pauseTimer();
  const paused = createHarness({
    now: startedAt + 150_000,
    storage
  });
  assert.equal(paused.app.getState().elapsedSeconds, 90);
  assert.equal(paused.app.getState().timerRunning, false);

  paused.app.resetTimer();
  assert.equal(storage.has("sonora_active_session"), false);
});

test("não sobrescreve um estado de prática ilegível sem redefinição explícita", () => {
  const invalidState = "{ inválido";
  const storage = new Map([["sonora_active_session", invalidState]]);
  const { app } = createHarness({ storage });

  app.startTimer();
  assert.equal(app.getState().timerRunning, false);
  assert.equal(storage.get("sonora_active_session"), invalidState);

  app.resetTimer();
  assert.equal(storage.has("sonora_active_session"), false);
});

test("preserva metas semanais e instrumentos através da mudança de horário", () => {
  const now = new Date(2026, 2, 10, 12).getTime();
  const { app } = createHarness({ now });
  const timestamp = (day, hour = 12, minute = 0) =>
    new Date(2026, 2, day, hour, minute).getTime();
  const dstDayStart = timestamp(8, 0);
  const followingDayStart = app.getLocalDayStartOffset(
    1,
    new Date(2026, 2, 8)
  );

  assert.equal((followingDayStart - dstDayStart) / 3_600_000, 23);

  app.setSessions([
    { timestamp: timestamp(4, 0, 30), duration: 60, instrumentId: "piano" },
    { timestamp: timestamp(3, 23, 59), duration: 900, instrumentId: "piano" },
    { timestamp: timestamp(8, 1, 30), duration: 120, instrumentId: "piano" },
    { timestamp: timestamp(11, 0), duration: 300, instrumentId: "piano" }
  ]);

  const totals = app.getWeeklySessionTotals();
  assert.equal(totals.seconds, 180);
  assert.equal(totals.instruments.piano, 180);
});

test("registra uma prática planejada e limpa seu estado temporário", () => {
  const storage = new Map([
    ["sonora_instruments", JSON.stringify([{ id: "piano", name: "Piano" }])]
  ]);
  const startedAt = new Date(2026, 2, 10, 9).getTime();
  const harness = createHarness({
    now: startedAt,
    storage,
    initialMode: "planned"
  });
  const { app, elements, setNow } = harness;

  elements.plannedInstrument.value = "piano";
  elements.plannedObjective.value = "Praticar escalas";
  elements.plannedContent.value = "Dó maior";
  elements.sessionDifficulty.value = "Mudanças de posição";
  elements.sessionNotes.value = "Manter o andamento constante";

  app.startTimer();
  setNow(startedAt + 125_000);
  app.finishSession();
  app.saveFinishedSession({ preventDefault() {} });

  const savedSessions = JSON.parse(storage.get("sonora_sessions"));
  assert.equal(savedSessions.length, 1);
  assert.equal(savedSessions[0].duration, 125);
  assert.equal(savedSessions[0].instrumentId, "piano");
  assert.equal(savedSessions[0].objective, "Praticar escalas");
  assert.equal(savedSessions[0].content, "Dó maior");
  assert.equal(savedSessions[0].difficulty, "Mudanças de posição");
  assert.equal(savedSessions[0].notes, "Manter o andamento constante");
  assert.equal(storage.has("sonora_active_session"), false);
});

test("valida, exporta e restaura backups de sessões e metas", () => {
  const now = new Date(2026, 2, 10, 12).getTime();
  const storage = new Map([
    ["sonora_instruments", JSON.stringify([{ id: "guitar", name: "Violão" }])],
    ["sonora_sessions", JSON.stringify([{
      id: 1,
      timestamp: now,
      duration: 120,
      instrumentId: "guitar",
      instrumentName: "Violão"
    }])],
    ["sonora_practice_goals", JSON.stringify({
      weekly: 90,
      instruments: { guitar: 30 }
    })]
  ]);
  const { app } = createHarness({ now, storage });
  const exportedBackup = JSON.parse(
    JSON.stringify(app.createBackupSnapshot())
  );
  exportedBackup.shows = [{
    id: "show-1",
    name: "Festival",
    venue: "Palco Central",
    date: "2026-04-15",
    status: "Confirmado",
    checklist: "Levar pedais",
    setlist: [{
      title: "Canção",
      bpm: "128",
      click: "sim",
      instruments: "Guitarra",
      notes: "Entrada após 4 compassos"
    }]
  }];
  const normalized = app.normalizeBackup(exportedBackup);
  const legacyBackup = { ...exportedBackup };
  delete legacyBackup.shows;
  assert.deepEqual(
    JSON.parse(JSON.stringify(app.normalizeBackup(legacyBackup).shows)),
    []
  );

  storage.set("sonora_instruments", "[]");
  storage.set("sonora_sessions", "[]");
  storage.set("sonora_practice_goals", "{}");
  app.persistRestoredBackup(normalized);

  assert.equal(
    JSON.parse(storage.get("sonora_instruments"))[0].name,
    "Violão"
  );
  assert.equal(
    JSON.parse(storage.get("sonora_sessions"))[0].duration,
    120
  );
  assert.deepEqual(
    JSON.parse(storage.get("sonora_practice_goals")),
    { weekly: 90, instruments: { guitar: 30 } }
  );
  assert.equal(app.getShows()[0].status, "Confirmado");
  assert.equal(app.getShows()[0].checklist, "Levar pedais");
  assert.equal(app.getShows()[0].setlist[0].bpm, "128");
  assert.deepEqual(
    JSON.parse(storage.get("sonora_shows")),
    JSON.parse(JSON.stringify(app.getShows()))
  );
  assert.throws(
    () => app.normalizeBackup({
      ...exportedBackup,
      sessions: [{ timestamp: now, duration: -1 }]
    }),
    /sessão inválida/
  );
  assert.throws(
    () => app.normalizeBackup({ ...exportedBackup, shows: {} }),
    /agenda de shows inválida/
  );
  assert.throws(
    () => app.normalizeBackup({
      ...exportedBackup,
      shows: [{ ...exportedBackup.shows[0], setlist: [{ title: "Canção", bpm: "301" }] }]
    }),
    /BPM inválido/
  );
});

test("excluir instrumento também remove a meta individual dele", () => {
  const storage = new Map([
    ["sonora_instruments", JSON.stringify([
      { id: 111, name: "Piano" },
      { id: 222, name: "Violão" }
    ])],
    ["sonora_practice_goals", JSON.stringify({
      weekly: 60,
      instruments: { 111: 120, 222: 30 }
    })]
  ]);
  const { app } = createHarness({ storage });

  app.deleteInstrument(111);

  assert.deepEqual(
    JSON.parse(storage.get("sonora_practice_goals")),
    { weekly: 60, instruments: { 222: 30 } }
  );
  const remaining = JSON.parse(storage.get("sonora_instruments"));
  assert.deepEqual(remaining.map(item => item.id), [222]);
});

test("não altera shows em memória se o armazenamento estiver ilegível", () => {
  const storage = new Map([["sonora_shows", "{ inválido"]]);
  const { app } = createHarness({ storage });

  assert.equal(app.saveShows([{ id: "show-1", name: "Show" }]), false);
  assert.deepEqual(JSON.parse(JSON.stringify(app.getShows())), []);
  assert.equal(storage.get("sonora_shows"), "{ inválido");
});

test("marcar tempo calcula o BPM pela média dos intervalos e limita 40–240", () => {
  const { app } = createHarness();

  assert.equal(app.calculateTapTempo([]), null);
  assert.equal(app.calculateTapTempo([1000]), null);
  // Toques a cada 500 ms = 120 BPM
  assert.equal(app.calculateTapTempo([0, 500, 1000, 1500]), 120);
  // Toques muito rápidos são limitados a 240 BPM
  assert.equal(app.calculateTapTempo([0, 100, 200]), 240);
  // Toques muito lentos são limitados a 40 BPM
  assert.equal(app.calculateTapTempo([0, 2000, 4000]), 40);
  // Só os 8 toques mais recentes entram no cálculo: os antigos (1000 ms)
  // não podem puxar a média. Os 8 finais têm intervalo de 600 ms = 100 BPM.
  const older = Array.from({ length: 20 }, (_, i) => i * 1000);
  const recent = Array.from({ length: 8 }, (_, i) => 19600 + i * 600);
  assert.equal(app.calculateTapTempo([...older, ...recent]), 100);
});

test("tela fica ligada durante a prática e é liberada ao pausar", async () => {
  const { app, wakeLockCalls } = createHarness();

  app.startTimer();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(wakeLockCalls.requested, 1);

  app.pauseTimer();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(wakeLockCalls.released, 1);
});

test("exporta show como evento .ics com dia inteiro, horário e escape correto", () => {
  const tools = loadDataTools();
  const now = new Date(Date.UTC(2026, 0, 5, 12, 0, 0));

  const allDay = tools.buildShowIcs({
    id: "show-1",
    name: "Festival, Parte 2",
    band: "Banda; Oficial",
    date: "2026-02-28",
    venue: "Palco\nCentral",
    status: "Confirmado"
  }, now);

  assert.match(allDay, /^BEGIN:VCALENDAR\r\n/);
  assert.match(allDay, /\r\nDTSTART;VALUE=DATE:20260228\r\n/);
  // Fim do mês: o evento de dia inteiro termina em 1º de março
  assert.match(allDay, /\r\nDTEND;VALUE=DATE:20260301\r\n/);
  assert.match(allDay, /SUMMARY:Banda\\; Oficial — Festival\\, Parte 2/);
  assert.match(allDay, /LOCATION:Palco\\nCentral/);
  assert.match(allDay, /DTSTAMP:20260105T120000Z/);
  assert.match(allDay, /\r\nEND:VCALENDAR\r\n$/);

  const timed = tools.buildShowIcs({
    id: "show-2",
    name: "Bar",
    date: "2026-03-01",
    time: "23:30",
    venue: "Casa"
  }, now);

  assert.match(timed, /\r\nDTSTART:20260301T233000\r\n/);
  // Duas horas depois, já no dia seguinte
  assert.match(timed, /\r\nDTEND:20260302T013000\r\n/);

  assert.throws(
    () => tools.buildShowIcs({ id: "show-3", name: "Sem data", venue: "X" }, now),
    /data válida/
  );
});

test("sequência de dias conta dias seguidos com prática de pelo menos 1 minuto", () => {
  const { app } = createHarness();
  const today = new Date(2026, 2, 10, 20);
  const practiceOn = (daysAgo, duration = 300) => ({
    timestamp: new Date(2026, 2, 10 - daysAgo, 9).getTime(),
    duration
  });

  // Praticou hoje, ontem e anteontem: 3 dias
  assert.equal(
    app.calculatePracticeStreak([practiceOn(0), practiceOn(1), practiceOn(2)], today),
    3
  );
  // Hoje ainda não praticou, mas ontem sim: a sequência continua valendo
  assert.equal(
    app.calculatePracticeStreak([practiceOn(1), practiceOn(2)], today),
    2
  );
  // Falhou anteontem: conta só até ontem
  assert.equal(
    app.calculatePracticeStreak([practiceOn(0), practiceOn(1), practiceOn(3)], today),
    2
  );
  // Prática de menos de 1 minuto não conta
  assert.equal(app.calculatePracticeStreak([practiceOn(0, 30)], today), 0);
  assert.equal(app.calculatePracticeStreak([], today), 0);
});

test("modo palco navega entre músicas sem sair dos limites da setlist", () => {
  const { app } = createHarness();

  assert.equal(app.getStageSongIndex(0, -1, 5), 0);
  assert.equal(app.getStageSongIndex(0, 1, 5), 1);
  assert.equal(app.getStageSongIndex(4, 1, 5), 4);
  assert.equal(app.getStageSongIndex(2, -1, 5), 1);
  assert.equal(app.getStageSongIndex(0, 1, 0), 0);
});

test("todo arquivo local referenciado no HTML, no manifesto e no service worker existe", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8")
  );
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");

  const htmlRefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1]);
  const manifestRefs = manifest.icons.map(icon => icon.src);
  const swRefs = [...sw.matchAll(/"(\.\/[^"]*)"/g)].map(match => match[1]);

  const localRefs = [...htmlRefs, ...manifestRefs, ...swRefs].filter(
    ref => !/^(https?:|mailto:|#|data:)/.test(ref)
  );
  const missing = localRefs.filter(ref => {
    const file = ref.replace(/^\.\//, "").split(/[?#]/)[0];
    return file !== "" && !fs.existsSync(path.join(root, file));
  });

  assert.deepEqual(missing, []);
});

test("metrônomo agenda cliques com janela maior quando a aba está oculta", () => {
  const { app } = createHarness();

  assert.equal(app.getMetronomeLookahead(false), 0.1);
  // Em aba oculta o navegador dispara timers cerca de 1 vez por segundo:
  // a janela precisa cobrir esse intervalo, senão cliques deixam de ser agendados.
  assert.ok(app.getMetronomeLookahead(true) >= 1);
});

function synthesize(frequency, { sampleRate = 48000, size = 4096, harmonics = 1 } = {}) {
  const buffer = new Float32Array(size);
  for (let index = 0; index < size; index += 1) {
    let value = 0;
    for (let harmonic = 1; harmonic <= harmonics; harmonic += 1) {
      value += Math.sin(2 * Math.PI * frequency * harmonic * index / sampleRate) / harmonic;
    }
    buffer[index] = 0.3 * value;
  }
  return buffer;
}

test("afinador detecta a altura das cordas soltas sem erro de oitava", () => {
  const music = loadMusicTools();

  [82.41, 110, 146.83, 196, 246.94, 329.63, 440].forEach(frequency => {
    // Dente de serra com 10 harmônicos imita uma corda real.
    const result = music.detectPitch(synthesize(frequency, { harmonics: 10 }), 48000);
    assert.ok(result, `nenhuma altura detectada em ${frequency} Hz`);
    assert.ok(
      Math.abs(result.frequency - frequency) < 0.5,
      `${frequency} Hz detectado como ${result.frequency}`
    );
  });

  assert.equal(music.detectPitch(new Float32Array(4096), 48000), null);
});

test("afinador converte frequência em nota, cents e corda mais próxima", () => {
  const music = loadMusicTools();

  const a4 = music.frequencyToNote(440);
  assert.equal(a4.name, "A");
  assert.equal(a4.solfege, "Lá");
  assert.equal(a4.octave, 4);
  assert.equal(a4.cents, 0);
  assert.ok(Object.is(music.frequencyToNote(440.0001).cents, 0));

  const sharp = music.frequencyToNote(446);
  assert.equal(sharp.name, "A");
  assert.ok(sharp.cents > 23 && sharp.cents < 24);

  assert.equal(music.frequencyToNote(432, 432).cents, 0);
  assert.equal(music.frequencyToNote(82.41).name + music.frequencyToNote(82.41).octave, "E2");
  assert.equal(music.frequencyToNote(0), null);

  assert.equal(music.nearestGuitarString(45.3).number, 5);
  assert.equal(music.nearestGuitarString(64).name, "Mi agudo");
  assert.equal(music.nearestGuitarString(80), null);
});

test("escada de andamento sobe por compassos e para no alvo", () => {
  const music = loadMusicTools();
  const config = { start: 80, target: 100, step: 4, barsPerStep: 2 };

  assert.equal(music.getLadderTempo(config, 0), 80);
  assert.equal(music.getLadderTempo(config, 1), 80);
  assert.equal(music.getLadderTempo(config, 2), 84);
  assert.equal(music.getLadderTempo(config, 9), 96);
  assert.equal(music.getLadderTempo(config, 500), 100);
  assert.equal(music.getLadderTempo({ ...config, target: 70 }, 50), 80);
});

test("treino de ouvido gera intervalos do nível escolhido", () => {
  const music = loadMusicTools();
  const sequence = [0.99, 0.5];
  const random = () => sequence.shift() ?? 0;

  const question = music.createIntervalQuestion("basico", "asc", random);
  assert.deepEqual([...question.options.map(item => item.semitones)], [4, 5, 7, 12]);
  assert.equal(question.interval.semitones, 12);
  assert.equal(question.notes[1] - question.notes[0], 12);

  const descending = music.createIntervalQuestion("avancado", "desc", () => 0);
  assert.equal(descending.options.length, 12);
  assert.equal(descending.notes[0] - descending.notes[1], 1);
  assert.equal(music.getIntervalsForLevel("desconhecido").length, 4);
});

test("coach prioriza show próximo, sequência em risco e dificuldade recorrente", () => {
  const { app, getLocalDayStartOffset } = (() => {
    const harness = createHarness();
    return { app: harness.app, getLocalDayStartOffset: harness.app.getLocalDayStartOffset };
  })();
  const today = new Date(2026, 2, 10, 12);
  const at = (dayOffset, hour = 19) =>
    getLocalDayStartOffset(dayOffset, today) + hour * 3600000;

  const sessions = [
    { duration: 1800, timestamp: at(-1), difficulty: "Pestana do F ainda abafa", instrumentId: 7 },
    { duration: 1200, timestamp: at(-3), difficulty: "pestanas no Bm", instrumentId: 7 },
    { duration: 900, timestamp: at(-5), difficulty: "Troca rápida e a pestana", instrumentId: 7 }
  ];

  const insights = app.buildPracticeInsights({
    sessionList: sessions,
    instrumentList: [{ id: 7, name: "Violão", createdAt: at(-40) }],
    goals: { weekly: 0 },
    showList: [{
      id: "show-1",
      name: "Festival",
      date: "2026-03-12",
      status: "Confirmado",
      setlist: [{ title: "Abertura" }]
    }],
    now: today
  });

  assert.deepEqual([...insights.map(item => item.type)], ["show", "streak", "difficulty"]);
  assert.equal(insights[0].title, "Festival é em 2 dias");
  assert.equal(insights[0].action.kind, "stage");
  assert.match(insights[2].title, /pestana/i);
  assert.equal(insights[2].action.instrumentId, 7);
  assert.equal(insights[2].action.examples.length, 3);
});

test("coach acolhe quem está começando e não acusa abandono sem vínculo a instrumentos", () => {
  const { app } = createHarness();
  const today = new Date(2026, 2, 10, 12);

  const empty = app.buildPracticeInsights({ now: today });
  assert.equal(empty.length, 1);
  assert.equal(empty[0].type, "welcome");

  const freeOnly = app.buildPracticeInsights({
    sessionList: [{ duration: 600, timestamp: today.getTime() - 3600000 }],
    instrumentList: [{ id: 1, name: "Baixo", createdAt: today.getTime() - 60 * 86400000 }],
    now: today
  });
  assert.ok(!freeOnly.some(item => item.type === "instrument"));

  const linked = app.buildPracticeInsights({
    sessionList: [{ duration: 600, timestamp: today.getTime() - 3600000, instrumentId: 2 }],
    instrumentList: [
      { id: 1, name: "Baixo", createdAt: today.getTime() - 60 * 86400000 },
      { id: 2, name: "Guitarra", createdAt: today.getTime() - 60 * 86400000 }
    ],
    now: today
  });
  const neglected = linked.find(item => item.type === "instrument");
  assert.ok(neglected);
  assert.match(neglected.title, /Baixo/);
});

test("dificuldade recorrente ignora palavras genéricas e casos isolados", () => {
  const { app } = createHarness();
  const now = new Date(2026, 2, 10, 12).getTime();

  assert.equal(
    app.findRecurringDifficulty([
      { duration: 60, timestamp: now, difficulty: "Muito difícil hoje" },
      { duration: 60, timestamp: now, difficulty: "Ainda muito difícil" }
    ], 0),
    null
  );
  assert.equal(
    app.findRecurringDifficulty([
      { duration: 60, timestamp: now, difficulty: "palhetada alternada" }
    ], 0),
    null
  );
  assert.equal(
    app.findRecurringDifficulty([
      { duration: 60, timestamp: now, difficulty: "palhetada alternada" },
      { duration: 60, timestamp: now, difficulty: "Palhetada no refrão" }
    ], 0).count,
    2
  );
});

test("mapa de calor cobre 26 semanas alinhadas por dia da semana", () => {
  const { app } = createHarness();
  const today = new Date(2026, 2, 10, 12); // terça-feira
  const todayStart = app.getLocalDayStartOffset(0, today);

  const { days, practicedDays } = app.buildPracticeHeatmap([
    { duration: 600, timestamp: todayStart + 3600000 },
    { duration: 3000, timestamp: todayStart + 7200000 },
    { duration: 1200, timestamp: app.getLocalDayStartOffset(-1, today) + 3600000 }
  ], today);

  assert.equal(days.length, 25 * 7 + today.getDay() + 1);
  assert.equal(new Date(days[0].dayStart).getDay(), 0);
  assert.equal(days[days.length - 1].dayStart, todayStart);
  assert.equal(days[days.length - 1].level, 4);
  assert.equal(days[days.length - 2].level, 2);
  assert.equal(practicedDays, 2);
});

test("backup leva o placar do treino de ouvido e aceita backups antigos sem ele", () => {
  const storage = new Map([
    ["sonora_ear_training", JSON.stringify({ answered: 10, correct: 7, bestStreak: 4 })]
  ]);
  const { app } = createHarness({ storage });

  assert.deepEqual(
    { ...app.createBackupSnapshot().earTraining },
    { answered: 10, correct: 7, bestStreak: 4 }
  );

  const base = {
    format: "SONORA_BACKUP",
    version: 1,
    instruments: [],
    sessions: [],
    goals: { weekly: 0, instruments: {} }
  };

  assert.throws(
    () => app.normalizeBackup({ ...base, earTraining: { answered: 1, correct: 5 } }),
    /treino de ouvido/
  );

  app.persistRestoredBackup(app.normalizeBackup(base));
  assert.deepEqual({ ...app.getEarTrainingStats() }, { answered: 10, correct: 7, bestStreak: 4 });

  app.persistRestoredBackup(
    app.normalizeBackup({ ...base, earTraining: { answered: 3, correct: 3, bestStreak: 3 } })
  );
  assert.deepEqual(
    JSON.parse(storage.get("sonora_ear_training")),
    { answered: 3, correct: 3, bestStreak: 3 }
  );
});
