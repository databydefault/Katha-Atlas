// Public "coming soon" ticker and pop-up. Reads upcoming.json, which the editor page writes.
(async () => {
  "use strict";
  let next;
  try { next = (await (await fetch("upcoming.json", { cache: "no-store" })).json()).upcoming; } catch { return; }
  if (!next || !next.date) return;
  // A session already published in data.js is no longer "coming".
  if ((window.KATHA_SESSIONS || []).some(s => s.session === `Session ${next.number}`)) return;
  const start = new Date(`${next.date}T${next.time || "17:00"}:00+05:30`);
  if (Number.isNaN(start.getTime())) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const when = start.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }) + " IST";
  const remaining = () => {
    let s = Math.floor((start - Date.now()) / 1000);
    if (s <= -3 * 3600) return "Held. Details and photos coming soon.";
    if (s <= 0) return "Happening now";
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s % 60).padStart(2, "0")}s`;
  };
  const label = `Session ${next.number}: ${next.title}`;

  const ticker = el("button", "up-ticker");
  ticker.type = "button";
  const clock = el("strong");
  ticker.append(el("span", "", Date.now() < start ? "COMING SOON" : "KATHA"), el("span", "", label), clock);

  const box = el("dialog", "up-popup");
  const count = el("p", "up-clock");
  const close = el("button", "", "CLOSE ✕");
  close.type = "button";
  close.addEventListener("click", () => box.close());
  box.append(el("p", "up-kicker", `SESSION ${next.number}`), el("h2", "", next.title),
    el("p", "", [(next.countries || []).join(" · "), when].filter(Boolean).join(" | ")));
  if (next.speaker) box.append(el("p", "", next.speaker));
  box.append(count, close);
  box.setAttribute("aria-label", label);
  document.body.append(ticker, box);

  const tick = () => { clock.textContent = count.textContent = remaining(); };
  tick();
  window.setInterval(tick, 1000);
  ticker.addEventListener("click", () => box.showModal && box.showModal());

  // Open the pop-up once per visit, and only before the session starts.
  const key = `katha-seen-${next.number}-${next.date}`;
  let seen = false;
  try { seen = sessionStorage.getItem(key); sessionStorage.setItem(key, "1"); } catch {}
  if (!seen && Date.now() < start && box.showModal) window.setTimeout(() => box.showModal(), 900);
})();
