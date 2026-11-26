(function () {
  "use strict";

  const DURUMLAR = {
    yenir:   "Yenir",
    dikkat:  "Koşullu / Dikkat",
    yenmez:  "Yenmez",
    zehirli: "Zehirli",
    olumcul: "Ölümcül zehirli",
  };
  const NOKTA = { yenir: "var(--yenir)", dikkat: "var(--dikkat)", yenmez: "var(--yenmez)", zehirli: "var(--zehirli)", olumcul: "var(--olumcul-z)" };

  const $ = (id) => document.getElementById(id);
  const yol = (ad) => GORSEL_KLASORU + ad;
  const el = (etiket, ozellik = {}, cocuklar = []) => {
    const e = document.createElement(etiket);
    for (const [k, v] of Object.entries(ozellik)) {
      if (k === "text") e.textContent = v; else e.setAttribute(k, v);
    }
    cocuklar.forEach((c) => e.appendChild(c));
    return e;
  };
  const rozet = (durum) => el("span", { class: "rozet durum-" + durum, text: DURUMLAR[durum] });
  const normal = (s) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

  let filtre = "hepsi";
  let gorunen = MANTARLAR.slice();
  let acikIndeks = -1;
  let gorselIndeks = 0;

  $("tur-sayisi").textContent = MANTARLAR.length;

  // Filtre düğmeleri
  const filtreKutusu = $("filtreler");
  [["hepsi", "Tümü"], ...Object.entries(DURUMLAR)].forEach(([anahtar, etiket]) => {
    const sayi = anahtar === "hepsi" ? MANTARLAR.length : MANTARLAR.filter((m) => m.durum === anahtar).length;
    if (!sayi) return;
    const b = el("button", { class: "filtre", type: "button", "aria-pressed": String(anahtar === filtre) });
    if (anahtar !== "hepsi") b.appendChild(el("span", { class: "nokta", style: "background:" + NOKTA[anahtar] }));
    b.appendChild(document.createTextNode(`${etiket} (${sayi})`));
    b.addEventListener("click", () => {
      filtre = anahtar;
      filtreKutusu.querySelectorAll(".filtre").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      ciz();
    });
    filtreKutusu.appendChild(b);
  });

  $("arama").addEventListener("input", ciz);

  function ciz() {
    const q = normal($("arama").value.trim());
    gorunen = MANTARLAR.filter((m) =>
      (filtre === "hepsi" || m.durum === filtre) &&
      (!q || normal(m.ad + " " + m.tr + " " + m.familya).includes(q)));
    const izgara = $("izgara");
    izgara.textContent = "";
    gorunen.forEach((m, i) => {
      const resim = el("img", { src: yol(m.kucuk), alt: m.ad + " fotoğrafı", loading: "lazy" });
      const gorselDugme = el("button", { class: "kart-gorsel", type: "button", "aria-label": m.ad + " ayrıntılarını aç", tabindex: "-1" }, [resim, rozet(m.durum)]);
      const adDugme = el("button", { class: "kart-ad", type: "button", text: m.ad });
      gorselDugme.addEventListener("click", () => ac(i));
      adDugme.addEventListener("click", () => ac(i));
      izgara.appendChild(el("article", { class: "kart" }, [
        gorselDugme,
        el("div", { class: "kart-metin" }, [adDugme, el("p", { class: "kart-tr", text: m.tr })]),
      ]));
    });
    $("bos").hidden = gorunen.length > 0;
  }

  // Ayrıntı penceresi
  const pencere = $("pencere");

  function ac(i, gecmiseYaz = true) {
    acikIndeks = (i + gorunen.length) % gorunen.length;
    const m = gorunen[acikIndeks];
    gorselIndeks = 0;

    const d = $("p-durum");
    d.className = "rozet durum-" + m.durum;
    d.textContent = DURUMLAR[m.durum];
    $("p-ad").textContent = m.ad;
    $("p-tr").textContent = m.tr;
    $("p-familya").textContent = m.familya;
    $("p-genel").textContent = m.genel;
    $("p-sira").textContent = `${acikIndeks + 1} / ${gorunen.length}`;

    const dl = $("p-ozellikler");
    dl.textContent = "";
    [["Şapka", m.sapka], ["Lameller / alt yüzey", m.lamel], ["Sap", m.sap], ["Yaşam alanı", m.habitat], ["Görülme zamanı", m.mevsim]]
      .forEach(([b, v]) => dl.appendChild(el("div", {}, [el("dt", { text: b }), el("dd", { text: v })])));

    $("p-not").textContent = m.not_;
    $("p-not-kutu").className = "not-kutu durum-" + m.durum;

    const kucukler = $("g-kucukler");
    kucukler.textContent = "";
    m.gorseller.forEach((g, gi) => {
      const b = el("button", { type: "button", "aria-label": `${gi + 1}. görsel` }, [el("img", { src: yol(g), alt: "", loading: "lazy" })]);
      b.addEventListener("click", () => gorselGoster(gi));
      kucukler.appendChild(b);
    });
    gorselGoster(0);

    if (!pencere.open) pencere.showModal();
    pencere.querySelector(".bilgi").scrollTop = 0;
    pencere.querySelector(".p-govde").scrollTop = 0;
    if (gecmiseYaz) history.replaceState(null, "", "#" + m.id);
  }

  function gorselGoster(gi) {
    const m = gorunen[acikIndeks];
    const n = m.gorseller.length;
    gorselIndeks = (gi + n) % n;
    const ana = $("g-ana");
    ana.src = yol(m.gorseller[gorselIndeks]);
    ana.alt = `${m.ad} – görsel ${gorselIndeks + 1}`;
    $("g-sayac").textContent = `${gorselIndeks + 1} / ${n}`;
    $("g-kucukler").querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", String(k === gorselIndeks)));
    const tek = n < 2;
    $("g-onceki").hidden = tek; $("g-sonraki").hidden = tek;
  }

  $("g-onceki").addEventListener("click", () => gorselGoster(gorselIndeks - 1));
  $("g-sonraki").addEventListener("click", () => gorselGoster(gorselIndeks + 1));
  $("p-onceki-tur").addEventListener("click", () => ac(acikIndeks - 1));
  $("p-sonraki-tur").addEventListener("click", () => ac(acikIndeks + 1));
  $("p-kapat").addEventListener("click", () => pencere.close());
  pencere.addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));
  pencere.addEventListener("click", (e) => { if (e.target === pencere) pencere.close(); });

  document.addEventListener("keydown", (e) => {
    if (!pencere.open || e.target.tagName === "INPUT") return;
    if (e.key === "ArrowRight") { e.preventDefault(); gorselGoster(gorselIndeks + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); gorselGoster(gorselIndeks - 1); }
    else if (e.key === "PageDown") { e.preventDefault(); ac(acikIndeks + 1); }
    else if (e.key === "PageUp") { e.preventDefault(); ac(acikIndeks - 1); }
  });

  // Mobilde kaydırarak görsel değiştirme
  let dokunX = null;
  const anaAlan = pencere.querySelector(".galeri-ana");
  anaAlan.addEventListener("touchstart", (e) => { dokunX = e.touches[0].clientX; }, { passive: true });
  anaAlan.addEventListener("touchend", (e) => {
    if (dokunX === null) return;
    const fark = e.changedTouches[0].clientX - dokunX;
    if (Math.abs(fark) > 40) gorselGoster(gorselIndeks + (fark < 0 ? 1 : -1));
    dokunX = null;
  });

  ciz();

  // Bağlantıyla doğrudan bir türü açma (ör. ...#amanita-muscaria)
  const hedef = decodeURIComponent(location.hash.slice(1));
  if (hedef) {
    const i = gorunen.findIndex((m) => m.id === hedef);
    if (i >= 0) ac(i, false);
  }
})();
