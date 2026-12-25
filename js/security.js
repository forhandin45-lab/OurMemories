
/*

 RUANG KENANGAN
 SECURITY.JS
 LOGIN & PERTANYAAN KEAMANAN

*/


/*
   1. DATA PERTANYAAN KENANGAN
*/

const MEMORY_QUESTIONS = [
    {
        question: "Kapan pertama kali kita bertemu setelah berpisah?",
        answers: [
            "27 maret 2026",
            "27/03/2026",
            "27-03-2026",
            "27.03.2026",
            "2026-03-27"
        ]
    },
    {
        question: "Di mana pertama kali kita bertemu?",
        answers: ["rumah"]
    },
    {
        question: "Apa makanan/minuman yang pertama kali kita makan bersama?",
        answers: [
            "seblak",
            "papeda",
            "pempek",
            "pisang",
            "bolu pisang"
        ]
    },
    {
        question: "Siapa yang pertama kali menghubungi?",
        answers: [
            "parhan",
            "kamu",
            "parhan/kamu"
        ]
    },
    {
        question: "Makan apa yang pernah kita buat bersama?",
        answers: [
            "seblak",
            "papeda",
            "pempek",
            "pisang",
            "bolu pisang"
        ]
    },
    {
        question: "Apa game yang pernah kita mainkan bersama?",
        answers: ["roblox"]
    }
];


/*
   2. STATUS PERTANYAAN TERPILIH
*/

let selectedMemoryQuestion = null;


/*
   3. NORMALISASI JAWABAN
*/

function normalizeAnswer(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}


/*
   4. MEMILIH PERTANYAAN ACAK
*/

function chooseRandomMemoryQuestion() {
    if (!MEMORY_QUESTIONS.length) return null;

    selectedMemoryQuestion = MEMORY_QUESTIONS[
        Math.floor(Math.random() * MEMORY_QUESTIONS.length)
    ];

    return selectedMemoryQuestion;
}


/*
   5. MENAMPILKAN PERTANYAAN KENANGAN
*/

function showMemoryQuestion() {
    $("loginScreen")?.classList.add("hidden");
    $("setPasswordScreen")?.classList.add("hidden");
    $("app")?.classList.add("hidden");

    const screen = $("memoryQuestionScreen");
    const questionElement = $("memoryQuestion");
    const answerInput = $("memoryAnswer");
    const error = $("memoryQuestionError");

    if (!screen || !questionElement) {
        showApp();
        return;
    }

    const question = chooseRandomMemoryQuestion();

    if (!question) {
        showApp();
        return;
    }

    questionElement.textContent = question.question;

    if (answerInput) {
        answerInput.value = "";
        setTimeout(() => answerInput.focus(), 50);
    }

    if (error) {
        error.textContent = "";
    }

    screen.classList.remove("hidden");
}


/*
   6. MENAMPILKAN HALAMAN LOGIN
*/

function showLogin() {
    $("loginScreen")?.classList.remove("hidden");
    $("setPasswordScreen")?.classList.add("hidden");
    $("memoryQuestionScreen")?.classList.add("hidden");
    $("app")?.classList.add("hidden");
}


/*
   7. MENAMPILKAN APLIKASI UTAMA
*/

function showApp() {
    $("loginScreen")?.classList.add("hidden");
    $("setPasswordScreen")?.classList.add("hidden");
    $("memoryQuestionScreen")?.classList.add("hidden");
    $("app")?.classList.remove("hidden");

    loadPoems();
    loadMedia();
    loadCalendarEvents();
}


/*
   8. FORM LOGIN SUPABASE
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
   9. FORM PERTANYAAN KENANGAN
*/

if ($("memoryQuestionForm")) {
    $("memoryQuestionForm").addEventListener(
        "submit",
        async function (event) {
            event.preventDefault();

            if (!selectedMemoryQuestion) return;

            const input = $("memoryAnswer");
            const answer = normalizeAnswer(input?.value);

            const valid = selectedMemoryQuestion.answers.some(
                correctAnswer =>
                    normalizeAnswer(correctAnswer) === answer
            );

            if (valid) {

                if ($("memoryQuestionError")) {
                    $("memoryQuestionError").textContent = "";
                }

                // Ambil identitas akun yang sedang login.
                try {
                    const userId = await getNotificationUserId();

                    const DINI_USER_ID =
                        "ecf22194-8a08-491a-af94-1e3b85e0058f";

                    // Hanya Dini yang mengirim notifikasi.
                    if (userId === DINI_USER_ID) {

                        const result =
                            await sendRuangKenanganNotification(
                                "Ruang Kenangan",
                                "Dini baru saja masuk ke Ruang Kenangan."
                            );

                        console.log(
                            "Hasil pengiriman notifikasi:",
                            result
                        );
                    }

                } catch (error) {

                    console.error(
                        "Pengiriman notifikasi gagal:",
                        error
                    );
                }

                // Masuk ke aplikasi.
                showApp();

            } else {

                if ($("memoryQuestionError")) {
                    $("memoryQuestionError").textContent =
                        "Jawabannya belum tepat. Coba ingat lagi 🤍";
                }

                input?.select();
            }
        }
    );
}



/*
   10. TOMBOL GANTI PERTANYAAN
*/

if ($("changeQuestionBtn")) {
    $("changeQuestionBtn").style.display = "none";
}


/*
   11. TOMBOL LOGOUT
*/

if ($("logoutBtn")) {
    $("logoutBtn").addEventListener(
        "click",
        logoutFromSupabase
    );
}
