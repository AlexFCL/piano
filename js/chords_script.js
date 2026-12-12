const answerDuration = 3000;

const updateTimeInput = document.getElementById("update-time");
const randomValuesElement = document.getElementById("random-values");
const phaseLabel = document.getElementById("phase-label");
const chordImage = document.getElementById("chord-image");
const imageError = document.getElementById("image-error");
const bassHint = document.getElementById("bass-hint");
const controlsHint = document.getElementById("controls-hint");
const filterButtons = [...document.querySelectorAll("[data-filter-group]")];

const params = new URLSearchParams(window.location.search);
const initialTime = Number.parseFloat(params.get("updateTime"));
let updateTime = Number.isFinite(initialTime) && initialTime >= 1 ? initialTime : 5;

let previousKey = "";
let revealTimer;
let nextTimer;

updateTimeInput.value = String(updateTime);

function formatSeconds(value) {
    return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
}

function syncUpdateTime() {
    const parsed = Number.parseFloat(String(updateTimeInput.value).replace(",", "."));

    if (Number.isFinite(parsed) && parsed >= 1) {
        updateTime = parsed;
        updateTimeInput.setAttribute("aria-invalid", "false");
        controlsHint.textContent = `Temps réglé sur ${formatSeconds(updateTime)} s. Le changement s'appliquera au prochain accord.`;
        return;
    }

    updateTimeInput.setAttribute("aria-invalid", "true");
    controlsHint.textContent = "Le temps de réponse doit être supérieur ou égal à 1 seconde.";
}

function getActiveValues(group) {
    return filterButtons
        .filter((button) => button.dataset.filterGroup === group && !button.disabled && button.classList.contains("is-active"))
        .map((button) => button.dataset.value);
}

function setButtonState(button, isActive) {
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
}

function syncFilters() {
    const voices = getActiveValues("voices").map(Number);
    const qualityButtons = filterButtons.filter(b => b.dataset.filterGroup === "quality");
    qualityButtons.forEach(b => {
        b.disabled = !qualities[b.dataset.value].voices.some(v => voices.includes(v));
        b.setAttribute("aria-pressed", String(!b.disabled && b.classList.contains("is-active")));
    });
    if (!getActiveValues("quality").length) setButtonState(qualityButtons.find(b => !b.disabled), true);
    const fourAvailable = voices.includes(4) && getActiveValues("quality").some(q => qualities[q].voices.includes(4));
    const third = filterButtons.find(b => b.dataset.filterGroup === "inversion" && b.dataset.value === "3eme");
    third.disabled = !fourAvailable;
    third.setAttribute("aria-pressed", String(!third.disabled && third.classList.contains("is-active")));
    if (!getActiveValues("inversion").length) {
        setButtonState(filterButtons.find(b => b.dataset.filterGroup === "inversion" && b.dataset.value === "fond"), true);
    }
}

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const group = button.dataset.filterGroup;
        const buttonsInGroup = filterButtons.filter(
            (candidate) => candidate.dataset.filterGroup === group
        );
        const activeInGroup = buttonsInGroup.filter(
            (candidate) => !candidate.disabled && candidate.classList.contains("is-active")
        );

        if (group === "voices") {
            buttonsInGroup.forEach(candidate => setButtonState(candidate, candidate === button));
            syncFilters();
            controlsHint.textContent = "Mode " + button.dataset.value + " sons sélectionné. Il s'appliquera au prochain accord.";
            return;
        }

        if (group === "root") {
            const allButton = buttonsInGroup.find((candidate) => candidate.dataset.value === "all");

            if (button.dataset.value === "all") {
                buttonsInGroup.forEach((candidate) => setButtonState(candidate, candidate === allButton));
                controlsHint.textContent = "Toutes les fondamentales sont actives. Le changement s'appliquera au prochain accord.";
                return;
            }

            if (allButton && allButton.classList.contains("is-active")) {
                setButtonState(allButton, false);
                setButtonState(button, true);
                controlsHint.textContent = "Fondamentale " + button.dataset.value + " sélectionnée. Le changement s'appliquera au prochain accord.";
                return;
            }

            const activeRoots = activeInGroup.filter((candidate) => candidate.dataset.value !== "all");
            if (button.classList.contains("is-active") && activeRoots.length === 1) {
                controlsHint.textContent = "Garde au moins une fondamentale active, ou choisis « Toutes ».";
                return;
            }

            setButtonState(button, !button.classList.contains("is-active"));
            controlsHint.textContent = "Sélection des fondamentales mise à jour. Elle s'appliquera au prochain accord.";
            return;
        }

        if (button.classList.contains("is-active") && activeInGroup.length === 1) {
            controlsHint.textContent = "Garde au moins une option active dans chaque catégorie.";
            return;
        }

        setButtonState(button, !button.classList.contains("is-active"));
        syncFilters();
        // When only a 4-note position is selected, keep the pool non-empty
        // after changing the active chord families.
        if (!buildPool().length) {
            setButtonState(filterButtons.find(b => b.dataset.filterGroup === "inversion" && b.dataset.value === "fond"), true);
        }
        controlsHint.textContent = "Sélection mise à jour. Elle s'appliquera au prochain accord.";
    });
});

