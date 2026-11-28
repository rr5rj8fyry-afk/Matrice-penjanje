// ===== A. PODACI ==========================================================
const PENJACI  = ["Ana", "Ivo", "Mia"];            // redovi matrice
const SMJEROVI = ["W1", "W2", "W3", "W4", "W5"];  // stupci matrice (5 smjerova)

// Početne matrice (redak = penjač, stupac = smjer)
const POCETNO = {
  T:  [[1,1,0,1,0],[1,0,0,1,0],[1,1,1,0,0]],   // top:  1 = osvojen, 0 = nije
  Z:  [[1,1,1,1,1],[1,1,0,1,0],[1,1,1,1,0]],   // zona: 1 = osvojena, 0 = nije
  FT: [[0,2,0,1,0],[1,0,0,3,0],[0,1,2,0,0]],   // padovi do topa
  FZ: [[0,1,3,0,2],[1,2,0,1,0],[0,0,1,2,0]]    // padovi do zone
};
const POCETNE_POSTAVKE = { top: 25, zona: 10, pad: 0.1 };

let M = kopija(POCETNO);                 // matrice koje korisnik mijenja
let postavke = { ...POCETNE_POSTAVKE };  // bodovi za top, zonu i kazna po padu
let odabrano = { i: 0, j: 1 };           // polje čiji se račun objašnjava

// ===== B. POMOĆNE FUNKCIJE ================================================
const $ = (id) => document.getElementById(id);
function kopija(x) { return JSON.parse(JSON.stringify(x)); }
function zaokruzi(x) { return Math.round(x * 10) / 10; }          // 34.7000001 -> 34.7
function ispis(x) { return zaokruzi(x).toFixed(1).replace(".", ","); } // 34.7 -> "34,7"
// Napravi 3x3 matricu: za svaki redak i i stupac j pozove funkciju f(i, j)
function napraviMatricu(f) {
  return PENJACI.map((_, i) => SMJEROVI.map((_, j) => f(i, j)));
}

// ===== C. RAČUNANJE (matematika) ==========================================
function izracunaj() {
  const { T, Z, FT, FZ } = M;
  const { top, zona, pad } = postavke;

  // Padovi se računaju samo ako je top (zona) osvojen, inače su 0
  const padoviTop  = napraviMatricu((i, j) => T[i][j] ? FT[i][j] : 0);
  const padoviZona = napraviMatricu((i, j) => (Z[i][j] && !T[i][j]) ? FZ[i][j] : 0);  // zona se kažnjava samo ako top NIJE osvojen

  
  // 1) ZBRAJANJE + množenje brojem:  S = 25·T + 10·R   (top već uključuje zonu)
  const S = napraviMatricu((i, j) => (top - zona) * T[i][j] + zona * Z[i][j]);

  // 2) KAZNA:  K = 0,1·(F_T + F_Z)
  const K = napraviMatricu((i, j) => zaokruzi(pad * (padoviTop[i][j] + padoviZona[i][j])));

  // 3) ODUZIMANJE:  N = S − K
  const N = napraviMatricu((i, j) => zaokruzi(S[i][j] - K[i][j]));

  // 4) TRANSPONIRANJE:  Nᵀ[j][i] = N[i][j]  (zamijene se redovi i stupci)
  const NT = SMJEROVI.map((_, j) => PENJACI.map((_, i) => N[i][j]));

  // Zbroj svakog retka (ukupni bodovi penjača) i svakog stupca (težina smjera)
  const zbrojRetka  = N.map(redak => zaokruzi(redak.reduce((a, b) => a + b, 0)));
  const zbrojStupca = SMJEROVI.map((_, j) => zaokruzi(N.reduce((a, redak) => a + redak[j], 0)));

  return { S, K, N, NT, padoviTop, padoviZona, zbrojRetka, zbrojStupca };
}

