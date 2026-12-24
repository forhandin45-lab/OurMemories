
/*

 RUANG KENANGAN — MEDIA.JS
 GALERI FOTO & VIDEO ONLINE
 SUPABASE STORAGE

*/


/* 
   1. DATA GALERI
 */

let media = [];

let mediaSortOrder = "newest";

let pendingMediaFiles = [];


/* 
   2. HELPER STORAGE SUPABASE
 */

async function supabaseAuthorizedFetch(
    url,
    options = {},
    retry = true
) {
    const token = getAccessToken();

    if (!token) {
        throw new Error(
            "Sesi login tidak ditemukan. Silakan masuk kembali."
        );
    }

    const headers = {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
    };

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (response.status === 401 && retry) {
        await refreshAuthSession();

        return supabaseAuthorizedFetch(
            url,
            options,
            false
        );
    }

    return response;
}


/* 
   3. MEMUAT FOTO / VIDEO DARI SUPABASE
 */

async function loadMedia() {
    const list = $("mediaList");

    if (list) {
        list.innerHTML = `
            <div class="empty-state">
                Memuat kenangan...
            </div>
        `;
    }

    try {
        const data = await supabaseRequest(
            `/rest/v1/${SUPABASE_TABLE}` +
            `?select=id,title,caption,taken_at,media_type,file_path,created_at` +
            `&order=created_at.desc`
        );

        media = Array.isArray(data) ? data : [];

        renderMedia();

    } catch (error) {
        console.error("Gagal mengambil media:", error);

        if (list) {
            list.innerHTML = `
                <div class="empty-state">
                    Gagal memuat foto/video.

                    <br><br>

                    <small>${esc(error.message)}</small>

                    <br><br>

                    <button
                        type="button"
                        class="btn"
                        id="retryMediaBtn"
                    >
                        Coba Lagi
                    </button>
                </div>
            `;

            $("retryMediaBtn")?.addEventListener(
                "click",
                loadMedia
            );
        }
    }
}


/* 
   4. MEMBUAT URL MEDIA
 */

function getMediaUrl(filePath) {
    if (!filePath) return "";

    return (
        `${SUPABASE_URL}/storage/v1/object/public/` +
        `${SUPABASE_BUCKET}/` +
        String(filePath)
            .split("/")
            .map(encodeURIComponent)
            .join("/")
    );
}


/* 
   5. MENGATUR TANGGAL URUTAN MEDIA
 */

function getMediaSortDate(item) {
    const value = item.taken_at || item.created_at || "";

    const timestamp = new Date(value).getTime();

    return Number.isNaN(timestamp) ? 0 : timestamp;
}


function getSortedMedia() {
    const result = [...media];

    result.sort((a, b) => {
        const difference =
            getMediaSortDate(a) - getMediaSortDate(b);

        if (difference === 0) {
            return String(a.created_at || "")
                .localeCompare(String(b.created_at || ""));
        }

        return mediaSortOrder === "oldest"
            ? difference
            : -difference;
    });

    return result;
}


/* 
   6. KONTROL URUTAN GALERI
 */

function ensureMediaSortControl() {
    const list = $("mediaList");

    if (!list) return;

    let controls = $("mediaSortControls");

    if (!controls) {
        controls = document.createElement("div");

        controls.id = "mediaSortControls";

        Object.assign(controls.style, {
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            flexWrap: "wrap",
            gap: "10px",
            margin: "12px 0 18px"
        });

        controls.innerHTML = `
            <label
                for="mediaSortOrder"
                style="font-size:14px"
            >
                Urutkan kenangan:
            </label>

            <select
                id="mediaSortOrder"
                style="
                    padding:10px 12px;
                    border:1px solid #d8c9bd;
                    border-radius:10px;
                    background:#fff;
                    color:#3e3531;
                    max-width:100%;
                "
            >
                <option value="newest">
                    Paling baru
                </option>

                <option value="oldest">
                    Paling lama
                </option>
            </select>
        `;

        list.parentNode?.insertBefore(controls, list);

        $("mediaSortOrder").addEventListener(
            "change",
            function () {
                mediaSortOrder =
                    this.value === "oldest"
                        ? "oldest"
                        : "newest";

                renderMedia();
            }
        );
    }

    const select = $("mediaSortOrder");

    if (select) {
        select.value = mediaSortOrder;
    }
}


/* 
   7. MENAMPILKAN GALERI
 */

