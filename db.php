<?php
// XAMPP MySQL Veritabanı Bağlantı Ayarları
$host = '127.0.0.1';
$dbname = 'akilli_lojistik'; // Otomatik olarak düzeltildi
$username = 'root'; // XAMPP varsayılan kullanıcı adı
$password = ''; // XAMPP varsayılan şifresi (boştur)

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    // Hata modunu Exception olarak ayarla
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    die(json_encode(['status' => 'error', 'message' => 'Veritabanı bağlantı hatası: ' . $e->getMessage()]));
}
?>
