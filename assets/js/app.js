import { API_CONFIG, ACTIONS, isApiConfigured } from "../../config/endpoints.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const TABLE_GROUPS = [
  { label: "Utama", tables: ["dashboard", "placement_submissions"] },
  { label: "Program & Semester", tables: ["semesters", "programs", "program_semester_settings", "classes", "hari_libur"] },
  { label: "Dosen & Kalender", tables: ["lecturers", "daftar_dosen", "jadwal_dosen", "events", "sumber_upload"] },
  { label: "Pemelajar", tables: ["students", "student_accounts"] },
  { label: "Kehadiran", tables: ["attendance", "attendance_sessions"] },
  { label: "Nilai & Akademik", tables: ["grades", "certificates", "surveys", "forms", "modules", "assignments", "submissions", "gallery"] },
  { label: "Pengaturan", tables: ["settings", "pilihan", "users"] }
];

const TABLE_LABELS = {
  dashboard: "Dashboard",
  placement_submissions: "Placement Test",
  semesters: "Semester",
  programs: "Program",
  program_semester_settings: "Setting Program/Semester",
  classes: "Kelas",
  daftar_dosen: "Daftar Dosen",
  jadwal_dosen: "Jadwal Dosen",
  events: "Events",
  lecturers: "Lecturers",
  students: "Students",
  attendance: "Attendance",
  hari_libur: "Hari Libur",
  student_accounts: "Akun Pemelajar",
  attendance_sessions: "Sesi Kehadiran",
  grades: "Grades",
  surveys: "Surveys",
  certificates: "Certificates",
  gallery: "Gallery",
  forms: "Forms",
  modules: "Modules",
  assignments: "Assignments",
  submissions: "Submissions",
  settings: "Settings",
  pilihan: "Pilihan",
  sumber_upload: "Sumber Upload",
  users: "Users"
};

const PRIORITY_COLUMNS = {
  placement_submissions: ["id", "submittedAt", "studentName", "email", "country", "totalScore", "recommendedLevel", "assignedLevel", "assignedProgram", "assignedClassName", "reviewStatus"],
  students: ["id", "name", "nama", "country", "negara", "semester", "program", "className", "active", "status"],
  jadwal_dosen: ["id", "date", "hari", "lecturer", "semester", "program", "className", "materi", "startTime", "endTime", "room", "status", "active"],
  daftar_dosen: ["id", "lecturer", "semester", "program", "className", "materi", "kemahiran", "active", "status"],
  attendance: ["id", "date", "studentName", "student_name", "semester", "program", "className", "status", "materi"],
  grades: ["id", "studentId", "studentName", "name", "materi", "uts", "uas", "final", "nilaiAkhir", "predicate", "predikat"],
  certificates: ["id", "studentId", "studentName", "title", "url", "date"],
  default: ["id", "name", "nama", "title", "label", "date", "semester", "program", "className", "active", "status", "createdAt", "updatedAt"]
};

const state = {
  token: sessionStorage.getItem(API_CONFIG.STORAGE_KEY) || "",
  operatorName: sessionStorage.getItem(API_CONFIG.OPERATOR_NAME_KEY) || "",
  data: {},
  schema: {},
  currentTable: "dashboard",
  currentRows: [],
  currentHeaders: [],
  editingRow: null,
  modalMode: "generic"
};

