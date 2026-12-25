
/*

 RUANG KENANGAN
 AUTH.JS
 SUPABASE AUTHENTICATION

*/


/* 
   1. SUPABASE AUTH SESSION
 */

function getAuthSession() {
    try {
        return JSON.parse(
            sessionStorage.getItem(AUTH_SESSION_KEY) || "null"
        );
    } catch {
        return null;
    }
}


function saveAuthSession(session) {
    if (!session || !session.access_token) {
        sessionStorage.removeItem(AUTH_SESSION_KEY);
        return;
    }

    sessionStorage.setItem(
        AUTH_SESSION_KEY,
        JSON.stringify(session)
    );
}


function getAccessToken() {
    return getAuthSession()?.access_token || null;
}


/* 
   2. SUPABASE AUTH REQUEST
 */

async function supabaseAuthRequest(path, options = {}) {
    const response = await fetch(
        `${SUPABASE_URL}${path}`,
        {
            ...options,
            headers: {
                apikey: SUPABASE_PUBLISHABLE_KEY,
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message ||
            data.error_description ||
            data.error ||
            `HTTP ${response.status}`
        );
    }

    return data;
}


/* 
   3. LOGIN SUPABASE
 */

async function loginWithSupabase(email, password) {
    const data = await supabaseAuthRequest(
        "/auth/v1/token?grant_type=password",
        {
            method: "POST",
            body: JSON.stringify({
                email,
                password
            })
        }
    );

    saveAuthSession(data);

    return data;
}


/* 
   4. MEMBACA TOKEN UNDANGAN SUPABASE
 */

function showSetPasswordScreen() {
    $("loginScreen")?.classList.add("hidden");
    $("memoryQuestionScreen")?.classList.add("hidden");
    $("app")?.classList.add("hidden");

    $("setPasswordScreen")?.classList.remove("hidden");

    if ($("setPasswordMessage")) {
        $("setPasswordMessage").textContent = "";
    }
}


function handleSupabaseInvite() {
    const params = new URLSearchParams(
        window.location.hash.substring(1)
    );

    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type");

    if (
        !accessToken ||
        !refreshToken ||
        !["invite", "recovery"].includes(type)
    ) {
        return false;
    }

    const expiresIn = Number(
        params.get("expires_in") || 3600
    );

    saveAuthSession({
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: params.get("token_type") || "bearer",
        expires_in: expiresIn,
        expires_at: Math.floor(Date.now() / 1000) + expiresIn
    });

    // Hilangkan token dari alamat browser setelah disimpan.
    window.history.replaceState(
        {},
        document.title,
        window.location.pathname + window.location.search
    );

    showSetPasswordScreen();

    return true;
}


/* 
   5. SIMPAN KATA SANDI BARU
 */

if ($("setPasswordForm")) {
    $("setPasswordForm").addEventListener(
        "submit",
        async function (event) {
            event.preventDefault();

            const password = $("newPassword")?.value || "";
            const confirmPassword =
                $("confirmPassword")?.value || "";

            const message = $("setPasswordMessage");

            const button = this.querySelector(
                'button[type="submit"]'
            );

            if (password.length < 8) {
                message.textContent =
                    "Kata sandi minimal 8 karakter.";
                return;
            }

            if (password !== confirmPassword) {
                message.textContent =
                    "Kedua kata sandi tidak sama.";
                return;
            }

            const token = getAccessToken();

            if (!token) {
                message.textContent =
                    "Sesi undangan tidak ditemukan. Silakan buka tautan undangan kembali.";
                return;
            }

            if (button) {
                button.disabled = true;
                button.textContent = "Menyimpan...";
            }

            message.textContent = "";

            try {
                await supabaseAuthRequest(
                    "/auth/v1/user",
                    {
                        method: "PUT",

                        headers: {
                            Authorization: `Bearer ${token}`
                        },

                        body: JSON.stringify({
                            password: password
                        })
                    }
                );

                $("newPassword").value = "";
                $("confirmPassword").value = "";

                message.textContent =
                    "Kata sandi berhasil disimpan. Silakan lanjut.";

                setTimeout(() => {
                    showMemoryQuestion();
                }, 1200);

            } catch (error) {
                console.error(
                    "Gagal menyimpan kata sandi:",
                    error
                );

                message.textContent =
                    error.message ||
                    "Kata sandi gagal disimpan.";

            } finally {
                if (button) {
                    button.disabled = false;
                    button.textContent = "Simpan Kata Sandi";
                }
            }
        }
    );
}


/* 
   6. REFRESH TOKEN
 */

async function refreshAuthSession() {
    const session = getAuthSession();

    if (!session?.refresh_token) {
        throw new Error(
            "Sesi login sudah berakhir. Silakan masuk kembali."
        );
    }

    const data = await supabaseAuthRequest(
        "/auth/v1/token?grant_type=refresh_token",
        {
            method: "POST",
            body: JSON.stringify({
                refresh_token: session.refresh_token
            })
        }
    );

    saveAuthSession(data);

    return data;
}


/* 
   7. SUPABASE DATABASE REQUEST
 */

async function supabaseRequest(path, options = {}, retry = true) {
    const token = getAccessToken();

    if (!token) {
        throw new Error(
            "Kamu belum login. Silakan masuk kembali."
        );
    }

    const headers = {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,

        ...(options.body instanceof FormData
            ? {}
            : { "Content-Type": "application/json" }),

        ...(options.headers || {})
    };

    const response = await fetch(
        `${SUPABASE_URL}${path}`,
        {
            ...options,
            headers
        }
    );

    if (response.status === 401 && retry) {
        await refreshAuthSession();

        return supabaseRequest(path, options, false);
    }

    let data = null;

    const contentType =
        response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        const responseText = await response.text();

        if (responseText) {
            try {
                data = JSON.parse(responseText);
            } catch {
                data = responseText;
            }
        }
    }

    if (!response.ok) {
        throw new Error(
            data?.message ||
            data?.error_description ||
            data?.hint ||
            data?.error ||
            `HTTP ${response.status}`
        );
    }

    return data;
}


/* 
   8. LOGOUT SUPABASE
 */

async function logoutFromSupabase() {
    const session = getAuthSession();

    try {
        if (session?.access_token) {
            await fetch(
                `${SUPABASE_URL}/auth/v1/logout`,
                {
                    method: "POST",
                    headers: {
                        apikey: SUPABASE_PUBLISHABLE_KEY,
                        Authorization:
                            `Bearer ${session.access_token}`
                    }
                }
            );
        }
    } catch (error) {
        console.error("Logout Supabase:", error);
    }

    saveAuthSession(null);
    sessionStorage.removeItem("rk_login");

    location.reload();
}
