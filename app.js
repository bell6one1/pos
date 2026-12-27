import { db, auth, itemsRef, salesRef, shiftsRef, membersRef } from './firebase-config.js';
import { addDoc, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, increment, serverTimestamp, where, limit, collection } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// ==========================================
// 0. PUSTAKA IKON SVG MODERN (FULL-SVG)
// ==========================================
const SVG_ICONS = {
    lock: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    unlock: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`,
    printer: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
    mic: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
    sortAsc: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="M11 4h4"/><path d="M11 8h7"/><path d="M11 12h10"/></svg>`,
    sortDesc: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/><path d="M11 12h4"/><path d="M11 16h7"/><path d="M11 20h10"/></svg>`,
    cartEmpty: `<svg class="w-10 h-10 mb-2 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`,
    plus: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
    minus: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>`,
    box: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`,
    barcode: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5v14"/><path d="M8 5v14"/><path d="M12 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/></svg>`,
    tag: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>`,
    truck: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>`,
    note: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>`,
    copy: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
    edit: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/></svg>`,
    trash: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
    trendUp: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
    trendDown: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>`,
    phone: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    info: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
    user: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    clock: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    star: `<svg class="w-3.5 h-3.5 shrink-0 text-amber-400" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    checkCircle: `<svg class="w-5 h-5 shrink-0 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    wallet: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
    shield: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>`,
    spinner: `<svg class="w-3.5 h-3.5 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10" stroke-opacity="0.25"/><path d="M22 12a10 10 0 0 1-10 10"/></svg>`,
    building: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>`
};

// ==========================================
// 1. VARIABEL GLOBAL & STATE APLIKASI
// ==========================================
let globalSettings = {
    namaToko: "TOKO MODERN", alamatToko: "Jl. Teknologi No.123", footerStruk: "TERIMA KASIH!",
    pinAdmin: "123456", batasStok: 5, kelipatanPoin: 10000, tema: "dark", printerSize: 32,
    showExport: true, payNonCash: true, payKasbon: true, showMember: true, showVoucher: true, showHoldBill: true,
    pajakPersen: 0, serviceChargePersen: 0,
    vouchers: { "PROMO20": { type: "percent", value: 20 }, "POTONG10K": { type: "nominal", value: 10000 } }
};

const CACHE_TTL_ITEMS = 12 * 60 * 60 * 1000; // Cache produk aktif 12 jam
const loadedFlags = { sales: false, piutang: false, pemasok: false, shifts: false };

window.itemAkanDihapus = null;
window.isAdminAuthorizedSession = false;

let databaseBarang = [], riwayatPenjualan = [], dataPenjualanTerfilter = [], dataShiftAll = [], databasePemasok = [];
let memberDataAllCached = JSON.parse(localStorage.getItem("pos_cached_members") || "[]");
let memberDataAll = memberDataAllCached.length > 0 ? memberDataAllCached : [];
let heldBills = JSON.parse(localStorage.getItem("pos_held_bills") || "[]");

let chartInstance = null, unsubscribeActiveShift = null, unsubscribeSettings = null;
let filterKategoriAktif = "Semua", kataKunciPencarian = "", globalSubtotal = 0, globalDiskon = 0, globalGrandTotal = 0, globalTaxAmount = 0, globalServiceAmount = 0;
let currentUserRole = "kasir", activeShiftSession = null, currentUserId = null, isSyncingOffline = false;
let kasirItemLimit = 36, gudangItemLimit = 30, kataKunciGudang = "", sortGudangOrder = 'asc';
let selectedPaymentMethod = "Tunai", isSplitPayment = false, splitDetails = { method1: "Tunai", amount1: 0, method2: "QRIS", amount2: 0, kembalian: 0 }, piutangAktifDipilih = null, appliedVoucher = null, bluetoothPrintCharacteristic = null;

let keranjang = JSON.parse(localStorage.getItem("pos_recovery_cart") || "[]");
let activeMember = JSON.parse(localStorage.getItem("pos_recovery_member") || "null");

try {
    const cachedItems = localStorage.getItem("pos_cached_items"); if (cachedItems) databaseBarang = JSON.parse(cachedItems);
    const cachedShift = localStorage.getItem("pos_cached_shift"); if (cachedShift) activeShiftSession = JSON.parse(cachedShift);
    const cachedPemasok = localStorage.getItem("pos_cached_pemasok"); if (cachedPemasok) databasePemasok = JSON.parse(cachedPemasok);
} catch (e) {}

// ==========================================
// 2. FUNGSI HELPER & FORMATTER
// ==========================================
const toRupiah = (angka) => "Rp " + new Intl.NumberFormat('id-ID').format(Math.round(angka) || 0);

function formatTanggal(timestamp) {
    if (!timestamp) return '...';
    try {
        if (typeof timestamp === 'string') return new Date(timestamp).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
        if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
        if (timestamp instanceof Date) return timestamp.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
        return '-';
    } catch (e) { console.error(e); return '-'; }
}

