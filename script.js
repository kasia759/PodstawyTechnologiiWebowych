const przyciskLokalizacja = document.getElementById('locBtn');
const przyciskPobierania = document.getElementById('downloadBtn');
const przyciskPowiadomienia = document.getElementById('notifBtn');
const kontenerPuzli = document.getElementById('pieces');
const stolDoUkladania = document.getElementById('table');
const poleStatusu = document.getElementById('status');

const ROZMIAR = 4;
let ukladPuzli = Array(ROZMIAR * ROZMIAR).fill(false);


const mojaMapa = L.map('map').setView([52.2297, 21.0122], 13);

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
}).addTo(mojaMapa);

for (let i = 0; i < ROZMIAR * ROZMIAR; i++) {
    const pole = document.createElement("div");
    pole.className = "pole"; // Nazwa zgodna z Twoim CSS
    stolDoUkladania.appendChild(pole);
}

let markerJa = null;

przyciskLokalizacja.addEventListener('click', function() {
    console.log("Szukam lokalizacji...");
    navigator.geolocation.getCurrentPosition(function(pozycja) {
        const lat = pozycja.coords.latitude;
        const lon = pozycja.coords.longitude;

        mojaMapa.setView([lat, lon], 15);

        if (markerJa) markerJa.remove();
        markerJa = L.marker([lat, lon]).addTo(mojaMapa);

        // Wpisujemy dane do tabelki nad mapą
        document.getElementById("latitude").innerText = lat.toFixed(5);
        document.getElementById("longitude").innerText = lon.toFixed(5);
    }, function(blad) {
        alert("Błąd geolokalizacji: " + blad.message);
    });
});

przyciskPobierania.addEventListener('click', async function() {
    const mapaElement = document.getElementById('map');

    console.log("Generuję puzle...");
    // Używamy biblioteki html2canvas do zrobienia "zdjęcia" mapy
    const zrzutEkranu = await html2canvas(mapaElement, { useCORS: true });

    stworzKafelki(zrzutEkranu);
    poleStatusu.textContent = "Puzle gotowe. Powodzenia!";
});

function stworzKafelki(canvas) {
    kontenerPuzli.innerHTML = ""; // Czyścimy pudełko po prawej
    document.querySelectorAll(".pole").forEach(p => p.innerHTML = ""); // Czyścimy stół

    const szerokoscKafelka = canvas.width / ROZMIAR;
    const wysokoscKafelka = canvas.height / ROZMIAR;
    let listaKafelkow = [];

    for (let y = 0; y < ROZMIAR; y++) {
        for (let x = 0; x < ROZMIAR; x++) {
            const puzelCanvas = document.createElement('canvas');
            puzelCanvas.width = szerokoscKafelka;
            puzelCanvas.height = wysokoscKafelka;
            const ctx = puzelCanvas.getContext('2d');

            ctx.drawImage(canvas, x * szerokoscKafelka, y * wysokoscKafelka, szerokoscKafelka, wysokoscKafelka, 0, 0, szerokoscKafelka, wysokoscKafelka);

            listaKafelkow.push({
                oryginalneID: y * ROZMIAR + x,
                obrazekBase64: puzelCanvas.toDataURL()
            });
        }
    }

    // Losowe mieszanie (żeby nie były od razu ułożone)
    listaKafelkow.sort(() => Math.random() - 0.5);

    listaKafelkow.forEach(dane => {
        const puzelDiv = document.createElement("div");
        puzelDiv.className = "puzel";
        puzelDiv.draggable = true;
        puzelDiv.dataset.id = dane.oryginalneID;

        const img = new Image();
        img.src = dane.obrazekBase64;
        puzelDiv.appendChild(img);

        // --- CZERWONA NUMERACJA DO POMOCY ---
        const numerSpan = document.createElement("span");
        numerSpan.textContent = dane.oryginalneID + 1;
        numerSpan.style.cssText = "position:absolute; top:2px; left:2px; color:red; font-weight:bold; font-size:16px; background:rgba(255,255,255,0.7); padding:1px 4px; border-radius:3px; z-index:10;";
        puzelDiv.appendChild(numerSpan);

        // Obsługa przeciągania (Start)
        puzelDiv.addEventListener('dragstart', function(e) {
            e.dataTransfer.setData("puzelID", puzelDiv.dataset.id);
            document.querySelectorAll(".pole").forEach(p => p.classList.add("highlight"));
        });

        puzelDiv.addEventListener('dragend', function() {
            document.querySelectorAll(".pole").forEach(p => p.classList.remove("highlight"));
        });

        kontenerPuzli.appendChild(puzelDiv);
    });

    ukladPuzli = Array(ROZMIAR * ROZMIAR).fill(false);
}

document.querySelectorAll(".pole").forEach((miejsce, index) => {
    miejsce.addEventListener('dragover', e => e.preventDefault());

    miejsce.addEventListener('drop', function(e) {
        e.preventDefault();
        const idZlapane = e.dataTransfer.getData("puzelID");
        const wybranyElement = document.querySelector(`.puzel[data-id="${idZlapane}"]`);

        if (wybranyElement) {
            miejsce.innerHTML = ""; // Czyścimy pole jeśli coś tam było
            miejsce.appendChild(wybranyElement);

            // Sprawdzamy czy trafił na swoje miejsce (id puzla == index pola)
            if (parseInt(idZlapane) === index) {
                ukladPuzli[index] = true;
            } else {
                ukladPuzli[index] = false;
            }

            sprawdzCzyWygrana();
        }
    });
});

przyciskPowiadomienia.addEventListener('click', async function() {
    const wynikCzekania = await Notification.requestPermission();
    alert("Zgoda na powiadomienia: " + wynikCzekania);
});

function sprawdzCzyWygrana() {
    const czyWszystkoOK = ukladPuzli.every(v => v === true);

    if (czyWszystkoOK) {
        poleStatusu.textContent = "WYGRANA! Mapa ułożona poprawnie.";
        if (Notification.permission === "granted") {
            new Notification("Gratulacje!", { body: "Wszystkie puzle są na swoim miejscu!" });
        } else {
            alert("Gratulacje! Ułożyłeś całą mapę!");
        }
    }
}