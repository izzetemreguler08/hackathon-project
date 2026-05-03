const cities = [
    "Adana", "Ankara", "Antalya", "Bursa", "Diyarbakır", "Erzurum", "Eskişehir", 
    "Gaziantep", "Hatay", "İstanbul", "İzmir", "Kayseri", "Kocaeli", "Konya", 
    "Mersin", "Sakarya", "Samsun", "Şanlıurfa", "Trabzon", "Van"
];

const portsData = [
    { id: "tr_ist", name: "İstanbul Ambarlı (TR)", multiplier: 1.0 },
    { id: "tr_mer", name: "Mersin (TR)", multiplier: 1.1 },
    { id: "tr_iz", name: "İzmir Alsancak (TR)", multiplier: 1.05 },
    { id: "de_ham", name: "Hamburg (DE)", multiplier: 1.5 },
    { id: "nl_rot", name: "Rotterdam (NL)", multiplier: 1.4 },
    { id: "gb_lon", name: "Londra (GB)", multiplier: 1.6 },
    { id: "us_nyc", name: "New York (ABD)", multiplier: 2.5 },
    { id: "cn_sha", name: "Şangay (CN)", multiplier: 2.0 }
];

let currentSenderMode = "domestic"; 
let currentLoginRole = '';
let currentUserId = null;
let currentUserName = '';

document.addEventListener('DOMContentLoaded', () => {
    const today = new Date().toISOString().split('T')[0];
    const sDateStart = document.getElementById('s-date-start');
    const sDateEnd = document.getElementById('s-date-end');
    const cDate = document.getElementById('c-date');
    
    if(sDateStart) { sDateStart.setAttribute('min', today); sDateStart.value = today; }
    if(sDateEnd) { sDateEnd.setAttribute('min', today); sDateEnd.value = today; }
    if(cDate) { cDate.setAttribute('min', today); cDate.value = today; }
});

// --- UI Navigation ---
function showUserLogin(role) {
    currentLoginRole = role;
    document.getElementById('role-selector-screen').style.display = 'none';
    document.getElementById('register-screen').style.display = 'none';
    document.getElementById('login-screen').style.display = 'grid';
    document.getElementById('btn-home').style.display = 'block';
    document.getElementById('btn-register-top').style.display = 'flex';
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const res = await fetch('api.php?action=login', {
            method: 'POST',
            body: JSON.stringify({ email, password, role: currentLoginRole })
        });
        const json = await res.json();
        if(json.status === 'success') {
            currentUserId = json.user.user_id;
            currentUserName = json.user.full_name;
            document.getElementById('login-screen').style.display = 'none';
            showPanel(currentLoginRole);
        } else {
            alert(json.message);
        }
    } catch(err) {
        alert('Giriş başarısız. Lütfen veritabanı bağlantısını kontrol edin.');
    }
}

function showPanel(role) {
    document.getElementById('role-selector-screen').style.display = 'none';
    document.getElementById('register-screen').style.display = 'none';
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('carrier-panel').style.display = 'none';
    document.getElementById('sender-panel').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'none';
    
    document.getElementById('btn-home').style.display = 'block';
    document.getElementById('btn-register-top').style.display = 'none';

    if (role === 'carrier') {
        document.getElementById('carrier-panel').style.display = 'grid';
        populateCarrierSelects();
        renderCarrierPanel();
    } else if (role === 'sender') {
        document.getElementById('sender-panel').style.display = 'grid';
        setSenderMode('domestic');
        renderSenderPanel();
    } else if (role === 'admin') {
        let pwd = prompt("Admin Şifresi (admin):");
        if (pwd === "admin") {
            document.getElementById('admin-panel').style.display = 'grid';
            renderAdminPanel();
        } else {
            alert("Hatalı şifre!");
            goHome();
        }
    }
}

function goHome() {
    document.getElementById('role-selector-screen').style.display = 'block';
    document.getElementById('register-screen').style.display = 'none';
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('carrier-panel').style.display = 'none';
    document.getElementById('sender-panel').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'none';
    document.getElementById('btn-home').style.display = 'none';
    document.getElementById('btn-register-top').style.display = 'flex';
}