// ===== D. CRTANJE TABLICA =================================================
function zaglavlje(stupci) {
  return "<tr><th></th>" + stupci.map(s => `<th>${s}</th>`).join("") + "</tr>";
}
// Tablica koju korisnik mijenja. vrsta: "tipka" (0/1 klik) ili "broj" (upis)
function tablicaUnos(kljuc, naslov, vrsta) {
  let h = `<figure><figcaption>${naslov}</figcaption><div class="wrap"><table>${zaglavlje(SMJEROVI)}`;
  PENJACI.forEach((ime, i) => {
    h += `<tr><th class="rl">${ime}</th>`;
    SMJEROVI.forEach((smjer, j) => {
      const v = M[kljuc][i][j];
      const oznaka = `${naslov}, ${ime}, ${smjer}`;
      h += vrsta === "tipka"
        ? `<td><button class="tg ${v ? "on" : "off"}" data-k="${kljuc}" data-i="${i}" data-j="${j}" aria-label="${oznaka}: ${v}">${v}</button></td>`
        : `<td><input type="number" min="0" inputmode="numeric" data-k="${kljuc}" data-i="${i}" data-j="${j}" value="${v}" aria-label="${oznaka}"></td>`;
    });
    h += "</tr>";
  });
  return h + "</table></div></figure>";
}
// Tablica s rezultatima. f(i,j) vraća [kratki račun, rezultat]
function tablicaRezultat(naslov, redovi, stupci, f, id) {
  let h = `<figure><figcaption>${naslov}</figcaption><div class="wrap"><table${id ? ` id="${id}"` : ""}>${zaglavlje(stupci)}`;
  redovi.forEach((red, i) => {
    h += `<tr><th class="rl">${red}</th>`;
    stupci.forEach((_, j) => {
      const [racun, vrijednost] = f(i, j);
      h += `<td class="res" data-i="${i}" data-j="${j}"><small>${racun}</small><b>${ispis(vrijednost)}</b></td>`;
    });
    h += "</tr>";
  });
  return h + "</table></div></figure>";
}
const znak = (s) => `<div class="op">${s}</div>`;

// ===== E. PRIKAZ ==========================================================
function render() {
  const { top, zona, pad } = postavke;
  const { S, K, N, NT, padoviTop, padoviZona, zbrojRetka, zbrojStupca } = izracunaj();
  const { T, Z } = M;

  // Pravila bodovanja
  $("params").innerHTML =
    `<label>Bodovi za top<input type="number" step="1" min="0" data-p="top" value="${top}"></label>` +
    `<label>Bodovi za zonu<input type="number" step="1" min="0" data-p="zona" value="${zona}"></label>` +
    `<label>Kazna po padu<input type="number" step="0.1" min="0" data-p="pad" value="${pad}"></label>`;

  // 1. dio: T i Z (tipke), pa S
  $("s1").innerHTML =
    tablicaUnos("T", "T (top)", "tipka") + znak(`·${top - zona} +`) +
    tablicaUnos("Z", "Z (zona)", "tipka") + znak(`·${zona} =`) +
    tablicaRezultat(`S = ${top - zona}·T + ${zona}·Z`, PENJACI, SMJEROVI,
      (i, j) => [`${top - zona}·${T[i][j]} + ${zona}·${Z[i][j]}`, S[i][j]]);
  
  // 2. dio: padovi, kazna K i čisti bodovi N
  $("s2").innerHTML =
    tablicaUnos("FT", "F_T (padovi do topa)", "broj") +
    tablicaUnos("FZ", "F_Z (padovi do zone)", "broj") + znak("→") +
    tablicaRezultat(`K = ${ispis(pad)}·(F_T + F_Z)`, PENJACI, SMJEROVI,
      (i, j) => [`${ispis(pad)}·(${padoviTop[i][j]} + ${padoviZona[i][j]})`, K[i][j]]) +
    znak("S − K =") +
    tablicaRezultat("N = S − K", PENJACI, SMJEROVI,
      (i, j) => [`${S[i][j]} − ${ispis(K[i][j])}`, N[i][j]]);

  // Poredak penjača (najviše bodova prvo)
  const poredak = PENJACI.map((ime, i) => ({ ime, bodovi: zbrojRetka[i] })).sort((a, b) => b.bodovi - a.bodovi);
  $("rank").innerHTML = poredak.map((p, k) => `<li>${k + 1}. ${p.ime}: <b>${ispis(p.bodovi)}</b> bodova (zbroj retka)</li>`).join("");

  // 3. dio: N i Nᵀ jedna uz drugu
  $("s3").innerHTML =
    tablicaRezultat("N (penjač × smjer)", PENJACI, SMJEROVI, (i, j) => [`n${i + 1}${j + 1}`, N[i][j]], "tN") + znak("→") +
    tablicaRezultat("Nᵀ (smjer × penjač)", SMJEROVI, PENJACI, (i, j) => [`n${j + 1}${i + 1}`, NT[i][j]], "tT");

  const najtezi = zbrojStupca.indexOf(Math.min(...zbrojStupca));
  $("hard").innerHTML = "Zbroj redaka u Nᵀ po smjerovima: " +
    SMJEROVI.map((s, j) => `${s} = ${ispis(zbrojStupca[j])}`).join(", ") +
    `. Najmanje bodova ukupno ima smjer <b>${SMJEROVI[najtezi]}</b>, pa je on najteži.`;

  // Panel s objašnjenjem računa za odabrano polje
  const { i, j } = odabrano;
  const ime = PENJACI[i], smjer = SMJEROVI[j];
  const opis = T[i][j] ? "došao/la do topa" : Z[i][j] ? "osvojio/la zonu, ali ne i top" : "nije osvojio/la ni zonu";
  $("explain").innerHTML =
    `<h3>Račun za polje: ${ime}, ${smjer}</h3>` +
    `<p>${ime} je ${opis}.</p>` +
    `<p><b>S</b> = ${top - zona}·${T[i][j]} + ${zona}·${Z[i][j]} = ${S[i][j]}</p>` +
    `<p><b>K</b> = ${ispis(pad)}·(${padoviTop[i][j]} + ${padoviZona[i][j]}) = ${ispis(K[i][j])}</p>` +
    `<p><b>N</b> = ${S[i][j]} − ${ispis(K[i][j])} = <b>${ispis(N[i][j])}</b></p>`;

  oznaciOdabrano();
}
function oznaciOdabrano() {
  document.querySelectorAll("td.res").forEach(td => {
    td.classList.toggle("sel", +td.dataset.i === odabrano.i && +td.dataset.j === odabrano.j
      && !td.closest("#tN, #tT"));
  });
}

