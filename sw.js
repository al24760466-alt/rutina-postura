'use strict';
// Sube la versión (v2, v3, ...) cada vez que cambies cualquier archivo de la app.
const CACHE_NAME = "rutina-postura-v4";
const PREFIX = "rutina-postura-";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
const PHOTOS = [
  "Ankle_Circles",
  "Ankle_On_The_Knee",
  "Barbell_Curl",
  "Barbell_Glute_Bridge",
  "Bent_Over_Barbell_Row",
  "Butt_Lift_Bridge",
  "Calf_Stretch_Hands_Against_Wall",
  "Cat_Stretch",
  "Childs_Pose",
  "Dead_Bug",
  "Dumbbell_Floor_Press",
  "Foot-SMR",
  "Front_Leg_Raises",
  "Goblet_Squat",
  "Kneeling_Hip_Flexor",
  "One-Arm_Dumbbell_Row",
  "Plank",
  "Romanian_Deadlift",
  "Seated_Bent-Over_Rear_Delt_Raise",
  "Seated_Dumbbell_Press",
  "Shoulder_Circles",
  "Side_Lateral_Raise",
  "Side_Neck_Stretch",
  "Split_Squat_with_Dumbbells",
  "Standing_Soleus_And_Achilles_Stretch"
].flatMap(name => [`./img/${name}-0.jpg`, `./img/${name}-1.jpg`]);

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        await cache.addAll(ASSETS.map(url => new Request(url, { cache: "reload" })));
        // Si faltara alguna foto, la app sigue instalándose igual.
        await Promise.allSettled(PHOTOS.map(url => cache.add(url)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith(PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Cache-first: responde desde caché y solo va a la red si no lo tiene.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch (error) {
        // Respaldo sin conexión: se ignora ?mode=... para que los accesos directos abran igual.
        const fallback = await caches.match(event.request, { ignoreSearch: true })
          || (request.mode === "navigate" ? await cache.match("./index.html") : null);
        if (fallback) return fallback;
        throw error;
      }
    })
  );
});