function showRegister() {
    document.getElementById('role-selector-screen').style.display = 'none';
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('register-screen').style.display = 'grid';
    document.getElementById('btn-home').style.display = 'block';
    document.getElementById('btn-register-top').style.display = 'none';
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const phoneCode = document.getElementById('reg-phone-code').value;
    const phone = document.getElementById('reg-phone').value;
    const fullPhone = phoneCode + " " + phone;
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;
    
    try {
        const res = await fetch('api.php?action=register', {
            method: 'POST',
            body: JSON.stringify({ name, email, phone: fullPhone, password, role })
        });
        const json = await res.json();
        if(json.status === 'success') {
            alert("Kayıt işlemi başarıyla tamamlandı! Lütfen giriş yapın.");
            goHome();
        } else {
            alert(json.message);
        }
    } catch(err) {
        alert("Kayıt olurken bir hata oluştu.");
    }
}

// --- Carrier Logic ---
function toggleCarrierForm() {
    const type = document.getElementById('c-type').value;
    populateSelect('c-dep', type);
    populateSelect('c-arr', type);
    document.getElementById('c-dep-label').innerText = type === 'domestic' ? 'Kalkış İli' : 'Kalkış Limanı';
    document.getElementById('c-arr-label').innerText = type === 'domestic' ? 'Varış İli' : 'Varış Limanı';
}

function populateCarrierSelects() {
    toggleCarrierForm();
}

async function createListing(e) {
    e.preventDefault();
    const type = document.getElementById('c-type').value;
    const dep = document.getElementById('c-dep').value;
    const arr = document.getElementById('c-arr').value;
    const totalVol = parseFloat(document.getElementById('c-total-vol').value);
    const emptyVol = parseFloat(document.getElementById('c-empty-vol').value);
    const pricePerM3 = parseFloat(document.getElementById('c-price').value);
    const desc = document.getElementById('c-desc').value;
    
    const id = (type === 'domestic' ? 'TIR-' : 'CONT-') + Math.floor(Math.random()*1000);
    const date = document.getElementById('c-date').value;
    
    const newListing = { id, carrier_id: currentUserId, type, dep, arr, totalVol, emptyVol, pricePerM3, desc, date };
    
    // Veritabanına Yaz
    try {
        const response = await fetch('api.php?action=create_listing', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newListing)
        });
        const res = await response.json();
        if(res.status === 'success') {
            alert("İlanınız başarıyla yayınlandı!");
            renderCarrierPanel();
        } else {
            alert("Hata: " + res.message);
        }
    } catch(err) {
        console.error("API Hatası", err);
        alert("Bağlantı hatası!");
    }
}

