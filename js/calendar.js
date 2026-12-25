
/*

 RUANG KENANGAN — CALENDAR.JS
 SUPABASE VERSION

*/

/* 
   1. DATA KALENDER
 */

let events = [];
let currentCalendarDate = new Date();

const EVENT_TYPES = {
    haid: "Haid",
    ketemu: "Pertemuan",
    ulangtahun: "Ulang Tahun",
    anniversary: "Anniversary",
    penting: "Penting",
    lainnya: "Lainnya"
};

function getEventTypeName(type) {
    return EVENT_TYPES[type] || "Lainnya";
}


/* 
   2. MEMUAT JADWAL DARI SUPABASE
 */

async function loadCalendarEvents() {
    const list = $("eventList");

    if (list) {
        list.innerHTML = `
            <div class="empty-state">Memuat jadwal...</div>
        `;
    }

    try {
        const data = await supabaseRequest(
            `/rest/v1/${SUPABASE_CALENDAR_TABLE}` +
            `?select=id,date,type,title,note,created_at` +
            `&order=date.asc,created_at.asc`
        );

        events = Array.isArray(data) ? data : [];

        renderCalendar();

    } catch (error) {
        console.error("Gagal memuat kalender:", error);

        events = [];
        renderCalendar();

        if (list) {
            list.innerHTML = `
                <div class="empty-state">
                    Gagal memuat kalender.
                    <br><br>
                    <small>${esc(error.message)}</small>
                    <br><br>
                    <button
                        type="button"
                        class="btn"
                        id="retryCalendarBtn"
                    >
                        Coba Lagi
                    </button>
                </div>
            `;

            $("retryCalendarBtn")?.addEventListener(
                "click",
                loadCalendarEvents
            );
        }
    }
}


/* 
   3. MENAMPILKAN KALENDER
 */

function renderCalendar() {
    const grid = $("calendarGrid");
    const title = $("monthTitle");

    if (!grid || !title) return;

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    title.textContent = currentCalendarDate.toLocaleDateString(
        "id-ID",
        {
            month: "long",
            year: "numeric"
        }
    );

    const startDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    let html = "";

    // Kotak kosong sebelum tanggal pertama.
    for (let i = 0; i < startDay; i++) {
        html += `
            <div class="calendar-cell empty"></div>
        `;
    }

    const currentDateString = today();

    for (let day = 1; day <= totalDays; day++) {
        const dateString =
            `${year}-${String(month + 1).padStart(2, "0")}-` +
            `${String(day).padStart(2, "0")}`;

        const dayEvents = events.filter(event =>
            String(event.date).slice(0, 10) === dateString
        );

        const isToday = dateString === currentDateString;

        const eventClasses = dayEvents
            .map(event => EVENT_TYPES[event.type] ? event.type : "lainnya")
            .join(" ");

        html += `
            <div
                class="calendar-cell
                    ${isToday ? "today" : ""}
                    ${dayEvents.length ? "has-event" : ""}
                    ${eventClasses}"
                data-date="${dateString}"
            >
                <div class="calendar-number">${day}</div>

                <div class="calendar-events">
                    ${dayEvents.slice(0, 2).map(event => `
                        <div
                            class="calendar-event"
                            title="${esc(
                                event.title ||
                                getEventTypeName(event.type)
                            )}"
                        >
                            ${esc(
                                event.title ||
                                getEventTypeName(event.type)
                            )}
                        </div>
                    `).join("")}

                    ${
                        dayEvents.length > 2
                            ? `
                                <small>
                                    +${dayEvents.length - 2} lainnya
                                </small>
                            `
                            : ""
                    }
                </div>
            </div>
        `;
    }

    grid.innerHTML = html;

    // Klik tanggal untuk membuka jadwal.
    grid.querySelectorAll(
        ".calendar-cell:not(.empty)"
    ).forEach(cell => {
        cell.addEventListener("click", function () {
            openEventModalForDate(this.dataset.date);
        });
    });

    renderEvents();
}


