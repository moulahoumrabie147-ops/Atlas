(function () {
  "use strict";

  const GEO = window.TUNISIE_GEO;
  const REGIONS = window.REGIONS;
  const GOUVS = window.GOUVERNORATS.map((g) => ({ ...g, densite: g.population / g.superficie }));
  const PAR_ISO = Object.fromEntries(GOUVS.map((g) => [g.iso, g]));
  const SVG_NS = "http://www.w3.org/2000/svg";
  const nf = new Intl.NumberFormat("fr-FR");
  const fmt = (n, d = 0) => nf.format(Number(n.toFixed(d)));

  const TOTAL_POP = GOUVS.reduce((s, g) => s + g.population, 0);
  const TOTAL_SUP = GOUVS.reduce((s, g) => s + g.superficie, 0);

  // Rangs (1 = le plus grand)
  ["population", "superficie", "densite"].forEach((cle) => {
    [...GOUVS].sort((a, b) => b[cle] - a[cle]).forEach((g, i) => { g["rang_" + cle] = i + 1; });
  });

  // ---------- Projection ----------
  const COS = Math.cos((34 * Math.PI) / 180);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const polys = (geom) => (geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates);
  GEO.features.forEach((f) => polys(f.geometry).forEach((p) => p[0].forEach(([lon, lat]) => {
    const x = lon * COS, y = -lat;
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  })));
  const ECHELLE = 600 / (maxY - minY);
  const MARGE = 10;
  const LARG = (maxX - minX) * ECHELLE + 2 * MARGE;
  const HAUT = (maxY - minY) * ECHELLE + 2 * MARGE;
  const proj = ([lon, lat]) => [(lon * COS - minX) * ECHELLE + MARGE, (-lat - minY) * ECHELLE + MARGE];

  function chemin(geom) {
    return polys(geom).map((p) => p.map((ring) =>
      "M" + ring.map((c) => proj(c).map((v) => v.toFixed(1)).join(",")).join("L") + "Z").join("")).join("");
  }

  function centroide(geom) {
    // Centroïde de l'anneau extérieur le plus grand
    let meilleur = null, aireMax = 0;
    polys(geom).forEach((p) => {
      const pts = p[0].map(proj);
      let a = 0, cx = 0, cy = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const k = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
        a += k; cx += (pts[j][0] + pts[i][0]) * k; cy += (pts[j][1] + pts[i][1]) * k;
      }
      if (Math.abs(a) > aireMax) { aireMax = Math.abs(a); meilleur = [cx / (3 * a), cy / (3 * a)]; }
    });
    return meilleur;
  }

  // ---------- Couleurs ----------
  const RAMPES = {
    population: ["#fde9d9", "#8a1c1c"],
    densite: ["#e8f1f8", "#0b3d6e"],
    superficie: ["#f3efd9", "#6b4f12"]
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const melange = (a, b, t) => "rgb(" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t)).join(",") + ")";
  function couleur(g, mode) {
    if (mode === "region") return REGIONS[g.region].couleur;
    const vals = GOUVS.map((x) => Math.log(x[mode]));
    const lo = Math.min(...vals), hi = Math.max(...vals);
    return melange(RAMPES[mode][0], RAMPES[mode][1], (Math.log(g[mode]) - lo) / (hi - lo));
  }

  // ---------- Dessin de la carte ----------
  function dessinerCarte(svg, { etiquettes = true, onClic, onSurvol }) {
    svg.setAttribute("viewBox", `0 0 ${LARG.toFixed(0)} ${HAUT.toFixed(0)}`);
    svg.innerHTML = "";
    const gFormes = document.createElementNS(SVG_NS, "g");
    const gEtiq = document.createElementNS(SVG_NS, "g");
    const formes = {};
    GEO.features.forEach((f) => {
      const g = PAR_ISO[f.properties.iso];
      if (!g) return;
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", chemin(f.geometry));
      p.setAttribute("class", "gouv");
      p.setAttribute("tabindex", "0");
      p.setAttribute("role", "button");
      p.setAttribute("aria-label", g.nom);
      p.dataset.iso = g.iso;
      p.addEventListener("click", () => onClic && onClic(g));
      p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClic && onClic(g); } });
      if (onSurvol) {
        p.addEventListener("mousemove", (e) => onSurvol(g, e));
        p.addEventListener("mouseleave", () => onSurvol(null));
      }
      gFormes.appendChild(p);
      formes[g.iso] = p;
      g._centre = centroide(f.geometry);
      if (etiquettes && g.superficie > 1200) {
        const t = document.createElementNS(SVG_NS, "text");
        t.setAttribute("x", g._centre[0].toFixed(1));
        t.setAttribute("y", g._centre[1].toFixed(1));
        t.setAttribute("class", "etiquette");
        t.textContent = g.nom;
        gEtiq.appendChild(t);
      }
    });
    svg.append(gFormes, gEtiq);
    return formes;
  }

  // ---------- Vue carte ----------
  const svg = document.getElementById("carte");
  const infobulle = document.getElementById("infobulle");
  const fiche = document.getElementById("fiche");
  const legende = document.getElementById("legende");
  const selMode = document.getElementById("mode-couleur");
  let actif = null;

  const formes = dessinerCarte(svg, {
    onClic: (g) => selectionner(g.iso),
    onSurvol: (g, e) => {
      if (!g) { infobulle.hidden = true; return; }
      const r = svg.parentElement.getBoundingClientRect();
      infobulle.hidden = false;
      infobulle.style.left = e.clientX - r.left + "px";
      infobulle.style.top = e.clientY - r.top + "px";
      infobulle.textContent = `${g.nom} · ${fmt(g.population)} hab.`;
    }
  });

  function colorer() {
    const mode = selMode.value;
    GOUVS.forEach((g) => { formes[g.iso].style.fill = couleur(g, mode); });
    if (mode === "region") {
      legende.innerHTML = Object.values(REGIONS).map((r) => `<span><i style="background:${r.couleur}"></i>${r.nom}</span>`).join("");
    } else {
      const vals = GOUVS.map((g) => g[mode]);
      const unite = { population: "hab.", densite: "hab./km²", superficie: "km²" }[mode];
      legende.innerHTML = `<div class="degrade"><span>${fmt(Math.min(...vals))}</span>
        <div class="barre" style="background:linear-gradient(90deg,${RAMPES[mode][0]},${RAMPES[mode][1]})"></div>
        <span>${fmt(Math.max(...vals))} ${unite}</span></div>`;
    }
  }
  selMode.addEventListener("change", colorer);

  const ordre = [...GOUVS].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  function ficheVide() {
    fiche.innerHTML = `<div class="vide">
      <h2>La Tunisie en 24 gouvernorats</h2>
      <p>Survolez la carte pour identifier un gouvernorat, cliquez pour ouvrir sa fiche : chef-lieu, population, superficie, densité et sites à découvrir.</p>
      <div class="totaux">
        <div><strong>${fmt(TOTAL_POP)}</strong><small>habitants (2014)</small></div>
        <div><strong>${fmt(TOTAL_SUP)} km²</strong><small>superficie totale</small></div>
        <div><strong>24</strong><small>gouvernorats</small></div>
        <div><strong>7</strong><small>régions</small></div>
      </div></div>`;
  }

  function selectionner(iso, { maj = true } = {}) {
    const g = PAR_ISO[iso];
    if (actif) formes[actif].classList.remove("actif");
    if (!g) { actif = null; ficheVide(); if (maj) history.replaceState(null, "", location.pathname + location.search); return; }
    actif = iso;
    formes[iso].classList.add("actif");
    formes[iso].parentNode.appendChild(formes[iso]); // au premier plan
    const r = REGIONS[g.region];
    const i = ordre.indexOf(g);
    const prec = ordre[(i + ordre.length - 1) % ordre.length], suiv = ordre[(i + 1) % ordre.length];
    fiche.innerHTML = `
      <span class="pastille" style="background:${r.couleur}">${r.nom}</span>
      <h2><span>${g.nom}</span><span lang="ar" dir="rtl">${g.ar}</span></h2>
      <p class="chef">Chef-lieu : ${g.chefLieu} · ${g.iso}</p>
      <p class="desc">${g.description}</p>
      <div class="chiffres">
        <div><strong>${fmt(g.population)}</strong><small>habitants</small></div>
        <div><strong>${fmt(g.superficie)}</strong><small>km²</small></div>
        <div><strong>${fmt(g.densite)}</strong><small>hab./km²</small></div>
      </div>
      <p class="rangs">${g.rang_population}<sup>e</sup> par la population, ${g.rang_superficie}<sup>e</sup> par la superficie, ${g.rang_densite}<sup>e</sup> par la densité · ${fmt((100 * g.population) / TOTAL_POP, 1)} % de la population du pays.</p>
      <h3>À découvrir</h3>
      <ul>${g.sites.map((s) => `<li>${s}</li>`).join("")}</ul>
      <div class="nav-fiche">
        <button class="bouton" data-aller="${prec.iso}">← ${prec.nom}</button>
        <button class="bouton" data-aller="">Vue d'ensemble</button>
        <button class="bouton" data-aller="${suiv.iso}">${suiv.nom} →</button>
      </div>`;
    if (maj) history.replaceState(null, "", "#" + iso);
  }
  fiche.addEventListener("click", (e) => {
    const b = e.target.closest("[data-aller]");
    if (b) selectionner(b.dataset.aller);
  });

  // ---------- Recherche ----------
  const recherche = document.getElementById("recherche");
  const sansAccents = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  document.getElementById("liste-noms").innerHTML = ordre.map((g) => `<option value="${g.nom}">`).join("");
  recherche.addEventListener("input", () => {
    const q = sansAccents(recherche.value.trim());
    const trouves = q ? GOUVS.filter((g) =>
      sansAccents([g.nom, g.chefLieu, g.ar, REGIONS[g.region].nom, ...g.sites].join(" ")).includes(q)) : GOUVS;
    GOUVS.forEach((g) => formes[g.iso].classList.toggle("estompe", q !== "" && !trouves.includes(g)));
    const exact = GOUVS.find((g) => sansAccents(g.nom) === q);
    if (exact) selectionner(exact.iso);
    else if (trouves.length === 1) selectionner(trouves[0].iso);
  });
  recherche.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { recherche.value = ""; recherche.dispatchEvent(new Event("input")); }
  });

  // ---------- Vue tableau ----------
  const tbody = document.querySelector("#tableau tbody");
  let tri = { cle: "population", sens: -1 };
  function remplirTableau() {
    const lignes = [...GOUVS].sort((a, b) => {
      const va = tri.cle === "region" ? REGIONS[a.region].nom : a[tri.cle];
      const vb = tri.cle === "region" ? REGIONS[b.region].nom : b[tri.cle];
      return (typeof va === "string" ? va.localeCompare(vb, "fr") : va - vb) * tri.sens;
    });
    tbody.innerHTML = lignes.map((g) => `<tr data-iso="${g.iso}">
      <td><strong>${g.nom}</strong> <span lang="ar" dir="rtl">${g.ar}</span></td>
      <td>${g.chefLieu}</td>
      <td><i class="puce" style="background:${REGIONS[g.region].couleur}"></i>${REGIONS[g.region].nom}</td>
      <td class="num">${fmt(g.population)}</td>
      <td class="num">${fmt(g.superficie)}</td>
      <td class="num">${fmt(g.densite)}</td></tr>`).join("");
    document.querySelectorAll("#tableau th").forEach((th) => {
      th.setAttribute("aria-sort", th.dataset.cle === tri.cle ? (tri.sens > 0 ? "ascending" : "descending") : "none");
    });
  }
  document.querySelector("#tableau tfoot").innerHTML = `<tr><td>Tunisie</td><td>Tunis</td><td>7 régions</td>
    <td class="num">${fmt(TOTAL_POP)}</td><td class="num">${fmt(TOTAL_SUP)}</td><td class="num">${fmt(TOTAL_POP / TOTAL_SUP)}</td></tr>`;
  document.querySelectorAll("#tableau th").forEach((th) => th.addEventListener("click", () => {
    const cle = th.dataset.cle;
    tri = { cle, sens: tri.cle === cle ? -tri.sens : (["nom", "chefLieu", "region"].includes(cle) ? 1 : -1) };
    remplirTableau();
  }));
  tbody.addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-iso]");
    if (tr) { afficherVue("carte"); selectionner(tr.dataset.iso); }
  });

  // ---------- Quiz ----------
  const svgQuiz = document.getElementById("carte-quiz");
  const qQuestion = document.getElementById("quiz-question");
  const qRetour = document.getElementById("quiz-retour");
  const qScore = document.getElementById("quiz-score");
  let quiz = null;
  const formesQuiz = dessinerCarte(svgQuiz, { etiquettes: false, onClic: (g) => repondre(g) });
  function nouvellePartie() {
    const melange = [...GOUVS].sort(() => Math.random() - 0.5).slice(0, 10);
    quiz = { questions: melange, i: 0, score: 0, verrou: false };
    Object.values(formesQuiz).forEach((p) => { p.classList.remove("juste", "faux"); p.style.fill = "#d9d2c0"; });
    poser();
  }
  function poser() {
    if (quiz.i >= quiz.questions.length) {
      qQuestion.textContent = `Partie terminée : ${quiz.score} / ${quiz.questions.length}`;
      qRetour.textContent = quiz.score >= 8 ? "Excellent, vous connaissez bien la Tunisie !" : quiz.score >= 5 ? "Pas mal ! Encore une partie ?" : "Explorez la carte puis réessayez.";
      qScore.textContent = "";
      return;
    }
    qQuestion.innerHTML = `Où se trouve <strong>${quiz.questions[quiz.i].nom}</strong> ?`;
    qScore.textContent = `Question ${quiz.i + 1} / ${quiz.questions.length} · Score : ${quiz.score}`;
  }
  function repondre(g) {
    if (!quiz || quiz.verrou || quiz.i >= quiz.questions.length) return;
    const cible = quiz.questions[quiz.i];
    quiz.verrou = true;
    if (g.iso === cible.iso) {
      quiz.score++;
      formesQuiz[g.iso].classList.add("juste");
      qRetour.textContent = `Bravo, c'est bien ${cible.nom} !`;
    } else {
      formesQuiz[g.iso].classList.add("faux");
      formesQuiz[cible.iso].classList.add("juste");
      qRetour.textContent = `Non, vous avez cliqué sur ${g.nom}. ${cible.nom} est en vert.`;
    }
    setTimeout(() => {
      Object.values(formesQuiz).forEach((p) => p.classList.remove("juste", "faux"));
      quiz.i++; quiz.verrou = false; poser();
    }, 1400);
  }
  document.getElementById("quiz-rejouer").addEventListener("click", () => { qRetour.textContent = ""; nouvellePartie(); });

  // ---------- Onglets ----------
  function afficherVue(nom) {
    document.querySelectorAll(".onglets button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.vue === nom)));
    document.querySelectorAll(".vue").forEach((v) => { v.hidden = v.id !== "vue-" + nom; });
    if (nom === "quiz" && !quiz) nouvellePartie();
  }
  document.querySelectorAll(".onglets button").forEach((b) => b.addEventListener("click", () => afficherVue(b.dataset.vue)));

  // ---------- Démarrage ----------
  colorer();
  remplirTableau();
  const depuisAncre = () => selectionner(location.hash.slice(1), { maj: false });
  window.addEventListener("hashchange", depuisAncre);
  depuisAncre();
})();
