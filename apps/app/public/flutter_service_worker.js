// Until version 2.0.0 this site was a Flutter app, whose service worker, under this name, kept the
// app's files to start it offline. A browser that has it fetches this file to update it: this one
// takes its place, deletes the caches it kept, unregisters itself and reloads the site's open
// pages, which then come from the network like any other visit. It handles no requests. See
// docs/web-deployment.md.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) await caches.delete(name);
      await self.registration.unregister();
      for (const client of await self.clients.matchAll({ type: "window" })) client.navigate(client.url);
    })(),
  );
});
