import { db, auth, itemsRef, salesRef, shiftsRef, membersRef, auditLogsRef } from './firebase-config.js';
import {
    addDoc, doc, getDoc, setDoc, updateDoc, deleteDoc,
    onSnapshot, query, orderBy, increment, serverTimestamp, where, limit, collection
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// ==========================================
// 1. VARIABEL GLOBAL & STATE APLIKASI
// ==========================================
let globalSettings = {
    namaToko: "TOKO MODERN POS",
    alamatToko: "Jl. Teknologi No.123",
    footerStruk: "TERIMA KASIH!",
    pinAdmin: "123456",
    printerSize: 32,
    batasStok: 5,
    kelipatanPoin: 10000,
    tema: "dark",
    showExport: true,
    payNonCash: true,
    payKasbon: true,
    showMember: true,
    showVoucher: true,
    showHoldBill: true,
    pajakPersen: 0,
    serviceChargePersen: 0,
    vouchers: {
        "PROMO20": { type: "percent", value: 20 },
        "POTONG10K": { type: "nominal", value: 10000 }
    }
};

window.itemAkanDihapus = null;
window.isAdminAuthorizedSession = false;

let databaseBarang = [], riwayatPenjualan = [], dataPenjualanTerfilter = [], dataShiftAll = [], auditLogsData = [], databasePemasok = [];
let memberDataAll = [];
let heldBills = [];
let keranjang = [];
let activeMember = null;

try {
    memberDataAll = JSON.parse(localStorage.getItem("pos_cached_members") || "[]");
    heldBills = JSON.parse(localStorage.getItem("pos_held_bills") || "[]");
    keranjang = JSON.parse(localStorage.getItem("pos_recovery_cart") || "[]");
    activeMember = JSON.parse(localStorage.getItem("pos_recovery_member") || "null");
    const cachedItems = localStorage.getItem("pos_cached_items");
    if (cachedItems) databaseBarang = JSON.parse(cachedItems);
} catch (e) { console.warn("Cache init warning:", e); }

let activeShiftSession = null;
try {
    const cachedShift = localStorage.getItem("pos_cached_shift");
    if (cachedShift) activeShiftSession = JSON.parse(cachedShift);
} catch (e) {}

let chartInstance = null;
let unsubscribeItems = null, unsubscribeSales = null, unsubscribeMembers = null;
let unsubscribeActiveShift = null, unsubscribeShifts = null, unsubscribeAudit = null;
let unsubscribePemasok = null, unsubscribeSettings = null;

let activeTab = "kasir";
let filterKategoriAktif = "Semua", kataKunciPencarian = "";
let globalSubtotal = 0, globalDiskon = 0, globalGrandTotal = 0, globalTaxAmount = 0, globalServiceAmount = 0;
let currentUserRole = "kasir", currentUserId = null, isSyncingOffline = false;
let kasirItemLimit = 36, gudangItemLimit = 30, kataKunciGudang = "", sortGudangOrder = 'asc';
let selectedPaymentMethod = "Tunai", isSplitPayment = false;
let splitDetails = { method1: "Tunai", amount1: 0, method2: "QRIS", amount2: 0, kembalian: 0 };
let piutangAktifDipilih = null, appliedVoucher = null, appliedVoucherCode = null;
let bluetoothPrintCharacteristic = null;

// ==========================================
// 2. FUNGSI HELPER, FORMATTER & TOAST
// ==========================================
const toRupiah = (angka) => "Rp " + new Intl.NumberFormat('id-ID').format(Math.round(angka) || 0);

function formatTanggal(timestamp) {
    if (!timestamp) return '...';
    try {
        if (typeof timestamp === 'string') return new Date(timestamp).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
        if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
        if (timestamp instanceof Date) return timestamp.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
        return '-';
    } catch (e) { return '-'; }
}

const escapeHTML = (str) => (str == null ? '' : String(str).replace(/[&<>'"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[m])));
const escapeJS = (str) => String(str ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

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

window.showToast = function(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const colors = {
        success: 'bg-emerald-600 text-white border-emerald-400',
        error: 'bg-red-600 text-white border-red-400',
        warning: 'bg-amber-500 text-slate-950 border-amber-300',
        info: 'bg-mantine-blue text-white border-blue-400'
    };
    const el = document.createElement('div');
    el.className = `toast-enter pointer-events-auto px-4 py-2.5 rounded-xl border text-xs font-bold shadow-xl ${colors[type] || colors.info}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 250);
    }, 2800);
};

function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
}

// ==========================================
// 3. ENGINE ANTARMUKA, TEMA & PENGATURAN
// ==========================================
window.updateFiturVisibility = function() {
    if (!globalSettings) return;
    const sExport = globalSettings.showExport !== false;
    const sNonCash = globalSettings.payNonCash !== false;
    const sKasbon = globalSettings.payKasbon !== false;
    const sMember = globalSettings.showMember !== false;
    const sVoucher = globalSettings.showVoucher !== false;
    const sHold = globalSettings.showHoldBill !== false;

    document.getElementById('gudang-export-container')?.classList.toggle('hidden', !sExport);
    document.getElementById('pay-method-noncash')?.classList.toggle('hidden', !sNonCash);
    document.getElementById('pay-method-kasbon')?.classList.toggle('hidden', !sKasbon);
    document.getElementById('section-kasir-member')?.classList.toggle('hidden', !sMember);
    document.getElementById('section-kasir-voucher')?.classList.toggle('hidden', !sVoucher);
    document.getElementById('btn-buka-hold')?.classList.toggle('hidden', !sHold);
    document.getElementById('btn-hold-bill')?.classList.toggle('hidden', !sHold);

    const setCheck = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val; };
    setCheck('set-export', sExport);
    setCheck('set-noncash', sNonCash);
    setCheck('set-kasbon', sKasbon);
    setCheck('switch-fitur-member', sMember);
    setCheck('switch-fitur-voucher', sVoucher);
    setCheck('switch-fitur-hold', sHold);
};

window.terapkanPengaturanLayar = function() {
    const html = document.documentElement;
    const isLight = globalSettings.tema === 'light-blue' || globalSettings.tema === 'light';
    if (isLight) {
        html.classList.remove('dark');
        html.classList.add('theme-light');
    } else {
        html.classList.add('dark');
        html.classList.remove('theme-light');
    }

    const subtitle = document.getElementById('nav-store-subtitle');
    if (subtitle) subtitle.textContent = globalSettings.namaToko || "TOKO MODERN POS";

    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    setVal('set-nama-toko', globalSettings.namaToko || "");
    setVal('set-alamat-toko', globalSettings.alamatToko || "");
    setVal('set-footer-toko', globalSettings.footerStruk || "");
    setVal('set-pin', globalSettings.pinAdmin || "123456");
    setVal('set-printer', globalSettings.printerSize || 32);
    setVal('set-stok', globalSettings.batasStok ?? 5);
    setVal('set-poin', globalSettings.kelipatanPoin ?? 10000);
    setVal('set-tema', isLight ? 'light-blue' : 'dark');
    setVal('set-pajak', globalSettings.pajakPersen ?? 0);
    setVal('set-service', globalSettings.serviceChargePersen ?? 0);

    window.updateFiturVisibility();
    renderAdminVouchers();
    window.hitungUangKembalian();
    renderKatalogKasir();
    renderGudangList();
    if (activeTab === 'dashboard' && chartInstance) applyFiltersAndStats();
};

// ==========================================
// 4. NAVIGASI TAB & RESPONSIVE MOBILE
// ==========================================
const TAB_LABELS = {
    dashboard: 'Dashboard',
    kasir: 'Kasir',
    gudang: 'Gudang',
    pemasok: 'Pemasok',
    piutang: 'Kasbon',
    riwayat: 'Riwayat',
    pengaturan: 'Pengaturan'
};

window.switchTab = function(id) {
    activeTab = id;
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    document.getElementById(`tab-${id}`)?.classList.remove('hidden');

    document.querySelectorAll('.nav-tab').forEach(btn => {
        const t = btn.getAttribute('data-tab');
        btn.classList.remove('active-tab');
        if (t === 'piutang') {
            btn.classList.toggle('text-amber-500', t !== id);
        }
        if (t === id) btn.classList.add('active-tab');
    });

    document.querySelectorAll('.mob-nav-tab').forEach(btn => {
        const t = btn.getAttribute('data-tab');
        btn.classList.remove('text-mantine-blue', 'bg-mantine-blue/10', 'pos-muted', 'text-amber-500');
        if (t === id) {
            btn.classList.add('text-mantine-blue', 'bg-mantine-blue/10');
        } else if (t === 'piutang') {
            btn.classList.add('text-amber-500');
        } else {
            btn.classList.add('pos-muted');
        }
    });

    const mobBadge = document.getElementById('mobile-active-tab-badge');
    if (mobBadge) mobBadge.textContent = TAB_LABELS[id] || id;

    window.toggleMobileCart(false);
    updateFloatingCartBar();

    if (id === 'piutang') renderPiutangList();
    if (id === 'dashboard' && chartInstance) setTimeout(() => chartInstance.update(), 100);
};

window.toggleMobileCart = function(open) {
    const cartEl = document.getElementById('kasir-cart-content');
    if (!cartEl) return;
    if (window.innerWidth >= 768) {
        cartEl.classList.remove('fixed', 'inset-0', 'z-50', 'h-[100dvh]', 'w-full', 'rounded-none');
        document.body.classList.remove('overflow-hidden');
        return;
    }
    if (open) {
        cartEl.classList.remove('hidden');
        cartEl.classList.add('flex', 'fixed', 'inset-0', 'z-50', 'h-[100dvh]', 'w-full', 'rounded-none');
        document.body.classList.add('overflow-hidden');
    } else {
        cartEl.classList.add('hidden');
        cartEl.classList.remove('flex', 'fixed', 'inset-0', 'z-50', 'h-[100dvh]', 'w-full', 'rounded-none');
        document.body.classList.remove('overflow-hidden');
    }
};

window.addEventListener('resize', () => {
    if (window.innerWidth >= 768) {
        const cartEl = document.getElementById('kasir-cart-content');
        if (cartEl) {
            cartEl.classList.remove('fixed', 'inset-0', 'z-50', 'h-[100dvh]', 'w-full', 'rounded-none');
            cartEl.classList.add('hidden', 'md:flex');
        }
        document.body.classList.remove('overflow-hidden');
    }
});

window.toggleGudangForm = function() {
    const panel = document.getElementById('item-form');
    const btn = document.getElementById('btn-toggle-gudang-form');
    if (!panel || !btn) return;
    const isHidden = panel.classList.contains('hidden');
    if (isHidden) {
        panel.classList.remove('hidden');
        btn.textContent = '✕ Tutup';
        btn.classList.replace('bg-mantine-blue', 'bg-red-500');
    } else {
        panel.classList.add('hidden');
        btn.textContent = '➕ Tambah';
        btn.classList.replace('bg-red-500', 'bg-mantine-blue');
    }
};

function applyRoleAccess() {
    const isAdmin = currentUserRole === "admin";
    const adminIds = [
        'tab-dashboard-btn', 'tab-gudang-btn', 'tab-pemasok-btn', 'tab-pengaturan-btn',
        'mob-tab-dashboard-btn', 'mob-tab-gudang-btn', 'mob-tab-pemasok-btn', 'mob-tab-pengaturan-btn',
        'admin-shift-log-section'
    ];
    adminIds.forEach(id => {
        document.getElementById(id)?.classList.toggle('hidden', !isAdmin);
    });
    const roleEl = document.getElementById('dash-role-badge');
    if (roleEl) roleEl.textContent = `${currentUserRole.toUpperCase()} (${(auth.currentUser?.email || '').split('@')[0]})`;
    window.switchTab(isAdmin ? 'dashboard' : 'kasir');
}

function updateFloatingCartBar() {
    const bar = document.getElementById('mobile-floating-cart');
    if (!bar) return;
    const totalQty = keranjang.reduce((a, b) => a + (b.qty || 0), 0);
    if (activeTab === 'kasir' && totalQty > 0) {
        bar.classList.remove('hidden');
        const cEl = document.getElementById('mfc-count');
        const tEl = document.getElementById('mfc-total');
        if (cEl) cEl.textContent = totalQty;
        if (tEl) tEl.textContent = toRupiah(globalGrandTotal);
    } else {
        bar.classList.add('hidden');
    }
}

// ==========================================
// 5. LOGIKA KASIR, KERANJANG & PEMBAYARAN
// ==========================================
window.renderKeranjang = function() {
    const listEl = document.getElementById('cart-list');
    const badgeEl = document.getElementById('cart-total-qty-badge');
    const totalQty = keranjang.reduce((a, b) => a + (b.qty || 0), 0);
    if (badgeEl) badgeEl.textContent = `${totalQty} Item`;

    if (keranjang.length === 0) {
        if (listEl) {
            listEl.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-center py-10 pos-muted">
                <span class="text-3xl mb-2 opacity-50">🛒</span>
                <span class="text-xs font-semibold">Keranjang masih kosong</span>
                <span class="text-[11px] mt-0.5">Klik produk atau scan barcode</span>
            </div>`;
        }
        const btnCheckout = document.getElementById('btn-checkout');
        if (btnCheckout) btnCheckout.disabled = true;
        if (document.getElementById('cart-subtotal')) document.getElementById('cart-subtotal').textContent = "Rp 0";
        if (document.getElementById('cart-grand-total')) document.getElementById('cart-grand-total').textContent = "Rp 0";
        if (document.getElementById('pane1-grand-total')) document.getElementById('pane1-grand-total').textContent = "Rp 0";

        globalSubtotal = 0; globalDiskon = 0; globalGrandTotal = 0; globalTaxAmount = 0; globalServiceAmount = 0;
        appliedVoucher = null; appliedVoucherCode = null;
        if (document.getElementById('voucher-code')) document.getElementById('voucher-code').value = "";
        document.getElementById('kembalian-info')?.classList.add('hidden');
        document.getElementById('cart-tax-zone')?.classList.add('hidden');
        document.getElementById('cart-service-zone')?.classList.add('hidden');
        document.getElementById('cart-discount-zone')?.classList.add('hidden');
        updateFloatingCartBar();
        return;
    }

    if (listEl) {
        listEl.innerHTML = keranjang.map(k => `
            <div class="pos-surface rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div class="min-w-0">
                    <div class="text-xs font-bold pos-heading truncate">${escapeHTML(k.nama)}</div>
                    <div class="text-[11px] pos-muted">${toRupiah(k.harga)} × ${k.qty} = <strong class="pos-heading">${toRupiah((k.harga || 0) * k.qty)}</strong></div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" onclick="window.ubahQtyCart('${escapeJS(k.id)}', -1)" class="w-7 h-7 rounded-lg pos-btn-sec text-xs font-black">−</button>
                    <span class="w-6 text-center text-xs font-extrabold pos-heading">${k.qty}</span>
                    <button type="button" onclick="window.ubahQtyCart('${escapeJS(k.id)}', 1)" class="w-7 h-7 rounded-lg bg-mantine-blue text-white text-xs font-black">+</button>
                </div>
            </div>
        `).join('');
    }
    window.hitungUangKembalian();
};

window.ubahQtyCart = function(id, delta) {
    const index = keranjang.findIndex(k => k.id === id);
    if (index === -1) return;
    if (keranjang[index].qty + delta <= 0) {
        if (window.isAdminAuthorizedSession === true) {
            keranjang.splice(index, 1);
            localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang));
            window.renderKeranjang();
            window.showToast("Item dihapus dari keranjang", "warning");
        } else {
            window.itemAkanDihapus = id;
            const pinIn = document.getElementById('auth-pin-input');
            if (pinIn) pinIn.value = "";
            openModal('pin-modal');
            setTimeout(() => pinIn?.focus(), 100);
        }
        return;
    }
    const itemDb = databaseBarang.find(i => i.id === id);
    if (delta > 0 && itemDb && keranjang[index].qty >= (itemDb.stok || 0)) {
        window.showToast("Melebihi stok gudang maksimal!", "warning");
        return;
    }
    keranjang[index].qty += delta;
    localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang));
    window.renderKeranjang();
};

