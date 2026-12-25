
/*
 RUANG KENANGAN
 SW.JS
 SERVICE WORKER & PUSH NOTIFICATION
*/

/*
 1. INSTALL SERVICE WORKER
*/

self.addEventListener("install", event => {
    self.skipWaiting();
});


/*
 2. ACTIVATE SERVICE WORKER
*/

self.addEventListener("activate", event => {
    event.waitUntil(
        self.clients.claim()
    );
});


/*
 3. RECEIVE PUSH NOTIFICATION
*/

self.addEventListener("push", event => {

    let data = {
        title: "Ruang Kenangan",
        body: "Ada kenangan baru untukmu.",
        url: "/OurMemories/"
    };

    if (event.data) {
        try {
            data = {
                ...data,
                ...event.data.json()
            };
        } catch (error) {
            console.error(
                "Push data error:",
                error
            );
        }
    }

    const options = {
        body: data.body,
        icon: "/OurMemories/icon-192.png",
        badge: "/OurMemories/icon-192.png",
        data: {
            url: data.url || "/OurMemories/"
        },
        vibrate: [200, 100, 200],
        tag: "ruang-kenangan",
        renotify: true
    };

    event.waitUntil(
        self.registration.showNotification(
            data.title,
            options
        )
    );
});


/*
 4. CLICK NOTIFICATION
*/

self.addEventListener(
    "notificationclick",
    event => {

        event.notification.close();

        const targetUrl =
            new URL(
                event.notification.data?.url ||
                "/OurMemories/",
                self.location.origin
            ).href;

        event.waitUntil(
            self.clients.matchAll({
                type: "window",
                includeUncontrolled: true
            }).then(clients => {

                for (const client of clients) {

                    if (
                        new URL(client.url).origin ===
                        self.location.origin
                    ) {
                        return client.navigate(targetUrl)
                            .then(windowClient =>
                                windowClient
                                    ? windowClient.focus()
                                    : self.clients.openWindow(
                                        targetUrl
                                    )
                            );
                    }
                }

                return self.clients.openWindow(
                    targetUrl
                );
            })
        );
    }
);