async function renderCarrierPanel() {
    const list = document.getElementById('carrier-listings');
    list.innerHTML = 'Yükleniyor...';
    
    // Aktif İlanları Çek
    try {
        let res = await fetch('api.php?action=get_listings');
        let json = await res.json();
        list.innerHTML = '';
        
        if(json.data && json.data.length > 0) {
            let myItems = json.data.filter(l => l.carrier_id == currentUserId);
            if (myItems.length > 0) {
                myItems.forEach(item => {
                    list.innerHTML += `
                        <div style="background:white; padding:15px; border-radius:8px; border:1px solid #ddd;">
                            <strong>İlan ID: ${item.listing_id}</strong> (${item.transport_type === 'domestic' ? 'Yurt İçi Tır' : 'Yurt Dışı Konteyner'})<br>
                            <span style="color:#666;">Rota: ${item.departure_port} -> ${item.arrival_port} | Tarih: ${item.departure_date} | Boş Alan: ${item.empty_volume_m3}m³ | <strong>İstenen: $${item.price_per_m3}/m³</strong></span><br>
                            <div style="font-style: italic; color: #555; margin-top:5px;">"${item.description}"</div>
                            ${parseFloat(item.empty_volume_m3) <= 0 
                                ? '<span style="color: #dc3545; font-weight:bold; font-size:0.9rem; display:block; margin-top:10px;">Dolu ⛔</span>' 
                                : '<span style="color: var(--nature-green); font-weight:bold; font-size:0.9rem; display:block; margin-top:10px;">Yayında ✔</span>'}
                        </div>
                    `;
                });
            } else {
                list.innerHTML = "<p style='color:#666;'>Size ait aktif ilan bulunmuyor.</p>";
            }
        } else {
            list.innerHTML = "<p style='color:#666;'>Sistemde aktif ilan yok.</p>";
        }
    } catch(err) {
        list.innerHTML = "Veritabanına bağlanılamadı.";
    }

    // Bekleyen Teklifleri Çek
    const pendingList = document.getElementById('carrier-pending-matches');
    pendingList.innerHTML = 'Teklifler yükleniyor...';

    try {
        let res = await fetch('api.php?action=get_carrier_matches&carrier_id=' + currentUserId + '&status=pending');
        let json = await res.json();
        pendingList.innerHTML = '';

        if (!json.data || json.data.length === 0) {
            pendingList.innerHTML = "<p style='color:#666;'>Henüz bir müşteri talebi gelmedi.</p>";
        } else {
            json.data.forEach((item, index) => {
                pendingList.innerHTML += `
                    <div style="background:#f8f9fa; padding:15px; border:1px solid #ddd; border-left: 4px solid #fd7e14; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <strong>Müşteri Talebi</strong> -> İlan: ${item.listing_id}<br>
                            <span style="color:#666; font-size:0.9rem;">Müşteri: ${item.sender_name} | Hacim: ${item.requested_volume_m3}m³ | Ürün: ${item.product_type}</span><br>
                            <strong style="color:var(--nature-green); font-size:1.1rem; display:block; margin-top:5px;">Gelen Teklif: $${item.offered_price}</strong>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:10px;">
                            <button class="btn-success" style="width:100%; padding:0.5rem 1rem;" onclick="approveMatch(${item.request_id}, '${item.listing_id}', ${item.requested_volume_m3}, ${item.offered_price})">Teklifi Kabul Et</button>
                            <button class="btn-reject" style="width:100%; padding:0.5rem 1rem;" onclick="rejectMatch(${item.request_id})">Reddet</button>
                        </div>
                    </div>
                `;
            });
        }
    } catch(err) {
        pendingList.innerHTML = "Teklifler çekilemedi.";
    }

    // Onaylanan ve Ödeme Sürecindeki Sevkiyatları Çek
    const acceptedList = document.getElementById('carrier-accepted-matches');
    acceptedList.innerHTML = 'Yükleniyor...';

    try {
        let res = await fetch('api.php?action=get_carrier_matches&carrier_id=' + currentUserId + '&status=accepted');
        let json = await res.json();
        acceptedList.innerHTML = '';

        if (!json.data || json.data.length === 0) {
            acceptedList.innerHTML = "<p style='color:#666;'>Onaylanmış aktif sevkiyatınız bulunmuyor.</p>";
        } else {
            json.data.forEach(item => {
                let payStatus = '';
                if (item.payment_status === 'unpaid') payStatus = '<span style="color:#666;">Bekliyor (Müşteri ödeme yapacak)</span>';
                if (item.payment_status === 'escrow') payStatus = '<span style="color:#17a2b8; font-weight:bold;">ÖDEME HAVUZDA 🛡️ (Güvendesiniz)</span>';
                if (item.payment_status === 'released') payStatus = '<span style="color:var(--nature-green); font-weight:bold;">ÖDEME AKTARILDI ✅ (Cüzdanınızda)</span>';

                acceptedList.innerHTML += `
                    <div style="background:#f8f9fa; padding:15px; border:1px solid #ddd; border-left: 4px solid var(--nature-green); border-radius:8px;">
                        <strong>Sevkiyat Detayı</strong> -> İlan: ${item.listing_id}<br>
                        <span style="color:#666; font-size:0.9rem;">Müşteri: ${item.sender_name} | Hacim: ${item.requested_volume_m3}m³ | Tutar: $${item.offered_price}</span><br>
                        <div style="margin-top:10px; padding:10px; background:white; border-radius:4px; border:1px solid #eee;">
                            <strong>Ödeme Durumu:</strong> ${payStatus}
                        </div>
                    </div>
                `;
            });
        }
    } catch(err) {
        acceptedList.innerHTML = "Veriler çekilemedi.";
    }
}