/* 
   4. MENAMPILKAN DAFTAR EVENT BULANAN
 */

function renderEvents() {
    const list = $("eventList");

    if (!list) return;

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    const monthEvents = events
        .filter(event => {
            if (!event.date) return false;

            const date = new Date(
                String(event.date).slice(0, 10) + "T00:00:00"
            );

            return (
                date.getFullYear() === year &&
                date.getMonth() === month
            );
        })
        .sort((a, b) => {
            const dateCompare = String(a.date)
                .localeCompare(String(b.date));

            if (dateCompare !== 0) return dateCompare;

            return String(a.created_at || "")
                .localeCompare(String(b.created_at || ""));
        });

    if (!monthEvents.length) {
        list.innerHTML = `
            <div class="empty-state">
                Belum ada event bulan ini.
            </div>
        `;
        return;
    }

    list.innerHTML = monthEvents.map(event => `
        <article class="event-card">
            <div class="event-info">
                <div class="event-date">
                    ${esc(fmt(String(event.date).slice(0, 10)))}
                </div>

                <strong>
                    ${esc(
                        event.title ||
                        getEventTypeName(event.type)
                    )}
                </strong>

                <div class="event-type">
                    ${esc(getEventTypeName(event.type))}
                </div>

                ${
                    event.note
                        ? `<p>${esc(event.note)}</p>`
                        : ""
                }
            </div>

            <div class="event-actions">
                <button
                    type="button"
                    class="btn edit-event"
                    data-id="${esc(event.id)}"
                >
                    Edit
                </button>

                <button
                    type="button"
                    class="btn danger delete-event"
                    data-id="${esc(event.id)}"
                >
                    Hapus
                </button>
            </div>
        </article>
    `).join("");

    list.querySelectorAll(".edit-event").forEach(button => {
        button.addEventListener("click", function () {
            openEventModal(this.dataset.id);
        });
    });

    list.querySelectorAll(".delete-event").forEach(button => {
        button.addEventListener("click", function () {
            deleteEvent(this.dataset.id);
        });
    });
}


/* 
   5. NAVIGASI BULAN SEBELUMNYA
 */

if ($("prevMonth")) {
    $("prevMonth").addEventListener("click", function () {
        currentCalendarDate = new Date(
            currentCalendarDate.getFullYear(),
            currentCalendarDate.getMonth() - 1,
            1
        );

        renderCalendar();
    });
}


/* 
   6. NAVIGASI BULAN BERIKUTNYA
 */

if ($("nextMonth")) {
    $("nextMonth").addEventListener("click", function () {
        currentCalendarDate = new Date(
            currentCalendarDate.getFullYear(),
            currentCalendarDate.getMonth() + 1,
            1
        );

        renderCalendar();
    });
}


/* 
   7. MEMBUKA MODAL TAMBAH / EDIT EVENT
 */

function openEventModal(id = null) {
    const modal = $("eventModal");

    if (!modal) return;

    const item = id
        ? events.find(
            event => String(event.id) === String(id)
        )
        : null;

    if (id && !item) {
        alert("Jadwal tidak ditemukan. Muat ulang kalender.");
        return;
    }

    if ($("eventModalTitle")) {
        $("eventModalTitle").textContent =
            item ? "Edit Jadwal" : "Tambah Jadwal";
    }

    if ($("eventId")) {
        $("eventId").value = item?.id || "";
    }

    if ($("eventDate")) {
        $("eventDate").value = item?.date
            ? String(item.date).slice(0, 10)
            : today();
    }

    if ($("eventType")) {
        $("eventType").value = item?.type || "lainnya";
    }

    if ($("eventTitle")) {
        $("eventTitle").value = item?.title || "";
    }

    if ($("eventNote")) {
        $("eventNote").value = item?.note || "";
    }

    modal.classList.remove("hidden");
}


/* 
   8. MEMBUKA MODAL DARI TANGGAL KALENDER
 */