window.tambahKeKeranjang = function(id) {
    if (!activeShiftSession) {
        window.showToast("Buka shift kasir terlebih dahulu!", "warning");
        window.triggerBukaShift();
        return;
    }
    const item = databaseBarang.find(i => i.id === id);
    if (!item || (item.stok || 0) <= 0) {
        window.showToast("Stok produk habis!", "error");
        return;
    }
    const existing = keranjang.find(k => k.id === id);
    if (existing) {
        if (existing.qty >= item.stok) {
            window.showToast(`Stok ${item.nama} maksimal tercapai!`, "warning");
            return;
        }
        existing.qty++;
    } else {
        keranjang.push({ id: item.id, nama: item.nama, harga: item.harga || 0, cost: item.cost || 0, qty: 1 });
    }
    localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang));
    window.renderKeranjang();
    window.showToast(`+1 ${item.nama}`, "info");
};

window.tutupModalPin = function() {
    closeModal('pin-modal');
    window.itemAkanDihapus = null;
};

window.verifikasiPin = function() {
    const pinInput = document.getElementById('auth-pin-input');
    const inputPin = pinInput?.value || "";
    if (inputPin === (globalSettings.pinAdmin || "123456")) {
        window.isAdminAuthorizedSession = true;
        if (window.itemAkanDihapus) {
            const index = keranjang.findIndex(k => k.id === window.itemAkanDihapus);
            if (index > -1) {
                keranjang.splice(index, 1);
                localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang));
                window.renderKeranjang();
                window.showToast("Item dihapus (Otorisasi Admin aktif 3 menit)", "success");
            }
        }
        window.tutupModalPin();
        setTimeout(() => { window.isAdminAuthorizedSession = false; }, 180000);
    } else {
        window.showToast("PIN Admin salah!", "error");
        if (pinInput) { pinInput.value = ""; pinInput.focus(); }
    }
};

window.hitungUangKembalian = function() {
    if (isSplitPayment) {
        window.resetPaymentUI();
        selectedPaymentMethod = 'Tunai';
        const btnCash = document.getElementById('pay-method-cash');
        if (btnCash) btnCash.className = "py-2.5 rounded-xl text-xs font-bold border-2 border-mantine-blue bg-mantine-blue/15 text-mantine-blue transition";
        document.getElementById('cash-input-section')?.classList.remove('hidden');
    }

    globalSubtotal = Math.round(keranjang.reduce((acc, i) => acc + ((i.harga || 0) * i.qty), 0));
    let diskonOtomatisMember = activeMember ? Math.floor(globalSubtotal * 0.05) : 0;
    let diskonVoucher = 0;
    if (appliedVoucher) {
        if (appliedVoucher.type === "percent") {
            diskonVoucher = Math.floor(globalSubtotal * (appliedVoucher.value / 100));
        } else if (appliedVoucher.type === "nominal") {
            diskonVoucher = appliedVoucher.value;
        }
    }

    globalDiskon = Math.min(globalSubtotal, diskonOtomatisMember + diskonVoucher);
    let totalSebelumPajak = Math.max(0, globalSubtotal - globalDiskon);
    const taxRate = Math.max(0, parseFloat(globalSettings.pajakPersen) || 0);
    const serviceRate = Math.max(0, parseFloat(globalSettings.serviceChargePersen) || 0);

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
            const lbl = document.getElementById('cart-discount-label');
            if (lbl) {
                const parts = [];
                if (diskonOtomatisMember > 0) parts.push("Member 5%");
                if (appliedVoucherCode) parts.push(`Voucher ${appliedVoucherCode}`);
                lbl.textContent = `Diskon (${parts.join(' + ')})`;
            }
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

    const btnCheckout = document.getElementById('btn-checkout');
    const kembalianInfo = document.getElementById('kembalian-info');
    const kembalianNilai = document.getElementById('kembalian-nilai');

    if (selectedPaymentMethod === 'Tunai') {
        const cashRaw = document.getElementById('cash-paid')?.value || "";
        const cashInputVal = Math.max(0, parseInputRibuan(cashRaw));
        const kembalian = cashInputVal - globalGrandTotal;
        if (kembalianInfo) kembalianInfo.classList.toggle('hidden', keranjang.length === 0);
        if (kembalianNilai) {
            if (cashRaw === "") {
                kembalianNilai.textContent = "Rp 0";
                kembalianNilai.className = "text-base font-black pos-muted";
            } else if (kembalian < 0) {
                kembalianNilai.textContent = "Kurang " + toRupiah(Math.abs(kembalian));
                kembalianNilai.className = "text-base font-black text-red-400";
            } else {
                kembalianNilai.textContent = "Kembali " + toRupiah(kembalian);
                kembalianNilai.className = "text-base font-black text-emerald-500";
            }
        }
        if (btnCheckout) btnCheckout.disabled = (cashInputVal < globalGrandTotal || keranjang.length === 0);
    } else {
        if (!isSplitPayment && kembalianInfo) kembalianInfo.classList.add('hidden');
        if (btnCheckout) btnCheckout.disabled = (keranjang.length === 0);
    }

    updateFloatingCartBar();
};

window.resetPaymentUI = function() {
    ['pay-method-cash', 'pay-method-noncash', 'pay-method-kasbon', 'pay-method-split'].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.className = "py-2.5 rounded-xl text-xs font-bold pos-btn-sec border-2 border-transparent transition";
    });
    document.getElementById('cash-input-section')?.classList.add('hidden');
    document.getElementById('noncash-ref-zone')?.classList.add('hidden');
    document.getElementById('kembalian-info')?.classList.add('hidden');
    isSplitPayment = false;
};

window.pilihMetodeBayar = function(method) {
    if (method === 'Kasbon' && !activeMember) {
        window.showToast("Pilih Member terlebih dahulu untuk pembayaran Kasbon!", "warning");
        window.bukaModalMember();
        return;
    }
    selectedPaymentMethod = method;
    window.resetPaymentUI();
    if (method === 'Tunai') {
        const b = document.getElementById('pay-method-cash');
        if (b) b.className = "py-2.5 rounded-xl text-xs font-bold border-2 border-mantine-blue bg-mantine-blue/15 text-mantine-blue transition";
        document.getElementById('cash-input-section')?.classList.remove('hidden');
    } else if (method === 'Non-Tunai') {
        const b = document.getElementById('pay-method-noncash');
        if (b) b.className = "py-2.5 rounded-xl text-xs font-bold border-2 border-mantine-blue bg-mantine-blue/15 text-mantine-blue transition";
        document.getElementById('noncash-ref-zone')?.classList.remove('hidden');
    } else if (method === 'Kasbon') {
        const b = document.getElementById('pay-method-kasbon');
        if (b) b.className = "py-2.5 rounded-xl text-xs font-bold border-2 border-amber-500 bg-amber-500/15 text-amber-500 transition";
    }
    window.hitungUangKembalian();
};

window.setQuickCash = function(amount) {
    const cashInput = document.getElementById('cash-paid');
    if (!cashInput) return;
    if (amount === 'pas') cashInput.value = formatInputRibuan(globalGrandTotal);
    else if (amount === 'clear') cashInput.value = "";
    else cashInput.value = formatInputRibuan(amount);
    window.hitungUangKembalian();
};

window.klaimVoucher = function() {
    if (keranjang.length === 0) return window.showToast("Keranjang masih kosong!", "warning");
    const codeEl = document.getElementById('voucher-code');
    const code = String(codeEl?.value || '').trim().toUpperCase();
    if (!code) return;
    const activeVouchers = globalSettings.vouchers || {};
    if (activeVouchers[code]) {
        appliedVoucher = activeVouchers[code];
        appliedVoucherCode = code;
        window.showToast(`Voucher ${code} berhasil diterapkan!`, "success");
        window.hitungUangKembalian();
    } else {
        appliedVoucher = null;
        appliedVoucherCode = null;
        if (codeEl) codeEl.value = "";
        window.showToast("Kode voucher tidak valid!", "error");
        window.hitungUangKembalian();
    }
};

window.switchCartTab = function(tabName) {
    const paneList = document.getElementById('cart-pane-list');
    const panePay = document.getElementById('cart-pane-pay');
    const btnList = document.getElementById('tab-cart-list-btn');
    const btnPay = document.getElementById('tab-cart-pay-btn');

    if (tabName === 'list') {
        paneList?.classList.remove('hidden');
        panePay?.classList.add('hidden');
        if (btnList) btnList.className = "py-2.5 text-xs font-bold border-b-2 border-mantine-blue text-mantine-blue transition";
        if (btnPay) btnPay.className = "py-2.5 text-xs font-bold border-b-2 border-transparent pos-muted hover:pos-heading transition";
    } else {
        panePay?.classList.remove('hidden');
        paneList?.classList.add('hidden');
        if (btnPay) btnPay.className = "py-2.5 text-xs font-bold border-b-2 border-mantine-blue text-mantine-blue transition";
        if (btnList) btnList.className = "py-2.5 text-xs font-bold border-b-2 border-transparent pos-muted hover:pos-heading transition";
        if (selectedPaymentMethod === 'Tunai') setTimeout(() => document.getElementById('cash-paid')?.focus(), 100);
    }
};

// ==========================================
// 6. SPLIT PAYMENT, HOLD BILL, MEMBER & PIUTANG
// ==========================================
window.bukaModalSplit = function() {
    if (keranjang.length === 0) return window.showToast("Keranjang belanja masih kosong!", "warning");
    document.getElementById('split-total-tagihan').textContent = toRupiah(globalGrandTotal);
    const half = Math.ceil(globalGrandTotal / 2);
    document.getElementById('split-amount-1').value = formatInputRibuan(half);
    document.getElementById('split-amount-2').value = formatInputRibuan(globalGrandTotal - half);
    openModal('split-modal');
};

window.updateSplitAuto = function() {
    const amt1 = parseInputRibuan(document.getElementById('split-amount-1')?.value || "0");
    const rem = Math.max(0, globalGrandTotal - amt1);
    const el2 = document.getElementById('split-amount-2');
    if (el2) el2.value = formatInputRibuan(rem);
};

window.batalSplitPayment = function() { closeModal('split-modal'); };

window.simpanSplitPayment = function() {
    const amt1 = parseInputRibuan(document.getElementById('split-amount-1')?.value || "0");
    const amt2 = parseInputRibuan(document.getElementById('split-amount-2')?.value || "0");
    const method1 = document.getElementById('split-method-1')?.value || "Tunai";
    const method2 = document.getElementById('split-method-2')?.value || "QRIS";
    if (amt1 + amt2 !== globalGrandTotal) {
        return window.showToast(`Total split (${toRupiah(amt1 + amt2)}) harus sama dengan tagihan (${toRupiah(globalGrandTotal)})!`, "error");
    }
    window.resetPaymentUI();
    isSplitPayment = true;
    selectedPaymentMethod = "Split";
    splitDetails = { method1, amount1: amt1, method2, amount2: amt2, kembalian: 0 };

    const btnSplit = document.getElementById('pay-method-split');
    if (btnSplit) btnSplit.className = "py-2.5 rounded-xl text-xs font-bold border-2 border-mantine-blue bg-mantine-blue/15 text-mantine-blue transition";
    const kembalianInfo = document.getElementById('kembalian-info');
    const kembalianNilai = document.getElementById('kembalian-nilai');
    if (kembalianInfo) kembalianInfo.classList.remove('hidden');
    if (kembalianNilai) {
        kembalianNilai.textContent = `${method1} ${toRupiah(amt1)} + ${method2} ${toRupiah(amt2)}`;
        kembalianNilai.className = "text-xs font-black text-emerald-500 text-right";
    }
    if (document.getElementById('btn-checkout')) document.getElementById('btn-checkout').disabled = false;
    window.batalSplitPayment();
    window.showToast("Split payment siap diproses!", "success");
};

