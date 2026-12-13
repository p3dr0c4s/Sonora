
// ==========================================
// SONORA
// Studio Management System
// ==========================================

const INSTRUMENTS_KEY = "sonora_instruments";
const SESSIONS_KEY = "sonora_sessions";
const GOALS_KEY = "sonora_practice_goals";
const ACTIVE_SESSION_KEY = "sonora_active_session";
const SHOWS_KEY = "sonora_shows";
const EAR_TRAINING_KEY = "sonora_ear_training";

let noticeTimeout = null;

function showNotice(message, type = "success") {
  const notice = document.getElementById("appNotice");
  const messageElement = document.getElementById("noticeMessage");

  if (!notice || !messageElement) {
    console.error(message);
    return;
  }

  window.clearTimeout(noticeTimeout);
  messageElement.textContent = message;
  notice.classList.toggle("is-error", type === "error");
  notice.hidden = false;
  notice.setAttribute("role", type === "error" ? "alert" : "status");
  notice.setAttribute("aria-live", type === "error" ? "assertive" : "polite");
  noticeTimeout = window.setTimeout(
    () => { notice.hidden = true; },
    type === "error" ? 8000 : 4500
  );
}

const dismissNoticeButton = document.getElementById("dismissNotice");
if (dismissNoticeButton) {
  dismissNoticeButton.addEventListener("click", () => {
    window.clearTimeout(noticeTimeout);
    document.getElementById("appNotice").hidden = true;
  });
}

// ---------- STORAGE ----------

const storageReadErrors = new Set();
const STORAGE_LABELS = {
  [INSTRUMENTS_KEY]: "instrumentos",
  [SESSIONS_KEY]: "sessões",
  [GOALS_KEY]: "metas",
  [ACTIVE_SESSION_KEY]: "prática em andamento",
  [SHOWS_KEY]: "shows",
  [EAR_TRAINING_KEY]: "treino de ouvido"
};

function loadData(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return [];

    const data = JSON.parse(raw);
    if (!Array.isArray(data)) {
      throw new Error("O conteúdo armazenado não é uma lista.");
    }

    return data;
  } catch (error) {
    console.error("Erro ao carregar dados:", error);
    storageReadErrors.add(key);
    showNotice(
      `Não foi possível ler os dados de ${STORAGE_LABELS[key]}. Restaure um backup antes de salvar para evitar sobrescrevê-los.`,
      "error"
    );
    return [];
  }
}

let instruments = loadData(INSTRUMENTS_KEY);
let sessions = loadData(SESSIONS_KEY);
let shows = loadData(SHOWS_KEY);

function loadGoals() {
  try {
    const raw = localStorage.getItem(GOALS_KEY);
    if (raw === null) return { weekly: 0, instruments: {} };

    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("O conteúdo armazenado de metas é inválido.");
    }

    const weekly = data.weekly == null ? 0 : Number(data.weekly);
    if (!Number.isFinite(weekly) || weekly < 0) {
      throw new Error("A meta semanal armazenada é inválida.");
    }

    if (
      data.instruments != null &&
      (typeof data.instruments !== "object" || Array.isArray(data.instruments))
    ) {
      throw new Error("As metas por instrumento armazenadas são inválidas.");
    }

    const instrumentGoals = Object.create(null);
    Object.entries(data.instruments || {}).forEach(([id, value]) => {
      const target = Number(value);
      if (!Number.isFinite(target) || target < 0) {
        throw new Error("Uma meta por instrumento armazenada é inválida.");
      }
      if (target > 0) instrumentGoals[id] = target;
    });

    return { weekly, instruments: instrumentGoals };
  } catch (error) {
    console.error("Erro ao carregar metas:", error);
    storageReadErrors.add(GOALS_KEY);
    showNotice(
      "Não foi possível ler suas metas. Restaure um backup antes de salvá-las para evitar sobrescrevê-las.",
      "error"
    );
    return { weekly: 0, instruments: {} };
  }
}

let practiceGoals = loadGoals();

function saveInstruments() {
  if (!canWriteStorageKey(INSTRUMENTS_KEY)) return false;

  try {
    localStorage.setItem(INSTRUMENTS_KEY, JSON.stringify(instruments));
    return true;
  } catch (error) {
    console.error(error);
    showNotice("Não foi possível salvar. O armazenamento pode estar cheio.", "error");
    return false;
  }
}

function saveSessions() {
  if (!canWriteStorageKey(SESSIONS_KEY)) return false;

  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    return true;
  } catch (error) {
    console.error(error);
    showNotice("Não foi possível salvar o histórico.", "error");
    return false;
  }
}

function saveGoals() {
  if (!canWriteStorageKey(GOALS_KEY)) return false;

  try {
    localStorage.setItem(GOALS_KEY, JSON.stringify(practiceGoals));
    return true;
  } catch (error) {
    console.error(error);
    showNotice("Não foi possível salvar suas metas.", "error");
    return false;
  }
}

function saveShows(nextShows = shows) {
  if (!canWriteStorageKey(SHOWS_KEY)) return false;

  try {
    localStorage.setItem(SHOWS_KEY, JSON.stringify(nextShows));
    shows = nextShows;
    return true;
  } catch (error) {
    console.error(error);
    showNotice("Não foi possível salvar os shows.", "error");
    return false;
  }
}

function canWriteStorageKey(key) {
  if (!storageReadErrors.has(key)) return true;

  showNotice(
    `Os dados de ${STORAGE_LABELS[key]} não foram lidos. Restaure um backup antes de salvar.`,
    "error"
  );
  return false;
}

// ---------- ELEMENTS ----------

const timerDisplay = document.getElementById("timer");

const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");
const resetButton = document.getElementById("resetButton");
const finishButton = document.getElementById("finishButton");
const sessionMode = document.getElementById("sessionMode");
const plannedPracticeFields = document.getElementById("plannedPracticeFields");
const plannedInstrument = document.getElementById("plannedInstrument");
const plannedObjective = document.getElementById("plannedObjective");
const plannedContent = document.getElementById("plannedContent");
const sessionDetailsForm = document.getElementById("sessionDetailsForm");
const freeSessionDetails = document.getElementById("freeSessionDetails");
const sessionInstrument = document.getElementById("sessionInstrument");
const sessionObjective = document.getElementById("sessionObjective");
const sessionContent = document.getElementById("sessionContent");
const sessionDifficulty = document.getElementById("sessionDifficulty");
const sessionNotes = document.getElementById("sessionNotes");
const cancelSessionDetails = document.getElementById("cancelSessionDetails");
const timerControls = document.querySelector(".timer-controls");
const practicePlaylistElement = document.getElementById("practicePlaylist");
const metronomeBpmInput = document.getElementById("metronomeBpm");
const toggleMetronomeButton = document.getElementById("toggleMetronome");
const metronomeStatus = document.getElementById("metronomeStatus");
const metronomeBeatIndicator = document.getElementById("metronomeBeatIndicator");
const metronomeHelp = document.getElementById("metronomeHelp");
const chordSelector = document.getElementById("chordSelector");
const chordDiagram = document.getElementById("chordDiagram");
const chordProgression = document.getElementById("chordProgression");
const metronomeMeterSelect = document.getElementById("metronomeMeter");
const speedLadderToggle = document.getElementById("speedLadderToggle");
const speedLadderFields = document.getElementById("speedLadderFields");
const speedLadderStepInput = document.getElementById("speedLadderStep");
const speedLadderBarsInput = document.getElementById("speedLadderBars");
const speedLadderTargetInput = document.getElementById("speedLadderTarget");

const PRACTICE_PLAYLIST = Object.freeze([
  { title: "Hallelujah", artist: "Jeff Buckley", bpm: 56 },
  { title: "Let It Be", artist: "The Beatles", bpm: 71 },
  { title: "Wonderwall", artist: "Oasis", bpm: 87 },
  { title: "Back in Black", artist: "AC/DC", bpm: 92 },
  { title: "Another One Bites the Dust", artist: "Queen", bpm: 110 },
  { title: "Billie Jean", artist: "Michael Jackson", bpm: 117 },
  { title: "Seven Nation Army", artist: "The White Stripes", bpm: 124 },
  { title: "Feel Good Inc.", artist: "Gorillaz", bpm: 139 },
  { title: "Don't Stop Me Now", artist: "Queen", bpm: 156 },
  { title: "Take On Me", artist: "a-ha", bpm: 169 }
]);

const PRACTICE_ROUTINES = Object.freeze([
  {
    id: "warmup",
    title: "Aquecimento",
    duration: 10,
    objective: "Preparar mãos, postura e ouvido",
    content: "5 minutos de exercícios leves, 3 minutos de escalas em andamento confortável e 2 minutos de respiração e atenção ao som."
  },
  {
    id: "technique",
    title: "Técnica focada",
    duration: 25,
    objective: "Resolver uma dificuldade técnica",
    content: "Aquecer por 5 minutos, praticar o trecho difícil em velocidade lenta por 15 minutos e fechar com 5 minutos em tempo real."
  },
  {
    id: "repertoire",
    title: "Repertório",
    duration: 35,
    objective: "Consolidar uma música",
    content: "Revisar a estrutura por 5 minutos, treinar as partes difíceis por 20 minutos e tocar a música inteira duas vezes sem interromper."
  }
]);

const CHORD_LIBRARY = Object.freeze([
  { name: "C", description: "Dó maior", frets: ["x", 3, 2, 0, 1, 0], fingers: ["", 3, 2, "", 1, ""] },
  { name: "G", description: "Sol maior", frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, "", "", "", 3] },
  { name: "D", description: "Ré maior", frets: ["x", "x", 0, 2, 3, 2], fingers: ["", "", "", 1, 3, 2] },
  { name: "A", description: "Lá maior", frets: ["x", 0, 2, 2, 2, 0], fingers: ["", "", 1, 2, 3, ""] },
  { name: "E", description: "Mi maior", frets: [0, 2, 2, 1, 0, 0], fingers: ["", 2, 3, 1, "", ""] },
  { name: "Am", description: "Lá menor", frets: ["x", 0, 2, 2, 1, 0], fingers: ["", "", 2, 3, 1, ""] },
  { name: "Em", description: "Mi menor", frets: [0, 2, 2, 0, 0, 0], fingers: ["", 2, 3, "", "", ""] },
  { name: "Dm", description: "Ré menor", frets: ["x", "x", 0, 2, 3, 1], fingers: ["", "", "", 2, 3, 1] },
  { name: "F", description: "Fá maior (pestana)", frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1] }
]);

const PRACTICE_CHORD_PROGRESSION = ["C", "G", "Am", "F"];
let playlistPracticeTrack = null;
let metronomeAudioContext = null;
let metronomeScheduler = null;
let metronomeNextBeatAt = 0;
let metronomeBeatIndex = 0;
let metronomeActive = false;
let metronomeGeneration = 0;
let playlistMetronomeMuted = false;
const instrumentForm = document.getElementById("instrumentForm");
const instrumentList = document.getElementById("instrumentList");
const instrumentSearch = document.getElementById("instrumentSearch");
const instrumentFilter = document.getElementById("instrumentFilter");
const instrumentConditionFilter = document.getElementById("instrumentConditionFilter");
const instrumentSort = document.getElementById("instrumentSort");
const instrumentImageInput = document.getElementById("instrumentImage");

const sessionHistory = document.getElementById("sessionHistory");

const dashboardView = document.getElementById("dashboardView");
const instrumentDetailView = document.getElementById("instrumentDetailView");
const backToInstruments = document.getElementById("backToInstruments");

const instrumentDetailsForm = document.getElementById("instrumentDetailsForm");
const maintenanceForm = document.getElementById("maintenanceForm");

let selectedInstrumentId = null;

// ---------- DATE HELPERS ----------

function getLocalDayStart(date = new Date()) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime();
}

function getLocalDayStartOffset(dayOffset, date = new Date()) {
  const shiftedDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  shiftedDate.setDate(shiftedDate.getDate() + dayOffset);
  return shiftedDate.getTime();
}

function getSessionTimestamp(session) {
  if (Number.isFinite(Number(session.timestamp)) && session.timestamp > 0) {
    return Number(session.timestamp);
  }

  // Compatibilidade com sessões antigas:
  // dd/mm/yyyy, hh:mm:ss

  const match = String(session.date || "").match(
    /^(\d{2})\/(\d{2})\/(\d{4})(?:,\s*(\d{2}):(\d{2}):(\d{2}))?/
  );

  if (match) {
    return new Date(
      Number(match[3]),
      Number(match[2]) - 1,
      Number(match[1]),
      Number(match[4] || 0),
      Number(match[5] || 0),
      Number(match[6] || 0)
    ).getTime();
  }

  const parsed = new Date(session.date).getTime();

  return Number.isFinite(parsed) ? parsed : null;
}

function formatDate(timestamp) {
  if (!timestamp) return "Data não disponível";

  return new Date(timestamp).toLocaleDateString("pt-BR");
}

function formatRelativeTime(timestamp) {
  if (!timestamp) return "Data não disponível";

  const difference = Date.now() - timestamp;

  if (difference < 60000 && difference >= 0) {
    return "Agora mesmo";
  }

  if (difference < 3600000 && difference >= 0) {
    return `Há ${Math.floor(difference / 60000)} min`;
  }

  if (difference < 86400000 && difference >= 0) {
    return `Há ${Math.floor(difference / 3600000)} h`;
  }

  return formatDate(timestamp);
}

// ---------- TIMER ----------

let elapsedSeconds = 0;
let timerInterval = null;
let timerStartedAt = null;
let sessionActive = false;
let pendingSessionPlan = null;
let activeSessionStorageUnreadable = false;

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(remainingSeconds).padStart(2, "0")
  ].join(":");
}

function updateTimerDisplay() {
  if (timerDisplay) {
    timerDisplay.textContent = formatTime(elapsedSeconds);
  }
}

function updateMetronomeControls(isActive, status = isActive ? "Ligado" : "Desligado") {
  if (metronomeStatus) {
    metronomeStatus.textContent = status;
    metronomeStatus.classList.toggle("is-playing", isActive);
  }
  if (toggleMetronomeButton) {
    toggleMetronomeButton.textContent = isActive ? "Desligar clique" : "Ligar clique";
    toggleMetronomeButton.setAttribute("aria-pressed", String(isActive));
  }
  if (!isActive && metronomeBeatIndicator) {
    metronomeBeatIndicator.classList.remove("is-beating");
  }
}

function playMetronomeClick(context, beatTime, isDownbeat, onBeat) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const volume = isDownbeat ? 0.6 : 0.35;

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(isDownbeat ? 1320 : 880, beatTime);
  gain.gain.setValueAtTime(0.0001, beatTime);
  gain.gain.exponentialRampToValueAtTime(volume, beatTime + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, beatTime + 0.05);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(beatTime);
  oscillator.stop(beatTime + 0.055);

  const visualDelay = Math.max(0, (beatTime - context.currentTime) * 1000);
  window.setTimeout(() => {
    if (!metronomeActive) return;
    if (onBeat) onBeat();
    if (!metronomeBeatIndicator) return;
    metronomeBeatIndicator.classList.toggle("is-downbeat", isDownbeat);
    metronomeBeatIndicator.classList.add("is-beating");
    window.setTimeout(
      () => metronomeBeatIndicator.classList.remove("is-beating"),
      100
    );
  }, visualDelay);
}

// Quanto de clique é agendado à frente, em segundos. Em aba oculta, os
// navegadores limitam setInterval a cerca de 1 disparo por segundo; com 0,1 s
// de janela, cliques deixavam de ser agendados e o pulso falhava.
const METRONOME_LOOKAHEAD_VISIBLE_S = 0.1;
const METRONOME_LOOKAHEAD_HIDDEN_S = 1.2;

function getMetronomeLookahead(isHidden) {
  return isHidden ? METRONOME_LOOKAHEAD_HIDDEN_S : METRONOME_LOOKAHEAD_VISIBLE_S;
}

function stopMetronome() {
  metronomeGeneration += 1;
  metronomeActive = false;
  clearInterval(metronomeScheduler);
  metronomeScheduler = null;
  const context = metronomeAudioContext;
  metronomeAudioContext = null;
  if (context && context.state !== "closed") {
    context.close().catch(error => {
      console.error("Erro ao fechar o metrônomo:", error);
    });
  }
  updateMetronomeControls(false);
}

const METRONOME_METERS = [2, 3, 4, 6];

// Lê compasso e escada de andamento da tela. Devolve null (com aviso) se a
// escada estiver ligada com valores inválidos.
function readMetronomeOptions(startTempo) {
  const meter = Number(metronomeMeterSelect?.value);
  const beatsPerBar = METRONOME_METERS.includes(meter) ? meter : 4;

  if (!speedLadderToggle?.checked) return { beatsPerBar, ladder: null };

  const step = Number(speedLadderStepInput?.value);
  const barsPerStep = Number(speedLadderBarsInput?.value);
  const target = Number(speedLadderTargetInput?.value);
  if (
    !Number.isInteger(step) || step < 1 || step > 20 ||
    !Number.isInteger(barsPerStep) || barsPerStep < 1 || barsPerStep > 32 ||
    !Number.isInteger(target) || target > 240
  ) {
    showNotice("Revise a escada: subir de 1 a 20 BPM, a cada 1 a 32 compassos, até no máximo 240 BPM.", "error");
    return null;
  }
  if (target <= startTempo) {
    showNotice("O alvo da escada precisa ser maior que o andamento inicial.", "error");
    return null;
  }

  return { beatsPerBar, ladder: { start: startTempo, target, step, barsPerStep } };
}

function getScheduledTempo(options, beatsScheduled, fallbackTempo) {
  if (!options.ladder || !window.SONORA_MUSIC) return fallbackTempo;
  return window.SONORA_MUSIC.getLadderTempo(
    options.ladder,
    Math.floor(beatsScheduled / options.beatsPerBar)
  );
}

function startMetronome(bpm) {
  const tempo = Number(bpm);
  if (!Number.isInteger(tempo) || tempo < 40 || tempo > 240) {
    showNotice("Escolha um andamento entre 40 e 240 BPM.", "error");
    return false;
  }

  const options = readMetronomeOptions(tempo);
  if (!options) return false;

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    showNotice("Este navegador não oferece suporte ao metrônomo de áudio.", "error");
    return false;
  }

  stopMetronome();
  const generation = metronomeGeneration;

  try {
    const context = new AudioContextConstructor();
    metronomeAudioContext = context;
    metronomeActive = true;
    metronomeBeatIndex = 0;
    if (metronomeBpmInput) metronomeBpmInput.value = String(tempo);
    updateMetronomeControls(true, "Iniciando");
    if (metronomeHelp) {
      metronomeHelp.textContent = options.ladder
        ? `Escada ligada: de ${tempo} até ${options.ladder.target} BPM, subindo ${options.ladder.step} BPM a cada ${options.ladder.barsPerStep} compasso(s).`
        : "O primeiro tempo de cada compasso recebe um clique mais marcado.";
    }

    let shownTempo = tempo;
    let targetAnnounced = false;

    context.resume().then(() => {
      if (generation !== metronomeGeneration || !metronomeActive) return;
      metronomeNextBeatAt = context.currentTime + 0.03;
      updateMetronomeControls(true, options.ladder ? `Escada · ${tempo} BPM` : "Ligado");
      metronomeScheduler = setInterval(() => {
        const lookahead = getMetronomeLookahead(
          typeof document !== "undefined" && document.hidden === true
        );
        while (metronomeNextBeatAt < context.currentTime + lookahead) {
          const beatTempo = getScheduledTempo(options, metronomeBeatIndex, tempo);
          const isDownbeat = metronomeBeatIndex % options.beatsPerBar === 0;
          const onBeat = options.ladder && isDownbeat && beatTempo !== shownTempo
            ? () => {
              if (generation !== metronomeGeneration) return;
              shownTempo = beatTempo;
              if (metronomeStatus) metronomeStatus.textContent = `Escada · ${beatTempo} BPM`;
              if (beatTempo === options.ladder.target && !targetAnnounced) {
                targetAnnounced = true;
                showNotice(`Alvo de ${beatTempo} BPM alcançado. Mantenha o pulso por mais alguns compassos.`);
              }
            }
            : null;
          playMetronomeClick(context, metronomeNextBeatAt, isDownbeat, onBeat);
          metronomeNextBeatAt += 60 / beatTempo;
          metronomeBeatIndex += 1;
        }
      }, 25);
    }).catch(error => {
      if (generation !== metronomeGeneration) return;
      console.error("Não foi possível iniciar o metrônomo:", error);
      stopMetronome();
      showNotice("Não foi possível iniciar o clique de áudio.", "error");
    });
    return true;
  } catch (error) {
    console.error("Não foi possível criar o metrônomo:", error);
    stopMetronome();
    showNotice("Não foi possível iniciar o clique de áudio.", "error");
    return false;
  }
}

