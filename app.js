const participants = [
  {
    id: "maya",
    name: "Maya Chen",
    role: "San Francisco design lead",
    timezone: "America/Los_Angeles",
    workHours: { start: 9 * 60, end: 17 * 60 + 30 },
    preferredHours: { start: 10 * 60, end: 16 * 60 },
    busy: { 1: [["09:30", "10:30"], ["13:00", "14:00"]], 2: [["11:00", "12:00"]], 3: [["09:00", "10:00"], ["15:00", "16:00"]], 4: [["12:00", "13:30"]], 5: [["10:00", "11:00"]] },
    fairnessLoad: 3,
    remoteStyle: "Prefers afternoons for collaborative work."
  },
  {
    id: "leo",
    name: "Leo Martins",
    role: "Sao Paulo engineering manager",
    timezone: "America/Sao_Paulo",
    workHours: { start: 8 * 60 + 30, end: 18 * 60 },
    preferredHours: { start: 9 * 60, end: 16 * 60 + 30 },
    busy: { 1: [["10:30", "11:30"], ["15:00", "16:00"]], 2: [["09:00", "10:00"], ["13:30", "14:30"]], 3: [["11:00", "12:00"]], 4: [["08:30", "09:30"], ["16:00", "17:00"]], 5: [["14:00", "15:00"]] },
    fairnessLoad: 1,
    remoteStyle: "Can flex early for critical handoffs."
  },
  {
    id: "amal",
    name: "Amal Rahman",
    role: "Dhaka operations partner",
    timezone: "Asia/Dhaka",
    workHours: { start: 10 * 60, end: 19 * 60 },
    preferredHours: { start: 11 * 60, end: 17 * 60 + 30 },
    busy: { 0: [["15:00", "16:00"]], 1: [["12:30", "13:00"], ["17:00", "18:00"]], 2: [["11:00", "12:00"], ["15:30", "16:30"]], 3: [["13:00", "14:00"]], 4: [["10:30", "11:30"], ["16:00", "17:00"]] },
    fairnessLoad: 5,
    remoteStyle: "Needs clearer agenda context before late-evening meetings."
  },
  {
    id: "sofia",
    name: "Sofia Becker",
    role: "Berlin customer strategist",
    timezone: "Europe/Berlin",
    workHours: { start: 9 * 60, end: 18 * 60 },
    preferredHours: { start: 9 * 60 + 30, end: 16 * 60 + 30 },
    busy: { 1: [["09:00", "10:00"], ["14:00", "15:00"]], 2: [["11:30", "12:30"]], 3: [["10:00", "11:00"], ["16:00", "17:00"]], 4: [["13:00", "14:30"]], 5: [["09:00", "10:00"]] },
    fairnessLoad: 2,
    remoteStyle: "Best with concise meetings that end before local late afternoon."
  },
  {
    id: "takumi",
    name: "Takumi Sato",
    role: "Tokyo platform architect",
    timezone: "Asia/Tokyo",
    workHours: { start: 9 * 60 + 30, end: 18 * 60 + 30 },
    preferredHours: { start: 10 * 60, end: 17 * 60 },
    busy: { 1: [["10:00", "11:00"], ["15:00", "16:00"]], 2: [["13:00", "14:00"]], 3: [["09:30", "10:30"], ["17:00", "18:00"]], 4: [["11:00", "12:00"], ["14:00", "15:00"]], 5: [["16:00", "17:00"]] },
    fairnessLoad: 4,
    remoteStyle: "Protects mornings for architecture deep work."
  }
];

const els = {
  participantList: document.getElementById("participantList"),
  participantTemplate: document.getElementById("participantTemplate"),
  durationSelect: document.getElementById("durationSelect"),
  horizonSelect: document.getElementById("horizonSelect"),
  meetingType: document.getElementById("meetingType"),
  meetingTitle: document.getElementById("meetingTitle"),
  agendaInput: document.getElementById("agendaInput"),
  findSlotsButton: document.getElementById("findSlotsButton"),
  shareLinkButton: document.getElementById("shareLinkButton"),
  viewerTimezone: document.getElementById("viewerTimezone"),
  heatmap: document.getElementById("heatmap"),
  slotResults: document.getElementById("slotResults"),
  remindersPanel: document.getElementById("remindersPanel"),
  meetingHub: document.getElementById("meetingHub")
};

