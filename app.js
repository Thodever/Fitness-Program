"use strict";

const STORAGE_KEY = "remise-en-forme:sessions";

const FILTERS = {
  upcoming: (s, today) => !s.done && s.date >= today,
  today: (s, today) => s.date === today,
  done: (s) => s.done,
  all: () => true,
};

let sessions = loadSessions();
let currentFilter = "upcoming";
let editingId = null;

function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatWhen(session) {
  const base = formatDate(session.date);
  return session.time ? `${base} à ${session.time}` : base;
}

function sessionVolume(session) {
  return session.exercises.reduce((total, ex) => {
    const sets = Number(ex.sets) || 0;
    const reps = Number(ex.reps) || 0;
    return total + sets * reps;
  }, 0);
}

function updateStats() {
  const today = todayISO();
  const total = sessions.length;
  const done = sessions.filter((s) => s.done).length;
  const planned = sessions.filter((s) => !s.done && s.date >= today).length;
  const volume = sessions.filter((s) => s.done).reduce((sum, s) => sum + sessionVolume(s), 0);
  const stats = document.getElementById("stats");
  stats.innerHTML = `
    <span class="stat"><strong>${planned}</strong> à venir</span>
    <span class="stat"><strong>${done}</strong> terminée${done > 1 ? "s" : ""}</span>
    <span class="stat"><strong>${volume.toLocaleString("fr-FR")}</strong> répétitions totales</span>
  `;
  document.getElementById("empty-msg").hidden = total > 0;
}

function visibleSessions() {
  const today = todayISO();
  const predicate = FILTERS[currentFilter];
  return sessions
    .filter((s) => predicate(s, today))
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.time || "").localeCompare(b.time || "");
    });
}

function renderSessions() {
  const list = document.getElementById("session-list");
  const today = todayISO();
  const visible = visibleSessions();

  list.innerHTML = "";
  document.getElementById("empty-msg").hidden = visible.length > 0 || sessions.length === 0;

  for (const session of visible) {
    const card = document.createElement("article");
    card.className = "session-card" + (session.done ? " done" : "") + (session.date === today && !session.done ? " today" : "");

    const badge = session.done
      ? '<span class="badge done">Terminée</span>'
      : session.date === today
        ? '<span class="badge today">Aujourd\'hui</span>'
        : "";

    const exercises = session.exercises
      .map(
        (ex) => `
        <li>
          <span>${escapeHTML(ex.name)}</span>
          <span class="sets-reps">${ex.sets} × ${ex.reps}</span>
        </li>`
      )
      .join("");

    card.innerHTML = `
      <div class="session-head">
        <h3>${escapeHTML(session.name)}${badge}</h3>
        <span class="session-when">${formatWhen(session)}</span>
      </div>
      <ul class="exercise-list">${exercises}</ul>
      ${session.notes ? `<p class="session-notes">${escapeHTML(session.notes)}</p>` : ""}
      <div class="session-actions">
        <button class="btn ${session.done ? "icon-undo" : "icon-success"}" data-action="toggle" data-id="${session.id}">
          ${session.done ? "↩ Marquer à faire" : "✓ Séance terminée"}
        </button>
        <button class="btn subtle" data-action="edit" data-id="${session.id}">Modifier</button>
        <button class="btn icon-danger" data-action="delete" data-id="${session.id}" title="Supprimer">🗑</button>
      </div>
    `;
    list.appendChild(card);
  }

  updateStats();
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

const dialog = document.getElementById("session-dialog");
const form = document.getElementById("session-form");
const exerciseRows = document.getElementById("exercise-rows");

function addExerciseRow(exercise = { name: "", sets: "", reps: "" }) {
  const row = document.createElement("div");
  row.className = "exercise-row";
  row.innerHTML = `
    <input type="text" class="ex-name" placeholder="Exercice (ex. Pompes)" maxlength="60" value="${escapeHTML(exercise.name)}" />
    <input type="number" class="ex-sets" placeholder="Séries" min="1" max="30" value="${exercise.sets}" />
    <input type="number" class="ex-reps" placeholder="Reps" min="1" max="200" value="${exercise.reps}" />
    <button type="button" class="remove-exercise" title="Retirer">✕</button>
  `;
  row.querySelector(".remove-exercise").addEventListener("click", () => {
    row.remove();
    if (!exerciseRows.children.length) addExerciseRow();
  });
  exerciseRows.appendChild(row);
}

function openDialog(session = null) {
  editingId = session ? session.id : null;
  document.getElementById("dialog-title").textContent = session ? "Modifier la séance" : "Nouvelle séance";
  document.getElementById("f-name").value = session ? session.name : "";
  document.getElementById("f-date").value = session ? session.date : todayISO();
  document.getElementById("f-time").value = session ? session.time || "" : "";
  document.getElementById("f-notes").value = session ? session.notes || "" : "";

  exerciseRows.innerHTML = "";
  const exercises = session && session.exercises.length ? session.exercises : [{ name: "", sets: "", reps: "" }];
  exercises.forEach(addExerciseRow);

  dialog.showModal();
  document.getElementById("f-name").focus();
}

function collectExercises() {
  return Array.from(exerciseRows.children)
    .map((row) => ({
      name: row.querySelector(".ex-name").value.trim(),
      sets: row.querySelector(".ex-sets").value,
      reps: row.querySelector(".ex-reps").value,
    }))
    .filter((ex) => ex.name);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const exercises = collectExercises();
  if (!exercises.length) {
    alert("Ajoutez au moins un exercice.");
    return;
  }

  const data = {
    name: document.getElementById("f-name").value.trim(),
    date: document.getElementById("f-date").value,
    time: document.getElementById("f-time").value,
    notes: document.getElementById("f-notes").value.trim(),
    exercises,
  };

  if (editingId) {
    const session = sessions.find((s) => s.id === editingId);
    if (session) Object.assign(session, data);
  } else {
    sessions.push({ id: crypto.randomUUID(), done: false, ...data });
  }

  saveSessions();
  dialog.close();
  renderSessions();
});

document.getElementById("btn-cancel").addEventListener("click", () => dialog.close());
document.getElementById("btn-add-exercise").addEventListener("click", () => addExerciseRow());
document.getElementById("btn-new-session").addEventListener("click", () => openDialog());

document.getElementById("session-list").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  const session = sessions.find((s) => s.id === id);
  if (!session) return;

  if (action === "toggle") {
    session.done = !session.done;
    saveSessions();
    renderSessions();
  } else if (action === "edit") {
    openDialog(session);
  } else if (action === "delete") {
    if (confirm(`Supprimer la séance « ${session.name} » ?`)) {
      sessions = sessions.filter((s) => s.id !== id);
      saveSessions();
      renderSessions();
    }
  }
});

document.querySelector(".filters").addEventListener("click", (event) => {
  const button = event.target.closest(".filter");
  if (!button) return;
  currentFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach((f) => f.classList.toggle("active", f === button));
  renderSessions();
});

renderSessions();