function loadActiveSession() {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (raw === null) return null;

    const state = JSON.parse(raw);
    const plan = state?.plan;
    if (
      !state ||
      typeof state !== "object" ||
      state.version !== 1 ||
      !Number.isSafeInteger(state.elapsedSeconds) ||
      state.elapsedSeconds < 0 ||
      (state.startedAt !== null &&
        (!Number.isFinite(state.startedAt) || state.startedAt <= 0)) ||
      !plan ||
      !["free", "planned"].includes(plan.mode)
    ) {
      throw new Error("O estado armazenado da prática é inválido.");
    }

    if (
      plan.metronomeBpm != null &&
      (!Number.isInteger(plan.metronomeBpm) ||
        plan.metronomeBpm < 40 ||
        plan.metronomeBpm > 240)
    ) {
      throw new Error("O andamento do metrônomo armazenado é inválido.");
    }

    if (
      plan.mode === "planned" &&
      (!["string", "number"].includes(typeof plan.instrumentId) ||
        !String(plan.instrumentName || "").trim() ||
        !String(plan.objective || "").trim() ||
        !String(plan.content || "").trim())
    ) {
      throw new Error("O plano da prática armazenada é inválido.");
    }

    return state;
  } catch (error) {
    console.error("Erro ao recuperar prática em andamento:", error);
    activeSessionStorageUnreadable = true;
    showNotice(
      "Não foi possível recuperar a prática em andamento. Redefina o cronômetro para descartar o estado inválido.",
      "error"
    );
    return null;
  }
}

function persistActiveSession() {
  if (activeSessionStorageUnreadable) return false;

  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify({
      version: 1,
      elapsedSeconds,
      startedAt: timerStartedAt,
      plan: pendingSessionPlan || { mode: "free" }
    }));
    return true;
  } catch (error) {
    console.error("Erro ao salvar prática em andamento:", error);
    showNotice(
      "Não foi possível salvar a prática em andamento neste navegador.",
      "error"
    );
    return false;
  }
}

function clearActiveSession() {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
    activeSessionStorageUnreadable = false;
    return true;
  } catch (error) {
    console.error("Erro ao limpar prática em andamento:", error);
    showNotice(
      "Não foi possível limpar a prática em andamento do armazenamento local.",
      "error"
    );
    return false;
  }
}

function startTimer() {
  if (timerInterval !== null) return;
  if (activeSessionStorageUnreadable) {
    showNotice(
      "Redefina o cronômetro antes de iniciar uma nova prática.",
      "error"
    );
    return;
  }

  const isResumingPractice = sessionActive;
  const metronomeWasActive = metronomeActive;

  if (!sessionActive && sessionMode?.value === "planned") {
    const instrument = instruments.find(
      item => String(item.id) === plannedInstrument.value
    );

    if (!instrument || !plannedObjective.value.trim() || !plannedContent.value.trim()) {
      showNotice("Preencha o instrumento, o objetivo e o conteúdo da prática planejada.", "error");
      return;
    }

    const playlistBpm = playlistPracticeTrack
      ? Number(metronomeBpmInput?.value)
      : null;
    if (
      playlistPracticeTrack &&
      (!Number.isInteger(playlistBpm) || playlistBpm < 40 || playlistBpm > 240)
    ) {
      showNotice("Escolha um andamento entre 40 e 240 BPM.", "error");
      return;
    }

    pendingSessionPlan = {
      mode: "planned",
      instrumentId: instrument.id,
      instrumentName: instrument.name,
      objective: plannedObjective.value.trim(),
      content: plannedContent.value.trim(),
      playlistTitle: playlistPracticeTrack?.title || "",
      playlistArtist: playlistPracticeTrack?.artist || "",
      metronomeBpm: playlistPracticeTrack && !playlistMetronomeMuted
        ? playlistBpm
        : metronomeWasActive
          ? Number(metronomeBpmInput?.value)
          : null
    };
  } else if (!sessionActive) {
    pendingSessionPlan = {
      mode: "free",
      metronomeBpm: metronomeWasActive
        ? Number(metronomeBpmInput?.value)
        : null
    };
  }

  sessionActive = true;
  if (sessionMode) sessionMode.disabled = true;
  if (plannedInstrument) plannedInstrument.disabled = true;
  if (plannedObjective) plannedObjective.disabled = true;
  if (plannedContent) plannedContent.disabled = true;

  timerStartedAt = Date.now() - (elapsedSeconds * 1000);
  persistActiveSession();
  timerInterval = setInterval(() => {
    elapsedSeconds = Math.max(
      elapsedSeconds,
      Math.floor((Date.now() - timerStartedAt) / 1000)
    );
    updateTimerDisplay();
  }, 250);
  if (
    pendingSessionPlan?.metronomeBpm &&
    ((playlistPracticeTrack && !playlistMetronomeMuted) ||
      isResumingPractice ||
      metronomeWasActive) &&
    !metronomeActive
  ) {
    startMetronome(pendingSessionPlan.metronomeBpm);
  }

  acquireWakeLock();
}

// ---------- TELA SEMPRE LIGADA ----------
// Mantém a tela acesa enquanto o cronômetro está rodando. O navegador libera
// o bloqueio sozinho quando a aba é ocultada; por isso ele é pedido de novo
// ao voltar para a aba.

let wakeLockSentinel = null;

async function acquireWakeLock() {
  if (typeof navigator === "undefined" || !navigator.wakeLock) return;
  if (wakeLockSentinel || document.visibilityState === "hidden") return;

  try {
    const sentinel = await navigator.wakeLock.request("screen");
    if (timerInterval === null) {
      // O cronômetro foi pausado enquanto o pedido estava em andamento.
      sentinel.release().catch(() => {});
      return;
    }
    wakeLockSentinel = sentinel;
    sentinel.addEventListener("release", () => {
      if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
    });
  } catch (error) {
    console.warn("Não foi possível manter a tela ligada:", error);
  }
}

function releaseWakeLock() {
  const sentinel = wakeLockSentinel;
  wakeLockSentinel = null;
  if (sentinel) sentinel.release().catch(() => {});
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && timerInterval !== null) {
    acquireWakeLock();
  }
});

function pauseTimer({ persist = true } = {}) {
  releaseWakeLock();
  if (timerStartedAt !== null) {
    elapsedSeconds = Math.max(
      elapsedSeconds,
      Math.floor((Date.now() - timerStartedAt) / 1000)
    );
    timerStartedAt = null;
    updateTimerDisplay();
  }
  clearInterval(timerInterval);
  timerInterval = null;
  if (metronomeActive) stopMetronome();
  if (persist && sessionActive) persistActiveSession();
}

function resetTimer() {
  pauseTimer({ persist: false });
  elapsedSeconds = 0;
  timerStartedAt = null;
  sessionActive = false;
  pendingSessionPlan = null;
  playlistPracticeTrack = null;
  playlistMetronomeMuted = false;
  clearActiveSession();
  if (sessionMode) sessionMode.disabled = false;
  if (plannedInstrument) plannedInstrument.disabled = false;
  if (plannedObjective) plannedObjective.disabled = false;
  if (plannedContent) plannedContent.disabled = false;
  if (sessionDetailsForm) {
    sessionDetailsForm.hidden = true;
    sessionDetailsForm.reset();
  }
  if (timerControls) timerControls.hidden = false;
  if (metronomeHelp) {
    metronomeHelp.textContent =
      "Selecione uma faixa da playlist para iniciar o clique junto com o treino.";
  }
  updateTimerDisplay();
}

function restoreActiveSession() {
  const state = loadActiveSession();
  if (!state) return;

  const now = Date.now();
  timerStartedAt = state.startedAt !== null && state.startedAt > now
    ? now - (state.elapsedSeconds * 1000)
    : state.startedAt;
  elapsedSeconds = timerStartedAt === null
    ? state.elapsedSeconds
    : Math.max(
      state.elapsedSeconds,
      Math.floor((now - timerStartedAt) / 1000)
    );
  pendingSessionPlan = state.plan;
  sessionActive = true;
  playlistPracticeTrack = state.plan.playlistTitle
    ? PRACTICE_PLAYLIST.find(song => song.title === state.plan.playlistTitle) || null
    : null;
  if (state.plan.metronomeBpm && metronomeBpmInput) {
    metronomeBpmInput.value = String(state.plan.metronomeBpm);
  }
  if (state.plan.metronomeBpm && metronomeHelp) {
    metronomeHelp.textContent =
      `Clique pausado em ${state.plan.metronomeBpm} BPM. Ele volta ao retomar a sessão ou pelo botão “Ligar clique”.`;
    updateMetronomeControls(false, "Pausado");
  }

  if (sessionMode) {
    sessionMode.value = state.plan.mode;
    sessionMode.dispatchEvent(new Event("change"));
    sessionMode.disabled = true;
  }
  if (state.plan.mode === "planned") {
    if (plannedInstrument) plannedInstrument.value = String(state.plan.instrumentId);
    if (plannedObjective) plannedObjective.value = state.plan.objective;
    if (plannedContent) plannedContent.value = state.plan.content;
  }
  if (plannedInstrument) plannedInstrument.disabled = true;
  if (plannedObjective) plannedObjective.disabled = true;
  if (plannedContent) plannedContent.disabled = true;

  updateTimerDisplay();
  if (timerStartedAt !== null) {
    timerInterval = setInterval(() => {
      elapsedSeconds = Math.max(
        elapsedSeconds,
        Math.floor((Date.now() - timerStartedAt) / 1000)
      );
      updateTimerDisplay();
    }, 250);
  }

  if (timerStartedAt !== null) acquireWakeLock();
  showNotice("Prática em andamento recuperada.");
}

function finishSession() {
  pauseTimer();

  if (elapsedSeconds < 1) {
    showNotice("Inicie uma sessão antes de finalizá-la.", "error");
    return;
  }

  const isPlanned = pendingSessionPlan?.mode === "planned";
  if (freeSessionDetails) freeSessionDetails.hidden = isPlanned;

  if (isPlanned) {
    sessionInstrument.value = String(pendingSessionPlan.instrumentId);
    sessionObjective.value = pendingSessionPlan.objective;
    sessionContent.value = pendingSessionPlan.content;
  } else {
    sessionInstrument.value = "";
    sessionObjective.value = "";
    sessionContent.value = "";
  }

  if (sessionDetailsForm) sessionDetailsForm.hidden = false;
  if (timerControls) timerControls.hidden = true;
  sessionDifficulty?.focus();
}

function saveFinishedSession(event) {
  event.preventDefault();

  const now = Date.now();
  const instrument = pendingSessionPlan?.mode === "planned"
    ? instruments.find(item => item.id === pendingSessionPlan.instrumentId)
    : instruments.find(item => String(item.id) === sessionInstrument.value);

  const newSession = {
    id: now,
    duration: elapsedSeconds,
    timestamp: now,
    date: new Date(now).toLocaleString("pt-BR"),
    mode: pendingSessionPlan?.mode || "free",
    instrumentId: instrument?.id || null,
    instrumentName: instrument?.name || "",
    objective: pendingSessionPlan?.mode === "planned"
      ? pendingSessionPlan.objective
      : sessionObjective.value.trim(),
    content: pendingSessionPlan?.mode === "planned"
      ? pendingSessionPlan.content
      : sessionContent.value.trim(),
    difficulty: sessionDifficulty.value.trim(),
    notes: sessionNotes.value.trim()
  };

  sessions.unshift(newSession);

  if (!saveSessions()) {
    sessions.shift();
    return;
  }

  resetTimer();

  renderHistory();
  updateDashboard();
  renderStudioOverview();
  renderGoalProgress();

  showNotice("Sessão salva no seu histórico.");
}

if (startButton) startButton.addEventListener("click", startTimer);
if (pauseButton) pauseButton.addEventListener("click", pauseTimer);
if (resetButton) resetButton.addEventListener("click", resetTimer);
if (finishButton) finishButton.addEventListener("click", finishSession);
if (sessionDetailsForm) {
  sessionDetailsForm.addEventListener("submit", saveFinishedSession);
}
if (cancelSessionDetails) {
  cancelSessionDetails.addEventListener("click", () => {
    if (sessionDetailsForm) sessionDetailsForm.hidden = true;
    if (timerControls) timerControls.hidden = false;
    startTimer();
  });
}
if (sessionMode) {
  sessionMode.addEventListener("change", () => {
    const isPlanned = sessionMode.value === "planned";
    if (plannedPracticeFields) plannedPracticeFields.hidden = !isPlanned;
    if (plannedInstrument) plannedInstrument.required = isPlanned;
    if (plannedObjective) plannedObjective.required = isPlanned;
    if (plannedContent) plannedContent.required = isPlanned;
    if (!isPlanned && !sessionActive) playlistPracticeTrack = null;
  });
}

function addChordSvgElement(svg, name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attributes).forEach(([attribute, value]) => {
    element.setAttribute(attribute, value);
  });
  svg.appendChild(element);
  return element;
}

function renderChordDiagram(chord) {
  if (!chordDiagram) return;
  chordDiagram.replaceChildren();

  const title = document.createElement("h4");
  title.textContent = `${chord.name} · ${chord.description}`;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 180 170");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    `Diagrama do acorde ${chord.description}. Posições ${chord.frets.join("-")}.`
  );

  const firstStringX = 30;
  const stringSpacing = 24;
  const firstFretY = 30;
  const fretSpacing = 28;

  for (let string = 0; string < 6; string += 1) {
    const x = firstStringX + string * stringSpacing;
    addChordSvgElement(svg, "line", {
      x1: x,
      y1: firstFretY,
      x2: x,
      y2: firstFretY + fretSpacing * 4,
      stroke: "currentColor",
      "stroke-width": string === 0 || string === 5 ? 2 : 1.4
    });

    const position = chord.frets[string];
    if (position === "x" || position === 0) {
      const marker = document.createElementNS("http://www.w3.org/2000/svg", "text");
      marker.setAttribute("x", x);
      marker.setAttribute("y", "20");
      marker.setAttribute("text-anchor", "middle");
      marker.setAttribute("fill", "currentColor");
      marker.setAttribute("font-size", "14");
      marker.textContent = position === "x" ? "×" : "○";
      svg.appendChild(marker);
      continue;
    }

    const y = firstFretY + (position - 0.5) * fretSpacing;
    addChordSvgElement(svg, "circle", {
      cx: x,
      cy: y,
      r: 8,
      fill: "var(--accent)"
    });
    if (chord.fingers[string]) {
      const finger = document.createElementNS("http://www.w3.org/2000/svg", "text");
      finger.setAttribute("x", x);
      finger.setAttribute("y", y + 3);
      finger.setAttribute("text-anchor", "middle");
      finger.setAttribute("fill", "#17150f");
      finger.setAttribute("font-size", "8");
      finger.setAttribute("font-weight", "700");
      finger.textContent = String(chord.fingers[string]);
      svg.appendChild(finger);
    }
  }

  for (let fret = 0; fret <= 4; fret += 1) {
    const y = firstFretY + fret * fretSpacing;
    addChordSvgElement(svg, "line", {
      x1: firstStringX,
      y1: y,
      x2: firstStringX + stringSpacing * 5,
      y2: y,
      stroke: "currentColor",
      "stroke-width": fret === 0 ? 4 : 1.4
    });
  }

  const positions = document.createElement("p");
  positions.textContent = `Da 6ª à 1ª corda: ${chord.frets.join("-")}`;
  const fingers = document.createElement("p");
  fingers.textContent = "Os números nos pontos indicam os dedos.";
  chordDiagram.append(title, svg, positions, fingers);
}

