
/*
 RUANG KENANGAN
 NOTIFICATIONS.JS
 WEB PUSH NOTIFICATION
*/

/*
 1. VAPID PUBLIC KEY
*/

const NOTIFICATION_VAPID_PUBLIC_KEY =
    "BIge-Rtw-jmmCX52F__CFZ9wFuBT0mmsRCm91LtJcNsAGn2iPh_u1Xmmbbc50Jcc2QmK8Z6ocYtUaTwf4AA7nHg";


/*
 2. KONVERSI VAPID KEY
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
 3. DAFTARKAN SERVICE WORKER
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
 4. MINTA IZIN NOTIFIKASI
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
 5. STATUS NOTIFIKASI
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



/*
 6. REQUEST SUPABASE
*/

async function notificationSupabaseRequest(
    path,
    options = {},
    retry = true
) {
    const token = getAccessToken();

    if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
    }

    const response = await fetch(
        `${SUPABASE_URL}${path}`,
        {
            ...options,
            headers: {
                apikey: SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                ...options.headers
            }
        }
    );

    if (response.status === 401 && retry) {
        const refreshed = await refreshAuthSession();

        if (refreshed) {
            return notificationSupabaseRequest(
                path,
                options,
                false
            );
        }
    }

    const responseText = await response.text();

    if (!response.ok) {
        throw new Error(
            `Supabase error ${response.status}: ${
                responseText || "Respons kosong dari Supabase."
            }`
        );
    }

    if (!responseText.trim()) {
        return null;
    }

    try {
        return JSON.parse(responseText);
    } catch (error) {
        throw new Error(
            `Respons Supabase bukan JSON valid. Path: ${path}.`
        );
    }
}

/*
 7. MENGAMBIL USER ID
*/

async function getNotificationUserId() {
    const users = await notificationSupabaseRequest(
        "/auth/v1/user"
    );

    if (!users || !users.id) {
        throw new Error("Akun pengguna tidak ditemukan.");
    }

    return users.id;
}



/*
 8. SIMPAN LANGGANAN PERANGKAT
 ANTI PINDAH KEPEMILIKAN PERANGKAT
*/

async function savePushSubscription(
    subscription,
    deviceLabel = "Perangkat"
) {
    const userId = await getNotificationUserId();

    const subscriptionJSON = subscription.toJSON();

    if (
        !subscriptionJSON.keys ||
        !subscriptionJSON.keys.p256dh ||
        !subscriptionJSON.keys.auth
    ) {
        throw new Error("Data Push Subscription tidak lengkap.");
    }

    const record = {
        user_id: userId,
        endpoint: subscription.endpoint,
        p256dh: subscriptionJSON.keys.p256dh,
        auth: subscriptionJSON.keys.auth,
        device_label: deviceLabel
    };

    const query =
        "/rest/v1/push_subscriptions?endpoint=eq." +
        encodeURIComponent(subscription.endpoint) +
        "&select=id,user_id";

    const existing = await notificationSupabaseRequest(query);

    if (existing && existing.length > 0) {

        const existingDevice = existing[0];

        // Jangan izinkan perangkat berpindah pemilik.
        if (existingDevice.user_id !== userId) {
            throw new Error(
                "Perangkat ini sudah terdaftar pada akun lain. Kepemilikan tidak diubah."
            );
        }

        // Perbarui informasi perangkat tanpa mengubah user_id.
        const updateRecord = {
            p256dh: subscriptionJSON.keys.p256dh,
            auth: subscriptionJSON.keys.auth,
            device_label: deviceLabel
        };

        await notificationSupabaseRequest(
            query,
            {
                method: "PATCH",
                body: JSON.stringify(updateRecord),
                headers: {
                    Prefer: "return=minimal"
                }
            }
        );

    } else {

        await notificationSupabaseRequest(
            "/rest/v1/push_subscriptions",
            {
                method: "POST",
                body: JSON.stringify(record),
                headers: {
                    Prefer: "return=minimal"
                }
            }
        );
    }

    return true;
}


/*
 9. AKTIFKAN NOTIFIKASI
*/

async function enableNotifications(
    deviceLabel = "Perangkat"
) {
    const permission =
        await requestNotificationPermission();

    if (permission !== "granted") {
        throw new Error("Izin notifikasi ditolak.");
    }

    const registration =
        await registerNotificationWorker();

    await navigator.serviceWorker.ready;

    let subscription =
        await registration.pushManager.getSubscription();

    if (!subscription) {
        subscription =
            await registration.pushManager.subscribe({
                userVisibleOnly: true,

                applicationServerKey:
                    urlBase64ToUint8Array(
                        NOTIFICATION_VAPID_PUBLIC_KEY
                    )
            });
    }

    await savePushSubscription(
        subscription,
        deviceLabel
    );

    return {
        success: true,
        message: "Notifikasi berhasil diaktifkan."
    };
}



/*
 10. KIRIM NOTIFIKASI
*/

async function sendRuangKenanganNotification(
    title,
    body
) {
    const token = getAccessToken();

    if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
    }

    const response = await fetch(
        `${SUPABASE_URL}/functions/v1/send-notification`,
        {
            method: "POST",

            headers: {
                apikey: SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                title,
                body
            })
        }
    );

    const responseText = await response.text();

    let result = null;

    if (responseText.trim()) {
        try {
            result = JSON.parse(responseText);
        } catch (error) {
            throw new Error(
                `Respons send-notification bukan JSON valid. HTTP ${response.status}: ${responseText}`
            );
        }
    }

    if (!response.ok) {
        throw new Error(
            result?.error ||
            result?.message ||
            responseText ||
            `Gagal mengirim notifikasi. HTTP ${response.status}`
        );
    }

    return result || {
        success: true,
        message: "Permintaan berhasil diproses."
    };
}


/*
 11. NONAKTIFKAN NOTIFIKASI
*/

async function disableNotifications() {
    const registration =
        await navigator.serviceWorker.getRegistration(
            "/OurMemories/"
        );

    if (!registration) {
        return false;
    }

    const subscription =
        await registration.pushManager.getSubscription();

    if (!subscription) {
        return false;
    }

    const endpoint = subscription.endpoint;

    const query =
        "/rest/v1/push_subscriptions?endpoint=eq." +
        encodeURIComponent(endpoint);

    await notificationSupabaseRequest(
        query,
        {
            method: "DELETE"
        }
    );

    await subscription.unsubscribe();

    return true;
}

/*
 12. AKTIVASI NOTIFIKASI OTOMATIS
*/

async function autoEnableNotifications(
    deviceLabel = "Perangkat Ruang Kenangan"
) {

    // Periksa dukungan browser.
    if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
    ) {
        console.warn(
            "Browser tidak mendukung Web Push Notification."
        );

        return {
            success: false,
            skipped: true
        };
    }

    // Website harus menggunakan HTTPS
    // atau localhost.
    if (!window.isSecureContext) {
        console.warn(
            "Notifikasi memerlukan koneksi HTTPS."
        );

        return {
            success: false,
            skipped: true
        };
    }

    // Jangan meminta izin berulang kali
    // jika pengguna sebelumnya menolak.
    if (Notification.permission === "denied") {
        console.warn(
            "Izin notifikasi ditolak oleh pengguna."
        );

        return {
            success: false,
            denied: true
        };
    }

    try {

        const result = await enableNotifications(
            deviceLabel
        );

        console.log(
            "Notifikasi otomatis berhasil diaktifkan."
        );

        return result;

    } catch (error) {

        console.error(
            "Aktivasi notifikasi otomatis gagal:",
            error
        );

        return {
            success: false,
            error: error.message
        };
    }
}
