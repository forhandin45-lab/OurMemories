
/*
==
 RUANG KENANGAN — CONFIG.JS
 KONFIGURASI SUPABASE
==
*/

// 
// 1. SUPABASE URL
// 

const SUPABASE_URL = (
    window.SUPABASE_URL ||
    "https://uankgacgaabogcelqcss.supabase.co"
).replace(/\/+$/, "").replace(/\/rest\/v1\/?$/, "");


// 
// 2. SUPABASE PUBLISHABLE KEY
// 

const SUPABASE_PUBLISHABLE_KEY =
    window.SUPABASE_PUBLISHABLE_KEY ||
    "sb_publishable_qmO8suGGLsWfyr70fabqzw_nDuikRSv";


// 
// 3. NAMA TABEL
// 

const SUPABASE_TABLE = "memories";

const SUPABASE_POEMS_TABLE = "poems";

const SUPABASE_CALENDAR_TABLE = "calendar_events";


// 
// 4. STORAGE BUCKET
// 

const SUPABASE_BUCKET = "memories";


// 
// 5. AUTH SESSION
// 

const AUTH_SESSION_KEY = "rk_supabase_session";