const escapeHTML = (str) => (str == null ? '' : String(str).replace(/[&<>'"]/g, match => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[match])));
const escapeJS = (str) => String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;');

const formatInputRibuan = (val) => {
    if (val === null || val === undefined || val === '') return '';
    let str = val.toString().replace(/[^0-9,]/g, '');
    let parts = str.split(',');
    let intPart = parts[0].replace(/[^0-9]/g, '');
    let decPart = parts.length > 1 ? ',' + parts.slice(1).join('').replace(/[^0-9]/g, '') : '';
    if (intPart) intPart = new Intl.NumberFormat('id-ID').format(parseInt(intPart, 10));
    return intPart + decPart;
};

const parseInputRibuan = (val) => {
    if (val === undefined || val === null || val === '') return 0;
    let cleanStr = val.toString().replace(/\./g, '').replace(/,/g, '.');
    const parsed = parseFloat(cleanStr);
    return isNaN(parsed) ? 0 : parsed;
};

const parseExcelNum = (val) => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return val;
    let cleanStr = val.toString().replace(/\./g, '').replace(/,/g, '.');
    const parsed = parseFloat(cleanStr);
    return isNaN(parsed) ? 0 : parsed;
};

function updateCheckoutButtonState(isDisabled) {
    const btn = document.getElementById('btn-checkout');
    if (!btn) return;
    btn.disabled = isDisabled;
    if (isDisabled) {
        btn.className = "w-full py-4 bg-dark-5 text-dark-3 font-black rounded-xl cursor-not-allowed transition-all uppercase tracking-widest text-sm shadow-lg mt-2";
    } else {
        btn.className = "w-full py-4 bg-mantine-blue hover:bg-mantine-hover text-white font-black rounded-xl cursor-pointer transition-all uppercase tracking-widest text-sm shadow-lg mt-2";
    }
}

function resetMemberUI() {
    activeMember = null;
    localStorage.removeItem("pos_recovery_member");
    document.getElementById('member-select-zone')?.classList.remove('hidden');
    document.getElementById('member-active-zone')?.classList.add('hidden');
    document.getElementById('btn-remove-member')?.classList.add('hidden');
    const searchInput = document.getElementById('member-search-input');
    if (searchInput) searchInput.value = "";
}

// ==========================================
// 3. ENGINE ANTARMUKA & PENGATURAN
// ==========================================
window.updateFiturVisibility = function() {
    if (!globalSettings) return;
    const sExport = globalSettings.showExport !== false, sNonCash = globalSettings.payNonCash !== false, sKasbon = globalSettings.payKasbon !== false, sMember = globalSettings.showMember !== false, sVoucher = globalSettings.showVoucher !== false, sHold = globalSettings.showHoldBill !== false;
    document.getElementById('gudang-export-container')?.classList.toggle('hidden', !sExport);
    document.getElementById('pay-method-noncash')?.classList.toggle('hidden', !sNonCash);
    document.getElementById('pay-method-kasbon')?.classList.toggle('hidden', !sKasbon);
    document.getElementById('section-kasir-member')?.classList.toggle('hidden', !sMember);
    document.getElementById('section-kasir-voucher')?.classList.toggle('hidden', !sVoucher);
    document.getElementById('btn-buka-hold')?.classList.toggle('hidden', !sHold);
    document.getElementById('btn-hold-bill')?.classList.toggle('hidden', !sHold);

    const elExport = document.getElementById('set-export'); if (elExport) elExport.checked = sExport;
    const elNonCash = document.getElementById('set-noncash'); if (elNonCash) elNonCash.checked = sNonCash;
    const elKasbon = document.getElementById('set-kasbon'); if (elKasbon) elKasbon.checked = sKasbon;
    const elMember = document.getElementById('switch-fitur-member'); if (elMember) elMember.checked = sMember;
    const elVoucher = document.getElementById('switch-fitur-voucher'); if (elVoucher) elVoucher.checked = sVoucher;
    const elHold = document.getElementById('switch-fitur-hold'); if (elHold) elHold.checked = sHold;
};

window.terapkanPengaturanLayar = function() {
    const isLight = globalSettings.tema === 'light-blue';
    document.documentElement.setAttribute('data-theme', isLight ? 'light-blue' : 'dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isLight ? '#ffffff' : '#0f1115');
    const themeStyle = document.getElementById('dynamic-theme');
    if (themeStyle) themeStyle.innerHTML = '';

    if (chartInstance) {
        chartInstance.options.scales.x.ticks.color = isLight ? '#475569' : '#8b95a5';
        chartInstance.options.scales.y.ticks.color = isLight ? '#475569' : '#8b95a5';
        chartInstance.options.scales.y.grid.color = isLight ? '#e2e8f0' : '#2c313d';
        chartInstance.update();
    }

    const setNama = document.getElementById('set-nama-toko'); if (setNama) setNama.value = globalSettings.namaToko || "";
    updateNavStoreSubtitle(globalSettings.namaToko);
    const setAlamat = document.getElementById('set-alamat-toko'); if (setAlamat) setAlamat.value = globalSettings.alamatToko || "";
    const setFooter = document.getElementById('set-footer-toko'); if (setFooter) setFooter.value = globalSettings.footerStruk || "";
    const setPin = document.getElementById('set-pin'); if (setPin) setPin.value = globalSettings.pinAdmin || "123456";
    const setPrinter = document.getElementById('set-printer') || document.getElementById('set-printer-size'); if (setPrinter) setPrinter.value = globalSettings.printerSize || 32;
    const setStok = document.getElementById('set-stok'); if (setStok) setStok.value = formatInputRibuan(globalSettings.batasStok ?? 5);
    const setPoin = document.getElementById('set-poin'); if (setPoin) setPoin.value = formatInputRibuan(globalSettings.kelipatanPoin ?? 10000);
    const setTema = document.getElementById('set-tema'); if (setTema) setTema.value = globalSettings.tema || "dark";
    const setPajak = document.getElementById('set-pajak'); if (setPajak) setPajak.value = globalSettings.pajakPersen || 0;
    const setService = document.getElementById('set-service'); if (setService) setService.value = globalSettings.serviceChargePersen || 0;

    window.updateFiturVisibility();
    if (typeof renderAdminVouchers === 'function') renderAdminVouchers();
    if (typeof window.hitungUangKembalian === 'function') window.hitungUangKembalian();
};

// ==========================================
// 4. LOGIKA KASIR, KERANJANG, & PEMBAYARAN
// ==========================================
window.renderKeranjang = function() {
    const listEl = document.getElementById('cart-list'), badgeEl = document.getElementById('cart-total-qty-badge');
    if (badgeEl) badgeEl.textContent = `${keranjang.reduce((a, b) => a + (b.qty || 0), 0)} Item`;

    if (keranjang.length === 0) {
        if (listEl) {
            listEl.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full text-dark-3 absolute inset-0 p-6 text-center">
                ${SVG_ICONS.cartEmpty}
                <p class="text-sm font-medium italic">Keranjang belanja kosong</p>
                <p class="text-[11px] opacity-70 mt-1">Pilih produk di katalog untuk memulai transaksi</p>
            </div>`;
        }
        updateCheckoutButtonState(true);
        if (document.getElementById('cart-subtotal')) document.getElementById('cart-subtotal').textContent = "Rp 0";
        if (document.getElementById('cart-grand-total')) document.getElementById('cart-grand-total').textContent = "Rp 0";
        if (document.getElementById('pane1-grand-total')) document.getElementById('pane1-grand-total').textContent = "Rp 0";

        globalSubtotal = 0; globalDiskon = 0; globalTaxAmount = 0; globalServiceAmount = 0; globalGrandTotal = 0; appliedVoucher = null;
        if (document.getElementById('voucher-code')) document.getElementById('voucher-code').value = "";
        document.getElementById('kembalian-info')?.classList.add('hidden');
        document.getElementById('cart-tax-zone')?.classList.add('hidden');
        document.getElementById('cart-service-zone')?.classList.add('hidden');
        document.getElementById('cart-discount-zone')?.classList.add('hidden');
        return;
    }

    if (listEl) {
        listEl.innerHTML = keranjang.map(k => {
            const subtotalItem = (k.harga || 0) * (k.qty || 0);
            const minusBtnIcon = k.qty <= 1 ? SVG_ICONS.trash : SVG_ICONS.minus;
            const minusBtnClass = k.qty <= 1
                ? "w-8 h-8 bg-red-950/30 hover:bg-red-900/50 text-red-400 rounded-md flex items-center justify-center transition-colors"
                : "w-8 h-8 bg-dark-5 hover:bg-dark-4 text-gray-100 rounded-md flex items-center justify-center transition-colors";
            return `
            <div class="bg-dark-6 p-3.5 rounded-xl border border-dark-4 flex flex-col xl:flex-row xl:justify-between xl:items-center gap-3 shadow-sm hover:border-mantine-blue/50 transition-colors">
                <div class="flex-1 min-w-0">
                    <h5 class="text-sm font-bold text-gray-100 leading-snug truncate">${escapeHTML(k.nama)}</h5>
                    <div class="flex items-center justify-between xl:justify-start gap-2 mt-1.5">
                        <p class="text-xs text-dark-2">${toRupiah(k.harga)} <span class="text-dark-3">x</span> <span class="font-bold text-gray-300">${k.qty}</span></p>
                        <span class="text-xs font-black text-green-400">${toRupiah(subtotalItem)}</span>
                    </div>
                </div>
                <div class="flex items-center gap-2 bg-dark-8 p-1 rounded-lg border border-dark-4 shrink-0 max-w-min">
                    <button onclick="window.ubahQtyCart('${escapeJS(k.id)}', -1)" class="${minusBtnClass}" title="${k.qty <= 1 ? 'Hapus Item' : 'Kurangi Qty'}">${minusBtnIcon}</button>
                    <span class="text-sm font-bold px-2 text-gray-200 min-w-[1.75rem] text-center">${k.qty}</span>
                    <button onclick="window.ubahQtyCart('${escapeJS(k.id)}', 1)" class="w-8 h-8 bg-dark-5 hover:bg-mantine-blue hover:text-white text-gray-100 rounded-md flex items-center justify-center transition-colors" title="Tambah Qty">${SVG_ICONS.plus}</button>
                </div>
            </div>`;
        }).join('');
    }
    window.hitungUangKembalian();
};

window.ubahQtyCart = (id, delta) => {
    const index = keranjang.findIndex(k => k.id === id); if (index === -1) return;
    if (keranjang[index].qty + delta <= 0) {
        if (window.isAdminAuthorizedSession === true) {
            keranjang.splice(index, 1); localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang)); window.renderKeranjang();
        } else {
            window.itemAkanDihapus = id; document.getElementById('pin-modal')?.classList.remove('hidden'); setTimeout(() => document.getElementById('auth-pin-input')?.focus(), 100);
        }
        return;
    }
    const itemDb = databaseBarang.find(i => i.id === id); if (delta > 0 && itemDb && keranjang[index].qty >= (itemDb.stok || 0)) return alert("Melebihi stok gudang maksimal!");
    keranjang[index].qty += delta; localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang)); window.renderKeranjang();
};

window.tambahKeKeranjang = (id) => {
    const item = databaseBarang.find(i => i.id === id); if (!item || (item.stok || 0) <= 0) return alert("Stok habis!");
    const existing = keranjang.find(k => k.id === id);
    if (existing) { if (existing.qty >= item.stok) return alert("Melebihi stok gudang maksimal!"); existing.qty++; } else { keranjang.push({ id: item.id, nama: item.nama, harga: item.harga || 0, cost: item.cost || 0, qty: 1 }); }
    localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang)); window.renderKeranjang();
};

window.hitungUangKembalian = function() {
    if (isSplitPayment) {
        window.resetPaymentUI();
        selectedPaymentMethod = 'Tunai';
        const btnCash = document.getElementById('pay-method-cash');
        if (btnCash) btnCash.className = "py-2.5 text-[11px] font-bold bg-mantine-blue text-white rounded-md transition-all shadow";
        document.getElementById('cash-paid')?.classList.remove('hidden');
        document.getElementById('quick-cash-zone')?.classList.remove('hidden');
    }

    globalSubtotal = Math.round(keranjang.reduce((acc, i) => acc + ((i.harga || 0) * i.qty), 0));
    let diskonOtomatisMember = activeMember ? Math.floor(globalSubtotal * 0.05) : 0, diskonVoucher = 0;
    if (appliedVoucher) {
        if (appliedVoucher.type === "percent") { diskonVoucher = Math.floor(globalSubtotal * (appliedVoucher.value / 100)); }
        else if (appliedVoucher.type === "nominal") { diskonVoucher = appliedVoucher.value; }
    }

    globalDiskon = Math.min(globalSubtotal, diskonOtomatisMember + diskonVoucher);
    let totalSebelumPajak = Math.max(0, globalSubtotal - globalDiskon);
    const taxRate = Math.max(0, parseFloat(globalSettings.pajakPersen) || 0), serviceRate = Math.max(0, parseFloat(globalSettings.serviceChargePersen) || 0);

    globalTaxAmount = Math.round(totalSebelumPajak * (taxRate / 100));
    globalServiceAmount = Math.round(totalSebelumPajak * (serviceRate / 100));
    globalGrandTotal = totalSebelumPajak + globalTaxAmount + globalServiceAmount;

    if (document.getElementById('cart-subtotal')) document.getElementById('cart-subtotal').textContent = toRupiah(globalSubtotal);
    if (document.getElementById('cart-grand-total')) document.getElementById('cart-grand-total').textContent = toRupiah(globalGrandTotal);
    if (document.getElementById('pane1-grand-total')) document.getElementById('pane1-grand-total').textContent = toRupiah(globalGrandTotal);

    const discountZone = document.getElementById('cart-discount-zone');
    if (discountZone) {
        if (globalDiskon > 0) {
            discountZone.classList.remove('hidden');
            const disAmt = document.getElementById('cart-discount-amount');
            if (disAmt) disAmt.textContent = "-" + toRupiah(globalDiskon);
        } else {
            discountZone.classList.add('hidden');
        }
    }

    const taxZone = document.getElementById('cart-tax-zone');
    if (taxZone) {
        if (taxRate > 0) {
            taxZone.classList.remove('hidden');
            document.getElementById('cart-tax-rate-display').textContent = taxRate;
            document.getElementById('cart-tax-amount').textContent = "+" + toRupiah(globalTaxAmount);
        } else {
            taxZone.classList.add('hidden');
        }
    }

    const serviceZone = document.getElementById('cart-service-zone');
    if (serviceZone) {
        if (serviceRate > 0) {
            serviceZone.classList.remove('hidden');
            document.getElementById('cart-service-rate-display').textContent = serviceRate;
            document.getElementById('cart-service-amount').textContent = "+" + toRupiah(globalServiceAmount);
        } else {
            serviceZone.classList.add('hidden');
        }
    }

    const btnCheckout = document.getElementById('btn-checkout'), kembalianInfo = document.getElementById('kembalian-info'), kembalianNilai = document.getElementById('kembalian-nilai');
    if (btnCheckout) btnCheckout.textContent = "Selesaikan Bayar";
    if (selectedPaymentMethod === 'Tunai') {
        const cashInputVal = Math.max(0, parseInputRibuan(document.getElementById('cash-paid')?.value || "0"));
        const kembalian = cashInputVal - globalGrandTotal;
        if (kembalianInfo) kembalianInfo.classList.remove('hidden');
        if (kembalianNilai) {
            if ((document.getElementById('cash-paid')?.value || "") === "") {
                kembalianNilai.textContent = "Rp 0";
                kembalianNilai.className = "text-lg font-black text-dark-2";
            } else if (kembalian < 0) {
                kembalianNilai.textContent = "Kurang: " + toRupiah(Math.abs(kembalian));
                kembalianNilai.className = "text-lg font-black text-red-400";
            } else {
                kembalianNilai.textContent = "Kembali: " + toRupiah(kembalian);
                kembalianNilai.className = "text-lg font-black text-green-400";
            }
        }
        updateCheckoutButtonState(cashInputVal < globalGrandTotal || keranjang.length === 0);
    } else {
        if (kembalianInfo) kembalianInfo.classList.add('hidden');
        updateCheckoutButtonState(keranjang.length === 0);
    }
};

window.resetPaymentUI = function() {
    ['pay-method-cash', 'pay-method-noncash', 'pay-method-kasbon'].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.className = "py-2.5 text-[11px] font-bold text-dark-1 hover:text-gray-100 bg-transparent border border-dark-4 rounded-md transition-all";
    });
    const btnSplit = document.getElementById('pay-method-split');
    if (btnSplit) btnSplit.className = "w-full py-2.5 mb-3 text-[11px] font-bold text-mantine-blue bg-mantine-blue/10 hover:bg-mantine-blue/20 border border-mantine-blue/30 rounded-lg flex items-center justify-center gap-1.5 transition-all";
    document.getElementById('cash-paid')?.classList.add('hidden');
    document.getElementById('noncash-ref')?.classList.add('hidden');
    document.getElementById('quick-cash-zone')?.classList.add('hidden');
    document.getElementById('kembalian-info')?.classList.add('hidden');
    isSplitPayment = false;
};

// ==========================================
// 5. FITUR SPLIT PAYMENT & HOLD BILL
// ==========================================
window.bukaModalSplit = function() {
    if (keranjang.length === 0) return alert("Keranjang belanja masih kosong!");
    const modal = document.getElementById('split-modal');
    if (modal) {
        modal.classList.remove('hidden');
        document.getElementById('split-total-tagihan').textContent = toRupiah(globalGrandTotal);
        const half = Math.ceil(globalGrandTotal / 2);
        document.getElementById('split-amount-1').value = formatInputRibuan(half);
        document.getElementById('split-amount-2').value = formatInputRibuan(globalGrandTotal - half);
        document.getElementById('split-warning')?.classList.add('hidden');
    }
};

window.batalSplitPayment = function() { document.getElementById('split-modal')?.classList.add('hidden'); };

window.simpanSplitPayment = function() {
    const amt1 = Math.round(parseInputRibuan(document.getElementById('split-amount-1')?.value || "0"));
    const amt2 = Math.round(parseInputRibuan(document.getElementById('split-amount-2')?.value || "0"));
    const method1 = document.getElementById('split-method-1')?.value || "Tunai";
    const method2 = document.getElementById('split-method-2')?.value || "QRIS";
    if (amt1 <= 0 || amt2 <= 0 || (amt1 + amt2 !== globalGrandTotal)) {
        return alert(`Kombinasi split (${toRupiah(amt1 + amt2)}) tidak valid atau tidak sesuai total tagihan (${toRupiah(globalGrandTotal)})!`);
    }
    window.resetPaymentUI();
    isSplitPayment = true;
    selectedPaymentMethod = "Split";
    splitDetails = { method1, amount1: amt1, method2, amount2: amt2, kembalian: 0 };
    const btnSplit = document.getElementById('pay-method-split');
    if (btnSplit) btnSplit.className = "w-full py-2.5 mb-3 text-[11px] font-bold text-white bg-mantine-blue rounded-lg flex items-center justify-center gap-1.5 transition-all shadow";
    const kembalianInfo = document.getElementById('kembalian-info'), kembalianNilai = document.getElementById('kembalian-nilai');
    if (kembalianInfo) kembalianInfo.classList.remove('hidden');
    if (kembalianNilai) {
        kembalianNilai.textContent = `Split: ${method1} (${toRupiah(amt1)}) + ${method2} (${toRupiah(amt2)})`;
        kembalianNilai.className = "text-xs font-black text-green-400";
    }
    updateCheckoutButtonState(false);
    window.batalSplitPayment();
};

window.updateHoldBadge = function() {
    const badge = document.getElementById('hold-count-badge');
    if (badge) {
        badge.textContent = heldBills.length;
        badge.classList.toggle('hidden', heldBills.length === 0);
    }
};

window.holdBillAktif = async function() {
    if (keranjang.length === 0) return alert("⚠️ Tidak ada produk di keranjang belanja untuk di-hold!");
    const inputCatatan = await window.showAppPrompt({
        title: "Tangguhkan Transaksi (Hold)",
        message: "Masukkan Nama Pelanggan agar mudah ditemukan kembali.",
        placeholder: "Nama Pelanggan",
        confirmText: "Hold Bill"
    });
    if (inputCatatan === null) return;

    const catatan = inputCatatan || "Bill Tanpa Nama";
    heldBills.push({
        id: "HOLD_" + Date.now(),
        waktu: new Date().toISOString(),
        catatan: catatan,
        items: [...keranjang],
        member: activeMember ? { ...activeMember } : null
    });
    localStorage.setItem("pos_held_bills", JSON.stringify(heldBills));
    keranjang = [];
    appliedVoucher = null;
    localStorage.removeItem("pos_recovery_cart");
    if (document.getElementById('voucher-code')) document.getElementById('voucher-code').value = "";
    resetMemberUI();
    window.renderKeranjang();
    window.updateHoldBadge();
    alert("📌 Transaksi ditangguhkan (Hold)!");
};

window.bukaModalHold = function() {
    const modal = document.getElementById('hold-modal'), container = document.getElementById('hold-bills-list');
    if (!modal || !container) return;
    modal.classList.remove('hidden');
    if (heldBills.length === 0) {
        container.innerHTML = `<p class="text-xs text-dark-2 italic text-center py-6">Tidak ada bill ditangguhkan.</p>`;
        return;
    }
    container.innerHTML = heldBills.map((b, idx) => {
        const total = b.items.reduce((acc, item) => acc + (item.harga * item.qty), 0);
        return `
        <div class="bg-dark-6 p-3.5 rounded-xl border border-dark-4 flex justify-between items-center gap-3 mb-2 shadow-sm">
            <div class="min-w-0">
                <p class="text-xs font-bold text-gray-100 truncate">${escapeHTML(b.catatan)}</p>
                <p class="text-[10px] text-dark-2 inline-flex items-center gap-1 mt-0.5">${SVG_ICONS.clock}<span>${new Date(b.waktu).toLocaleTimeString('id-ID')} - ${b.items.length} Item (${toRupiah(total)})</span></p>
                ${b.member ? `<p class="text-[10px] text-mantine-blue font-semibold flex items-center gap-1 mt-1">${SVG_ICONS.user}<span>Pelanggan: ${escapeHTML(b.member.nama)}</span></p>` : ''}
            </div>
            <div class="flex gap-1.5 shrink-0">
                <button onclick="window.pulihkanHoldBill(${idx})" class="px-2.5 py-1.5 bg-mantine-blue text-white text-[11px] font-bold rounded-lg hover:bg-blue-600 transition-all">Buka</button>
                <button onclick="window.hapusHoldBill(${idx})" class="px-2.5 py-1.5 bg-red-950/40 text-red-400 text-[11px] font-bold rounded-lg hover:bg-red-900/40 transition-all inline-flex items-center gap-1">${SVG_ICONS.trash}<span>Hapus</span></button>
            </div>
        </div>`;
    }).join('');
};

window.tutupModalHold = function() { document.getElementById('hold-modal')?.classList.add('hidden'); };

window.pulihkanHoldBill = async function(idx) {
    if (keranjang.length > 0) {
        const ok = await window.showAppConfirm({
            title: "Timpa Keranjang?",
            message: "Keranjang saat ini tidak kosong. Timpa item saat ini dengan data Bill Hold?",
            confirmText: "Ya, Timpa",
            variant: "warning"
        });
        if (!ok) return;
    }
    const bill = heldBills[idx];
    keranjang = [...bill.items];
    appliedVoucher = null;
    if (document.getElementById('voucher-code')) document.getElementById('voucher-code').value = "";
    localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang));
    if (bill.member) {
        activeMember = { ...bill.member };
        localStorage.setItem("pos_recovery_member", JSON.stringify(activeMember));
        window.showActiveMemberUI();
    } else {
        resetMemberUI();
        window.renderKeranjang();
    }
    heldBills.splice(idx, 1);
    localStorage.setItem("pos_held_bills", JSON.stringify(heldBills));
    window.tutupModalHold();
    window.updateHoldBadge();
};

window.hapusHoldBill = async function(idx) {
    const ok = await window.showAppConfirm({
        title: "Hapus Bill Hold?",
        message: "Hapus bill hold ini secara permanen?",
        confirmText: "Hapus",
        variant: "danger"
    });
    if (ok) {
        heldBills.splice(idx, 1);
        localStorage.setItem("pos_held_bills", JSON.stringify(heldBills));
        window.bukaModalHold();
        window.updateHoldBadge();
    }
};

window.bukaModalBayarPiutang = function(id) {
    const member = memberDataAll.find(m => m.id === id); if (!member) return; piutangAktifDipilih = member;
    const modal = document.getElementById('bayar-piutang-modal'); if (modal) modal.classList.remove('hidden');
    const namaEl = document.getElementById('piutang-member-name'); if (namaEl) namaEl.textContent = member.nama;
    const hutangEl = document.getElementById('piutang-member-hutang'); if (hutangEl) hutangEl.textContent = toRupiah(member.hutang);
    const inputEl = document.getElementById('piutang-bayar-input'); if (inputEl) inputEl.value = formatInputRibuan(member.hutang);
};
window.tutupModalBayarPiutang = function() { document.getElementById('bayar-piutang-modal')?.classList.add('hidden'); piutangAktifDipilih = null; };

// ==========================================
// 6. EVENT DELEGATOR SENTRAL (MANAJEMEN KLIK & INPUT)
// ==========================================
document.addEventListener('input', (e) => {
    if (!e.target) return;
    if (e.target.classList.contains('input-ribuan')) {
        e.target.value = formatInputRibuan(e.target.value);
    }
    if (e.target.id === 'cash-paid') {
        window.hitungUangKembalian();
    }
    if (e.target.id === 'split-amount-1') {
        const amt1 = Math.round(parseInputRibuan(e.target.value));
        const amt2 = Math.max(0, globalGrandTotal - amt1);
        const elAmt2 = document.getElementById('split-amount-2');
        if (elAmt2) elAmt2.value = formatInputRibuan(amt2);
        const warn = document.getElementById('split-warning');
        if (warn) {
            const isValid = amt1 > 0 && amt2 > 0 && (amt1 + amt2 === globalGrandTotal);
            warn.classList.toggle('hidden', isValid);
        }
    }
});

document.addEventListener('change', (e) => {
    if (!e.target) return;
    const id = e.target.id;
    const targetSwitches = ['set-export', 'set-noncash', 'set-kasbon', 'switch-fitur-member', 'switch-fitur-voucher', 'switch-fitur-hold', 'set-tema'];
    if (targetSwitches.includes(id)) {
        if (id === 'set-export') globalSettings.showExport = e.target.checked;
        if (id === 'set-noncash') globalSettings.payNonCash = e.target.checked;
        if (id === 'set-kasbon') globalSettings.payKasbon = e.target.checked;
        if (id === 'switch-fitur-member') globalSettings.showMember = e.target.checked;
        if (id === 'switch-fitur-voucher') globalSettings.showVoucher = e.target.checked;
        if (id === 'switch-fitur-hold') globalSettings.showHoldBill = e.target.checked;
        if (id === 'set-tema') globalSettings.tema = e.target.value;
        window.updateFiturVisibility();
        window.terapkanPengaturanLayar();
    }
});

// Event Listener Registrasi Member Baru
document.getElementById('member-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return alert("Peringatan: Butuh koneksi internet untuk mendaftarkan member.");
    const phone = String(document.getElementById('member-reg-phone')?.value || '').trim();
    const nama = String(document.getElementById('member-reg-name')?.value || '').trim();
    if (!phone || !nama) return alert("Nomor HP dan Nama wajib diisi!");
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : "Daftarkan Member";
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Menyimpan..."; }
    try {
        const newMember = { nama, poin: 0, hutang: 0 };
        await setDoc(doc(db, "members", phone), newMember, { merge: true });
        activeMember = { id: phone, ...newMember };
        localStorage.setItem("pos_recovery_member", JSON.stringify(activeMember));
        document.getElementById('member-modal')?.classList.add('hidden');
        e.target.reset();
        window.showActiveMemberUI();
        alert("Member berhasil didaftarkan!");
    } catch (err) {
        alert("Gagal mendaftarkan member: " + err.message);
        console.error(err);
    } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }
    }
});

document.addEventListener('click', async (e) => {
    const btnCash = e.target.closest('#pay-method-cash');
    if (btnCash) {
        selectedPaymentMethod = 'Tunai';
        window.resetPaymentUI();
        btnCash.className = "py-2.5 text-[11px] font-bold bg-mantine-blue text-white rounded-md transition-all shadow";
        document.getElementById('cash-paid')?.classList.remove('hidden');
        document.getElementById('quick-cash-zone')?.classList.remove('hidden');
        window.hitungUangKembalian();
        return;
    }

    const btnNonCash = e.target.closest('#pay-method-noncash');
    if (btnNonCash) {
        selectedPaymentMethod = 'Non-Tunai';
        window.resetPaymentUI();
        btnNonCash.className = "py-2.5 text-[11px] font-bold bg-mantine-blue text-white rounded-md transition-all shadow";
        document.getElementById('noncash-ref')?.classList.remove('hidden');
        window.hitungUangKembalian();
        return;
    }

    const btnKasbon = e.target.closest('#pay-method-kasbon');
    if (btnKasbon) {
        if (!activeMember) return alert("Pilih Pelanggan/Member terlebih dahulu untuk Kasbon!");
        selectedPaymentMethod = 'Kasbon';
        window.resetPaymentUI();
        btnKasbon.className = "py-2.5 text-[11px] font-bold bg-amber-600 text-white rounded-md transition-all shadow";
        window.hitungUangKembalian();
        return;
    }

    const btnSplit = e.target.closest('#pay-method-split'); if (btnSplit) { window.bukaModalSplit(); return; }
    const btnSaveSplit = e.target.closest('#btn-save-split'); if (btnSaveSplit) { window.simpanSplitPayment(); return; }
    const btnBatalSplit = e.target.closest('#btn-batal-split'); if (btnBatalSplit) { window.batalSplitPayment(); return; }

    const btnHoldAction = e.target.closest('#btn-hold-bill'); if (btnHoldAction) { window.holdBillAktif(); return; }
    const btnBukaHold = e.target.closest('#btn-buka-hold'); if (btnBukaHold) { window.bukaModalHold(); return; }

    const btnApplyVoucher = e.target.closest('#btn-apply-voucher');
    if (btnApplyVoucher) {
        if (keranjang.length === 0) return alert("Keranjang kosong!");
        const code = String(document.getElementById('voucher-code')?.value || '').trim().toUpperCase();
        if (!code) return;
        const activeVouchers = globalSettings.vouchers || {};
        if (activeVouchers[code]) {
            appliedVoucher = activeVouchers[code];
            alert(`Voucher ${code} berhasil diklaim!`);
            window.hitungUangKembalian();
        } else {
            alert("Voucher tidak valid.");
            appliedVoucher = null;
            const vCode = document.getElementById('voucher-code');
            if (vCode) vCode.value = "";
            window.hitungUangKembalian();
        }
        return;
    }

    const btnCheckMember = e.target.closest('#btn-check-member');
    if (btnCheckMember) {
        const phone = document.getElementById('member-search-input')?.value.trim();
        if (!phone) return;
        btnCheckMember.disabled = true; btnCheckMember.textContent = "...";
        try {
            const docSnap = await getDoc(doc(db, "members", phone));
            if (docSnap.exists()) {
                activeMember = { id: phone, ...docSnap.data() };
                localStorage.setItem("pos_recovery_member", JSON.stringify(activeMember));
                window.showActiveMemberUI();
            } else {
                const ok = await window.showAppConfirm({
                    title: "Member Belum Terdaftar",
                    message: `Member ${phone} belum terdaftar. Daftarkan sekarang?`,
                    confirmText: "Daftarkan",
                    variant: "info"
                });
                if (ok) {
                    const regPhone = document.getElementById('member-reg-phone');
                    const regName = document.getElementById('member-reg-name');
                    if (regPhone) regPhone.value = phone;
                    if (regName) regName.value = "";
                    document.getElementById('member-modal')?.classList.remove('hidden');
                    setTimeout(() => regName?.focus(), 80);
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            btnCheckMember.disabled = false; btnCheckMember.textContent = "Cari";
        }
        return;
    }

    const btnRemoveMember = e.target.closest('#btn-remove-member');
    if (btnRemoveMember) {
        resetMemberUI();
        window.renderKeranjang();
        document.getElementById('pay-method-cash')?.click();
        return;
    }

    const btnBatalPiutang = e.target.closest('#btn-batal-piutang'); if (btnBatalPiutang) { window.tutupModalBayarPiutang(); return; }
    const btnSubmitPiutang = e.target.closest('#btn-submit-piutang');
    if (btnSubmitPiutang) {
        if (!piutangAktifDipilih || !activeShiftSession) return alert("Peringatan: Sesi Shift Kasir harus aktif untuk menerima pembayaran.");
        const inputVal = Math.max(0, parseInputRibuan(document.getElementById('piutang-bayar-input')?.value || "0"));
        if (inputVal <= 0 || inputVal > piutangAktifDipilih.hutang) return alert("Nominal pelunasan tidak valid!");
        btnSubmitPiutang.disabled = true; btnSubmitPiutang.textContent = "Memproses...";

        const namaKasirAman = (auth.currentUser?.email || 'kasir@toko.com').split('@')[0];

        if (!navigator.onLine) {
            try {
                const trxData = { waktuLokal: new Date().toISOString(), tipe: "pelunasan_piutang", totalAkhir: inputVal, profit: 0, metodePembayaran: "Pelunasan Hutang (Tunai)", namaKasir: namaKasirAman, memberId: piutangAktifDipilih.id, memberName: piutangAktifDipilih.nama, tunaiMasukLaci: inputVal, shiftId: activeShiftSession.id, isOfflinePending: true };
                const isSaved = await saveTransactionOffline(trxData);
                if (!isSaved) throw new Error("Memori Penuh.");
                const memberIndex = memberDataAll.findIndex(m => m.id === piutangAktifDipilih.id);
                if (memberIndex > -1) {
                    memberDataAll[memberIndex].hutang = Math.max(0, (memberDataAll[memberIndex].hutang || 0) - inputVal);
                    localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll));
                }
                activeShiftSession.totalTunai += inputVal;
                localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
                alert("OFFLINE: Pelunasan dicatat lokal.");
                window.tutupModalBayarPiutang(); renderPiutangList(); updateShiftUI(true);
            } catch (err) {
                alert("Gagal memproses pelunasan offline."); console.error(err);
            } finally {
                btnSubmitPiutang.textContent = "Lunasi Cicilan"; btnSubmitPiutang.disabled = false;
            }
            return;
        }

        try {
            await updateDoc(doc(db, "members", piutangAktifDipilih.id), { hutang: increment(-inputVal) });
            await addDoc(salesRef, { waktu: serverTimestamp(), waktuLokal: new Date().toISOString(), tipe: "pelunasan_piutang", totalAkhir: inputVal, profit: 0, metodePembayaran: "Pelunasan Hutang (Tunai)", namaKasir: namaKasirAman, memberId: piutangAktifDipilih.id, memberName: piutangAktifDipilih.nama, shiftId: activeShiftSession.id });
            await updateDoc(doc(db, "shift", activeShiftSession.id), { totalTunai: increment(inputVal) });

            loadedFlags.sales = false;
            loadedFlags.piutang = false;

            const memberIndex = memberDataAll.findIndex(m => m.id === piutangAktifDipilih.id);
            if (memberIndex > -1) {
                memberDataAll[memberIndex].hutang = Math.max(0, (memberDataAll[memberIndex].hutang || 0) - inputVal);
                localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll));
            }

            alert("Pelunasan berhasil dicatat!");
            window.tutupModalBayarPiutang();
            renderPiutangList();
        } catch (err) {
            alert("Gagal memproses pelunasan."); console.error(err);
        } finally {
            btnSubmitPiutang.textContent = "Lunasi Cicilan"; btnSubmitPiutang.disabled = false;
        }
        return;
    }

    const btnCheckout = e.target.closest('#btn-checkout');
    if (btnCheckout) {
        if (btnCheckout.disabled || keranjang.length === 0 || !activeShiftSession) return;
        updateCheckoutButtonState(true);
        btnCheckout.textContent = "MEMPROSES...";
        let totalModalHPP = 0; keranjang.forEach(item => { totalModalHPP += ((item.cost || 0) * item.qty); });
        const totalProfit = (globalGrandTotal - globalTaxAmount - globalServiceAmount) - totalModalHPP;
        let tunaiMasukLaci = 0;
        const generateTrxId = () => {
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            let randomStr = '';
            for (let i = 0; i < 4; i++) randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
            return "TRX-" + Date.now().toString().slice(-4) + "-" + randomStr;
        };

        const namaKasirAman = (auth.currentUser?.email || 'kasir@toko.com').split('@')[0];
        const noncashRefVal = String(document.getElementById('noncash-ref')?.value || '').trim();

        const trxData = {
            id: generateTrxId(), items: [...keranjang], subtotal: globalSubtotal, diskon: globalDiskon,
            pajak: globalTaxAmount, serviceCharge: globalServiceAmount, totalAkhir: globalGrandTotal,
            totalModal: totalModalHPP, profit: totalProfit, namaKasir: namaKasirAman,
            memberId: activeMember ? activeMember.id : null, memberName: activeMember ? activeMember.nama : null,
            voucherDigunakan: appliedVoucher ? String(document.getElementById('voucher-code')?.value || '').toUpperCase() : null,
            refNonCash: selectedPaymentMethod === 'Non-Tunai' && noncashRefVal ? noncashRefVal : null,
            shiftId: activeShiftSession.id
        };

        if (isSplitPayment) {
            trxData.metodePembayaran = `Split (${splitDetails.method1} & ${splitDetails.method2})`;
            trxData.uangBayar = splitDetails.amount1 + splitDetails.amount2;
            trxData.kembalian = splitDetails.kembalian;
            trxData.splitDetails = splitDetails;
            let masukLaciSplit = 0;
            if (splitDetails.method1 === 'Tunai') masukLaciSplit += splitDetails.amount1;
            if (splitDetails.method2 === 'Tunai') masukLaciSplit += splitDetails.amount2;
            if (trxData.kembalian > 0 && masukLaciSplit > 0) masukLaciSplit -= trxData.kembalian;
            tunaiMasukLaci = Math.max(0, masukLaciSplit);
        } else if (selectedPaymentMethod === 'Kasbon') {
            trxData.metodePembayaran = "Kasbon"; trxData.uangBayar = 0; trxData.kembalian = 0;
        } else if (selectedPaymentMethod === 'Tunai') {
            trxData.metodePembayaran = "Tunai";
            trxData.uangBayar = Math.max(0, parseInputRibuan(document.getElementById('cash-paid')?.value || "0"));
            trxData.kembalian = trxData.uangBayar - globalGrandTotal;
            tunaiMasukLaci = globalGrandTotal;
        } else {
            trxData.metodePembayaran = selectedPaymentMethod; trxData.uangBayar = globalGrandTotal; trxData.kembalian = 0;
        }

        let isOnlineSuccess = false;
        try {
            if (navigator.onLine) {
                try {
                    trxData.waktu = serverTimestamp();
                    trxData.waktuLokal = new Date().toISOString();
                    await addDoc(salesRef, trxData);
                    for (const item of trxData.items) {
                        try { await updateDoc(doc(db, "barang", item.id), { stok: increment(-item.qty) }); } catch (err) { console.error(err); }
                    }
                    if (selectedPaymentMethod === 'Kasbon' && activeMember) {
                        await updateDoc(doc(db, "members", activeMember.id), { hutang: increment(globalGrandTotal) });
                    } else if (activeMember && selectedPaymentMethod !== 'Kasbon') {
                        const addPoin = Math.floor(globalGrandTotal / (globalSettings.kelipatanPoin || 10000));
                        if (addPoin > 0) await updateDoc(doc(db, "members", activeMember.id), { poin: increment(addPoin) });
                    }
                    await updateDoc(doc(db, "shift", activeShiftSession.id), { totalPenjualan: increment(globalGrandTotal), totalTunai: increment(tunaiMasukLaci) });
                    loadedFlags.sales = false;
                    if (selectedPaymentMethod === 'Kasbon') loadedFlags.piutang = false;
                    for (const item of trxData.items) {
                        const found = databaseBarang.find(x => x.id === item.id);
                        if (found) found.stok = Math.max(0, (found.stok || 0) - item.qty);
                    }
                    localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));
                    renderKatalogKasir();
                    renderGudangList();

                    isOnlineSuccess = true;
                } catch (err) { console.error(err); }
            }
            if (!isOnlineSuccess) {
                trxData.waktuLokal = new Date().toISOString();
                trxData.isOfflinePending = true;
                trxData.tunaiMasukLaci = tunaiMasukLaci;
                const isSaved = await saveTransactionOffline(trxData);
                if (!isSaved) throw new Error("Memori Penuh.");
                for (const item of trxData.items) {
                    const found = databaseBarang.find(x => x.id === item.id);
                    if (found) found.stok = Math.max(0, (found.stok || 0) - item.qty);
                }
                localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));
                if (selectedPaymentMethod === 'Kasbon' && activeMember) {
                    const mIdx = memberDataAll.findIndex(m => m.id === activeMember.id);
                    if (mIdx > -1) { memberDataAll[mIdx].hutang = (memberDataAll[mIdx].hutang || 0) + globalGrandTotal; localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll)); }
                } else if (activeMember && selectedPaymentMethod !== 'Kasbon') {
                    const mIdx = memberDataAll.findIndex(m => m.id === activeMember.id);
                    const addPoin = Math.floor(globalGrandTotal / (globalSettings.kelipatanPoin || 10000));
                    if (mIdx > -1 && addPoin > 0) { memberDataAll[mIdx].poin = (memberDataAll[mIdx].poin || 0) + addPoin; localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll)); }
                }
                activeShiftSession.totalPenjualan += globalGrandTotal;
                activeShiftSession.totalTunai += tunaiMasukLaci;
                localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
                updateShiftUI(true);
                renderKatalogKasir();
                renderGudangList();
            }
            const isBluetoothPrinted = await printDirectBluetooth(formatStrukBT(trxData));
            if (!isBluetoothPrinted) { window.cetakStrukThermal(trxData); }
            keranjang = []; localStorage.removeItem("pos_recovery_cart"); appliedVoucher = null;
            if (document.getElementById('voucher-code')) document.getElementById('voucher-code').value = "";
            if (document.getElementById('cash-paid')) document.getElementById('cash-paid').value = "";
            if (document.getElementById('noncash-ref')) document.getElementById('noncash-ref').value = "";
            resetMemberUI();
            document.getElementById('pay-method-cash')?.click();
            window.renderKeranjang();
            applyFiltersAndStats();
            window.switchCartTab('list');
        } catch (err) {
            alert("GAGAL MEMPROSES TRANSAKSI: " + err.message);
            updateCheckoutButtonState(false);
        } finally {
            btnCheckout.textContent = "Selesaikan Bayar";
        }
        return;
    }

    const btnVerifyPin = e.target.closest('#btn-verify-pin');
    if (btnVerifyPin) {
        const pinInput = document.getElementById('auth-pin-input');
        const inputPin = pinInput?.value;
        if (inputPin === (globalSettings.pinAdmin || "123456")) {
            window.isAdminAuthorizedSession = true;
            if (window.itemAkanDihapus) {
                const index = keranjang.findIndex(k => k.id === window.itemAkanDihapus);
                if (index > -1) {
                    keranjang.splice(index, 1);
                    localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang));
                    window.renderKeranjang();
                }
            }
            if (pinInput) pinInput.value = "";
            document.getElementById('pin-modal')?.classList.add('hidden');
            window.itemAkanDihapus = null;
            setTimeout(() => { window.isAdminAuthorizedSession = false; }, 180000);
        } else {
            alert("PIN SALAH!");
            if (pinInput) pinInput.value = "";
        }
        return;
    }
});

// ==========================================
// 7. RENDER LIST & GRAFIK (KATALOG / GUDANG / RIWAYAT / PEMASOK / AUDIT)
// ==========================================
function renderKatalogKasir() {
    const categoriesSet = new Set(databaseBarang.map(i => i.kategori || 'Umum'));
    const catContainer = document.getElementById('kasir-categories');
    if (catContainer) {
        catContainer.innerHTML = `<button onclick="window.setFilterKategori('Semua')" class="px-4 py-2 rounded-lg text-xs font-medium shrink-0 whitespace-nowrap transition-colors ${filterKategoriAktif === 'Semua' ? 'bg-mantine-blue text-white' : 'bg-dark-6 border border-dark-4 text-dark-1'}">Semua Kategori</button>` + Array.from(categoriesSet).map(cat => `<button onclick="window.setFilterKategori('${escapeJS(cat)}')" class="px-4 py-2 rounded-lg text-xs font-medium shrink-0 whitespace-nowrap transition-colors ${filterKategoriAktif === cat ? 'bg-mantine-blue text-white' : 'bg-dark-6 border border-dark-4 text-dark-1'}">${escapeHTML(cat)}</button>`).join('');
    }
    const filtered = databaseBarang.filter(i => (filterKategoriAktif === 'Semua' || (i.kategori || 'Umum') === filterKategoriAktif) && (((i.nama || '').toLowerCase().includes(kataKunciPencarian)) || ((i.barcode || '').toLowerCase().includes(kataKunciPencarian))));
    const katContainer = document.getElementById('kasir-katalog'); if (!katContainer) return;
    if (filtered.length === 0) {
        katContainer.innerHTML = `<div class="col-span-full flex flex-col items-center justify-center py-10 text-dark-2"><div class="opacity-40 mb-2">${SVG_ICONS.box}</div><p class="text-xs italic">Produk tidak ditemukan.</p></div>`;
        return;
    }

    katContainer.innerHTML = filtered.slice(0, kasirItemLimit).map(i => {
        const stokVal = i.stok || 0;
        const isOut = stokVal <= 0;
        const isLowStock = stokVal <= (globalSettings.batasStok || 5);
        const stockClass = isOut
            ? 'bg-red-950/60 text-red-400 border border-red-900/50'
            : (isLowStock ? 'bg-amber-950/40 text-amber-400 border border-amber-900/40' : 'bg-dark-5 text-dark-2 border border-dark-4');
        const cardOpacity = isOut ? 'opacity-60 cursor-not-allowed' : 'hover:border-mantine-blue cursor-pointer active:scale-[0.98]';
        return `
        <div onclick="window.tambahKeKeranjang('${escapeJS(i.id)}')" class="bg-dark-6 p-4 rounded-xl border border-dark-4 ${cardOpacity} select-none flex flex-col justify-between transition-all group shadow-sm">
            <div>
                <div class="flex justify-between items-start gap-2 mb-2.5">
                    <span class="inline-flex items-center gap-1 text-[10px] font-bold text-mantine-blue uppercase truncate bg-mantine-blue/10 px-2 py-1 rounded-md max-w-[60%]">
                        ${SVG_ICONS.tag}<span class="truncate">${escapeHTML(i.kategori || 'Umum')}</span>
                    </span>
                    <span class="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-md font-bold shrink-0 ${stockClass}">
                        ${SVG_ICONS.box}<span>${isOut ? 'Habis' : formatInputRibuan(stokVal)}</span>
                    </span>
                </div>
                <h4 class="font-bold text-xs text-gray-100 leading-snug group-hover:text-mantine-blue transition-colors line-clamp-2">${escapeHTML(i.nama || 'Item')}</h4>
                ${i.barcode ? `<p class="text-[10px] text-dark-3 mt-1 inline-flex items-center gap-1 truncate max-w-full">${SVG_ICONS.barcode}<span class="truncate">${escapeHTML(i.barcode)}</span></p>` : ''}
            </div>
            <div class="flex items-center justify-between gap-2 mt-4 pt-2.5 border-t border-dark-5/60">
                <p class="text-sm font-black text-green-400">${toRupiah(i.harga)}</p>
                <span class="w-7 h-7 rounded-lg bg-mantine-blue/15 text-mantine-blue group-hover:bg-mantine-blue group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                    ${SVG_ICONS.plus}
                </span>
            </div>
        </div>`;
    }).join('');

    if (filtered.length > kasirItemLimit) {
        katContainer.innerHTML += `<div class="col-span-full flex justify-center py-6"><button onclick="window.loadMoreKasir()" class="px-6 py-2.5 bg-dark-5 hover:bg-dark-4 text-white text-xs font-bold rounded-xl shadow transition-colors border border-dark-4">Tampilkan Lebih Banyak (${filtered.length - kasirItemLimit})</button></div>`;
    }
}

function renderGudangList() {
    const container = document.getElementById('gudang-list'), totalEl = document.getElementById('gudang-total-item'); if (!container) return;
    let filtered = databaseBarang.filter(i => {
        const keyword = kataKunciGudang.toLowerCase();
        return ((i.nama || '').toLowerCase().includes(keyword)) || ((i.barcode || '').toLowerCase().includes(keyword)) || ((i.kategori || '').toLowerCase().includes(keyword)) || ((i.catatan || '').toLowerCase().includes(keyword));
    });
    filtered.sort((a, b) => {
        const nameA = (a.nama || '').toLowerCase(), nameB = (b.nama || '').toLowerCase();
        return sortGudangOrder === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
    });
    if (totalEl) totalEl.textContent = formatInputRibuan(filtered.length);
    if (filtered.length === 0) {
        container.innerHTML = `<div class="flex flex-col items-center justify-center py-8 text-dark-2"><div class="opacity-40 mb-1.5">${SVG_ICONS.box}</div><p class="text-[11px] italic">Barang tidak ditemukan.</p></div>`;
        return;
    }

    container.innerHTML = filtered.slice(0, gudangItemLimit).map(i => {
        let supName = "";
        if (i.supplierId) { const sup = databasePemasok.find(x => x.id === i.supplierId); if (sup) supName = sup.nama; }

        const stokVal = i.stok || 0;
        const isLowStock = stokVal <= (globalSettings.batasStok || 5);
        const stockClass = isLowStock ? '!bg-red-900/30 !text-red-400 border-red-900/50' : '';

        // Kalkulasi Margin / Profit Indicator
        const hargaJual = Number(i.harga) || 0;
        const hargaModal = Number(i.cost) || 0;
        const profitNominal = hargaJual - hargaModal;
        const marginPersen = hargaJual > 0 ? Math.round((profitNominal / hargaJual) * 100) : (hargaModal > 0 ? -100 : 0);

        let marginBadgeHTML = '';
        if (profitNominal > 0) {
            marginBadgeHTML = `
                <span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" title="Keuntungan bersih per unit (${marginPersen}% margin)">
                    ${SVG_ICONS.trendUp}
                    <span>+${toRupiah(profitNominal)} (${marginPersen}%)</span>
                </span>`;
        } else if (profitNominal < 0) {
            marginBadgeHTML = `
                <span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-500/15 text-red-400 border border-red-500/30" title="Harga jual lebih rendah dari harga modal">
                    ${SVG_ICONS.trendDown}
                    <span>${toRupiah(profitNominal)} (${marginPersen}%)</span>
                </span>`;
        } else {
            marginBadgeHTML = `
                <span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-dark-5 text-dark-2 border border-dark-4" title="Impas (tanpa margin)">
                    <span>Margin: 0%</span>
                </span>`;
        }

        return `
        <div class="bg-dark-6 p-4 rounded-xl border border-dark-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 shadow-sm hover:border-dark-3 transition-colors">
            <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2 text-[10px] font-bold text-dark-2 mb-1.5 uppercase tracking-wider">
                    <span class="inline-flex items-center gap-1">${SVG_ICONS.barcode}<span>${escapeHTML(i.barcode || 'NO BARCODE')}</span></span>
                    <span class="text-dark-4">|</span>
                    <span class="inline-flex items-center gap-1 text-amber-500">${SVG_ICONS.tag}<span>${escapeHTML(i.kategori || 'Umum')}</span></span>
                    ${supName ? `<span class="text-dark-4">|</span><span class="inline-flex items-center gap-1 text-mantine-blue">${SVG_ICONS.truck}<span>${escapeHTML(supName)}</span></span>` : ''}
                </div>
                <h3 class="font-bold text-gray-100 text-sm leading-snug">${escapeHTML(i.nama || 'Item')}</h3>
                ${i.catatan ? `<p class="text-[10px] text-dark-3 mt-1 italic flex items-center gap-1">${SVG_ICONS.note}<span>${escapeHTML(i.catatan)}</span></p>` : ''}
                <div class="flex flex-wrap items-center gap-2 mt-2">
                    <span class="text-xs font-black text-green-400">${toRupiah(hargaJual)}</span>
                    <span class="text-[10px] text-dark-2">Modal: ${toRupiah(hargaModal)}</span>
                    ${marginBadgeHTML}
                    <span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 bg-dark-5 text-dark-0 rounded-md border border-dark-4 ${stockClass}">
                        ${SVG_ICONS.box}<span>Stok: ${formatInputRibuan(stokVal)}</span>
                    </span>
                </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
                <button onclick="window.duplikatBarang('${escapeJS(i.id)}')" class="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-900/30 hover:bg-indigo-900/50 text-indigo-400 border border-indigo-900/50 text-xs font-bold rounded-lg transition-colors" title="Duplikat Barang">${SVG_ICONS.copy}<span>Copy</span></button>
                <button onclick="window.editBarang('${escapeJS(i.id)}')" class="inline-flex items-center gap-1.5 px-3 py-2 bg-dark-5 hover:bg-dark-4 text-xs font-bold rounded-lg transition-colors" title="Ubah Barang">${SVG_ICONS.edit}<span>Ubah</span></button>
                <button onclick="window.hapusBarang('${escapeJS(i.id)}')" class="inline-flex items-center gap-1.5 px-3 py-2 bg-red-950/20 hover:bg-red-950/40 text-red-400 border border-red-900/50 text-xs font-bold rounded-lg transition-colors" title="Hapus Barang">${SVG_ICONS.trash}<span>Hapus</span></button>
            </div>
        </div>`;
    }).join('');

    if (filtered.length > gudangItemLimit) {
        container.innerHTML += `<div class="flex justify-center py-4"><button onclick="window.loadMoreGudang()" class="px-6 py-2.5 bg-dark-5 hover:bg-dark-4 text-white text-xs font-bold rounded-xl shadow transition-colors border border-dark-4">Tampilkan Lebih Banyak (${filtered.length - gudangItemLimit} item lagi)</button></div>`;
    }
}

function renderPiutangList() {
    const listContainer = document.getElementById('piutang-list'); if (!listContainer) return;
    const memberBerhutang = memberDataAll.filter(m => (m.hutang || 0) > 0).sort((a, b) => b.hutang - a.hutang);
    if (memberBerhutang.length === 0) {
        listContainer.innerHTML = `<div class="col-span-full bg-dark-8 p-6 rounded-xl border border-dark-4 text-center flex flex-col items-center justify-center gap-2">${SVG_ICONS.checkCircle}<p class="text-sm font-bold text-green-400">Bersih! Tidak ada pelanggan yang berhutang.</p></div>`;
        return;
    }
    listContainer.innerHTML = memberBerhutang.map(m => `
    <div class="bg-dark-8 p-5 rounded-xl border border-dark-4 flex flex-col gap-3 relative overflow-hidden shadow-sm">
        <div class="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
        <div>
            <p class="text-sm font-black text-gray-100 flex items-center gap-1.5">${SVG_ICONS.user}<span>${escapeHTML(m.nama)}</span></p>
            <p class="text-[10px] text-dark-2 flex items-center gap-1 mt-1">${SVG_ICONS.phone}<span>${escapeHTML(m.id)}</span></p>
        </div>
        <div class="bg-dark-7 p-3 rounded-lg border border-dark-4">
            <p class="text-[10px] font-bold text-dark-2 uppercase tracking-wider">Total Hutang</p>
            <p class="text-lg font-black text-red-400">${toRupiah(m.hutang)}</p>
        </div>
        <button onclick="window.bukaModalBayarPiutang('${escapeJS(m.id)}')" class="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg transition-colors shadow inline-flex items-center justify-center gap-1.5">${SVG_ICONS.wallet}<span>Lunasi Cicilan</span></button>
    </div>`).join('');
}

async function applyFiltersAndStats() {
    let totalOmset = 0, totalProfit = 0, totalTrx = 0, totalItems = 0, produkCounts = {}, allSales = [...riwayatPenjualan];
    const offlineSales = await loadOfflineTransactions();
    if (offlineSales && offlineSales.length > 0) { allSales = [...offlineSales.reverse(), ...allSales]; }
    dataPenjualanTerfilter = allSales.filter(sale => sale.tipe !== "pelunasan_piutang");
    dataPenjualanTerfilter.forEach(sale => {
        totalOmset += Math.round(sale.totalAkhir || 0);
        totalProfit += Math.round(sale.profit || 0);
        totalTrx++;
        if (Array.isArray(sale.items)) {
            sale.items.forEach(i => {
                totalItems += i.qty || 0;
                produkCounts[i.nama || 'Item'] = (produkCounts[i.nama || 'Item'] || 0) + i.qty;
            });
        }
    });
    if (document.getElementById('dash-omset')) document.getElementById('dash-omset').textContent = toRupiah(totalOmset);
    if (document.getElementById('dash-profit')) document.getElementById('dash-profit').textContent = toRupiah(totalProfit);
    if (document.getElementById('dash-transaksi')) document.getElementById('dash-transaksi').textContent = totalTrx;
    if (document.getElementById('dash-items')) document.getElementById('dash-items').innerHTML = `${totalItems}`;
    const sortedProduk = Object.entries(produkCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    renderChart(sortedProduk.map(p => p[0]), sortedProduk.map(p => p[1]));
    renderRiwayatTable();
}

function renderChart(labels, values) {
    if (typeof Chart === 'undefined') return;
    const ctx = document.getElementById('chartProdukTerlaris'); if (!ctx) return;
    if (chartInstance) chartInstance.destroy();
    if (labels.length === 0) { labels = ["Belum ada data"]; values = [0]; }
    const isLight = globalSettings.tema === 'light-blue';
    const tickColor = isLight ? '#475569' : '#8b95a5';
    const gridColor = isLight ? '#e2e8f0' : '#2c313d';
    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: { labels: labels, datasets: [{ label: 'Qty Terjual', data: values, backgroundColor: '#1971c2', borderRadius: 6 }] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { color: tickColor, font: { family: 'Inter', size: 10 } } },
                y: { grid: { color: gridColor }, ticks: { color: tickColor, font: { family: 'Inter', size: 10 }, precision: 0 } }
            }
        }
    });
}

function renderRiwayatTable() {
    const tbody = document.getElementById('riwayat-list'); if (!tbody) return;
    tbody.innerHTML = dataPenjualanTerfilter.map(trx => {
        const itemsStr = Array.isArray(trx.items) ? trx.items.map(i => `${escapeHTML(i.nama)} (${i.qty}x)`).join(', ') : '';
        const pendingBadge = trx.isOfflinePending
            ? `<span class="inline-flex items-center gap-1 ml-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-bold" title="Menunggu sinkronisasi offline">${SVG_ICONS.clock}<span>Offline</span></span>`
            : '';
        return `
        <tr class="hover:bg-dark-5/40 border-b border-dark-4">
            <td class="px-6 py-4 text-xs">${formatTanggal(trx.waktu || trx.waktuLokal)}${pendingBadge}</td>
            <td class="px-6 py-4 text-xs text-gray-200 max-w-[200px] truncate">${trx.tipe === 'pelunasan_piutang' ? '<i>Pembayaran Kasbon</i>' : itemsStr}</td>
            <td class="px-6 py-4 text-xs font-bold"><span class="px-2.5 py-1 bg-dark-5 rounded border border-dark-4">${escapeHTML(trx.metodePembayaran)}</span></td>
            <td class="px-6 py-4 text-sm text-green-400 font-black">${toRupiah(trx.totalAkhir)}</td>
            <td class="px-6 py-4 text-right">
                <button onclick="window.reprintTrx('${escapeJS(trx.id || trx.localId)}')" class="px-3 py-1.5 bg-dark-5 hover:bg-dark-4 text-white text-xs rounded-lg font-bold shadow inline-flex items-center gap-1.5 transition-colors">
                    ${SVG_ICONS.printer}<span>Struk</span>
                </button>
            </td>
        </tr>`;
    }).join('');
}

function renderShiftLogs() {
    const tbody = document.getElementById('shift-log-list'); if (!tbody) return;
    tbody.innerHTML = dataShiftAll.map(s => `<tr class="hover:bg-dark-5/40 border-b border-dark-4"><td class="px-5 py-3"><p class="font-bold text-xs text-gray-200">${escapeHTML((s.namaKasir || 'Unknown').toUpperCase())}</p><p class="text-[10px] text-dark-2 mt-0.5">${formatTanggal(s.waktuBuka)}</p></td><td class="px-5 py-3 text-xs text-dark-1">${toRupiah(s.modalAwal)}</td><td class="px-5 py-3 text-xs text-green-400 font-bold">${toRupiah(s.totalPenjualan || 0)}</td><td class="px-5 py-3 text-xs text-dark-1">${s.status === 'buka' ? '-' : toRupiah(s.uangFisikAktual)}</td><td class="px-5 py-3">${s.status === 'buka' ? '<span class="text-green-400 font-bold bg-green-950/30 px-2 py-0.5 rounded border border-green-900 text-[10px] animate-pulse">AKTIF</span>' : ((s.selisih || 0) === 0 ? '<span class="text-green-400 font-bold text-xs">Pas</span>' : ((s.selisih || 0) > 0 ? `<span class="text-blue-400 font-bold text-xs">+${toRupiah(s.selisih || 0)}</span>` : `<span class="text-red-400 font-bold text-xs">${toRupiah(s.selisih || 0)}</span>`))}</td></tr>`).join('');
}

function renderPemasokList() {
    const container = document.getElementById('pemasok-list'); if (!container) return;
    if (databasePemasok.length === 0) {
        container.innerHTML = `<div class="col-span-full flex flex-col items-center justify-center py-8 text-dark-2"><div class="opacity-40 mb-1.5">${SVG_ICONS.building}</div><p class="text-xs italic">Belum ada data Pemasok. Silakan tambahkan.</p></div>`;
        return;
    }
    container.innerHTML = databasePemasok.map(p => `
    <div class="bg-dark-6 p-4 rounded-xl border border-dark-4 flex flex-col justify-between shadow-sm hover:border-dark-3 transition-colors">
        <div>
            <div class="flex items-start gap-2.5 mb-2">
                <div class="w-8 h-8 rounded-lg bg-mantine-blue/15 text-mantine-blue flex items-center justify-center shrink-0 mt-0.5">${SVG_ICONS.building}</div>
                <div class="min-w-0 flex-1">
                    <h3 class="font-bold text-gray-100 text-sm truncate">${escapeHTML(p.nama)}</h3>
                    ${p.kontak ? `<p class="text-xs text-dark-2 mt-1 flex items-center gap-1.5">${SVG_ICONS.phone}<span class="truncate">${escapeHTML(p.kontak)}</span></p>` : ''}
                </div>
            </div>
            ${p.info ? `<p class="text-[11px] text-dark-3 mt-2 pt-2 border-t border-dark-5/60 italic flex items-start gap-1.5">${SVG_ICONS.info}<span>${escapeHTML(p.info)}</span></p>` : ''}
        </div>
        <div class="flex gap-2 mt-4 pt-3 border-t border-dark-5">
            <button onclick="window.editPemasok('${escapeJS(p.id)}')" class="flex-1 py-1.5 bg-dark-5 hover:bg-dark-4 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5">${SVG_ICONS.edit}<span>Ubah</span></button>
            <button onclick="window.hapusPemasok('${escapeJS(p.id)}')" class="flex-1 py-1.5 bg-red-950/20 text-red-400 border border-red-900/50 hover:bg-red-900/40 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5">${SVG_ICONS.trash}<span>Hapus</span></button>
        </div>
    </div>`).join('');
}

function renderPemasokDropdown() {
    const select = document.getElementById('item-supplier'); if (!select) return;
    const currentVal = select.value;
    select.innerHTML = `<option value="">-- Tanpa Pemasok --</option>` + databasePemasok.map(p => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.nama)}</option>`).join('');
    if (currentVal) select.value = currentVal;
}

function renderAdminVouchers() {
    const tbody = document.getElementById('admin-voucher-list'); if (!tbody) return;
    const vouchers = globalSettings.vouchers || {}; const keys = Object.keys(vouchers);
    if (keys.length === 0) { tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-dark-2 italic">Belum ada voucher aktif.</td></tr>`; return; }
    tbody.innerHTML = keys.map(k => {
        const v = vouchers[k]; const label = v.type === 'percent' ? `${v.value}%` : toRupiah(v.value);
        return `<tr class="hover:bg-dark-7 border-b border-dark-5 transition-colors"><td class="py-3 px-4 font-bold text-pink-400">${escapeHTML(k)}</td><td class="py-3 px-4 text-dark-1 uppercase text-[10px] font-bold">${v.type}</td><td class="py-3 px-4 font-black text-gray-100">${label}</td><td class="py-3 px-4 text-right"><button type="button" onclick="window.hapusVoucherAdmin('${escapeJS(k)}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-900/30 text-red-400 font-bold rounded-lg hover:bg-red-900/50 text-xs transition-colors">${SVG_ICONS.trash}<span>Hapus</span></button></td></tr>`;
    }).join('');
}

window.showActiveMemberUI = function() {
    if (!activeMember) return;
    document.getElementById('member-select-zone')?.classList.add('hidden');
    document.getElementById('member-active-zone')?.classList.remove('hidden');
    document.getElementById('btn-remove-member')?.classList.remove('hidden');
    const nameEl = document.getElementById('member-active-name');
    if (nameEl) nameEl.innerHTML = `<span class="inline-flex items-center gap-1.5">${SVG_ICONS.star}<span>${escapeHTML(String(activeMember.nama || 'Pelanggan').toUpperCase())}</span></span>`;
    if (document.getElementById('member-active-points')) document.getElementById('member-active-points').textContent = `Poin: ${activeMember.poin || 0} | Hutang: ${toRupiah(activeMember.hutang || 0)}`;
    window.renderKeranjang();
};

window.switchCartTab = (tabName) => {
    const paneList = document.getElementById('cart-pane-list'), panePay = document.getElementById('cart-pane-pay');
    const btnList = document.getElementById('tab-cart-list-btn'), btnPay = document.getElementById('tab-cart-pay-btn');
    const activeClass = "flex-1 py-3 md:py-2.5 text-[11px] uppercase tracking-wider font-bold text-mantine-blue border-b-2 border-mantine-blue flex items-center justify-center gap-1.5 transition-colors focus:outline-none";
    const inactiveClass = "flex-1 py-3 md:py-2.5 text-[11px] uppercase tracking-wider font-bold text-dark-2 border-b-2 border-transparent hover:text-gray-200 flex items-center justify-center gap-1.5 transition-colors focus:outline-none";

    if (tabName === 'list') {
        paneList?.classList.remove('hidden'); paneList?.classList.add('flex');
        panePay?.classList.add('hidden'); panePay?.classList.remove('flex');
        if (btnList) btnList.className = activeClass;
        if (btnPay) btnPay.className = inactiveClass;
    } else {
        panePay?.classList.remove('hidden'); panePay?.classList.add('flex');
        paneList?.classList.add('hidden'); paneList?.classList.remove('flex');
        if (btnPay) btnPay.className = activeClass;
        if (btnList) btnList.className = inactiveClass;
        if (selectedPaymentMethod === 'Tunai') setTimeout(() => document.getElementById('cash-paid')?.focus(), 100);
    }
};

// ==========================================
// 8. OFFLINE SYNC (INDEXED DB)
// ==========================================
const OFFLINE_DB_NAME = "POS_Offline_Database", OFFLINE_STORE_NAME = "pending_transactions";

function initIndexedDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(OFFLINE_DB_NAME, 1);
        request.onupgradeneeded = (e) => {
            const idb = e.target.result;
            if (!idb.objectStoreNames.contains(OFFLINE_STORE_NAME)) {
                idb.createObjectStore(OFFLINE_STORE_NAME, { keyPath: "localId", autoIncrement: true });
            }
        };
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
    });
}

async function loadOfflineTransactions() {
    if (!window.indexedDB) return [];
    try {
        const idb = await initIndexedDB();
        const req = idb.transaction(OFFLINE_STORE_NAME, "readonly").objectStore(OFFLINE_STORE_NAME).getAll();
        return await new Promise(resolve => {
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => resolve([]);
        });
    } catch (e) { console.error(e); return []; }
}

async function saveTransactionOffline(saleData) {
    try {
        const idb = await initIndexedDB();
        return await new Promise((resolve) => {
            const tx = idb.transaction(OFFLINE_STORE_NAME, "readwrite");
            tx.objectStore(OFFLINE_STORE_NAME).add(saleData);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        });
    } catch (e) { console.error(e); return false; }
}

async function syncOfflineTransactions() {
    if (!navigator.onLine || isSyncingOffline) return;
    const indicator = document.getElementById('offline-indicator');
    if (indicator) indicator.classList.add('hidden');
    isSyncingOffline = true;
    try {
        const idb = await initIndexedDB();
        const pendingSales = await new Promise((resolve, reject) => {
            const request = idb.transaction(OFFLINE_STORE_NAME, "readonly").objectStore(OFFLINE_STORE_NAME).getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = (err) => reject(err);
        });

        let successCount = 0;
        let hasPiutangChange = false;
        let syncedIds = [];

        if (pendingSales.length > 0) {
            for (const sale of pendingSales) {
                try {
                    const localId = sale.localId;
                    delete sale.localId;
                    delete sale.isOfflinePending;
                    const tunaiMasukLaci = sale.tunaiMasukLaci || 0;
                    delete sale.tunaiMasukLaci;
                    sale.waktu = sale.waktuLokal ? new Date(sale.waktuLokal) : serverTimestamp();
                    await addDoc(salesRef, sale);
                    if (sale.tipe === "pelunasan_piutang") {
                        hasPiutangChange = true;
                        await updateDoc(doc(db, "members", sale.memberId), { hutang: increment(-sale.totalAkhir) });
                        if (sale.shiftId) await updateDoc(doc(db, "shift", sale.shiftId), { totalTunai: increment(tunaiMasukLaci) });
                    } else {
                        for (const item of (sale.items || [])) {
                            try { await updateDoc(doc(db, "barang", item.id), { stok: increment(-item.qty) }); } catch (e) {}
                        }
                        if (sale.memberId && sale.metodePembayaran === "Kasbon") {
                            hasPiutangChange = true;
                            await updateDoc(doc(db, "members", sale.memberId), { hutang: increment(sale.totalAkhir) });
                        } else if (sale.memberId && sale.metodePembayaran !== "Kasbon") {
                            const addPoin = Math.floor(sale.totalAkhir / (globalSettings.kelipatanPoin || 10000));
                            if (addPoin > 0) await updateDoc(doc(db, "members", sale.memberId), { poin: increment(addPoin) });
                        }
                        if (sale.shiftId) await updateDoc(doc(db, "shift", sale.shiftId), { totalPenjualan: increment(sale.totalAkhir), totalTunai: increment(tunaiMasukLaci) });
                    }
                    syncedIds.push(localId);
                    successCount++;
                } catch (e) { console.error(e); }
            }
        }

        if (syncedIds.length > 0) {
            await new Promise((resolve, reject) => {
                const deleteTx = idb.transaction(OFFLINE_STORE_NAME, "readwrite");
                syncedIds.forEach(id => deleteTx.objectStore(OFFLINE_STORE_NAME).delete(id));
                deleteTx.oncomplete = () => resolve();
                deleteTx.onerror = (err) => reject(err);
            });
        }

        // Bersihkan sisa log audit lama jika masih tersimpan di perangkat
        localStorage.removeItem('pos_offline_logs');

        if (successCount > 0) {
            loadedFlags.sales = false;
            if (hasPiutangChange) loadedFlags.piutang = false;
            alert(`Koneksi Stabil! ${successCount} data offline berhasil diunggah.`);
        }
        applyFiltersAndStats();
    } catch (e) {
        console.error(e);
    } finally {
        isSyncingOffline = false;
    }
}

window.addEventListener('online', syncOfflineTransactions);
window.addEventListener('offline', () => {
    const indicator = document.getElementById('offline-indicator');
    if (indicator) indicator.classList.remove('hidden');
    applyFiltersAndStats();
});

// ==========================================
// 9. LAIN-LAIN (Printer, Rekaman Log, Voice, dll)
// ==========================================
async function logActivity() {
    // Dinonaktifkan untuk menghemat kuota Reads & Writes Firebase
    return;
}

let barcodeBuffer = "", barcodeTimeout = null, isProcessingBarcode = false;
document.addEventListener("keydown", async (e) => {
    if (e.target.tagName === 'INPUT' && e.target.id !== 'kasir-search') return;
    if (e.key === 'Enter' && barcodeBuffer.length > 0) {
        e.preventDefault();
        if (isProcessingBarcode) return;
        isProcessingBarcode = true;
        const cleanBuffer = barcodeBuffer.trim().toLowerCase();
        const b = databaseBarang.find(x => (x.barcode || '').toLowerCase() === cleanBuffer || (x.id || '').toLowerCase() === cleanBuffer);
        if (b) {
            window.tambahKeKeranjang(b.id);
            const searchInput = document.getElementById('kasir-search');
            if (searchInput) { searchInput.value = ""; kataKunciPencarian = ""; kasirItemLimit = 36; renderKatalogKasir(); }
        } else if (e.target.id === 'kasir-search') {
            alert(`Produk dengan Barcode [${barcodeBuffer}] tidak ditemukan.`);
            const searchInput = document.getElementById('kasir-search');
            if (searchInput) searchInput.value = "";
        }
        barcodeBuffer = "";
        setTimeout(() => { isProcessingBarcode = false; }, 100);
    } else {
        if (e.key.length === 1) {
            barcodeBuffer += e.key;
            clearTimeout(barcodeTimeout);
            barcodeTimeout = setTimeout(() => { barcodeBuffer = ""; }, 50);
        }
    }
});

document.getElementById('kasir-search')?.addEventListener('input', (e) => { kataKunciPencarian = e.target.value.toLowerCase(); kasirItemLimit = 36; renderKatalogKasir(); });
document.getElementById('gudang-search')?.addEventListener('input', (e) => { kataKunciGudang = e.target.value.toLowerCase(); gudangItemLimit = 30; renderGudangList(); });
window.loadMoreKasir = () => { kasirItemLimit += 36; renderKatalogKasir(); };
window.loadMoreGudang = () => { gudangItemLimit += 30; renderGudangList(); };
window.setFilterKategori = (cat) => { filterKategoriAktif = cat; kasirItemLimit = 36; renderKatalogKasir(); };

window.toggleSortGudang = () => {
    sortGudangOrder = sortGudangOrder === 'asc' ? 'desc' : 'asc';
    const btn = document.getElementById('btn-sort-gudang');
    if (btn) {
        btn.innerHTML = sortGudangOrder === 'asc'
            ? `<span class="inline-flex items-center gap-1.5">${SVG_ICONS.sortAsc}<span>Urut: A-Z</span></span>`
            : `<span class="inline-flex items-center gap-1.5">${SVG_ICONS.sortDesc}<span>Urut: Z-A</span></span>`;
    }
    gudangItemLimit = 30; renderGudangList();
};

window.startVoiceSearchKasir = () => {
    const btn = document.getElementById('btn-voice-search-kasir'), SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Browser tidak mendukung Pencarian Suara.");
    const recognition = new SpeechRecognition(); recognition.lang = 'id-ID'; recognition.interimResults = false; recognition.maxAlternatives = 1;
    recognition.onstart = function() { if (btn) { btn.classList.add('bg-red-500', 'text-white', 'animate-pulse'); btn.innerHTML = SVG_ICONS.mic; } };
    recognition.onresult = function(event) {
        const speechResult = event.results[0][0].transcript;
        const searchInput = document.getElementById('kasir-search');
        if (searchInput) { searchInput.value = speechResult; kataKunciPencarian = speechResult.toLowerCase(); kasirItemLimit = 36; renderKatalogKasir(); }
    };
    recognition.onerror = function() { if (btn) { btn.classList.remove('bg-red-500', 'text-white', 'animate-pulse'); btn.innerHTML = SVG_ICONS.mic; } };
    recognition.onend = function() { if (btn) { btn.classList.remove('bg-red-500', 'text-white', 'animate-pulse'); btn.innerHTML = SVG_ICONS.mic; } };
    recognition.start();
};

window.startVoiceSearchGudang = () => {
    const btn = document.getElementById('btn-voice-search'), SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Browser tidak mendukung Pencarian Suara.");
    const recognition = new SpeechRecognition(); recognition.lang = 'id-ID'; recognition.interimResults = false; recognition.maxAlternatives = 1;
    recognition.onstart = function() { if (btn) { btn.classList.add('bg-red-500', 'text-white', 'animate-pulse'); btn.innerHTML = SVG_ICONS.mic; } };
    recognition.onresult = function(event) {
        const speechResult = event.results[0][0].transcript;
        const searchInput = document.getElementById('gudang-search');
        if (searchInput) { searchInput.value = speechResult; kataKunciGudang = speechResult.toLowerCase(); gudangItemLimit = 30; renderGudangList(); }
    };
    recognition.onerror = function() { if (btn) { btn.classList.remove('bg-red-500', 'text-white', 'animate-pulse'); btn.innerHTML = SVG_ICONS.mic; } };
    recognition.onend = function() { if (btn) { btn.classList.remove('bg-red-500', 'text-white', 'animate-pulse'); btn.innerHTML = SVG_ICONS.mic; } };
    recognition.start();
};

const pemasokForm = document.getElementById('pemasok-form');
pemasokForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return alert("Butuh internet.");
    const id = document.getElementById('pemasok-id')?.value || '';
    const data = {
        nama: String(document.getElementById('pemasok-nama')?.value || '').trim(),
        kontak: String(document.getElementById('pemasok-kontak')?.value || '').trim(),
        info: String(document.getElementById('pemasok-info')?.value || '').trim()
    };
    const btnSubmit = document.getElementById('btn-submit-pemasok');
    let origText = "Simpan";
    if (btnSubmit) { origText = btnSubmit.textContent; btnSubmit.disabled = true; btnSubmit.textContent = "Menyimpan..."; }
    try {
        if (id) {
            await updateDoc(doc(db, "pemasok", id), data);
            const idx = databasePemasok.findIndex(x => x.id === id);
            if (idx > -1) databasePemasok[idx] = { ...databasePemasok[idx], ...data, id };
            else databasePemasok.push({ id, ...data });
        } else {
            const docRef = await addDoc(collection(db, "pemasok"), data);
            databasePemasok.push({ id: docRef.id, ...data });
        }

        databasePemasok.sort((a, b) => (a.nama || '').localeCompare(b.nama || ''));
        localStorage.setItem("pos_cached_pemasok", JSON.stringify(databasePemasok));
        loadedFlags.pemasok = true;
        renderPemasokList();
        renderPemasokDropdown();
        renderGudangList();

        pemasokForm.reset();
        if (document.getElementById('pemasok-id')) document.getElementById('pemasok-id').value = "";
        document.getElementById('btn-cancel-pemasok')?.classList.add('hidden');
        window.closePemasokModal?.(false);
    } catch (err) {
        alert("Gagal menyimpan Pemasok: " + err.message);
        console.error(err);
    } finally {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.textContent = origText; }
    }
});