let currentSlots = [];
let currentSelection = [];
let selectedSlot = null;

function getViewerTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function formatTzLabel(timezone) {
  return timezone.replaceAll("_", " ");
}

function pad(num) {
  return String(num).padStart(2, "0");
}

function parseClock(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function getZonedParts(date, timezone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      weekday: "short"
    }).formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday)
  };
}

function formatInTimezone(date, timezone, options = {}) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: options.weekday ?? "short",
    month: options.month ?? "short",
    day: options.day ?? "numeric",
    hour: options.hour ?? "numeric",
    minute: options.minute ?? "2-digit",
    hour12: true
  }).format(date);
}

function formatRange(slot, timezone) {
  const end = new Date(slot.start.getTime() + slot.durationMinutes * 60000);
  return `${formatInTimezone(slot.start, timezone)} - ${new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(end)}`;
}

function minutesToClock(minutes) {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

function isWeekday(weekday) {
  return weekday >= 1 && weekday <= 5;
}

function getParticipantById(id) {
  return participants.find((participant) => participant.id === id);
}

function getSelectedParticipants() {
  return [...els.participantList.querySelectorAll("input:checked")].map((input) => getParticipantById(input.value));
}

function createParticipantList() {
  participants.forEach((participant, index) => {
    const node = els.participantTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector("input").value = participant.id;
    node.querySelector("input").checked = index < 3;
    node.querySelector("strong").textContent = participant.name;
    node.querySelector("small").textContent = `${participant.role} · ${formatTzLabel(participant.timezone)}`;
    node.querySelector(".participant-meta").textContent = `${minutesToClock(participant.workHours.start)}-${minutesToClock(participant.workHours.end)}`;
    els.participantList.appendChild(node);
  });
}

function slotFitsParticipant(slotStartUtc, durationMinutes, participant) {
  const slotEndUtc = new Date(slotStartUtc.getTime() + durationMinutes * 60000);
  const startParts = getZonedParts(slotStartUtc, participant.timezone);
  const endParts = getZonedParts(slotEndUtc, participant.timezone);
  if (!isWeekday(startParts.weekday) || startParts.weekday !== endParts.weekday) {
    return null;
  }

  const startMinutes = startParts.hour * 60 + startParts.minute;
  const endMinutes = endParts.hour * 60 + endParts.minute;
  if (startMinutes < participant.workHours.start || endMinutes > participant.workHours.end) {
    return null;
  }

  const busyBlocks = participant.busy[startParts.weekday] ?? [];
  const overlapsBusy = busyBlocks.some(([busyStart, busyEnd]) => startMinutes < parseClock(busyEnd) && endMinutes > parseClock(busyStart));
  if (overlapsBusy) {
    return null;
  }

  const preferredCenter = (participant.preferredHours.start + participant.preferredHours.end) / 2;
  const centeredMinutes = startMinutes + durationMinutes / 2;
  return {
    startMinutes,
    endMinutes,
    comfortDistance: Math.abs(centeredMinutes - preferredCenter),
    isEdge: startMinutes <= participant.workHours.start + 60 || endMinutes >= participant.workHours.end - 60
  };
}

function getMeetingTypeWeight(type) {
  if (type === "brainstorm") return { focusBias: -8, flexibility: 4 };
  if (type === "customer") return { focusBias: 5, flexibility: -4 };
  if (type === "handoff") return { focusBias: 0, flexibility: 8 };
  return { focusBias: 8, flexibility: 0 };
}

function buildReason(participantFits, fairnessAdjustment, typeWeights) {
  const centeredNames = participantFits.filter((item) => !item.fit.isEdge).map((item) => item.participant.name.split(" ")[0]);
  const edgeNames = participantFits.filter((item) => item.fit.isEdge).map((item) => item.participant.name.split(" ")[0]);
  const comfortText = centeredNames.length ? `${centeredNames.join(", ")} stay inside their preferred windows` : "everyone is near a workday edge";
  const fairnessText = fairnessAdjustment >= 0 ? "the fairness ledger avoids re-penalizing the same region" : `this leans on ${edgeNames.join(" and ")} more than usual`;
  const typeText = typeWeights.focusBias > 0 ? "The meeting type favors a tighter focus window." : "The meeting type allows more flexible collaboration timing.";
  return `${comfortText}, ${fairnessText}. ${typeText}`;
}

function buildBookingUrl(slotStartUtc, durationMinutes, selectedParticipants) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("slot", String(slotStartUtc.getTime()));
  url.searchParams.set("duration", String(durationMinutes));
  url.searchParams.set("participants", selectedParticipants.map((participant) => participant.id).join(","));
  url.searchParams.set("title", els.meetingTitle.value.trim() || "Untitled meeting");
  return url.toString();
}