async function approveMatch(req_id, listing_id, user_vol, offer_price) {
    try {
        const response = await fetch('api.php?action=approve_match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ request_id: req_id, listing_id: listing_id, user_vol: user_vol })
        });
        const res = await response.json();
        if(res.status === 'success') {
            alert(`Tebrikler! Müşterinin $${offer_price} tutarındaki teklifini kabul ettiniz. Evrak süreci başlatıldı.`);
            renderCarrierPanel();
        } else {
            alert("Hata: " + res.message);
        }
    } catch(err) {
        alert("Bağlantı hatası!");
    }
}

async function rejectMatch(req_id) {
    try {
        const response = await fetch('api.php?action=reject_match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ request_id: req_id })
        });
        const res = await response.json();
        if(res.status === 'success') {
            alert("Teklifi reddettiniz.");
            renderCarrierPanel();
        } else {
            alert("Hata: " + res.message);
        }
    } catch(err) {
        alert("Bağlantı hatası!");
    }
}

// --- Admin Logic ---
async function renderAdminPanel() {
    const listTransports = document.getElementById('admin-active-transports');
    listTransports.innerHTML = 'Yükleniyor...';
    
    try {
        let res = await fetch('api.php?action=get_listings');
        let json = await res.json();
        listTransports.innerHTML = '';
        
        if (!json.data || json.data.length === 0) {
            listTransports.innerHTML = "<p style='color:#666;'>Sistemde aktif sefer bulunmuyor.</p>";
        } else {
            json.data.forEach(item => {
                listTransports.innerHTML += `
                    <div style="background:#f8f9fa; padding:15px; border:1px solid #ddd; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <strong>Nakliye Seferi: ${item.listing_id}</strong> (${item.transport_type === 'domestic' ? 'Tır' : 'Konteyner'})<br>
                            <span style="color:#666; font-size:0.9rem;">${item.departure_port} -> ${item.arrival_port} | Kalan Boş: ${item.empty_volume_m3}m³</span><br>
                            <span style="color:#444; font-size:0.85rem; display:inline-block; margin-top:5px;">👤 Nakliyeci: <strong>${item.carrier_name}</strong></span>
                        </div>
                        <span style="color: var(--logistic-blue); font-weight:bold; font-size:0.9rem;">Sistemde Aktif</span>
                    </div>
                `;
            });
        }
    } catch(err) {
        listTransports.innerHTML = "Veritabanı hatası.";
    }

    // Tüm Kullanıcılar
    const listUsers = document.getElementById('admin-users-list');
    if (!listUsers) return;
    listUsers.innerHTML = 'Kullanıcılar yükleniyor...';

    try {
        let resUsers = await fetch('api.php?action=get_all_users');
        let jsonUsers = await resUsers.json();
        listUsers.innerHTML = '';
        
        if (!jsonUsers.data || jsonUsers.data.length === 0) {
            listUsers.innerHTML = "<p style='color:#666;'>Sistemde kayıtlı kullanıcı yok.</p>";
        } else {
            jsonUsers.data.forEach(u => {
                let roleName = u.role === 'sender' ? '📦 Gönderici' : (u.role === 'carrier' ? '🚚 Nakliyeci' : 'Yönetici');
                listUsers.innerHTML += `
                    <div style="background:#f8f9fa; padding:15px; border:1px solid #ddd; border-left: 4px solid var(--logistic-blue); border-radius:8px; display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <div>
                            <strong style="font-size:1.1rem;">${u.full_name}</strong> <span style="font-size:0.85rem; color:#666;">(ID: ${u.user_id})</span><br>
                            <span style="color:#555; font-size:0.9rem;">E-Posta: <strong>${u.email}</strong> | Telefon: <strong>${u.phone_number || 'Belirtilmemiş'}</strong></span><br>
                            <span style="color:#888; font-size:0.8rem;">Kayıt Tarihi: ${u.created_at}</span>
                        </div>
                        <span style="background: white; padding: 5px 10px; border-radius: 4px; border: 1px solid #ccc; font-weight:bold; font-size:0.85rem;">${roleName}</span>
                    </div>
                `;
            });
        }
    } catch(err) {
        listUsers.innerHTML = "Kullanıcılar çekilemedi.";
    }
}