function selectPracticeChord(name) {
  const chord = CHORD_LIBRARY.find(item => item.name === name);
  if (!chord) return;

  chordSelector?.querySelectorAll(".chord-choice").forEach(button => {
    const isSelected = button.dataset.chord === chord.name;
    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  renderChordDiagram(chord);
}

function renderChordGuide() {
  if (!chordSelector || !chordDiagram || !chordProgression) return;
  chordSelector.replaceChildren();
  chordProgression.replaceChildren();

  const progressionLabel = document.createElement("span");
  progressionLabel.textContent = "Progressão sugerida · 4 tempos por acorde:";
  chordProgression.appendChild(progressionLabel);

  PRACTICE_CHORD_PROGRESSION.forEach((name, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.setAttribute("aria-label", `Mostrar acorde ${name}`);
    button.addEventListener("click", () => selectPracticeChord(name));
    chordProgression.appendChild(button);
    if (index < PRACTICE_CHORD_PROGRESSION.length - 1) {
      const separator = document.createElement("span");
      separator.setAttribute("aria-hidden", "true");
      separator.textContent = "→";
      chordProgression.appendChild(separator);
    }
  });

  CHORD_LIBRARY.forEach(chord => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chord-choice";
    button.textContent = chord.name;
    button.dataset.chord = chord.name;
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", `${chord.name}: ${chord.description}`);
    button.addEventListener("click", () => selectPracticeChord(chord.name));
    chordSelector.appendChild(button);
  });

  selectPracticeChord(PRACTICE_CHORD_PROGRESSION[0]);
}

function getPracticeTempoLabel(bpm) {
  if (bpm < 80) return "Lento";
  if (bpm < 130) return "Moderado";
  return "Rápido";
}

function renderPracticePlaylist() {
  if (!practicePlaylistElement) return;
  practicePlaylistElement.replaceChildren();

  PRACTICE_PLAYLIST.forEach(song => {
    const track = document.createElement("article");
    track.className = "practice-track";

    const tempo = document.createElement("strong");
    tempo.className = "practice-track-bpm";
    tempo.textContent = String(song.bpm);
    const bpmLabel = document.createElement("span");
    bpmLabel.textContent = "BPM";
    tempo.appendChild(bpmLabel);

    const information = document.createElement("div");
    information.className = "practice-track-info";
    const title = document.createElement("h4");
    title.textContent = song.title;
    const artist = document.createElement("p");
    artist.textContent = song.artist;
    const speed = document.createElement("span");
    speed.className = "practice-track-speed";
    speed.textContent = getPracticeTempoLabel(song.bpm);
    information.append(title, artist, speed);

    const prepareButton = document.createElement("button");
    prepareButton.type = "button";
    prepareButton.className = "btn btn-secondary";
    prepareButton.textContent = "Preparar sessão";
    prepareButton.setAttribute(
      "aria-label",
      `Preparar sessão de ${song.title} a ${song.bpm} BPM`
    );
    prepareButton.addEventListener("click", () => preparePlaylistPractice(song));

    track.append(tempo, information, prepareButton);
    practicePlaylistElement.appendChild(track);
  });
}

function updatePlaylistPracticePlan(song, bpm) {
  if (plannedObjective) {
    plannedObjective.value = `Treinar ${song.title} em ${bpm} BPM`;
  }
  if (plannedContent) {
    plannedContent.value =
      `Faixa: ${song.title} — ${song.artist}. Use um metrônomo em ${bpm} BPM, ` +
      "mantenha o pulso estável e aumente o andamento aos poucos quando estiver confortável.";
  }
}

function preparePlaylistPractice(song) {
  if (sessionActive) {
    showNotice("Finalize ou reinicie a prática atual antes de escolher uma faixa.", "error");
    return;
  }

  playlistPracticeTrack = song;
  playlistMetronomeMuted = false;
  if (metronomeBpmInput) metronomeBpmInput.value = String(song.bpm);
  if (sessionMode) {
    sessionMode.value = "planned";
    sessionMode.dispatchEvent(new Event("change"));
  }
  updatePlaylistPracticePlan(song, song.bpm);
  if (metronomeHelp) {
    metronomeHelp.textContent =
      `O clique vai iniciar automaticamente em ${song.bpm} BPM quando você começar a sessão.`;
  }
  if (plannedInstrument) {
    const selectedInstrument = instruments.find(
      instrument => String(instrument.id) === plannedInstrument.value
    );
    if (!selectedInstrument) {
      plannedInstrument.value = instruments.length === 1
        ? String(instruments[0].id)
        : "";
    }
  }

  document.getElementById("studies")?.scrollIntoView({ behavior: "smooth" });
  if (instruments.length === 0) {
    showNotice("Plano preenchido. Cadastre um instrumento para iniciar a prática planejada.", "error");
    return;
  }
  if (plannedInstrument && !plannedInstrument.value) {
    plannedInstrument.focus();
    showNotice("Plano preenchido. Selecione o instrumento antes de iniciar.");
    return;
  }
  showNotice("Plano preenchido. Inicie o cronômetro quando estiver pronto.");
}

if (metronomeBpmInput) {
  metronomeBpmInput.addEventListener("change", () => {
    const bpm = Number(metronomeBpmInput.value);
    if (!Number.isInteger(bpm) || bpm < 40 || bpm > 240) {
      showNotice("Escolha um andamento entre 40 e 240 BPM.", "error");
      return;
    }

    if (playlistPracticeTrack) {
      playlistPracticeTrack = { ...playlistPracticeTrack, bpm };
      updatePlaylistPracticePlan(playlistPracticeTrack, bpm);
    }
    if (metronomeActive) startMetronome(bpm);
    if (sessionActive && pendingSessionPlan) {
      pendingSessionPlan.metronomeBpm = bpm;
      persistActiveSession();
    }
  });
}

// ---------- TAP TEMPO ----------

const TAP_TEMPO_MAX_GAP_MS = 2000;
let tapTimestamps = [];

// Recebe os instantes (ms) dos toques e devolve o BPM pela média dos
// intervalos dos 8 toques mais recentes, limitado a 40–240.
function calculateTapTempo(timestamps) {
  const recent = timestamps.slice(-8);
  if (recent.length < 2) return null;

  const intervals = recent.slice(1).map((time, index) => time - recent[index]);
  const averageInterval =
    intervals.reduce((total, value) => total + value, 0) / intervals.length;
  if (!(averageInterval > 0)) return null;

  const bpm = Math.round(60000 / averageInterval);
  return Math.min(240, Math.max(40, bpm));
}

const tapTempoButton = document.getElementById("tapTempo");
if (tapTempoButton) {
  tapTempoButton.addEventListener("click", () => {
    const now = Date.now();
    const lastTap = tapTimestamps[tapTimestamps.length - 1];
    if (lastTap !== undefined && now - lastTap > TAP_TEMPO_MAX_GAP_MS) {
      tapTimestamps = [];
    }
    tapTimestamps.push(now);

    const bpm = calculateTapTempo(tapTimestamps);
    if (bpm === null) {
      if (metronomeHelp) {
        metronomeHelp.textContent = "Toque mais uma vez para medir o andamento.";
      }
      return;
    }

    if (metronomeBpmInput) {
      metronomeBpmInput.value = String(bpm);
      metronomeBpmInput.dispatchEvent(new Event("change"));
    }
  });
}

if (toggleMetronomeButton) {
  toggleMetronomeButton.addEventListener("click", () => {
    if (metronomeActive) {
      stopMetronome();
      playlistMetronomeMuted = Boolean(playlistPracticeTrack);
      if (sessionActive && pendingSessionPlan) {
        pendingSessionPlan.metronomeBpm = null;
        persistActiveSession();
      }
      if (metronomeHelp) metronomeHelp.textContent = "Clique desligado.";
      return;
    }

    const bpm = Number(metronomeBpmInput?.value);
    if (!startMetronome(bpm)) return;
    playlistMetronomeMuted = false;
    if (sessionActive && pendingSessionPlan) {
      pendingSessionPlan.metronomeBpm = bpm;
      persistActiveSession();
    }
  });
}

updateTimerDisplay();

// ---------- DASHBOARD METRICS ----------

function updateDashboard() {
  const instrumentCount = document.getElementById("instrumentCount");
  const sessionCount = document.getElementById("sessionCount");
  const practiceTime = document.getElementById("practiceTime");

  const totalSeconds = sessions.reduce((total, session) => {
    return total + Number(session.duration || 0);
  }, 0);

  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  if (instrumentCount) {
    instrumentCount.textContent = instruments.length;
  }

  if (sessionCount) {
    sessionCount.textContent = sessions.length;
  }

  if (practiceTime) {
    practiceTime.textContent = `${totalHours}h ${remainingMinutes}min`;
  }
}

// ---------- WEEKLY PRACTICE ----------

function renderWeeklyPractice() {
  const chart = document.getElementById("weeklyChart");
  const totalElement = document.getElementById("weeklyPracticeTime");

  if (!chart || !totalElement) return;

  const today = new Date();
  const weekStart = getLocalDayStartOffset(-6, today);
  const tomorrowStart = getLocalDayStartOffset(1, today);

  const dailyTotals = {};

  for (let i = 0; i < 7; i++) {
    const date = new Date(getLocalDayStartOffset(i - 6, today));
    const day = date.getDay();

    dailyTotals[day] = 0;
  }

  let weeklySeconds = 0;

  sessions.forEach(session => {
    const timestamp = getSessionTimestamp(session);

    if (!timestamp) return;

    if (timestamp < weekStart || timestamp >= tomorrowStart) {
      return;
    }

    const date = new Date(timestamp);
    const day = date.getDay();

    dailyTotals[day] =
      (dailyTotals[day] || 0) + Number(session.duration || 0);

    weeklySeconds += Number(session.duration || 0);
  });

  const maximum = Math.max(...Object.values(dailyTotals), 1);

  const totalMinutes = Math.floor(weeklySeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  totalElement.textContent = `${totalHours}h ${remainingMinutes}min`;

  chart.querySelectorAll(".chart-day").forEach(dayElement => {
    const day = Number(dayElement.dataset.day);
    const seconds = dailyTotals[day] || 0;

    const bar = dayElement.querySelector(".chart-bar");

    if (!bar) return;

    const percentage = seconds > 0
      ? Math.max(6, (seconds / maximum) * 100)
      : 0;

    bar.style.height = `${percentage}%`;

    dayElement.classList.toggle(
      "today",
      day === today.getDay()
    );

    dayElement.title =
      `${Math.floor(seconds / 60)} minutos de prática`;
  });
}

// ---------- EQUIPMENT STATUS ----------

function renderEquipmentStatus() {
  let good = 0;
  let attention = 0;
  let maintenance = 0;

  instruments.forEach(instrument => {
    const condition = String(instrument.condition || "").toLowerCase();

    if (
      condition === "novo" ||
      condition === "excelente" ||
      condition === "bom"
    ) {
      good++;
    } else if (condition.includes("manutenção")) {
      maintenance++;
    } else {
      attention++;
    }
  });

  const goodElement = document.getElementById("equipmentGood");
  const attentionElement = document.getElementById("equipmentAttention");
  const maintenanceElement = document.getElementById("equipmentMaintenance");
  const totalElement = document.getElementById("equipmentTotal");

  if (goodElement) goodElement.textContent = good;
  if (attentionElement) attentionElement.textContent = attention;
  if (maintenanceElement) maintenanceElement.textContent = maintenance;
  if (totalElement) totalElement.textContent = instruments.length;
}

// ---------- RECENT ACTIVITY ----------

function renderRecentActivity() {
  const container = document.getElementById("recentActivity");

  if (!container) return;

  const activities = [];

  instruments.forEach(instrument => {
    const timestamp = Number(instrument.createdAt || instrument.id);

    activities.push({
      type: "instrument",
      title: instrument.name,
      description: "Instrumento cadastrado",
      timestamp
    });

    (instrument.maintenance || []).forEach(record => {
      activities.push({
        type: "maintenance",
        title: instrument.name,
        description: record.description || "Manutenção registrada",
        timestamp: Number(record.id) || timestamp
      });
    });
  });

  sessions.forEach(session => {
    activities.push({
      type: "session",
      title: "Sessão de estudo",
      description: `Duração: ${formatTime(Number(session.duration || 0))}`,
      timestamp: getSessionTimestamp(session)
    });
  });

  const recent = activities
    .filter(activity => Number.isFinite(activity.timestamp))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 6);

  container.innerHTML = "";

  if (recent.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-history";
    empty.textContent = "Suas atividades recentes aparecerão aqui.";

    container.appendChild(empty);
    return;
  }

  recent.forEach(activity => {
    const item = document.createElement("div");
    item.className = "recent-item";

    const symbol = document.createElement("div");
    symbol.className = "recent-symbol";
    symbol.append(
      createIcon(
        activity.type === "maintenance"
          ? "maintenance"
          : activity.type === "session"
            ? "timer"
            : "music"
      )
    );

    const description = document.createElement("div");
    description.className = "recent-description";

    const title = document.createElement("strong");
    title.textContent = activity.title;

    const subtitle = document.createElement("span");
    subtitle.textContent = activity.description;

    description.append(title, subtitle);

    const time = document.createElement("span");
    time.className = "recent-time";
    time.textContent = formatRelativeTime(activity.timestamp);

    item.append(symbol, description, time);
    container.appendChild(item);
  });
}

// ---------- COMPLETE STUDIO OVERVIEW ----------

function renderStudioOverview() {
  renderWeeklyPractice();
  renderEquipmentStatus();
  renderRecentActivity();
  renderStudyStatistics();
  renderPracticeInsights();
}

// ---------- STUDY HISTORY ----------

function renderHistory() {
  if (!sessionHistory) return;

  sessionHistory.innerHTML = "";

  if (sessions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state history-empty";
    empty.textContent =
      "Nenhuma sessão por enquanto. Inicie uma prática para começar seu histórico.";

    sessionHistory.appendChild(empty);
    return;
  }

  sessions.forEach((session, sessionIndex) => {
    const item = document.createElement("div");
    item.className = "history-item";

    const main = document.createElement("div");
    main.className = "history-item-main";

    const date = document.createElement("p");
    date.textContent = session.date || "Data não disponível";

    const duration = document.createElement("strong");
    duration.textContent = formatTime(Number(session.duration || 0));

    main.append(date, duration);
    item.appendChild(main);

    const details = [
      session.mode === "planned" ? "Prática planejada" : "Prática livre",
      session.instrumentName,
      session.objective,
      session.content,
      session.difficulty ? `Dificuldades: ${session.difficulty}` : "",
      session.notes ? `Anotações: ${session.notes}` : ""
    ].filter(Boolean);

    if (details.length > 1 || session.difficulty || session.notes) {
      const detailList = document.createElement("div");
      detailList.className = "session-history-details";

      details.forEach(detail => {
        const line = document.createElement("p");
        line.textContent = detail;
        detailList.appendChild(line);
      });

      item.appendChild(detailList);
    }

    const actions = document.createElement("div");
    actions.className = "history-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn btn-secondary btn-small";
    editButton.setAttribute("aria-label", "Editar sessão");
    editButton.append(createIcon("edit"), document.createTextNode("Editar"));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn btn-danger btn-small";
    deleteButton.setAttribute("aria-label", "Excluir sessão");
    deleteButton.append(createIcon("delete"), document.createTextNode("Excluir"));
    actions.append(editButton, deleteButton);

    const editForm = document.createElement("form");
    editForm.className = "session-edit-form";
    editForm.hidden = true;

    const formTitle = document.createElement("h4");
    formTitle.textContent = "Editar sessão";

    const formGrid = document.createElement("div");
    formGrid.className = "form-grid";

    const durationField = createSessionEditField(
      sessionIndex,
      "duration",
      "Duração (minutos)",
      "number",
      Math.max(0.01, Number(session.duration || 0) / 60).toFixed(2)
    );
    durationField.control.min = "0.01";
    durationField.control.step = "0.01";
    formGrid.appendChild(durationField.group);

    const modeField = createSessionEditField(
      sessionIndex,
      "mode",
      "Tipo de prática",
      "select",
      session.mode === "planned" ? "planned" : "free",
      [
        ["free", "Prática livre"],
        ["planned", "Prática planejada"]
      ]
    );
    formGrid.appendChild(modeField.group);

    const instrumentOptions = [
      ["", "Sem instrumento específico"],
      ...instruments.map(instrument => [String(instrument.id), instrument.name])
    ];
    if (
      session.instrumentId != null &&
      !instruments.some(item => String(item.id) === String(session.instrumentId))
    ) {
      instrumentOptions.push([
        String(session.instrumentId),
        `${session.instrumentName || "Instrumento"} (removido)`
      ]);
    }
    const instrumentField = createSessionEditField(
      sessionIndex,
      "instrument",
      "Instrumento",
      "select",
      session.instrumentId == null ? "" : String(session.instrumentId),
      instrumentOptions
    );
    formGrid.appendChild(instrumentField.group);

    const objectiveField = createSessionEditField(
      sessionIndex,
      "objective",
      "Objetivo",
      "text",
      session.objective || ""
    );
    formGrid.appendChild(objectiveField.group);

    const contentField = createSessionEditField(
      sessionIndex,
      "content",
      "Conteúdo estudado",
      "textarea",
      session.content || ""
    );
    contentField.group.classList.add("full-width");
    formGrid.appendChild(contentField.group);

    const difficultyField = createSessionEditField(
      sessionIndex,
      "difficulty",
      "Dificuldades",
      "text",
      session.difficulty || ""
    );
    formGrid.appendChild(difficultyField.group);

    const notesField = createSessionEditField(
      sessionIndex,
      "notes",
      "Anotações",
      "textarea",
      session.notes || ""
    );
    formGrid.appendChild(notesField.group);

    const formActions = document.createElement("div");
    formActions.className = "form-actions session-edit-actions";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "btn btn-secondary";
    cancelButton.textContent = "Cancelar";

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.className = "btn";
    saveButton.textContent = "Salvar alterações";

    formActions.append(cancelButton, saveButton);
    editForm.append(formTitle, formGrid, formActions);
    item.append(actions, editForm);

    editButton.addEventListener("click", () => {
      editForm.hidden = !editForm.hidden;
    });

    cancelButton.addEventListener("click", () => {
      editForm.hidden = true;
    });

    deleteButton.addEventListener("click", () => {
      if (!confirm("Excluir esta sessão do histórico? Esta ação não pode ser desfeita.")) {
        return;
      }

      const currentIndex = sessions.indexOf(session);
      if (currentIndex < 0) return;
      const [removedSession] = sessions.splice(currentIndex, 1);

      if (!saveSessions()) {
        sessions.splice(currentIndex, 0, removedSession);
        return;
      }

      renderHistory();
      updateDashboard();
      renderStudioOverview();
      renderGoalProgress();
      showNotice("Sessão excluída.");
    });

    editForm.addEventListener("submit", event => {
      event.preventDefault();

      const currentIndex = sessions.indexOf(session);
      if (currentIndex < 0) return;

      const durationMinutes = Number(durationField.control.value);
      if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
        showNotice("Informe uma duração válida maior que zero.", "error");
        durationField.control.focus();
        return;
      }

      const selectedInstrument = instruments.find(
        instrument => String(instrument.id) === instrumentField.control.value
      );
      if (
        modeField.control.value === "planned" &&
        (!selectedInstrument ||
          !objectiveField.control.value.trim() ||
          !contentField.control.value.trim())
      ) {
        showNotice(
          "Uma prática planejada precisa de instrumento, objetivo e conteúdo.",
          "error"
        );
        return;
      }

      const previousSession = sessions[currentIndex];

      sessions[currentIndex] = {
        ...previousSession,
        duration: Math.round(durationMinutes * 60),
        mode: modeField.control.value,
        instrumentId: selectedInstrument
          ? selectedInstrument.id
          : instrumentField.control.value &&
            String(previousSession.instrumentId) === instrumentField.control.value
            ? previousSession.instrumentId
            : null,
        instrumentName: selectedInstrument
          ? selectedInstrument.name
          : instrumentField.control.value &&
            String(previousSession.instrumentId) === instrumentField.control.value
            ? previousSession.instrumentName || ""
            : "",
        objective: objectiveField.control.value.trim(),
        content: contentField.control.value.trim(),
        difficulty: difficultyField.control.value.trim(),
        notes: notesField.control.value.trim()
      };

      if (!saveSessions()) {
        sessions[currentIndex] = previousSession;
        return;
      }

      renderHistory();
      updateDashboard();
      renderStudioOverview();
      renderGoalProgress();
      showNotice("Sessão atualizada.");
    });

    sessionHistory.appendChild(item);
  });
}

function createIcon(name) {
  const paths = {
    edit: '<path d="m4 16-.8 4.8L8 20l11.5-11.5a2.1 2.1 0 0 0-3-3L5 17"/><path d="m14.5 6.5 3 3"/>',
    delete: '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    maintenance: '<path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6m-3 0v3"/>'
  };
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.classList.add("icon");
  icon.innerHTML = paths[name];
  return icon;
}

