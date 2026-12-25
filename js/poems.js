
/*

 RUANG KENANGAN — POEMS.JS
 FITUR SAJAK ONLINE

*/

/* 
   1. DATA SAJAK
 */

let poems = [];


/* 
   2. MEMUAT SAJAK DARI SUPABASE
 */

async function loadPoems() {
    const list = $("poemList");

    if (list) {
        list.innerHTML = `
            <div class="empty-state">
                Memuat sajak...
            </div>
        `;
    }

    try {
        const data = await supabaseRequest(
            `/rest/v1/${SUPABASE_POEMS_TABLE}` +
            `?select=id,date,title,body,created_at,updated_at` +
            `&order=date.desc,created_at.desc`
        );

        poems = Array.isArray(data) ? data : [];

        renderPoems();

    } catch (error) {
        console.error("Gagal memuat sajak:", error);

        if (list) {
            list.innerHTML = `
                <div class="empty-state">
                    Gagal memuat tulisan online.

                    <br><br>

                    <small>${esc(error.message)}</small>

                    <br><br>

                    <button
                        type="button"
                        class="btn"
                        id="retryPoemsBtn"
                    >
                        Coba Lagi
                    </button>
                </div>
            `;

            $("retryPoemsBtn")?.addEventListener(
                "click",
                loadPoems
            );
        }
    }
}


/* 
   3. MENAMPILKAN DAFTAR SAJAK
 */

function renderPoems() {
    const list = $("poemList");

    if (!list) return;

    if (!poems.length) {
        list.innerHTML = `
            <div class="empty-state">
                Belum ada sajak. Tulis sajak pertamamu di sini.
            </div>
        `;

        return;
    }

    const sorted = [...poems].sort((a, b) => {
        const dateCompare = String(b.date || "")
            .localeCompare(String(a.date || ""));

        if (dateCompare !== 0) {
            return dateCompare;
        }

        return String(b.created_at || "")
            .localeCompare(String(a.created_at || ""));
    });

    list.innerHTML = sorted.map(item => `
        <article class="poem-card">

            <div class="poem-date">
                ${esc(fmt(item.date))}
            </div>

            <h3>
                ${esc(item.title || "Tanpa judul")}
            </h3>

            <div class="poem-body">
                ${esc(item.body || "").replace(/\n/g, "<br>")}
            </div>

            <div class="card-actions">

                <button
                    type="button"
                    class="btn edit-poem"
                    data-id="${esc(item.id)}"
                >
                    Edit
                </button>

                <button
                    type="button"
                    class="btn danger delete-poem"
                    data-id="${esc(item.id)}"
                >
                    Hapus
                </button>

            </div>

        </article>
    `).join("");

    list.querySelectorAll(".edit-poem").forEach(button => {
        button.addEventListener("click", function () {
            openPoemModal(this.dataset.id);
        });
    });

    list.querySelectorAll(".delete-poem").forEach(button => {
        button.addEventListener("click", function () {
            deletePoem(this.dataset.id);
        });
    });
}


/* 
   4. MEMBUKA FORM SAJAK
 */

function openPoemModal(id = null) {
    const modal = $("poemModal");
    const form = $("poemForm");

    if (!modal || !form) return;

    const item = id
        ? poems.find(poem => String(poem.id) === String(id))
        : null;

    if (id && !item) {
        alert(
            "Tulisan tidak ditemukan. Muat ulang daftar sajak."
        );

        return;
    }

    if ($("poemModalTitle")) {
        $("poemModalTitle").textContent = item
            ? "Edit Sajak"
            : "Tambah Sajak";
    }

    if ($("poemId")) {
        $("poemId").value = item?.id || "";
    }

    if ($("poemDate")) {
        $("poemDate").value = item?.date || today();
    }

    if ($("poemTitle")) {
        $("poemTitle").value = item?.title || "";
    }

    if ($("poemBody")) {
        $("poemBody").value = item?.body || "";
    }

    modal.classList.remove("hidden");
}


/* 
   5. MENUTUP FORM SAJAK
 */

function closePoemModal() {
    $("poemModal")?.classList.add("hidden");
}


/* 
   6. TOMBOL TAMBAH SAJAK
 */

if ($("addPoemBtn")) {
    $("addPoemBtn").addEventListener("click", function () {
        openPoemModal();
    });
}


/* 
   7. MENYIMPAN DAN MENGEDIT SAJAK
 */

if ($("poemForm")) {
    $("poemForm").addEventListener("submit", async function (event) {
        event.preventDefault();

        const id = $("poemId")?.value || "";

        const date = $("poemDate")?.value || today();

        const title = $("poemTitle")?.value.trim() || "";

        const body = $("poemBody")?.value.trim() || "";

        if (!title && !body) {
            alert("Isi judul atau isi sajak terlebih dahulu.");

            return;
        }

        const submitButton = $("poemForm").querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
        }

        try {
            const record = {
                date,
                title,
                body,
                updated_at: new Date().toISOString()
            };

            if (id) {
                // Memperbarui sajak yang sudah ada

                await supabaseRequest(
                    `/rest/v1/${SUPABASE_POEMS_TABLE}?id=eq.${encodeURIComponent(id)}`,
                    {
                        method: "PATCH",

                        headers: {
                            Prefer: "return=minimal"
                        },

                        body: JSON.stringify(record)
                    }
                );

            } else {
                // Menambahkan sajak baru

                await supabaseRequest(
                    `/rest/v1/${SUPABASE_POEMS_TABLE}`,
                    {
                        method: "POST",

                        headers: {
                            Prefer: "return=minimal"
                        },

                        body: JSON.stringify({
                            ...record,
                            created_at: new Date().toISOString()
                        })
                    }
                );
            }

            closePoemModal();

            await loadPoems();

            alert(
                id
                    ? "Tulisan berhasil diperbarui secara online."
                    : "Tulisan berhasil disimpan secara online."
            );

        } catch (error) {
            console.error("Gagal menyimpan sajak:", error);

            alert(
                "Tulisan gagal disimpan.\n\n" + error.message
            );

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    });
}


/* 
   8. MENGHAPUS SAJAK
 */

async function deletePoem(id) {
    const item = poems.find(
        poem => String(poem.id) === String(id)
    );

    if (!item) return;

    if (!confirm(`Hapus sajak "${item.title || "Tanpa judul"}"?`)) {
        return;
    }

    try {
        await supabaseRequest(
            `/rest/v1/${SUPABASE_POEMS_TABLE}?id=eq.${encodeURIComponent(id)}`,
            {
                method: "DELETE",

                headers: {
                    Prefer: "return=minimal"
                }
            }
        );

        await loadPoems();

        alert("Tulisan berhasil dihapus dari database online.");

    } catch (error) {
        console.error("Gagal menghapus sajak:", error);

        alert(
            "Tulisan gagal dihapus.\n\n" + error.message
        );
    }
}