window.updateHoldBadge = function() {
    const badge = document.getElementById('hold-count-badge');
    if (badge) {
        badge.textContent = heldBills.length;
        badge.classList.toggle('hidden', heldBills.length === 0);
    }
};

window.holdBillAktif = function() {
    if (keranjang.length === 0) return window.showToast("Keranjang masih kosong!", "warning");
    const catatan = prompt("Masukkan Penanda Bill (Contoh: Meja 05 / Nama Pelanggan):") || "Bill Tanpa Nama";
    heldBills.push({
        id: "HOLD_" + Date.now(),
        waktu: new Date().toISOString(),
        catatan,
        items: [...keranjang],
        member: activeMember ? { ...activeMember } : null
    });
    localStorage.setItem("pos_held_bills", JSON.stringify(heldBills));
    keranjang = [];
    activeMember = null;
    localStorage.removeItem("pos_recovery_cart");
    localStorage.removeItem("pos_recovery_member");
    window.showActiveMemberUI();
    window.renderKeranjang();
    window.updateHoldBadge();
    window.showToast("Transaksi ditangguhkan (Hold)!", "info");
};

window.bukaModalHold = function() {
    const container = document.getElementById('hold-bills-list');
    if (!container) return;
    if (heldBills.length === 0) {
        container.innerHTML = `<p class="text-xs pos-muted italic text-center py-6">Tidak ada bill ditangguhkan.</p>`;
    } else {
        container.innerHTML = heldBills.map((b, idx) => {
            const total = b.items.reduce((acc, item) => acc + ((item.harga || 0) * item.qty), 0);
            return `<div class="pos-surface p-3 rounded-xl flex justify-between items-center gap-2">
                <div class="min-w-0">
                    <p class="text-xs font-bold pos-heading truncate">${escapeHTML(b.catatan)}</p>
                    <p class="text-[10px] pos-muted">${new Date(b.waktu).toLocaleTimeString('id-ID')} • ${b.items.length} Item (${toRupiah(total)})</p>
                    ${b.member ? `<p class="text-[10px] text-mantine-blue font-semibold">👤 ${escapeHTML(b.member.nama)}</p>` : ''}
                </div>
                <div class="flex gap-1.5 shrink-0">
                    <button type="button" onclick="window.pulihkanHoldBill(${idx})" class="px-2.5 py-1.5 bg-mantine-blue text-white text-[11px] font-bold rounded-lg">Buka</button>
                    <button type="button" onclick="window.hapusHoldBill(${idx})" class="px-2.5 py-1.5 bg-red-500/15 text-red-400 text-[11px] font-bold rounded-lg">Hapus</button>
                </div>
            </div>`;
        }).join('');
    }
    openModal('hold-modal');
};

window.tutupModalHold = function() { closeModal('hold-modal'); };

window.pulihkanHoldBill = function(idx) {
    if (keranjang.length > 0 && !confirm("Keranjang tidak kosong. Timpa item saat ini dengan Bill Hold?")) return;
    const bill = heldBills[idx];
    if (!bill) return;
    keranjang = [...bill.items];
    activeMember = bill.member;
    localStorage.setItem("pos_recovery_cart", JSON.stringify(keranjang));
    if (activeMember) localStorage.setItem("pos_recovery_member", JSON.stringify(activeMember));
    else localStorage.removeItem("pos_recovery_member");
    heldBills.splice(idx, 1);
    localStorage.setItem("pos_held_bills", JSON.stringify(heldBills));
    window.tutupModalHold();
    window.showActiveMemberUI();
    window.renderKeranjang();
    window.updateHoldBadge();
    window.showToast("Hold Bill dipulihkan!", "success");
};

window.hapusHoldBill = function(idx) {
    if (confirm("Hapus bill hold ini secara permanen?")) {
        heldBills.splice(idx, 1);
        localStorage.setItem("pos_held_bills", JSON.stringify(heldBills));
        window.bukaModalHold();
        window.updateHoldBadge();
    }
};

// Member Modal (Firebase `members/{phone}`)
window.showActiveMemberUI = function() {
    const nameEl = document.getElementById('selected-member-name');
    const metaEl = document.getElementById('selected-member-meta');
    const btnRem = document.getElementById('btn-remove-member');
    if (activeMember) {
        if (nameEl) nameEl.textContent = `⭐ ${(activeMember.nama || 'Pelanggan').toUpperCase()}`;
        if (metaEl) metaEl.textContent = `Poin: ${activeMember.poin || 0} • Hutang: ${toRupiah(activeMember.hutang || 0)}`;
        btnRem?.classList.remove('hidden');
    } else {
        if (nameEl) nameEl.textContent = "Umum / Non-Member";
        if (metaEl) metaEl.textContent = "Diskon member 5% & poin";
        btnRem?.classList.add('hidden');
    }
};

window.bukaModalMember = function() {
    const searchEl = document.getElementById('member-search-input');
    if (searchEl) searchEl.value = "";
    window.renderMemberModalList();
    openModal('member-modal');
};

window.tutupModalMember = function() { closeModal('member-modal'); };

window.renderMemberModalList = function() {
    const q = (document.getElementById('member-search-input')?.value || '').trim().toLowerCase();
    const list = document.getElementById('member-modal-list');
    if (!list) return;
    const filtered = memberDataAll.filter(m =>
        (m.nama || '').toLowerCase().includes(q) || (m.id || '').toLowerCase().includes(q)
    );
    list.innerHTML = `
        <button type="button" onclick="window.pilihMember(null)" class="w-full text-left pos-surface rounded-xl p-2.5 text-xs font-bold hover:border-mantine-blue border border-transparent transition">
            Pelanggan Umum (Non-Member)
        </button>
    ` + filtered.map(m => `
        <button type="button" onclick="window.pilihMember('${escapeJS(m.id)}')" class="w-full text-left pos-surface rounded-xl p-2.5 flex items-center justify-between hover:border-mantine-blue border border-transparent transition">
            <div>
                <div class="text-xs font-bold pos-heading">${escapeHTML(m.nama || 'Member')}</div>
                <div class="text-[10px] pos-muted">HP: ${escapeHTML(m.id)} • Poin: ${m.poin || 0}</div>
            </div>
            <span class="text-[10px] font-bold ${(m.hutang || 0) > 0 ? 'text-amber-500' : 'text-emerald-500'}">
                ${(m.hutang || 0) > 0 ? 'Hutang ' + toRupiah(m.hutang) : 'Lunas'}
            </span>
        </button>
    `).join('');
};

window.pilihMember = function(phoneId) {
    if (!phoneId) {
        window.lepasMember();
        window.tutupModalMember();
        return;
    }
    const found = memberDataAll.find(m => m.id === phoneId);
    if (found) {
        activeMember = { ...found };
        localStorage.setItem("pos_recovery_member", JSON.stringify(activeMember));
        window.showActiveMemberUI();
        window.renderKeranjang();
        window.tutupModalMember();
        window.showToast(`Member ${found.nama} dipilih`, "success");
    }
};

window.lepasMember = function() {
    activeMember = null;
    localStorage.removeItem("pos_recovery_member");
    window.showActiveMemberUI();
    if (selectedPaymentMethod === 'Kasbon') window.pilihMetodeBayar('Tunai');
    window.renderKeranjang();
};

document.getElementById('member-reg-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return window.showToast("Butuh koneksi internet untuk mendaftar member baru!", "warning");
    const nama = String(document.getElementById('member-reg-name')?.value || '').trim();
    const phone = String(document.getElementById('member-reg-phone')?.value || '').trim();
    if (!nama || !phone) return window.showToast("Nama dan No. HP wajib diisi!", "warning");
    const btn = document.getElementById('btn-register-member');
    if (btn) { btn.disabled = true; btn.textContent = "Menyimpan..."; }
    try {
        const existingSnap = await getDoc(doc(db, "members", phone));
        if (existingSnap.exists()) {
            activeMember = { id: phone, ...existingSnap.data() };
            window.showToast(`Nomor ${phone} sudah terdaftar sebagai ${activeMember.nama}`, "info");
        } else {
            const newMemberData = { nama, poin: 0, hutang: 0 };
            await setDoc(doc(db, "members", phone), newMemberData);
            activeMember = { id: phone, ...newMemberData };
            await logActivity("MEMBER_BARU", `Pendaftaran member ${nama} (${phone})`);
            window.showToast(`Member ${nama} berhasil didaftarkan!`, "success");
        }
        localStorage.setItem("pos_recovery_member", JSON.stringify(activeMember));
        e.target.reset();
        window.showActiveMemberUI();
        window.renderKeranjang();
        window.tutupModalMember();
    } catch (err) {
        console.error(err);
        window.showToast("Gagal mendaftarkan member: " + err.message, "error");
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = "➕ Daftar & Pilih"; }
    }
});

// Piutang / Kasbon
window.bukaModalBayarPiutang = function(id) {
    const member = memberDataAll.find(m => m.id === id);
    if (!member) return;
    piutangAktifDipilih = member;
    document.getElementById('piutang-member-name').textContent = member.nama || member.id;
    document.getElementById('piutang-member-hutang').textContent = toRupiah(member.hutang);
    document.getElementById('piutang-bayar-input').value = formatInputRibuan(member.hutang);
    openModal('bayar-piutang-modal');
};

window.tutupModalBayarPiutang = function() {
    closeModal('bayar-piutang-modal');
    piutangAktifDipilih = null;
};

window.submitPelunasanPiutang = async function() {
    if (!piutangAktifDipilih || !activeShiftSession) {
        return window.showToast("Sesi Shift Kasir harus aktif untuk menerima pembayaran!", "warning");
    }
    const inputVal = Math.max(0, parseInputRibuan(document.getElementById('piutang-bayar-input')?.value || "0"));
    if (inputVal <= 0 || inputVal > (piutangAktifDipilih.hutang || 0)) {
        return window.showToast("Nominal pelunasan tidak valid!", "error");
    }
    const btn = document.getElementById('btn-submit-piutang');
    if (btn) { btn.disabled = true; btn.textContent = "Memproses..."; }
    const namaKasirAman = (auth.currentUser?.email || 'kasir@toko.com').split('@')[0];

    try {
        if (!navigator.onLine) {
            const trxData = {
                waktuLokal: new Date().toISOString(),
                tipe: "pelunasan_piutang",
                totalAkhir: inputVal,
                profit: 0,
                metodePembayaran: "Pelunasan Hutang (Tunai)",
                namaKasir: namaKasirAman,
                memberId: piutangAktifDipilih.id,
                memberName: piutangAktifDipilih.nama,
                tunaiMasukLaci: inputVal,
                shiftId: activeShiftSession.id,
                isOfflinePending: true
            };
            const isSaved = await saveTransactionOffline(trxData);
            if (!isSaved) throw new Error("Penyimpanan lokal penuh.");
            const mIdx = memberDataAll.findIndex(m => m.id === piutangAktifDipilih.id);
            if (mIdx > -1) {
                memberDataAll[mIdx].hutang = Math.max(0, (memberDataAll[mIdx].hutang || 0) - inputVal);
                localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll));
            }
            activeShiftSession.totalTunai = (activeShiftSession.totalTunai || 0) + inputVal;
            localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
            window.showToast("OFFLINE: Pelunasan dicatat lokal!", "info");
            window.tutupModalBayarPiutang();
            renderPiutangList();
            updateShiftUI(true);
        } else {
            await updateDoc(doc(db, "members", piutangAktifDipilih.id), { hutang: increment(-inputVal) });
            await logActivity("PELUNASAN_KASBON", `Terima pelunasan ${toRupiah(inputVal)} dari ${piutangAktifDipilih.nama}`);
            await addDoc(salesRef, {
                waktu: serverTimestamp(),
                tipe: "pelunasan_piutang",
                totalAkhir: inputVal,
                profit: 0,
                metodePembayaran: "Pelunasan Hutang (Tunai)",
                namaKasir: namaKasirAman,
                memberId: piutangAktifDipilih.id,
                memberName: piutangAktifDipilih.nama
            });
            await updateDoc(doc(db, "shift", activeShiftSession.id), { totalTunai: increment(inputVal) });
            window.showToast("Pelunasan kasbon berhasil dicatat!", "success");
            window.tutupModalBayarPiutang();
        }
    } catch (err) {
        console.error(err);
        window.showToast("Gagal memproses pelunasan: " + err.message, "error");
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = "✅ Lunasi Cicilan"; }
    }
};

