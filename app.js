"use strict";

/* ===================================
AFRIN AI - GEMINI API APPLICATION
=================================== */

const $` = id => document.getElementById(id);

const STORAGE = {
key: "afrin_ai_gemini_api_key_v2",
model: "afrin_ai_gemini_model_v2",
chats: "afrin_ai_chat_history_v2"
};

const DEFAULT_MODEL = "gemini-2.5-flash";

const API_BASE =
"https://generativelanguage.googleapis.com/v1beta/models";

let chats = readJSON(STORAGE.chats, []);
let activeChatId = chats[0]?.id || null;

let isSending = false;
let recognition = null;
let installPrompt = null;
let connectionVerified = false;
let settingsOpen = true;

/* ===================================
STORAGE
=================================== */

function readJSON(key, fallback) {
try {
const value = JSON.parse(localStorage.getItem(key) || "null");
return value ?? fallback;
} catch {
return fallback;
}
}

function saveJSON(key, value) {
try {
localStorage.setItem(key, JSON.stringify(value));
return true;
} catch {
return false;
}
}

function getApiKey() {
try {
return localStorage.getItem(STORAGE.key) || "";
} catch {
return "";
}
}

function getModel() {
return (
`$("modelInput").value.trim() ||
DEFAULT_MODEL
);
}

/* ===================================
SETTINGS STATUS
=================================== */

function setStatus(message, type = "") {
const el = $`("settingsMessage");

el.textContent = message;
el.className = settings-message${type}`.trim();
}

function updateConnectionLabel() {
const hasKey = !!getApiKey();

if (connectionVerified) {
{getModel()}`;

$`("connectionStatus").className =
"settings-status success";

} else if (hasKey) {
`$("connectionStatus").textContent =
"Key saved · not tested";

$`("connectionStatus").className =
"settings-status";

} else {
`$("connectionStatus").textContent =
"API key not saved";

$`("connectionStatus").className =
"settings-status";
}
}

function validModel(model) {
return /^[a-zA-Z0-9._-]+`$/.test(model);
}

/* ===================================
SAVE API SETTINGS
=================================== */

function saveApiSettings() {
const key = $`("apiKeyInput").value.trim();
const model = getModel();

if (!key) {
setStatus(
"Please paste your Gemini API key first.",
"error"
);

`$("apiKeyInput").focus();
return false;
}

if (!validModel(model)) {
setStatus(
"Invalid model name. Please check the model ID.",
"error"
);

$`("modelInput").focus();
return false;
}

try {
localStorage.setItem(STORAGE.key, key);
localStorage.setItem(STORAGE.model, model);

connectionVerified = false;

updateConnectionLabel();

setStatus(
"API settings saved successfully. Now press Test Connection.",
"success"
);

return true;

} catch (error) {
setStatus(
"Could not save settings. Browser storage may be unavailable.",
"error"
);

return false;
}
}

/* ===================================
REMOVE API KEY
=================================== */