function copyText(value, onSuccess) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(value).then(onSuccess);
    return;
  }

  window.prompt("Copy this booking link:", value);
  onSuccess();
}

function scoreSlot(slotStartUtc, durationMinutes, selectedParticipants, meetingType) {
  const participantFits = selectedParticipants.map((participant) => ({ participant, fit: slotFitsParticipant(slotStartUtc, durationMinutes, participant) }));
  if (participantFits.some((item) => item.fit === null)) {
    return null;
  }

  const typeWeights = getMeetingTypeWeight(meetingType);
  const comfortPenalty = participantFits.reduce((sum, item) => sum + item.fit.comfortDistance / 20, 0);
  const edgePenalty = participantFits.reduce((sum, item) => sum + (item.fit.isEdge ? 8 : 0), 0);
  const fairnessAdjustment = participantFits.reduce((sum, item) => sum + (item.fit.isEdge ? -item.participant.fairnessLoad * 2.8 : item.participant.fairnessLoad * 1.6), 0);
  const localSpread = Math.max(...participantFits.map((item) => item.fit.startMinutes)) - Math.min(...participantFits.map((item) => item.fit.startMinutes));
  const score = Math.round(100 - comfortPenalty - edgePenalty - localSpread / 45 + fairnessAdjustment + typeWeights.focusBias + typeWeights.flexibility);

  return {
    start: slotStartUtc,
    durationMinutes,
    score,
    participantFits,
    fairnessLabel: fairnessAdjustment >= 8 ? "Fairness-friendly" : fairnessAdjustment >= 0 ? "Balanced" : "Burden-heavy",
    aiReason: buildReason(participantFits, fairnessAdjustment, typeWeights),
    bookingUrl: buildBookingUrl(slotStartUtc, durationMinutes, selectedParticipants),
    title: els.meetingTitle.value.trim() || "Untitled meeting"
  };
}

function findBestSlots(selectedParticipants, durationMinutes, horizonDays, meetingType) {
  const searchStart = new Date(Date.now() + 60 * 60000);
  searchStart.setUTCMinutes(Math.ceil(searchStart.getUTCMinutes() / 30) * 30, 0, 0);
  const searchEnd = new Date(searchStart.getTime() + horizonDays * 24 * 60 * 60000);
  const slots = [];
  for (let cursor = new Date(searchStart); cursor < searchEnd; cursor = new Date(cursor.getTime() + 30 * 60000)) {
    const scored = scoreSlot(cursor, durationMinutes, selectedParticipants, meetingType);
    if (scored) slots.push(scored);
  }

  const deduped = [];
  const seenByHour = new Set();
  slots.sort((a, b) => b.score - a.score || a.start - b.start).forEach((slot) => {
    const key = `${slot.start.toISOString().slice(0, 10)}-${slot.start.getUTCHours()}`;
    if (!seenByHour.has(key) && deduped.length < 6) {
      seenByHour.add(key);
      deduped.push(slot);
    }
  });
  return deduped;
}

function renderHeatmap(rows) {
  els.heatmap.innerHTML = "";
  if (!rows.length) {
    els.heatmap.innerHTML = `<div class="empty-state">Select at least two participants to compare overlapping working hours.</div>`;
    return;
  }

  rows.forEach((row) => {
    const rowEl = document.createElement("div");
    rowEl.className = "heatmap-row";
    const label = document.createElement("div");
    label.className = "heatmap-label";
    label.textContent = row.day;
    rowEl.appendChild(label);
    row.cells.forEach((cell) => {
      const cellEl = document.createElement("div");
      cellEl.className = "heat-cell";
      const intensity = cell.total ? cell.count / cell.total : 0;
      cellEl.style.background = `linear-gradient(135deg, rgba(31, 108, 93, ${0.12 + intensity * 0.46}), rgba(231, 182, 79, ${0.08 + intensity * 0.32}))`;
      cellEl.innerHTML = `<strong>${cell.count}/${cell.total}</strong><span>${cell.label}</span>`;
      rowEl.appendChild(cellEl);
    });
    els.heatmap.appendChild(rowEl);
  });
}