// ==========================================
// 7. PROSES CHECKOUT (ONLINE & OFFLINE)
// ==========================================
window.prosesCheckout = async function() {
    const btnCheckout = document.getElementById('btn-checkout');
    if (!btnCheckout || btnCheckout.disabled || keranjang.length === 0 || !activeShiftSession) {
        if (!activeShiftSession) window.showToast("Buka shift kasir terlebih dahulu!", "warning");
        return;
    }
    btnCheckout.disabled = true;
    btnCheckout.textContent = "MEMPROSES...";

    let totalModalHPP = 0;
    keranjang.forEach(item => { totalModalHPP += ((item.cost || 0) * item.qty); });
    const totalProfit = (globalGrandTotal - globalTaxAmount - globalServiceAmount) - totalModalHPP;
    let tunaiMasukLaci = 0;

    const generateTrxId = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let r = '';
        for (let i = 0; i < 4; i++) r += chars.charAt(Math.floor(Math.random() * chars.length));
        return "TRX-" + Date.now().toString().slice(-4) + "-" + r;
    };

    const namaKasirAman = (auth.currentUser?.email || 'kasir@toko.com').split('@')[0];
    const nonCashRefVal = String(document.getElementById('noncash-ref')?.value || '').trim();

    const trxData = {
        id: generateTrxId(),
        items: [...keranjang],
        subtotal: globalSubtotal,
        diskon: globalDiskon,
        pajak: globalTaxAmount,
        serviceCharge: globalServiceAmount,
        totalAkhir: globalGrandTotal,
        totalModal: totalModalHPP,
        profit: totalProfit,
        namaKasir: namaKasirAman,
        memberId: activeMember ? activeMember.id : null,
        memberName: activeMember ? activeMember.nama : null,
        voucherDigunakan: appliedVoucherCode || null,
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
        trxData.metodePembayaran = "Kasbon";
        trxData.uangBayar = 0;
        trxData.kembalian = 0;
    } else if (selectedPaymentMethod === 'Tunai') {
        trxData.metodePembayaran = "Tunai";
        trxData.uangBayar = Math.max(0, parseInputRibuan(document.getElementById('cash-paid')?.value || "0"));
        trxData.kembalian = trxData.uangBayar - globalGrandTotal;
        tunaiMasukLaci = globalGrandTotal;
    } else {
        trxData.metodePembayaran = nonCashRefVal ? `Non-Tunai (${nonCashRefVal})` : "Non-Tunai";
        trxData.uangBayar = globalGrandTotal;
        trxData.kembalian = 0;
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
                await updateDoc(doc(db, "shift", activeShiftSession.id), {
                    totalPenjualan: increment(globalGrandTotal),
                    totalTunai: increment(tunaiMasukLaci)
                });
                isOnlineSuccess = true;
            } catch (err) {
                console.error("Online checkout fallback ke offline:", err);
            }
        }

        if (!isOnlineSuccess) {
            trxData.waktuLokal = new Date().toISOString();
            trxData.isOfflinePending = true;
            trxData.tunaiMasukLaci = tunaiMasukLaci;
            delete trxData.waktu;
            const isSaved = await saveTransactionOffline(trxData);
            if (!isSaved) throw new Error("Memori offline browser penuh.");

            for (const item of trxData.items) {
                const found = databaseBarang.find(x => x.id === item.id);
                if (found) found.stok = Math.max(0, (found.stok || 0) - item.qty);
            }
            localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));

            if (selectedPaymentMethod === 'Kasbon' && activeMember) {
                const mIdx = memberDataAll.findIndex(m => m.id === activeMember.id);
                if (mIdx > -1) {
                    memberDataAll[mIdx].hutang = (memberDataAll[mIdx].hutang || 0) + globalGrandTotal;
                    localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll));
                }
            } else if (activeMember && selectedPaymentMethod !== 'Kasbon') {
                const mIdx = memberDataAll.findIndex(m => m.id === activeMember.id);
                const addPoin = Math.floor(globalGrandTotal / (globalSettings.kelipatanPoin || 10000));
                if (mIdx > -1 && addPoin > 0) {
                    memberDataAll[mIdx].poin = (memberDataAll[mIdx].poin || 0) + addPoin;
                    localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll));
                }
            }

            activeShiftSession.totalPenjualan = (activeShiftSession.totalPenjualan || 0) + globalGrandTotal;
            activeShiftSession.totalTunai = (activeShiftSession.totalTunai || 0) + tunaiMasukLaci;
            localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
            updateShiftUI(true);
            renderKatalogKasir();
        }

        const isBluetoothPrinted = await printDirectBluetooth(formatStrukBT(trxData));
        if (!isBluetoothPrinted) {
            window.cetakStrukThermal(trxData);
        }

        keranjang = [];
        localStorage.removeItem("pos_recovery_cart");
        appliedVoucher = null;
        appliedVoucherCode = null;
        if (document.getElementById('voucher-code')) document.getElementById('voucher-code').value = "";
        if (document.getElementById('cash-paid')) document.getElementById('cash-paid').value = "";
        if (document.getElementById('noncash-ref')) document.getElementById('noncash-ref').value = "";
        window.lepasMember();
        window.pilihMetodeBayar('Tunai');
        window.renderKeranjang();
        window.switchCartTab('list');
        window.toggleMobileCart(false);
        applyFiltersAndStats();
        window.showToast(isOnlineSuccess ? `Transaksi ${trxData.id} berhasil!` : `OFFLINE: ${trxData.id} tersimpan lokal!`, "success");
    } catch (err) {
        console.error(err);
        window.showToast("GAGAL MEMPROSES TRANSAKSI: " + err.message, "error");
    } finally {
        btnCheckout.disabled = (keranjang.length === 0);
        btnCheckout.textContent = "✅ Selesaikan Bayar";
    }
};

// ==========================================
// 8. RENDER LIST & GRAFIK (KASIR / GUDANG / DASHBOARD / RIWAYAT)
// ==========================================
function renderKatalogKasir() {
    const categoriesSet = new Set(databaseBarang.map(i => i.kategori || 'Umum'));
    const catContainer = document.getElementById('kasir-categories');
    const datalist = document.getElementById('kategori-datalist');
    if (datalist) {
        datalist.innerHTML = Array.from(categoriesSet).map(c => `<option value="${escapeHTML(c)}">`).join('');
    }
    if (catContainer) {
        catContainer.innerHTML =
            `<button type="button" onclick="window.setFilterKategori('Semua')" class="px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 whitespace-nowrap transition ${filterKategoriAktif === 'Semua' ? 'bg-mantine-blue text-white shadow' : 'pos-btn-sec'}">Semua</button>` +
            Array.from(categoriesSet).map(cat =>
                `<button type="button" onclick="window.setFilterKategori('${escapeJS(cat)}')" class="px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 whitespace-nowrap transition ${filterKategoriAktif === cat ? 'bg-mantine-blue text-white shadow' : 'pos-btn-sec'}">${escapeHTML(cat)}</button>`
            ).join('');
    }

    const filtered = databaseBarang.filter(i =>
        (filterKategoriAktif === 'Semua' || (i.kategori || 'Umum') === filterKategoriAktif) &&
        (((i.nama || '').toLowerCase().includes(kataKunciPencarian)) || ((i.barcode || '').toLowerCase().includes(kataKunciPencarian)))
    );

    const katContainer = document.getElementById('kasir-katalog');
    if (!katContainer) return;
    if (filtered.length === 0) {
        katContainer.innerHTML = `<div class="col-span-full pos-card rounded-2xl p-8 text-center text-xs pos-muted italic">Produk tidak ditemukan.</div>`;
        return;
    }

    katContainer.innerHTML = filtered.slice(0, kasirItemLimit).map(i => {
        const stok = i.stok || 0;
        const out = stok <= 0;
        const isLow = stok > 0 && stok <= (globalSettings.batasStok || 5);
        const stockBadge = out
            ? 'bg-red-500/15 text-red-400'
            : isLow
                ? 'bg-amber-500/15 text-amber-500'
                : 'bg-emerald-500/15 text-emerald-500';
        return `<button type="button" onclick="window.tambahKeKeranjang('${escapeJS(i.id)}')" ${out ? 'disabled' : ''} class="pos-card rounded-2xl p-3.5 text-left flex flex-col justify-between gap-2 transition hover:border-mantine-blue active:scale-[0.97] ${out ? 'opacity-50 cursor-not-allowed' : ''}">
            <div class="flex items-start justify-between gap-1.5 w-full">
                <span class="text-[10px] font-bold text-mantine-blue uppercase truncate bg-mantine-blue/10 px-2 py-0.5 rounded-md max-w-[60%]">${escapeHTML(i.kategori || 'Umum')}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${stockBadge}">${out ? 'Habis' : 'Stok ' + formatInputRibuan(stok)}</span>
            </div>
            <div>
                <div class="text-xs sm:text-sm font-bold pos-heading line-clamp-2 leading-snug">${escapeHTML(i.nama || 'Item')}</div>
                ${i.barcode ? `<div class="text-[10px] pos-muted mt-0.5 truncate">📟 ${escapeHTML(i.barcode)}</div>` : ''}
            </div>
            <div class="text-sm sm:text-base font-black text-emerald-500 mt-1">${toRupiah(i.harga)}</div>
        </button>`;
    }).join('');

    if (filtered.length > kasirItemLimit) {
        katContainer.innerHTML += `<div class="col-span-full flex justify-center py-4">
            <button type="button" onclick="window.loadMoreKasir()" class="pos-btn-sec px-6 py-2.5 text-xs font-bold rounded-xl shadow transition">Tampilkan Lebih Banyak (${filtered.length - kasirItemLimit})</button>
        </div>`;
    }
}

function renderGudangList() {
    const container = document.getElementById('gudang-list');
    const totalEl = document.getElementById('gudang-total-item');
    const lowStockEl = document.getElementById('kpi-low-stock');

    const lowCount = databaseBarang.filter(i => (i.stok || 0) <= (globalSettings.batasStok || 5)).length;
    if (lowStockEl) lowStockEl.textContent = `${lowCount} stok menipis`;

    if (!container) return;
    let filtered = databaseBarang.filter(i => {
        const kw = kataKunciGudang.toLowerCase();
        return ((i.nama || '').toLowerCase().includes(kw)) ||
               ((i.barcode || '').toLowerCase().includes(kw)) ||
               ((i.kategori || '').toLowerCase().includes(kw)) ||
               ((i.catatan || '').toLowerCase().includes(kw));
    });
    filtered.sort((a, b) => {
        const nameA = (a.nama || '').toLowerCase(), nameB = (b.nama || '').toLowerCase();
        return sortGudangOrder === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
    });
    if (totalEl) totalEl.textContent = formatInputRibuan(filtered.length);
    if (filtered.length === 0) {
        container.innerHTML = `<p class="text-xs pos-muted italic text-center py-8">Barang tidak ditemukan.</p>`;
        return;
    }

    container.innerHTML = filtered.slice(0, gudangItemLimit).map(i => {
        let supName = "";
        if (i.supplierId) {
            const sup = databasePemasok.find(x => x.id === i.supplierId);
            if (sup) supName = sup.nama;
        }
        const isLow = (i.stok || 0) <= (globalSettings.batasStok || 5);
        const stockBadge = isLow ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-500';
        return `<div class="pos-surface p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-mantine-blue/50 transition">
            <div class="min-w-0">
                <div class="text-[10px] font-bold pos-muted uppercase tracking-wider flex flex-wrap gap-x-2 gap-y-0.5 mb-1">
                    <span>${escapeHTML(i.barcode ? '📟 ' + i.barcode : 'NO BARCODE')}</span>
                    <span class="text-amber-500">🏷️ ${escapeHTML(i.kategori || 'Umum')}</span>
                    ${supName ? `<span class="text-mantine-blue">🚚 ${escapeHTML(supName)}</span>` : ''}
                </div>
                <h3 class="font-bold pos-heading text-sm truncate">${escapeHTML(i.nama || 'Item')}</h3>
                ${i.catatan ? `<p class="text-[11px] pos-muted mt-0.5 italic">📝 ${escapeHTML(i.catatan)}</p>` : ''}
                <div class="flex flex-wrap items-center gap-2 mt-1.5">
                    <span class="text-xs font-black text-emerald-500">${toRupiah(i.harga)}</span>
                    <span class="text-[11px] pos-muted">Modal: ${toRupiah(i.cost || 0)}</span>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${stockBadge}">Stok: ${formatInputRibuan(i.stok || 0)}</span>
                </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" onclick="window.duplikatBarang('${escapeJS(i.id)}')" class="pos-btn-sec px-2.5 py-1.5 text-[11px] font-bold rounded-lg">Copy</button>
                <button type="button" onclick="window.editBarang('${escapeJS(i.id)}')" class="px-2.5 py-1.5 bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 text-[11px] font-bold rounded-lg">Ubah</button>
                <button type="button" onclick="window.hapusBarang('${escapeJS(i.id)}')" class="px-2.5 py-1.5 bg-red-500/15 text-red-400 hover:bg-red-500/25 text-[11px] font-bold rounded-lg">Hapus</button>
            </div>
        </div>`;
    }).join('');

    if (filtered.length > gudangItemLimit) {
        container.innerHTML += `<div class="flex justify-center py-3">
            <button type="button" onclick="window.loadMoreGudang()" class="pos-btn-sec px-5 py-2 text-xs font-bold rounded-xl">Tampilkan Lebih Banyak (${filtered.length - gudangItemLimit} lagi)</button>
        </div>`;
    }
}

function renderPiutangList() {
    const listContainer = document.getElementById('piutang-list');
    const totalEl = document.getElementById('kasbon-total-piutang');
    const memberBerhutang = memberDataAll.filter(m => (m.hutang || 0) > 0).sort((a, b) => (b.hutang || 0) - (a.hutang || 0));
    const totalPiutang = memberBerhutang.reduce((s, m) => s + (m.hutang || 0), 0);
    if (totalEl) totalEl.textContent = toRupiah(totalPiutang);
    if (!listContainer) return;

    if (memberBerhutang.length === 0) {
        listContainer.innerHTML = `<div class="col-span-full pos-card p-8 rounded-2xl text-center"><p class="text-sm font-bold text-emerald-500">🎉 Bersih! Tidak ada pelanggan yang berhutang.</p></div>`;
        return;
    }
    listContainer.innerHTML = memberBerhutang.map(m => `
        <div class="pos-card p-4 rounded-2xl space-y-3 relative overflow-hidden">
            <div class="flex items-start justify-between gap-2">
                <div>
                    <p class="text-sm font-black pos-heading">${escapeHTML(m.nama || 'Pelanggan')}</p>
                    <p class="text-xs pos-muted">📞 ${escapeHTML(m.id)}</p>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-500">Kasbon</span>
            </div>
            <div class="pos-surface p-3 rounded-xl">
                <p class="text-[10px] font-bold pos-muted uppercase">Total Hutang</p>
                <p class="text-lg font-black text-amber-500">${toRupiah(m.hutang)}</p>
            </div>
            <button type="button" onclick="window.bukaModalBayarPiutang('${escapeJS(m.id)}')" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl transition">💵 Lunasi Cicilan</button>
        </div>
    `).join('');
}