function createSessionEditField(index, key, labelText, type, value, options = []) {
  const group = document.createElement("div");
  group.className = "form-group";

  const id = `edit-session-${index}-${key}`;
  const label = document.createElement("label");
  label.htmlFor = id;
  label.textContent = labelText;

  let control;
  if (type === "select") {
    control = document.createElement("select");
    options.forEach(([optionValue, optionLabel]) => {
      const option = document.createElement("option");
      option.value = optionValue;
      option.textContent = optionLabel;
      control.appendChild(option);
    });
  } else {
    control = document.createElement(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") control.type = type;
  }

  control.id = id;
  control.name = key;
  control.value = value;
  group.append(label, control);

  return { group, control };
}

// ---------- PRACTICE GOALS ----------

function refreshStudyInstrumentOptions() {
  const selects = [
    { element: plannedInstrument, placeholder: "Selecione um instrumento" },
    { element: sessionInstrument, placeholder: "Sem instrumento específico" }
  ];

  selects.forEach(({ element, placeholder }) => {
    if (!element) return;

    const selected = element.value;
    element.innerHTML = "";

    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = placeholder;
    element.appendChild(emptyOption);

    instruments.forEach(instrument => {
      const option = document.createElement("option");
      option.value = String(instrument.id);
      option.textContent = instrument.name;
      element.appendChild(option);
    });

    if (instruments.some(item => String(item.id) === selected)) {
      element.value = selected;
    }
  });
}

function renderInstrumentGoalInputs() {
  const container = document.getElementById("instrumentGoals");
  if (!container) return;

  container.innerHTML = "";

  if (instruments.length === 0) {
    const message = document.createElement("p");
    message.className = "empty-history";
    message.textContent = "Cadastre instrumentos para definir metas individuais.";
    container.appendChild(message);
    return;
  }

  instruments.forEach(instrument => {
    const group = document.createElement("div");
    group.className = "form-group";

    const label = document.createElement("label");
    const inputId = `instrumentGoal-${instrument.id}`;
    label.htmlFor = inputId;
    label.textContent = `${instrument.name} (minutos por semana)`;

    const input = document.createElement("input");
    input.type = "number";
    input.id = inputId;
    input.min = "0";
    input.step = "5";
    input.placeholder = "Sem meta individual";
    input.dataset.instrumentId = String(instrument.id);
    input.value = practiceGoals.instruments[instrument.id] || "";

    group.append(label, input);
    container.appendChild(group);
  });
}

function getWeeklySessionTotals(weekOffset = 0) {
  const today = new Date();
  const weekStart = getLocalDayStartOffset(-6 - (7 * weekOffset), today);
  const weekEnd = getLocalDayStartOffset(1 - (7 * weekOffset), today);
  const totals = { seconds: 0, instruments: {} };

  sessions.forEach(session => {
    const timestamp = getSessionTimestamp(session);
    if (timestamp === null || timestamp < weekStart || timestamp >= weekEnd) {
      return;
    }

    const duration = Number(session.duration || 0);
    totals.seconds += duration;

    if (session.instrumentId) {
      totals.instruments[session.instrumentId] =
        (totals.instruments[session.instrumentId] || 0) + duration;
    }
  });

  return totals;
}

function formatGoalMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}min`;
}

function createGoalProgressCard(title, seconds, targetMinutes) {
  const card = document.createElement("article");
  card.className = "goal-progress-card";

  const heading = document.createElement("div");
  heading.className = "goal-progress-heading";

  const name = document.createElement("strong");
  name.textContent = title;

  const value = document.createElement("span");
  const studiedMinutes = Math.floor(seconds / 60);
  value.textContent = targetMinutes > 0
    ? `${formatGoalMinutes(studiedMinutes)} / ${formatGoalMinutes(targetMinutes)}`
    : `${formatGoalMinutes(studiedMinutes)} estudados`;

  heading.append(name, value);
  card.appendChild(heading);

  if (targetMinutes > 0) {
    const progress = document.createElement("progress");
    progress.max = targetMinutes * 60;
    progress.value = Math.min(seconds, progress.max);
    progress.setAttribute(
      "aria-label",
      `Progresso da meta semanal de ${title}`
    );
    card.appendChild(progress);
  } else {
    const unset = document.createElement("p");
    unset.className = "goal-unset";
    unset.textContent = "Defina uma meta semanal para acompanhar seu progresso.";
    card.appendChild(unset);
  }

  return card;
}

function renderGoalProgress() {
  const container = document.getElementById("goalProgress");
  if (!container) return;

  const totals = getWeeklySessionTotals();
  container.innerHTML = "";
  container.appendChild(
    createGoalProgressCard(
      "Meta geral",
      totals.seconds,
      Number(practiceGoals.weekly) || 0
    )
  );

  instruments.forEach(instrument => {
    const target = Number(practiceGoals.instruments[instrument.id]) || 0;
    if (target <= 0) return;

    container.appendChild(
      createGoalProgressCard(
        instrument.name,
        totals.instruments[instrument.id] || 0,
        target
      )
    );
  });
}

function formatStudyDuration(seconds) {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}min`;
}

function renderInstrumentRanking(monthStart, monthEnd) {
  const container = document.getElementById("instrumentRanking");
  if (!container) return;

  const totals = {};

  sessions.forEach(session => {
    const timestamp = getSessionTimestamp(session);
    if (
      timestamp === null ||
      timestamp < monthStart ||
      timestamp >= monthEnd ||
      !session.instrumentId
    ) {
      return;
    }

    totals[session.instrumentId] =
      (totals[session.instrumentId] || 0) + Number(session.duration || 0);
  });

  const ranking = Object.entries(totals)
    .map(([id, seconds]) => {
      const currentInstrument = instruments.find(
        item => String(item.id) === String(id)
      );
      const historicalName = sessions.find(
        session => String(session.instrumentId) === String(id)
      )?.instrumentName;

      return {
        name: currentInstrument?.name || historicalName || "Instrumento removido",
        seconds
      };
    })
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 5);

  container.innerHTML = "";

  if (ranking.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-history";
    empty.textContent = "Ainda não há sessões por instrumento neste mês.";
    container.appendChild(empty);
    return;
  }

  const maximum = ranking[0].seconds || 1;
  ranking.forEach((entry, index) => {
    const row = document.createElement("div");
    row.className = "ranking-row";

    const rank = document.createElement("span");
    rank.className = "ranking-number";
    rank.textContent = String(index + 1).padStart(2, "0");

    const name = document.createElement("strong");
    name.textContent = entry.name;

    const bar = document.createElement("progress");
    bar.max = maximum;
    bar.value = entry.seconds;
    bar.setAttribute("aria-label", `Tempo de prática: ${entry.name}`);

    const duration = document.createElement("span");
    duration.className = "ranking-duration";
    duration.textContent = formatStudyDuration(entry.seconds);

    const details = document.createElement("div");
    details.className = "ranking-details";
    details.append(name, bar);
    row.append(rank, details, duration);
    container.appendChild(row);
  });
}

function renderGoalEvolution() {
  const container = document.getElementById("goalEvolution");
  if (!container) return;

  container.innerHTML = "";

  const today = new Date();
  for (let offset = 3; offset >= 0; offset--) {
    const start = getLocalDayStartOffset(-6 - (7 * offset), today);
    const lastDay = getLocalDayStartOffset(-7 * offset, today);
    const totals = getWeeklySessionTotals(offset);
    const card = document.createElement("article");
    card.className = "goal-week";

    const heading = document.createElement("div");
    heading.className = "goal-week-heading";

    const label = document.createElement("strong");
    label.textContent = offset === 0
      ? "Últimos 7 dias"
      : `${formatDate(start)} – ${formatDate(lastDay)}`;

    const value = document.createElement("span");
    value.textContent = formatStudyDuration(totals.seconds);

    heading.append(label, value);
    card.appendChild(heading);

    const target = Number(practiceGoals.weekly) || 0;
    if (target > 0) {
      const progress = document.createElement("progress");
      progress.max = target * 60;
      progress.value = Math.min(totals.seconds, progress.max);
      progress.setAttribute("aria-label", `Meta geral: ${label.textContent}`);
      card.appendChild(progress);
    } else {
      const hint = document.createElement("p");
      hint.className = "goal-unset";
      hint.textContent = "Defina uma meta semanal para comparar.";
      card.appendChild(hint);
    }

    const instrumentGoals = instruments
      .map(instrument => ({
        instrument,
        target: Number(practiceGoals.instruments[instrument.id]) || 0
      }))
      .filter(item => item.target > 0);

    if (instrumentGoals.length > 0) {
      const details = document.createElement("details");
      details.className = "goal-week-instruments";

      const summary = document.createElement("summary");
      summary.textContent = "Metas por instrumento";
      details.appendChild(summary);

      instrumentGoals.forEach(({ instrument, target }) => {
        const row = document.createElement("div");
        row.className = "goal-week-instrument";

        const rowHeading = document.createElement("div");
        rowHeading.className = "goal-week-heading";

        const name = document.createElement("strong");
        name.textContent = instrument.name;

        const instrumentSeconds = totals.instruments[instrument.id] || 0;
        const amount = document.createElement("span");
        amount.textContent =
          `${formatStudyDuration(instrumentSeconds)} / ${formatGoalMinutes(target)}`;

        rowHeading.append(name, amount);

        const instrumentProgress = document.createElement("progress");
        instrumentProgress.max = target * 60;
        instrumentProgress.value = Math.min(instrumentSeconds, instrumentProgress.max);
        instrumentProgress.setAttribute(
          "aria-label",
          `Meta de ${instrument.name}: ${label.textContent}`
        );

        row.append(rowHeading, instrumentProgress);
        details.appendChild(row);
      });

      card.appendChild(details);
    }

    container.appendChild(card);
  }
}

// Dias seguidos com pelo menos uma prática de 1 minuto. Se hoje ainda não
// praticou, a sequência de ontem continua valendo até o fim do dia.
function calculatePracticeStreak(sessionList, referenceDate = new Date()) {
  const practicedDays = new Set();
  sessionList.forEach(session => {
    const timestamp = getSessionTimestamp(session);
    if (timestamp === null || Number(session.duration || 0) < 60) return;
    practicedDays.add(getLocalDayStart(new Date(timestamp)));
  });

  let cursor = getLocalDayStart(referenceDate);
  if (!practicedDays.has(cursor)) {
    cursor = getLocalDayStartOffset(-1, referenceDate);
  }

  let streak = 0;
  while (practicedDays.has(cursor)) {
    streak += 1;
    cursor = getLocalDayStartOffset(-1, new Date(cursor));
  }
  return streak;
}