const els = {
  toast: $("#toast"),
  loginPage: $("#loginPage"),
  appPage: $("#appPage"),
  year: $("#year"),
  apiStatus: $("#apiStatus"),
  configWarning: $("#configWarning"),
  loginForm: $("#loginForm"),
  password: $("#operatorPassword"),
  togglePassword: $("#togglePassword"),
  loginSubmit: $("#loginSubmit"),
  loginMessage: $("#loginMessage"),
  sessionBox: $("#sessionBox"),
  sessionText: $("#sessionText"),
  continueBtn: $("#continueBtn"),
  logoutBtnLogin: $("#logoutBtnLogin"),
  logoutBtnApp: $("#logoutBtnApp"),
  operatorName: $("#operatorName"),
  sidebarNav: $("#sidebarNav"),
  refreshBtn: $("#refreshBtn"),
  lastSync: $("#lastSync"),
  pageKicker: $("#pageKicker"),
  pageTitle: $("#pageTitle"),
  dashboardView: $("#dashboardView"),
  tableView: $("#tableView"),
  modalOverlay: $("#modalOverlay"),
  modalKicker: $("#modalKicker"),
  modalTitle: $("#modalTitle"),
  modalClose: $("#modalClose"),
  modalCancel: $("#modalCancel"),
  modalSave: $("#modalSave"),
  rowForm: $("#rowForm")
};

function clean(value) {
  return String(value ?? "").trim();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(showToast._timer);
  showToast._timer = window.setTimeout(() => els.toast.classList.remove("show"), 2800);
}

function setLoginMessage(message, type = "") {
  els.loginMessage.textContent = message || "";
  els.loginMessage.className = `form-message ${type}`.trim();
}

function setLoginLoading(isLoading) {
  els.loginSubmit.disabled = isLoading;
  els.loginSubmit.textContent = isLoading ? "Memvalidasi..." : "Masuk ke Portal";
}

function saveSession({ token, operatorName }) {
  state.token = token || "";
  state.operatorName = operatorName || "Operator BIPA";
  sessionStorage.setItem(API_CONFIG.STORAGE_KEY, state.token);
  sessionStorage.setItem(API_CONFIG.OPERATOR_NAME_KEY, state.operatorName);
}

function clearSession() {
  state.token = "";
  state.operatorName = "";
  state.data = {};
  state.schema = {};
  sessionStorage.removeItem(API_CONFIG.STORAGE_KEY);
  sessionStorage.removeItem(API_CONFIG.OPERATOR_NAME_KEY);
}

function renderSessionBox() {
  els.sessionBox.hidden = !state.token;
  els.sessionText.textContent = `${state.operatorName || "Operator"} sudah masuk.`;
}

async function apiPost(action, payload = {}) {
  if (!isApiConfigured()) throw new Error("URL Apps Script belum dikonfigurasi.");

  const response = await fetch(API_CONFIG.BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, ...payload })
  });

  const raw = await response.text();
  let result;
  try {
    result = JSON.parse(raw);
  } catch (error) {
    throw new Error("Response API bukan JSON valid. Cek deployment Apps Script.");
  }

  if (!result.ok) throw new Error(result.message || "Request gagal.");
  return result;
}

async function apiGet(action, params = {}) {
  if (!isApiConfigured()) throw new Error("URL Apps Script belum dikonfigurasi.");

  const url = new URL(API_CONFIG.BASE_URL);
  url.searchParams.set("action", action);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });

  const response = await fetch(url.toString(), { method: "GET" });
  const raw = await response.text();
  let result;
  try {
    result = JSON.parse(raw);
  } catch (error) {
    throw new Error("Response API bukan JSON valid.");
  }
  if (!result.ok) throw new Error(result.message || "Request gagal.");
  return result;
}

async function checkApi() {
  if (!isApiConfigured()) {
    els.configWarning.hidden = false;
    els.apiStatus.textContent = "API belum dikonfigurasi.";
    return;
  }
  try {
    const result = await apiGet(ACTIONS.PING);
    els.apiStatus.textContent = result.message || "API aktif.";
  } catch (error) {
    els.apiStatus.textContent = "API belum tersambung.";
  }
}

