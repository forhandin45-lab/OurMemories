
/*

 RUANG KENANGAN — APP.JS
 MAIN APPLICATION

*/

/*
   1. MODAL GLOBAL
*/

document.querySelectorAll("[data-close-modal]").forEach(button => {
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
   2. FLOATING CALENDAR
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
   3. VALIDASI SESSION SUPABASE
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
   4. INISIALISASI APLIKASI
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
   5. JALANKAN APLIKASI
*/

initializeRuangKenangan();