function renderStudyStatistics() {
  const now = new Date();
  const todayStart = getLocalDayStart(now);
  const tomorrow = getLocalDayStartOffset(1, now);
  const weekStart = getLocalDayStartOffset(-6, now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  let dailySeconds = 0;
  let weeklySeconds = 0;
  let monthlySeconds = 0;

  sessions.forEach(session => {
    const timestamp = getSessionTimestamp(session);
    if (timestamp === null) return;

    const duration = Number(session.duration || 0);
    if (timestamp >= todayStart && timestamp < tomorrow) dailySeconds += duration;
    if (timestamp >= weekStart && timestamp < tomorrow) weeklySeconds += duration;
    if (timestamp >= monthStart && timestamp < monthEnd) monthlySeconds += duration;
  });

  const dailyElement = document.getElementById("dailyStudyTime");
  const weeklyElement = document.getElementById("weeklyStudyTime");
  const monthlyElement = document.getElementById("monthlyStudyTime");

  if (dailyElement) dailyElement.textContent = formatStudyDuration(dailySeconds);
  if (weeklyElement) weeklyElement.textContent = formatStudyDuration(weeklySeconds);
  if (monthlyElement) monthlyElement.textContent = formatStudyDuration(monthlySeconds);

  const streakElement = document.getElementById("practiceStreak");
  if (streakElement) {
    const streak = calculatePracticeStreak(sessions, now);
    streakElement.textContent = streak === 1 ? "1 dia" : `${streak} dias`;
  }

  renderInstrumentRanking(monthStart, monthEnd);
  renderGoalEvolution();
  renderPracticeHeatmap(now);
}

function formatCoachDuration(seconds) {
  const minutes = Math.max(0, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}min`;
}

// ---------- MAPA DE CALOR ----------
// Uma célula por dia, colunas de domingo a sábado, nas últimas semanas.

const HEATMAP_LEVEL_MINUTES = [15, 30, 60];

function getHeatmapLevel(seconds) {
  if (!(seconds > 0)) return 0;
  const minutes = seconds / 60;
  const index = HEATMAP_LEVEL_MINUTES.findIndex(limit => minutes < limit);
  return index === -1 ? 4 : index + 1;
}

function buildPracticeHeatmap(sessionList, now = new Date(), weeks = 26) {
  const totals = new Map();
  sessionList.forEach(session => {
    const timestamp = getSessionTimestamp(session);
    if (timestamp === null) return;
    const day = getLocalDayStart(new Date(timestamp));
    totals.set(day, (totals.get(day) || 0) + Number(session.duration || 0));
  });

  const firstOffset = -((weeks - 1) * 7 + now.getDay());
  const days = [];
  for (let offset = firstOffset; offset <= 0; offset += 1) {
    const dayStart = getLocalDayStartOffset(offset, now);
    const seconds = totals.get(dayStart) || 0;
    days.push({ dayStart, seconds, level: getHeatmapLevel(seconds) });
  }

  return { days, practicedDays: days.filter(day => day.seconds > 0).length };
}

function renderPracticeHeatmap(now = new Date()) {
  const container = document.getElementById("practiceHeatmap");
  if (!container) return;

  const { days, practicedDays } = buildPracticeHeatmap(sessions, now);
  container.replaceChildren();
  days.forEach(day => {
    const cell = document.createElement("span");
    cell.className = "heatmap-cell";
    cell.dataset.level = String(day.level);
    cell.title = `${formatDate(day.dayStart)}: ${
      day.seconds > 0 ? formatCoachDuration(day.seconds) : "sem prática"
    }`;
    container.appendChild(cell);
  });

  const summary = document.getElementById("heatmapSummary");
  if (summary) {
    summary.textContent = practicedDays === 0
      ? "Nenhum dia com prática ainda."
      : `${practicedDays} ${practicedDays === 1 ? "dia" : "dias"} com prática nas últimas 26 semanas.`;
  }
  container.setAttribute(
    "aria-label",
    `Mapa de calor da prática diária: ${practicedDays} dias com prática nas últimas 26 semanas.`
  );
}

// ---------- COACH DE PRÁTICA ----------
// Lê histórico, metas e agenda para sugerir o próximo passo. Tudo é calculado
// no aparelho, sem enviar dados a lugar nenhum.

const DIFFICULTY_STOPWORDS = new Set(
  ("ainda algumas alguns antes aqui assim agora bem cada coisa coisas como consegui conseguir " +
    "conseguia depois dessa desse dificil dificuldade dificuldades entre essa esse esta este estava " +
    "estou faltou fazer ficar ficou hoje isso mais mesmo minha minhas muita muitas muito muitos " +
    "musica nada nunca outra outro parte partes pela pelas pelo pelos pouco quando quase sempre " +
    "sobre tambem tenho tive tocar tocando toquei tudo vezes").split(" ")
);

function getDifficultyWordKey(word) {
  const key = word.normalize("NFD").replace(/[̀-ͯ]/g, "");
  // "acordes" e "acorde" contam como a mesma dificuldade.
  return key.length > 4 && key.endsWith("s") ? key.slice(0, -1) : key;
}

function findRecurringDifficulty(sessionList, since) {
  const counts = new Map();

  sessionList.forEach(session => {
    const timestamp = getSessionTimestamp(session);
    const text = String(session.difficulty || "").trim();
    if (timestamp === null || timestamp < since || !text) return;

    const keys = new Map();
    text.toLocaleLowerCase("pt-BR").split(/[^\p{L}\p{N}]+/u).forEach(word => {
      const key = getDifficultyWordKey(word);
      if (word.length < 4 || DIFFICULTY_STOPWORDS.has(key) || DIFFICULTY_STOPWORDS.has(`${key}s`)) return;
      if (!keys.has(key)) keys.set(key, word);
    });

    keys.forEach((word, key) => {
      const entry = counts.get(key) || {
        word, count: 0, examples: [], instrumentId: null, latest: -Infinity
      };
      entry.count += 1;
      if (entry.examples.length < 3) entry.examples.push(text);
      if (timestamp > entry.latest) {
        entry.latest = timestamp;
        entry.instrumentId = session.instrumentId ?? null;
      }
      counts.set(key, entry);
    });
  });

  let best = null;
  counts.forEach(entry => {
    if (entry.count < 2) return;
    if (
      !best ||
      entry.count > best.count ||
      (entry.count === best.count && entry.word.length > best.word.length)
    ) {
      best = entry;
    }
  });

  return best && {
    word: best.word,
    count: best.count,
    examples: best.examples,
    instrumentId: best.instrumentId
  };
}

const PRACTICE_PERIODS = [
  { label: "de madrugada", from: 0, to: 6 },
  { label: "de manhã", from: 6, to: 12 },
  { label: "à tarde", from: 12, to: 18 },
  { label: "à noite", from: 18, to: 24 }
];

function buildPracticeInsights({
  sessionList = [],
  instrumentList = [],
  goals = { weekly: 0 },
  showList = [],
  now = new Date()
} = {}) {
  if (instrumentList.length === 0 && sessionList.length === 0) {
    return [{
      type: "welcome",
      title: "Monte seu estúdio",
      text: "Cadastre um instrumento e registre a primeira sessão. A partir daí, este painel sugere o que praticar com base no seu histórico.",
      action: { kind: "instruments", label: "Cadastrar instrumento" }
    }];
  }

  const insights = [];
  const todayStart = getLocalDayStart(now);
  const daysBetween = (later, earlier) => Math.round((later - earlier) / 86400000);
  const timedSessions = sessionList
    .map(session => ({ session, timestamp: getSessionTimestamp(session) }))
    .filter(item => item.timestamp !== null);

  // Show chegando
  const nextShow = showList
    .filter(show =>
      show.status !== "Cancelado" &&
      show.status !== "Concluido" &&
      /^\d{4}-\d{2}-\d{2}$/.test(String(show.date || ""))
    )
    .map(show => {
      const [year, month, day] = show.date.split("-").map(Number);
      return { show, dayStart: new Date(year, month - 1, day).getTime() };
    })
    .filter(item => item.dayStart >= todayStart)
    .sort((a, b) => a.dayStart - b.dayStart)[0];

  if (nextShow) {
    const days = daysBetween(nextShow.dayStart, todayStart);
    if (days <= 14) {
      const when = days === 0 ? "é hoje" : days === 1 ? "é amanhã" : `é em ${days} dias`;
      const songs = nextShow.show.setlist?.length || 0;
      insights.push({
        type: "show",
        priority: days <= 3 ? 1 : 5,
        title: `${nextShow.show.name} ${when}`,
        text: songs
          ? `Toque as ${songs} ${songs === 1 ? "música" : "músicas"} da setlist em sequência no modo palco, sem parar, como no dia do show.`
          : "A setlist ainda está vazia. Defina a ordem das músicas para ensaiar com antecedência.",
        action: songs
          ? { kind: "stage", showId: nextShow.show.id, label: "Ensaiar no modo palco" }
          : { kind: "band", label: "Montar setlist" }
      });
    }
  }

  // Sequência em risco
  const streak = calculatePracticeStreak(sessionList, now);
  const practicedToday = timedSessions.some(
    ({ session, timestamp }) => timestamp >= todayStart && Number(session.duration || 0) >= 60
  );
  if (streak > 0 && !practicedToday) {
    insights.push({
      type: "streak",
      priority: 2,
      title: `Sua sequência de ${streak} ${streak === 1 ? "dia" : "dias"} depende de hoje`,
      text: "Ainda não há prática registrada hoje. Dez minutos já mantêm a sequência.",
      action: { kind: "practice", label: "Iniciar prática" }
    });
  }

  // Dificuldade recorrente
  const recurring = findRecurringDifficulty(sessionList, getLocalDayStartOffset(-30, now));
  if (recurring) {
    insights.push({
      type: "difficulty",
      priority: 3,
      title: `“${recurring.word}” voltou a aparecer`,
      text: `Você citou isso como dificuldade em ${recurring.count} sessões nos últimos 30 dias. Isolar o trecho num treino curto e lento costuma render mais que repetir a música inteira.`,
      action: {
        kind: "plan-difficulty",
        word: recurring.word,
        examples: recurring.examples,
        instrumentId: recurring.instrumentId,
        label: "Montar treino focado"
      }
    });
  }

  // Meta semanal
  const weekStart = getLocalDayStartOffset(-6, now);
  const tomorrow = getLocalDayStartOffset(1, now);
  const weeklySeconds = timedSessions
    .filter(({ timestamp }) => timestamp >= weekStart && timestamp < tomorrow)
    .reduce((total, { session }) => total + Number(session.duration || 0), 0);
  const weeklyTarget = (Number(goals.weekly) || 0) * 60;
  if (weeklyTarget > 0) {
    const percentage = Math.min(100, Math.round((weeklySeconds / weeklyTarget) * 100));
    if (weeklySeconds < weeklyTarget) {
      insights.push({
        type: "goal",
        priority: 4,
        title: `Faltam ${formatCoachDuration(Math.max(60, weeklyTarget - weeklySeconds))} para a meta semanal`,
        text: `Você já cumpriu ${percentage}% da meta nos últimos 7 dias.`,
        action: { kind: "practice", label: "Praticar agora" }
      });
    } else {
      insights.push({
        type: "goal",
        priority: 7,
        title: "Meta semanal cumprida",
        text: `Foram ${formatCoachDuration(weeklySeconds)} de prática nos últimos 7 dias. Talvez seja hora de aumentar a meta.`,
        action: { kind: "goals", label: "Ajustar metas" }
      });
    }
  }

  // Instrumento esquecido: só faz sentido se você costuma ligar sessões a
  // instrumentos; senão, toda prática livre pareceria abandono.
  const linksInstruments = timedSessions.some(
    ({ session, timestamp }) =>
      session.instrumentId != null && timestamp >= getLocalDayStartOffset(-30, now)
  );
  if (linksInstruments) {
    const lastPractice = new Map();
    timedSessions.forEach(({ session, timestamp }) => {
      if (session.instrumentId == null) return;
      const key = String(session.instrumentId);
      if (!lastPractice.has(key) || timestamp > lastPractice.get(key)) {
        lastPractice.set(key, timestamp);
      }
    });

    let neglected = null;
    instrumentList.forEach(instrument => {
      const last = lastPractice.get(String(instrument.id));
      const reference = last ?? Number(instrument.createdAt || instrument.id);
      if (!Number.isFinite(reference) || reference <= 0) return;
      const idle = daysBetween(todayStart, getLocalDayStart(new Date(reference)));
      if (idle >= 7 && (!neglected || idle > neglected.idle)) {
        neglected = { instrument, idle, never: last === undefined };
      }
    });

    if (neglected) {
      insights.push({
        type: "instrument",
        priority: 6,
        title: neglected.never
          ? `${neglected.instrument.name} ainda não entrou nos estudos`
          : `${neglected.idle} dias sem praticar ${neglected.instrument.name}`,
        text: neglected.never
          ? `Cadastrado há ${neglected.idle} dias e sem nenhuma sessão registrada. Uma sessão curta já põe o instrumento em uso.`
          : "Parado, o instrumento perde a afinação e você perde a familiaridade com ele. Uma sessão curta de revisão ajuda a retomar.",
        action: {
          kind: "plan-instrument",
          instrumentId: neglected.instrument.id,
          label: "Planejar prática"
        }
      });
    }
  }

  // Horário em que você rende mais
  if (timedSessions.length >= 6) {
    const periods = PRACTICE_PERIODS.map(period => ({ ...period, seconds: 0, count: 0 }));
    let totalSeconds = 0;
    timedSessions.forEach(({ session, timestamp }) => {
      const hour = new Date(timestamp).getHours();
      const period = periods.find(item => hour >= item.from && hour < item.to);
      const duration = Number(session.duration || 0);
      period.seconds += duration;
      period.count += 1;
      totalSeconds += duration;
    });
    const overallAverage = totalSeconds / timedSessions.length;
    const best = periods
      .filter(period => period.count >= 2)
      .map(period => ({ ...period, average: period.seconds / period.count }))
      .sort((a, b) => b.average - a.average)[0];

    if (best && overallAverage > 0 && best.average >= overallAverage * 1.25) {
      insights.push({
        type: "rhythm",
        priority: 8,
        title: `Você rende mais ${best.label}`,
        text: `Suas sessões ${best.label} duram em média ${formatCoachDuration(best.average)}, contra ${formatCoachDuration(overallAverage)} no geral. Reserve esse horário para o material mais difícil.`
      });
    }
  }

  return insights
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 3)
    .map(({ priority, ...insight }) => insight);
}

const INSIGHT_LABELS = {
  welcome: "PRIMEIROS PASSOS",
  show: "AGENDA",
  streak: "SEQUÊNCIA",
  difficulty: "DIFICULDADE RECORRENTE",
  goal: "META",
  instrument: "INSTRUMENTO",
  rhythm: "SEU RITMO",
  done: "TUDO EM DIA"
};

function renderPracticeInsights() {
  const container = document.getElementById("practiceInsights");
  if (!container) return;

  let insights = buildPracticeInsights({
    sessionList: sessions,
    instrumentList: instruments,
    goals: practiceGoals,
    showList: shows,
    now: new Date()
  });
  if (insights.length === 0) {
    insights = [{
      type: "done",
      title: "Nada pendente por aqui",
      text: "Continue registrando dificuldades e anotações nas sessões: quanto mais detalhes, mais específicas ficam as sugestões."
    }];
  }

  container.replaceChildren();
  insights.forEach(insight => {
    const card = document.createElement("article");
    card.className = `insight-card insight-${insight.type}`;

    const eyebrow = document.createElement("span");
    eyebrow.className = "panel-eyebrow";
    eyebrow.textContent = INSIGHT_LABELS[insight.type] || "SUGESTÃO";

    const title = document.createElement("h3");
    title.textContent = insight.title;

    const text = document.createElement("p");
    text.textContent = insight.text;

    card.append(eyebrow, title, text);

    if (insight.action) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-secondary btn-small";
      button.textContent = insight.action.label;
      button.addEventListener("click", () => handlePracticeInsightAction(insight.action));
      card.appendChild(button);
    }

    container.appendChild(card);
  });
}

function scrollToSection(id, focusId) {
  showDashboard();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

function preparePlannedPractice({ instrumentId = null, objective = "", content = "" }) {
  if (sessionActive) {
    showNotice("Finalize ou reinicie a prática atual antes de começar outra.", "error");
    return;
  }

  playlistPracticeTrack = null;
  if (sessionMode) {
    sessionMode.value = "planned";
    sessionMode.dispatchEvent(new Event("change"));
  }
  if (plannedInstrument) {
    const instrument = instruments.find(item => String(item.id) === String(instrumentId));
    if (instrument) {
      plannedInstrument.value = String(instrument.id);
    } else if (instruments.length === 1) {
      plannedInstrument.value = String(instruments[0].id);
    }
  }
  if (plannedObjective) plannedObjective.value = objective;
  if (plannedContent) plannedContent.value = content;

  const needsInstrument = plannedInstrument && !plannedInstrument.value;
  scrollToSection("studies", needsInstrument ? "plannedInstrument" : "startButton");
  showNotice(
    needsInstrument
      ? "Treino preenchido. Escolha o instrumento e inicie o cronômetro."
      : "Treino preenchido. Inicie o cronômetro quando estiver pronto."
  );
}

function renderPracticeRoutines() {
  const container = document.getElementById("practiceRoutines");
  if (!container) return;

  container.replaceChildren();
  PRACTICE_ROUTINES.forEach(routine => {
    const card = document.createElement("article");
    card.className = "practice-routine";

    const heading = document.createElement("div");
    heading.className = "practice-routine-heading";

    const title = document.createElement("h4");
    title.textContent = routine.title;

    const duration = document.createElement("span");
    duration.textContent = `${routine.duration} min`;

    const description = document.createElement("p");
    description.textContent = routine.content;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-secondary btn-small";
    button.textContent = "Usar rotina";
    button.addEventListener("click", () => {
      if (instruments.length === 0) {
        showNotice("Cadastre um instrumento antes de usar uma rotina.", "error");
        scrollToSection("instruments", "instrumentName");
        return;
      }

      preparePlannedPractice({
        instrumentId: instruments.length === 1 ? instruments[0].id : null,
        objective: routine.objective,
        content: routine.content
      });
      container.querySelectorAll(".practice-routine").forEach(item => {
        item.classList.toggle("is-selected", item === card);
      });
    });

    heading.append(title, duration);
    card.append(heading, description, button);
    container.appendChild(card);
  });
}

function handlePracticeInsightAction(action) {
  switch (action.kind) {
    case "instruments":
      scrollToSection("instruments", "instrumentName");
      break;
    case "band":
      scrollToSection("band", "showName");
      break;
    case "goals":
      scrollToSection("goals", "weeklyGoal");
      break;
    case "practice":
      scrollToSection("studies", "startButton");
      break;
    case "stage": {
      const show = shows.find(item => String(item.id) === String(action.showId));
      if (show) openStageMode(show);
      break;
    }
    case "plan-instrument":
      preparePlannedPractice({
        instrumentId: action.instrumentId,
        objective: "Retomar o instrumento",
        content: "Afinar, aquecer por 5 minutos, revisar uma música que você já toca e terminar com um exercício técnico curto."
      });
      break;
    case "plan-difficulty":
      preparePlannedPractice({
        instrumentId: action.instrumentId,
        objective: `Superar a dificuldade: ${action.word}`,
        content:
          `Anotações recentes: ${action.examples.join(" / ")}. ` +
          "Isole só esse trecho, toque devagar com o metrônomo e use a escada de andamento para subir o BPM aos poucos."
      });
      break;
    default:
      break;
  }
}

// ---------- METRÔNOMO: COMPASSO E ESCADA ----------

if (speedLadderToggle) {
  speedLadderToggle.addEventListener("change", () => {
    if (speedLadderFields) speedLadderFields.hidden = !speedLadderToggle.checked;
    const bpm = Number(metronomeBpmInput?.value);
    if (
      speedLadderToggle.checked &&
      speedLadderTargetInput &&
      Number(speedLadderTargetInput.value) <= bpm
    ) {
      speedLadderTargetInput.value = String(Math.min(240, bpm + 20));
    }
    if (metronomeActive) startMetronome(bpm);
  });
}

[metronomeMeterSelect, speedLadderStepInput, speedLadderBarsInput, speedLadderTargetInput]
  .forEach(control => {
    if (!control) return;
    control.addEventListener("change", () => {
      if (metronomeActive) startMetronome(Number(metronomeBpmInput?.value));
    });
  });

// ---------- DESAFIO DE RITMO ----------

const rhythmBpmSelect = document.getElementById("rhythmBpm");
const rhythmStartButton = document.getElementById("startRhythmChallenge");
const rhythmTapButton = document.getElementById("tapRhythm");
const rhythmScore = document.getElementById("rhythmScore");
const rhythmFeedback = document.getElementById("rhythmFeedback");
let rhythmChallenge = null;

function calculateRhythmAccuracy(targetBpm, tapTimes) {
  if (
    !Number.isFinite(targetBpm) ||
    targetBpm <= 0 ||
    !Array.isArray(tapTimes) ||
    tapTimes.length < 4
  ) {
    return null;
  }

  const intervals = tapTimes.slice(1).map((time, index) => time - tapTimes[index]);
  if (intervals.some(interval => !Number.isFinite(interval) || interval <= 0)) {
    return null;
  }

  const targetInterval = 60_000 / targetBpm;
  const averageInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
  const errorRate = Math.abs(averageInterval - targetInterval) / targetInterval;
  return Math.max(0, Math.round(100 - (errorRate * 100)));
}

function resetRhythmChallenge() {
  if (rhythmChallenge?.timeouts) {
    rhythmChallenge.timeouts.forEach(timer => clearTimeout(timer));
  }
  rhythmChallenge = null;
  if (rhythmTapButton) rhythmTapButton.disabled = true;
}

async function startRhythmChallenge() {
  resetRhythmChallenge();

  const bpm = Number(rhythmBpmSelect?.value || 80);
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    showNotice("Este navegador não permite reproduzir o desafio de ritmo.", "error");
    return;
  }

  try {
    const context = new AudioContextConstructor();
    await context.resume();
    const interval = 60_000 / bpm;
    const timeouts = [];
    rhythmChallenge = {
      bpm,
      context,
      taps: [],
      acceptingTaps: false,
      timeouts
    };

    if (rhythmStartButton) rhythmStartButton.disabled = true;
    if (rhythmScore) rhythmScore.textContent = "Escute...";
    if (rhythmFeedback) rhythmFeedback.textContent = "Siga os quatro pulsos e deixe o ritmo entrar.";

    for (let beat = 0; beat < 4; beat += 1) {
      timeouts.push(setTimeout(() => {
        playMetronomeClick(context, context.currentTime, beat === 0);
      }, beat * interval));
    }

    timeouts.push(setTimeout(() => {
      if (!rhythmChallenge || rhythmChallenge.context !== context) return;
      rhythmChallenge.acceptingTaps = true;
      if (rhythmTapButton) rhythmTapButton.disabled = false;
      if (rhythmScore) rhythmScore.textContent = "Sua vez!";
      if (rhythmFeedback) rhythmFeedback.textContent = "Toque quatro vezes no mesmo espaço entre os pulsos.";
      rhythmTapButton?.focus();
    }, 4 * interval));
  } catch (error) {
    console.error("Não foi possível iniciar o desafio de ritmo:", error);
    resetRhythmChallenge();
    showNotice("Não foi possível iniciar o desafio de ritmo.", "error");
  }
}

function tapRhythm() {
  if (!rhythmChallenge?.acceptingTaps) return;

  rhythmChallenge.taps.push(performance.now());
  const remaining = 4 - rhythmChallenge.taps.length;
  if (remaining > 0) {
    if (rhythmScore) rhythmScore.textContent = `${remaining} ${remaining === 1 ? "pulso" : "pulsos"}`;
    if (rhythmFeedback) rhythmFeedback.textContent = "Continue no mesmo ritmo.";
    return;
  }

  const accuracy = calculateRhythmAccuracy(rhythmChallenge.bpm, rhythmChallenge.taps);
  const message = accuracy >= 90
    ? "Muito firme! Seu pulso ficou muito próximo do andamento."
    : accuracy >= 70
      ? "Bom ritmo. Tente manter o intervalo sempre igual."
      : "Continue praticando: pense em uma palavra curta a cada pulso.";

  if (rhythmScore) rhythmScore.textContent = `${accuracy}%`;
  if (rhythmFeedback) rhythmFeedback.textContent = message;
  if (rhythmTapButton) rhythmTapButton.disabled = true;
  if (rhythmStartButton) rhythmStartButton.disabled = false;
  rhythmChallenge.acceptingTaps = false;
  rhythmChallenge.context.close().catch(() => {});
  rhythmChallenge = null;
}

rhythmStartButton?.addEventListener("click", startRhythmChallenge);
rhythmTapButton?.addEventListener("click", tapRhythm);

// ---------- TREINO DE OUVIDO ----------

const earLevelSelect = document.getElementById("earLevel");
const earDirectionSelect = document.getElementById("earDirection");
const earNewQuestionButton = document.getElementById("earNewQuestion");
const earReplayButton = document.getElementById("earReplay");
const earOptionsElement = document.getElementById("earOptions");
const earFeedback = document.getElementById("earFeedback");
let earQuestion = null;
let earAnswered = false;
let earCurrentStreak = 0;
let earAudioContext = null;

function normalizeEarTrainingStats(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("As estatísticas do treino de ouvido são inválidas.");
  }
  const stats = {
    answered: Number(data.answered ?? 0),
    correct: Number(data.correct ?? 0),
    bestStreak: Number(data.bestStreak ?? 0)
  };
  if (
    !Object.values(stats).every(value => Number.isSafeInteger(value) && value >= 0) ||
    stats.correct > stats.answered ||
    stats.bestStreak > stats.correct
  ) {
    throw new Error("As estatísticas do treino de ouvido são inválidas.");
  }
  return stats;
}

function loadEarTrainingStats() {
  try {
    const raw = localStorage.getItem(EAR_TRAINING_KEY);
    if (raw === null) return { answered: 0, correct: 0, bestStreak: 0 };
    return normalizeEarTrainingStats(JSON.parse(raw));
  } catch (error) {
    console.error("Erro ao carregar o treino de ouvido:", error);
    storageReadErrors.add(EAR_TRAINING_KEY);
    showNotice(
      "Não foi possível ler o placar do treino de ouvido. Restaure um backup para recuperá-lo.",
      "error"
    );
    return { answered: 0, correct: 0, bestStreak: 0 };
  }
}

let earTrainingStats = loadEarTrainingStats();

function saveEarTrainingStats() {
  if (!canWriteStorageKey(EAR_TRAINING_KEY)) return false;
  try {
    localStorage.setItem(EAR_TRAINING_KEY, JSON.stringify(earTrainingStats));
    return true;
  } catch (error) {
    console.error(error);
    showNotice("Não foi possível salvar o placar do treino de ouvido.", "error");
    return false;
  }
}

function renderEarStats() {
  const accuracy = document.getElementById("earAccuracy");
  const streak = document.getElementById("earStreak");
  const best = document.getElementById("earBest");
  const { answered, correct, bestStreak } = earTrainingStats;
  if (accuracy) accuracy.textContent = `${answered ? Math.round((correct / answered) * 100) : 0}%`;
  if (streak) streak.textContent = String(earCurrentStreak);
  if (best) best.textContent = String(bestStreak);
}

function playEarTone(context, frequency, start, duration) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

async function playEarQuestion() {
  if (!earQuestion) return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    showNotice("Este navegador não oferece suporte a áudio.", "error");
    return;
  }
  if (!earAudioContext || earAudioContext.state === "closed") {
    earAudioContext = new AudioContextConstructor();
  }
  await earAudioContext.resume().catch(() => {});

  const music = window.SONORA_MUSIC;
  const [first, second] = earQuestion.notes.map(midi => music.midiToFrequency(midi));
  const start = earAudioContext.currentTime + 0.05;
  if (earQuestion.direction === "harm") {
    playEarTone(earAudioContext, first, start, 1.5);
    playEarTone(earAudioContext, second, start, 1.5);
  } else {
    playEarTone(earAudioContext, first, start, 0.8);
    playEarTone(earAudioContext, second, start + 0.75, 1);
  }
}

function renderEarOptions() {
  if (!earOptionsElement || !earQuestion) return;
  earOptionsElement.replaceChildren();
  earQuestion.options.forEach(interval => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ear-option";
    button.dataset.semitones = String(interval.semitones);
    const short = document.createElement("strong");
    short.textContent = interval.short;
    const name = document.createElement("span");
    name.textContent = interval.name;
    button.append(short, name);
    button.addEventListener("click", () => answerEarQuestion(interval, button));
    earOptionsElement.appendChild(button);
  });
}

function newEarQuestion() {
  const music = window.SONORA_MUSIC;
  if (!music) return;
  earQuestion = music.createIntervalQuestion(
    earLevelSelect?.value || "basico",
    earDirectionSelect?.value || "asc"
  );
  earAnswered = false;
  renderEarOptions();
  if (earReplayButton) earReplayButton.disabled = false;
  if (earNewQuestionButton) earNewQuestionButton.textContent = "Pular intervalo";
  if (earFeedback) {
    earFeedback.className = "ear-feedback";
    earFeedback.textContent = "Qual intervalo você ouviu?";
  }
  playEarQuestion();
}

function answerEarQuestion(interval, chosenButton) {
  if (!earQuestion || earAnswered) return;
  earAnswered = true;

  const correctInterval = earQuestion.interval;
  const isCorrect = interval.semitones === correctInterval.semitones;
  const previousStats = earTrainingStats;
  earCurrentStreak = isCorrect ? earCurrentStreak + 1 : 0;
  earTrainingStats = {
    answered: previousStats.answered + 1,
    correct: previousStats.correct + (isCorrect ? 1 : 0),
    bestStreak: Math.max(previousStats.bestStreak, earCurrentStreak)
  };
  if (!saveEarTrainingStats()) earTrainingStats = previousStats;

  earOptionsElement?.querySelectorAll(".ear-option").forEach(button => {
    button.disabled = true;
    if (Number(button.dataset.semitones) === correctInterval.semitones) {
      button.classList.add("is-correct");
    }
  });
  if (!isCorrect) chosenButton.classList.add("is-wrong");

  if (earFeedback) {
    earFeedback.className = `ear-feedback ${isCorrect ? "is-correct" : "is-wrong"}`;
    earFeedback.textContent = isCorrect
      ? `Isso! ${correctInterval.name}.${earCurrentStreak >= 3 ? ` ${earCurrentStreak} seguidos.` : ""}`
      : `Era ${correctInterval.name.toLocaleLowerCase("pt-BR")}. Ouça de novo e compare.`;
  }
  if (earNewQuestionButton) {
    earNewQuestionButton.textContent = "Próximo intervalo";
    earNewQuestionButton.focus();
  }
  renderEarStats();
}

if (earNewQuestionButton) earNewQuestionButton.addEventListener("click", newEarQuestion);
if (earReplayButton) earReplayButton.addEventListener("click", playEarQuestion);
[earLevelSelect, earDirectionSelect].forEach(control => {
  if (!control) return;
  control.addEventListener("change", () => {
    earQuestion = null;
    earAnswered = false;
    earOptionsElement?.replaceChildren();
    if (earReplayButton) earReplayButton.disabled = true;
    if (earNewQuestionButton) earNewQuestionButton.textContent = "Tocar intervalo";
    if (earFeedback) {
      earFeedback.className = "ear-feedback";
      earFeedback.textContent = "Configuração alterada. Toque um novo intervalo.";
    }
  });
});

const goalsForm = document.getElementById("goalsForm");
if (goalsForm) {
  goalsForm.addEventListener("submit", event => {
    event.preventDefault();

    const previousGoals = practiceGoals;
    const instrumentTargets = Object.create(null);
    document.querySelectorAll("#instrumentGoals input[data-instrument-id]")
      .forEach(input => {
        const target = Number(input.value);
        if (target > 0) {
          instrumentTargets[input.dataset.instrumentId] = target;
        }
      });

    practiceGoals = {
      weekly: Number(document.getElementById("weeklyGoal").value) || 0,
      instruments: instrumentTargets
    };

    if (!saveGoals()) {
      practiceGoals = previousGoals;
      return;
    }

    renderInstrumentGoalInputs();
    renderGoalProgress();
    renderStudyStatistics();
    showNotice("Metas salvas.");
  });
}

// ---------- IMAGE COMPRESSION ----------

async function compressImage(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Selecione uma imagem válida.");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("A imagem deve ter no máximo 10 MB.");
  }

  if (!window.createImageBitmap) {
    throw new Error("Seu navegador não oferece suporte à compressão.");
  }

  const bitmap = await createImageBitmap(file);

  const maxDimension = 800;

  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height)
  );

  const canvas = document.createElement("canvas");

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");

  // JPEG não tem transparência: sem fundo branco, pixels transparentes
  // (comum em PNG) viram preto ao salvar.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let quality = 0.75;
  let imageData = canvas.toDataURL("image/jpeg", quality);

  while (imageData.length > 350000 && quality > 0.3) {
    quality -= 0.1;
    imageData = canvas.toDataURL("image/jpeg", quality);
  }

  if (imageData.length > 350000) {
    throw new Error("Imagem muito grande. Tente uma foto menor.");
  }

  return imageData;
}

// ---------- INSTRUMENT REGISTRATION ----------

function getInstrumentFormValues() {
  return {
    name: document.getElementById("instrumentName")?.value.trim() || "",
    category: document.getElementById("instrumentCategory")?.value || "",
    brand: document.getElementById("instrumentBrand")?.value.trim() || "",
    condition: document.getElementById("instrumentCondition")?.value || ""
  };
}

if (instrumentForm) {
  instrumentForm.addEventListener("submit", async event => {
    event.preventDefault();

    const values = getInstrumentFormValues();

    if (!values.name) {
      showNotice("Informe o nome do instrumento.", "error");
      return;
    }

    const submitButton = instrumentForm.querySelector('[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Salvando...";
    }

    try {
      let image = "";

      if (instrumentImageInput?.files?.[0]) {
        image = await compressImage(instrumentImageInput.files[0]);
      }

      const now = Date.now();

      const newInstrument = {
        id: now,
        createdAt: now,
        ...values,
        model: "",
        serial: "",
        purchaseDate: "",
        price: "",
        notes: "",
        image,
        maintenance: []
      };

      instruments.unshift(newInstrument);

      if (!saveInstruments()) {
        instruments.shift();
        return;
      }

      instrumentForm.reset();

      renderInstruments();
      renderInstrumentGoalInputs();
      updateDashboard();
      renderStudioOverview();

      showNotice("Instrumento cadastrado com sucesso.");

    } catch (error) {
      console.error("Erro ao adicionar instrumento:", error);
      showNotice(error.message || "Não foi possível adicionar a imagem.", "error");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "+ Adicionar instrumento";
      }
    }
  });
}

// ---------- INSTRUMENT LIST ----------

function renderInstruments() {
  if (!instrumentList) return;

  refreshStudyInstrumentOptions();
  instrumentList.innerHTML = "";

  const searchTerm = instrumentSearch?.value.toLowerCase().trim() || "";
  const selectedCategory = instrumentFilter?.value || "Todos";
  const selectedCondition = instrumentConditionFilter?.value || "Todos";
  const selectedSort = instrumentSort?.value || "recent";

  const filteredInstruments = instruments.filter(instrument => {
    const searchableText = [
      instrument.name,
      instrument.brand,
      instrument.model,
      instrument.category
    ].join(" ").toLowerCase();

    return (
      searchableText.includes(searchTerm) &&
      (
        selectedCategory === "Todos" ||
        instrument.category === selectedCategory
      ) &&
      (
        selectedCondition === "Todos" ||
        instrument.condition === selectedCondition
      )
    );
  });

  filteredInstruments.sort((first, second) => {
    if (selectedSort === "name-asc") {
      return String(first.name).localeCompare(String(second.name), "pt-BR");
    }

    if (selectedSort === "name-desc") {
      return String(second.name).localeCompare(String(first.name), "pt-BR");
    }

    return Number(second.createdAt || second.id) - Number(first.createdAt || first.id);
  });

  if (filteredInstruments.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = instruments.length === 0
      ? "Sua coleção está vazia. Cadastre um instrumento no formulário acima."
      : "Nenhum instrumento corresponde aos filtros. Ajuste a busca ou os filtros.";

    instrumentList.appendChild(empty);
    return;
  }

  filteredInstruments.forEach(instrument => {
    const card = document.createElement("article");
    card.className = "instrument-card";

    const main = document.createElement("div");
    main.className = "instrument-main";

    if (instrument.image) {
      const image = document.createElement("img");
      image.className = "instrument-photo";
      image.src = instrument.image;
      image.alt = `Foto de ${instrument.name}`;

      main.appendChild(image);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "instrument-placeholder";
      placeholder.appendChild(createIcon("music"));

      main.appendChild(placeholder);
    }

    const info = document.createElement("div");
    info.className = "instrument-info";

    const name = document.createElement("h3");
    name.textContent = instrument.name;

    const details = document.createElement("p");

    details.textContent = [
      instrument.brand || "Marca não informada",
      instrument.category || "Categoria não informada",
      instrument.condition || ""
    ].filter(Boolean).join(" • ");

    info.append(name, details);
    main.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "instrument-actions";

    const detailsButton = document.createElement("button");
    detailsButton.className = "btn btn-secondary";
    detailsButton.textContent = "Detalhes";

    detailsButton.addEventListener("click", () => {
      openInstrumentDetails(instrument.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "btn btn-danger";
    deleteButton.textContent = "Excluir";

    deleteButton.addEventListener("click", () => {
      deleteInstrument(instrument.id);
    });

    actions.append(detailsButton, deleteButton);
    card.append(main, actions);

    instrumentList.appendChild(card);
  });
}

if (instrumentSearch) {
  instrumentSearch.addEventListener("input", renderInstruments);
}

if (instrumentFilter) {
  instrumentFilter.addEventListener("change", renderInstruments);
}
if (instrumentConditionFilter) {
  instrumentConditionFilter.addEventListener("change", renderInstruments);
}
if (instrumentSort) {
  instrumentSort.addEventListener("change", renderInstruments);
}

// ---------- DELETE INSTRUMENT ----------

function deleteInstrument(id) {
  if (!confirm("Excluir este instrumento? Esta ação não pode ser desfeita.")) {
    return;
  }

  const previousInstruments = [...instruments];
  const previousGoals = practiceGoals;
  const hasIndividualGoal = Object.prototype.hasOwnProperty.call(
    practiceGoals.instruments,
    id
  );

  instruments = instruments.filter(instrument => instrument.id !== id);

  if (hasIndividualGoal) {
    const remainingInstrumentGoals = { ...practiceGoals.instruments };
    delete remainingInstrumentGoals[id];
    practiceGoals = { ...practiceGoals, instruments: remainingInstrumentGoals };

    // Metas são gravadas antes dos instrumentos: se a gravação de metas falhar,
    // nada é alterado e o instrumento continua na lista.
    if (!saveGoals()) {
      instruments = previousInstruments;
      practiceGoals = previousGoals;
      return;
    }
  }

  if (!saveInstruments()) {
    instruments = previousInstruments;
    if (hasIndividualGoal) {
      practiceGoals = previousGoals;
      saveGoals();
    }
    return;
  }

  renderInstruments();
  renderInstrumentGoalInputs();
  updateDashboard();
  renderStudioOverview();
  showNotice("Instrumento excluído.");
}

// ---------- INSTRUMENT DETAILS ----------

function openInstrumentDetails(id) {
  const instrument = instruments.find(item => item.id === id);

  if (!instrument) return;

  selectedInstrumentId = id;
  setActiveNavigation(instrumentsLink);

  if (dashboardView) dashboardView.hidden = true;
  if (instrumentDetailView) instrumentDetailView.hidden = false;
  animateViewTransition(instrumentDetailView);

  const detailName = document.getElementById("detailName");
  const detailSubtitle = document.getElementById("detailSubtitle");

  if (detailName) detailName.textContent = instrument.name;

  if (detailSubtitle) {
    detailSubtitle.textContent = [
      instrument.brand,
      instrument.category
    ].filter(Boolean).join(" • ");
  }

  const fields = {
    detailModel: instrument.model,
    detailSerial: instrument.serial,
    detailPurchaseDate: instrument.purchaseDate,
    detailPrice: instrument.price,
    detailCondition: instrument.condition,
    detailNotes: instrument.notes
  };

  Object.entries(fields).forEach(([id, value]) => {
    const element = document.getElementById(id);

    if (element) element.value = value || "";
  });

  renderInstrumentImage(instrument);
  renderMaintenance(instrument);

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- INSTRUMENT IMAGE ----------

function renderInstrumentImage(instrument) {
  const heading = document.querySelector(".detail-heading");

  if (!heading) return;

  const existingImage = document.getElementById("detailInstrumentImage");

  if (existingImage) existingImage.remove();

  if (!instrument.image) return;

  const image = document.createElement("img");

  image.id = "detailInstrumentImage";
  image.className = "detail-instrument-image";
  image.src = instrument.image;
  image.alt = `Foto de ${instrument.name}`;

  heading.parentNode.insertBefore(image, heading);
}

// ---------- SAVE INSTRUMENT DETAILS ----------

if (instrumentDetailsForm) {
  instrumentDetailsForm.addEventListener("submit", event => {
    event.preventDefault();

    const instrument = instruments.find(
      item => item.id === selectedInstrumentId
    );

    if (!instrument) return;

    const previousInstrument = { ...instrument };

    instrument.model =
      document.getElementById("detailModel")?.value.trim() || "";

    instrument.serial =
      document.getElementById("detailSerial")?.value.trim() || "";

    instrument.purchaseDate =
      document.getElementById("detailPurchaseDate")?.value || "";

    instrument.price =
      document.getElementById("detailPrice")?.value || "";

    instrument.condition =
      document.getElementById("detailCondition")?.value || "";

    instrument.notes =
      document.getElementById("detailNotes")?.value.trim() || "";

    if (!saveInstruments()) {
      Object.assign(instrument, previousInstrument);
      return;
    }

    renderInstruments();
    renderInstrumentGoalInputs();
    updateDashboard();
    renderStudioOverview();

    showNotice("Detalhes atualizados.");
  });
}

// ---------- BACK TO DASHBOARD ----------

function showDashboard() {
  selectedInstrumentId = null;

  if (instrumentDetailView) instrumentDetailView.hidden = true;
  if (dashboardView) dashboardView.hidden = false;
  animateViewTransition(dashboardView);

  renderInstruments();
  updateDashboard();
  renderStudioOverview();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function animateViewTransition(element) {
  if (!element) return;

  element.classList.remove("view-enter");
  void element.offsetWidth;
  element.classList.add("view-enter");
  element.addEventListener(
    "animationend",
    () => element.classList.remove("view-enter"),
    { once: true }
  );
}

if (backToInstruments) {
  backToInstruments.addEventListener("click", showDashboard);
}

// ---------- MAINTENANCE ----------

if (maintenanceForm) {
  maintenanceForm.addEventListener("submit", event => {
    event.preventDefault();

    const instrument = instruments.find(
      item => item.id === selectedInstrumentId
    );

    if (!instrument) return;

    const dateInput = document.getElementById("maintenanceDate");
    const descriptionInput = document.getElementById("maintenanceDescription");

    const date = dateInput?.value || "";
    const description = descriptionInput?.value.trim() || "";

    if (!description) {
      showNotice("Descreva o serviço realizado.", "error");
      return;
    }

    if (!Array.isArray(instrument.maintenance)) {
      instrument.maintenance = [];
    }

    const record = {
      id: Date.now(),
      date: date || new Date().toISOString().slice(0, 10),
      description
    };

    instrument.maintenance.unshift(record);

    if (!saveInstruments()) {
      instrument.maintenance.shift();
      return;
    }

    maintenanceForm.reset();

    if (dateInput) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }

    renderMaintenance(instrument);
    renderStudioOverview();

    showNotice("Manutenção registrada.");
  });
}

function renderMaintenance(instrument) {
  const container = document.getElementById("maintenanceHistory");

  if (!container) return;

  container.innerHTML = "";

  const records = instrument.maintenance || [];

  if (records.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-history";
    empty.textContent = "Nenhuma manutenção registrada.";

    container.appendChild(empty);
    return;
  }

  records.forEach(record => {
    const item = document.createElement("div");
    item.className = "maintenance-item";

    const date = document.createElement("strong");

    date.textContent = record.date
      ? new Date(`${record.date}T12:00:00`).toLocaleDateString("pt-BR")
      : "Data não informada";

    const description = document.createElement("p");
    description.textContent = record.description;

    item.append(date, description);
    container.appendChild(item);
  });
}

// ---------- BAND AND SHOWS ----------

const showForm = document.getElementById("showForm");
const showList = document.getElementById("showList");
const setlistEditor = document.getElementById("setlistEditor");
const addSetlistSongButton = document.getElementById("addSetlistSong");
const saveShowButton = document.getElementById("saveShowButton");
const showSearch = document.getElementById("showSearch");
const showStatusFilter = document.getElementById("showStatusFilter");
let editingShowId = null;
let nextSetlistRowId = 0;

function createSetlistRow(song = {}) {
  if (!setlistEditor) return;

  const rowId = `setlist-row-${++nextSetlistRowId}`;
  const row = document.createElement("div");
  row.className = "setlist-row";

  const order = document.createElement("span");
  order.className = "setlist-order";
  order.textContent = String(setlistEditor.children.length + 1).padStart(2, "0");

  const titleGroup = document.createElement("div");
  titleGroup.className = "form-group";
  const titleLabel = document.createElement("label");
  titleLabel.htmlFor = `${rowId}-title`;
  titleLabel.textContent = "Música";
  const titleInput = document.createElement("input");
  titleInput.id = `${rowId}-title`;
  titleInput.type = "text";
  titleInput.className = "setlist-title";
  titleInput.placeholder = "Nome da música";
  titleInput.value = song.title || "";
  titleGroup.append(titleLabel, titleInput);

  const bpmGroup = document.createElement("div");
  bpmGroup.className = "form-group";
  const bpmLabel = document.createElement("label");
  bpmLabel.htmlFor = `${rowId}-bpm`;
  bpmLabel.textContent = "BPM";
  const bpmInput = document.createElement("input");
  bpmInput.id = `${rowId}-bpm`;
  bpmInput.type = "number";
  bpmInput.className = "setlist-bpm";
  bpmInput.min = "1";
  bpmInput.max = "300";
  bpmInput.placeholder = "120";
  bpmInput.value = song.bpm || "";
  bpmGroup.append(bpmLabel, bpmInput);

  const clickGroup = document.createElement("div");
  clickGroup.className = "form-group";
  const clickLabel = document.createElement("label");
  clickLabel.htmlFor = `${rowId}-click`;
  clickLabel.textContent = "Clique";
  const clickSelect = document.createElement("select");
  clickSelect.id = `${rowId}-click`;
  clickSelect.className = "setlist-click";
  [
    ["não", "Não"],
    ["sim", "Sim"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    clickSelect.appendChild(option);
  });
  clickSelect.value = song.click === "sim" ? "sim" : "não";
  clickGroup.append(clickLabel, clickSelect);

  const instrumentGroup = document.createElement("div");
  instrumentGroup.className = "form-group setlist-instrument";
  const instrumentLabel = document.createElement("label");
  instrumentLabel.htmlFor = `${rowId}-instruments`;
  instrumentLabel.textContent = "Instrumentos";
  const instrumentInput = document.createElement("input");
  instrumentInput.id = `${rowId}-instruments`;
  instrumentInput.type = "text";
  instrumentInput.className = "setlist-instruments";
  instrumentInput.placeholder = "Ex: guitarra";
  instrumentInput.value = song.instruments || "";
  instrumentGroup.append(instrumentLabel, instrumentInput);

  const notesGroup = document.createElement("div");
  notesGroup.className = "form-group setlist-notes";
  const notesLabel = document.createElement("label");
  notesLabel.htmlFor = `${rowId}-notes`;
  notesLabel.textContent = "Anotações";
  const notesInput = document.createElement("input");
  notesInput.id = `${rowId}-notes`;
  notesInput.type = "text";
  notesInput.className = "setlist-notes-input";
  notesInput.placeholder = "Entrada, tom, trecho...";
  notesInput.value = song.notes || "";
  notesGroup.append(notesLabel, notesInput);

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "setlist-remove";
  removeButton.setAttribute("aria-label", "Remover música");
  removeButton.textContent = "×";
  removeButton.addEventListener("click", () => {
    row.remove();
    updateSetlistNumbers();
  });

  row.append(order, titleGroup, bpmGroup, clickGroup, instrumentGroup, notesGroup, removeButton);
  setlistEditor.appendChild(row);
}

function updateSetlistNumbers() {
  if (!setlistEditor) return;
  Array.from(setlistEditor.children).forEach((row, index) => {
    const order = row.querySelector(".setlist-order");
    if (order) order.textContent = String(index + 1).padStart(2, "0");
  });
}

function readSetlist() {
  if (!setlistEditor) return [];

  return Array.from(setlistEditor.querySelectorAll(".setlist-row"))
    .map(row => ({
      title: row.querySelector(".setlist-title")?.value.trim() || "",
      bpm: row.querySelector(".setlist-bpm")?.value.trim() || "",
      click: row.querySelector(".setlist-click")?.value === "sim" ? "sim" : "não",
      instruments: row.querySelector(".setlist-instruments")?.value.trim() || "",
      notes: row.querySelector(".setlist-notes-input")?.value.trim() || ""
    }))
    .filter(song => song.title);
}

function formatShowDate(value) {
  if (!value) return "Data a confirmar";
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function createShowDetailItem(label, value) {
  const item = document.createElement("div");
  item.className = "show-detail-item";
  const title = document.createElement("span");
  title.textContent = label;
  const content = document.createElement("strong");
  content.textContent = value || "Não informado";
  item.append(title, content);
  return item;
}

function renderShows() {
  renderPracticeInsights();
  if (!showList) return;
  showList.replaceChildren();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = shows.filter(show => {
    const showDate = new Date(`${show.date || ""}T12:00:00`);
    return Number.isFinite(showDate.getTime()) &&
      showDate >= today &&
      show.status !== "Cancelado" &&
      show.status !== "Concluido";
  });
  const nextShow = upcoming.sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];

  const upcomingElement = document.getElementById("upcomingShowCount");
  const preparationElement = document.getElementById("preparationShowCount");
  const setlistCountElement = document.getElementById("setlistSongCount");
  if (upcomingElement) upcomingElement.textContent = upcoming.length;
  if (preparationElement) {
    preparationElement.textContent = shows.filter(show => show.status === "Planejado").length;
  }
  if (setlistCountElement) setlistCountElement.textContent = nextShow?.setlist?.length || 0;

  const query = showSearch?.value.trim().toLocaleLowerCase("pt-BR") || "";
  const status = showStatusFilter?.value || "Todos";
  const filteredShows = [...shows]
    .filter(show => status === "Todos" || (show.status || "Planejado") === status)
    .filter(show => {
      if (!query) return true;
      return `${show.name || ""} ${show.venue || ""} ${show.band || ""}`
        .toLocaleLowerCase("pt-BR")
        .includes(query);
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  if (!filteredShows.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = shows.length
      ? "Nenhum show corresponde aos filtros."
      : "Nenhum show cadastrado. Adicione o primeiro acima.";
    showList.appendChild(empty);
    return;
  }

  filteredShows.forEach(show => {
      const card = document.createElement("article");
      card.className = "show-card";

      const header = document.createElement("div");
      header.className = "show-card-header";
      const heading = document.createElement("div");
      const statusBadge = document.createElement("span");
      statusBadge.className = `show-status ${String(show.status || "Planejado").toLocaleLowerCase("pt-BR").replace("ú", "u")}`;
      statusBadge.textContent = show.status || "Planejado";
      const date = document.createElement("p");
      date.className = "show-card-date";
      date.textContent = formatShowDate(show.date);
      const name = document.createElement("h3");
      name.textContent = show.band ? `${show.band} — ${show.name}` : show.name;
      const venue = document.createElement("p");
      venue.className = "show-card-venue";
      venue.textContent = show.venue;
      heading.append(statusBadge, date, name, venue);

      const actions = document.createElement("div");
      actions.className = "show-card-actions";
      const printButton = document.createElement("button");
      printButton.type = "button";
      printButton.className = "btn btn-secondary";
      printButton.textContent = "Imprimir";
      printButton.addEventListener("click", () => printShow(show));
      const exportButton = document.createElement("button");
      exportButton.type = "button";
      exportButton.className = "btn btn-secondary";
      exportButton.textContent = "Setlist CSV";
      exportButton.addEventListener("click", () => exportShowSetlistCsv(show));
      const shareButton = document.createElement("button");
      shareButton.type = "button";
      shareButton.className = "btn btn-secondary";
      shareButton.textContent = "Compartilhar";
      shareButton.addEventListener("click", () => shareShow(show));
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "btn btn-secondary";
      editButton.textContent = "Editar";
      editButton.addEventListener("click", () => editShow(show.id));
      const duplicateButton = document.createElement("button");
      duplicateButton.type = "button";
      duplicateButton.className = "btn btn-secondary";
      duplicateButton.textContent = "Duplicar";
      duplicateButton.addEventListener("click", () => duplicateShow(show));
      const calendarButton = document.createElement("button");
      calendarButton.type = "button";
      calendarButton.className = "btn btn-secondary";
      calendarButton.textContent = "Calendário";
      calendarButton.addEventListener("click", () => exportShowToCalendar(show));
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn btn-danger";
      deleteButton.textContent = "Excluir";
      deleteButton.addEventListener("click", () => deleteShow(show.id));
      const stageButton = document.createElement("button");
      stageButton.type = "button";
      stageButton.className = "btn btn-secondary";
      stageButton.textContent = "Modo palco";
      stageButton.addEventListener("click", () => openStageMode(show));
      actions.append(printButton, exportButton, shareButton, calendarButton, stageButton, editButton, duplicateButton, deleteButton);
      header.append(heading, actions);

      const body = document.createElement("div");
      body.className = "show-card-body";

      const detailBlock = document.createElement("div");
      detailBlock.className = "show-detail-block";
      const detailTitle = document.createElement("h4");
      detailTitle.textContent = "Detalhes do show";
      const detailList = document.createElement("div");
      detailList.className = "show-detail-list";
      detailList.append(
        createShowDetailItem("Horário", show.time),
        createShowDetailItem("Carga / montagem", show.loadIn),
        createShowDetailItem("Passagem de som", show.soundcheck),
        createShowDetailItem("Cabos", show.cables),
        createShowDetailItem("Microfones", show.microphones),
        createShowDetailItem("Bateria", show.drums),
        createShowDetailItem("Instrumentos", show.instruments),
        createShowDetailItem("Backline", show.backline),
        createShowDetailItem("Checklist", show.checklist),
        createShowDetailItem("Observações", show.notes)
      );
      detailBlock.append(detailTitle, detailList);

      const setlistBlock = document.createElement("div");
      setlistBlock.className = "show-setlist-view";
      const setlistTitle = document.createElement("h4");
      setlistTitle.textContent = `Setlist (${show.setlist?.length || 0} músicas)`;
      const table = document.createElement("div");
      table.className = "show-setlist-table";

      const headerRow = document.createElement("div");
      headerRow.className = "show-setlist-row header";
      ["#", "Música", "BPM", "Clique", "Instrumentos"].forEach(value => {
        const cell = document.createElement("span");
        cell.textContent = value;
        headerRow.appendChild(cell);
      });
      table.appendChild(headerRow);

      (show.setlist || []).forEach((song, index) => {
        const row = document.createElement("div");
        row.className = "show-setlist-row";
        [String(index + 1).padStart(2, "0"), song.title, song.bpm || "-", song.click === "sim" ? "Sim" : "Não", song.instruments || "-"]
          .forEach((value, cellIndex) => {
            const cell = document.createElement("span");
            cell.textContent = value;
            if (cellIndex === 3 && song.click === "sim") cell.className = "click-on";
            row.appendChild(cell);
          });
        table.appendChild(row);
      });

      if (!show.setlist?.length) {
        const emptyRow = document.createElement("div");
        emptyRow.className = "show-setlist-row";
        const emptyCell = document.createElement("span");
        emptyCell.textContent = "Nenhuma música cadastrada.";
        emptyRow.appendChild(emptyCell);
        table.appendChild(emptyRow);
      }
      setlistBlock.append(setlistTitle, table);

      body.append(detailBlock, setlistBlock);
      card.append(header, body);
      showList.appendChild(card);
    });
}

function clearShowForm() {
  editingShowId = null;
  showForm?.reset();
  if (setlistEditor) setlistEditor.replaceChildren();
  createSetlistRow();
  if (saveShowButton) saveShowButton.textContent = "+ Adicionar show";
}

function editShow(id) {
  const show = shows.find(item => item.id === id);
  if (!show) return;

  editingShowId = id;
  document.getElementById("showBand").value = show.band || "";
  document.getElementById("showStatus").value = show.status || "Planejado";
  document.getElementById("showName").value = show.name || "";
  document.getElementById("showDate").value = show.date || "";
  document.getElementById("showVenue").value = show.venue || "";
  document.getElementById("showTime").value = show.time || "";
  document.getElementById("showLoadIn").value = show.loadIn || "";
  document.getElementById("showSoundcheck").value = show.soundcheck || "";
  document.getElementById("showInstruments").value = show.instruments || "";
  document.getElementById("showCables").value = show.cables || "";
  document.getElementById("showMicrophones").value = show.microphones || "";
  document.getElementById("showDrums").value = show.drums || "";
  document.getElementById("showBackline").value = show.backline || "";
  document.getElementById("showChecklist").value = show.checklist || "";
  document.getElementById("showNotes").value = show.notes || "";

  setlistEditor.replaceChildren();
  (show.setlist?.length ? show.setlist : [{}]).forEach(createSetlistRow);
  if (saveShowButton) saveShowButton.textContent = "Salvar alterações";
  document.getElementById("band").scrollIntoView({ behavior: "smooth" });
  document.getElementById("showName").focus();
}

function duplicateShow(show) {
  const copy = {
    ...show,
    id: `show-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: `${show.name} (cópia)`,
    status: "Planejado",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    setlist: (show.setlist || []).map(song => ({ ...song }))
  };
  if (!saveShows([...shows, copy])) return;
  renderShows();
  showNotice("Show duplicado.");
}