window.editPemasok = (id) => {
    const p = databasePemasok.find(x => x.id === id); if (!p) return;
    if (document.getElementById('pemasok-id')) document.getElementById('pemasok-id').value = p.id;
    if (document.getElementById('pemasok-nama')) document.getElementById('pemasok-nama').value = p.nama;
    if (document.getElementById('pemasok-kontak')) document.getElementById('pemasok-kontak').value = p.kontak || "";
    if (document.getElementById('pemasok-info')) document.getElementById('pemasok-info').value = p.info || "";
    document.getElementById('btn-cancel-pemasok')?.classList.remove('hidden');
    if (window.innerWidth < 768) {
        window.openPemasokModal?.(true);
    }
};
window.hapusPemasok = async (id) => {
    if (!navigator.onLine) return alert("Butuh internet.");
    const p = databasePemasok.find(x => x.id === id);
    if (!p) return;

    const ok = await window.showAppConfirm({
        title: "Hapus Pemasok?",
        message: `Hapus pemasok "${p.nama}" dari daftar?`,
        confirmText: "Hapus",
        variant: "danger"
    });

    if (ok) {
        try {
            await deleteDoc(doc(db, "pemasok", id));

            databasePemasok = databasePemasok.filter(x => x.id !== id);
            localStorage.setItem("pos_cached_pemasok", JSON.stringify(databasePemasok));
            renderPemasokList();
            renderPemasokDropdown();
            renderGudangList();

            const editIdEl = document.getElementById('pemasok-id');
            if (editIdEl && editIdEl.value === id) {
                pemasokForm?.reset();
                editIdEl.value = "";
                document.getElementById('btn-cancel-pemasok')?.classList.add('hidden');
                window.closePemasokModal?.(false);
            }
        } catch (e) {
            alert("Gagal menghapus pemasok: " + e.message);
            console.error(e);
        }
    }
};

