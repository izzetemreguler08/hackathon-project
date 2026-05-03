<?php
header('Content-Type: application/json');
require_once 'db.php';

$action = isset($_GET['action']) ? $_GET['action'] : '';
$data = json_decode(file_get_contents('php://input'), true);

switch ($action) {
    case 'register':
        $stmt = $pdo->prepare("INSERT INTO Users (full_name, email, phone_number, password_hash, role) VALUES (?, ?, ?, ?, ?)");
        try {
            $stmt->execute([
                $data['name'], 
                $data['email'], 
                $data['phone'],
                md5($data['password']), 
                $data['role']
            ]);
            $user_id = $pdo->lastInsertId();
            echo json_encode(['status' => 'success', 'user_id' => $user_id, 'message' => 'Kayıt başarılı!']);
        } catch(PDOException $e) {
            echo json_encode(['status' => 'error', 'message' => 'Kayıt hatası (Bu e-posta zaten kullanımda olabilir): ' . $e->getMessage()]);
        }
        break;

    case 'login':
        $stmt = $pdo->prepare("SELECT user_id, full_name, role FROM Users WHERE email = ? AND password_hash = ? AND role = ?");
        $stmt->execute([$data['email'], md5($data['password']), $data['role']]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if($user) {
            echo json_encode(['status' => 'success', 'user' => $user]);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'E-posta veya şifre hatalı!']);
        }
        break;

    case 'get_listings':
        $stmt = $pdo->query("SELECT l.*, u.full_name as carrier_name, u.phone_number as carrier_phone FROM Listings l LEFT JOIN Users u ON l.carrier_id = u.user_id WHERE l.status = 'approved' ORDER BY l.departure_date ASC, l.listing_id DESC");
        $listings = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['status' => 'success', 'data' => $listings]);
        break;

    case 'get_all_users':
        $stmt = $pdo->query("SELECT user_id, full_name, email, phone_number, role, created_at FROM Users ORDER BY created_at DESC");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['status' => 'success', 'data' => $users]);
        break;

    case 'create_listing':
        $stmt = $pdo->prepare("INSERT INTO Listings (listing_id, carrier_id, transport_type, departure_port, arrival_port, total_volume_m3, empty_volume_m3, price_per_m3, description, status, departure_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?)");
        
        try {
            $stmt->execute([
                $data['id'], 
                $data['carrier_id'],
                $data['type'], 
                $data['dep'], 
                $data['arr'], 
                $data['totalVol'], 
                $data['emptyVol'], 
                $data['pricePerM3'], 
                $data['desc'],
                $data['date']
            ]);
            echo json_encode(['status' => 'success', 'message' => 'İlan veritabanına kaydedildi!']);
        } catch(PDOException $e) {
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        break;

    case 'get_carrier_matches':
        $carrier_id = isset($_GET['carrier_id']) ? $_GET['carrier_id'] : 0;
        $status = isset($_GET['status']) ? $_GET['status'] : 'pending';
        
        $stmt = $pdo->prepare("SELECT m.*, u.full_name as sender_name 
                               FROM MatchRequests m
                               JOIN Listings l ON m.listing_id = l.listing_id
                               LEFT JOIN Users u ON m.sender_id = u.user_id
                               WHERE m.status = ? AND l.carrier_id = ? 
                               ORDER BY m.request_id DESC");
        $stmt->execute([$status, $carrier_id]);
        $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['status' => 'success', 'data' => $matches]);
        break;

    case 'get_my_bids':
        $sender_id = isset($_GET['sender_id']) ? $_GET['sender_id'] : 0;
        
        $stmt = $pdo->prepare("SELECT m.*, l.departure_port, l.arrival_port, u.full_name as carrier_name
                               FROM MatchRequests m
                               JOIN Listings l ON m.listing_id = l.listing_id
                               JOIN Users u ON l.carrier_id = u.user_id
                               WHERE m.sender_id = ? 
                               ORDER BY m.request_id DESC");
        $stmt->execute([$sender_id]);
        $my_bids = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['status' => 'success', 'data' => $my_bids]);
        break;

    case 'submit_bid':
        $stmt = $pdo->prepare("INSERT INTO MatchRequests (listing_id, sender_id, requested_volume_m3, product_type, offered_price, status) VALUES (?, ?, ?, ?, ?, 'pending')");
        
        try {
            $stmt->execute([
                $data['listingId'], 
                $data['sender_id'],
                $data['userVol'], 
                $data['productName'], 
                $data['offerPrice']
            ]);
            echo json_encode(['status' => 'success', 'message' => 'Teklifiniz veritabanına işlendi!']);
        } catch(PDOException $e) {
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        break;

    case 'approve_match':
        $req_id = $data['request_id'];
        $listing_id = $data['listing_id'];
        $user_vol = $data['user_vol'];
        
        try {
            $pdo->beginTransaction();
            
            $stmt = $pdo->prepare("UPDATE MatchRequests SET status = 'accepted' WHERE request_id = ?");
            $stmt->execute([$req_id]);
            
            $stmt = $pdo->prepare("UPDATE Listings SET empty_volume_m3 = empty_volume_m3 - ? WHERE listing_id = ?");
            $stmt->execute([$user_vol, $listing_id]);
            
            $pdo->commit();
            echo json_encode(['status' => 'success', 'message' => 'Teklif onaylandı ve boş alan güncellendi!']);
        } catch(PDOException $e) {
            $pdo->rollBack();
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        break;

    case 'reject_match':
        $req_id = $data['request_id'];
        
        try {
            $stmt = $pdo->prepare("UPDATE MatchRequests SET status = 'rejected' WHERE request_id = ?");
            $stmt->execute([$req_id]);
            echo json_encode(['status' => 'success', 'message' => 'Teklif reddedildi.']);
        } catch(PDOException $e) {
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        break;

    case 'pay_to_escrow':
        $req_id = $data['request_id'];
        try {
            $stmt = $pdo->prepare("UPDATE MatchRequests SET payment_status = 'escrow' WHERE request_id = ?");
            $stmt->execute([$req_id]);
            echo json_encode(['status' => 'success', 'message' => 'Ödeme havuza aktarıldı! 🛡️']);
        } catch(PDOException $e) {
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        break;

    case 'release_payment':
        $req_id = $data['request_id'];
        try {
            $stmt = $pdo->prepare("UPDATE MatchRequests SET payment_status = 'released' WHERE request_id = ?");
            $stmt->execute([$req_id]);
            echo json_encode(['status' => 'success', 'message' => 'Ödeme nakliyeciye aktarıldı! ✅']);
        } catch(PDOException $e) {
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        break;

    default:
        echo json_encode(['status' => 'error', 'message' => 'Geçersiz işlem']);
        break;
}
?>
