/* Afrin AI — static PWA with direct Gemini API connection. */

const $` = id => document.getElementById(id);

const STORAGE_KEY = "afrin-ai-conversations-v1";
const API_KEY_STORAGE = "afrin-ai-gemini-key-v1";
const MODEL_STORAGE = "afrin-ai-gemini-model-v1";
const DEFAULT_MODEL = "gemini-2.5-flash";

let chats = loadChats();
let activeId = chats[0]?.id || null;
let recognition = null;
let deferredInstallPrompt = null;
let sending = false;
let geminiVerified = false;

function loadChats() {
try {
return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
} catch {
return [];
}
}

function saveChats() {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
} catch {
showNotice("Storage is full. Export or remove old conversations.");
}
}

function makeId() {
return crypto.randomUUID?.() ||
``${Date.now()}-${Math.random().toString(16).slice(2)};
}

function activeChat() {
return chats.find(c => c.id === activeId);
}

function scrollDown() {
$("chatArea").scrollTop = $("chatArea").scrollHeight;
}

function showNotice(text) {
addMessage("system", text);
}

function getApiKey() {
try {
return localStorage.getItem(API_KEY_STORAGE) || "";
} catch {
return "";
}
}

function getModel() {
return (
`$("modelInput")?.value ||
localStorage.getItem(MODEL_STORAGE) ||
DEFAULT_MODEL
).trim() || DEFAULT_MODEL;
}

function updateConnectionStatus() {
const hasKey = !!getApiKey();

{getModel()}`
: hasKey
? "Key saved · not tested"
: "Not connected · add API key";
}

function saveApiSettings() {
const key = ("modelInput").value.trim() || DEFAULT_MODEL;

try {
if (key) {
localStorage.setItem(API_KEY_STORAGE, key);
} else {
localStorage.removeItem(API_KEY_STORAGE);
}

localStorage.setItem(MODEL_STORAGE, model);
$`("apiKeyInput").value = key;

geminiVerified = false;

`$("apiSettingsStatus").textContent = key
? "Settings saved on this device."
: "Model saved. Add a key to enable Gemini.";

updateConnectionStatus();
} catch {
$`("apiSettingsStatus").textContent =
"Could not save settings. Check browser storage.";
}
}

function renderHistory() {
`$("history").innerHTML = "";

chats.forEach(chat => {
const b = document.createElement("button");

b.className = "history-item" +
(chat.id === activeId ? " active" : "");

b.textContent = chat.title || "New conversation";
b.title = b.textContent;

b.onclick = () => {
activeId = chat.id;
renderAll();
closeMenu();
};

$`("history").appendChild(b);
});
}

function addMessage(role, text) {
const row = document.createElement("div");
row.className = message${role}`;

const avatar = document.createElement("div");
avatar.className = "avatar";

avatar.textContent =
role === "user" ? "You" :
role === "assistant" ? "A" : "!";

const bubble = document.createElement("div");
bubble.className = "bubble";
bubble.textContent = text;

row.append(avatar, bubble);
$`("messages").appendChild(row);

scrollDown();
return bubble;
}

function renderAll() {
`$("messages").innerHTML = "";

const chat = activeChat();
const has = !!chat?.messages?.length;

$`("welcome").style.display = has ? "none" : "block";

(chat?.messages || []).forEach(m => {
addMessage(m.role, m.text);
});

renderHistory();
}

function newChat() {
const chat = {
id: makeId(),
title: "New conversation",
messages: [],
updated: Date.now()
};

chats.unshift(chat);
activeId = chat.id;

saveChats();
renderAll();
closeMenu();

`$("messageInput").focus();
}

function persistMessage(role, text) {
let chat = activeChat();

if (!chat) {
newChat();
chat = activeChat();
}

chat.messages.push({
role,
text,
at: Date.now()
});

chat.updated = Date.now();

if (role === "user" && chat.title === "New conversation") {
chat.title = text.slice(0, 34) +
(text.length > 34 ? "…" : "");
}

chats.sort((a, b) => b.updated - a.updated);

saveChats();
renderHistory();
}

/* Convert saved conversation into Gemini's expected format. */
function buildGeminiContents(chat) {
return (chat?.messages || [])
.filter(m =>
(m.role === "user" || m.role === "assistant") &&
typeof m.text === "string" &&
m.text.trim()
)
.map(m => ({
role: m.role === "assistant" ? "model" : "user",
parts: [{ text: m.text }]
}));
}

/* Send chat history to the Gemini API. */
async function requestGemini(chat) {
const apiKey = getApiKey();
const model = getModel();

if (!apiKey) {
throw new Error(
"No Gemini API key is saved. Open AI connection, enter your key, and press Save settings."
);
}

if (!/^[a-zA-Z0-9._-]+$`/.test(model)) {
throw new Error(
"Invalid model name. Use a model ID such as gemini-2.5-flash."
);
}

