
/*
 RUANG KENANGAN
 SERVICE WORKER
 PUSH NOTIFICATIONS
*/

self.addEventListener("install", event => {
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(self.clients.claim());
});

// Menerima notifikasi dari server
self.addEventListener("push", event => {
    let data = {};

    try {
        data = event.data ? event.data.json() : {};
    } catch {
        data = {
            title: "Ruang Kenangan",
            body: event.data?.text() || "Ada kabar baru."
        };
    }

    const title = data.title || "Ruang Kenangan";

    const options = {
        body: data.body || "Ada aktivitas baru.",
        icon: "./icon-192.png",
        badge: "./icon-192.png",
        tag: data.tag || "ruang-kenangan",
        data: {
            url: data.url || self.registration.scope
        }
    };

    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});

// Ketika notifikasi ditekan
self.addEventListener("notificationclick", event => {
    event.notification.close();

    const targetUrl =
        event.notification.data?.url ||
        self.registration.scope;

    event.waitUntil(
        self.clients.matchAll({
            type: "window",
            includeUncontrolled: true
        }).then(clientList => {

            for (const client of clientList) {
                if (
                    client.url.startsWith(self.registration.scope) &&
                    "focus" in client
                ) {
                    return client.focus();
                }
            }

            return self.clients.openWindow(targetUrl);
        })
    );
});