document.getElementById('btn-cancel-pemasok')?.addEventListener('click', () => {
    pemasokForm?.reset();
    if (document.getElementById('pemasok-id')) document.getElementById('pemasok-id').value = "";
    document.getElementById('btn-cancel-pemasok')?.classList.add('hidden');
    window.closePemasokModal?.(false);
});

document.getElementById('btn-connect-printer')?.addEventListener('click', async () => {
    try {
        const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'] });
        const server = await device.gatt.connect();
        alert(`Berhasil pairing: ${device.name}`);
        try {
            const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
            bluetoothPrintCharacteristic = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb');
            const btnPrinter = document.getElementById('btn-connect-printer');
            if (btnPrinter) {
                btnPrinter.classList.replace('text-dark-1', 'text-green-400');
                btnPrinter.innerHTML = `${SVG_ICONS.printer}<span class="desktop-only">BT Aktif</span>`;
            }
        } catch (e) { console.log("Generic service gagal. Menggunakan Print HTML", e); }
    } catch (e) { alert("Gagal koneksi Bluetooth."); console.error(e); }
});

async function printDirectBluetooth(text) {
    if (!bluetoothPrintCharacteristic) return false;
    try {
        const encoder = new TextEncoder();
        const data = encoder.encode("\x1B\x40" + text + "\n\n\n\n");
        const MAX_CHUNK = 100;
        for (let i = 0; i < data.length; i += MAX_CHUNK) {
            await bluetoothPrintCharacteristic.writeValue(data.slice(i, i + MAX_CHUNK));
        }
        return true;
    } catch (e) { console.error(e); return false; }
}

