(() => {
  "use strict";
  const S = window.KATHA_SESSIONS || [];
  const n = S.length;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
  const dateLabel = value => {
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? esc(value) :
      date.toLocaleDateString("en-GB", {day:"numeric", month:"long", year:"numeric"});
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const setText = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = value; };

  // Multilingual Katha wordmark. CSS animation is deliberately used rather than a raster GIF.
  const wordmark = [
    ["KATHA","Latin"], ["कथा","Devanagari"], ["কথা","Bengali"],
    ["கதை","Tamil"], ["物語","Japanese"], ["이야기","Korean"], ["حكاية","Arabic"]
  ];
  let wordIndex = 0;
  const morphWord = $("#morphWord");
  if (morphWord) {
    morphWord.textContent = wordmark[0][0];
    window.setInterval(() => {
      if (document.hidden || reduceMotion) return;
      wordIndex = (wordIndex + 1) % wordmark.length;
      morphWord.style.animation = "none";
      void morphWord.offsetWidth;
      morphWord.textContent = wordmark[wordIndex][0];
      morphWord.lang = ({Latin:"en",Devanagari:"hi",Bengali:"bn",Tamil:"ta",Japanese:"ja",Korean:"ko",Arabic:"ar"})[wordmark[wordIndex][1]];
      morphWord.style.animation = "";
    }, 1750);
  }

  // Paper / Night appearance toggle; remembers the setting locally.
  const themeToggle = $("#themeToggle");
  const themeLabel = $("#themeLabel");
  let theme = "paper";
  try { theme = localStorage.getItem("katha-theme") || "night"; } catch (_) {}
  document.documentElement.dataset.theme = theme;
  function paintTheme() {
    const isNight = document.documentElement.dataset.theme === "night";
    if (themeLabel) themeLabel.textContent = isNight ? "NIGHT" : "PAPER";
    if (themeToggle) themeToggle.setAttribute("aria-label", `Switch to ${isNight ? "paper" : "night"} theme`);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = isNight ? "#101916" : "#f2eee5";
  }
  paintTheme();
  themeToggle?.addEventListener("click", () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === "night" ? "paper" : "night";
    try { localStorage.setItem("katha-theme", document.documentElement.dataset.theme); } catch (_) {}
    paintTheme();
  });

  // Mobile navigation.
  const menuToggle = $("#menuToggle");
  const mainNav = $(".main-nav");
  menuToggle?.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$(".main-nav a").forEach(a => a.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  }));

  // Reading progress.
  const bar = $("#bar");
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
  }
  window.addEventListener("scroll", updateProgress, {passive:true});
  updateProgress();

  // Render narrative cards from one editable data file.
  const stepsEl = $("#steps");
  if (!n) {
    stepsEl.innerHTML = '<section class="step on"><div class="inner"><h2>No stories have been added yet.</h2><p>Add sessions in data.js to begin the journey.</p></div></section>';
    return;
  }
  const countries = [...new Set(S.flatMap(s => s.places.filter(p => p.isCountry).map(p => p.name)))];
  const placeNames = [...countries].sort();
  // Only themes shared by two or more sessions are worth showing or filtering by.
  const shared = name => S.filter(s => s.theme === name).length > 1;
  const themes = [...new Set(S.map(s => s.theme))].filter(shared).sort();
  setText("countryCount", String(countries.length).padStart(2,"0"));
  setText("storyCount", String(new Set(S.map(s => s.teller).filter(Boolean)).size).padStart(2,"0"));
  setText("sessionCount", String(new Set(S.map(s => s.session || s.date)).size).padStart(2,"0"));
  setText("mapCounter", `00 / ${String(n).padStart(2,"0")}`);

  stepsEl.innerHTML = `
    <section class="step" data-i="-1"><div class="inner">
      <p class="kicker">Katha · ${n} stories in this collection</p>
      <h1>A thread begins<br><em>with a voice.</em></h1>
      <p>Each gathering brings a new storyteller to the circle. Scroll to follow the thread from one country to another.</p>
      <p class="scroll">SCROLL TO BEGIN ↓</p>
    </div></section>
    ${S.map((s,i) => `
      <section class="step" data-i="${i}">
        <div class="inner">
          <p class="kicker">SESSION ${String(i+1).padStart(2,"0")} / ${String(n).padStart(2,"0")} · ${esc(s.region || "AROUND THE WORLD")}</p>
          ${s.photo ? `<button type="button" class="session-photo" data-photo="${i}" aria-label="Enlarge photo from session ${i+1}"><img src="${esc(s.photo)}" style="object-position:${esc(s.focus)}" alt="Photo from session ${i+1}: ${esc(s.title)}" loading="lazy"></button>` : ""}
          <p class="places"><span class="flags">${esc(s.flag || "✱")}</span> ${esc(s.country)}</p>
          <h2><em>${esc(s.title)}</em></h2>
          <p class="meta">${dateLabel(s.date)}${shared(s.theme) ? ` · ${esc(s.theme)}` : ""}</p>
          <p>${esc(s.tale)}</p>
          ${s.teller ? `<div class="story-byline"><span class="story-avatar">${esc((s.teller || "K").trim().charAt(0).toUpperCase())}</span><div><strong>${esc(s.teller)}</strong><span>${esc(s.embassy)}</span></div></div>` : ""}
          <p class="knot">${esc(s.chair)}</p>
          ${s.link ? `<p class="scroll"><a href="${esc(s.link)}" target="_blank" rel="noopener">READ THE EVENT REPORT →</a></p>` : ""}
        </div>
      </section>`).join("")}
    <section class="step" data-i="${n}"><div class="inner">
      <p class="kicker">THE THREAD SO FAR</p>
      <h2>${countries.length} countries.<br><em>${n} sessions. One world.</em></h2>
      <p>The next knot is waiting. Bring a story from your country to the circle and help the thread travel further.</p>
    </div></section>`;
  const stepEls = $$(".step", stepsEl);

  // Click any session photo to see it whole.
  const viewer = $("#photoViewer");
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-photo]");
    if (!button || !viewer?.showModal) return;
    const i = Number(button.dataset.photo), s = S[i];
    const img = $("img", viewer);
    const list = photosOf(s);
    let at = Math.max(0, list.indexOf($("img", button)?.getAttribute("src")));
    const show = step => {
      at = (at + step + list.length) % list.length;
      img.src = list[at];
      img.alt = `Photo ${at+1} from session ${i+1}: ${s.title}`;
      $("figcaption", viewer).textContent = `Session ${i+1} · ${s.title} · ${dateLabel(s.date)}${list.length > 1 ? ` · ${at+1} of ${list.length}` : ""}`;
    };
    viewer.step = show;
    $$("[data-step]", viewer).forEach(b => b.hidden = list.length < 2);
    show(0);
    viewer.showModal();
  });
  viewer?.addEventListener("click", event => {
    const step = event.target.closest("[data-step]");
    if (step) viewer.step(Number(step.dataset.step)); else viewer.close();
  });
  viewer?.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") viewer.step(1);
    if (event.key === "ArrowLeft") viewer.step(-1);
  });

  // Galleries: sessions with several photos move on every 2.5 seconds while on screen.
  function photosOf(s) { return s.photos?.length ? s.photos : s.photo ? [s.photo] : []; }
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) window.setInterval(() => {
    if (document.hidden || viewer?.open) return;
    $$(".session-photo[data-photo], .archive-image[data-photo]").forEach(button => {
      const list = photosOf(S[Number(button.dataset.photo)]);
      const box = button.getBoundingClientRect();
      if (list.length < 2 || box.bottom < 0 || box.top > window.innerHeight || button.matches(":hover")) return;
      const img = $("img", button);
      const src = list[(list.indexOf(img.getAttribute("src")) + 1) % list.length];
      // Load first, then swap, so the frame never flashes empty.
      const next = new Image();
      next.onload = () => { img.style.objectPosition = S[Number(button.dataset.photo)].photoFocus?.[src] || S[Number(button.dataset.photo)].focus || ""; img.src = src; img.animate?.([{opacity:.25},{opacity:1}], 400); };
      next.src = src;
    });
  }, 2500);

  // Session filters and cards.
  const countryFilter = $("#countryFilter"), themeFilter = $("#themeFilter");
  const storyGrid = $("#storyGrid"), resultCount = $("#resultCount"), emptyState = $("#emptyState");
  placeNames.forEach(country => countryFilter.add(new Option(country,country)));
  themes.forEach(themeName => themeFilter.add(new Option(themeName,themeName)));
  const cardMarkup = S.map((s,i) => `
    <article class="archive-card" data-country="${esc(s.places.map(p => p.name).join("|"))}" data-theme="${esc(s.theme)}">
            ${s.photo ? `<button type="button" class="archive-image" data-photo="${i}" aria-label="Enlarge photo from session ${i+1}"><img src="${esc(s.photo)}" style="object-position:${esc(s.focus)}" alt="" loading="lazy"></button>` : ""}
      <div class="archive-body"><span class="archive-meta">${esc(s.flag || "")} ${esc(s.country)} · STORY ${String(i+1).padStart(2,"0")}</span>
      <h3>${esc(s.title)}</h3><p>${esc(s.summary || s.tale)}</p>
      <a href="#journey" data-story-index="${i}">FOLLOW THIS STORY →</a></div>
    </article>`).join("");
  storyGrid.innerHTML = cardMarkup;
  function filterCards() {
    const country = countryFilter.value, themeName = themeFilter.value;
    let count = 0;
    $$(".archive-card",storyGrid).forEach(card => {
      const visible = (country === "all" || card.dataset.country.split("|").includes(country)) &&
                      (themeName === "all" || card.dataset.theme === themeName);
      card.hidden = !visible;
      if (visible) count++;
    });
    resultCount.textContent = `${String(count).padStart(2,"0")} ${count === 1 ? "STORY" : "STORIES"}`;
    emptyState.hidden = count !== 0;
  }
  countryFilter.addEventListener("change", () => {
    // Offer only themes that exist for the chosen country, so a filter never ends in zero stories.
    const country = countryFilter.value;
    [...themeFilter.options].forEach(option => {
      const found = option.value === "all" || S.some(s => s.theme === option.value &&
        (country === "all" || s.places.some(p => p.name === country)));
      option.hidden = option.disabled = !found;
    });
    if (themeFilter.selectedOptions[0].disabled) themeFilter.value = "all";
    filterCards();
  });
  themeFilter.addEventListener("change",filterCards);
  // Start clean even if the browser remembers an earlier selection.
  countryFilter.value = themeFilter.value = "all";
  storyGrid.addEventListener("click",event => {
    const link = event.target.closest("[data-story-index]");
    if (link) {
      const index = Number(link.dataset.storyIndex);
      stepEls[index+1]?.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"center"});
    }
  });
  filterCards();

  // Scroll-linked atlas. Every country is a real SVG path from Natural Earth / world-atlas.
  const svgEl = $("#map"), hud = $("#hud"), dots = $("#dots"), tooltip = $("#mapTooltip");
  const VW=960,VH=540;
  let go = () => {};
  function buildFallbackMap(message) {
    svgEl.innerHTML = `<ellipse cx="480" cy="260" rx="390" ry="205" fill="#e8ece7" stroke="#8ca2ad"/><text x="480" y="260" text-anchor="middle" fill="#36566d" font-size="16">Interactive map unavailable</text>`;
    hud.innerHTML = `<strong>Atlas unavailable</strong><span>${esc(message || "Check your internet connection and reload.")}</span>`;
    dots.innerHTML="";
  }

  async function initMap() {
    if (!window.d3 || !window.topojson) {
      buildFallbackMap("The map libraries could not load. The stories are still available.");
      return;
    }
    try {
      const world = await d3.json("countries.json");
      const features = topojson.feature(world,world.objects.countries).features;
      const byName = new Map(features.map(f => [f.properties.name,f]));
      const mapNames = s => s.places.flatMap(p => p.map);
      const sessionsFor = name => S.map((s,i) => mapNames(s).includes(name) ? i : -1).filter(i => i >= 0);
      const svg=d3.select(svgEl).attr("viewBox",`0 0 ${VW} ${VH}`).classed("intro",true);
      const projection=d3.geoNaturalEarth1().fitSize([VW,VH],{type:"Sphere"});
      const path=d3.geoPath(projection), group=svg.append("g");
      group.append("path").attr("class","sphere").attr("d",path({type:"Sphere"}));
      const land=group.append("g").attr("class","countries").selectAll("path").data(features).join("path")
        .attr("class","land").attr("d",path).attr("tabindex",0).attr("role","button")
        .attr("aria-label",d=>`Select ${d.properties.name}`)
        .on("pointerenter",(event,d)=>{if(tooltip){tooltip.textContent=d.properties.name;tooltip.classList.add("visible");}})
        .on("pointermove",event=>{if(tooltip){const r=svgEl.getBoundingClientRect();tooltip.style.left=`${Math.max(12,Math.min(r.width-170,event.clientX-r.left+12))}px`;tooltip.style.top=`${Math.max(85,event.clientY-r.top+12)}px`;}})
        .on("pointerleave",()=>tooltip?.classList.remove("visible"))
        .on("click",(event,d)=>{event.stopPropagation();selectCountry(d.properties.name,true);})
        .on("keydown",(event,d)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();selectCountry(d.properties.name,true);}});
      const thread=group.append("path").attr("class","thread");
      const pins=group.append("g").selectAll("g").data(S).join("g").attr("class","pin future");
      pins.append("circle");pins.append("text").text(d=>d.places[0].name);
      const head=group.append("circle").attr("class","head");
      let transform=[0,0,1],progress=0,current=-2,selectedName="";
      const pointFor=s=>s.lonlat || [0,0];
      // Frame each country by its largest landmass, so overseas territories do not stretch the view.
      function mainland(feature) {
        const g=feature.geometry;
        if(g.type!=="MultiPolygon") return feature;
        const parts=g.coordinates.map(c=>({type:"Polygon",coordinates:c}));
        return {type:"Feature",geometry:parts.reduce((a,b)=>d3.geoArea(b)>d3.geoArea(a)?b:a)};
      }
      function cameraForFeatures(list,maxScale=7) {
        const boxes=list.map(f=>path.bounds(mainland(f)));
        const x0=Math.min(...boxes.map(b=>b[0][0])),y0=Math.min(...boxes.map(b=>b[0][1]));
        const x1=Math.max(...boxes.map(b=>b[1][0])),y1=Math.max(...boxes.map(b=>b[1][1]));
        const dx=Math.max(12,x1-x0),dy=Math.max(12,y1-y0);
        const scale=Math.min(maxScale,Math.max(1,0.68/Math.max(dx/VW,dy/VH)));
        return [VW/2-scale*(x0+x1)/2,VH/2-scale*(y0+y1)/2,scale];
      }
      function target(i) {
        if(i<0 || i>=n)return [0,0,1];
        const list=mapNames(S[i]).map(name=>byName.get(name)).filter(Boolean);
        return list.length ? cameraForFeatures(list,5) : [0,0,1];
      }
      function draw() {
        const k=transform[2];
        group.attr("transform",`translate(${transform[0]},${transform[1]}) scale(${k})`);
        pins.attr("transform",d=>`translate(${projection(pointFor(d))})`);
        pins.select("circle").attr("r",5/k).attr("stroke-width",1.5/k);
        pins.select("text").attr("x",9/k).attr("y",4/k).style("font-size",`${12/k}px`).style("stroke-width",`${3/k}px`);
        const a=clamp(Math.floor(progress),0,n-1),b=Math.min(a+1,n-1),f=progress-a;
        const stops=S.slice(0,a+1).map(pointFor);
        if(b!==a&&f>0){const u=pointFor(S[a]),v=pointFor(S[b]);stops.push([u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f]);}
        const pts=stops.length?[stops[0]]:[];
        stops.slice(1).forEach((v,j)=>{const u=stops[j];for(let t=1;t<=24;t++)pts.push([u[0]+(v[0]-u[0])*t/24,u[1]+(v[1]-u[1])*t/24]);});
        thread.attr("d",pts.length>1?path({type:"LineString",coordinates:pts}):null)
          .style("stroke-width",`${2.2/k}px`).style("stroke-dasharray",`${7/k}px ${6/k}px`);
        const p=pts[pts.length-1] || pointFor(S[0]);
        head.attr("transform",`translate(${projection(p)})`).attr("r",7/k).attr("stroke-width",2/k);
      }
      function animateCamera(toT,toP=progress,duration=1000) {
        const fromT=transform.slice(),fromP=progress;
        svg.interrupt("camera");
        svg.transition("camera").duration(reduceMotion?0:duration).ease(d3.easeCubicInOut)
          .tween("move",()=>t=>{transform=fromT.map((v,j)=>v+(toT[j]-v)*t);progress=fromP+(toP-fromP)*t;draw();});
      }
      function paintCountryClasses(i=current) {
        const now=i>=n?S.flatMap(mapNames):i>=0?mapNames(S[i]):[];
        const seen=new Set(S.slice(0,clamp(i+1,0,n)).flatMap(mapNames));
        land.attr("class",d=>{
          const name=d.properties.name;
          return "land"+(now.includes(name)?" active":seen.has(name)?" seen":"")+(name===selectedName?" selected":"");
        });
      }
      function selectCountry(name,zoom=true) {
        const feature=byName.get(name);
        if(!feature)return;
        selectedName=name;paintCountryClasses();
        const found=sessionsFor(name);
        if(hud)hud.innerHTML=found.length
          ? `<strong>${esc(name)} · ${found.length} session${found.length>1?"s":""}</strong><span>${found.map(j=>`<a href="#journey" data-jump="${j}">${j+1}. ${esc(S[j].title)}</a>`).join("<br>")}</span>`
          : `<strong>${esc(name)}</strong><span>No Katha session from here yet.</span>`;
        if(zoom)animateCamera(cameraForFeatures([feature],7),progress,1100);
      }
      hud.addEventListener("click",event=>{
        const link=event.target.closest("[data-jump]");
        if(!link)return;
        event.preventDefault();
        stepEls[Number(link.dataset.jump)+1]?.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"center"});
      });
      // Finale: countries light up in session order, then 3 seconds of small fireworks.
      const sparks=group.append("g").attr("class","fireworks").attr("aria-hidden","true");
      const replay=$("#replayFinale");
      let timers=[],played=false;
      const later=(fn,ms)=>timers.push(window.setTimeout(fn,ms));
      function stopFinale() {
        timers.forEach(window.clearTimeout);timers=[];
        sparks.selectAll("*").interrupt().remove();
      }
      function burst(point,colour) {
        const xy=projection(point),k=transform[2];
        const g=sparks.append("g").attr("transform",`translate(${xy}) scale(${1/k})`);
        d3.range(12).forEach(j=>{
          const angle=j/12*2*Math.PI,reach=j%2?19:31,x=Math.cos(angle),y=Math.sin(angle);
          g.append("line").attr("stroke",colour).attr("x1",0).attr("y1",0).attr("x2",0).attr("y2",0)
            .transition().duration(450).ease(d3.easeCubicOut)
            .attr("x1",x*reach*.45).attr("y1",y*reach*.45).attr("x2",x*reach).attr("y2",y*reach)
            .transition().duration(450).ease(d3.easeCubicIn)
            .attr("x1",x*reach).attr("y1",y*reach+7).attr("x2",x*reach).attr("y2",y*reach+8).style("opacity",0);
        });
        later(()=>g.remove(),950);
      }
      function finale() {
        stopFinale();played=true;
        if(replay)replay.hidden=true;
        const done=()=>{paintCountryClasses(n);if(replay)replay.hidden=reduceMotion;};
        if(reduceMotion){done();return;}
        land.classed("active seen",false);
        const lit=new Set();
        S.forEach((s,i)=>later(()=>{
          mapNames(s).forEach(name=>lit.add(name));
          land.classed("active",d=>lit.has(d.properties.name));
        },i*95));
        const places=[...new Map(S.flatMap(s=>s.places).map(p=>[p.name,p])).values()];
        // Step through the list in jumps of 5 so neighbouring countries do not burst together.
        const step=[5,7,11,13].find(k=>places.length%k)||1;
        const order=places.map((_,i)=>places[(i*step)%places.length]);
        const start=S.length*95;
        order.forEach((p,i)=>later(()=>burst(p.lonlat,i%2?"#45657d":"#d99a35"),start+i*(2100/(order.length-1))));
        later(done,start+3000);
      }
      replay?.addEventListener("click",()=>{selectedName="";animateCamera([0,0,1],progress,500);later(finale,520);});

      go = i => {
        if(i===current)return;current=i;selectedName="";
        stopFinale();if(replay)replay.hidden=!(i===n&&played&&!reduceMotion);
        animateCamera(target(i),clamp(i,0,n-1),1450);
        svg.classed("intro",i<0);paintCountryClasses(i);
        pins.classed("future",(d,j)=>j>i).classed("current",(d,j)=>j===i);
        const visited=S.slice(0,clamp(i+1,0,n));
        if(hud)hud.innerHTML=i<0?`<strong>The known world awaits.</strong><span>Hover over a country, or select one to explore.</span>`:
          `<strong>${i<n?`${esc(S[i].country)} · session ${i+1} of ${n}`:"The thread so far"}</strong><span>${i<n?esc(S[i].title):`${n} sessions · ${countries.length} countries · one circle`}</span>`;
        if(i===n&&!played){replay.hidden=true;later(finale,1500);}
        setText("mapCounter",`${String(clamp(i+1,0,n)).padStart(2,"0")} / ${String(n).padStart(2,"0")}`);
        $$("#dots button").forEach((button,j)=>button.classList.toggle("on",j===i));
      };
      function zoomAtCenter(nextScale) {
        const ratio=nextScale/transform[2];
        animateCamera([VW/2-(VW/2-transform[0])*ratio,VH/2-(VH/2-transform[1])*ratio,nextScale],progress,350);
      }
      $("#zoomIn")?.addEventListener("click",()=>zoomAtCenter(Math.min(10,transform[2]*1.25)));
      $("#zoomOut")?.addEventListener("click",()=>zoomAtCenter(Math.max(1,transform[2]/1.25)));
      $("#zoomReset")?.addEventListener("click",()=>{selectedName="";animateCamera([0,0,1],progress,500);paintCountryClasses();});
      dots.innerHTML=S.map((s,i)=>`<button type="button" aria-label="Jump to session ${i+1}: ${esc(s.country)}" title="${i+1}. ${esc(s.country)}"></button>`).join("");
      $$("#dots button").forEach((button,i)=>button.addEventListener("click",()=>stepEls[i+1]?.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"center"})));
      draw();go(-1);
    } catch(error) {
      console.warn("Katha map loaded in fallback mode:",error);
      buildFallbackMap("The live geographic data could not be reached. Check your connection and reload.");
    }
  }

  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        stepEls.forEach(step=>step.classList.toggle("on",step===entry.target));
        go(Number(entry.target.dataset.i));
      }
    });
  },{rootMargin:"-42% 0px -42% 0px"});
  stepEls.forEach(step=>observer.observe(step));
  initMap();
})();