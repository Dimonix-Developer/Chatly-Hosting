const list = document.querySelector("#server-list");
const count = document.querySelector("#server-count");
const form = document.querySelector("#create-form");
const message = document.querySelector("#form-message");
const labels = { java: "Java Edition", bedrock: "Bedrock Edition", crossplay: "Java + Bedrock" };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
async function loadServers() {
  try {
    const response = await fetch("/api/servers");
    const data = await response.json();
    const servers = data.servers || [];
    count.textContent = `${servers.length} профилей`;
    if (!servers.length) {
      list.innerHTML = '<div class="empty"><div class="empty-icon">▣</div><b>Пока нет серверов</b><p>Создай первый профиль Java, Bedrock или Crossplay.</p></div>';
      return;
    }
    list.innerHTML = servers.map(server => `
      <article class="server-card">
        <div class="server-card-head"><span class="eyebrow">MINECRAFT</span><span class="status">Узел не подключён</span></div>
        <h3>${escapeHtml(server.name)}</h3>
        <div class="server-type">${labels[server.edition] || "Minecraft"} · ${escapeHtml(server.version)}</div>
        <div class="server-meta">Профиль создан · Ожидает серверный узел</div>
      </article>`).join("");
  } catch {
    message.textContent = "Не удалось связаться с API. Проверь, запущен ли Chatly Hosting.";
  }
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  message.textContent = "Сохраняю профиль…";
  const payload = {
    name: document.querySelector("#server-name").value,
    edition: document.querySelector("#edition").value,
    version: document.querySelector("#version").value
  };
  try {
    const response = await fetch("/api/servers", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка создания");
    message.textContent = data.message;
    form.reset();
    await loadServers();
  } catch (error) { message.textContent = error.message; }
});
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
loadServers();
