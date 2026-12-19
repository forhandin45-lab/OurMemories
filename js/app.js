
/*

 RUANG KENANGAN — APP.JS
 MAIN APPLICATION

*/


/* 
   1. TAMPILAN APLIKASI
 */

function showLogin() {
    $("loginScreen")?.classList.remove("hidden");
    $("setPasswordScreen")?.classList.add("hidden");
    $("memoryQuestionScreen")?.classList.add("hidden");
    $("app")?.classList.add("hidden");
}


function showApp() {
    $("loginScreen")?.classList.add("hidden");
    $("setPasswordScreen")?.classList.add("hidden");
    $("memoryQuestionScreen")?.classList.add("hidden");
    $("app")?.classList.remove("hidden");

    // Muat seluruh data dari Supabase.
    loadPoems();
    loadMedia();
    loadCalendarEvents();
}


/* 
   2. FORM LOGIN
 */

if ($("loginForm")) {
    $("loginForm").addEventListener(
        "submit",
        async function (event) {
            event.preventDefault();

            const email = $("email")?.value.trim() || "";
            const password = $("password")?.value || "";
            const errorElement = $("loginError");

            const button = this.querySelector(
                'button[type="submit"]'
            );

            if (errorElement) {
                errorElement.textContent = "";
            }

            if (button) {
                button.disabled = true;
                button.textContent = "Memeriksa akun...";
            }

            try {
                await loginWithSupabase(email, password);

                if ($("password")) {
                    $("password").value = "";
                }

                showMemoryQuestion();

            } catch (error) {
                console.error("Login gagal:", error);

                if (errorElement) {
                    errorElement.textContent =
                        error.message.includes(
                            "Invalid login credentials"
                        )
                            ? "Email atau kata sandi tidak sesuai."
                            : error.message;
                }

            } finally {
                if (button) {
                    button.disabled = false;
                    button.textContent = "Masuk";
                }
            }
        }
    );
}


/* 
   3. TOMBOL LOGOUT
 */

if ($("logoutBtn")) {
    $("logoutBtn").addEventListener(
        "click",
        logoutFromSupabase
    );
}


/*
   3A. TOMBOL AKTIFKAN NOTIFIKASI
*/

const notificationButton = $("enableNotificationBtn");

if (notificationButton) {
    notificationButton.addEventListener(
        "click",
        async function () {

            const button = this;

            button.disabled = true;
            button.textContent = "Mengaktifkan...";

            try {
                const result = await enableNotifications(
                    "Perangkat Ruang Kenangan"
                );

                button.textContent = "✓ Notifikasi Aktif";

                alert(result.message);

            } catch (error) {
                console.error(
                    "Gagal mengaktifkan notifikasi:",
                    error
                );

                button.textContent = "🔔 Aktifkan Notifikasi";

                alert(
                    "Notifikasi gagal diaktifkan: " +
                    error.message
                );

            } finally {
                button.disabled = false;
            }
        }
    );
}




/*
   4. MODAL GLOBAL
*/

document.querySelectorAll(
    "[data-close-modal]"
).forEach(button => {
    button.addEventListener("click", function () {
        this.closest(".modal")?.classList.add("hidden");
    });
});


document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            modal.classList.add("hidden");
        }
    });
});


document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;

    document.querySelectorAll(".modal").forEach(modal => {
        modal.classList.add("hidden");
    });

    closeMediaEditModal();
    closeMediaUploadModal();
});


/* 
   5. FLOATING CALENDAR
 */

if ($("privateCalendarButton")) {
    $("privateCalendarButton").addEventListener(
        "click",
        function () {
            const calendar = $("calendar");

            if (!calendar) return;

            calendar.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    );
}


/* 
   6. VALIDASI SESSION SUPABASE
 */

async function validateExistingSession() {
    const session = getAuthSession();

    if (!session?.access_token) {
        saveAuthSession(null);
        showLogin();
        return;
    }

    try {
        const expiresAt = Number(session.expires_at || 0);
        const now = Math.floor(Date.now() / 1000);

        // Perbarui token sebelum kedaluwarsa.
        if (expiresAt && expiresAt <= now + 60) {
            await refreshAuthSession();
        }

        const token = getAccessToken();

        const response = await fetch(
            `${SUPABASE_URL}/auth/v1/user`,
            {
                method: "GET",
                headers: {
                    apikey: SUPABASE_PUBLISHABLE_KEY,
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                "Sesi login sudah tidak berlaku."
            );
        }

        showMemoryQuestion();

    } catch (error) {
        console.error("Session tidak valid:", error);

        saveAuthSession(null);
        showLogin();
    }
}


/* 
   7. INISIALISASI APLIKASI
 */

async function initializeRuangKenangan() {

    // Periksa tautan undangan Supabase.
    const isInvite = handleSupabaseInvite();

    if (isInvite) {
        return;
    }

    // Periksa sesi pengguna.
    await validateExistingSession();
}


/* 
   8. JALANKAN APLIKASI
 */

initializeRuangKenangan();
