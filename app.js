// Chatly Hosting 0.1 — Aternos link dashboard only. No account credentials or private API calls.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}