function openEventModalForDate(date) {
    const existing = events.find(event =>
        String(event.date).slice(0, 10) === date
    );

    if (existing) {
        openEventModal(existing.id);
        return;
    }

    if (!$("eventModal")) return;

    if ($("eventModalTitle")) {
        $("eventModalTitle").textContent = "Tambah Jadwal";
    }

    if ($("eventId")) {
        $("eventId").value = "";
    }

    if ($("eventDate")) {
        $("eventDate").value = date;
    }

    if ($("eventType")) {
        $("eventType").value = "lainnya";
    }

    if ($("eventTitle")) {
        $("eventTitle").value = "";
    }

    if ($("eventNote")) {
        $("eventNote").value = "";
    }

    $("eventModal").classList.remove("hidden");
}


/* 
   9. MENUTUP MODAL EVENT
 */

function closeEventModal() {
    $("eventModal")?.classList.add("hidden");
}


/* 
   10. TOMBOL TAMBAH EVENT
 */

if ($("addEventBtn")) {
    $("addEventBtn").addEventListener("click", function () {
        openEventModal();
    });
}


/* 
   11. MENYIMPAN EVENT KE SUPABASE
 */

if ($("eventForm")) {
    $("eventForm").addEventListener(
        "submit",
        async function (event) {
            event.preventDefault();

            const id = $("eventId")?.value || "";
            const date = $("eventDate")?.value || today();
            const type = $("eventType")?.value || "lainnya";
            const title = $("eventTitle")?.value.trim() || "";
            const note = $("eventNote")?.value.trim() || "";

            if (!date) {
                alert("Tanggal harus diisi.");
                return;
            }

            if (!title) {
                alert("Nama / Catatan harus diisi.");
                return;
            }

            const submitButton = $("eventForm").querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Menyimpan...";
            }

            try {
                const record = {
                    date,
                    type,
                    title,
                    note
                };

                if (id) {
                    await supabaseRequest(
                        `/rest/v1/${SUPABASE_CALENDAR_TABLE}` +
                        `?id=eq.${encodeURIComponent(id)}`,
                        {
                            method: "PATCH",
                            headers: {
                                Prefer: "return=minimal"
                            },
                            body: JSON.stringify(record)
                        }
                    );

                } else {
                    await supabaseRequest(
                        `/rest/v1/${SUPABASE_CALENDAR_TABLE}`,
                        {
                            method: "POST",
                            headers: {
                                Prefer: "return=minimal"
                            },
                            body: JSON.stringify(record)
                        }
                    );
                }

                closeEventModal();

                // Pindah ke bulan jadwal yang baru disimpan.
                const savedDate = new Date(date + "T00:00:00");

                currentCalendarDate = new Date(
                    savedDate.getFullYear(),
                    savedDate.getMonth(),
                    1
                );

                await loadCalendarEvents();

                alert(
                    id
                        ? "Jadwal berhasil diperbarui."
                        : "Jadwal berhasil disimpan."
                );

            } catch (error) {
                console.error("Gagal menyimpan jadwal:", error);

                alert(
                    "Gagal menyimpan jadwal.\n\n" +
                    error.message
                );

            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Simpan";
                }
            }
        }
    );
}


/* 
   12. MENGHAPUS EVENT
 */

async function deleteEvent(id) {
    const item = events.find(
        event => String(event.id) === String(id)
    );

    if (!item) return;

    const ok = confirm(
        `Hapus event "${item.title || getEventTypeName(item.type)}"?`
    );

    if (!ok) return;

    try {
        await supabaseRequest(
            `/rest/v1/${SUPABASE_CALENDAR_TABLE}` +
            `?id=eq.${encodeURIComponent(id)}`,
            {
                method: "DELETE",
                headers: {
                    Prefer: "return=minimal"
                }
            }
        );

        await loadCalendarEvents();

        alert("Jadwal berhasil dihapus.");

    } catch (error) {
        console.error("Gagal menghapus jadwal:", error);

        alert(
            "Gagal menghapus jadwal.\n\n" +
            error.message
        );
    }
}
