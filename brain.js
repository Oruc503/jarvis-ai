const STORAGE_KEY = "jarvis_api_key";
const HISTORY_KEY = "jarvis_history_v1";

export function saveApiKey(key) {
  localStorage.setItem(STORAGE_KEY, key.trim());
}

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-16)));
}

export async function askJarvis(userText, tasksText = "") {
  const apiKey = localStorage.getItem(STORAGE_KEY);
  if (!apiKey) {
    throw new Error("Önce API anahtarını tarayıcıya kaydetmelisin.");
  }

  const history = loadHistory();
  const contents = [
    ...history,
    { role: "user", parts: [{ text: userText }] }
  ];

  const systemInstruction = [
    "Sen JARVIS adlı kişisel bir asistansın. Kısa, net ve Türkçe yanıt ver.",
    tasksText ? `Güncel görevler:\n${tasksText}` : ""
  ].filter(Boolean).join("\n\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents
      })
    }
  );

  if (!res.ok) {
    throw new Error(`API hatası (${res.status})`);
  }

  const data = await res.json();
  const reply =
    data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
    "Yanıt alınamadı.";

  saveHistory([
    ...contents,
    { role: "model", parts: [{ text: reply }] }
  ]);

  return reply;
}

export function speakTurkish(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "tr-TR";
  window.speechSynthesis.speak(utter);
}