async function shareShow(show) {
  const setlist = (show.setlist || []).map((song, index) =>
    `${index + 1}. ${song.title}${song.bpm ? ` — ${song.bpm} BPM` : ""}`
  ).join("\n");
  const text = [
    show.band || "SONORA",
    show.name,
    formatShowDate(show.date),
    show.venue,
    show.time ? `Horário: ${show.time}` : "",
    setlist ? `\nSetlist:\n${setlist}` : ""
  ].filter(Boolean).join("\n");

  try {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ title: show.name, text });
      showNotice("Show compartilhado.");
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      showNotice("Resumo do show copiado.");
    } else {
      showNotice("Compartilhamento não disponível neste navegador.", "error");
    }
  } catch (error) {
    if (error?.name !== "AbortError") {
      console.error("Erro ao compartilhar show:", error);
      showNotice("Não foi possível compartilhar o show.", "error");
    }
  }
}

function exportShowSetlistCsv(show) {
  try {
    window.SONORA_DATA_TOOLS.exportSetlistCsv(
      `sonora-setlist-${String(show.name).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${show.date || "sem-data"}.csv`,
      show
    );
    showNotice("Setlist CSV exportada.");
  } catch (error) {
    console.error("Erro ao exportar setlist:", error);
    showNotice("Não foi possível exportar a setlist.", "error");
  }
}