function renderMedia() {
    const list = $("mediaList");

    if (!list) return;

    ensureMediaSortControl();

    if (!media.length) {
        list.innerHTML = `
            <div class="empty-state">
                Belum ada foto atau video.
            </div>
        `;

        return;
    }

    const sorted = getSortedMedia();

    list.innerHTML = sorted.map(item => {
        const url = getMediaUrl(item.file_path);

        const isVideo = String(item.media_type || "")
            .toLowerCase()
            .startsWith("video");

        return `
            <article class="media-card">

                <div class="media-preview">
                    ${
                        isVideo
                            ? `
                                <video
                                    class="media-video"
                                    src="${esc(url)}"
                                    controls
                                    preload="metadata"
                                    playsinline
                                ></video>
                            `
                            : `
                                <img
                                    class="media-image"
                                    src="${esc(url)}"
                                    alt="${esc(item.title || "Kenangan")}"
                                    data-id="${esc(item.id)}"
                                    loading="lazy"
                                    title="Klik untuk melihat foto lebih besar"
                                    style="cursor:zoom-in"
                                >
                            `
                    }
                </div>

                <div class="media-info">

                    <h3>
                        ${esc(item.title || "Kenangan")}
                    </h3>

                    ${
                        item.caption
                            ? `<p>${esc(item.caption)}</p>`
                            : ""
                    }

                    ${
                        item.taken_at
                            ? `
                                <small class="media-date">
                                    ${esc(fmtDateTime(item.taken_at))}
                                </small>
                            `
                            : `
                                <small class="media-date">
                                    Waktu belum diatur
                                </small>
                            `
                    }

                    <div class="card-actions">

                        <button
                            type="button"
                            class="btn edit-media"
                            data-id="${esc(item.id)}"
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            class="btn danger delete-media"
                            data-id="${esc(item.id)}"
                        >
                            Hapus
                        </button>

                    </div>

                </div>

            </article>
        `;
    }).join("");

    list.querySelectorAll(".media-image").forEach(img => {
        img.addEventListener("click", function () {
            openMediaPreview(this.dataset.id);
        });
    });

    list.querySelectorAll(".edit-media").forEach(button => {
        button.addEventListener("click", function () {
            openMediaEditModal(this.dataset.id);
        });
    });

    list.querySelectorAll(".delete-media").forEach(button => {
        button.addEventListener("click", function () {
            deleteMedia(this.dataset.id);
        });
    });
}


/* 
   8. MODAL EDIT MEDIA
 */

function ensureMediaEditModal() {
    let modal = $("mediaEditModal");

    if (modal) return modal;

    modal = document.createElement("div");

    modal.id = "mediaEditModal";
    modal.className = "modal hidden";

    Object.assign(modal.style, {
        position: "fixed",
        inset: "0",
        zIndex: "999990",
        background: "rgba(0,0,0,.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "18px",
        overflowY: "auto"
    });

    modal.innerHTML = `
        <div
            class="modal-content"
            style="
                width:100%;
                max-width:480px;
                max-height:90vh;
                overflow-y:auto;
                box-sizing:border-box;
                background:#fffaf6;
                color:#3e3531;
                border-radius:16px;
                padding:22px;
                box-shadow:0 12px 40px rgba(0,0,0,.2);
            "
        >

            <div style="
                display:flex;
                align-items:center;
                justify-content:space-between;
                gap:12px;
                margin-bottom:16px;
            ">

                <h2 style="margin:0;font-size:21px">
                    Edit Kenangan
                </h2>

                <button
                    type="button"
                    id="closeMediaEditModal"
                    aria-label="Tutup"
                    style="
                        border:0;
                        background:transparent;
                        font-size:28px;
                        cursor:pointer;
                    "
                >
                    &times;
                </button>

            </div>

            <form id="mediaEditForm">

                <input
                    type="hidden"
                    id="editMediaId"
                >

                <label
                    for="editMediaTitle"
                    style="display:block;margin:0 0 6px"
                >
                    Judul kenangan
                </label>

                <input
                    type="text"
                    id="editMediaTitle"
                    maxlength="200"
                    required
                    placeholder="Contoh: Hari pertama bertemu"
                    style="
                        width:100%;
                        box-sizing:border-box;
                        padding:12px;
                        border:1px solid #d8c9bd;
                        border-radius:9px;
                        margin-bottom:16px;
                    "
                >

                <label
                    for="editMediaTakenAt"
                    style="display:block;margin:0 0 6px"
                >
                    Tanggal dan jam kenangan
                </label>

                <input
                    type="datetime-local"
                    id="editMediaTakenAt"
                    required
                    style="
                        width:100%;
                        box-sizing:border-box;
                        padding:12px;
                        border:1px solid #d8c9bd;
                        border-radius:9px;
                        margin-bottom:10px;
                    "
                >

                <p style="
                    font-size:12px;
                    line-height:1.5;
                    color:#77685e;
                    margin:0 0 18px;
                ">
                    Tanggal dan jam ini digunakan untuk menampilkan
                    serta mengurutkan kenangan.
                </p>

                <div style="
                    display:flex;
                    justify-content:flex-end;
                    flex-wrap:wrap;
                    gap:10px;
                ">

                    <button
                        type="button"
                        class="btn"
                        id="cancelMediaEdit"
                    >
                        Batal
                    </button>

                    <button
                        type="submit"
                        class="btn"
                        id="saveMediaEdit"
                    >
                        Simpan Perubahan
                    </button>

                </div>

            </form>

        </div>
    `;

    document.body.appendChild(modal);

    $("closeMediaEditModal").addEventListener(
        "click",
        closeMediaEditModal
    );

    $("cancelMediaEdit").addEventListener(
        "click",
        closeMediaEditModal
    );

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closeMediaEditModal();
        }
    });

    $("mediaEditForm").addEventListener(
        "submit",
        saveMediaEdit
    );

    return modal;
}