const endpoint =
https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

const response = await fetch(endpoint, {
method: "POST",
headers: {
"Content-Type": "application/json",
"x-goog-api-key": apiKey
},
body: JSON.stringify({
contents: buildGeminiContents(chat),
generationConfig: {
temperature: 0.7
}
})
});

const data = await response.json().catch(() => ({}));

if (!response.ok) {
const apiMessage =
data?.error?.message ||
Gemini request failed (HTTP ${response.status}).`;

if (response.status === 400) {
throw new Error(Gemini rejected the request:${apiMessage}`);
}

if (response.status === 401 || response.status === 403) {
throw new Error(API key rejected or access denied: ${apiMessage}`);
}

if (response.status === 404) {
throw new Error(
Model not found. Check the model ID (${model}) and try an available Gemini model.`
);
}

if (response.status === 429) {
throw new Error(Gemini rate limit or quota reached: ${apiMessage}`);
}

throw new Error(apiMessage);
}

const parts = data?.candidates?.[0]?.content?.parts || [];
const reply = parts.map(part => part.text || "").join("").trim();

if (!reply) {
throw new Error(
"Gemini returned no text. The response may have been blocked by a safety filter."
);
}

return reply;
}

/* Test the key by sending a small request to Gemini. */
async function testGeminiConnection() {
saveApiSettings();

const apiKey = getApiKey();
const model = getModel();

if (!apiKey) {
geminiVerified = false;
updateConnectionStatus();

`$("apiSettingsStatus").textContent =
"Enter an API key before testing.";

return;
}

if (!/^[a-zA-Z0-9._-]+latex
/.test(model)) { 

("apiSettingsStatus").textContent = "Invalid model ID.";
return;
}

const button = $`("testApiConnection");

button.disabled = true;
button.textContent = "Testing…";

`$("apiSettingsStatus").textContent =
"Contacting Google Gemini…";

geminiVerified = false;
updateConnectionStatus();

try {
const url =
https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

const response = await fetch(url, {
method: "POST",
headers: {
"Content-Type": "application/json",
"x-goog-api-key": apiKey
},
body: JSON.stringify({
contents: [{
role: "user",
parts: [{
text: "Reply with exactly: Afrin AI connected."
}]
}],
generationConfig: {
temperature: 0
}
})
});

const data = await response.json().catch(() => ({}));

if (!response.ok) {
throw new Error(
data?.error?.message || HTTP${response.status}`
);
}

const reply = (
data?.candidates?.[0]?.content?.parts || []
).map(p => p.text || "").join("").trim();

if (!reply) {
throw new Error(
"Gemini responded but returned no text. Check model availability or safety settings."
);
}

geminiVerified = true;
updateConnectionStatus();

{model}.`;

} catch (error) {
geminiVerified = false;
updateConnectionStatus();

{error.message}`;

} finally {
button.disabled = false;
button.textContent = "Test Gemini connection";
}
}

/* Send a user message and display the actual Gemini response. */
async function send(text) {
text = text.trim();

if (!text || sending) return;

if (!activeChat()) newChat();

("messageInput").value = "";
$`("messageInput").style.height = "auto";

addMessage("user", text);
persistMessage("user", text);

const chat = activeChat();
const bubble = addMessage("assistant", "Thinking…");

sending = true;
$("sendButton").disabled = true; $("sendButton").textContent = "…";

try {
const reply = await requestGemini(chat);

bubble.textContent = reply;
persistMessage("assistant", reply);

} catch (error) {
bubble.textContent =
Sorry, I couldn't get a response.\n\n${error.message}\n\nCheck your API key, model name, internet connection, and Google AI Studio quota.`;

} finally {
sending = false;
("sendButton").textContent = "↑";
scrollDown();
}
}

/* Chat input controls. */
latex
("composer").addEventListener("submit", e =&gt; { e.preventDefault(); send(

("messageInput").value);
});

$`("messageInput").addEventListener("input", e => {
e.target.style.height = "auto";
e.target.style.height =
Math.min(e.target.scrollHeight, 150) + "px";
});

$("messageInput").addEventListener("keydown", e =&gt; { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("composer").requestSubmit();
}
});

`$("newChat").onclick = newChat;

latex
("menuButton").onclick = () =&gt; { 

("sidebar").classList.add("open");
$`("scrim").classList.add("show");
};

`$("scrim").onclick = closeMenu;

function closeMenu() {
("scrim").classList.remove("show");
}

document.querySelectorAll(".prompt-card").forEach(b => {
b.addEventListener("click", () => send(b.dataset.prompt));
});

/* API key settings. */
$`("apiKeyInput").addEventListener("input", () => {
geminiVerified = false;
updateConnectionStatus();
});

$("saveApiSettings").onclick = saveApiSettings; $("testApiConnection").onclick = testGeminiConnection;

$("clearApiKey").onclick = () =&gt; { geminiVerified = false; $("apiKeyInput").value = "";

try {
localStorage.removeItem(API_KEY_STORAGE);
localStorage.setItem(MODEL_STORAGE, getModel());
} catch {}

updateConnectionStatus();

`$("apiSettingsStatus").textContent =
"API key removed from this browser.";
};

latex
("toggleKey").onclick = () =&gt; { const field = 

("apiKeyInput");
const reveal = field.type === "password";

field.type = reveal ? "text" : "password";
$`("toggleKey").textContent = reveal ? "Hide" : "Show";

`$("toggleKey").setAttribute(
"aria-label",
reveal ? "Hide API key" : "Show API key"
);
};

$`("modelInput").addEventListener("change", () => {
try {
localStorage.setItem(MODEL_STORAGE, getModel());
} catch {}

geminiVerified = false;
updateConnectionStatus();
});

/* Restore saved settings. */
try {
$("apiKeyInput").value = getApiKey(); $("modelInput").value =
localStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL;
} catch {}

updateConnectionStatus();

/* Voice input, where supported by the browser. */
function setupSpeechRecognition() {
const SpeechRecognition =
window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
`$("voiceStatus").textContent =
"Voice input isn't supported in this browser.";
return;
}

recognition = new SpeechRecognition();
recognition.lang = navigator.language || "en-US";
recognition.interimResults = true;
recognition.continuous = false;

recognition.onstart = () => {
("voiceStatus").textContent = "Listening… speak now";
};

recognition.onresult = e => {
let finalText = "";

for (let i = e.resultIndex; i < e.results.length; i++) {
finalText += e.results[i][0].transcript;
}

("messageInput").dispatchEvent(new Event("input"));
};

recognition.onerror = e => {
$`("voiceStatus").textContent =
e.error === "not-allowed"
? "Microphone permission was denied."
: "Voice input error: " + e.error;
};

recognition.onend = () => {
$("voiceButton").classList.remove("listening"); $("voiceStatus").textContent =
"Enter to send · Shift + Enter for a new line";
};
}

setupSpeechRecognition();

`$("voiceButton").onclick = () => {
if (!recognition) {
showNotice(
"Voice input is not supported in this browser. Try Chrome on Android."
);
return;
}

try {
recognition.start();
} catch {
recognition.stop();
}
};

/* Double-click an assistant response to read it aloud. */
function speak(text) {
if (!("speechSynthesis" in window)) {
showNotice("Speech synthesis is not supported in this browser.");
return;
}

speechSynthesis.cancel();

const utterance = new SpeechSynthesisUtterance(text);
utterance.lang = navigator.language || "en-US";

speechSynthesis.speak(utterance);
}

$`("messages").addEventListener("click", e => {
const row = e.target.closest(".message.assistant");

if (!row) return;

if (e.detail === 2) {
speak(row.querySelector(".bubble").textContent);
}
});

/* PWA installation. */
`$("installButton").onclick = async () => {
if (deferredInstallPrompt) {
deferredInstallPrompt.prompt();
await deferredInstallPrompt.userChoice;

deferredInstallPrompt = null;
$`("installButton").hidden = true;
}
};

window.addEventListener("beforeinstallprompt", e => {
e.preventDefault();
deferredInstallPrompt = e;
`$("installButton").hidden = false;
});

/* Register service worker. */
if ("serviceWorker" in navigator && location.protocol !== "file:") {
window.addEventListener("load", () => {
navigator.serviceWorker.register("./sw.js").catch(() => {});
});
}

renderAll();