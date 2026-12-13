(function (global) {
  "use strict";

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  function exportJson(filename, data) {
    downloadFile(
      filename,
      `${JSON.stringify(data, null, 2)}\n`,
      "application/json;charset=utf-8"
    );
  }

  function escapeCsvCell(value) {
    let text = value == null ? "" : String(value);

    if (/^\s*[=+\-@]/.test(text)) {
      text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportSessionsCsv(filename, sessions) {
    const columns = [
      ["Data", session => session.date || ""],
      ["Duração (segundos)", session => Number(session.duration) || 0],
      ["Tipo", session => session.mode === "planned" ? "Planejada" : "Livre"],
      ["Instrumento", session => session.instrumentName || ""],
      ["Objetivo", session => session.objective || ""],
      ["Conteúdo", session => session.content || ""],
      ["Dificuldades", session => session.difficulty || ""],
      ["Anotações", session => session.notes || ""]
    ];

    const rows = [
      columns.map(([heading]) => escapeCsvCell(heading)).join(","),
      ...sessions.map(session =>
        columns.map(([, getValue]) => escapeCsvCell(getValue(session))).join(",")
      )
    ];

    downloadFile(filename, `\uFEFF${rows.join("\r\n")}\r\n`, "text/csv;charset=utf-8");
  }

  function exportShowsCsv(filename, shows) {
    const columns = [
      ["Evento", show => show.name || ""],
      ["Banda", show => show.band || ""],
      ["Situação", show => show.status || "Planejado"],
      ["Data", show => show.date || ""],
      ["Horário", show => show.time || ""],
      ["Local", show => show.venue || ""],
      ["Carga", show => show.loadIn || ""],
      ["Passagem de som", show => show.soundcheck || ""],
      ["Músicas", show => (show.setlist || []).map(song => song.title).join(" | ")],
      ["Instrumentos", show => show.instruments || ""],
      ["Cabos", show => show.cables || ""],
      ["Microfones", show => show.microphones || ""],
      ["Bateria", show => show.drums || ""],
      ["Backline", show => show.backline || ""],
      ["Checklist", show => show.checklist || ""],
      ["Observações", show => show.notes || ""]
    ];
    const rows = [
      columns.map(([heading]) => escapeCsvCell(heading)).join(","),
      ...shows.map(show =>
        columns.map(([, getValue]) => escapeCsvCell(getValue(show))).join(",")
      )
    ];
    downloadFile(filename, `\uFEFF${rows.join("\r\n")}\r\n`, "text/csv;charset=utf-8");
  }

  function exportSetlistCsv(filename, show) {
    const columns = [
      ["Ordem", (_song, index) => index + 1],
      ["Música", song => song.title || ""],
      ["BPM", song => song.bpm || ""],
      ["Clique", song => song.click === "sim" ? "Sim" : "Não"],
      ["Instrumentos", song => song.instruments || ""],
      ["Anotações", song => song.notes || ""]
    ];
    const rows = [
      columns.map(([heading]) => escapeCsvCell(heading)).join(","),
      ...(show.setlist || []).map((song, index) =>
        columns.map(([, getValue]) => escapeCsvCell(getValue(song, index))).join(",")
      )
    ];
    downloadFile(filename, `\uFEFF${rows.join("\r\n")}\r\n`, "text/csv;charset=utf-8");
  }

  function readJsonFile(file) {
    if (!file) {
      return Promise.reject(new Error("Selecione um arquivo JSON."));
    }

    if (file.size > 50 * 1024 * 1024) {
      return Promise.reject(new Error("O backup deve ter no máximo 50 MB."));
    }

    return file.text().then(text => {
      try {
        return JSON.parse(text);
      } catch (error) {
        throw new Error("O arquivo selecionado não contém um JSON válido.");
      }
    });
  }

  function escapeIcsText(value) {
    return String(value == null ? "" : value)
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\r?\n/g, "\\n");
  }

  // RFC 5545: linhas com mais de 75 caracteres são quebradas com CRLF + espaço.
  function foldIcsLine(line) {
    if (line.length <= 75) return line;

    const parts = [line.slice(0, 75)];
    for (let index = 75; index < line.length; index += 74) {
      parts.push(` ${line.slice(index, index + 74)}`);
    }
    return parts.join("\r\n");
  }

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function formatIcsDate(year, month, day) {
    return `${year}${pad(month)}${pad(day)}`;
  }

  // Agenda do show em formato iCalendar: abre no app Calendário (iPhone/Mac)
  // e no Google Agenda sem depender de nenhum serviço externo.
  function buildShowIcs(show, now = new Date()) {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(show.date || ""));
    if (!dateMatch) {
      throw new Error("Este show não tem data válida para o calendário.");
    }

    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    const timeMatch = /^(\d{2}):(\d{2})$/.exec(String(show.time || ""));

    let startLine;
    let endLine;
    if (timeMatch) {
      const startHour = Number(timeMatch[1]);
      const startMinute = Number(timeMatch[2]);
      const start = new Date(year, month - 1, day, startHour, startMinute);
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
      // Horário sem fuso (floating): o Calendário usa o fuso local do aparelho.
      startLine = `DTSTART:${formatIcsDate(year, month, day)}T${pad(startHour)}${pad(startMinute)}00`;
      endLine = `DTEND:${formatIcsDate(end.getFullYear(), end.getMonth() + 1, end.getDate())}T${pad(end.getHours())}${pad(end.getMinutes())}00`;
    } else {
      const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
      startLine = `DTSTART;VALUE=DATE:${formatIcsDate(year, month, day)}`;
      endLine = `DTEND;VALUE=DATE:${formatIcsDate(
        nextDay.getUTCFullYear(),
        nextDay.getUTCMonth() + 1,
        nextDay.getUTCDate()
      )}`;
    }

    const setlist = (show.setlist || []).map((song, index) =>
      `${index + 1}. ${song.title}${song.bpm ? ` (${song.bpm} BPM)` : ""}`
    );
    const description = [
      `Situação: ${show.status || "Planejado"}`,
      show.time ? `Horário: ${show.time}` : "",
      show.loadIn ? `Carga / montagem: ${show.loadIn}` : "",
      show.soundcheck ? `Passagem de som: ${show.soundcheck}` : "",
      setlist.length ? `Setlist:\n${setlist.join("\n")}` : ""
    ].filter(Boolean).join("\n");

    const summary = show.band ? `${show.band} — ${show.name}` : show.name;
    const stamp = [
      now.getUTCFullYear(),
      pad(now.getUTCMonth() + 1),
      pad(now.getUTCDate()),
      "T",
      pad(now.getUTCHours()),
      pad(now.getUTCMinutes()),
      pad(now.getUTCSeconds()),
      "Z"
    ].join("");

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SONORA//Agenda de shows//PT",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${escapeIcsText(show.id)}@sonora`,
      `DTSTAMP:${stamp}`,
      startLine,
      endLine,
      `SUMMARY:${escapeIcsText(summary)}`,
      `LOCATION:${escapeIcsText(show.venue)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ];

    return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
  }

  function exportShowIcs(filename, show) {
    downloadFile(filename, buildShowIcs(show), "text/calendar;charset=utf-8");
  }

  global.SONORA_DATA_TOOLS = Object.freeze({
    exportJson,
    exportSessionsCsv,
    exportShowsCsv,
    exportSetlistCsv,
    exportShowIcs,
    buildShowIcs,
    readJsonFile
  });
})(window);