function openMediaEditModal(id) {
    const item = media.find(
        entry => String(entry.id) === String(id)
    );

    if (!item) {
        alert(
            "Kenangan tidak ditemukan. Muat ulang galeri."
        );

        return;
    }

    const modal = ensureMediaEditModal();

    $("editMediaId").value = item.id;

    $("editMediaTitle").value = item.title || "";

    $("editMediaTakenAt").value =
        toDateTimeLocal(item.taken_at || item.created_at) ||
        nowDateTimeLocal();

    modal.classList.remove("hidden");
}


function closeMediaEditModal() {
    $("mediaEditModal")?.classList.add("hidden");
}


async function saveMediaEdit(event) {
    event.preventDefault();

    const id = $("editMediaId")?.value || "";

    const title =
        $("editMediaTitle")?.value.trim() || "";

    const dateTime =
        $("editMediaTakenAt")?.value || "";

    if (!id) {
        alert("ID kenangan tidak ditemukan.");
        return;
    }

    if (!title) {
        alert("Judul kenangan harus diisi.");
        return;
    }

    if (!dateTime) {
        alert("Tanggal dan jam harus diisi.");
        return;
    }

    const date = new Date(dateTime);

    if (Number.isNaN(date.getTime())) {
        alert("Tanggal atau jam tidak valid.");
        return;
    }

    const button = $("saveMediaEdit");

    if (button) {
        button.disabled = true;
        button.textContent = "Menyimpan...";
    }

    try {
        const record = {
            title,
            taken_at: date.toISOString()
        };

        await supabaseRequest(
            `/rest/v1/${SUPABASE_TABLE}` +
            `?id=eq.${encodeURIComponent(id)}`,
            {
                method: "PATCH",

                headers: {
                    Prefer: "return=minimal"
                },

                body: JSON.stringify(record)
            }
        );

        closeMediaEditModal();

        await loadMedia();

        alert(
            "Judul, tanggal, dan jam kenangan berhasil diperbarui."
        );

    } catch (error) {
        console.error("Gagal mengedit kenangan:", error);

        alert(
            "Perubahan kenangan gagal disimpan.\n\n" +
            error.message
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Simpan Perubahan";
        }
    }
}


/* 
   9. MODAL UPLOAD FOTO / VIDEO
 */

