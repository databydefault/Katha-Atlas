(() => {
  "use strict";
  const REPO = "databydefault/Katha-Atlas", BRANCH = "main";
  const $ = id => document.getElementById(id);
  let places = [], sessions = [], upcoming = null, chosen = [];
  const say = text => { $("status").textContent = text; };
  const api = async (path, options = {}) => {
    const response = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
      cache: "no-store", ...options,
      headers: { Authorization: `Bearer ${$("token").value.trim()}`, Accept: options.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }
    });
    if (!response.ok) throw new Error(response.status === 401 ? "The token was not accepted." : response.status === 403 || response.status === 404 ? "The token cannot write to this repository." : `GitHub error ${response.status}. Please try again.`);
    return options.raw ? response.text() : response.json();
  };

  // Always read the latest files from GitHub, never a cached page.
  async function load() {
    const head = (await api(`git/ref/heads/${BRANCH}`)).object.sha;
    const data = await api(`contents/data.js?ref=${head}`, { raw: true });
    sessions = JSON.parse(data.slice(data.indexOf("= [") + 2).trim().replace(/;$/, ""));
    upcoming = JSON.parse(await api(`contents/upcoming.json?ref=${head}`, { raw: true })).upcoming;
    return head;
  }

  const numberOf = s => Number(String(s.session).replace(/\D/g, ""));
  const nextNumber = () => Math.max(0, ...sessions.map(numberOf)) + 1;
  const currentNumber = () => $("mode").value === "edit" ? Number($("pick").value) : nextNumber();

  function drawChosen() {
    $("chosen").replaceChildren(...chosen.map((place, i) => {
      const item = document.createElement("li"), button = document.createElement("button");
      button.type = "button";
      button.textContent = `${place.flag} ${place.name} ✕`;
      button.addEventListener("click", () => { chosen.splice(i, 1); drawChosen(); });
      item.append(button);
      return item;
    }));
  }

  const textFields = ["title", "date", "teller", "embassy", "chair", "region", "theme", "tale", "summary", "link"];
  function fill(values, names) {
    textFields.forEach(key => { $(key).value = values[key] || ""; });
    $("time").value = values.time || "17:00";
    $("focus").value = parseInt(String(values.focus || "50% 50%").split(" ")[1], 10) || 50;
    $("photo").value = "";
    $("replace").checked = false;
    chosen = names.map(name => places.find(p => p.name === name)).filter(Boolean);
    $("preview").hidden = !values.photo;
    if (values.photo) $("preview").src = values.photo;
    $("preview").style.objectPosition = `50% ${$("focus").value}%`;
    drawChosen();
  }

  function show() {
    const mode = $("mode").value;
    $("pickRow").hidden = mode !== "edit";
    $("fields").hidden = mode === "clear";
    $("held").hidden = mode === "announce";
    $("send").textContent = mode === "clear" ? "Remove announcement" : mode === "announce" ? "Publish countdown" : "Publish to website";
    if (mode === "edit") {
      const s = sessions.find(s => numberOf(s) === Number($("pick").value));
      fill(s, s.places.map(p => p.name));
    } else {
      const u = upcoming || {};
      fill({ title: u.title, date: u.date, time: u.time, teller: u.speaker }, u.countries || []);
    }
    $("number").textContent = `Session ${currentNumber()}`;
  }

  function refresh() {
    $("pick").replaceChildren(...[...sessions].reverse().map(s => new Option(`${numberOf(s)}. ${s.title}`, numberOf(s))));
    $("themes").replaceChildren(...[...new Set(sessions.map(s => s.theme))].map(t => new Option(t)));
    show();
  }

  $("connect").addEventListener("click", async () => {
    try {
      say("Connecting...");
      places = await (await fetch("places.json", { cache: "no-store" })).json();
      $("countries").replaceChildren(...places.map(p => new Option(p.name)));
      await load();
      try { sessionStorage.setItem("katha-token", $("token").value.trim()); } catch {}
      $("work").disabled = false;
      refresh();
      say(`Connected. ${sessions.length} sessions are published.`);
    } catch (error) { say(error.message); }
  });
  $("mode").addEventListener("change", show);
  $("pick").addEventListener("change", show);
  $("add").addEventListener("click", () => {
    const place = places.find(p => p.name.toLowerCase() === $("country").value.trim().toLowerCase());
    if (!place) return say("Choose a country name from the list.");
    if (!chosen.includes(place)) chosen.push(place);
    $("country").value = "";
    drawChosen();
    say("");
  });
  $("photo").addEventListener("change", () => {
    const file = $("photo").files[0];
    if (!file) return;
    $("preview").src = URL.createObjectURL(file);
    $("preview").hidden = false;
  });
  $("focus").addEventListener("input", () => { $("preview").style.objectPosition = `50% ${$("focus").value}%`; });

  // Shrink the photo in the browser so the public page stays fast.
  async function shrink(file) {
    const url = URL.createObjectURL(file), image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    return canvas.toDataURL("image/jpeg", 0.82).split(",")[1];
  }

  $("form").addEventListener("submit", async event => {
    event.preventDefault();
    const mode = $("mode").value, value = id => $(id).value.trim();
    if (mode !== "clear") {
      if (!value("title") || !value("date") || !chosen.length) return say("Please fill in the title, date and at least one country.");
      if (mode !== "announce" && !value("tale")) return say("Please write a few lines about the session.");
      if (value("link") && !value("link").startsWith("https://")) return say("The report link must start with https://");
    }
    const number = currentNumber();
    if (!window.confirm(mode === "clear" ? "Remove the upcoming announcement from the public website?" : `Publish Session ${number} "${value("title")}" to the public website?`)) return;
    $("send").disabled = true;
    say("Publishing...");
    try {
      const head = await load();
      if (mode !== "edit" && number !== nextNumber()) throw new Error("Someone else published in the meantime. Please check the session number and try again.");
      const files = [];
      const setUpcoming = next => files.push({ path: "upcoming.json", content: JSON.stringify({ upcoming: next }, null, 2) + "\n" });
      if (mode === "clear") setUpcoming(null);
      else if (mode === "announce") setUpcoming({ number, title: value("title"), date: value("date"), time: value("time"), countries: chosen.map(p => p.name), speaker: value("teller") });
      else {
        const old = sessions.find(s => numberOf(s) === number) || {};
        let photos = old.photos?.length ? old.photos : old.photo ? [old.photo] : [];
        const picked = [...$("photo").files];
        if (picked.length) {
          if ($("replace").checked) photos = [];
          const added = [];
          for (const [i, file] of picked.entries()) {
            say(`Uploading photo ${i + 1} of ${picked.length}...`);
            const path = `photos/session-${String(number).padStart(2, "0")}-${Date.now()}-${i + 1}.jpg`;
            const blob = await api("git/blobs", { method: "POST", body: JSON.stringify({ content: await shrink(file), encoding: "base64" }) });
            files.push({ path, sha: blob.sha });
            added.push(path);
          }
          photos = photos.concat(added);
        }
        const session = {
          country: chosen.map(p => p.name).join(" · "),
          places: chosen.map(({ name, map, lonlat, isCountry }) => ({ name, map, lonlat, isCountry })),
          flag: chosen.map(p => p.flag).join(" "),
          region: value("region").toUpperCase(), lonlat: chosen[0].lonlat,
          date: value("date"), session: `Session ${number}`, title: value("title"), theme: value("theme"),
          tale: value("tale"), summary: value("summary") || value("tale").split(/(?<=[.!?])\s+(?=[A-Z])/)[0],
          teller: value("teller"), embassy: value("embassy"), chair: value("chair"), link: value("link"),
          photo: photos[0] || "", photos, focus: `50% ${$("focus").value}%`
        };
        const list = sessions.filter(s => numberOf(s) !== number).concat(session).sort((a, b) => numberOf(a) - numberOf(b));
        files.push({ path: "data.js", content: `// Katha sessions. [longitude, latitude]. 'map' = country names used by the atlas.\nwindow.KATHA_SESSIONS = ${JSON.stringify(list, null, 2)};\n` });
        if (upcoming && upcoming.number === number) setUpcoming(null);
      }
      // One commit, so the site never ends up half updated.
      const base = await api(`git/commits/${head}`);
      const tree = await api("git/trees", { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree: files.map(f => ({ mode: "100644", type: "blob", ...f })) }) });
      const commit = await api("git/commits", { method: "POST", body: JSON.stringify({ message: mode === "clear" ? "Remove upcoming announcement" : `${mode === "announce" ? "Announce" : "Publish"} Katha session ${number}`, tree: tree.sha, parents: [head] }) });
      await api(`git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) });
      await load();
      refresh();
      say("Done. The website updates in a few minutes (sometimes up to 10).");
    } catch (error) { say(error.message); }
    $("send").disabled = false;
  });

  try { $("token").value = sessionStorage.getItem("katha-token") || ""; } catch {}
})();