function buildHeatmap(selectedParticipants, durationMinutes, horizonDays) {
  const rows = [];
  const start = new Date();
  for (let dayOffset = 0; dayOffset < horizonDays; dayOffset += 1) {
    const dayDate = new Date(start.getTime() + dayOffset * 24 * 60 * 60000);
    const cells = [];
    for (let block = 0; block < 8; block += 1) {
      const utcHour = 6 + block * 2;
      const utcDate = new Date(Date.UTC(dayDate.getUTCFullYear(), dayDate.getUTCMonth(), dayDate.getUTCDate(), utcHour, 0, 0));
      const count = selectedParticipants.filter((participant) => slotFitsParticipant(utcDate, durationMinutes, participant)).length;
      cells.push({ label: `${pad(utcHour)}:00 UTC`, count, total: selectedParticipants.length });
    }
    rows.push({ day: new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(dayDate), cells });
  }
  renderHeatmap(rows);
}

function renderReminders(slot, selectedParticipants) {
  els.remindersPanel.innerHTML = "";
  if (!slot) {
    els.remindersPanel.innerHTML = `<div class="empty-state">Pick one of the suggested slots to preview reminders in each participant’s local timezone.</div>`;
    return;
  }

  selectedParticipants.forEach((participant) => {
    const item = document.createElement("div");
    item.className = "stack-item";
    const reminderTime = new Date(slot.start.getTime() - 30 * 60000);
    item.innerHTML = `<h3>${participant.name}</h3><p>${participant.role}</p><p>Reminder: ${formatInTimezone(reminderTime, participant.timezone)}</p><p>Meeting: ${formatRange(slot, participant.timezone)}</p>`;
    els.remindersPanel.appendChild(item);
  });
}

function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

function renderMeetingHub(slot, selectedParticipants) {
  if (!slot) {
    els.meetingHub.innerHTML = `<div class="empty-state">Choose a recommended time to generate the agenda hub, participant context, and booking summary.</div>`;
    return;
  }

  const contextBlocks = selectedParticipants.map((participant) => `<div><h4>${participant.name}</h4><p class="hub-meta">${participant.remoteStyle}</p><p class="hub-meta">${formatRange(slot, participant.timezone)}</p></div>`).join("");
  els.meetingHub.innerHTML = `
    <div class="hub-highlight">
      <h3>${slot.title}</h3>
      <p class="hub-meta">${formatRange(slot, getViewerTimezone())}</p>
      <p class="hub-meta">${slot.aiReason}</p>
    </div>
    <div class="hub-list">
      <div><h4>Agenda</h4><p class="hub-meta">${escapeHtml(els.agendaInput.value.trim())}</p></div>
      <div><h4>Attendees</h4><p class="hub-meta">${selectedParticipants.map((participant) => participant.name).join(", ")}</p></div>
      ${contextBlocks}
    </div>
  `;
}