function ensureMediaUploadModal() {
    let modal = $("mediaUploadModal");

    if (modal) return modal;

    modal = document.createElement("div");

    modal.id = "mediaUploadModal";
    modal.className = "modal hidden";

    Object.assign(modal.style, {
        position: "fixed",
        inset: "0",
        zIndex: "999980",
        background: "rgba(0,0,0,.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "18px",
        overflowY: "auto"
    });

    modal.innerHTML = `
        <div
            style="
                width:100%;
                max-width:650px;
                max-height:90vh;
                overflow-y:auto;
                box-sizing:border-box;
                background:#fffaf6;
                color:#3e3531;
                border-radius:16px;
                padding:22px;
                box-shadow:0 12px 40px rgba(0,0,0,.2);
            "
        >

            <div style="
                display:flex;
                align-items:center;
                justify-content:space-between;
                gap:12px;
                margin-bottom:8px;
            ">

                <h2 style="margin:0;font-size:21px">
                    Atur Kenangan Sebelum Upload
                </h2>

                <button
                    type="button"
                    id="closeMediaUploadModal"
                    aria-label="Tutup"
                    style="
                        border:0;
                        background:transparent;
                        font-size:28px;
                        cursor:pointer;
                    "
                >
                    &times;
                </button>

            </div>

            <p style="
                font-size:13px;
                color:#77685e;
                line-height:1.6;
                margin:0 0 18px;
            ">
                Atur judul serta tanggal dan jam untuk setiap file.
                Informasi ini dapat diedit kembali setelah upload.
            </p>

            <form id="mediaUploadForm">

                <div id="pendingMediaFields"></div>

                <div style="
                    display:flex;
                    justify-content:flex-end;
                    flex-wrap:wrap;
                    gap:10px;
                    margin-top:20px;
                ">

                    <button
                        type="button"
                        class="btn"
                        id="cancelMediaUpload"
                    >
                        Batal
                    </button>

                    <button
                        type="submit"
                        class="btn"
                        id="submitMediaUpload"
                    >
                        Upload Semua
                    </button>

                </div>

            </form>

        </div>
    `;

    document.body.appendChild(modal);

    $("closeMediaUploadModal").addEventListener(
        "click",
        closeMediaUploadModal
    );

    $("cancelMediaUpload").addEventListener(
        "click",
        closeMediaUploadModal
    );

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closeMediaUploadModal();
        }
    });

    $("mediaUploadForm").addEventListener(
        "submit",
        submitPendingMediaUpload
    );

    return modal;
}


function openMediaUploadModal(files) {
    pendingMediaFiles = Array.from(files || []);

    if (!pendingMediaFiles.length) return;

    const modal = ensureMediaUploadModal();

    const container = $("pendingMediaFields");

    if (!container) return;

    container.innerHTML = pendingMediaFiles.map(
        (file, index) => {
            const defaultTitle = safeFileTitle(file.name);

            const defaultDate = nowDateTimeLocal();

            const isVideo = file.type.startsWith("video/");

            return `
                <section style="
                    border:1px solid #e5d8ce;
                    border-radius:12px;
                    padding:14px;
                    margin-bottom:14px;
                    background:#fff;
                ">

                    <div style="
                        font-size:12px;
                        color:#77685e;
                        overflow-wrap:anywhere;
                        margin-bottom:12px;
                    ">
                        ${isVideo ? "VIDEO" : "FOTO"}:
                        ${esc(file.name)}
                    </div>

                    <label
                        for="uploadTitle${index}"
                        style="display:block;margin-bottom:6px"
                    >
                        Judul kenangan
                    </label>

                    <input
                        type="text"
                        id="uploadTitle${index}"
                        name="uploadTitle${index}"
                        value="${esc(defaultTitle)}"
                        maxlength="200"
                        required
                        style="
                            width:100%;
                            box-sizing:border-box;
                            padding:11px;
                            border:1px solid #d8c9bd;
                            border-radius:9px;
                            margin-bottom:14px;
                        "
                    >

                    <label
                        for="uploadTakenAt${index}"
                        style="display:block;margin-bottom:6px"
                    >
                        Tanggal dan jam kenangan
                    </label>

                    <input
                        type="datetime-local"
                        id="uploadTakenAt${index}"
                        name="uploadTakenAt${index}"
                        value="${defaultDate}"
                        required
                        style="
                            width:100%;
                            box-sizing:border-box;
                            padding:11px;
                            border:1px solid #d8c9bd;
                            border-radius:9px;
                        "
                    >

                </section>
            `;
        }
    ).join("");

    modal.classList.remove("hidden");
}


function closeMediaUploadModal() {
    $("mediaUploadModal")?.classList.add("hidden");
}


/* 
   10. PROSES FORM UPLOAD
 */