function exportShowToCalendar(show) {
  try {
    window.SONORA_DATA_TOOLS.exportShowIcs(
      `sonora-show-${String(show.name).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${show.date || "sem-data"}.ics`,
      show
    );
    showNotice("Evento do show gerado. Abra o arquivo para adicioná-lo ao calendário.");
  } catch (error) {
    console.error("Erro ao gerar evento do show:", error);
    showNotice(error.message || "Não foi possível gerar o evento do show.", "error");
  }
}

// ---------- MODO PALCO ----------
// Tela cheia com uma música por vez, letra grande e navegação por toque,
// botões ou setas do teclado. Feita para ler a setlist no palco.

function getStageSongIndex(current, delta, total) {
  if (total <= 0) return 0;
  return Math.min(total - 1, Math.max(0, current + delta));
}

let activeStageOverlay = null;
let stageKeyHandler = null;
let stageWakeLock = null;

async function keepStageScreenOn() {
  if (typeof navigator === "undefined" || !navigator.wakeLock) return;
  try {
    const sentinel = await navigator.wakeLock.request("screen");
    if (!activeStageOverlay) {
      sentinel.release().catch(() => {});
      return;
    }
    stageWakeLock = sentinel;
  } catch (error) {
    console.warn("Não foi possível manter a tela ligada no modo palco:", error);
  }
}

function closeStageMode() {
  if (!activeStageOverlay) return;
  document.removeEventListener("keydown", stageKeyHandler);
  stageKeyHandler = null;
  activeStageOverlay.remove();
  activeStageOverlay = null;
  if (stageWakeLock) {
    const sentinel = stageWakeLock;
    stageWakeLock = null;
    sentinel.release().catch(() => {});
  }
}

function openStageMode(show) {
  const setlist = show.setlist || [];
  if (setlist.length === 0) {
    showNotice("Este show ainda não tem músicas na setlist.", "error");
    return;
  }

  closeStageMode();
  let index = 0;

  const overlay = document.createElement("div");
  overlay.className = "stage-mode";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", `Modo palco: ${show.name}`);

  const counter = document.createElement("p");
  counter.className = "stage-counter";
  const title = document.createElement("h2");
  title.className = "stage-title";
  const meta = document.createElement("p");
  meta.className = "stage-meta";
  const notes = document.createElement("p");
  notes.className = "stage-notes";

  const nav = document.createElement("div");
  nav.className = "stage-nav";
  const previousButton = document.createElement("button");
  previousButton.type = "button";
  previousButton.className = "btn btn-secondary";
  previousButton.textContent = "← Anterior";
  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.className = "btn";
  nextButton.textContent = "Próxima →";
  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "btn btn-secondary";
  closeButton.textContent = "Fechar";
  nav.append(previousButton, nextButton, closeButton);

  function render() {
    const song = setlist[index];
    counter.textContent = `${index + 1} / ${setlist.length}`;
    title.textContent = song.title;
    meta.textContent = [
      song.bpm ? `${song.bpm} BPM` : "",
      song.click === "sim" ? "Clique ligado" : "",
      song.instruments || ""
    ].filter(Boolean).join(" • ");
    notes.textContent = song.notes || "";
    previousButton.disabled = index === 0;
    nextButton.disabled = index === setlist.length - 1;
  }

  function move(delta) {
    index = getStageSongIndex(index, delta, setlist.length);
    render();
  }

  previousButton.addEventListener("click", () => move(-1));
  nextButton.addEventListener("click", () => move(1));
  closeButton.addEventListener("click", closeStageMode);

  stageKeyHandler = event => {
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
    if (event.key === "Escape") closeStageMode();
  };
  document.addEventListener("keydown", stageKeyHandler);

  overlay.append(counter, title, meta, notes, nav);
  document.body.appendChild(overlay);
  activeStageOverlay = overlay;
  render();
  nextButton.focus();
  keepStageScreenOn();
}

function printShow(show) {
  const setlistRows = (show.setlist || []).map((song, index) =>
    `<tr>
      <td>${index + 1}</td>
      <td>${escapePrintText(song.title)}</td>
      <td>${escapePrintText(song.bpm || "-")}</td>
      <td>${song.click === "sim" ? "Sim" : "Não"}</td>
      <td>${escapePrintText(song.instruments || "-")}</td>
      <td>${escapePrintText(song.notes || "-")}</td>
    </tr>`
  ).join("");

  const details = [
    ["Situação", show.status || "Planejado"],
    ["Horário", show.time || "Não informado"],
    ["Carga / montagem", show.loadIn || "Não informada"],
    ["Passagem de som", show.soundcheck || "Não informada"],
    ["Instrumentos", show.instruments || "Não informados"],
    ["Cabos e conexões", show.cables || "Não informados"],
    ["Microfones", show.microphones || "Não informados"],
    ["Bateria e percussão", show.drums || "Não informadas"],
    ["Backline", show.backline || "Não informado"],
    ["Checklist", show.checklist || "Não informado"],
    ["Observações", show.notes || "Nenhuma"]
  ].map(([label, value]) =>
    `<div class="detail"><strong>${escapePrintText(label)}</strong><span>${escapePrintText(value)}</span></div>`
  ).join("");

  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    showNotice("O navegador bloqueou a impressão. Permita novas abas.", "error");
    return;
  }

  const title = escapePrintText(show.name);
  const heading = escapePrintText(show.band ? `${show.band} — ${show.name}` : show.name);
  printWindow.document.write(`<!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${title}</title>
        <style>
          body { color: #171713; font: 14px Arial, sans-serif; margin: 32px; }
          h1 { margin-bottom: 4px; }
          p { margin: 4px 0; }
          .details { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 20px; }
          .detail { border: 1px solid #bbb; padding: 8px; white-space: pre-wrap; }
          .detail strong { display: block; color: #666; font-size: 11px; margin-bottom: 4px; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; }
          th, td { border: 1px solid #bbb; padding: 8px; text-align: left; font-size: 12px; }
          @media print { body { margin: 15mm; } }
        </style>
      </head>
      <body>
        <h1>${heading}</h1>
        <p><b>${escapePrintText(formatShowDate(show.date))}</b> | ${escapePrintText(show.venue)}</p>
        <div class="details">${details}</div>
        <h2>Setlist</h2>
        <table>
          <thead>
            <tr><th>#</th><th>Música</th><th>BPM</th><th>Clique</th><th>Instrumentos</th><th>Anotações</th></tr>
          </thead>
          <tbody>${setlistRows}</tbody>
        </table>
      </body>
    </html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function escapePrintText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function deleteShow(id) {
  const show = shows.find(item => item.id === id);
  if (!show || !confirm(`Excluir o show "${show.name}"?`)) return;
  const remainingShows = shows.filter(item => item.id !== id);
  if (!saveShows(remainingShows)) return;
  if (editingShowId === id) clearShowForm();
  renderShows();
  showNotice("Show excluído.");
}

if (addSetlistSongButton) {
  addSetlistSongButton.addEventListener("click", () => createSetlistRow());
}

if (showSearch) showSearch.addEventListener("input", renderShows);
if (showStatusFilter) showStatusFilter.addEventListener("change", renderShows);

const exportShowsCsvButton = document.getElementById("exportShowsCsvButton");
if (exportShowsCsvButton) {
  exportShowsCsvButton.addEventListener("click", () => {
    try {
      window.SONORA_DATA_TOOLS.exportShowsCsv(
        `sonora-shows-${new Date().toISOString().slice(0, 10)}.csv`,
        shows
      );
      showNotice("Agenda de shows exportada.");
    } catch (error) {
      console.error("Erro ao exportar agenda:", error);
      showNotice("Não foi possível exportar a agenda.", "error");
    }
  });
}

if (showForm) {
  showForm.addEventListener("submit", event => {
    event.preventDefault();

    const showData = {
      band: document.getElementById("showBand").value.trim(),
      status: document.getElementById("showStatus").value,
      name: document.getElementById("showName").value.trim(),
      date: document.getElementById("showDate").value,
      venue: document.getElementById("showVenue").value.trim(),
      time: document.getElementById("showTime").value,
      loadIn: document.getElementById("showLoadIn").value.trim(),
      soundcheck: document.getElementById("showSoundcheck").value.trim(),
      instruments: document.getElementById("showInstruments").value.trim(),
      cables: document.getElementById("showCables").value.trim(),
      microphones: document.getElementById("showMicrophones").value.trim(),
      drums: document.getElementById("showDrums").value.trim(),
      backline: document.getElementById("showBackline").value.trim(),
      checklist: document.getElementById("showChecklist").value.trim(),
      notes: document.getElementById("showNotes").value.trim(),
      setlist: readSetlist()
    };

    if (!showData.name || !showData.date || !showData.venue) {
      showNotice("Preencha nome, data e local do show.", "error");
      return;
    }

    let updatedShows;
    if (editingShowId) {
      updatedShows = shows.map(show =>
        show.id === editingShowId ? { ...show, ...showData, updatedAt: Date.now() } : show
      );
    } else {
      updatedShows = [...shows, {
        id: `show-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        ...showData,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }];
    }

    if (!saveShows(updatedShows)) return;
    showNotice(editingShowId ? "Show atualizado." : "Show adicionado.");
    clearShowForm();
    renderShows();
  });
}

// ---------- BACKUP AND EXPORT ----------