async function applyFiltersAndStats() {
    let totalOmset = 0, totalProfit = 0, totalTrx = 0, totalItems = 0;
    let produkCounts = {};
    let allSales = [...riwayatPenjualan];
    const offlineSales = await loadOfflineTransactions();
    if (offlineSales && offlineSales.length > 0) {
        allSales = [...offlineSales.reverse(), ...allSales];
    }
    dataPenjualanTerfilter = allSales.filter(sale => sale.tipe !== "pelunasan_piutang");
    dataPenjualanTerfilter.forEach(sale => {
        totalOmset += Math.round(sale.totalAkhir || 0);
        totalProfit += Math.round(sale.profit || 0);
        totalTrx++;
        if (Array.isArray(sale.items)) {
            sale.items.forEach(i => {
                totalItems += i.qty || 0;
                produkCounts[i.nama || 'Item'] = (produkCounts[i.nama || 'Item'] || 0) + (i.qty || 0);
            });
        }
    });

    if (document.getElementById('dash-omset')) document.getElementById('dash-omset').textContent = toRupiah(totalOmset);
    if (document.getElementById('dash-profit')) document.getElementById('dash-profit').textContent = toRupiah(totalProfit);
    if (document.getElementById('dash-transaksi')) document.getElementById('dash-transaksi').textContent = totalTrx;
    if (document.getElementById('dash-items')) document.getElementById('dash-items').textContent = `${totalItems} pcs`;

    const sortedProduk = Object.entries(produkCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    renderChart(sortedProduk.map(p => p[0]), sortedProduk.map(p => p[1]));
    renderRiwayatTable();
}

function renderChart(labels, values) {
    if (typeof Chart === 'undefined') return;
    const ctx = document.getElementById('chartProdukTerlaris');
    if (!ctx) return;
    if (chartInstance) chartInstance.destroy();
    if (labels.length === 0) { labels = ["Belum ada data"]; values = [0]; }

    const isLight = document.documentElement.classList.contains('theme-light');
    const tickColor = isLight ? '#475569' : '#909296';
    const gridColor = isLight ? 'rgba(148,163,184,0.25)' : 'rgba(55,58,64,0.6)';

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Qty Terjual',
                data: values,
                backgroundColor: '#1971c2',
                hoverBackgroundColor: '#1864ab',
                borderRadius: 8,
                maxBarThickness: 48
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { color: tickColor, font: { family: 'Inter', size: 11, weight: '600' } } },
                y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor, font: { family: 'Inter', size: 11 }, precision: 0 } }
            }
        }
    });
}

function renderRiwayatTable() {
    const tbody = document.getElementById('riwayat-list');
    if (!tbody) return;
    if (dataPenjualanTerfilter.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-xs pos-muted italic">Belum ada riwayat transaksi.</td></tr>`;
        return;
    }
    tbody.innerHTML = dataPenjualanTerfilter.map(trx => {
        const itemsStr = Array.isArray(trx.items) ? trx.items.map(i => `${escapeHTML(i.nama)} (${i.qty}x)`).join(', ') : '';
        const lookupKey = trx._docId || trx.id || trx.localId;
        return `<tr class="hover:bg-blue-500/5 transition">
            <td class="py-3 px-3">
                <div class="font-bold pos-heading text-xs">${escapeHTML(trx.id || 'OFFLINE')} ${trx.isOfflinePending ? '⏳' : ''}</div>
                <div class="text-[10px] pos-muted">${formatTanggal(trx.waktu || trx.waktuLokal)}</div>
            </td>
            <td class="py-3 px-3">
                <div class="text-xs pos-heading max-w-[240px] truncate">${itemsStr || '-'}</div>
                <div class="text-[10px] pos-muted">Kasir: ${escapeHTML((trx.namaKasir || '-').toUpperCase())}${trx.memberName ? ' • 👤 ' + escapeHTML(trx.memberName) : ''}</div>
            </td>
            <td class="py-3 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-400">${escapeHTML(trx.metodePembayaran || 'Tunai')}</span></td>
            <td class="py-3 px-3 text-right font-black text-emerald-500 text-xs sm:text-sm">${toRupiah(trx.totalAkhir)}</td>
            <td class="py-3 px-3 text-center">
                <button type="button" onclick="window.reprintTrx('${escapeJS(lookupKey)}')" class="pos-btn-sec px-2.5 py-1.5 rounded-lg text-[11px] font-bold">🖨️ Struk</button>
            </td>
        </tr>`;
    }).join('');
}

function renderShiftLogs() {
    const tbody = document.getElementById('shift-log-list');
    if (!tbody) return;
    if (dataShiftAll.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-xs pos-muted italic">Belum ada riwayat shift.</td></tr>`;
        return;
    }
    tbody.innerHTML = dataShiftAll.map(s => `
        <tr>
            <td class="py-2.5 px-3">
                <p class="font-bold text-xs pos-heading">${escapeHTML((s.namaKasir || 'Unknown').toUpperCase())}</p>
                <p class="text-[10px] pos-muted">${formatTanggal(s.waktuBuka)}</p>
            </td>
            <td class="py-2.5 px-3 text-right text-xs">${toRupiah(s.modalAwal)}</td>
            <td class="py-2.5 px-3 text-right text-xs text-emerald-500 font-bold">${toRupiah(s.totalPenjualan || 0)}</td>
            <td class="py-2.5 px-3 text-right text-xs">${s.status === 'buka' ? '-' : toRupiah(s.uangFisikAktual)}</td>
            <td class="py-2.5 px-3 text-center">
                ${s.status === 'buka'
                    ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500 animate-pulse">AKTIF</span>'
                    : ((s.selisih || 0) === 0
                        ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-400">Pas</span>'
                        : ((s.selisih || 0) > 0
                            ? `<span class="text-blue-400 font-bold text-xs">+${toRupiah(s.selisih)}</span>`
                            : `<span class="text-red-400 font-bold text-xs">${toRupiah(s.selisih)}</span>`))}
            </td>
        </tr>
    `).join('');
}

function renderAuditLogs() {
    const container = document.getElementById('audit-log-list');
    if (!container) return;
    if (auditLogsData.length === 0) {
        container.innerHTML = `<p class="text-xs pos-muted italic text-center py-6">Belum ada log aktivitas.</p>`;
        return;
    }
    container.innerHTML = auditLogsData.map(log => `
        <div class="pos-surface rounded-xl p-2.5 text-xs">
            <div class="flex items-center justify-between gap-2 mb-1">
                <span class="px-1.5 py-0.5 rounded font-black text-[9px] bg-blue-500/15 text-blue-400">${escapeHTML(log.action || '-')}</span>
                <span class="text-[10px] pos-muted">${formatTanggal(log.timestamp)}</span>
            </div>
            <div class="pos-heading font-medium leading-snug">${escapeHTML(log.detail || '-')}</div>
            <div class="text-[10px] pos-muted mt-0.5">👤 ${escapeHTML(log.user || 'Sistem')}</div>
        </div>
    `).join('');
}

function renderPemasokList() {
    const container = document.getElementById('pemasok-list');
    if (!container) return;
    if (databasePemasok.length === 0) {
        container.innerHTML = `<p class="col-span-full text-xs pos-muted italic text-center py-8">Belum ada data Pemasok. Silakan tambahkan.</p>`;
        return;
    }
    container.innerHTML = databasePemasok.map(p => `
        <div class="pos-card p-4 rounded-2xl flex flex-col justify-between gap-3">
            <div>
                <h3 class="font-bold pos-heading text-sm">${escapeHTML(p.nama)}</h3>
                ${p.kontak ? `<p class="text-xs text-mantine-blue font-semibold mt-1">📞 ${escapeHTML(p.kontak)}</p>` : ''}
                ${p.info ? `<p class="text-xs pos-muted mt-1">${escapeHTML(p.info)}</p>` : ''}
            </div>
            <div class="flex gap-2 pt-2.5 border-t pos-border">
                <button type="button" onclick="window.editPemasok('${escapeJS(p.id)}')" class="flex-1 py-1.5 bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 text-xs font-bold rounded-lg">Ubah</button>
                <button type="button" onclick="window.hapusPemasok('${escapeJS(p.id)}')" class="flex-1 py-1.5 bg-red-500/15 text-red-400 hover:bg-red-500/25 text-xs font-bold rounded-lg">Hapus</button>
            </div>
        </div>
    `).join('');
}

function renderPemasokDropdown() {
    const select = document.getElementById('item-supplier');
    if (!select) return;
    const currentVal = select.value;
    select.innerHTML = `<option value="">-- Tanpa Pemasok --</option>` +
        databasePemasok.map(p => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.nama)}</option>`).join('');
    if (currentVal) select.value = currentVal;
}

function renderAdminVouchers() {
    const tbody = document.getElementById('admin-voucher-list');
    if (!tbody) return;
    const vouchers = globalSettings.vouchers || {};
    const keys = Object.keys(vouchers);
    if (keys.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4 pos-muted italic">Belum ada voucher aktif.</td></tr>`;
        return;
    }
    tbody.innerHTML = keys.map(k => {
        const v = vouchers[k];
        const label = v.type === 'percent' ? `${v.value}%` : toRupiah(v.value);
        return `<tr>
            <td class="py-2.5 px-2 font-bold text-mantine-blue">${escapeHTML(k)}</td>
            <td class="py-2.5 px-2 pos-muted uppercase text-[10px] font-bold">${escapeHTML(v.type)}</td>
            <td class="py-2.5 px-2 font-bold pos-heading">${label}</td>
            <td class="py-2.5 px-2 text-right"><button type="button" onclick="window.hapusVoucherAdmin('${escapeJS(k)}')" class="px-2.5 py-1 bg-red-500/15 text-red-400 font-bold rounded-lg text-[11px]">Hapus</button></td>
        </tr>`;
    }).join('');
}