async function submitPendingMediaUpload(event) {
    event.preventDefault();

    if (!pendingMediaFiles.length) {
        closeMediaUploadModal();
        return;
    }

    const uploadEntries = [];

    for (
        let index = 0;
        index < pendingMediaFiles.length;
        index++
    ) {
        const file = pendingMediaFiles[index];

        const title =
            $(`uploadTitle${index}`)?.value.trim() || "";

        const dateTime =
            $(`uploadTakenAt${index}`)?.value || "";

        if (!title) {
            alert(
                `Judul file "${file.name}" harus diisi.`
            );

            $(`uploadTitle${index}`)?.focus();

            return;
        }

        if (
            !dateTime ||
            Number.isNaN(new Date(dateTime).getTime())
        ) {
            alert(
                `Tanggal dan jam file "${file.name}" tidak valid.`
            );

            $(`uploadTakenAt${index}`)?.focus();

            return;
        }

        uploadEntries.push({
            file,
            title,
            takenAt: new Date(dateTime).toISOString()
        });
    }

    const button = $("submitMediaUpload");

    if (button) {
        button.disabled = true;
        button.textContent = "Mengunggah...";
    }

    const cancelButton = $("cancelMediaUpload");

    const closeButton = $("closeMediaUploadModal");

    if (cancelButton) {
        cancelButton.disabled = true;
    }

    if (closeButton) {
        closeButton.disabled = true;
    }

    try {
        await uploadMediaEntries(uploadEntries);

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Upload Semua";
        }

        if (cancelButton) {
            cancelButton.disabled = false;
        }

        if (closeButton) {
            closeButton.disabled = false;
        }
    }
}


/* 
   11. INPUT FILE MEDIA
 */

if ($("mediaInput")) {
    $("mediaInput").addEventListener(
        "change",
        function () {
            const files = Array.from(this.files || []);

            if (files.length) {
                openMediaUploadModal(files);
            }

            // Memungkinkan memilih file yang sama lagi.
            this.value = "";
        }
    );
}


/* 
   12. UPLOAD KE SUPABASE STORAGE
 */

async function uploadMediaEntries(entries) {
    const errors = [];

    let successCount = 0;

    for (const entry of entries) {
        const file = entry.file;

        const isImage = file.type.startsWith("image/");

        const isVideo = file.type.startsWith("video/");

        if (!isImage && !isVideo) {
            errors.push(
                `${file.name}: format file tidak dikenali browser.`
            );

            continue;
        }

        const originalName = file.name || "media";

        const lastDot = originalName.lastIndexOf(".");

        const extension = lastDot > 0
            ? originalName.substring(lastDot).toLowerCase()
            : "";

        const baseName = lastDot > 0
            ? originalName.substring(0, lastDot)
            : originalName;

        const safeBaseName = baseName
            .replace(/\s+/g, "-")
            .replace(/[^a-zA-Z0-9_-]/g, "")
            .slice(0, 80);

        const fileName =
            `${Date.now()}-${Math.random().toString(36).slice(2)}-` +
            `${safeBaseName || "media"}${extension}`;

        const filePath = fileName;

        try {
            const uploadUrl =
                `${SUPABASE_URL}/storage/v1/object/` +
                `${SUPABASE_BUCKET}/` +
                encodeURIComponent(filePath);

            const uploadResponse = await supabaseAuthorizedFetch(
                uploadUrl,
                {
                    method: "POST",

                    headers: {
                        "x-upsert": "false",

                        "Content-Type":
                            file.type || "application/octet-stream"
                    },

                    body: file
                }
            );

            let uploadData = null;

            try {
                uploadData = await uploadResponse.json();

            } catch {
                uploadData = null;
            }

            if (!uploadResponse.ok) {
                throw new Error(
                    uploadData?.message ||
                    uploadData?.error ||
                    `Upload gagal (${uploadResponse.status})`
                );
            }

            const record = {
                title: entry.title,
                caption: "",
                taken_at: entry.takenAt,
                media_type: isVideo ? "video" : "image",
                file_path: filePath
            };

            try {
                await supabaseRequest(
                    `/rest/v1/${SUPABASE_TABLE}`,
                    {
                        method: "POST",

                        headers: {
                            Prefer: "return=minimal"
                        },

                        body: JSON.stringify(record)
                    }
                );

            } catch (databaseError) {
                // Hapus file jika penyimpanan database gagal.

                try {
                    await supabaseAuthorizedFetch(
                        `${SUPABASE_URL}/storage/v1/object/` +
                        `${SUPABASE_BUCKET}/` +
                        encodeURIComponent(filePath),
                        {
                            method: "DELETE"
                        }
                    );

                } catch (cleanupError) {
                    console.error(
                        "Pembersihan file gagal:",
                        cleanupError
                    );
                }

                throw databaseError;
            }

            successCount++;

        } catch (error) {
            console.error(
                `Gagal mengunggah ${file.name}:`,
                error
            );

            errors.push(
                `${file.name}: ${error.message}`
            );
        }
    }

    pendingMediaFiles = [];

    closeMediaUploadModal();

    await loadMedia();

    if (successCount > 0) {
        alert(
            `${successCount} file berhasil diunggah.`
        );
    }

    if (errors.length) {
        alert(
            "Beberapa file tidak berhasil diproses:\n\n" +
            errors.join("\n")
        );
    }

    if (successCount === 0 && errors.length === 0) {
        alert(
            "Tidak ada file yang berhasil diunggah."
        );
    }
}


