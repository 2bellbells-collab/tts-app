const synth = window.speechSynthesis;
let voices = [];
let currentUtterance = null;
let activePreset = null;

const PRESETS = {
  "male-bright": {
    label: "높은",
    gender: "male",
    rate: 1.15,
    pitch: 1.35,
    volume: 1.0,
  },
  "male-calm": {
    label: "차분한",
    gender: "male",
    rate: 0.88,
    pitch: 0.8,
    volume: 0.95,
  },
  "male-casual": {
    label: "자유분방한",
    gender: "male",
    rate: 1.28,
    pitch: 1.08,
    volume: 1.0,
  },
  "female-bright": {
    label: "높음",
    gender: "female",
    rate: 1.12,
    pitch: 1.5,
    volume: 1.0,
  },
  "female-calm": {
    label: "차분한",
    gender: "female",
    rate: 0.86,
    pitch: 1.05,
    volume: 0.93,
  },
  "female-casual": {
    label: "자유분방한",
    gender: "female",
    rate: 1.24,
    pitch: 1.25,
    volume: 1.0,
  },
};

const MALE_HINTS = /male|남성|injoon|in-joon|david|mark|guy|james|paul|daniel|george|richard|thomas|yun|hyun/i;
const FEMALE_HINTS = /female|여성|heami|zira|hazel|susan|sara|linda|anna|yuna|sunhi|aria/i;

const els = {
  textInput: document.getElementById("text-input"),
  charCount: document.getElementById("char-count"),
  btnClear: document.getElementById("btn-clear"),
  voiceSelect: document.getElementById("voice-select"),
  langFilter: document.getElementById("lang-filter"),
  rate: document.getElementById("rate"),
  pitch: document.getElementById("pitch"),
  volume: document.getElementById("volume"),
  rateValue: document.getElementById("rate-value"),
  pitchValue: document.getElementById("pitch-value"),
  volumeValue: document.getElementById("volume-value"),
  btnSpeak: document.getElementById("btn-speak"),
  btnPause: document.getElementById("btn-pause"),
  btnResume: document.getElementById("btn-resume"),
  btnStop: document.getElementById("btn-stop"),
  status: document.getElementById("status"),
  presetButtons: document.querySelectorAll(".preset-btn"),
};

function setStatus(message, type = "") {
  els.status.textContent = message;
  els.status.className = "status" + (type ? ` ${type}` : "");
}

function updateCharCount() {
  const len = els.textInput.value.length;
  els.charCount.textContent = `${len.toLocaleString()}자`;
}

function updateSliderLabels() {
  els.rateValue.textContent = `${Number(els.rate.value).toFixed(1)}x`;
  els.pitchValue.textContent = Number(els.pitch.value).toFixed(1);
  els.volumeValue.textContent = `${Math.round(Number(els.volume.value) * 100)}%`;
}

function loadVoices() {
  voices = synth.getVoices();
  populateVoiceList();
}

function isLikelyMale(voice) {
  const name = voice.name;
  if (FEMALE_HINTS.test(name)) return false;
  if (MALE_HINTS.test(name)) return true;
  return null;
}

function isLikelyFemale(voice) {
  const name = voice.name;
  if (MALE_HINTS.test(name)) return false;
  if (FEMALE_HINTS.test(name)) return true;
  return null;
}

function getFilteredVoices() {
  const filter = els.langFilter.value;
  return voices.filter((v) => {
    if (filter === "all") return true;
    return v.lang.toLowerCase().startsWith(filter);
  });
}

function findMaleVoice(filtered) {
  const male = filtered.filter((v) => isLikelyMale(v) === true);
  if (male.length > 0) return male[0];

  const unknown = filtered.filter((v) => isLikelyMale(v) === null);
  return unknown[0] ?? filtered[0] ?? null;
}

function findFemaleVoice(filtered) {
  const female = filtered.filter((v) => isLikelyFemale(v) === true);
  if (female.length > 0) return female[0];

  const unknown = filtered.filter((v) => isLikelyFemale(v) === null);
  return unknown[0] ?? filtered[0] ?? null;
}