// --- Sender Logic ---
async function renderSenderPanel() {
    const list = document.getElementById('sender-my-bids');
    if(!list) return;
    list.innerHTML = 'Teklifleriniz yükleniyor...';
    try {
        let res = await fetch('api.php?action=get_my_bids&sender_id=' + currentUserId);
        let json = await res.json();
        list.innerHTML = '';
        if(json.data && json.data.length > 0) {
            json.data.forEach(item => {
                let statusHtml = '';
                let paymentButton = '';
                
                if(item.status === 'pending') statusHtml = '<span style="color:#fd7e14; font-weight:bold;">Bekliyor ⏳</span>';
                if(item.status === 'accepted') {
                    statusHtml = '<span style="color:var(--nature-green); font-weight:bold;">Onaylandı ✔️</span>';
                    
                    if (item.payment_status === 'unpaid') {
                        paymentButton = `<button class="btn-success" style="margin-top:10px; width:100%; font-size:0.9rem; padding:8px;" onclick="payToEscrow(${item.request_id})">💳 Ödeme Yap (Havuza Aktar)</button>`;
                    } else if (item.payment_status === 'escrow') {
                        statusHtml = '<span style="color:#17a2b8; font-weight:bold;">Ödeme Havuzda 🛡️</span>';
                        paymentButton = `<button class="btn-primary" style="margin-top:10px; width:100%; font-size:0.9rem; padding:8px;" onclick="releasePayment(${item.request_id})">📦 Teslim Alındı (Ödemeyi Onayla)</button>`;
                    } else if (item.payment_status === 'released') {
                        statusHtml = '<span style="color:var(--nature-green); font-weight:bold;">Ödeme Tamamlandı ✅</span>';
                    }
                }
                if(item.status === 'rejected') statusHtml = '<span style="color:#dc3545; font-weight:bold;">Reddedildi ❌</span>';
                
                list.innerHTML += `
                    <div style="background: white; padding:15px; border:1px solid #ddd; border-radius:8px; margin-bottom:10px; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                        <strong>İlan: ${item.listing_id}</strong> (${item.departure_port} -> ${item.arrival_port})<br>
                        <span style="color:#666; font-size:0.9rem;">Nakliyeci: ${item.carrier_name} | Gönderi: ${item.requested_volume_m3}m³</span><br>
                        <div style="display:flex; justify-content:space-between; margin-top:10px; border-top: 1px solid #eee; padding-top: 10px; align-items:center;">
                            <span>Teklifiniz: <strong>$${item.offered_price}</strong></span>
                            ${statusHtml}
                        </div>
                        ${paymentButton}
                    </div>
                `;
            });
        } else {
            list.innerHTML = "<p style='color:#666;'>Henüz bir nakliye teklifiniz bulunmuyor.</p>";
        }
    } catch(err) {
        list.innerHTML = "Veritabanına bağlanılamadı.";
    }
}

async function payToEscrow(reqId) {
    if (!confirm("Ödemeyi sisteme (havuza) aktarmak istediğinize emin misiniz?")) return;
    try {
        const res = await fetch('api.php?action=pay_to_escrow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ request_id: reqId })
        });
        const json = await res.json();
        if(json.status === 'success') {
            alert(json.message);
            renderSenderPanel();
        } else {
            alert(json.message);
        }
    } catch(err) {
        alert("Bağlantı hatası!");
    }
}

