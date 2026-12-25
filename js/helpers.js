/*

 RUANG KENANGAN
 HELPERS.JS
 FUNGSI BANTUAN UMUM

*/


/* 
   1. MENGAMBIL ELEMENT HTML
 */

const $ = id => document.getElementById(id);


/* 
   2. TANGGAL HARI INI
 */

function today() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


/* 
   3. MEMBUAT ID UNIK
 */

function uid() {
    return (
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 9)
    );
}


/* 
   4. FORMAT TANGGAL
 */

function fmt(date) {
    if (!date) return "";

    return new Date(date + "T00:00:00").toLocaleDateString(
        "id-ID",
        {
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );
}


/* 
   5. FORMAT TANGGAL DAN WAKTU
 */

function fmtDateTime(date) {
    if (!date) return "";

    return new Date(date).toLocaleString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


/* 
   6. FORMAT UNTUK INPUT DATETIME-LOCAL
 */

function toDateTimeLocal(date) {
    if (!date) return "";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "";

    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    const hours = String(value.getHours()).padStart(2, "0");
    const minutes = String(value.getMinutes()).padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}`;
}


/* 
   7. WAKTU SEKARANG UNTUK INPUT
 */

function nowDateTimeLocal() {
    return toDateTimeLocal(new Date());
}


/* 
   8. MENGAMANKAN TEKS HTML
 */

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


/* 
   9. MEMBERSIHKAN NAMA FILE
 */

function safeFileTitle(name) {
    return String(name || "file")
        .replace(/[\\/:*?"<>|]/g, "_")
        .trim();
}