function padCenter(str, len) {
    str = String(str || '');
    if (str.length >= len) return str;
    const left = Math.floor((len - str.length) / 2);
    const right = len - str.length - left;
    return " ".repeat(left) + str + " ".repeat(right);
}

function formatStrukBT(data) {
    const lineLen = globalSettings.printerSize || 32;
    const lineChar = "-".repeat(lineLen), eqChar = "=".repeat(lineLen);
    let struk = eqChar + "\n" + padCenter(globalSettings.namaToko, lineLen) + "\n" + padCenter(globalSettings.alamatToko, lineLen) + "\n" + lineChar + "\n";
    let tglStruk = new Date();
    if (data.waktu && data.waktu.seconds) tglStruk = new Date(data.waktu.seconds * 1000);
    else if (data.waktuLokal) tglStruk = new Date(data.waktuLokal);
    else if (data.waktu) tglStruk = new Date(data.waktu);
    struk += `ID   : ${data.id}\nWaktu: ${tglStruk.toLocaleString('id-ID')}\nKasir: ${data.namaKasir.toUpperCase()}\n` + lineChar + "\n";
    data.items.forEach(i => { struk += `${i.nama}\n${i.qty} x ${toRupiah(i.harga)} = ${toRupiah(i.qty * i.harga)}\n`; });
    struk += lineChar + "\n" + `Subtotal : ${toRupiah(data.subtotal)}\nDiskon   : -${toRupiah(data.diskon)}\n`;
    if ((data.pajak || 0) > 0) struk += `Pajak    : +${toRupiah(data.pajak)}\n`;
    if ((data.serviceCharge || 0) > 0) struk += `Service  : +${toRupiah(data.serviceCharge)}\n`;
    struk += `TOTAL    : ${toRupiah(data.totalAkhir)}\nBayar    : ${toRupiah(data.uangBayar)}\nKembali  : ${toRupiah(data.kembalian)}\n`;
    if (data.memberName) struk += `\nMember   : ${data.memberName.toUpperCase()}\n`;
    struk += lineChar + "\n" + padCenter(globalSettings.footerStruk, lineLen) + "\n\n\n\n";
    return struk;
}

