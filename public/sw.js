const CACHE_NAME = 'return-to-iron-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './favicon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Only intercept GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip caching for external tools, chrome extensions, etc.
  const isExtension = event.request.url.startsWith('chrome-extension://');
  if (isExtension) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Serve cached version immediately, but fetch a fresh one in the background to update the cache
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, networkResponse);
              });
            }
          })
          .catch(() => { /* Ignore background update failures */ });
        return cachedResponse;
      }

      // If not in cache, fetch from network and cache it dynamically
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }

        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch((err) => {
        // Fallback for navigation failures when offline
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        throw err;
      });
    })
  );
});

// Focus or open the app window when a notification is clicked
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If the app is already open, focus it
      if (clientList.length > 0) {
        let client = clientList[0];
        for (let i = 0; i < clientList.length; i++) {
          if (clientList[i].focused) {
            client = clientList[i];
          }
        }
        return client.focus();
      }
      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow('./');
      }
    })
  );
});

let activeTimerEndTime = null;

// Helper to update active timer cache state
const updateTimerCache = (active, endTime) => {
  try {
    const data = new Response(JSON.stringify({ active, endTime }));
    return caches.open('active-timer').then(cache => cache.put('/status', data));
  } catch (e) {
    console.error('[ServiceWorker] Failed to update timer cache:', e);
    return Promise.resolve();
  }
};

// Message listener to schedule rest notifications in background (fallback)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'START_REST_TIMER') {
    const endTime = event.data.endTime;
    activeTimerEndTime = endTime;
    
    event.waitUntil(
      updateTimerCache(true, endTime).then(() => {
        return new Promise((resolve) => {
          const timeToWait = Math.max(0, endTime - Date.now());
          
          setTimeout(() => {
            // Only show the notification if this timer is still the active one
            if (activeTimerEndTime === endTime) {
              self.registration.showNotification("Rest Time is Over!", {
                body: "Time for your next set. Let's push it!",
                icon: "./icon-192.png",
                vibrate: [200, 100, 200],
                tag: "rest-timer"
              });
            }
            resolve();
          }, timeToWait);
        });
      })
    );
  } else if (event.data && event.data.type === 'CANCEL_REST_TIMER') {
    activeTimerEndTime = null;
    event.waitUntil(
      updateTimerCache(false, null).then(() => {
        return self.registration.getNotifications().then((notifications) => {
          notifications.forEach((notif) => {
            if (notif.tag === 'rest-timer') {
              notif.close();
            }
          });
        });
      })
    );
  }
});

// Push Event listener (receives Web Push from browser push service)
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: "GYM", body: event.data.text() };
    }
  }

  const tag = data.tag || "rest-timer";
  const targetEndTime = data.endTime;

  event.waitUntil(
    caches.open('active-timer')
      .then(cache => cache.match('/status'))
      .then(response => response ? response.json() : { active: true, endTime: null })
      .then(status => {
        // If it is a rest-timer push, verify it is still active and matches the current timer
        if (tag === 'rest-timer') {
          if (!status.active || (targetEndTime && status.endTime && Math.abs(status.endTime - targetEndTime) > 2000)) {
            console.log("[ServiceWorker] Ignoring push notification for expired/cancelled timer");
            return;
          }
        }

        const title = data.title || "Rest Time is Over!";
        const options = {
          body: data.body || "Time for your next set. Let's push it!",
          icon: "./icon-192.png",
          badge: "./favicon.svg",
          vibrate: [200, 100, 200],
          tag: tag,
          data: data.data || {}
        };

        return self.registration.showNotification(title, options);
      })
  );
});