// ==========================================
// 9. OFFLINE SYNC (INDEXED DB - FIXED PROMISE)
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
        return await new Promise(resolve => {
            const req = idb.transaction(OFFLINE_STORE_NAME, "readonly").objectStore(OFFLINE_STORE_NAME).getAll();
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

async function deleteOfflineIds(idb, syncedIds) {
    return new Promise((resolve, reject) => {
        const tx = idb.transaction(OFFLINE_STORE_NAME, "readwrite");
        const store = tx.objectStore(OFFLINE_STORE_NAME);
        syncedIds.forEach(id => store.delete(id));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

async function syncOfflineTransactions() {
    if (!navigator.onLine || isSyncingOffline) return;
    document.getElementById('offline-indicator')?.classList.add('hidden');
    const pill = document.getElementById('nav-role-pill');
    if (pill) { pill.textContent = "ONLINE"; pill.className = "px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"; }

    isSyncingOffline = true;
    try {
        const idb = await initIndexedDB();
        const pendingSales = await loadOfflineTransactions();
        let successCount = 0, syncedIds = [];

        for (const sale of pendingSales) {
            try {
                const localId = sale.localId;
                const payload = { ...sale };
                delete payload.localId;
                delete payload.isOfflinePending;
                const tunaiMasukLaci = payload.tunaiMasukLaci || 0;
                delete payload.tunaiMasukLaci;
                payload.waktu = payload.waktuLokal ? new Date(payload.waktuLokal) : serverTimestamp();

                await addDoc(salesRef, payload);
                if (payload.tipe === "pelunasan_piutang") {
                    await updateDoc(doc(db, "members", payload.memberId), { hutang: increment(-payload.totalAkhir) });
                    if (payload.shiftId) await updateDoc(doc(db, "shift", payload.shiftId), { totalTunai: increment(tunaiMasukLaci) });
                } else {
                    for (const item of (payload.items || [])) {
                        try { await updateDoc(doc(db, "barang", item.id), { stok: increment(-item.qty) }); } catch (e) {}
                    }
                    if (payload.memberId && payload.metodePembayaran === "Kasbon") {
                        await updateDoc(doc(db, "members", payload.memberId), { hutang: increment(payload.totalAkhir) });
                    } else if (payload.memberId && payload.metodePembayaran !== "Kasbon") {
                        const addPoin = Math.floor(payload.totalAkhir / (globalSettings.kelipatanPoin || 10000));
                        if (addPoin > 0) await updateDoc(doc(db, "members", payload.memberId), { poin: increment(addPoin) });
                    }
                    if (payload.shiftId) {
                        await updateDoc(doc(db, "shift", payload.shiftId), {
                            totalPenjualan: increment(payload.totalAkhir),
                            totalTunai: increment(tunaiMasukLaci)
                        });
                    }
                }
                syncedIds.push(localId);
                successCount++;
            } catch (e) { console.error("Sync item failed:", e); }
        }

        if (syncedIds.length > 0) await deleteOfflineIds(idb, syncedIds);

        const offlineLogs = JSON.parse(localStorage.getItem('pos_offline_logs') || '[]');
        if (offlineLogs.length > 0) {
            let failedLogs = [];
            for (const log of offlineLogs) {
                try {
                    log.timestamp = log.timestamp ? new Date(log.timestamp) : serverTimestamp();
                    await addDoc(auditLogsRef, log);
                } catch (e) { failedLogs.push(log); }
            }
            if (failedLogs.length > 0) localStorage.setItem('pos_offline_logs', JSON.stringify(failedLogs));
            else localStorage.removeItem('pos_offline_logs');
        }

        if (successCount > 0) {
            await logActivity("SYNC_OFFLINE", `Sukses sinkron ${successCount} transaksi offline.`);
            window.showToast(`Koneksi stabil! ${successCount} transaksi offline tersinkron.`, "success");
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
    document.getElementById('offline-indicator')?.classList.remove('hidden');
    const pill = document.getElementById('nav-role-pill');
    if (pill) { pill.textContent = "OFFLINE"; pill.className = "px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded bg-amber-500/15 text-amber-500 border border-amber-500/30"; }
    applyFiltersAndStats();
});

// ==========================================
// 10. AUDIT LOG, BARCODE, VOICE & PRINTER
// ==========================================
async function logActivity(actionType, actionDetails) {
    const userEmail = auth.currentUser ? (auth.currentUser?.email || 'kasir@toko.com').split('@')[0] : "Sistem";
    const logObj = { user: userEmail, action: actionType, detail: actionDetails };
    if (!navigator.onLine) {
        logObj.timestamp = new Date().toISOString();
        const offlineLogs = JSON.parse(localStorage.getItem('pos_offline_logs') || '[]');
        offlineLogs.push(logObj);
        localStorage.setItem('pos_offline_logs', JSON.stringify(offlineLogs));
        return;
    }
    try {
        logObj.timestamp = serverTimestamp();
        await addDoc(auditLogsRef, logObj);
    } catch (e) { console.error(e); }
}

// Input formatter & shortcuts
document.addEventListener('input', (e) => {
    if (e.target && e.target.classList.contains('input-ribuan')) {
        e.target.value = formatInputRibuan(e.target.value);
    }
    if (e.target && e.target.id === 'cash-paid') {
        window.hitungUangKembalian();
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
        window.terapkanPengaturanLayar();
    }
});

document.getElementById('auth-pin-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); window.verifikasiPin(); }
});

// Hardware Barcode Scanner listener
let barcodeBuffer = "", barcodeTimeout = null, isProcessingBarcode = false;
document.addEventListener("keydown", (e) => {
    if ((e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') && e.target.id !== 'kasir-search') return;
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
            window.showToast(`Barcode [${barcodeBuffer}] tidak ditemukan!`, "warning");
            const searchInput = document.getElementById('kasir-search');
            if (searchInput) searchInput.value = "";
        }
        barcodeBuffer = "";
        setTimeout(() => { isProcessingBarcode = false; }, 100);
    } else if (e.key.length === 1) {
        barcodeBuffer += e.key;
        clearTimeout(barcodeTimeout);
        barcodeTimeout = setTimeout(() => { barcodeBuffer = ""; }, 60);
    }
});

document.getElementById('kasir-search')?.addEventListener('input', (e) => {
    kataKunciPencarian = e.target.value.toLowerCase();
    kasirItemLimit = 36;
    renderKatalogKasir();
});

document.getElementById('gudang-search')?.addEventListener('input', (e) => {
    kataKunciGudang = e.target.value.toLowerCase();
    gudangItemLimit = 30;
    renderGudangList();
});

window.loadMoreKasir = () => { kasirItemLimit += 36; renderKatalogKasir(); };
window.loadMoreGudang = () => { gudangItemLimit += 30; renderGudangList(); };
window.setFilterKategori = (cat) => { filterKategoriAktif = cat; kasirItemLimit = 36; renderKatalogKasir(); };
window.toggleSortGudang = () => {
    sortGudangOrder = sortGudangOrder === 'asc' ? 'desc' : 'asc';
    const btn = document.getElementById('btn-sort-gudang');
    if (btn) btn.innerHTML = sortGudangOrder === 'asc' ? 'Urutkan: A-Z ⬇️' : 'Urutkan: Z-A ⬆️';
    gudangItemLimit = 30;
    renderGudangList();
};

function startVoiceHelper(btnId, onTranscript) {
    const btn = document.getElementById(btnId);
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return window.showToast("Browser tidak mendukung pencarian suara.", "warning");
    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => { if (btn) { btn.classList.add('bg-red-500', 'text-white', 'animate-pulse'); btn.textContent = "🎙️"; } };
    recognition.onresult = (event) => { onTranscript(event.results[0][0].transcript); };
    recognition.onerror = () => { if (btn) { btn.classList.remove('bg-red-500', 'text-white', 'animate-pulse'); btn.textContent = "🎤"; } };
    recognition.onend = () => { if (btn) { btn.classList.remove('bg-red-500', 'text-white', 'animate-pulse'); btn.textContent = "🎤"; } };
    recognition.start();
}

window.startVoiceSearchKasir = () => startVoiceHelper('btn-voice-search-kasir', (text) => {
    const el = document.getElementById('kasir-search');
    if (el) el.value = text;
    kataKunciPencarian = text.toLowerCase();
    kasirItemLimit = 36;
    renderKatalogKasir();
    window.showToast(`Mencari: "${text}"`, "info");
});

window.startVoiceSearchGudang = () => startVoiceHelper('btn-voice-search', (text) => {
    const el = document.getElementById('gudang-search');
    if (el) el.value = text;
    kataKunciGudang = text.toLowerCase();
    gudangItemLimit = 30;
    renderGudangList();
    window.showToast(`Mencari di gudang: "${text}"`, "info");
});

// Printer Bluetooth & Thermal HTML Preview
window.connectPrinterBT = async function() {
    if (!navigator.bluetooth) return window.showToast("Browser/perangkat tidak mendukung Web Bluetooth.", "warning");
    try {
        const device = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2']
        });
        const server = await device.gatt.connect();
        window.showToast(`Pairing berhasil: ${device.name}`, "success");
        try {
            const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
            bluetoothPrintCharacteristic = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb');
            const lbl = document.getElementById('printer-bt-label');
            if (lbl) lbl.textContent = "BT Aktif ✓";
            document.getElementById('btn-connect-printer')?.classList.add('text-emerald-500');
        } catch (e) {
            console.log("Generic BT service gagal, fallback ke Print HTML", e);
        }
    } catch (e) {
        window.showToast("Koneksi Bluetooth dibatalkan/gagal.", "warning");
    }
};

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
    const lineLen = parseInt(globalSettings.printerSize) || 32;
    const lineChar = "-".repeat(lineLen);
    const eqChar = "=".repeat(lineLen);
    let struk = eqChar + "\n" + padCenter(globalSettings.namaToko, lineLen) + "\n" + padCenter(globalSettings.alamatToko, lineLen) + "\n" + lineChar + "\n";
    let tglStruk = new Date();
    if (data.waktu && data.waktu.seconds) tglStruk = new Date(data.waktu.seconds * 1000);
    else if (data.waktuLokal) tglStruk = new Date(data.waktuLokal);
    else if (data.waktu instanceof Date) tglStruk = data.waktu;

    struk += `ID   : ${data.id || 'OFFLINE'}\nWaktu: ${tglStruk.toLocaleString('id-ID')}\nKasir: ${(data.namaKasir || 'SISTEM').toUpperCase()}\n` + lineChar + "\n";
    (data.items || []).forEach(i => {
        struk += `${i.nama}\n${i.qty} x ${toRupiah(i.harga)} = ${toRupiah(i.qty * i.harga)}\n`;
    });
    struk += lineChar + "\n" + `Subtotal : ${toRupiah(data.subtotal)}\nDiskon   : -${toRupiah(data.diskon)}\n`;
    if ((data.pajak || 0) > 0) struk += `Pajak    : +${toRupiah(data.pajak)}\n`;
    if ((data.serviceCharge || 0) > 0) struk += `Service  : +${toRupiah(data.serviceCharge)}\n`;
    struk += `TOTAL    : ${toRupiah(data.totalAkhir)}\nBayar    : ${toRupiah(data.uangBayar)}\nKembali  : ${toRupiah(data.kembalian)}\n`;
    if (data.memberName) struk += `\nMember   : ${data.memberName.toUpperCase()}\n`;
    struk += lineChar + "\n" + padCenter(globalSettings.footerStruk, lineLen) + "\n\n\n\n";
    return struk;
}

window.cetakStrukThermal = function(data) {
    const area = document.getElementById('receipt-print-area');
    if (!area) return;
    let tglStruk = new Date();
    if (data.waktu && data.waktu.seconds) tglStruk = new Date(data.waktu.seconds * 1000);
    else if (data.waktuLokal) tglStruk = new Date(data.waktuLokal);
    else if (data.waktu instanceof Date) tglStruk = data.waktu;

    const widthLabel = (parseInt(globalSettings.printerSize) || 32) >= 48 ? '80mm' : '58mm';

    area.innerHTML = `
        <div class="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
            <div class="font-black text-sm">${escapeHTML(globalSettings.namaToko)}</div>
            <div>${escapeHTML(globalSettings.alamatToko)}</div>
        </div>
        <div class="text-[10px] space-y-0.5 border-b border-dashed border-slate-400 pb-2 mb-2">
            <div class="flex justify-between"><span>Trx ID:</span><span>${escapeHTML(data.id || 'OFFLINE')}</span></div>
            <div class="flex justify-between"><span>Waktu:</span><span>${tglStruk.toLocaleString('id-ID')}</span></div>
            <div class="flex justify-between"><span>Kasir:</span><span>${escapeHTML((data.namaKasir || 'SISTEM').toUpperCase())}</span></div>
            ${data.memberName ? `<div class="flex justify-between"><span>Member:</span><span>${escapeHTML(data.memberName.toUpperCase())}</span></div>` : ''}
        </div>
        <div class="space-y-1 border-b border-dashed border-slate-400 pb-2 mb-2">
            ${(data.items || []).map(i => `
                <div>
                    <div class="font-bold">${escapeHTML(i.nama || 'Item')}</div>
                    <div class="flex justify-between"><span>${i.qty} x ${toRupiah(i.harga)}</span><span>${toRupiah((i.harga || 0) * i.qty)}</span></div>
                </div>
            `).join('')}
        </div>
        <div class="space-y-0.5">
            <div class="flex justify-between"><span>Subtotal</span><span>${toRupiah(data.subtotal)}</span></div>
            ${(data.diskon || 0) > 0 ? `<div class="flex justify-between"><span>Diskon</span><span>-${toRupiah(data.diskon)}</span></div>` : ''}
            ${(data.pajak || 0) > 0 ? `<div class="flex justify-between"><span>Pajak</span><span>+${toRupiah(data.pajak)}</span></div>` : ''}
            ${(data.serviceCharge || 0) > 0 ? `<div class="flex justify-between"><span>Service</span><span>+${toRupiah(data.serviceCharge)}</span></div>` : ''}
            <div class="flex justify-between font-black text-xs pt-1 border-t border-slate-300"><span>TOTAL</span><span>${toRupiah(data.totalAkhir)}</span></div>
            <div class="flex justify-between"><span>Bayar (${escapeHTML(data.metodePembayaran || 'Tunai')})</span><span>${toRupiah(data.uangBayar)}</span></div>
            <div class="flex justify-between"><span>Kembali</span><span>${toRupiah(data.kembalian)}</span></div>
        </div>
        <div class="text-center text-[10px] mt-3 pt-2 border-t border-dashed border-slate-400">
            <div class="font-bold">${escapeHTML(globalSettings.footerStruk)}</div>
            <div class="text-[9px] text-slate-500 mt-0.5">POSPRO • ${widthLabel}</div>
        </div>
    `;
    openModal('modal-receipt');
};

window.tutupModalReceipt = function() { closeModal('modal-receipt'); };

window.reprintTrx = async function(lookupId) {
    const found = dataPenjualanTerfilter.find(t => t._docId == lookupId || t.id == lookupId || t.localId == lookupId);
    if (found) {
        const printed = await printDirectBluetooth(formatStrukBT(found));
        if (!printed) window.cetakStrukThermal(found);
        return;
    }
    if (!navigator.onLine) return window.showToast("Butuh internet untuk mengambil struk dari server.", "warning");
    try {
        const docSnap = await getDoc(doc(db, "penjualan", lookupId));
        if (docSnap.exists()) window.cetakStrukThermal(docSnap.data());
        else window.showToast("Data transaksi tidak ditemukan.", "error");
    } catch (e) {
        window.showToast("Gagal memuat data struk.", "error");
    }
};

// ==========================================
// 11. SHIFT MANAGEMENT
// ==========================================
function updateShiftUI(isActive) {
    const w = document.getElementById('shift-status-widget');
    if (!w) return;
    if (isActive && activeShiftSession) {
        const namaKasirAman = (activeShiftSession.namaKasir || (auth.currentUser?.email || 'kasir').split('@')[0]).toUpperCase();
        const laci = (activeShiftSession.modalAwal || 0) + (activeShiftSession.totalTunai || 0);
        w.innerHTML = `
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <div class="flex items-center gap-1.5">
                    <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span class="pos-muted">Sesi Aktif:</span>
                    <strong class="pos-heading">${escapeHTML(namaKasirAman)}</strong>
                </div>
                <div><span class="pos-muted">Laci:</span> <strong class="pos-heading">${toRupiah(laci)}</strong></div>
                <div><span class="pos-muted">Omset:</span> <strong class="text-mantine-blue">${toRupiah(activeShiftSession.totalPenjualan || 0)}</strong></div>
            </div>
            <button type="button" onclick="window.triggerTutupShift()" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 hover:bg-amber-500/25 transition active:scale-95">
                Tutup Sesi 🔒
            </button>
        `;
        document.getElementById('kasir-core-content')?.classList.remove('opacity-40', 'pointer-events-none');
        document.getElementById('kasir-cart-content')?.classList.remove('opacity-40', 'pointer-events-none');
    } else {
        w.innerHTML = `
            <div class="flex items-center gap-2 text-xs">
                <span class="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                <span class="font-bold text-red-400">Sesi shift ditutup. Buka shift untuk mulai transaksi.</span>
            </div>
            <button type="button" onclick="window.triggerBukaShift()" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-mantine-blue hover:bg-mantine-hover text-white transition active:scale-95">
                Buka Sesi 🔑
            </button>
        `;
        document.getElementById('kasir-core-content')?.classList.add('opacity-40', 'pointer-events-none');
        document.getElementById('kasir-cart-content')?.classList.add('opacity-40', 'pointer-events-none');
    }
}

window.tutupModalShift = function() { closeModal('shift-modal'); };

window.triggerBukaShift = function() {
    document.getElementById('shift-modal-title').textContent = "🔑 Buka Shift Kasir";
    document.getElementById('shift-input-label').textContent = "Uang Modal Fisik di Laci (Rp)";
    document.getElementById('shift-modal-summary')?.classList.add('hidden');
    document.getElementById('btn-close-shift-modal')?.classList.remove('hidden');
    document.getElementById('btn-shift-submit').textContent = "Buka Sesi";
    document.getElementById('shift-cash-input').value = "";

    const form = document.getElementById('shift-form');
    if (!form) return;
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (!navigator.onLine) return window.showToast("Koneksi internet dibutuhkan untuk membuka shift.", "warning");
        const btnSubmit = document.getElementById('btn-shift-submit');
        if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.textContent = "Menyimpan..."; }
        try {
            const val = Math.round(Math.max(0, parseInputRibuan(document.getElementById('shift-cash-input')?.value)));
            const namaKasirAman = (auth.currentUser?.email || 'kasir@toko.com').split('@')[0];
            const docRef = await addDoc(shiftsRef, {
                userId: currentUserId,
                namaKasir: namaKasirAman,
                waktuBuka: serverTimestamp(),
                modalAwal: val,
                totalPenjualan: 0,
                totalTunai: 0,
                status: "buka"
            });
            activeShiftSession = {
                id: docRef.id, userId: currentUserId, namaKasir: namaKasirAman,
                modalAwal: val, totalPenjualan: 0, totalTunai: 0, status: "buka"
            };
            localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
            await logActivity("SHIFT_BUKA", `Buka shift dengan modal ${toRupiah(val)}`);
            window.tutupModalShift();
            updateShiftUI(true);
            window.showToast("Shift berhasil dibuka!", "success");
        } catch (err) {
            window.showToast("Error: " + err.message, "error");
        } finally {
            if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.textContent = "Buka Sesi"; }
            form.reset();
        }
    };
    openModal('shift-modal');
};