/* 
   13. PREVIEW FOTO UKURAN BESAR
 */

function openMediaPreview(id) {
    const item = media.find(
        entry => String(entry.id) === String(id)
    );

    if (!item) {
        alert(
            "Media tidak ditemukan. Silakan muat ulang halaman."
        );

        return;
    }

    const isVideo = String(item.media_type || "")
        .toLowerCase()
        .startsWith("video");

    if (isVideo) return;

    const url = getMediaUrl(item.file_path);

    if (!url) {
        alert("Alamat file media tidak ditemukan.");
        return;
    }

    $("mediaPreviewModal")?.remove();

    const modal = document.createElement("div");

    modal.id = "mediaPreviewModal";

    Object.assign(modal.style, {
        position: "fixed",
        inset: "0",
        zIndex: "999999",
        background: "rgba(0, 0, 0, 0.92)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        boxSizing: "border-box",
        cursor: "zoom-out"
    });

    modal.innerHTML = `
        <button
            type="button"
            id="closeMediaPreview"
            aria-label="Tutup preview"
            style="
                position:absolute;
                top:16px;
                right:20px;
                width:46px;
                height:46px;
                border:0;
                border-radius:50%;
                background:#fff;
                color:#333;
                font-size:30px;
                line-height:1;
                cursor:pointer;
                z-index:2;
            "
        >
            &times;
        </button>

        <div style="
            width:100%;
            max-width:1100px;
            text-align:center;
            cursor:default;
        ">

            <img
                src="${esc(url)}"
                alt="${esc(item.title || "Kenangan")}"
                style="
                    display:block;
                    max-width:100%;
                    max-height:75vh;
                    object-fit:contain;
                    margin:auto;
                    border-radius:12px;
                "
            >

            <h3 style="
                color:#fff;
                margin:16px 0 6px;
                font-size:20px;
                overflow-wrap:anywhere;
            ">
                ${esc(item.title || "Kenangan")}
            </h3>

            ${
                item.caption
                    ? `<p style="
                        color:#eee;
                        margin:0;
                        overflow-wrap:anywhere;
                    ">${esc(item.caption)}</p>`
                    : ""
            }

            ${
                item.taken_at
                    ? `<p style="color:#ccc;font-size:13px">
                        ${esc(fmtDateTime(item.taken_at))}
                    </p>`
                    : ""
            }

        </div>
    `;

    document.body.appendChild(modal);

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function closePreview() {
        modal.remove();

        document.body.style.overflow = previousOverflow;

        document.removeEventListener(
            "keydown",
            handlePreviewKey
        );
    }

    function handlePreviewKey(event) {
        if (event.key === "Escape") {
            closePreview();
        }
    }

    modal.querySelector("#closeMediaPreview")
        .addEventListener("click", closePreview);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closePreview();
        }
    });

    document.addEventListener(
        "keydown",
        handlePreviewKey
    );
}


/* 
   14. HAPUS FOTO / VIDEO
 */

async function deleteMedia(id) {
    const item = media.find(
        mediaItem => String(mediaItem.id) === String(id)
    );

    if (!item) return;

    const ok = confirm(
        `Hapus "${item.title || "Kenangan"}"?\n\n` +
        "File juga akan dihapus dari Storage."
    );

    if (!ok) return;

    try {
        const response = await supabaseAuthorizedFetch(
            `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}`,
            {
                method: "DELETE",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    prefixes: [item.file_path]
                })
            }
        );

        if (!response.ok) {
            const details = await response.text();

            throw new Error(
                `File gagal dihapus dari Storage: ` +
                `${details || response.status}`
            );
        }

        await supabaseRequest(
            `/rest/v1/${SUPABASE_TABLE}` +
            `?id=eq.${encodeURIComponent(id)}`,
            {
                method: "DELETE",

                headers: {
                    Prefer: "return=minimal"
                }
            }
        );

        await loadMedia();

        alert("Kenangan berhasil dihapus.");

    } catch (error) {
        console.error("Gagal menghapus media:", error);

        alert(
            "Gagal menghapus kenangan.\n\n" +
            error.message
        );
    }
}


/* 
   SELESAI — MEDIA.JS
 */
