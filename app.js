"use strict";

const STORAGE_KEY = "remise-en-forme:sessions";

const EXERCISE_LIBRARY = [
  { name: "Pompes", group: "Haut du corps", description: "Pectoraux et triceps. Corps gainé, descendre jusqu'à ce que la poitrine frôle le sol." },
  { name: "Dips sur chaise", group: "Haut du corps", description: "Triceps. Mains posées sur une chaise, descendre et remonter le corps." },
  { name: "Développé épaules", group: "Haut du corps", description: "Épaules. Pousser la charge au-dessus de la tête, dos gainé." },
  { name: "Rowing haltère", group: "Haut du corps", description: "Dos. Buste penché, tirer l'haltère vers la hanche en serrant les omoplates." },
  { name: "Curl biceps", group: "Haut du corps", description: "Biceps. Coudes collés au corps, fléchir puis contrôler la descente." },
  { name: "Tractions", group: "Haut du corps", description: "Dos et biceps. Suspendu à la barre, remonter le menton au-dessus." },
  { name: "Squats", group: "Bas du corps", description: "Cuisse et fessiers. Pieds largeur d'épaules, descendre les hanches en arrière, dos droit." },
  { name: "Fentes", group: "Bas du corps", description: "Jambes et fessiers. Grand pas en avant, genou arrière vers le sol." },
  { name: "Hip thrust", group: "Bas du corps", description: "Fessiers. Épaules surélevées, pousser le bassin vers le haut en serrant." },
  { name: "Mollets debout", group: "Bas du corps", description: "Mollets. Monter sur la pointe des pieds lentement, redescendre contrôlé." },
  { name: "Planche", group: "Gainage", description: "Gainage complet. Avant-bras au sol, corps aligné, tenir la position." },
  { name: "Gainage latéral", group: "Gainage", description: "Obliques. Appui sur le côté, hanche levée, corps bien aligné." },
  { name: "Superman", group: "Gainage", description: "Lombaires et dos. Allongé sur le ventre, décoller bras et jambes." },
  { name: "Crunch", group: "Abdominaux", description: "Abdominaux. Dos au sol, enrouler le buste vers les genoux sans tirer sur la nuque." },
  { name: "Relevés de jambes", group: "Abdominaux", description: "Bas des abdominaux. Allongé, monter les jambes tendues puis redescendre lentement." },
  { name: "Mountain climbers", group: "Cardio", description: "Cardio et gainage. Position de pompe, alterner les genoux vers la poitrine." },
  { name: "Burpees", group: "Cardio", description: "Cardio complet. Squat, pompe, puis saut vertical." },
  { name: "Jumping jacks", group: "Cardio", description: "Échauffement cardio. Sauter en écartant bras et jambes." },
  { name: "Corde à sauter", group: "Cardio", description: "Cardio et coordination. Sauts légers sur la plante des pieds, poignets qui tournent." },
];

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

function findLibraryEntry(name) {
  const needle = (name || "").trim().toLowerCase();
  return EXERCISE_LIBRARY.find((ex) => ex.name.toLowerCase() === needle) || null;
}

function exerciseDescription(ex) {
  return ex.description || (findLibraryEntry(ex.name) || {}).description || "";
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

function formatLoad(charge) {
  if (charge === null || charge === undefined || String(charge).trim() === "") return "";
  const value = String(charge).trim();
  return /^\d+([.,]\d+)?$/.test(value) ? `${value.replace(",", ".")} kg` : value;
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
      .map((ex) => {
        const description = exerciseDescription(ex);
        const charge = formatLoad(ex.charge);
        const detail = [charge, ex.sets && `${ex.sets} série${ex.sets > 1 ? "s" : ""}`, ex.reps && `${ex.reps} reps`]
          .filter(Boolean)
          .join(" · ");
        return `
        <li>
          <div class="ex-info">
            <span class="ex-title">${escapeHTML(ex.name)}</span>
            ${description ? `<span class="ex-desc">${escapeHTML(description)}</span>` : ""}
          </div>
          <span class="sets-reps">${escapeHTML(detail)}</span>
        </li>`;
      })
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

function buildLibrarySelect(selectedName = "") {
  const groups = [...new Set(EXERCISE_LIBRARY.map((ex) => ex.group))];
  const options = ['<option value="">— Choisir un exercice proposé —</option>']
    .concat(
      groups.map((group) => {
        const items = EXERCISE_LIBRARY.filter((ex) => ex.group === group)
          .map((ex) => `<option value="${escapeHTML(ex.name)}"${ex.name === selectedName ? " selected" : ""}>${escapeHTML(ex.name)}</option>`)
          .join("");
        return `<optgroup label="${escapeHTML(group)}">${items}</optgroup>`;
      })
    )
    .join("");
  const select = document.createElement("select");
  select.className = "ex-library";
  select.innerHTML = options;
  return select;
}

function showRowDescription(row) {
  const name = row.querySelector(".ex-name").value.trim();
  const entry = findLibraryEntry(name);
  row.querySelector(".ex-desc").textContent = entry ? entry.description : "";
}

function addExerciseRow(exercise = { name: "", charge: "", sets: "", reps: "" }) {
  const row = document.createElement("div");
  row.className = "exercise-row";

  row.innerHTML = `
    <div class="ex-line">
      <input type="text" class="ex-name" placeholder="Nom de l'exercice" maxlength="60" value="${escapeHTML(exercise.name)}" />
      <button type="button" class="remove-exercise" title="Retirer">✕</button>
    </div>
    <p class="ex-desc"></p>
    <div class="ex-line ex-fields">
      <input type="text" class="ex-charge" placeholder="Charge (kg)" maxlength="20" value="${escapeHTML(exercise.charge || "")}" />
      <input type="number" class="ex-sets" placeholder="Séries" min="1" max="30" value="${exercise.sets}" />
      <input type="number" class="ex-reps" placeholder="Répétitions" min="1" max="200" value="${exercise.reps}" />
    </div>
  `;

  const nameInput = row.querySelector(".ex-name");
  const select = buildLibrarySelect(exercise.name);
  nameInput.parentElement.insertBefore(select, nameInput);

  select.addEventListener("change", () => {
    if (select.value) nameInput.value = select.value;
    showRowDescription(row);
  });
  nameInput.addEventListener("input", () => showRowDescription(row));

  row.querySelector(".remove-exercise").addEventListener("click", () => {
    row.remove();
    if (!exerciseRows.children.length) addExerciseRow();
  });

  showRowDescription(row);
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
  const exercises =
    session && session.exercises.length ? session.exercises : [{ name: "", charge: "", sets: "", reps: "" }];
  exercises.forEach(addExerciseRow);

  dialog.showModal();
  document.getElementById("f-name").focus();
}

function collectExercises() {
  return Array.from(exerciseRows.children)
    .map((row) => ({
      name: row.querySelector(".ex-name").value.trim(),
      charge: row.querySelector(".ex-charge").value.trim(),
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