window.triggerTutupShift = function() {
    if (!activeShiftSession) return;
    const expected = (activeShiftSession.modalAwal || 0) + (activeShiftSession.totalTunai || 0);
    document.getElementById('shift-modal-title').textContent = "🔒 Z-Report (Tutup Shift)";
    document.getElementById('shift-input-label').textContent = "Uang Fisik Aktual di Laci (Rp)";
    document.getElementById('btn-close-shift-modal')?.classList.remove('hidden');
    document.getElementById('btn-shift-submit').textContent = "Tutup Shift & Simpan Z-Report";

    const sumEl = document.getElementById('shift-modal-summary');
    if (sumEl) {
        sumEl.classList.remove('hidden');
        sumEl.innerHTML = `
            <div class="flex justify-between"><span class="pos-muted">Modal Awal</span><strong>${toRupiah(activeShiftSession.modalAwal)}</strong></div>
            <div class="flex justify-between"><span class="pos-muted">Total Omset</span><strong class="text-emerald-500">${toRupiah(activeShiftSession.totalPenjualan || 0)}</strong></div>
            <div class="flex justify-between"><span class="pos-muted">Uang Laci Seharusnya</span><strong class="text-mantine-blue">${toRupiah(expected)}</strong></div>
        `;
    }
    document.getElementById('shift-cash-input').value = formatInputRibuan(expected);

    const form = document.getElementById('shift-form');
    if (!form) return;
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (!navigator.onLine) return window.showToast("Koneksi internet dibutuhkan untuk menutup shift.", "warning");
        const btnSubmit = document.getElementById('btn-shift-submit');
        if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.textContent = "Validasi..."; }
        try {
            const val = Math.round(Math.max(0, parseInputRibuan(document.getElementById('shift-cash-input')?.value)));
            const selisih = Math.round(val - expected);
            await updateDoc(doc(db, "shift", activeShiftSession.id), {
                waktuTutup: serverTimestamp(),
                uangFisikAktual: val,
                selisih,
                status: "tutup"
            });
            await logActivity("SHIFT_TUTUP", `Tutup Shift. Selisih laci: ${toRupiah(selisih)}`);
            window.tutupModalShift();
            activeShiftSession = null;
            localStorage.removeItem("pos_cached_shift");
            updateShiftUI(false);
            window.showToast(`Shift ditutup. Selisih laci: ${toRupiah(selisih)}`, "info");
        } catch (err) {
            window.showToast("Error: " + err.message, "error");
        } finally {
            if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.textContent = "Tutup Shift & Simpan Z-Report"; }
            form.reset();
        }
    };
    openModal('shift-modal');
};

// ==========================================
// 12. CRUD BARANG (GUDANG), PEMASOK, VOUCHER, SETTINGS
// ==========================================
const itemForm = document.getElementById('item-form');
itemForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return window.showToast("Butuh internet untuk menyimpan barang.", "warning");
    const id = document.getElementById('item-id')?.value || '';
    const barcodeInput = String(document.getElementById('item-barcode')?.value || '').trim();
    if (barcodeInput !== "") {
        const isDuplicate = databaseBarang.find(x => (x.barcode || '').toLowerCase() === barcodeInput.toLowerCase() && x.id !== id);
        if (isDuplicate) return window.showToast(`Barcode sudah dipakai oleh: ${isDuplicate.nama}`, "error");
    }
    const btnSubmit = document.getElementById('btn-submit');
    const origText = btnSubmit ? btnSubmit.textContent : "Simpan";
    if (btnSubmit) { btnSubmit.disabled = true; btnSubmit.textContent = "Menyimpan..."; }
    try {
        const rawCost = Math.max(0, parseInputRibuan(document.getElementById('item-cost')?.value));
        const rawHrg = Math.max(0, parseInputRibuan(document.getElementById('item-price')?.value));
        const rawStk = Math.max(0, parseInputRibuan(document.getElementById('item-stock')?.value));
        const nName = String(document.getElementById('item-name')?.value || '').trim() || 'Barang Baru';
        const nCat = String(document.getElementById('item-category')?.value || '').trim() || 'Umum';
        const supId = document.getElementById('item-supplier')?.value || "";
        const nNotes = String(document.getElementById('item-notes')?.value || '').trim() || '';

        const data = {
            barcode: barcodeInput, nama: nName, kategori: nCat, catatan: nNotes,
            cost: Math.round(rawCost), harga: Math.round(rawHrg), stok: rawStk, supplierId: supId
        };
        if (id) {
            await updateDoc(doc(db, "barang", id), data);
            window.showToast(`Produk "${nName}" diperbarui!`, "success");
        } else {
            await addDoc(itemsRef, data);
            window.showToast(`Produk "${nName}" ditambahkan!`, "success");
        }
        itemForm.reset();
        if (document.getElementById('item-id')) document.getElementById('item-id').value = "";
        document.getElementById('btn-cancel')?.classList.add('hidden');
        const titleEl = document.getElementById('gudang-form-title');
        if (titleEl) titleEl.innerHTML = '<span>➕</span><span>Tambah / Edit Produk</span>';
    } catch (err) {
        console.error(err);
        window.showToast("Gagal menyimpan barang: " + err.message, "error");
    } finally {
        if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.textContent = origText; }
    }
});

function populateItemForm(item, isCopy = false) {
    document.getElementById('item-id').value = isCopy ? "" : item.id;
    document.getElementById('item-barcode').value = isCopy ? "" : (item.barcode || "");
    document.getElementById('item-name').value = isCopy ? (item.nama + " (Copy)") : (item.nama || "");
    document.getElementById('item-category').value = item.kategori || "Umum";
    document.getElementById('item-notes').value = item.catatan || "";
    document.getElementById('item-cost').value = formatInputRibuan(item.cost);
    document.getElementById('item-price').value = formatInputRibuan(item.harga);
    document.getElementById('item-stock').value = formatInputRibuan(item.stok);
    const supSelect = document.getElementById('item-supplier');
    if (supSelect) supSelect.value = item.supplierId || "";
    document.getElementById('btn-cancel')?.classList.remove('hidden');
    const titleEl = document.getElementById('gudang-form-title');
    if (titleEl) titleEl.innerHTML = isCopy ? '<span>📋</span><span>Duplikat Produk</span>' : '<span>✏️</span><span>Ubah Produk</span>';
    const panel = document.getElementById('item-form');
    if (window.innerWidth < 1024 && panel?.classList.contains('hidden')) window.toggleGudangForm();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.duplikatBarang = (id) => {
    const item = databaseBarang.find(x => x.id === id);
    if (!item) return;
    populateItemForm(item, true);
    setTimeout(() => { const el = document.getElementById('item-name'); el?.focus(); el?.select(); }, 100);
};

window.editBarang = (id) => {
    const item = databaseBarang.find(x => x.id === id);
    if (!item) return;
    populateItemForm(item, false);
};

window.hapusBarang = async (id) => {
    if (!navigator.onLine) return window.showToast("Butuh internet.", "warning");
    const item = databaseBarang.find(x => x.id === id);
    if (!item) return;
    if (confirm(`Hapus permanen "${item.nama}"?`)) {
        try {
            await deleteDoc(doc(db, "barang", id));
            window.showToast(`"${item.nama}" dihapus.`, "warning");
        } catch (e) { window.showToast("Gagal menghapus barang.", "error"); }
    }
};

document.getElementById('btn-cancel')?.addEventListener('click', () => {
    itemForm?.reset();
    if (document.getElementById('item-id')) document.getElementById('item-id').value = "";
    document.getElementById('btn-cancel')?.classList.add('hidden');
    const titleEl = document.getElementById('gudang-form-title');
    if (titleEl) titleEl.innerHTML = '<span>➕</span><span>Tambah / Edit Produk</span>';
});

// Pemasok CRUD
const pemasokForm = document.getElementById('pemasok-form');
pemasokForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return window.showToast("Butuh internet.", "warning");
    const id = document.getElementById('pemasok-id')?.value || '';
    const data = {
        nama: String(document.getElementById('pemasok-nama')?.value || '').trim(),
        kontak: String(document.getElementById('pemasok-kontak')?.value || '').trim(),
        info: String(document.getElementById('pemasok-info')?.value || '').trim()
    };
    const btn = document.getElementById('btn-submit-pemasok');
    const orig = btn ? btn.textContent : "💾 Simpan";
    if (btn) { btn.disabled = true; btn.textContent = "Menyimpan..."; }
    try {
        if (id) await updateDoc(doc(db, "pemasok", id), data);
        else await addDoc(collection(db, "pemasok"), data);
        pemasokForm.reset();
        document.getElementById('pemasok-id').value = "";
        document.getElementById('btn-cancel-pemasok')?.classList.add('hidden');
        document.getElementById('pemasok-form-title').textContent = "➕ Tambah Pemasok";
        window.showToast("Data pemasok disimpan!", "success");
    } catch (err) {
        window.showToast("Gagal menyimpan pemasok.", "error");
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
});

window.editPemasok = (id) => {
    const p = databasePemasok.find(x => x.id === id);
    if (!p) return;
    document.getElementById('pemasok-id').value = p.id;
    document.getElementById('pemasok-nama').value = p.nama || "";
    document.getElementById('pemasok-kontak').value = p.kontak || "";
    document.getElementById('pemasok-info').value = p.info || "";
    document.getElementById('pemasok-form-title').textContent = "✏️ Ubah Pemasok";
    document.getElementById('btn-cancel-pemasok')?.classList.remove('hidden');
};

window.hapusPemasok = async (id) => {
    if (!navigator.onLine) return window.showToast("Butuh internet.", "warning");
    const p = databasePemasok.find(x => x.id === id);
    if (!p) return;
    if (confirm(`Hapus pemasok "${p.nama}"?`)) {
        try {
            await deleteDoc(doc(db, "pemasok", id));
            window.showToast("Pemasok dihapus.", "warning");
        } catch (e) { window.showToast("Gagal menghapus pemasok.", "error"); }
    }
};

document.getElementById('btn-cancel-pemasok')?.addEventListener('click', () => {
    pemasokForm?.reset();
    document.getElementById('pemasok-id').value = "";
    document.getElementById('btn-cancel-pemasok')?.classList.add('hidden');
    document.getElementById('pemasok-form-title').textContent = "➕ Tambah Pemasok";
});

// Voucher CRUD
window.tambahVoucherAdmin = async () => {
    if (!navigator.onLine) return window.showToast("Butuh internet.", "warning");
    const code = String(document.getElementById('new-voucher-code')?.value || '').trim().toUpperCase();
    const type = document.getElementById('new-voucher-type')?.value;
    const val = parseInputRibuan(document.getElementById('new-voucher-value')?.value);
    if (!code || isNaN(val) || val <= 0) return window.showToast("Data voucher tidak valid!", "warning");
    let currentVouchers = { ...(globalSettings.vouchers || {}) };
    currentVouchers[code] = { type, value: val };
    try {
        globalSettings.vouchers = currentVouchers;
        renderAdminVouchers();
        await setDoc(doc(db, "pengaturan", "global"), { vouchers: currentVouchers }, { merge: true });
        document.getElementById('new-voucher-code').value = "";
        document.getElementById('new-voucher-value').value = "";
        window.showToast(`Voucher ${code} ditambahkan!`, "success");
    } catch (e) { window.showToast("Gagal menyimpan voucher.", "error"); }
};

window.hapusVoucherAdmin = async (code) => {
    if (!navigator.onLine) return window.showToast("Butuh internet.", "warning");
    if (!confirm(`Hapus voucher ${code}?`)) return;
    let currentVouchers = { ...(globalSettings.vouchers || {}) };
    delete currentVouchers[code];
    try {
        globalSettings.vouchers = currentVouchers;
        renderAdminVouchers();
        await setDoc(doc(db, "pengaturan", "global"), { vouchers: currentVouchers }, { merge: true });
        window.showToast(`Voucher ${code} dihapus.`, "warning");
    } catch (e) { window.showToast("Gagal menghapus voucher.", "error"); }
};

