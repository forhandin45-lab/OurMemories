
/*
 RUANG KENANGAN
 NOTIFICATIONS.JS
 WEB PUSH NOTIFICATION
*/

const NOTIFICATION_VAPID_PUBLIC_KEY = "";

/*
 1. KONVERSI VAPID KEY
*/

function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat(
        (4 - base64String.length % 4) % 4
    );

    const base64 = (
        base64String + padding
    )
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);

    return Uint8Array.from(
        [...rawData].map(char => char.charCodeAt(0))
    );
}

/*
 2. DAFTARKAN SERVICE WORKER
*/

async function registerNotificationWorker() {
    if (!("serviceWorker" in navigator)) {
        throw new Error("Browser tidak mendukung Service Worker.");
    }

    if (!("PushManager" in window)) {
        throw new Error("Browser tidak mendukung Push Notification.");
    }

    return await navigator.serviceWorker.register(
        "/OurMemories/sw.js",
        { scope: "/OurMemories/" }
    );
}

/*
 3. MINTA IZIN NOTIFIKASI
*/

async function requestNotificationPermission() {
    if (!("Notification" in window)) {
        throw new Error("Notifikasi tidak didukung browser.");
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
        throw new Error("Izin notifikasi belum diberikan.");
    }

    return permission;
}

/*
 4. STATUS AWAL
*/

async function getNotificationStatus() {
    return {
        supported:
            "serviceWorker" in navigator &&
            "PushManager" in window,

        permission:
            "Notification" in window
                ? Notification.permission
                : "unsupported"
    };
}