async function releasePayment(reqId) {
    if (!confirm("Ürünü teslim aldığınızı ve ödemeyi nakliyeciye aktarmayı onaylıyor musunuz?")) return;
    try {
        const res = await fetch('api.php?action=release_payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ request_id: reqId })
        });
        const json = await res.json();
        if(json.status === 'success') {
            alert(json.message);
            renderSenderPanel();
        } else {
            alert(json.message);
        }
    } catch(err) {
        alert("Bağlantı hatası!");
    }
}

function setSenderMode(mode) {
    currentSenderMode = mode;
    document.getElementById('btn-mode-dom').classList.remove('active');
    document.getElementById('btn-mode-int').classList.remove('active');
    
    if (mode === 'domestic') {
        document.getElementById('btn-mode-dom').classList.add('active');
        document.getElementById('s-dep-label').innerText = "Kalkış İli";
        document.getElementById('s-arr-label').innerText = "Varış İli";
    } else {
        document.getElementById('btn-mode-int').classList.add('active');
        document.getElementById('s-dep-label').innerText = "Kalkış Limanı";
        document.getElementById('s-arr-label').innerText = "Varış Limanı";
    }
    
    populateSelect('s-dep', mode);
    populateSelect('s-arr', mode);
    
    document.getElementById('match-options').style.display = 'none';
    document.getElementById('active-container-status').style.display = 'none';
    document.getElementById('dashboard-card').style.opacity = '1.0';
    document.getElementById('dashboard-details').style.display = 'none';
}

function populateSelect(elementId, mode) {
    const el = document.getElementById(elementId);
    el.innerHTML = '';
    if (mode === 'domestic') {
        cities.forEach(c => el.innerHTML += `<option value="${c}">${c}</option>`);
    } else {
        portsData.forEach(p => el.innerHTML += `<option value="${p.id}">${p.name}</option>`);
    }
}

async function findMatches(e) {
    e.preventDefault();
    const dep = document.getElementById('s-dep').value;
    const arr = document.getElementById('s-arr').value;
    const searchDateStart = document.getElementById('s-date-start').value;
    const searchDateEnd = document.getElementById('s-date-end').value;
    const userVol = parseFloat(document.getElementById('s-volume').value);
    const productTypeEl = document.getElementById('s-product-type');
    const typeMultiplier = parseFloat(productTypeEl.value);
    
    const btn = document.getElementById('btn-find-match');
    btn.innerText = "Veritabanından Aranıyor...";
    
    try {
        // Gerçek veritabanından çekiyoruz
        let res = await fetch('api.php?action=get_listings');
        let json = await res.json();
        
        let allListings = json.data || [];
        
        // Frontend de filtreliyoruz (Sadece aynı tür, boş alan yeten ve SEÇİLEN TARİH ARALIĞINDA olanlar)
        let matches = allListings.filter(l => 
            l.transport_type === currentSenderMode && 
            parseFloat(l.empty_volume_m3) >= userVol &&
            l.departure_date >= searchDateStart && 
            l.departure_date <= searchDateEnd
        );

        const list = document.getElementById('matches-list');
        list.innerHTML = '';
        
        if (matches.length === 0) {
            alert("Üzgünüz, girdiğiniz hacme uygun ilan bulunamadı.");
        } else {
            matches.forEach(m => {
                const pricePerM3 = parseFloat(m.price_per_m3);
                const calculatedCarrierPrice = Math.round(pricePerM3 * userVol * typeMultiplier);
                
                list.innerHTML += `
                    <div style="background:white; padding:15px; border-radius:8px; border:1px solid #ddd; box-shadow: 0 2px 10px rgba(0,0,0,0.02);">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 10px;">
                            <div>
                                <strong style="color:var(--logistic-blue);">Araç: ${m.listing_id}</strong><br>
                                <span style="color:#666; font-size:0.9rem;">Rota: ${m.departure_port} -> ${m.arrival_port} | <strong style="color:var(--text-dark)">Kalan Boş: ${m.empty_volume_m3}m³</strong></span><br>
                                <span style="color:#555; font-size:0.85rem; display:inline-block; margin-top:4px;">📞 İletişim: <strong style="color:var(--logistic-blue);">${m.carrier_phone || 'Belirtilmemiş'}</strong> (${m.carrier_name})</span>
                            </div>
                            <div style="text-align: right;">
                                <span style="font-size: 0.8rem; color: #666;">Nakliyecinin İstediği Ücret</span><br>
                                <strong style="color:var(--nature-green); font-size: 1.2rem;">$${calculatedCarrierPrice}</strong>
                            </div>
                        </div>
                        <div style="margin-bottom: 15px; padding: 10px; background: #f8f9fa; border-left: 3px solid #ccc; font-style: italic; font-size: 0.9rem;">
                            "${m.description}"
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; border-top: 1px solid #eee; padding-top: 10px;">
                            <span style="font-size:0.9rem; color:#666; font-weight:500;">Pazarlık teklifinizi girin:</span>
                            <div style="display:flex; gap:10px;">
                                <input type="number" id="offer-${m.listing_id}" placeholder="$${calculatedCarrierPrice}" value="${calculatedCarrierPrice}" style="width:100px; padding:0.5rem; border:1px solid #ccc; border-radius:4px; font-weight:bold;">
                                <button class="btn-success" style="width:auto; padding:0.5rem 1rem;" onclick="joinListing('${m.listing_id}', ${m.total_volume_m3}, ${m.empty_volume_m3}, ${userVol}, ${calculatedCarrierPrice})">Teklif Gönder</button>
                            </div>
                        </div>
                    </div>
                `;
            });
            document.getElementById('match-options').style.display = 'block';
        }
    } catch (err) {
        alert("Veritabanı bağlantı hatası!");
    } finally {
        btn.innerText = "Sistemdeki İlanları Bul";
    }
}