async function validateExistingSession() {
  if (!state.token) {
    renderSessionBox();
    return;
  }
  try {
    const result = await apiPost(ACTIONS.VALIDATE_OPERATOR_SESSION, { token: state.token });
    const data = result.data || {};
    saveSession({ token: state.token, operatorName: data.operatorName || state.operatorName || "Operator BIPA" });
    renderSessionBox();
    setLoginMessage("Sesi operator masih aktif.", "success");
  } catch (error) {
    clearSession();
    renderSessionBox();
    setLoginMessage("Sesi sebelumnya sudah berakhir. Silakan masuk kembali.", "error");
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const password = clean(els.password.value);
  if (!password) {
    setLoginMessage("Password wajib diisi.", "error");
    els.password.focus();
    return;
  }

  setLoginLoading(true);
  setLoginMessage("");

  try {
    const result = await apiPost(ACTIONS.LOGIN_OPERATOR, { password });
    const data = result.data || {};
    if (!data.token) throw new Error("Token tidak dikirim oleh server.");
    saveSession({ token: data.token, operatorName: data.operatorName || "Operator BIPA" });
    els.password.value = "";
    renderSessionBox();
    setLoginMessage("Login berhasil.", "success");
    await openApp();
  } catch (error) {
    clearSession();
    renderSessionBox();
    setLoginMessage(error.message || "Login gagal.", "error");
  } finally {
    setLoginLoading(false);
  }
}

async function handleLogout() {
  if (state.token) {
    try { await apiPost(ACTIONS.LOGOUT_OPERATOR, { token: state.token }); } catch (error) {}
  }
  clearSession();
  els.appPage.hidden = true;
  els.loginPage.hidden = false;
  renderSessionBox();
  setLoginMessage("Anda sudah keluar dari sesi operator.", "success");
}

async function openApp() {
  els.loginPage.hidden = true;
  els.appPage.hidden = false;
  els.operatorName.textContent = state.operatorName || "Operator BIPA";
  renderNav();
  await loadOperatorData();
  renderDashboard();
}

async function loadOperatorData() {
  els.lastSync.textContent = "Memuat data...";
  const result = await apiPost(ACTIONS.OPERATOR_DATA, { token: state.token });
  state.data = result.data || {};
  state.schema = (state.data.schema && state.data.schema.headers) || {};
  els.lastSync.textContent = `Sinkron: ${new Date().toLocaleString("id-ID")}`;
}

function renderNav() {
  els.sidebarNav.innerHTML = "";
  TABLE_GROUPS.forEach((group) => {
    const section = document.createElement("div");
    section.className = "nav-section";
    section.textContent = group.label;
    els.sidebarNav.appendChild(section);

    group.tables.forEach((table) => {
      if (table !== "dashboard" && table !== "placement_submissions" && !(table in state.schema)) {
        // Saat schema belum termuat, tetap render dari daftar tetap.
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `nav-item ${state.currentTable === table ? "active" : ""}`;
      btn.dataset.table = table;
      btn.innerHTML = `<strong>${escapeHtml(TABLE_LABELS[table] || table)}</strong><span>${table === "dashboard" ? "" : escapeHtml(table)}</span>`;
      btn.addEventListener("click", () => switchTable(table));
      els.sidebarNav.appendChild(btn);
    });
  });
}

function switchTable(table) {
  state.currentTable = table;
  $$(".nav-item").forEach((el) => el.classList.toggle("active", el.dataset.table === table));
  if (table === "dashboard") renderDashboard();
  else renderTable(table);
}

function renderDashboard() {
  state.currentTable = "dashboard";
  els.dashboardView.hidden = false;
  els.tableView.hidden = true;
  els.pageKicker.textContent = "Dashboard";
  els.pageTitle.textContent = "Dashboard Operator";
  renderNav();

  const summary = state.data.summary || {};
  const activities = state.data.activities || [];
  const placementRows = state.data.placement_submissions || [];

  els.dashboardView.innerHTML = `
    <div class="stats-grid">
      ${statCard("Total Pemelajar", summary.totalStudents ?? 0)}
      ${statCard("Pemelajar Aktif", summary.activeStudents ?? 0)}
      ${statCard("Placement Masuk", summary.totalPlacement ?? 0)}
      ${statCard("Belum Direview", summary.placementSubmitted ?? 0)}
    </div>
    <div class="dashboard-grid">
      <div class="table-card">
        <div class="table-toolbar"><strong>Placement Test Terbaru</strong><button class="secondary-btn small" data-open-table="placement_submissions">Lihat Semua</button></div>
        ${miniTable("placement_submissions", placementRows.slice(0, 8))}
      </div>
      <div class="table-card">
        <div class="table-toolbar"><strong>Aktivitas Sistem</strong></div>
        <div class="empty-state" style="text-align:left">
          ${(activities.length ? activities.slice(0, 12) : ["Belum ada aktivitas."]).map(item => `<p>• ${escapeHtml(item)}</p>`).join("")}
        </div>
      </div>
    </div>
  `;
  $$('[data-open-table]').forEach((btn) => btn.addEventListener("click", () => switchTable(btn.dataset.openTable)));
}

function statCard(label, value) {
  return `<div class="card"><p class="card-label">${escapeHtml(label)}</p><p class="card-value">${escapeHtml(value)}</p></div>`;
}

function miniTable(table, rows) {
  if (!rows.length) return `<div class="empty-state">Belum ada data.</div>`;
  const headers = getDisplayHeaders(table).slice(0, 6);
  return `
    <div class="table-wrap" style="max-height:360px">
      <table>
        <thead><tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map(row => `<tr>${headers.map(h => `<td>${formatCell(h, row[h])}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>
  `;
}

function renderTable(table) {
  els.dashboardView.hidden = true;
  els.tableView.hidden = false;
  els.pageKicker.textContent = table;
  els.pageTitle.textContent = TABLE_LABELS[table] || table;

  const rows = state.data[table] || [];
  state.currentRows = rows;
  state.currentHeaders = state.schema[table] || [];

  if (!state.currentHeaders.length) {
    els.tableView.innerHTML = `<div class="table-card"><div class="empty-state">Schema untuk <strong>${escapeHtml(table)}</strong> belum tersedia.</div></div>`;
    return;
  }

  els.tableView.innerHTML = `
    <div class="table-card">
      <div class="table-toolbar">
        <div class="left">
          <strong>${escapeHtml(TABLE_LABELS[table] || table)}</strong>
          <span class="chip">${rows.length} baris</span>
        </div>
        <div class="right">
          <input id="tableSearch" class="search" placeholder="Cari data..." />
          <button id="addRowBtn" class="primary-btn small" type="button">Tambah Data</button>
        </div>
      </div>
      <div id="tableContent"></div>
    </div>
  `;

  $("#tableSearch").addEventListener("input", (event) => renderTableRows(table, event.target.value));
  $("#addRowBtn").addEventListener("click", () => openRowModal(table, null));
  renderTableRows(table, "");
}

function renderTableRows(table, keyword) {
  const container = $("#tableContent");
  const q = clean(keyword).toLowerCase();
  const rows = (state.currentRows || []).filter(row => !q || JSON.stringify(row).toLowerCase().includes(q));
  const displayHeaders = getDisplayHeaders(table);

  if (!rows.length) {
    container.innerHTML = `<div class="empty-state">Belum ada data yang cocok.</div>`;
    return;
  }

  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr>${displayHeaders.map(h => `<th>${escapeHtml(h)}</th>`).join("")}<th>Aksi</th></tr></thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              ${displayHeaders.map(h => `<td>${formatCell(h, row[h])}</td>`).join("")}
              <td>${renderActions(table, row)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  $$('[data-edit-id]').forEach((btn) => btn.addEventListener("click", () => {
    const row = state.currentRows.find(r => clean(r.id) === clean(btn.dataset.editId));
    openRowModal(table, row || null);
  }));

  $$('[data-delete-id]').forEach((btn) => btn.addEventListener("click", () => deleteRow(table, btn.dataset.deleteId)));

  $$('[data-review-id]').forEach((btn) => btn.addEventListener("click", () => {
    const row = state.currentRows.find(r => clean(r.id) === clean(btn.dataset.reviewId));
    openPlacementReview(row);
  }));

  $$('[data-place-id]').forEach((btn) => btn.addEventListener("click", () => {
    const row = state.currentRows.find(r => clean(r.id) === clean(btn.dataset.placeId));
    placeStudent(row);
  }));
}

function getDisplayHeaders(table) {
  const all = state.schema[table] || Object.keys((state.data[table] || [])[0] || {});
  const priority = PRIORITY_COLUMNS[table] || PRIORITY_COLUMNS.default;
  const selected = priority.filter(h => all.includes(h));
  const fallback = all.filter(h => !selected.includes(h)).slice(0, 8 - selected.length);
  return [...selected, ...fallback].slice(0, 10);
}

function formatCell(header, value) {
  const v = clean(value);
  if (!v) return `<span style="color:var(--muted)">—</span>`;
  if (["active", "status", "reviewStatus"].includes(header)) {
    const green = ["aktif", "active", "published", "placed", "reviewed", "hadir", "h"].includes(v.toLowerCase());
    const pink = ["submitted", "draft", "nonaktif", "inactive", "th", "batal"].includes(v.toLowerCase());
    return `<span class="chip ${green ? "green" : pink ? "pink" : ""}">${escapeHtml(v)}</span>`;
  }
  if (header.toLowerCase().includes("url") || v.startsWith("http")) {
    return `<a href="${escapeHtml(v)}" target="_blank" rel="noopener">Buka Link</a>`;
  }
  return escapeHtml(v.length > 120 ? `${v.slice(0, 120)}...` : v);
}

function renderActions(table, row) {
  const id = clean(row.id);
  const placementActions = table === "placement_submissions"
    ? `<button class="mini-btn primary" data-review-id="${escapeHtml(id)}" type="button">Review</button><button class="mini-btn" data-place-id="${escapeHtml(id)}" type="button">Jadikan Pemelajar</button>`
    : "";
  return `
    <div class="action-row">
      ${placementActions}
      <button class="mini-btn" data-edit-id="${escapeHtml(id)}" type="button">Edit</button>
      <button class="mini-btn danger" data-delete-id="${escapeHtml(id)}" type="button">Hapus</button>
    </div>
  `;
}

function openRowModal(table, row) {
  state.modalMode = "generic";
  state.currentTable = table;
  state.editingRow = row || {};
  els.modalKicker.textContent = table;
  els.modalTitle.textContent = row ? `Edit ${TABLE_LABELS[table] || table}` : `Tambah ${TABLE_LABELS[table] || table}`;
  renderFormFields(state.schema[table] || [], state.editingRow, table);
  els.modalOverlay.hidden = false;
}

function openPlacementReview(row) {
  state.modalMode = "reviewPlacement";
  state.currentTable = "placement_submissions";
  state.editingRow = row || {};
  els.modalKicker.textContent = "placement_submissions";
  els.modalTitle.textContent = `Review Placement: ${row.studentName || row.id || "Peserta"}`;

  const fields = ["id", "studentName", "email", "country", "kosakataScore", "pilihanGandaScore", "membacaScore", "writingText", "writingScore", "totalScore", "recommendedLevel", "assignedLevel", "assignedProgram", "assignedClassName", "reviewStatus", "reviewNote"];
  renderFormFields(fields, row, "placement_submissions", ["id", "studentName", "email", "country", "kosakataScore", "pilihanGandaScore", "membacaScore", "writingText"]);
  els.modalOverlay.hidden = false;
}

function renderFormFields(headers, row, table, readOnlyFields = []) {
  els.rowForm.innerHTML = headers.map((header) => {
    const value = row?.[header] ?? "";
    const isLong = String(value).length > 80 || ["note", "reviewNote", "writingText", "value"].includes(header);
    const isReadonly = readOnlyFields.includes(header) || ["createdAt", "updatedAt", "reviewedAt", "reviewedBy", "__table", "__row_index"].includes(header);
    const full = isLong ? " full" : "";
    const field = isLong
      ? `<textarea class="textarea" name="${escapeHtml(header)}" ${isReadonly ? "readonly" : ""}>${escapeHtml(value)}</textarea>`
      : `<input class="input" name="${escapeHtml(header)}" value="${escapeHtml(value)}" ${isReadonly ? "readonly" : ""} />`;
    return `<label class="field${full}"><span>${escapeHtml(header)}</span>${field}</label>`;
  }).join("");
}

async function saveModal() {
  const formData = new FormData(els.rowForm);
  const payload = {};
  formData.forEach((value, key) => { payload[key] = value; });

  try {
    els.modalSave.disabled = true;
    if (state.modalMode === "reviewPlacement") {
      if (!payload.id) payload.id = state.editingRow.id;
      await apiPost(ACTIONS.REVIEW_PLACEMENT, { token: state.token, payload });
      showToast("Review placement berhasil disimpan.");
    } else {
      await apiPost(ACTIONS.UPSERT_ROW, { token: state.token, table: state.currentTable, payload });
      showToast("Data berhasil disimpan.");
    }
    closeModal();
    await loadOperatorData();
    if (state.currentTable === "dashboard") renderDashboard();
    else renderTable(state.currentTable);
  } catch (error) {
    showToast(error.message || "Gagal menyimpan data.");
  } finally {
    els.modalSave.disabled = false;
  }
}

async function deleteRow(table, id) {
  if (!id) return showToast("ID data kosong.");
  if (!window.confirm(`Hapus data ${table} dengan ID ${id}?`)) return;

  try {
    await apiPost(ACTIONS.DELETE_ROW, { token: state.token, table, id });
    showToast("Data berhasil dihapus.");
    await loadOperatorData();
    renderTable(table);
  } catch (error) {
    showToast(error.message || "Gagal menghapus data.");
  }
}

async function placeStudent(row) {
  if (!row || !row.id) return showToast("Data placement tidak ditemukan.");
  const ok = window.confirm(`Jadikan ${row.studentName || row.id} sebagai pemelajar aktif?`);
  if (!ok) return;

  try {
    await apiPost(ACTIONS.PLACE_STUDENT, {
      token: state.token,
      payload: {
        id: row.id,
        assignedLevel: row.assignedLevel || row.recommendedLevel || "",
        assignedProgram: row.assignedProgram || row.programInterest || "",
        assignedClassName: row.assignedClassName || ""
      }
    });
    showToast("Placement berhasil dijadikan data pemelajar.");
    await loadOperatorData();
    renderTable("placement_submissions");
  } catch (error) {
    showToast(error.message || "Gagal menjadikan pemelajar.");
  }
}

function closeModal() {
  els.modalOverlay.hidden = true;
  state.editingRow = null;
  state.modalMode = "generic";
}

function bindEvents() {
  els.loginForm.addEventListener("submit", handleLogin);
  els.togglePassword.addEventListener("click", () => {
    const isPassword = els.password.type === "password";
    els.password.type = isPassword ? "text" : "password";
    els.togglePassword.textContent = isPassword ? "Sembunyi" : "Lihat";
  });
  els.continueBtn.addEventListener("click", openApp);
  els.logoutBtnLogin.addEventListener("click", handleLogout);
  els.logoutBtnApp.addEventListener("click", handleLogout);
  els.refreshBtn.addEventListener("click", async () => {
    try {
      await loadOperatorData();
      state.currentTable === "dashboard" ? renderDashboard() : renderTable(state.currentTable);
      showToast("Data berhasil direfresh.");
    } catch (error) {
      showToast(error.message || "Gagal refresh data.");
    }
  });
  els.modalClose.addEventListener("click", closeModal);
  els.modalCancel.addEventListener("click", closeModal);
  els.modalSave.addEventListener("click", saveModal);
  els.modalOverlay.addEventListener("click", (event) => {
    if (event.target === els.modalOverlay) closeModal();
  });
}

async function init() {
  els.year.textContent = new Date().getFullYear();
  bindEvents();
  renderSessionBox();
  await checkApi();
  await validateExistingSession();
}

init();