window.cetakStrukThermal = function(data) {
    const printArea = document.getElementById('print-area'); if (!printArea) return;
    if (!document.getElementById('pos-print-css')) {
        const style = document.createElement('style'); style.id = 'pos-print-css';
        style.innerHTML = `@media print { body * { visibility: hidden !important; } #print-area, #print-area * { visibility: visible !important; color: black !important; } #print-area { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 0; } }`;
        document.head.appendChild(style);
    }
    let tglStruk = new Date();
    if (data.waktu && data.waktu.seconds) tglStruk = new Date(data.waktu.seconds * 1000);
    else if (data.waktuLokal) tglStruk = new Date(data.waktuLokal);
    else if (data.waktu) tglStruk = new Date(data.waktu);
    printArea.innerHTML = `<div style="font-family:monospace; color:black; max-width:300px; margin:0 auto; padding:10px;"><div style="text-align:center; margin-bottom:10px;"><h3 style="margin:0; font-size:16px; font-weight:bold;">${escapeHTML(globalSettings.namaToko)}</h3><p style="margin:2px 0; font-size:10px;">${escapeHTML(globalSettings.alamatToko)}</p></div><div style="border-top:1px dashed black; margin:8px 0;"></div><div style="font-size:10px; margin-bottom:8px;"><div style="display:flex; justify-content:space-between;"><span>Trx ID:</span> <span>${escapeHTML(data.id || 'OFFLINE')}</span></div><div style="display:flex; justify-content:space-between;"><span>Waktu:</span> <span>${tglStruk.toLocaleString('id-ID')}</span></div><div style="display:flex; justify-content:space-between;"><span>Kasir:</span> <span>${escapeHTML(data.namaKasir ? data.namaKasir.toUpperCase() : 'SISTEM')}</span></div></div><div style="border-top:1px dashed black; margin:8px 0;"></div><div style="margin-bottom:8px;">${(data.items || []).map(i => `<div style="margin-bottom:4px;"><div style="font-size:10px; font-weight:bold;">${escapeHTML(i.nama || 'Item')}</div><div style="display:flex; justify-content:space-between; font-size:10px;"><span>${i.qty} x ${toRupiah(i.harga)}</span><span>${toRupiah((i.harga || 0) * i.qty)}</span></div></div>`).join('')}</div><div style="border-top:1px dashed black; margin:8px 0;"></div><div style="font-size:10px;"><div style="display:flex; justify-content:space-between; margin-bottom:2px;"><span>Subtotal:</span><span>${toRupiah(data.subtotal)}</span></div><div style="display:flex; justify-content:space-between; margin-bottom:2px;"><span>Diskon:</span><span>-${toRupiah(data.diskon)}</span></div>${(data.pajak || 0) > 0 ? `<div style="display:flex; justify-content:space-between; margin-bottom:2px;"><span>Pajak:</span><span>+${toRupiah(data.pajak)}</span></div>` : ''}${(data.serviceCharge || 0) > 0 ? `<div style="display:flex; justify-content:space-between; margin-bottom:2px;"><span>Service:</span><span>+${toRupiah(data.serviceCharge)}</span></div>` : ''}<div style="display:flex; justify-content:space-between; font-weight:bold; font-size:12px; margin-top:4px; margin-bottom:4px;"><span>Total:</span><span>${toRupiah(data.totalAkhir)}</span></div><div style="border-top:1px dashed black; margin:6px 0;"></div><div style="display:flex; justify-content:space-between; margin-bottom:2px;"><span>Bayar (${escapeHTML(data.metodePembayaran || 'Tunai')}):</span><span>${toRupiah(data.uangBayar)}</span></div><div style="display:flex; justify-content:space-between;"><span>Kembali:</span><span>${toRupiah(data.kembalian)}</span></div></div>${data.memberName ? `<div style="border-top:1px dashed black; margin:8px 0;"></div><div style="font-size:10px; text-align:center;"><p style="margin:2px 0;">Member: <strong>${escapeHTML(data.memberName.toUpperCase())}</strong></p></div>` : ''}<div style="border-top:1px dashed black; margin:8px 0;"></div><div style="text-align:center; font-size:10px; margin-top:10px;"><p style="margin:0; font-weight:bold;">${escapeHTML(globalSettings.footerStruk)}</p></div></div>`;
    printArea.classList.remove('hidden');
    setTimeout(() => { window.print(); }, 250);
};
window.addEventListener('afterprint', () => { document.getElementById('print-area')?.classList.add('hidden'); });

window.reprintTrx = async (id) => {
    const localTrx = dataPenjualanTerfilter.find(t => t.localId == id || t.id == id);
    if (localTrx) {
        window.cetakStrukThermal(localTrx);
    } else {
        if (!navigator.onLine) return alert("Peringatan: Butuh internet.");
        try {
            const docSnap = await getDoc(doc(db, "penjualan", id));
            if (docSnap.exists()) { window.cetakStrukThermal(docSnap.data()); }
        } catch (e) { alert("Data tidak ditemukan."); console.error(e); }
    }
};

function updateShiftUI(isActive) {
    const w = document.getElementById('shift-status-widget');
    if (!w) return;

    document.getElementById('kasir-core-content')?.classList.remove('opacity-40', 'pointer-events-none');

    const lockTargets = [
        document.getElementById('kasir-search')?.closest('.bg-dark-6'),
        document.getElementById('kasir-categories'),
        document.getElementById('kasir-katalog'),
        document.getElementById('kasir-cart-content')
    ];

    if (isActive) {
        const namaKasirAman = (auth.currentUser?.email || 'kasir@toko.com').split('@')[0].toUpperCase();
        w.className = "bg-green-900/20 border border-green-800/50 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-300 xl:max-w-[24rem] w-full shadow-sm";
        w.innerHTML = `<div class="text-sm text-green-400"><p class="font-bold flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block"></span> Aktif: ${escapeHTML(namaKasirAman)}</p><p class="text-green-500/80 mt-1 text-[10px] font-medium">Laci: ${toRupiah((activeShiftSession.modalAwal || 0) + (activeShiftSession.totalTunai || 0))} | Omset: ${toRupiah(activeShiftSession.totalPenjualan || 0)}</p></div><button onclick="window.triggerTutupShift()" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-gray-100 bg-dark-5 hover:bg-red-500 hover:text-white transition-all rounded-lg border border-dark-4 hover:border-red-600 shadow shrink-0">${SVG_ICONS.lock}<span>Tutup</span></button>`;
        lockTargets.forEach(el => el?.classList.remove('opacity-40', 'pointer-events-none'));
    } else {
        w.className = "bg-dark-8 border border-dark-4 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-300 xl:max-w-[24rem] w-full shadow-sm";
        w.innerHTML = `<div class="text-sm text-dark-0"><p class="font-bold flex items-center gap-1.5">${SVG_ICONS.lock}<span>Sesi Ditutup</span></p><p class="text-dark-2 mt-0.5 text-[10px]">Buka shift untuk transaksi.</p></div><button onclick="window.triggerBukaShift()" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-mantine-blue hover:bg-mantine-hover rounded-lg shadow-md shadow-mantine-blue/20 transition-all shrink-0">${SVG_ICONS.unlock}<span>Buka Sesi</span></button>`;
        lockTargets.forEach(el => el?.classList.add('opacity-40', 'pointer-events-none'));
    }
}

onAuthStateChanged(auth, async (user) => {
    document.getElementById('auth-loading')?.classList.add('hidden');
    if (user) {
        currentUserId = user.uid;
        document.getElementById('login-screen')?.classList.add('hidden');
        document.getElementById('app-screen')?.classList.remove('hidden');
        window.renderKeranjang(); renderKatalogKasir(); renderGudangList();

        if (navigator.onLine) {
            try {
                const userDocSnap = await getDoc(doc(db, "pengguna", user.uid));
                if (userDocSnap.exists()) {
                    currentUserRole = userDocSnap.data().role || "kasir";
                } else {
                    currentUserRole = "kasir";
                    await setDoc(doc(db, "pengguna", user.uid), {
                        email: user.email, role: "kasir", nama: (user.email || 'kasir@toko.com').split('@')[0]
                    });
                }
            } catch (e) { currentUserRole = "kasir"; }
        } else {
            currentUserRole = "kasir";
        }

        stopRealtimeListeners(); applyRoleAccess(); initRealtimeListeners();
        checkActiveShift(user.uid); window.updateHoldBadge();
        syncOfflineTransactions();
        if (activeMember) window.showActiveMemberUI();
        if (!navigator.onLine) renderPiutangList();
    } else {
        document.getElementById('app-screen')?.classList.add('hidden');
        document.getElementById('login-screen')?.classList.remove('hidden');
        stopRealtimeListeners();
    }
});

