"use strict";
/* Clone Voice 96 prototype. Consent, on-device recording, catalogue queue.
   No upload, no fake cloned audio. Engine connection is a later step. */

const PHRASES = {
  en: { dir: "ltr", text: "I am recording my own voice so my child can learn with it. This is my permission, and I can delete it any time." },
  ur: { dir: "rtl", text: "میں اپنی آواز ریکارڈ کر رہا ہوں تاکہ میرا بچہ اس سے سیکھ سکے۔ یہ میری اجازت ہے، اور میں اسے کسی بھی وقت حذف کر سکتا ہوں۔" },
  ar: { dir: "rtl", text: "أنا أسجل صوتي حتى يتعلم طفلي به. هذه موافقتي، ويمكنني حذفه في أي وقت." },
};
const WORDS = ["Lion", "Apple", "Banana", "Cat", "Dog", "Fish",
  "Flower", "House", "Car", "Ball", "Sun", "Moon"];
const MIN_SECONDS = 5, MAX_SECONDS = 30;

const $ = (id) => document.getElementById(id);
let language = "en";
let recorder = null, chunks = [], recordingUrl = null, startedAt = 0, durationSeconds = 0;
let revoked = false;

function consentComplete() {
  return [...document.querySelectorAll("[data-consent]")].every((b) => b.checked);
}
function chosenWords() {
  return [...document.querySelectorAll(".word input:checked")].map((b) => b.value);
}
function refresh() {
  const consent = consentComplete() && !revoked;
  $("consentStatus").textContent = revoked
    ? "Permission revoked. Your voice data on this page is deleted."
    : consent ? "Permission complete. You can record now." : "Permission incomplete.";
  $("recordBtn").disabled = !consent || !!recorder;
  $("playBtn").disabled = !recordingUrl;
  $("deleteBtn").disabled = !recordingUrl;
  const words = chosenWords();
  $("queueStatus").textContent = words.length + " words chosen." +
    (language === "ur" ? " Note: Urdu generation has no verified free engine yet." : "");
  $("exportBtn").disabled = !(consent && recordingUrl && words.length);
  $("revokeBtn").disabled = revoked;
  /* Generate stays disabled in the prototype on purpose: engine not connected. */
  $("generateBtn").disabled = true;
}

document.querySelectorAll("[data-consent]").forEach((b) =>
  b.addEventListener("change", refresh));

function setLanguage(lang) {
  language = lang;
  document.querySelectorAll(".lang-btn").forEach((b) =>
    b.classList.toggle("is-active", b.dataset.lang === lang));
  $("phraseText").textContent = PHRASES[lang].text;
  $("phraseText").dir = PHRASES[lang].dir;
  refresh();
}
document.querySelectorAll(".lang-btn").forEach((b) =>
  b.addEventListener("click", () => setLanguage(b.dataset.lang)));

const wordList = $("wordList");
for (const word of WORDS) {
  const label = document.createElement("label");
  label.className = "word";
  const box = document.createElement("input");
  box.type = "checkbox"; box.value = word;
  box.addEventListener("change", refresh);
  label.append(box, document.createTextNode(" " + word));
  wordList.append(label);
}

$("recordBtn").addEventListener("click", async () => {
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    $("recordStatus").textContent = "This browser cannot record. Try Chrome on Android.";
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      durationSeconds = Math.round((Date.now() - startedAt) / 1000);
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      recordingUrl = URL.createObjectURL(blob);
      $("playback").src = recordingUrl;
      recorder = null;
      $("stopBtn").disabled = true;
      $("recordStatus").textContent =
        durationSeconds < MIN_SECONDS
          ? "Recording is " + durationSeconds + "s — too short. Read the full phrase (at least " + MIN_SECONDS + "s) and record again."
          : durationSeconds > MAX_SECONDS
            ? "Recording is " + durationSeconds + "s — too long. Keep it under " + MAX_SECONDS + "s and record again."
            : "Recording saved on this phone (" + durationSeconds + "s). Play it back, or delete and record again.";
      refresh();
    };
    startedAt = Date.now();
    recorder.start();
    $("stopBtn").disabled = false;
    $("recordStatus").textContent = "Recording… read the phrase aloud, then press Stop.";
    refresh();
  } catch (err) {
    $("recordStatus").textContent = "Microphone permission was not given, so nothing was recorded.";
  }
});
$("stopBtn").addEventListener("click", () => { if (recorder) recorder.stop(); });
$("playBtn").addEventListener("click", () => $("playback").play());
$("deleteBtn").addEventListener("click", () => {
  if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  recordingUrl = null; durationSeconds = 0;
  $("playback").removeAttribute("src");
  $("recordStatus").textContent = "Recording deleted from this phone.";
  refresh();
});

$("exportBtn").addEventListener("click", () => {
  const record = {
    product: "Clone Voice 96",
    consentVersion: "1.0",
    language,
    scope: "child-learning-catalogue-only",
    recordingSeconds: durationSeconds,
    words: chosenWords(),
    grantedAt: new Date().toISOString(),
    note: "Prototype export. No audio is inside this file; the recording stayed on the phone.",
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = "clone-voice-96-permission.json"; a.click();
  URL.revokeObjectURL(url);
});

$("revokeBtn").addEventListener("click", () => {
  revoked = true;
  if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  recordingUrl = null; durationSeconds = 0;
  document.querySelectorAll("[data-consent]").forEach((b) => { b.checked = false; });
  $("revokeStatus").textContent = "Permission revoked. Recording deleted, generation blocked.";
  refresh();
});

setLanguage("en");
refresh();