function populateVoiceList() {
  const filtered = getFilteredVoices();

  const prev = els.voiceSelect.value;
  els.voiceSelect.innerHTML = "";

  if (filtered.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "해당 언어 목소리 없음";
    els.voiceSelect.appendChild(opt);
    return;
  }

  filtered.forEach((voice, i) => {
    const opt = document.createElement("option");
    opt.value = String(voices.indexOf(voice));
    const label = voice.name.replace(/Microsoft |Google /, "");
    opt.textContent = `${label} (${voice.lang})`;
    if (voice.default) opt.textContent += " ★";
    els.voiceSelect.appendChild(opt);
  });

  const stillValid = filtered.some((v) => String(voices.indexOf(v)) === prev);
  if (stillValid) {
    els.voiceSelect.value = prev;
  } else {
    const koVoice = filtered.find((v) => v.lang.startsWith("ko"));
    if (koVoice) {
      els.voiceSelect.value = String(voices.indexOf(koVoice));
    }
  }
}

function getSelectedVoice() {
  const idx = Number(els.voiceSelect.value);
  return voices[idx] ?? null;
}

function clearPresetSelection() {
  activePreset = null;
  els.presetButtons.forEach((btn) => btn.classList.remove("active"));
}

function setActivePreset(presetId) {
  activePreset = presetId;
  els.presetButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === presetId);
  });
}

function applyPreset(presetId) {
  const preset = PRESETS[presetId];
  if (!preset) return;

  els.rate.value = String(preset.rate);
  els.pitch.value = String(preset.pitch);
  els.volume.value = String(preset.volume);
  updateSliderLabels();

  const filtered = getFilteredVoices();
  const voice =
    preset.gender === "female"
      ? findFemaleVoice(filtered)
      : findMaleVoice(filtered);
  if (voice) {
    els.voiceSelect.value = String(voices.indexOf(voice));
  }

  setActivePreset(presetId);
  const genderLabel = preset.gender === "female" ? "여성" : "남성";
  setStatus(`${genderLabel} · ${preset.label} 스타일 적용됨`);
}

function updateButtons(state) {
  const { speaking, paused } = state;
  els.btnSpeak.disabled = speaking && !paused;
  els.btnPause.disabled = !speaking || paused;
  els.btnResume.disabled = !paused;
  els.btnStop.disabled = !speaking && !paused;
}

function speak() {
  const text = els.textInput.value.trim();
  if (!text) {
    setStatus("읽을 텍스트를 입력해 주세요.", "error");
    return;
  }

  if (synth.speaking) synth.cancel();

  currentUtterance = new SpeechSynthesisUtterance(text);
  const voice = getSelectedVoice();
  if (voice) currentUtterance.voice = voice;

  currentUtterance.rate = Number(els.rate.value);
  currentUtterance.pitch = Number(els.pitch.value);
  currentUtterance.volume = Number(els.volume.value);

  currentUtterance.onstart = () => {
    setStatus("재생 중...", "speaking");
    updateButtons({ speaking: true, paused: false });
  };

  currentUtterance.onend = () => {
    setStatus("재생 완료");
    updateButtons({ speaking: false, paused: false });
    currentUtterance = null;
  };

  currentUtterance.onerror = (e) => {
    if (e.error === "interrupted") return;
    setStatus(`오류: ${e.error}`, "error");
    updateButtons({ speaking: false, paused: false });
  };

  synth.speak(currentUtterance);
}

function pause() {
  if (synth.speaking && !synth.paused) {
    synth.pause();
    setStatus("일시정지됨");
    updateButtons({ speaking: true, paused: true });
  }
}

function resume() {
  if (synth.paused) {
    synth.resume();
    setStatus("재생 중...", "speaking");
    updateButtons({ speaking: true, paused: false });
  }
}

function stop() {
  synth.cancel();
  setStatus("정지됨");
  updateButtons({ speaking: false, paused: false });
  currentUtterance = null;
}

els.textInput.addEventListener("input", updateCharCount);
els.btnClear.addEventListener("click", () => {
  els.textInput.value = "";
  updateCharCount();
  els.textInput.focus();
});

els.langFilter.addEventListener("change", () => {
  populateVoiceList();
  if (activePreset) applyPreset(activePreset);
});

els.presetButtons.forEach((btn) => {
  btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
});

els.rate.addEventListener("input", () => {
  updateSliderLabels();
  clearPresetSelection();
});
els.pitch.addEventListener("input", () => {
  updateSliderLabels();
  clearPresetSelection();
});
els.volume.addEventListener("input", () => {
  updateSliderLabels();
  clearPresetSelection();
});
els.voiceSelect.addEventListener("change", clearPresetSelection);

els.btnSpeak.addEventListener("click", speak);
els.btnPause.addEventListener("click", pause);
els.btnResume.addEventListener("click", resume);
els.btnStop.addEventListener("click", stop);

if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = loadVoices;
}
loadVoices();
updateCharCount();
updateSliderLabels();
updateButtons({ speaking: false, paused: false });