document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return alert("Butuh internet!");
    try {
        await signInWithEmailAndPassword(auth, String(document.getElementById('login-email')?.value || '').trim(), String(document.getElementById('login-password')?.value || ''));
        e.target.reset();
    } catch (e) { alert("Login Gagal!"); console.error(e); }
});

document.getElementById('btn-logout')?.addEventListener('click', async () => {
    if (activeShiftSession) return alert("Tutup shift kasir sebelum keluar!");
    const ok = await window.showAppConfirm({
        title: "Keluar dari Sistem?",
        message: "Sesi login Anda akan diakhiri dan Anda perlu masuk kembali untuk mengakses POSPRO.",
        confirmText: "Ya, Keluar",
        variant: "danger"
    });
    if (ok) {
        stopRealtimeListeners();
        try { await signOut(auth); } catch (e) { console.error(e); }
        finally {
            window.isAdminAuthorizedSession = false;
            localStorage.clear();
            location.reload();
        }
    }
});

['tab-dashboard-btn', 'tab-kasir-btn', 'tab-gudang-btn', 'tab-pemasok-btn', 'tab-piutang-btn', 'tab-riwayat-btn', 'tab-pengaturan-btn'].forEach(btnId => {
    document.getElementById(btnId)?.addEventListener('click', () => { switchTab(btnId.replace('tab-', '').replace('-btn', '')); });
});

function switchTab(id) {
    const tabsBtns = document.querySelectorAll('.nav-tab');
    const contents = document.querySelectorAll('.tab-content');
    contents.forEach(c => c.classList.add('hidden'));
    tabsBtns.forEach(t => {
        t.classList.remove('border-b-2', 'border-mantine-blue', 'text-mantine-blue');
        t.classList.add('border-transparent', 'text-dark-1');
    });
    document.getElementById(`tab-${id}`)?.classList.remove('hidden');
    const targetBtn = document.getElementById(`tab-${id}-btn`);
    if (targetBtn) {
        targetBtn.classList.remove('border-transparent', 'text-dark-1');
        targetBtn.classList.add('border-b-2', 'border-mantine-blue', 'text-mantine-blue');
    }
    if (id === 'dashboard') {
        window.loadRiwayatPenjualan?.(false);
        window.loadShiftLogs?.(false);
        if (chartInstance) setTimeout(() => chartInstance.update(), 100);
    } else if (id === 'riwayat') {
        window.loadRiwayatPenjualan?.(false);
    } else if (id === 'piutang') {
        renderPiutangList();
        window.loadPiutangMembers?.(false);
    } else if (id === 'pemasok' || id === 'gudang') {
        window.loadPemasok?.(false);
    }
}

function applyRoleAccess() {
    ['tab-dashboard-btn', 'tab-gudang-btn', 'tab-pemasok-btn', 'tab-pengaturan-btn', 'admin-shift-log-section'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', currentUserRole !== "admin");
    });
    switchTab('kasir');
}

function checkActiveShift(uid) {
    if (unsubscribeActiveShift) { unsubscribeActiveShift(); unsubscribeActiveShift = null; }

    if (activeShiftSession && activeShiftSession.userId !== uid) {
        activeShiftSession = null;
        localStorage.removeItem("pos_cached_shift");
    }

    updateShiftUI(Boolean(activeShiftSession && activeShiftSession.status === "buka"));

    unsubscribeActiveShift = onSnapshot(
        query(shiftsRef, where("userId", "==", uid), where("status", "==", "buka"), limit(1)),
        (snapshot) => {
            if (!snapshot.empty) {
                snapshot.forEach(doc => { activeShiftSession = { id: doc.id, ...doc.data() }; });
                localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
                updateShiftUI(true);
            } else if (navigator.onLine) {
                activeShiftSession = null;
                localStorage.removeItem("pos_cached_shift");
                updateShiftUI(false);
            }
        },
        (error) => {
            console.warn("Shift Listener terputus", error);
            updateShiftUI(Boolean(activeShiftSession));
        }
    );
}

window.triggerBukaShift = () => {
    document.getElementById('shift-modal-title').textContent = "Buka Shift Kasir";
    document.getElementById('shift-input-label').textContent = "Uang Modal Fisik di Laci (Rp)";
    const btnClose = document.getElementById('btn-close-shift-modal');
    if (btnClose) {
        btnClose.classList.remove('hidden');
        btnClose.onclick = () => document.getElementById('shift-modal')?.classList.add('hidden');
    }
    document.getElementById('btn-shift-submit').textContent = "Buka Sesi";
    const form = document.getElementById('shift-form');
    if (!form) return;
    form.reset();
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (!navigator.onLine) return alert("Peringatan: Koneksi internet dibutuhkan.");
        const btnSubmit = document.getElementById('btn-shift-submit');
        if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.textContent = "Menyimpan..."; }
        try {
            const val = Math.round(Math.max(0, parseInputRibuan(document.getElementById('shift-cash-input')?.value)));
            const namaKasirAman = (auth.currentUser?.email || 'kasir@toko.com').split('@')[0];
            const docRef = await addDoc(shiftsRef, { userId: currentUserId, namaKasir: namaKasirAman, waktuBuka: serverTimestamp(), modalAwal: val, totalPenjualan: 0, totalTunai: 0, status: "buka" });
            activeShiftSession = { id: docRef.id, userId: currentUserId, namaKasir: namaKasirAman, modalAwal: val, totalPenjualan: 0, totalTunai: 0, status: "buka" };
            localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
            await logActivity("SHIFT_BUKA", `Modal ${toRupiah(val)}`);
            document.getElementById('shift-modal')?.classList.add('hidden');
            updateShiftUI(true);
        } catch (err) {
            alert("Error: " + err.message);
            console.error(err);
        } finally {
            if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.textContent = "Buka Sesi"; }
            form.reset();
        }
    };
    document.getElementById('shift-modal')?.classList.remove('hidden');
    setTimeout(() => document.getElementById('shift-cash-input')?.focus(), 100);
};

window.triggerTutupShift = () => {
    document.getElementById('shift-modal-title').textContent = "Z-Report (Tutup Shift)";
    document.getElementById('shift-input-label').textContent = "Uang Fisik Aktual di Laci (Rp)";
    document.getElementById('btn-close-shift-modal')?.classList.remove('hidden');
    document.getElementById('btn-shift-submit').textContent = "Tutup Shift";
    const btnClose = document.getElementById('btn-close-shift-modal');
    if (btnClose) btnClose.onclick = () => document.getElementById('shift-modal')?.classList.add('hidden');
    const form = document.getElementById('shift-form'); if (!form) return;
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (!navigator.onLine) return alert("Peringatan: Koneksi internet dibutuhkan.");
        const btnSubmit = document.getElementById('btn-shift-submit');
        if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.textContent = "Validasi..."; }
        try {
            const val = Math.round(Math.max(0, parseInputRibuan(document.getElementById('shift-cash-input')?.value)));
            const selisih = Math.round(val - (activeShiftSession.modalAwal + (activeShiftSession.totalTunai || 0)));
            await updateDoc(doc(db, "shift", activeShiftSession.id), { waktuTutup: serverTimestamp(), uangFisikAktual: val, selisih: selisih, status: "tutup" });
            await logActivity("SHIFT_TUTUP", `Tutup Shift. Selisih laci: ${toRupiah(selisih)}`);
            alert(`Shift Berhasil Ditutup. Selisih Laci: ${toRupiah(selisih)}`);
            document.getElementById('shift-modal')?.classList.add('hidden');
            activeShiftSession = null;
            localStorage.removeItem("pos_cached_shift");
            updateShiftUI(false);
        } catch (e) { alert("Error: " + e.message); console.error(e); }
        finally { if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.textContent = "Tutup Shift"; } form.reset(); }
    };
    document.getElementById('shift-modal')?.classList.remove('hidden');
};

window.tambahVoucherAdmin = async () => {
    const code = String(document.getElementById('new-voucher-code')?.value || '').trim().toUpperCase();
    const type = document.getElementById('new-voucher-type')?.value;
    const val = parseInputRibuan(document.getElementById('new-voucher-value')?.value);
    if (!code || isNaN(val) || val <= 0) return alert("Data voucher tidak valid!");
    let currentVouchers = { ...(globalSettings.vouchers || {}) };
    currentVouchers[code] = { type: type, value: val };
    try {
        globalSettings.vouchers = currentVouchers; renderAdminVouchers();
        await setDoc(doc(db, "pengaturan", "global"), { vouchers: currentVouchers }, { merge: true });
        if (document.getElementById('new-voucher-code')) document.getElementById('new-voucher-code').value = "";
        if (document.getElementById('new-voucher-value')) document.getElementById('new-voucher-value').value = "";
        alert("Voucher berhasil ditambahkan!");
    } catch (e) { alert("Gagal menyimpan voucher."); console.error(e); }
};

window.hapusVoucherAdmin = async (code) => {
    const ok = await window.showAppConfirm({
        title: "Hapus Voucher?",
        message: `Hapus kode voucher "${code}" dari sistem?`,
        confirmText: "Hapus",
        variant: "danger"
    });
    if (!ok) return;
    let currentVouchers = { ...(globalSettings.vouchers || {}) };
    delete currentVouchers[code];
    try {
        globalSettings.vouchers = currentVouchers; renderAdminVouchers();
        await setDoc(doc(db, "pengaturan", "global"), { vouchers: currentVouchers }, { merge: true });
    } catch (e) { alert("Gagal menghapus voucher."); console.error(e); }
};

window.setQuickCash = (amount) => {
    const cashInput = document.getElementById('cash-paid'); if (!cashInput) return;
    if (amount === 'pas') { cashInput.value = formatInputRibuan(globalGrandTotal); }
    else if (amount === 'clear') { cashInput.value = ""; }
    else { cashInput.value = formatInputRibuan(amount); }
    window.hitungUangKembalian();
};

const itemForm = document.getElementById('item-form');
itemForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return alert("Peringatan: Butuh internet.");
    const idInput = document.getElementById('item-id');
    const barcodeInputEl = document.getElementById('item-barcode');
    const id = idInput ? idInput.value : '';
    const barcodeInput = barcodeInputEl ? barcodeInputEl.value.trim() : '';
    if (barcodeInput !== "") {
        const isDuplicate = databaseBarang.find(x => (x.barcode || '').toLowerCase() === barcodeInput.toLowerCase() && x.id !== id);
        if (isDuplicate) return alert(`Barcode sudah dipakai: ${isDuplicate.nama}`);
    }
    const btnSubmit = document.getElementById('btn-submit');
    let origText = "";
    if (btnSubmit) { origText = btnSubmit.textContent; btnSubmit.disabled = true; btnSubmit.textContent = "Menyimpan..."; }
    try {
        const rawCost = Math.max(0, parseInputRibuan(document.getElementById('item-cost')?.value));
        const rawHrg = Math.max(0, parseInputRibuan(document.getElementById('item-price')?.value));
        const rawStk = Math.max(0, parseInputRibuan(document.getElementById('item-stock')?.value));
        const nName = String(document.getElementById('item-name')?.value || '').trim() || 'Barang Baru';
        const nCat = String(document.getElementById('item-category')?.value || '').trim() || 'Umum';
        const supId = document.getElementById('item-supplier')?.value || "";
        const nNotes = String(document.getElementById('item-notes')?.value || '').trim() || '';
        const data = { barcode: barcodeInput, nama: nName, kategori: nCat, catatan: nNotes, cost: Math.round(rawCost), harga: Math.round(rawHrg), stok: rawStk, supplierId: supId };

        if (id) {
            await updateDoc(doc(db, "barang", id), data);
            const idx = databaseBarang.findIndex(x => x.id === id);
            if (idx > -1) databaseBarang[idx] = { ...databaseBarang[idx], ...data, id };
            else databaseBarang.push({ id, ...data });
        } else {
            const docRef = await addDoc(itemsRef, data);
            databaseBarang.push({ id: docRef.id, ...data });
        }

        databaseBarang.sort((a, b) => (a.nama || '').localeCompare(b.nama || ''));
        localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));
        localStorage.setItem("pos_cached_items_time", String(Date.now()));
        renderKatalogKasir();
        renderGudangList();

        document.getElementById('item-form')?.reset();
        if (document.getElementById('item-id')) document.getElementById('item-id').value = "";
        document.getElementById('btn-cancel')?.classList.add('hidden');
        window.closeGudangModal?.(false);
    } catch (err) {
        alert("Gagal menyimpan barang: " + err.message);
        console.error(err);
    } finally {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.textContent = origText; }
    }
});

window.duplikatBarang = (id) => {
    const item = databaseBarang.find(x => x.id === id); if (!item) return;
    if (document.getElementById('item-id')) document.getElementById('item-id').value = "";
    if (document.getElementById('item-barcode')) document.getElementById('item-barcode').value = "";
    if (document.getElementById('item-name')) document.getElementById('item-name').value = item.nama + " (Copy)";
    if (document.getElementById('item-category')) document.getElementById('item-category').value = item.kategori || "Umum";
    if (document.getElementById('item-notes')) document.getElementById('item-notes').value = item.catatan || "";
    if (document.getElementById('item-cost')) document.getElementById('item-cost').value = formatInputRibuan(item.cost);
    if (document.getElementById('item-price')) document.getElementById('item-price').value = formatInputRibuan(item.harga);
    if (document.getElementById('item-stock')) document.getElementById('item-stock').value = formatInputRibuan(item.stok);
    const supSelect = document.getElementById('item-supplier'); if (supSelect) supSelect.value = item.supplierId || "";
    document.getElementById('btn-cancel')?.classList.remove('hidden');
    if (window.innerWidth < 768) {
        window.openGudangModal?.('copy');
    } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => { const nameInput = document.getElementById('item-name'); if (nameInput) { nameInput.focus(); nameInput.select(); } }, 100);
    }
};

window.editBarang = (id) => {
    const item = databaseBarang.find(x => x.id === id); if (!item) return;
    if (document.getElementById('item-id')) document.getElementById('item-id').value = item.id;
    if (document.getElementById('item-barcode')) document.getElementById('item-barcode').value = item.barcode || "";
    if (document.getElementById('item-name')) document.getElementById('item-name').value = item.nama;
    if (document.getElementById('item-category')) document.getElementById('item-category').value = item.kategori || "Umum";
    if (document.getElementById('item-notes')) document.getElementById('item-notes').value = item.catatan || "";
    if (document.getElementById('item-cost')) document.getElementById('item-cost').value = formatInputRibuan(item.cost);
    if (document.getElementById('item-price')) document.getElementById('item-price').value = formatInputRibuan(item.harga);
    if (document.getElementById('item-stock')) document.getElementById('item-stock').value = formatInputRibuan(item.stok);
    const supSelect = document.getElementById('item-supplier'); if (supSelect) supSelect.value = item.supplierId || "";
    document.getElementById('btn-cancel')?.classList.remove('hidden');
    if (window.innerWidth < 768) {
        window.openGudangModal?.('edit');
    } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

window.hapusBarang = async (id) => {
    if (!navigator.onLine) return alert("Butuh internet.");
    const item = databaseBarang.find(x => x.id === id);
    if (!item) return;

    const ok = await window.showAppConfirm({
        title: "Hapus Produk Permanen?",
        message: `Produk "${item.nama}" akan dihapus secara permanen dari gudang.`,
        confirmText: "Hapus Permanen",
        variant: "danger"
    });

    if (ok) {
        try {
            await deleteDoc(doc(db, "barang", id));

            databaseBarang = databaseBarang.filter(x => x.id !== id);
            localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));
            renderKatalogKasir();
            renderGudangList();

            const editIdEl = document.getElementById('item-id');
            if (editIdEl && editIdEl.value === id) {
                document.getElementById('item-form')?.reset();
                editIdEl.value = "";
                document.getElementById('btn-cancel')?.classList.add('hidden');
            }
        } catch (e) {
            alert("Gagal menghapus produk: " + e.message);
            console.error(e);
        }
    }
};

document.getElementById('btn-cancel')?.addEventListener('click', () => {
    document.getElementById('item-form')?.reset();
    if (document.getElementById('item-id')) document.getElementById('item-id').value = "";
    document.getElementById('btn-cancel')?.classList.add('hidden');
    window.closeGudangModal?.(false);
});