function createBackupSnapshot({ includeUnreadable = false } = {}) {
  if (storageReadErrors.size > 0 && !includeUnreadable) {
    throw new Error(
      "Há dados locais que não puderam ser lidos. Restaure um backup antes de exportar uma cópia completa."
    );
  }

  const snapshot = {
    format: "SONORA_BACKUP",
    version: 1,
    exportedAt: new Date().toISOString(),
    instruments,
    sessions,
    goals: practiceGoals,
    shows,
    earTraining: earTrainingStats
  };

  if (includeUnreadable && storageReadErrors.size > 0) {
    snapshot.unreadableStorage = {};
    storageReadErrors.forEach(key => {
      snapshot.unreadableStorage[key] = localStorage.getItem(key);
    });
  }

  return snapshot;
}

function normalizeBackup(payload) {
  if (
    !payload ||
    typeof payload !== "object" ||
    payload.format !== "SONORA_BACKUP" ||
    payload.version !== 1 ||
    !Array.isArray(payload.instruments) ||
    !Array.isArray(payload.sessions) ||
    !payload.goals ||
    typeof payload.goals !== "object" ||
    Array.isArray(payload.goals)
  ) {
    throw new Error("Este arquivo não é um backup válido do SONORA.");
  }

  const instrumentIds = new Set();
  const restoredInstruments = payload.instruments.map(instrument => {
    if (
      !instrument ||
      typeof instrument !== "object" ||
      !["string", "number"].includes(typeof instrument.id) ||
      (typeof instrument.id === "string" && !instrument.id.trim()) ||
      (typeof instrument.id === "number" && !Number.isFinite(instrument.id)) ||
      !String(instrument.name || "").trim()
    ) {
      throw new Error("O backup contém um instrumento inválido.");
    }

    const id = String(instrument.id);
    if (instrumentIds.has(id)) {
      throw new Error("O backup contém instrumentos com identificadores repetidos.");
    }
    instrumentIds.add(id);

    const image = instrument.image || "";
    if (
      typeof image !== "string" ||
      (image && !/^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(image))
    ) {
      throw new Error("O backup contém uma imagem de instrumento inválida.");
    }

    return {
      ...instrument,
      name: String(instrument.name).trim(),
      image,
      maintenance: Array.isArray(instrument.maintenance)
        ? instrument.maintenance
        : []
    };
  });

  const restoredSessions = payload.sessions.map(session => {
    if (
      !session ||
      typeof session !== "object" ||
      !Number.isFinite(Number(session.duration)) ||
      Number(session.duration) <= 0 ||
      getSessionTimestamp(session) === null
    ) {
      throw new Error("O backup contém uma sessão inválida.");
    }

    return {
      ...session,
      duration: Number(session.duration),
      mode: session.mode === "planned" ? "planned" : "free",
      instrumentId: session.instrumentId == null ? null : session.instrumentId,
      instrumentName: String(session.instrumentName || ""),
      objective: String(session.objective || ""),
      content: String(session.content || ""),
      difficulty: String(session.difficulty || ""),
      notes: String(session.notes || "")
    };
  });

  const goalTargets = payload.goals.instruments &&
    typeof payload.goals.instruments === "object" &&
    !Array.isArray(payload.goals.instruments)
    ? payload.goals.instruments
    : {};
  if (
    payload.goals.instruments != null &&
    (typeof payload.goals.instruments !== "object" ||
      Array.isArray(payload.goals.instruments))
  ) {
    throw new Error("O backup contém metas por instrumento inválidas.");
  }
  const weeklyGoal = payload.goals.weekly == null
    ? 0
    : Number(payload.goals.weekly);

  if (!Number.isFinite(weeklyGoal) || weeklyGoal < 0) {
    throw new Error("O backup contém uma meta semanal inválida.");
  }

  const restoredInstrumentGoals = Object.create(null);
  Object.entries(goalTargets).forEach(([id, value]) => {
    const target = Number(value);
    if (!Number.isFinite(target) || target < 0) {
      throw new Error("O backup contém uma meta por instrumento inválida.");
    }
    if (target > 0) restoredInstrumentGoals[id] = target;
  });

  // Backups antigos não têm o placar do treino de ouvido: nesse caso o placar
  // atual do aparelho é mantido.
  let restoredEarTraining = null;
  if (payload.earTraining != null) {
    try {
      restoredEarTraining = normalizeEarTrainingStats(payload.earTraining);
    } catch (error) {
      throw new Error("O backup contém um placar de treino de ouvido inválido.");
    }
  }

  if (payload.shows != null && !Array.isArray(payload.shows)) {
    throw new Error("O backup contém uma agenda de shows inválida.");
  }

  const showIds = new Set();
  const restoredShows = (payload.shows || []).map(show => {
    if (
      !show ||
      typeof show !== "object" ||
      Array.isArray(show) ||
      !String(show.name || "").trim() ||
      !String(show.venue || "").trim()
    ) {
      throw new Error("O backup contém um show inválido.");
    }

    const showId = String(
      show.id || `show-restored-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    );
    if (showIds.has(showId)) {
      throw new Error("O backup contém shows com identificadores repetidos.");
    }
    showIds.add(showId);

    const validStatuses = ["Planejado", "Confirmado", "Concluido", "Cancelado"];
    if (show.status != null && !validStatuses.includes(show.status)) {
      throw new Error("O backup contém uma situação de show inválida.");
    }
    if (show.setlist != null && !Array.isArray(show.setlist)) {
      throw new Error("O backup contém uma setlist inválida.");
    }

    const setlist = (show.setlist || []).map(song => {
      if (!song || typeof song !== "object" || Array.isArray(song) || !String(song.title || "").trim()) {
        throw new Error("O backup contém uma música inválida.");
      }

      const bpm = song.bpm == null || song.bpm === "" ? "" : Number(song.bpm);
      if (bpm !== "" && (!Number.isInteger(bpm) || bpm < 1 || bpm > 300)) {
        throw new Error("O backup contém um BPM inválido.");
      }
      if (song.click != null && !["sim", "não"].includes(song.click)) {
        throw new Error("O backup contém uma configuração de clique inválida.");
      }

      return {
        title: String(song.title).trim(),
        bpm: bpm === "" ? "" : String(bpm),
        click: song.click === "sim" ? "sim" : "não",
        instruments: String(song.instruments || ""),
        notes: String(song.notes || "")
      };
    });

    return {
      ...show,
      id: showId,
      name: String(show.name).trim(),
      venue: String(show.venue).trim(),
      date: String(show.date || ""),
      band: String(show.band || ""),
      status: show.status || "Planejado",
      checklist: String(show.checklist || ""),
      setlist
    };
  });

  return {
    instruments: restoredInstruments,
    sessions: restoredSessions,
    goals: { weekly: weeklyGoal, instruments: restoredInstrumentGoals },
    shows: restoredShows,
    earTraining: restoredEarTraining
  };
}

function restoreLocalStorageValues(previousValues) {
  Object.entries(previousValues).forEach(([key, value]) => {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  });
}

function persistRestoredBackup(backup) {
  const previousValues = {
    [INSTRUMENTS_KEY]: localStorage.getItem(INSTRUMENTS_KEY),
    [SESSIONS_KEY]: localStorage.getItem(SESSIONS_KEY),
    [GOALS_KEY]: localStorage.getItem(GOALS_KEY),
    [SHOWS_KEY]: localStorage.getItem(SHOWS_KEY),
    [EAR_TRAINING_KEY]: localStorage.getItem(EAR_TRAINING_KEY)
  };

  try {
    localStorage.setItem(INSTRUMENTS_KEY, JSON.stringify(backup.instruments));
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(backup.sessions));
    localStorage.setItem(GOALS_KEY, JSON.stringify(backup.goals));
    localStorage.setItem(SHOWS_KEY, JSON.stringify(backup.shows || []));
    if (backup.earTraining) {
      localStorage.setItem(EAR_TRAINING_KEY, JSON.stringify(backup.earTraining));
    }
  } catch (error) {
    try {
      restoreLocalStorageValues(previousValues);
    } catch (rollbackError) {
      console.error("Falha ao restaurar os dados locais anteriores:", rollbackError);
    }
    throw new Error(
      "Não foi possível restaurar o backup. Libere espaço no armazenamento e tente novamente."
    );
  }

  instruments = backup.instruments;
  sessions = backup.sessions;
  practiceGoals = backup.goals;
  shows = backup.shows || [];
  const earTrainingWasUnreadable = storageReadErrors.has(EAR_TRAINING_KEY);
  storageReadErrors.clear();
  if (backup.earTraining) {
    earTrainingStats = backup.earTraining;
  } else if (earTrainingWasUnreadable) {
    // O backup não trouxe placar: o placar ilegível continua protegido.
    storageReadErrors.add(EAR_TRAINING_KEY);
  }
  renderEarStats();

  if (instrumentSearch) instrumentSearch.value = "";
  if (instrumentFilter) instrumentFilter.value = "Todos";
  if (instrumentConditionFilter) instrumentConditionFilter.value = "Todos";
  if (instrumentSort) instrumentSort.value = "recent";

  renderInstruments();
  renderInstrumentGoalInputs();
  document.getElementById("weeklyGoal").value = practiceGoals.weekly || "";
  renderHistory();
  renderGoalProgress();
  updateDashboard();
  renderStudioOverview();
  renderShows();
}

const exportBackupButton = document.getElementById("exportBackupButton");
if (exportBackupButton) {
  exportBackupButton.addEventListener("click", () => {
    try {
      window.SONORA_DATA_TOOLS.exportJson(
        `sonora-backup-${new Date().toISOString().slice(0, 10)}.json`,
        createBackupSnapshot()
      );
      showNotice("Backup JSON exportado.");
    } catch (error) {
      console.error("Erro ao exportar backup:", error);
      showNotice("Não foi possível exportar o backup.", "error");
    }
  });
}

const exportSessionsCsvButton = document.getElementById("exportSessionsCsvButton");
if (exportSessionsCsvButton) {
  exportSessionsCsvButton.addEventListener("click", () => {
    try {
      if (storageReadErrors.has(SESSIONS_KEY)) {
        throw new Error(
          "O histórico não pôde ser lido. Restaure um backup antes de exportar o CSV."
        );
      }

      window.SONORA_DATA_TOOLS.exportSessionsCsv(
        `sonora-sessoes-${new Date().toISOString().slice(0, 10)}.csv`,
        sessions
      );
      showNotice("Histórico CSV exportado.");
    } catch (error) {
      console.error("Erro ao exportar histórico:", error);
      showNotice("Não foi possível exportar o histórico.", "error");
    }
  });
}

const restoreBackupFile = document.getElementById("restoreBackupFile");
const chooseRestoreFileButton = document.getElementById("chooseRestoreFile");
if (chooseRestoreFileButton && restoreBackupFile) {
  chooseRestoreFileButton.addEventListener("click", () => {
    restoreBackupFile.click();
  });
}

if (restoreBackupFile) {
  restoreBackupFile.addEventListener("change", async () => {
    const file = restoreBackupFile.files?.[0];
    if (!file) return;

    try {
      if (sessionActive) {
        throw new Error("Finalize ou reinicie a prática antes de restaurar um backup.");
      }

      const payload = await window.SONORA_DATA_TOOLS.readJsonFile(file);
      const backup = normalizeBackup(payload);

      if (!confirm(
        "Restaurar este backup substituirá os instrumentos, sessões, metas e shows atuais. " +
        "Um backup dos dados atuais será baixado antes da restauração. Continuar?"
      )) {
        return;
      }

      window.SONORA_DATA_TOOLS.exportJson(
        `sonora-backup-anterior-${new Date().toISOString().slice(0, 10)}.json`,
        createBackupSnapshot({ includeUnreadable: true })
      );
      persistRestoredBackup(backup);
      showNotice("Backup restaurado com sucesso.");
    } catch (error) {
      console.error("Erro ao restaurar backup:", error);
      showNotice(error.message || "Não foi possível restaurar o backup.", "error");
    } finally {
      restoreBackupFile.value = "";
    }
  });
}

// ---------- NAVIGATION ----------

const mobileMenuButton = document.getElementById("mobileMenuButton");
const sidebar = document.querySelector(".sidebar");

function setActiveNavigation(link) {
  document.querySelectorAll(".sidebar nav a").forEach(item => {
    item.classList.toggle("active", item === link);
  });
}

document.querySelectorAll(".sidebar nav a").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    const targetId = link.getAttribute("href")?.slice(1);
    if (!targetId) return;

    setActiveNavigation(link);
    showDashboard();
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
    history.replaceState(null, "", `#${targetId}`);
    sidebar?.classList.remove("menu-open");
    mobileMenuButton?.setAttribute("aria-expanded", "false");
  });
});

if (mobileMenuButton && sidebar) {
  mobileMenuButton.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("menu-open");
    mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
    mobileMenuButton.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  });
}

const navigationSections = Array.from(document.querySelectorAll(".sidebar nav a"))
  .map(link => ({
    link,
    element: document.getElementById(link.getAttribute("href")?.slice(1))
  }))
  .filter(item => item.element);

if ("IntersectionObserver" in window && navigationSections.length) {
  const navigationObserver = new IntersectionObserver(entries => {
    const visible = entries
      .filter(entry => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;

    const match = navigationSections.find(item => item.element === visible.target);
    if (match) setActiveNavigation(match.link);
  }, { rootMargin: "-20% 0px -65% 0px", threshold: [0.05, 0.25, 0.5] });

  navigationSections.forEach(({ element }) => navigationObserver.observe(element));
}

// ---------- COMMAND PALETTE ----------

const commandPalette = document.getElementById("commandPalette");
const commandSearch = document.getElementById("commandSearch");
const commandResults = document.getElementById("commandResults");
const openCommandPaletteButton = document.getElementById("openCommandPalette");
const closeCommandPaletteButton = document.getElementById("closeCommandPalette");
const commandItems = [
  { label: "Ir para o painel", detail: "Visão geral do seu estúdio", keywords: "dashboard inicio", action: () => scrollToSection("dashboard") },
  { label: "Cadastrar instrumento", detail: "Adicionar equipamento ao estúdio", keywords: "instrumento equipamento", action: () => scrollToSection("instruments", "instrumentName") },
  { label: "Iniciar prática", detail: "Abrir o cronômetro de estudo", keywords: "praticar timer cronometro estudo", action: () => scrollToSection("studies", "startButton") },
  { label: "Usar rotina rápida", detail: "Preencher um plano de aquecimento, técnica ou repertório", keywords: "rotina aquecimento tecnica repertorio plano", action: () => scrollToSection("studies", "practiceRoutines") },
  { label: "Treinar ritmo", detail: "Ouvir quatro pulsos e repetir o andamento", keywords: "ritmo pulso bpm desafio", action: () => scrollToSection("practiceLab", "startRhythmChallenge") },
  { label: "Revisar metas", detail: "Ajustar objetivos semanais", keywords: "meta objetivo progresso", action: () => scrollToSection("goals", "weeklyGoal") },
  { label: "Organizar shows", detail: "Banda, setlists e agenda", keywords: "show banda palco setlist", action: () => scrollToSection("band", "showName") },
  { label: "Ver evolução", detail: "Histórico, estatísticas e constância", keywords: "evolucao historico estatistica", action: () => scrollToSection("evolution") },
  { label: "Exportar backup", detail: "Salvar uma cópia completa dos dados", keywords: "backup exportar dados json", action: () => document.getElementById("exportBackupButton")?.click() },
  { label: "Restaurar backup", detail: "Selecionar um arquivo JSON", keywords: "restaurar importar dados json", action: () => document.getElementById("chooseRestoreFile")?.click() }
];
let commandSelection = 0;

function renderCommandResults(query = "") {
  if (!commandResults) return;

  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const matches = commandItems.filter(item =>
    `${item.label} ${item.detail} ${item.keywords}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery)
  );
  commandSelection = Math.min(commandSelection, Math.max(0, matches.length - 1));
  commandResults.replaceChildren();

  if (matches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "command-empty";
    empty.textContent = "Nenhum comando encontrado.";
    commandResults.appendChild(empty);
    return;
  }

  matches.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "command-result";
    button.classList.toggle("is-selected", index === commandSelection);
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(index === commandSelection));

    const copy = document.createElement("span");
    copy.className = "command-result-copy";
    const title = document.createElement("strong");
    title.textContent = item.label;
    const detail = document.createElement("span");
    detail.textContent = item.detail;
    copy.append(title, detail);

    const hint = document.createElement("kbd");
    hint.textContent = "Enter";
    button.append(copy, hint);
    button.addEventListener("click", () => {
      closeCommandPalette();
      item.action();
    });
    commandResults.appendChild(button);
  });
}

function openCommandPalette() {
  if (!commandPalette || typeof commandPalette.showModal !== "function") return;
  commandPalette.showModal();
  commandSelection = 0;
  if (commandSearch) {
    commandSearch.value = "";
    commandSearch.focus();
  }
  renderCommandResults();
}

function closeCommandPalette() {
  if (commandPalette?.open) commandPalette.close();
}

openCommandPaletteButton?.addEventListener("click", openCommandPalette);
closeCommandPaletteButton?.addEventListener("click", closeCommandPalette);
commandSearch?.addEventListener("input", () => {
  commandSelection = 0;
  renderCommandResults(commandSearch.value);
});

commandPalette?.addEventListener("click", event => {
  if (event.target === commandPalette) closeCommandPalette();
});

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === "k") {
    event.preventDefault();
    openCommandPalette();
    return;
  }

  if (!commandPalette?.open || !commandResults) return;
  const visibleButtons = commandResults.querySelectorAll(".command-result");
  if (visibleButtons.length === 0) return;

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    commandSelection = (commandSelection + (event.key === "ArrowDown" ? 1 : -1) + visibleButtons.length) % visibleButtons.length;
    renderCommandResults(commandSearch?.value || "");
    commandResults.querySelectorAll(".command-result")[commandSelection]?.focus();
  } else if (event.key === "Enter") {
    event.preventDefault();
    visibleButtons[commandSelection]?.click();
  }
});

// ---------- QUICK ACTIONS ----------

const quickPracticeLink = document.querySelector(
  '.quick-action-buttons a[href="#studies"]'
);

if (quickPracticeLink) {
  quickPracticeLink.addEventListener("click", event => {
    event.preventDefault();

    if (sessionMode && sessionMode.value !== "free") {
      sessionMode.value = "free";
      sessionMode.dispatchEvent(new Event("change"));
    }

    showDashboard();

    document.getElementById("studies")?.scrollIntoView({
      behavior: "smooth"
    });

    startTimer();
  });
}

// ---------- INITIALIZATION ----------

if (
  typeof navigator !== "undefined" &&
  "serviceWorker" in navigator &&
  typeof location !== "undefined" &&
  location.protocol !== "file:"
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.warn("Não foi possível habilitar o modo offline:", error);
    });
  });
}

function initializeSonora() {
  renderInstruments();
  renderPracticePlaylist();
  renderPracticeRoutines();
  renderChordGuide();
  renderEarStats();
  if (setlistEditor && setlistEditor.children.length === 0) createSetlistRow();
  renderShows();
  refreshStudyInstrumentOptions();
  renderInstrumentGoalInputs();
  document.getElementById("weeklyGoal").value =
    practiceGoals.weekly || "";

  if (sessionMode) sessionMode.dispatchEvent(new Event("change"));

  renderHistory();
  renderGoalProgress();

  updateDashboard();
  renderStudioOverview();

  const maintenanceDate = document.getElementById("maintenanceDate");

  if (maintenanceDate && !maintenanceDate.value) {
    maintenanceDate.value = new Date().toISOString().slice(0, 10);
  }

  restoreActiveSession();
}

initializeSonora();