// ===== F. INTERAKCIJA =====================================================
document.addEventListener("click", (e) => {
  // Klik na tipku T ili Z: promijeni 0 <-> 1
  const tipka = e.target.closest(".tg");
  if (tipka) {
    const { k, i, j } = tipka.dataset;
    M[k][+i][+j] = M[k][+i][+j] ? 0 : 1;
    if (M.T[+i][+j] === 1) M.Z[+i][+j] = 1;   // top znači i zonu
    if (M.Z[+i][+j] === 0) M.T[+i][+j] = 0;   // bez zone nema topa
    odabrano = { i: +i, j: +j };
    render();
    return;
  }
  // Klik na rezultat: objasni račun za to polje
  const polje = e.target.closest("td.res");
  if (polje && !polje.closest("#tN, #tT")) {
    odabrano = { i: +polje.dataset.i, j: +polje.dataset.j };
    render();
  }
});

// Upis padova ili promjena pravila bodovanja
document.addEventListener("change", (e) => {
  const u = e.target;
  if (u.dataset.k) {                       // padovi
    M[u.dataset.k][+u.dataset.i][+u.dataset.j] = Math.max(0, parseInt(u.value, 10) || 0);
    odabrano = { i: +u.dataset.i, j: +u.dataset.j };
    render();
  } else if (u.dataset.p) {                // top / zona / kazna
    postavke[u.dataset.p] = Math.max(0, parseFloat(u.value) || 0);
    render();
  }
});

// Transponiranje: pređi mišem preko broja pa se označi i njegovo novo mjesto
function oznaciPar(uključi, td) {
  const druga = td.closest("table").id === "tN" ? "tT" : "tN";
  const par = document.querySelector(`#${druga} td[data-i="${td.dataset.j}"][data-j="${td.dataset.i}"]`);
  td.classList.toggle("hl", uključi);
  if (par) par.classList.toggle("hl", uključi);
}
document.addEventListener("mouseover", (e) => {
  const td = e.target.closest("#tN td.res, #tT td.res");
  if (td) oznaciPar(true, td);
});
document.addEventListener("mouseout", (e) => {
  const td = e.target.closest("#tN td.res, #tT td.res");
  if (td) oznaciPar(false, td);
});

$("reset").addEventListener("click", () => {
  M = kopija(POCETNO);
  postavke = { ...POCETNE_POSTAVKE };
  odabrano = { i: 0, j: 1 };
  render();
});

render();   // prvo crtanje kad se stranica otvori