async function joinListing(id, totalVol, emptyVol, userVol, carrierAskingPrice) {
    const productEl = document.getElementById('s-product-type');
    const productName = productEl.options[productEl.selectedIndex].text;
    const offerPrice = document.getElementById('offer-' + id).value || carrierAskingPrice;

    // Veritabanına Teklif (Bid) Gönder
    try {
        const response = await fetch('api.php?action=submit_bid', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ listingId: id, sender_id: currentUserId, userVol: userVol, productName: productName, offerPrice: offerPrice })
        });
        
        const res = await response.json();
        if(res.status === 'success') {
            document.getElementById('match-options').style.display = 'none';
            document.getElementById('active-container-status').style.display = 'block';
            
            const dash = document.getElementById('dashboard-card');
            dash.style.opacity = '1';
            document.getElementById('dashboard-details').style.display = 'block';
            
            document.getElementById('val-old-cost').innerText = "$" + carrierAskingPrice;
            document.getElementById('val-new-cost').innerText = "$" + offerPrice;
            
            document.getElementById('val-carbon').innerText = Math.round(offerPrice * 0.1) + " kg";
            
            const existingVol = totalVol - emptyVol;
            const existPct = (existingVol / totalVol) * 100;
            const userPct = (userVol / totalVol) * 100;
            const remainPct = 100 - (existPct + userPct);
            const remainingEmptyVol = emptyVol - userVol;
            
            document.getElementById('visual-bar').innerHTML = `
                <div class="visual-segment" style="width: ${existPct}%; background: #6c757d; font-size: 0.85rem; padding: 2px;">Dolu (${existingVol}m³)</div>
                <div class="visual-segment" style="width: ${userPct}%; background: var(--nature-green); font-size: 0.85rem; padding: 2px;">Sizin (${userVol}m³)</div>
                <div class="visual-segment seg-empty" style="width: ${remainPct}%; font-size: 0.85rem; padding: 2px;">Kalan Boş (${remainingEmptyVol}m³)</div>
            `;
            
            document.getElementById('track-1').innerText = "Teklifiniz SQL Veritabanına kaydedildi. Nakliyeci onayı bekleniyor... ⏳";
            document.getElementById('track-1').style.color = "#fd7e14";
            
            // Paneli yenile
            renderSenderPanel();
        } else {
            alert("Hata: " + res.message);
        }
    } catch (err) {
        alert("Teklif gönderilirken bağlantı hatası oluştu.");
    }
}