function renderSlots(slots, selectedParticipants) {
  els.slotResults.innerHTML = "";
  if (!slots.length) {
    els.slotResults.innerHTML = `<div class="empty-state">No fully overlapping slots were found in the selected horizon. Try a shorter meeting, a longer search window, or a smaller group.</div>`;
    return;
  }

  slots.forEach((slot, index) => {
    const card = document.createElement("article");
    card.className = "slot-card";
    const participantTags = slot.participantFits.map((item) => `<span class="tag">${item.participant.name.split(" ")[0]}: ${formatRange(slot, item.participant.timezone)}</span>`).join("");
    card.innerHTML = `
      <div class="slot-topline">
        <div>
          <h3>${index === 0 ? "Best overall slot" : `Option ${index + 1}`}</h3>
          <div>${formatRange(slot, getViewerTimezone())}</div>
        </div>
        <div class="score-pill">Score ${slot.score}</div>
      </div>
      <p>${slot.aiReason}</p>
      <div class="slot-tags">
        <span class="tag">${slot.fairnessLabel}</span>
        <span class="tag">${slot.durationMinutes} min</span>
        ${participantTags}
      </div>
      <div class="slot-actions">
        <button class="mini-btn primary" data-action="select" data-index="${index}">Use this slot</button>
        <button class="mini-btn" data-action="copy" data-url="${slot.bookingUrl}">Copy link</button>
      </div>
    `;
    els.slotResults.appendChild(card);
  });

  els.slotResults.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.action === "select") {
        selectedSlot = slots[Number(button.dataset.index)];
        renderReminders(selectedSlot, selectedParticipants);
        renderMeetingHub(selectedSlot, selectedParticipants);
      } else {
        copyText(button.dataset.url, () => {
          button.textContent = "Copied";
          setTimeout(() => { button.textContent = "Copy link"; }, 1200);
        });
      }
    });
  });
}

function handleSearch() {
  currentSelection = getSelectedParticipants();
  if (currentSelection.length < 2) {
    renderHeatmap([]);
    els.slotResults.innerHTML = `<div class="empty-state">Choose at least two participants to generate overlapping meeting options.</div>`;
    renderReminders(null, []);
    renderMeetingHub(null, []);
    return;
  }

  const durationMinutes = Number(els.durationSelect.value);
  const horizonDays = Number(els.horizonSelect.value);
  currentSlots = findBestSlots(currentSelection, durationMinutes, horizonDays, els.meetingType.value);
  selectedSlot = currentSlots[0] ?? null;
  buildHeatmap(currentSelection, durationMinutes, horizonDays);
  renderSlots(currentSlots, currentSelection);
  renderReminders(selectedSlot, currentSelection);
  renderMeetingHub(selectedSlot, currentSelection);
}

function applySharedSlotIfPresent() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("slot")) return;

  const participantIds = (params.get("participants") || "").split(",").map((value) => value.trim()).filter(Boolean);
  if (participantIds.length) {
    [...els.participantList.querySelectorAll("input")].forEach((checkbox) => {
      checkbox.checked = participantIds.includes(checkbox.value);
    });
  }
  if (params.get("title")) {
    els.meetingTitle.value = params.get("title");
  }

  const selectedParticipants = getSelectedParticipants();
  currentSelection = selectedParticipants;
  selectedSlot = {
    start: new Date(Number(params.get("slot"))),
    durationMinutes: Number(params.get("duration") || 60),
    title: params.get("title") || "Shared booking",
    aiReason: "This shared booking link adapts the displayed time to the viewer’s local timezone.",
    participantFits: selectedParticipants.map((participant) => ({ participant, fit: slotFitsParticipant(new Date(Number(params.get("slot"))), Number(params.get("duration") || 60), participant) || { isEdge: false } })),
    fairnessLabel: "Shared booking",
    score: 100,
    bookingUrl: window.location.href
  };

  renderReminders(selectedSlot, selectedParticipants);
  renderMeetingHub(selectedSlot, selectedParticipants);
}

function attachEvents() {
  els.findSlotsButton.addEventListener("click", handleSearch);
  els.shareLinkButton.addEventListener("click", () => {
    const slot = selectedSlot || currentSlots[0];
    if (!slot) return;
    copyText(slot.bookingUrl, () => {
      els.shareLinkButton.textContent = "Link copied";
      setTimeout(() => { els.shareLinkButton.textContent = "Copy booking link"; }, 1200);
    });
  });
  els.participantList.addEventListener("change", handleSearch);
  els.durationSelect.addEventListener("change", handleSearch);
  els.horizonSelect.addEventListener("change", handleSearch);
  els.meetingType.addEventListener("change", handleSearch);
  els.meetingTitle.addEventListener("input", handleSearch);
  els.agendaInput.addEventListener("input", () => renderMeetingHub(selectedSlot, currentSelection));
}

function init() {
  els.viewerTimezone.textContent = `Viewing as ${formatTzLabel(getViewerTimezone())}`;
  createParticipantList();
  attachEvents();
  handleSearch();
  applySharedSlotIfPresent();
}

init();