function removeApiKey() {
try {
localStorage.removeItem(STORAGE.key);

`$("apiKeyInput").value = "";

connectionVerified = false;

updateConnectionLabel();

setStatus(
"API key removed from this browser.",
"success"
);

} catch {
setStatus(
"Could not remove API key.",
"error"
);
}
}

/* ===================================
GEMINI API REQUEST
=================================== */

function getApiEndpoint(model) {
return (
${API_BASE}/${encodeURIComponent(model)}:generateContent
);
}

async function callGemini(contents, options = {}) {
const key = getApiKey();
const model = getModel();

if (!key) {
throw new Error(
"No API key saved. Enter your Gemini API key in settings."
);
}

if (!validModel(model)) {
throw new Error(
"Invalid Gemini model name."
);
}

const controller = new AbortController();

const timeout = setTimeout(
() => controller.abort(),
60000
);

try {
const response = await fetch(
getApiEndpoint(model),
{
method: "POST",

headers: {
"Content-Type": "application/json",
"x-goog-api-key": key
},

body: JSON.stringify({
contents: contents,

generationConfig: {
temperature: options.temperature ?? 0.7,
maxOutputTokens: options.maxOutputTokens ?? 2048
}
}),

signal: controller.signal
}
);

const data = await response.json().catch(() => ({}));

if (!response.ok) {
const detail =
data?.error?.message ||
HTTP ${response.status}`;

if (response.status === 400) {
throw new Error(Request error:${detail}`);
}

if (
response.status === 401 ||
response.status === 403
) {
throw new Error(
API key rejected or permission denied: ${detail}`
);
}

if (response.status === 404) {
throw new Error(
Model not found (${model}). Check the model name: ${detail}
);
}

if (response.status === 429) {
throw new Error(
Gemini quota or rate limit reached:${detail}`
);
}

throw new Error(
Gemini API error: ${detail}`
);
}

const candidate =
data?.candidates?.[0];

const answer = (
candidate?.content?.parts || []
)
.map(part =>
typeof part.text === "string"
? part.text
: ""
)
.join("")
.trim();

if (!answer) {
const reason =
candidate?.finishReason ||
data?.promptFeedback?.blockReason;

throw new Error(
reason
? Gemini returned no text. Reason:${reason}`
: "Gemini returned an empty response."
);
}

return answer;

} catch (error) {
if (error.name === "AbortError") {
throw new Error(
"Request timed out. Please check your internet."
);
}

if (error instanceof TypeError) {
throw new Error(
"Could not reach Gemini. Check your internet connection and browser network settings."
);
}

throw error;

} finally {
clearTimeout(timeout);
}
}

/* ===================================
TEST GEMINI CONNECTION
=================================== */

async function testConnection() {
// Save current settings before testing.
if (!saveApiSettings()) {
return;
}

const button = $`("testConnectionBtn");

button.disabled = true;
button.textContent = "Testing...";

connectionVerified = false;
updateConnectionLabel();

setStatus(
"Connecting to Google Gemini...",
""
);

try {
const result = await callGemini(
[
{
role: "user",
parts: [
{
text:
"Reply with exactly: Afrin AI connection successful."
}
 ]
}
],
{
temperature: 0,
maxOutputTokens: 50
}
);

connectionVerified = true;

updateConnectionLabel();

setStatus(
Connection successful! Gemini replied:${result}`,
"success"
);

} catch (error) {
connectionVerified = false;

updateConnectionLabel();

setStatus(
Connection failed: ${error.message}`,
"error"
);

} finally {
button.disabled = false;
button.textContent = "Test Connection";
}
}

/* ===================================
CHAT STORAGE
=================================== */

function makeId() {
return (
crypto.randomUUID?.() ||
``${Date.now()}-${Math.random().toString(16).slice(2)}
);
}

function currentChat() {
return chats.find(
chat => chat.id === activeChatId
) || null;
}

function persistChats() {
if (!saveJSON(STORAGE.chats, chats)) {
setStatus(
"Chat history could not be saved.",
"error"
);
}
}

function startNewChat() {
const chat = {
id: makeId(),
title: "New chat",
messages: [],
updatedAt: Date.now()
};

chats.unshift(chat);

activeChatId = chat.id;

persistChats();
renderApp();
closeMobileMenu();

`$("messageInput").focus();
}

function addToChat(role, text) {
let chat = currentChat();

if (!chat) {
startNewChat();
chat = currentChat();
}

chat.messages.push({
role: role,
text: text,
time: Date.now()
});

chat.updatedAt = Date.now();

if (
role === "user" &&
chat.title === "New chat"
) {
chat.title =
text.slice(0, 38) +
(text.length > 38 ? "…" : "");
}

chats.sort(
(a, b) => b.updatedAt - a.updatedAt
);

persistChats();
renderHistory();
}

/* ===================================
DISPLAY MESSAGES
=================================== */

function appendMessage(role, text) {
const row = document.createElement("article");

row.className = message ${role}`;

const avatar = document.createElement("div");

avatar.className = "message-avatar";

avatar.textContent =
role === "user"
? "You"
: role === "assistant"
? "A"
: "!";

const content = document.createElement("div");

content.className = "message-content";
content.textContent = text;

row.append(avatar, content);

`$("messages").appendChild(row);

scrollChatToBottom();

return content;
}

function renderHistory() {
const list = $`("chatHistory");

list.replaceChildren();

chats.forEach(chat => {
const button = document.createElement("button");

button.type = "button";

button.className =
history-item${chat.id === activeChatId ? " active" : ""}`;

button.textContent =
chat.title || "New chat";

button.addEventListener("click", () => {
activeChatId = chat.id;

renderApp();
closeMobileMenu();
});

list.appendChild(button);
});
}

function renderApp() {
const chat = currentChat();

$`("messages").replaceChildren();

`$("welcome").hidden =
!!(chat && chat.messages.length);

if (chat) {
chat.messages.forEach(message => {
appendMessage(
message.role,
message.text
);
});
}

renderHistory();
}

function scrollChatToBottom() {
("chatScroll").scrollHeight;
}

/* ===================================
SEND MESSAGE TO GEMINI
=================================== */

async function sendMessage(rawText) {
const text = rawText.trim();

if (!text || isSending) {
return;
}

if (!getApiKey()) {
setStatus(
"Please enter and save your Gemini API key before chatting.",
"error"
);

("settingsBody").hidden = false;

return;
}

if (!currentChat()) {
startNewChat();
}

$`("welcome").hidden = true;

`$("messageInput").value = "";
resizeComposer();

appendMessage("user", text);
addToChat("user", text);

const chat = currentChat();

const responseBubble =
appendMessage("assistant", "Thinking...");

isSending = true;

("sendBtn").textContent = "...";

try {
const contents = chat.messages
.filter(message =>
message.role === "user" ||
message.role === "assistant"
)
.map(message => ({
role:
message.role === "assistant"
? "model"
: "user",

parts: [
{
text: message.text
}
 ]
}));

const answer = await callGemini(contents);

responseBubble.textContent = answer;

addToChat("assistant", answer);

} catch (error) {
responseBubble.textContent =
Unable to get an AI response.\n\n${error.message}`;

} finally {
isSending = false;

$("sendBtn").disabled = false; $("sendBtn").textContent = "↑";

scrollChatToBottom();
}
}

/* ===================================
INPUT RESIZE
=================================== */

function resizeComposer() {
const input = `$("messageInput");

input.style.height = "auto";

input.style.height =
${Math.min(input.scrollHeight, 150)}px`;
}

/* ===================================
SETTINGS PANEL
=================================== */

function toggleSettings() {
settingsOpen = !settingsOpen;

`$("settingsBody").hidden = !settingsOpen;

$`("settingsToggle").setAttribute(
"aria-expanded",
String(settingsOpen)
);
}

/* ===================================
MOBILE MENU
=================================== */

function closeMobileMenu() {
`$("sidebar").classList.remove("open");

$`("mobileScrim").classList.remove("visible");
}

function openMobileMenu() {
`$("sidebar").classList.add("open");

$`("mobileScrim").classList.add("visible");
}

/* ===================================
VOICE INPUT
=================================== */

function setupVoiceInput() {
const SpeechRecognition =
window.SpeechRecognition ||
window.webkitSpeechRecognition;

if (!SpeechRecognition) {
`$("voiceStatus").textContent =
"Voice input is not supported in this browser.";

$`("voiceBtn").disabled = true;

return;
}

recognition = new SpeechRecognition();

recognition.lang =
navigator.language || "en-US";

recognition.interimResults = true;
recognition.continuous = false;

recognition.onstart = () => {
`$("voiceBtn").classList.add("recording");

$`("voiceStatus").textContent =
"Listening...";
};

recognition.onresult = event => {
let transcript = "";

for (
let i = event.resultIndex;
i < event.results.length;
i++
) {
transcript +=
event.results[i][0].transcript;
}

`$("messageInput").value = transcript;

resizeComposer();
};

recognition.onerror = event => {
{event.error}`;
};

recognition.onend = () => {
$`("voiceBtn").classList.remove("recording");

`$("voiceStatus").textContent =
"Enter to send · Shift + Enter for a new line";
};
}

/* ===================================
TEXT TO SPEECH
=================================== */

function speak(text) {
if (!("speechSynthesis" in window)) {
return;
}

window.speechSynthesis.cancel();

const utterance =
new SpeechSynthesisUtterance(text);

utterance.lang =
navigator.language || "en-US";

window.speechSynthesis.speak(utterance);
}

/* ===================================
EVENT LISTENERS
=================================== */

$`("settingsToggle").addEventListener(
"click",
toggleSettings
);

`$("saveSettingsBtn").addEventListener(
"click",
saveApiSettings
);

$`("testConnectionBtn").addEventListener(
"click",
testConnection
);

`$("removeKeyBtn").addEventListener(
"click",
removeApiKey
);

latex
("showKeyBtn").addEventListener("click", () =&gt; { const input = 

("apiKeyInput");

const showing =
input.type === "password";

input.type =
showing ? "text" : "password";

$`("showKeyBtn").textContent =
showing ? "Hide" : "Show";
});

`$("apiKeyInput").addEventListener("input", () => {
connectionVerified = false;
updateConnectionLabel();
});

$`("modelInput").addEventListener("input", () => {
connectionVerified = false;
updateConnectionLabel();
});

`$("chatForm").addEventListener("submit", event => {
event.preventDefault();

sendMessage(
$`("messageInput").value
);
});

`$("messageInput").addEventListener(
"input",
resizeComposer
);

$`("messageInput").addEventListener(
"keydown",
event => {
if (
event.key === "Enter" &&
!event.shiftKey
) {
event.preventDefault();

`$("chatForm").requestSubmit();
}
}
);

$`("newChatBtn").addEventListener(
"click",
startNewChat
);

`$("menuBtn").addEventListener(
"click",
openMobileMenu
);

$`("mobileScrim").addEventListener(
"click",
closeMobileMenu
);

document.querySelectorAll(".suggestion")
.forEach(button => {
button.addEventListener("click", () => {
sendMessage(
button.dataset.prompt || ""
);
});
});

`$("voiceBtn").addEventListener("click", () => {
if (!recognition) return;

try {
recognition.start();
} catch {
recognition.stop();
}
});

$`("messages").addEventListener(
"dblclick",
event => {
const message = event.target.closest(
".message.assistant .message-content"
);

if (message) {
speak(message.textContent);
}
}
);

/* ===================================
PWA INSTALLATION
=================================== */

window.addEventListener(
"beforeinstallprompt",
event => {
event.preventDefault();

installPrompt = event;

`$("installBtn").hidden = false;
}
);

$`("installBtn").addEventListener(
"click",
async () => {
if (!installPrompt) return;

installPrompt.prompt();

await installPrompt.userChoice;

installPrompt = null;

`$("installBtn").hidden = true;
}
);

/* ===================================
RESTORE SETTINGS
=================================== */

try {
$`("apiKeyInput").value = getApiKey();

`$("modelInput").value =
localStorage.getItem(STORAGE.model) ||
DEFAULT_MODEL;

} catch {
setStatus(
"Browser storage is unavailable.",
"error"
);
}

updateConnectionLabel();

setupVoiceInput();

renderApp();

/* ===================================
SERVICE WORKER
=================================== */

if (
"serviceWorker" in navigator &&
(
location.protocol === "https:" ||
location.hostname === "localhost"
)
) {
window.addEventListener("load", () => {
navigator.serviceWorker
.register("./sw.js")
.catch(error => {
console.warn(
"Service worker registration failed:",
error
);
});
});
}