// Settings Form Submit
document.getElementById('settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return window.showToast("Butuh internet untuk menyimpan pengaturan global.", "warning");
    const btn = document.getElementById('btn-save-settings');
    const origText = btn.textContent;
    btn.textContent = "Menyimpan...";
    btn.disabled = true;

    const newData = {
        namaToko: String(document.getElementById('set-nama-toko')?.value || '').trim() || "TOKO POS",
        alamatToko: String(document.getElementById('set-alamat-toko')?.value || '').trim() || "Alamat Toko",
        footerStruk: String(document.getElementById('set-footer-toko')?.value || '').trim() || "Terima Kasih",
        pinAdmin: String(document.getElementById('set-pin')?.value || '').trim() || "123456",
        printerSize: parseInt(document.getElementById('set-printer')?.value) || 32,
        batasStok: parseInt(document.getElementById('set-stok')?.value) || 5,
        kelipatanPoin: parseInt(document.getElementById('set-poin')?.value) || 10000,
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
        window.showToast("Pengaturan berhasil disimpan ke Firebase!", "success");
    } catch (err) {
        window.showToast("Gagal menyimpan pengaturan: " + err.message, "error");
    } finally {
        btn.textContent = origText;
        btn.disabled = false;
    }
});

// Excel Export / Import & JSON Backup / Restore
document.getElementById('btn-export-gudang')?.addEventListener('click', () => {
    if (databaseBarang.length === 0) return window.showToast("Gudang kosong.", "warning");
    if (typeof XLSX === 'undefined') return window.showToast("Pustaka Excel belum termuat.", "error");
    const dataExcel = databaseBarang.map(i => ({
        'Barcode': i.barcode || '', 'Nama Barang': i.nama || '', 'Kategori': i.kategori || 'Umum',
        'Harga Modal': i.cost || 0, 'Harga Jual': i.harga || 0, 'Stok': i.stok || 0, 'Catatan': i.catatan || ''
    }));
    const ws = XLSX.utils.json_to_sheet(dataExcel);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data_Gudang");
    XLSX.writeFile(wb, `Data_Gudang_${new Date().toISOString().split('T')[0]}.xlsx`);
    window.showToast("Export Excel Gudang berhasil!", "success");
});

document.getElementById('file-import-gudang')?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!navigator.onLine) { window.showToast("Butuh koneksi internet.", "warning"); e.target.value = ""; return; }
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
                const dataObj = {
                    barcode, nama,
                    kategori: String(row['Kategori'] || row['kategori'] || 'Umum').trim(),
                    catatan: String(row['Catatan'] || row['catatan'] || '').trim(),
                    cost: parseExcelNum(row['Harga Modal'] || row['cost'] || row['Cost']),
                    harga: parseExcelNum(row['Harga Jual'] || row['harga'] || row['Harga']),
                    stok: parseExcelNum(row['Stok'] || row['stok'] || row['Qty']),
                    supplierId: ""
                };
                const existing = barcode
                    ? databaseBarang.find(x => x.barcode === barcode)
                    : databaseBarang.find(x => (x.nama || '').toLowerCase() === nama.toLowerCase());
                if (existing) { await updateDoc(doc(db, "barang", existing.id), dataObj); updateCount++; }
                else { await addDoc(itemsRef, dataObj); successCount++; }
            }
            window.showToast(`Import selesai: ${successCount} baru, ${updateCount} diperbarui.`, "success");
        } catch (err) {
            window.showToast("Gagal import Excel: " + err.message, "error");
        } finally {
            e.target.value = "";
        }
    };
    reader.readAsArrayBuffer(file);
});

document.getElementById('btn-export-excel')?.addEventListener('click', () => {
    if (!dataPenjualanTerfilter.length) return window.showToast("Data transaksi kosong.", "warning");
    if (typeof XLSX === 'undefined') return window.showToast("Pustaka Excel belum termuat.", "error");
    const fileNameDate = new Date().toISOString().split('T')[0];
    const dataExcel = dataPenjualanTerfilter.map(trx => {
        const itemsStr = Array.isArray(trx.items) ? trx.items.map(i => `${i.nama || 'Item'} (${i.qty}x)`).join(', ') : '';
        return {
            'Waktu Transaksi': formatTanggal(trx.waktu || trx.waktuLokal),
            'Kasir': trx.namaKasir || '-',
            'Daftar Barang': itemsStr,
            'Metode Pembayaran': trx.metodePembayaran || 'Tunai',
            'Subtotal (Rp)': trx.subtotal || 0,
            'Diskon (Rp)': trx.diskon || 0,
            'Pajak/PPN (Rp)': trx.pajak || 0,
            'Service Charge (Rp)': trx.serviceCharge || 0,
            'Grand Total/Omset (Rp)': trx.totalAkhir || 0,
            'Laba Bersih/Profit (Rp)': trx.profit || 0,
            'Uang Diterima (Rp)': trx.uangBayar || 0,
            'Kembalian (Rp)': trx.kembalian || 0
        };
    });
    const ws = XLSX.utils.json_to_sheet(dataExcel);
    ws['!cols'] = Array(Object.keys(dataExcel[0] || {}).length).fill({ wch: 20 });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan Penjualan");
    XLSX.writeFile(wb, `Laporan_Penjualan_${fileNameDate}.xlsx`);
    window.showToast("Laporan Penjualan Excel diunduh!", "success");
});

document.getElementById('btn-backup-data')?.addEventListener('click', () => {
    if (!databaseBarang.length) return window.showToast("Database barang kosong.", "warning");
    const bundlingData = {
        identitasSistem: "POS_ENTERPRISE_BACKUP",
        waktuEkspor: new Date().toISOString(),
        pengaturan: globalSettings,
        daftarBarang: databaseBarang
    };
    const blob = new Blob([JSON.stringify(bundlingData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CADANGAN_DATABASE_POS_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    window.showToast("File cadangan JSON berhasil diunduh!", "success");
});

document.getElementById('btn-restore-data')?.addEventListener('click', () => {
    const fileInput = document.getElementById('input-restore-file');
    if (!fileInput?.files?.length) return window.showToast("Pilih file cadangan (.json) terlebih dahulu.", "warning");
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            if (!Array.isArray(parsed.daftarBarang)) throw new Error("Format file JSON salah.");
            if (!confirm("⚠️ Aksi ini akan menulis ulang data barang & pengaturan ke Firebase. Lanjutkan?")) return;
            window.showToast("Memulai restorasi ke Firebase...", "info");
            for (const item of parsed.daftarBarang) {
                const docId = item.id || ("GEN_" + Date.now() + Math.random().toString(36).slice(2, 7));
                const payload = { ...item };
                delete payload.id;
                await setDoc(doc(db, "barang", docId), payload);
            }
            if (parsed.pengaturan) {
                await setDoc(doc(db, "pengaturan", "global"), parsed.pengaturan, { merge: true });
            }
            alert("🔄 Restorasi sukses! Halaman akan dimuat ulang.");
            window.location.reload();
        } catch (err) {
            window.showToast("Gagal restorasi: " + err.message, "error");
        }
    };
    reader.readAsText(fileInput.files[0]);
});

// ==========================================
// 13. FIREBASE REALTIME LISTENERS & AUTH
// ==========================================
function stopRealtimeListeners() {
    if (typeof unsubscribeItems === 'function') unsubscribeItems();
    if (typeof unsubscribeSales === 'function') unsubscribeSales();
    if (typeof unsubscribeMembers === 'function') unsubscribeMembers();
    if (typeof unsubscribeShifts === 'function') unsubscribeShifts();
    if (typeof unsubscribeAudit === 'function') unsubscribeAudit();
    if (typeof unsubscribeActiveShift === 'function') unsubscribeActiveShift();
    if (typeof unsubscribePemasok === 'function') unsubscribePemasok();
    if (typeof unsubscribeSettings === 'function') unsubscribeSettings();
    unsubscribeItems = unsubscribeSales = unsubscribeMembers = unsubscribeShifts = null;
    unsubscribeAudit = unsubscribeActiveShift = unsubscribePemasok = unsubscribeSettings = null;
}

function initRealtimeListeners() {
    stopRealtimeListeners();

    unsubscribeSettings = onSnapshot(doc(db, "pengaturan", "global"), (docSnap) => {
        if (docSnap.exists()) globalSettings = { ...globalSettings, ...docSnap.data() };
        window.terapkanPengaturanLayar();
    }, () => console.warn("Settings listener terputus"));

    unsubscribeItems = onSnapshot(query(itemsRef, orderBy("nama", "asc")), (snapshot) => {
        databaseBarang = [];
        snapshot.forEach(d => databaseBarang.push({ id: d.id, ...d.data() }));
        localStorage.setItem("pos_cached_items", JSON.stringify(databaseBarang));
        renderKatalogKasir();
        renderGudangList();
    }, () => console.warn("Items listener terputus"));

    unsubscribeSales = onSnapshot(query(salesRef, orderBy("waktu", "desc"), limit(100)), (snapshot) => {
        riwayatPenjualan = [];
        snapshot.forEach(d => riwayatPenjualan.push({ _docId: d.id, id: d.id, ...d.data() }));
        applyFiltersAndStats();
    }, () => console.warn("Sales listener terputus"));

    unsubscribeMembers = onSnapshot(membersRef, (snapshot) => {
        memberDataAll = [];
        snapshot.forEach(d => memberDataAll.push({ id: d.id, ...d.data() }));
        localStorage.setItem("pos_cached_members", JSON.stringify(memberDataAll));
        renderPiutangList();
    }, () => console.warn("Members listener terputus"));

    if (currentUserRole === 'admin') {
        unsubscribePemasok = onSnapshot(query(collection(db, "pemasok"), orderBy("nama", "asc")), (snapshot) => {
            databasePemasok = [];
            snapshot.forEach(d => databasePemasok.push({ id: d.id, ...d.data() }));
            renderPemasokList();
            renderPemasokDropdown();
            renderGudangList();
        }, () => console.warn("Pemasok listener terputus"));

        unsubscribeShifts = onSnapshot(query(shiftsRef, orderBy("waktuBuka", "desc"), limit(30)), (snapshot) => {
            dataShiftAll = [];
            snapshot.forEach(d => dataShiftAll.push({ id: d.id, ...d.data() }));
            renderShiftLogs();
        }, () => console.warn("Shift listener terputus"));

        unsubscribeAudit = onSnapshot(query(auditLogsRef, orderBy("timestamp", "desc"), limit(50)), (snapshot) => {
            auditLogsData = [];
            snapshot.forEach(d => auditLogsData.push({ id: d.id, ...d.data() }));
            renderAuditLogs();
        }, () => console.warn("Audit listener terputus"));
    }
}

function checkActiveShift(uid) {
    if (unsubscribeActiveShift) { unsubscribeActiveShift(); unsubscribeActiveShift = null; }
    unsubscribeActiveShift = onSnapshot(
        query(shiftsRef, where("userId", "==", uid), where("status", "==", "buka"), limit(1)),
        (snapshot) => {
            if (!snapshot.empty) {
                snapshot.forEach(d => { activeShiftSession = { id: d.id, ...d.data() }; });
                localStorage.setItem("pos_cached_shift", JSON.stringify(activeShiftSession));
                updateShiftUI(true);
            } else if (navigator.onLine) {
                activeShiftSession = null;
                localStorage.removeItem("pos_cached_shift");
                updateShiftUI(false);
            }
        },
        (error) => console.warn("Active shift listener terputus:", error)
    );
}

onAuthStateChanged(auth, async (user) => {
    document.getElementById('auth-loading')?.classList.add('hidden');
    if (user) {
        currentUserId = user.uid;
        document.getElementById('login-screen')?.classList.add('hidden');
        document.getElementById('app-screen')?.classList.remove('hidden');

        window.showActiveMemberUI();
        window.renderKeranjang();
        renderKatalogKasir();
        renderGudangList();

        if (navigator.onLine) {
            try {
                const userDocSnap = await getDoc(doc(db, "pengguna", user.uid));
                if (userDocSnap.exists()) {
                    currentUserRole = userDocSnap.data().role || "kasir";
                } else {
                    currentUserRole = "kasir";
                    await setDoc(doc(db, "pengguna", user.uid), {
                        email: user.email,
                        role: "kasir",
                        nama: (user.email || 'kasir@toko.com').split('@')[0]
                    });
                }
            } catch (e) {
                currentUserRole = "kasir";
            }
        } else {
            currentUserRole = "kasir";
            document.getElementById('offline-indicator')?.classList.remove('hidden');
        }

        stopRealtimeListeners();
        applyRoleAccess();
        initRealtimeListeners();
        checkActiveShift(user.uid);
        window.updateHoldBadge();
        syncOfflineTransactions();
        if (!navigator.onLine) {
            updateShiftUI(!!activeShiftSession);
            renderPiutangList();
        }
    } else {
        document.getElementById('app-screen')?.classList.add('hidden');
        document.getElementById('login-screen')?.classList.remove('hidden');
        stopRealtimeListeners();
    }
});

document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return window.showToast("Butuh koneksi internet untuk login!", "warning");
    const btn = document.getElementById('btn-login-submit');
    if (btn) { btn.disabled = true; btn.textContent = "Memeriksa..."; }
    try {
        await signInWithEmailAndPassword(
            auth,
            String(document.getElementById('login-email')?.value || '').trim(),
            String(document.getElementById('login-password')?.value || '')
        );
        e.target.reset();
    } catch (err) {
        console.error(err);
        window.showToast("Login gagal! Periksa email & password Anda.", "error");
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = "🔑 Masuk ke Sistem"; }
    }
});

window.handleLogout = async function() {
    if (activeShiftSession) return window.showToast("Tutup shift kasir terlebih dahulu sebelum keluar!", "warning");
    if (confirm("Keluar dari sistem POSPRO?")) {
        stopRealtimeListeners();
        try {
            await signOut(auth);
        } catch (e) {
            console.error(e);
        } finally {
            window.isAdminAuthorizedSession = false;
            localStorage.clear();
            location.reload();
        }
    }
};
