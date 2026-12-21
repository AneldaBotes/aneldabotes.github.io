/* Divine Machinery Tarot: reader logic */
(() => {
  const CARDS = window.CARDS || [], SUITS = window.SUITS || {};
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const BACK = "cards/card-back.webp";

  const SPREADS = {
    one:   { cls: "one",   positions: ["Your signal"] },
    three: { cls: "three", positions: ["The past", "The present", "The future"] },
    five:  { cls: "five",  positions: ["The heart of it", "What lies behind", "What is coming", "What you reach for", "The advice"],
             areas: ["c", "b", "d", "a", "e"] },
  };
  let spread = "one";

  // ---------- helpers ----------
  function rand() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; }
  function shuffled(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function subtitle(c) {
    if (c.arcana === "major") return `Major Arcana · ${c.numeral}`;
    const s = SUITS[c.suit]; return `${s.name} · ${s.theme} · ${s.element}`;
  }
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function cardImg(c, cls) {
    const img = new Image(); img.alt = c.name; img.loading = "lazy"; img.decoding = "async"; if (cls) img.className = cls;
    img.src = c.image;
    img.onerror = () => { img.onerror = null; img.src = BACK; img.dataset.missing = "1"; img.dispatchEvent(new Event("missing")); };
    return img;
  }

  // ---------- navigation ----------
  function go(view) {
    $$(".view").forEach(v => v.classList.toggle("active", v.id === view));
    $$(".navbtn").forEach(b => b.classList.toggle("active", b.dataset.go === view || (view === "reading" && b.dataset.go === "home")));
    if (view === "deck" && !$("#gallery").children.length) buildGallery("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  $$("[data-go]").forEach(b => b.addEventListener("click", () => go(b.dataset.go)));

  // ---------- setup ----------
  $$(".spread").forEach(b => b.addEventListener("click", () => {
    spread = b.dataset.spread;
    $$(".spread").forEach(x => { x.classList.toggle("active", x === b); x.setAttribute("aria-checked", x === b); });
  }));
  const pile = $("#pile");
  for (let i = 0; i < 6; i++) { const c = el("div", "c"); c.appendChild(el("div", "back")); c.style.transform = `translate(${i * 1.2}px, ${-i * 1.2}px)`; pile.appendChild(c); }

  $("#shuffle").addEventListener("click", () => {
    const btn = $("#shuffle"); btn.disabled = true;
    pile.classList.add("shuffling");
    setTimeout(() => { pile.classList.remove("shuffling"); btn.disabled = false; startReading(); }, 1400);
  });
  $("#again").addEventListener("click", () => go("home"));

  // ---------- reading ----------
  function startReading() {
    const sp = SPREADS[spread], allowRev = $("#reversals").checked;
    const drawn = shuffled(CARDS).slice(0, sp.positions.length).map((card, i) => ({
      card, pos: sp.positions[i], reversed: allowRev && rand() < 0.35, area: sp.areas ? sp.areas[i] : null,
    }));
    const q = $("#question").value.trim();
    $("#asked").textContent = q ? `“${q}”` : "";
    const table = $("#table"); table.className = "spread-table " + sp.cls; table.innerHTML = "";
    const results = $("#results"); results.innerHTML = "";
    $("#hint").textContent = drawn.length > 1 ? "Tap each card to reveal it." : "Tap the card to reveal it.";
    let revealed = 0;

    drawn.forEach((d, i) => {
      const slot = el("div", "slot"); slot.style.animationDelay = `${i * 0.18}s`;
      if (d.area) slot.style.gridArea = d.area;
      slot.appendChild(el("label", null, d.pos));
      const btn = el("button", "card"); btn.setAttribute("aria-label", `Reveal card: ${d.pos}`);
      const inner = el("div", "inner"); inner.appendChild(el("div", "back"));
      const face = el("div", "face" + (d.reversed ? " rev" : ""));
      const img = cardImg(d.card); img.loading = "eager";
      img.addEventListener("missing", () => face.appendChild(el("div", "missing", `${d.card.name}<br><small>image coming soon</small>`)));
      face.appendChild(img); inner.appendChild(face); btn.appendChild(inner); slot.appendChild(btn);
      slot.appendChild(el("div", "cname", d.card.name + (d.reversed ? " <em style='color:var(--violet)'>(reversed)</em>" : "")));
      table.appendChild(slot);

      // result entry, placed in position order but hidden until revealed
      const res = el("article", "res"); res.hidden = true;
      const thumb = cardImg(d.card, d.reversed ? "rev" : ""); thumb.addEventListener("click", () => openDetail(d.card, d.reversed, d.pos));
      const txt = el("div");
      txt.innerHTML = `<div class="pos">${d.pos}</div>
        <h3>${d.card.name}${d.reversed ? "<span>reversed</span>" : ""}</h3>
        <div class="kw">${d.card.keywords.join(" · ")}</div>
        <p>${d.reversed ? d.card.reversed : d.card.upright}</p>`;
      const more = el("button", "more", "Look closer: the symbols in this card →");
      more.addEventListener("click", () => openDetail(d.card, d.reversed, d.pos));
      txt.appendChild(more);
      res.append(thumb, txt); results.appendChild(res);

      btn.addEventListener("click", () => {
        if (!btn.classList.contains("flipped")) {
          btn.classList.add("flipped"); btn.setAttribute("aria-label", `${d.card.name}: open meaning`);
          setTimeout(() => { res.hidden = false; }, 500);
          if (++revealed === drawn.length) $("#hint").textContent = "Tap a card for its full meaning.";
        } else openDetail(d.card, d.reversed, d.pos);
      });
    });
    go("reading");
  }

  // ---------- detail ----------
  const dlg = $("#detail");
  function openDetail(c, reversed = false, pos = "") {
    const img = $("#dImg"); img.onerror = () => { img.onerror = null; img.src = BACK; };
    img.src = c.image; img.alt = c.name; img.classList.toggle("rev", reversed);
    $("#dNum").textContent = subtitle(c);
    $("#dName").textContent = c.name;
    $("#dPos").textContent = [pos, reversed ? "reversed" : ""].filter(Boolean).join(" · ");
    $("#dKw").textContent = c.keywords.join(" · ");
    $("#dMainH").textContent = reversed ? "Reversed" : "Upright";
    $("#dMain").textContent = reversed ? c.reversed : c.upright;
    $("#dOtherH").textContent = reversed ? "Upright" : "Reversed";
    $("#dOther").textContent = reversed ? c.upright : c.reversed;
    $("#dNote").textContent = c.note;
    fillList("#dSeen", c.seen);
    fillList("#dHidden", c.hidden);
    dlg.showModal();
    $(".detail").scrollTop = 0;
  }
  // each symbol line reads "The thing: what it means" — the part before the first colon is shown in bold
  function fillList(sel, items) {
    const ul = $(sel); ul.innerHTML = "";
    (items || []).forEach(t => {
      const li = el("li"), i = t.indexOf(": ");
      if (i > 0 && i < 140) { li.appendChild(el("b", null, null)).textContent = t.slice(0, i); li.append(": " + t.slice(i + 2)); }
      else li.textContent = t;
      ul.appendChild(li);
    });
  }
  $("#closeDetail").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

  // ---------- gallery ----------
  const FILTERS = [["all", "All"], ["major", "Major"], ["cups", "Cups"], ["wands", "Wands"], ["swords", "Swords"], ["pentacles", "Pentacles"]];
  const fwrap = $("#filters");
  FILTERS.forEach(([k, label]) => {
    const b = el("button", k === "all" ? "active" : "", label);
    b.addEventListener("click", () => { $$("#filters button").forEach(x => x.classList.toggle("active", x === b)); buildGallery(k); });
    fwrap.appendChild(b);
  });
  function buildGallery(f) {
    const g = $("#gallery"); g.innerHTML = "";
    CARDS.filter(c => f === "all" || (f === "major" ? c.arcana === "major" : c.suit === f)).forEach(c => {
      const b = el("button", "gcard"); const t = el("div", "thumb"); t.appendChild(cardImg(c));
      b.append(t, el("span", null, c.name)); b.addEventListener("click", () => openDetail(c)); g.appendChild(b);
    });
  }
})();
