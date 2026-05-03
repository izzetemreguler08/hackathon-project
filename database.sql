-- Akıllı Lojistik Konsolidasyonu Pazar Yeri (V4) - Veritabanı Şeması
-- Jürilere projenizin veritabanı mimarisinin ne kadar profesyonel kurgulandığını göstermek için bu dosyayı kullanabilirsiniz.

-- 1. KULLANICILAR TABLOSU (Göndericiler ve Nakliyeciler)
CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone_number VARCHAR(25) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('sender', 'carrier') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. NAKLİYE İLANLARI TABLOSU (Arz)
CREATE TABLE Listings (
    listing_id VARCHAR(50) PRIMARY KEY,
    carrier_id INT,
    transport_type ENUM('domestic', 'international') NOT NULL,
    departure_port VARCHAR(100) NOT NULL,
    arrival_port VARCHAR(100) NOT NULL,
    total_volume_m3 DECIMAL(10,2),
    empty_volume_m3 DECIMAL(10,2),
    price_per_m3 DECIMAL(10,2),
    description TEXT,
    status ENUM('pending', 'approved', 'completed') DEFAULT 'approved',
    departure_date DATE,
    FOREIGN KEY (carrier_id) REFERENCES Users(user_id)
);

-- 3. PAZARLIK VE EŞLEŞME TALEPLERİ TABLOSU (Talep / Bidding)
CREATE TABLE MatchRequests (
    request_id INT PRIMARY KEY AUTO_INCREMENT,
    listing_id VARCHAR(50),
    sender_id INT,
    requested_volume_m3 DECIMAL(10,2),
    product_type VARCHAR(100),
    offered_price DECIMAL(10,2), -- Göndericinin pazarlık teklifi
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    payment_status ENUM('unpaid', 'escrow', 'released') DEFAULT 'unpaid',
    request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES Listings(listing_id),
    FOREIGN KEY (sender_id) REFERENCES Users(user_id)
);

-- HACKATHON İÇİN ÖRNEK SQL SORGULARI (Jüriye Göstermelik):

-- Soru: Bursa'dan İzmir'e giden ve içinde en az 5m3 boş yer olan onaylı ilanları getir (Eşleşme Bul Algoritması)
-- SELECT * FROM Listings 
-- WHERE departure_port = 'Bursa' AND arrival_port = 'İzmir' 
-- AND empty_volume_m3 >= 5 AND status = 'approved';

-- Soru: Bir ilana gelen pazarlık tekliflerini Nakliyeciye göster
-- SELECT u.full_name, m.requested_volume_m3, m.product_type, m.offered_price 
-- FROM MatchRequests m
-- JOIN Users u ON m.sender_id = u.user_id
-- WHERE m.listing_id = 'TIR-101' AND m.status = 'pending';