document.getElementById('btn-export-gudang')?.addEventListener('click', () => {
    if (databaseBarang.length === 0) return alert("Gudang kosong.");
    const dataExcel = databaseBarang.map(i => ({ 'Barcode': i.barcode || '', 'Nama Barang': i.nama || '', 'Kategori': i.kategori || 'Umum', 'Harga Modal': i.cost || 0, 'Harga Jual': i.harga || 0, 'Stok': i.stok || 0, 'Catatan': i.catatan || '' }));
    if (typeof XLSX !== 'undefined') {
        const worksheet = XLSX.utils.json_to_sheet(dataExcel);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Data_Gudang");
        XLSX.writeFile(workbook, `Data_Gudang_${new Date().toISOString().split('T')[0]}.xlsx`);
    } else { alert("Pustaka Excel belum termuat."); }
});

document.getElementById('file-import-gudang')?.addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (!navigator.onLine) { alert("Membutuhkan koneksi internet."); e.target.value = ""; return; }
    const btn = document.getElementById('btn-import-gudang');
    const origText = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="inline-flex items-center gap-1.5">${SVG_ICONS.spinner}<span>Memproses...</span></span>`;
    }
    const reader = new FileReader();
    reader.onload = async (evt) => {
        try {
            const data = new Uint8Array(evt.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(sheet);
            if (jsonData.length === 0) throw new Error("File Excel kosong.");

            let successCount = 0, updateCount = 0;
            for (let row of jsonData) {
                const barcode = String(row['Barcode'] || row['barcode'] || '').trim();
                const nama = String(row['Nama Barang'] || row['nama'] || row['Nama'] || '').trim();
                if (!nama) continue;

                const hrgModal = parseExcelNum(row['Harga Modal'] || row['cost'] || row['Cost']);
                const hrgJual = parseExcelNum(row['Harga Jual'] || row['harga'] || row['Harga']);
                const stok = parseExcelNum(row['Stok'] || row['stok'] || row['Qty']);
                const kategori = String(row['Kategori'] || row['kategori'] || 'Umum').trim();
                const catatan = String(row['Catatan'] || row['catatan'] || '').trim();

                let existingItem = barcode
                    ? databaseBarang.find(x => (x.barcode || '').toLowerCase() === barcode.toLowerCase())
                    : databaseBarang.find(x => (x.nama || '').toLowerCase() === nama.toLowerCase());

                const dataObj = {
                    barcode, nama, kategori, catatan,
                    cost: hrgModal, harga: hrgJual, stok,
                    supplierId: existingItem ? (existingItem.supplierId || "") : ""
                };

                if (existingItem) {
                    await updateDoc(doc(db, "barang", existingItem.id), dataObj);
                    Object.assign(existingItem, dataObj);
                    updateCount++;
                } else {
                    const docRef = await addDoc(itemsRef, dataObj);
                    databaseBarang.push({ id: docRef.id, ...dataObj });
                    successCount++;
                }
            }

            if (successCount > 0 || updateCount > 0) {
                databaseBarang.sort((a, b) => (a.nama || '').localeCompare(b.nama || ''));
                localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));
                localStorage.setItem("pos_cached_items_time", String(Date.now()));
                renderKatalogKasir();
                renderGudangList();
            }

            alert(`Import Selesai!\n- ${successCount} Barang Baru ditambahkan.\n- ${updateCount} Barang lama diperbarui.`);
        } catch (err) {
            alert("Gagal memproses file: " + err.message);
            console.error(err);
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origText;
            }
            e.target.value = "";
        }
    };
    reader.readAsArrayBuffer(file);
});

document.getElementById('btn-export-excel')?.addEventListener('click', () => {
    if (!dataPenjualanTerfilter || dataPenjualanTerfilter.length === 0) return alert("Data transaksi kosong.");
    try {
        const fileNameDate = new Date().toISOString().split('T')[0];
        const dataExcel = dataPenjualanTerfilter.map(trx => {
            const itemsStr = Array.isArray(trx.items) ? trx.items.map(i => `${i.nama || 'Item'} (${i.qty}x)`).join(', ') : '';
            const waktuStr = trx.waktu && trx.waktu.seconds ? new Date(trx.waktu.seconds * 1000).toLocaleString('id-ID') : (trx.waktuLokal ? new Date(trx.waktuLokal).toLocaleString('id-ID') : '-');
            return {
                'Waktu Transaksi': waktuStr, 'Kasir': trx.namaKasir || '-', 'Daftar Barang': itemsStr,
                'Metode Pembayaran': trx.metodePembayaran || 'Tunai', 'Subtotal (Rp)': trx.subtotal || 0,
                'Diskon (Rp)': trx.diskon || 0, 'Pajak/PPN (Rp)': trx.pajak || 0, 'Service Charge (Rp)': trx.serviceCharge || 0,
                'Grand Total/Omset (Rp)': trx.totalAkhir || 0, 'Laba Bersih/Profit (Rp)': trx.profit || 0,
                'Uang Diterima (Rp)': trx.uangBayar || 0, 'Kembalian (Rp)': trx.kembalian || 0
            };
        });
        if (typeof XLSX !== 'undefined') {
            const worksheet = XLSX.utils.json_to_sheet(dataExcel);
            const maxCols = Object.keys(dataExcel[0] || {}).length;
            worksheet['!cols'] = Array(maxCols).fill({ wch: 20 });
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Penjualan");
            XLSX.writeFile(workbook, `Laporan_Penjualan_${fileNameDate}.xlsx`);
        } else { alert("Pustaka Excel belum termuat."); }
    } catch (error) { alert("Terjadi kesalahan saat membuat file Excel."); console.error(error); }
});

document.getElementById('btn-backup-data')?.addEventListener('click', () => {
    try {
        if (!databaseBarang || databaseBarang.length === 0) return alert("Database barang kosong.");
        const bundlingData = { identitasSistem: "POS_ENTERPRISE_BACKUP", waktuEkspor: new Date().toISOString(), pengaturan: globalSettings, daftarBarang: databaseBarang };
        const formatDataString = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(bundlingData, null, 2));
        const triggerDownload = document.createElement('a');
        const tanggalSkarang = new Date().toISOString().split('T')[0];
        triggerDownload.setAttribute("href", formatDataString);
        triggerDownload.setAttribute("download", `CADANGAN_DATABASE_POS_${tanggalSkarang}.json`);
        document.body.appendChild(triggerDownload); triggerDownload.click(); triggerDownload.remove();
        alert("File cadangan JSON berhasil diunduh.");
    } catch (err) { alert("Terjadi kesalahan backup: " + err.message); console.error(err); }
});

document.getElementById('btn-restore-data')?.addEventListener('click', () => {
    const btnRestore = document.getElementById('btn-restore-data');
    const komponenFile = document.getElementById('input-restore-file');
    if (!komponenFile?.files || komponenFile.files.length === 0) return alert("Pilih file cadangan (.json).");
    if (!navigator.onLine) return alert("Peringatan: Butuh koneksi internet untuk restorasi data.");

    const berkas = komponenFile.files[0];
    const readerBerkas = new FileReader();
    readerBerkas.onload = async (e) => {
        const origText = btnRestore ? btnRestore.textContent : "";
        try {
            const hasilParse = JSON.parse(e.target.result);
            if (!hasilParse.daftarBarang || !Array.isArray(hasilParse.daftarBarang)) throw new Error("Format file salah.");

            const ok = await window.showAppConfirm({
                title: "Peringatan Restorasi",
                message: "Aksi ini akan menulis ulang data barang dan pengaturan ke Firebase. Lanjutkan?",
                confirmText: "Ya, Restorasi",
                variant: "warning"
            });
            if (!ok) return;

            if (btnRestore) {
                btnRestore.disabled = true;
                btnRestore.textContent = "Merestorasi data...";
            }

            alert("Memulai sinkronisasi data ke Firebase. Mohon jangan tutup halaman...");
            for (const item of hasilParse.daftarBarang) {
                const docId = item.id || "GEN_" + Date.now().toString() + Math.random().toString(36).substr(2, 5);
                await setDoc(doc(db, "barang", docId), item);
            }
            if (hasilParse.pengaturan) {
                await setDoc(doc(db, "pengaturan", "global"), hasilParse.pengaturan, { merge: true });
            }

            await window.showAppAlert("Restorasi sukses! Sistem akan memuat ulang halaman.");
            window.location.reload();
        } catch (err) {
            alert("Gagal proses file restorasi: " + err.message);
            console.error(err);
        } finally {
            if (btnRestore) {
                btnRestore.disabled = false;
                btnRestore.textContent = origText;
            }
        }
    };
    readerBerkas.readAsText(berkas);
});

async function loadBarangSmart(force = false) {
    const lastSync = Number(localStorage.getItem("pos_cached_items_time") || 0);
    const isCacheFresh = databaseBarang.length > 0 && (Date.now() - lastSync) < CACHE_TTL_ITEMS;

    if (!force && isCacheFresh) {
        renderKatalogKasir();
        renderGudangList();
        return;
    }

    if (!navigator.onLine) {
        renderKatalogKasir();
        renderGudangList();
        return;
    }

    try {
        const snapshot = await getDocs(query(itemsRef, orderBy("nama", "asc")));
        databaseBarang = [];
        snapshot.forEach(d => databaseBarang.push({ id: d.id, ...d.data() }));
        localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));
        localStorage.setItem("pos_cached_items_time", String(Date.now()));
        renderKatalogKasir();
        renderGudangList();
    } catch (e) {
        console.warn("Gagal memuat produk:", e);
    }
}

window.syncProdukManual = async () => {
    if (!navigator.onLine) return alert("Butuh koneksi internet untuk sinkronisasi produk.");
    const btn = document.getElementById('btn-sync-produk');
    const origHTML = btn ? btn.innerHTML : "";
    if (btn) { btn.disabled = true; btn.textContent = "Menyinkronkan..."; }
    try {
        await loadBarangSmart(true);
        alert(`✅ Sinkronisasi selesai (${databaseBarang.length} produk).`);
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = origHTML; }
    }
};

window.loadRiwayatPenjualan = async (force = false) => {
    if (!navigator.onLine) return applyFiltersAndStats();
    if (!force && loadedFlags.sales) return;
    try {
        const snapshot = await getDocs(query(salesRef, orderBy("waktu", "desc"), limit(50)));
        riwayatPenjualan = [];
        snapshot.forEach(d => riwayatPenjualan.push({ id: d.id, ...d.data() }));
        loadedFlags.sales = true;
        applyFiltersAndStats();
    } catch (e) {
        console.warn("Gagal memuat riwayat penjualan:", e);
    }
};

window.loadPiutangMembers = async (force = false) => {
    if (!navigator.onLine) return renderPiutangList();
    if (!force && loadedFlags.piutang) return;
    try {
        // Hanya tarik member yang benar-benar memiliki hutang > 0
        const snapshot = await getDocs(query(membersRef, where("hutang", ">", 0)));
        memberDataAll = [];
        snapshot.forEach(d => memberDataAll.push({ id: d.id, ...d.data() }));
        localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll));
        loadedFlags.piutang = true;
        renderPiutangList();
    } catch (e) {
        console.warn("Gagal memuat data kasbon:", e);
    }
};

window.loadPemasok = async (force = false) => {
    if (!force && (loadedFlags.pemasok || databasePemasok.length > 0)) {
        renderPemasokList();
        renderPemasokDropdown();
        return;
    }
    if (!navigator.onLine) return;
    try {
        const snapshot = await getDocs(query(collection(db, "pemasok"), orderBy("nama", "asc")));
        databasePemasok = [];
        snapshot.forEach(d => databasePemasok.push({ id: d.id, ...d.data() }));
        localStorage.setItem("pos_cached_pemasok", JSON.stringify(databasePemasok));
        loadedFlags.pemasok = true;
        renderPemasokList();
        renderPemasokDropdown();
        renderGudangList();
    } catch (e) {
        console.warn("Gagal memuat pemasok:", e);
    }
};

window.loadShiftLogs = async (force = false) => {
    if (currentUserRole !== 'admin' || !navigator.onLine) return;
    if (!force && loadedFlags.shifts) return;
    try {
        const snapshot = await getDocs(query(shiftsRef, orderBy("waktuBuka", "desc"), limit(15)));
        dataShiftAll = [];
        snapshot.forEach(d => dataShiftAll.push({ id: d.id, ...d.data() }));
        loadedFlags.shifts = true;
        renderShiftLogs();
    } catch (e) {
        console.warn("Gagal memuat riwayat shift:", e);
    }
};

function initRealtimeListeners() {
    stopRealtimeListeners();
    unsubscribeSettings = onSnapshot(doc(db, "pengaturan", "global"), (docSnap) => {
        if (docSnap.exists()) { globalSettings = { ...globalSettings, ...docSnap.data() }; }
        window.terapkanPengaturanLayar();
    }, () => { console.warn("Settings Listener Off"); });

    loadBarangSmart(false);
}

function stopRealtimeListeners() {
    if (typeof unsubscribeActiveShift === 'function') unsubscribeActiveShift();
    if (typeof unsubscribeSettings === 'function') unsubscribeSettings();
    loadedFlags.sales = false;
    loadedFlags.piutang = false;
    loadedFlags.pemasok = false;
    loadedFlags.shifts = false;
}

document.getElementById('settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return alert("Peringatan: Butuh internet untuk menyimpan pengaturan global.");
    const btn = document.getElementById('btn-save-settings');
    const origText = btn.textContent; btn.textContent = "Menyimpan..."; btn.disabled = true;
    const nilaiPrinter = document.getElementById('set-printer')?.value || document.getElementById('set-printer-size')?.value;
    const newData = {
        namaToko: String(document.getElementById('set-nama-toko')?.value || '').trim() || "TOKO POS",
        alamatToko: String(document.getElementById('set-alamat-toko')?.value || '').trim() || "Alamat Toko",
        footerStruk: String(document.getElementById('set-footer-toko')?.value || '').trim() || "Terima Kasih",
        pinAdmin: String(document.getElementById('set-pin')?.value || '').trim() || "123456",
        printerSize: parseInt(nilaiPrinter) || 32,
        batasStok: Math.round(parseInputRibuan(document.getElementById('set-stok')?.value)) || 5,
        kelipatanPoin: Math.round(parseInputRibuan(document.getElementById('set-poin')?.value)) || 10000,
        pajakPersen: Math.max(0, parseFloat(document.getElementById('set-pajak')?.value) || 0),
        serviceChargePersen: Math.max(0, parseFloat(document.getElementById('set-service')?.value) || 0),
        tema: document.getElementById('set-tema')?.value || "dark",
        showExport: document.getElementById('set-export')?.checked ?? true,
        payNonCash: document.getElementById('set-noncash')?.checked ?? true,
        payKasbon: document.getElementById('set-kasbon')?.checked ?? true,
        showMember: document.getElementById('switch-fitur-member')?.checked ?? true,
        showVoucher: document.getElementById('switch-fitur-voucher')?.checked ?? true,
        showHoldBill: document.getElementById('switch-fitur-hold')?.checked ?? true
    };
    try {
        await setDoc(doc(db, "pengaturan", "global"), newData, { merge: true });
        updateNavStoreSubtitle(newData.namaToko);
        alert("Pembaruan Sistem Berhasil Diterapkan!");
    } catch (err) {
        alert("Gagal menyimpan pengaturan: " + err.message); console.error(err);
    } finally {
        btn.textContent = origText; btn.disabled = false;
    }
});

function updateNavStoreSubtitle(namaToko) {
    const nama = (namaToko || '').trim() || 'POS PRO';
    const sub = document.getElementById('nav-store-subtitle');
    if (sub) sub.textContent = nama;
    const mobileSub = document.getElementById('mobile-store-subtitle');
    if (mobileSub) mobileSub.textContent = nama;
    document.title = `${nama} - POSPRO`;
    localStorage.setItem('pos_cached_store_name', nama);
}

// Tampilkan langsung nama toko dari cache saat halaman pertama dibuka
const cachedStore = localStorage.getItem('pos_cached_store_name');
if (cachedStore) updateNavStoreSubtitle(cachedStore);

function initSearchClearButtons() {
    document.querySelectorAll('[data-clear-target]').forEach((btn) => {
        const input = document.getElementById(btn.dataset.clearTarget);
        if (!input) return;

        const toggleClearBtn = () => {
            btn.classList.toggle('hidden', input.value.length === 0);
        };

        input.addEventListener('input', toggleClearBtn);

        btn.addEventListener('click', () => {
            input.value = '';
            toggleClearBtn();
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.focus();
        });

        toggleClearBtn();
    });
}

initSearchClearButtons();