updateTimeInput.addEventListener("input", syncUpdateTime);
updateTimeInput.addEventListener("change", syncUpdateTime);

function buildPool() {
    const selected = getActiveValues("root");
    return buildChordPool(selected.includes("all") ? roots : selected,
        getActiveValues("quality"), getActiveValues("voices"), getActiveValues("inversion"));
}

function chooseChord() {
    const pool = buildPool();

    if (pool.length === 0) {
        return null;
    }

    if (pool.length === 1) {
        previousKey = pool[0].key;
        return pool[0];
    }

    let chord;
    do {
        chord = pool[Math.floor(Math.random() * pool.length)];
    } while (chord.key === previousKey);

    previousKey = chord.key;
    return chord;
}

function renderQuestion(chord) {
    const quality = qualities[chord.quality];
    const inversion = inversions[chord.inversion];

    randomValuesElement.innerHTML = `
        <div class="random-value">
            ${chord.root}<span class="custom2">${quality.displaySuffix}</span>, ${inversion.label}${quality.voices.length > 1 ? '<span class="custom3">' + chord.voices + ' sons main droite</span>' : ''}
        </div>
    `;
}

function startRound() {
    clearTimeout(revealTimer);
    clearTimeout(nextTimer);

    const chord = chooseChord();
    if (!chord) return;

    const roundDelay = updateTime;
    const isSeventh = qualities[chord.quality].voices.length > 1;
    const imagePath = getImagePath(chord) + (isSeventh ? "?v=20261212-bass-left" : "");
    chordImage.classList.toggle("with-bass", isSeventh);

    renderQuestion(chord);
    phaseLabel.textContent = `À toi — réponse dans ${formatSeconds(roundDelay)} s`;

    bassHint.hidden = true;
    chordImage.hidden = true;
    chordImage.removeAttribute("src");
    chordImage.alt = `Réponse : ${chord.root} ${chord.quality}, ${inversions[chord.inversion].label}`;
    imageError.hidden = true;

    const preload = new Image();
    preload.src = imagePath;

    revealTimer = window.setTimeout(() => {
        chordImage.src = imagePath;
        chordImage.hidden = false;
        phaseLabel.textContent = "Réponse";
        bassHint.textContent = "Main gauche : " + chord.root + " · Main droite : " + chord.voices + " sons";
        bassHint.hidden = !isSeventh;

        nextTimer = window.setTimeout(startRound, answerDuration);
    }, roundDelay * 1000);
}

chordImage.addEventListener("error", () => {
    chordImage.hidden = true;
    imageError.hidden = false;
});

syncFilters();
startRound();
