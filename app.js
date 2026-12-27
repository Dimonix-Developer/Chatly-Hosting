// Chatly Hosting 0.3. Profiles are local metadata; no game server is provisioned.
const KEY = "chatly-hosting-profiles-v3";
const $ = (selector) => document.querySelector(selector);
const labels = { java: "Java Edition", bedrock: "Bedrock Edition", crossplay: "Java + Bedrock" };
let editingId = null;
let installPrompt = null;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
function readProfiles() {
  try {
    let raw = localStorage.getItem(KEY);
    if (raw === null) {
      // Keep profiles created by the previous prototype version.
      raw = localStorage.getItem("chatly-hosting-profiles-v2") || "[]";
    }
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((item) => item && typeof item.name === "string").map((item) => ({
      id: String(item.id || (crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random())),
      name: item.name.slice(0, 32),
      type: ["java", "bedrock", "crossplay"].includes(item.type) ? item.type : "java",
      version: String(item.version || "Последняя доступная"),
      createdAt: item.createdAt || new Date().toISOString()
    })) : [];
  } catch { return []; }
}
function writeProfiles(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
}
function updateStats(items) {
  $("#stat-total").textContent = items.length;
  $("#stat-java").textContent = items.filter((x) => x.type === "java").length;
  $("#stat-bedrock").textContent = items.filter((x) => x.type === "bedrock").length;
  $("#stat-crossplay").textContent = items.filter((x) => x.type === "crossplay").length;
}
function render() {
  const all = readProfiles();
  updateStats(all);
  const query = $("#server-search").value.trim().toLowerCase();
  const filter = $("#server-filter").value;
  const items = all.filter((item) => item.name.toLowerCase().includes(query) && (filter === "all" || item.type === filter));
  const host = $("#server-list");
  if (!items.length) {
    host.innerHTML = '<div class="empty">' + (all.length ? "Ничего не найдено. Измени поиск или фильтр." : "Пока профилей нет. Создай первый ниже.") + "</div>";
    return;
  }
  host.innerHTML = items.map((item) => {
    const id = escapeHtml(item.id);
    return '<article class="server-card"><div class="server-top"><div class="server-icon">⛏</div><div class="server-heading"><h3>' + escapeHtml(item.name) + '</h3><div class="server-type">' + escapeHtml(labels[item.type] || "Minecraft") + " · " + escapeHtml(item.version || "Версия не указана") + '</div></div><span class="status-pill">Профиль</span></div><p class="card-hint">Сохранён в этом браузере · игровой узел не подключён</p><div class="card-actions"><button class="btn primary" data-open="' + id + '" type="button">Открыть провайдера ↗</button><button class="btn ghost" data-edit="' + id + '" type="button">Изменить</button><button class="btn danger" data-delete="' + id + '" type="button">Удалить</button></div></article>';
  }).join("");
  host.querySelectorAll("[data-open]").forEach((button) => button.addEventListener("click", () => window.open("https://aternos.org/servers/", "_blank", "noopener,noreferrer")));
  host.querySelectorAll("[data-edit]").forEach((button) => button.addEventListener("click", () => beginEdit(button.dataset.edit)));
  host.querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", () => {
    const profile = all.find((x) => x.id === button.dataset.delete);
    if (!profile || !confirm('Удалить профиль «' + profile.name + '» из этого браузера?')) return;
    writeProfiles(readProfiles().filter((x) => x.id !== profile.id));
    if (editingId === profile.id) resetForm();
    render();
  }));
}
function resetForm() {
  editingId = null;
  $("#create-form").reset();
  $("#form-title").textContent = "Создать профиль сервера";
  $("#save-profile").textContent = "Добавить профиль";
  $("#cancel-edit").hidden = true;
}
function beginEdit(id) {
  const item = readProfiles().find((x) => x.id === id);
  if (!item) return;
  editingId = id;
  $("#server-name").value = item.name;
  $("#server-type").value = item.type;
  $("#server-version").value = item.version;
  $("#form-title").textContent = "Изменить профиль";
  $("#save-profile").textContent = "Сохранить изменения";
  $("#cancel-edit").hidden = false;
  $("#create").scrollIntoView({ behavior: "smooth" });
}
$("#create-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("#server-name").value.trim();
  if (!name) return;
  const profiles = readProfiles();
  const data = { name, type: $("#server-type").value, version: $("#server-version").value };
  if (editingId) {
    const index = profiles.findIndex((x) => x.id === editingId);
    if (index >= 0) profiles[index] = { ...profiles[index], ...data, updatedAt: new Date().toISOString() };
  } else {
    profiles.push({ ...data, id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), createdAt: new Date().toISOString() });
  }
  writeProfiles(profiles);
  resetForm();
  render();
  $("#servers").scrollIntoView({ behavior: "smooth" });
});
$("#cancel-edit").addEventListener("click", resetForm);
$("#server-search").addEventListener("input", render);
$("#server-filter").addEventListener("change", render);
$("#export-data").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ format: "chatly-hosting-profiles", version: 1, profiles: readProfiles() }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "chatly-hosting-profiles.json"; link.click();
  URL.revokeObjectURL(url);
  $("#data-message").textContent = "Экспорт готов.";
});
$("#import-data").addEventListener("change", async (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const incoming = Array.isArray(parsed) ? parsed : parsed.profiles;
    if (!Array.isArray(incoming)) throw new Error("Неверный формат");
    const valid = incoming.filter((x) => x && typeof x.name === "string" && ["java", "bedrock", "crossplay"].includes(x.type)).map((x) => ({
      id: String(x.id || (crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random())),
      name: x.name.slice(0, 32), type: x.type, version: String(x.version || "Последняя доступная")
    }));
    if (!valid.length) throw new Error("В файле нет профилей подходящего формата");
    const existing = readProfiles();
    const merged = [...existing];
    valid.forEach((item) => { if (!merged.some((x) => x.id === item.id)) merged.push(item); });
    writeProfiles(merged);
    $("#data-message").textContent = "Импортировано профилей: " + valid.length;
    render();
  } catch (error) { $("#data-message").textContent = "Не удалось импортировать: " + error.message; }
  event.target.value = "";
});
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault(); installPrompt = event; $("#install-app").hidden = false;
});
$("#install-app").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("#install-app").hidden = true;
});
render();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}