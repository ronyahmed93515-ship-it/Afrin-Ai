const CACHE_NAME = "afrin-ai-cache-v5";

const APP_FILES = [
"./",
"./index.html",
"./style.css",
"./app.js",
"./manifest.webmanifest",
"./assets/icon.svg"
];

/* INSTALL */
self.addEventListener("install", event => {
event.waitUntil(
caches.open(CACHE_NAME)
.then(cache => cache.addAll(APP_FILES))
.then(() => self.skipWaiting())
);
});

/* ACTIVATE */
self.addEventListener("activate", event => {
event.waitUntil(
caches.keys()
.then(names =>
Promise.all(
names
.filter(name =>
name.startsWith("afrin-ai-cache-") &&
name !== CACHE_NAME
)
.map(name => caches.delete(name))
)
)
.then(() => self.clients.claim())
);
});

/* FETCH */
self.addEventListener("fetch", event => {
const request = event.request;
const url = new URL(request.url);

/*
Do not intercept external requests.
Gemini API requests must reach Google's servers.
*/

if (
request.method !== "GET" ||
url.origin !== self.location.origin
) {
return;
}

event.respondWith(
fetch(request)
.then(response => {

if (response.ok) {
const copy = response.clone();

caches.open(CACHE_NAME)
.then(cache => cache.put(request, copy));
}

return response;
})

.catch(() =>
caches.match(request)
.then(cached => {

if (cached) {
return cached;
}

if (request.mode === "navigate") {
return caches.match("./index.html");
}

return Response.error();
})
)
);
});