<?php
// api/login.php
declare(strict_types=1);


header('Content-Type: application/json; charset=utf-8');
$allowedOrigins = [
  'https://neimancerrajeriadelautomotor.com',
  'http://localhost:5173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
}

header("Access-Control-Allow-Credentials: true");

header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Credentials: true");
file_put_contents("debug-login.txt", file_get_contents("php://input"));

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}


$data = json_decode(file_get_contents('php://input'), true);

require __DIR__ . '/../bd/bd.php';       // PDO $pdo
require __DIR__ . '/../config.php';      // JWT_SECRET

function out($data, int $status = 200) {
  http_response_code($status);
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}



if (!isset($data['email'], $data['password'])) {
  out(['message'=>'Email y password son obligatorios'], 400);
}

$stmt = $pdo->prepare("SELECT id, email, name, password FROM users WHERE email = ?");
$stmt->execute([$data['email']]);
$user = $stmt->fetch();

file_put_contents("debug-login-db.txt", json_encode([
    'input_email' => $data['email'],
    'input_password' => $data['password'],
    'db_user' => $user,
    'password_verify' => password_verify($data['password'], $user['password'])
], JSON_PRETTY_PRINT));


if (!$user || !password_verify($data['password'], $user['password'])) {
  out(['message'=>'Credenciales inválidas'], 401);
}

/* Generación JWT */
$payload = [
  'id'    => $user['id'],
  'email' => $user['email'],
  'name'  => $user['name'],
  'iat'   => time(),
  'exp'   => time() + 60 * 60 * 24 // 24 hs
];

$header = ['alg'=>'HS256','typ'=>'JWT'];

function b64($data) {
  return rtrim(strtr(base64_encode(json_encode($data)), '+/','-_'),'=');
}

$unsigned = b64($header) . "." . b64($payload);
$signature = hash_hmac('sha256', $unsigned, JWT_SECRET, true);
$jwt = $unsigned . "." . rtrim(strtr(base64_encode($signature), '+/','-_'),'=');

out([
  'token' => $jwt,
  'user'  => [
    'id'    => $user['id'],
    'email' => $user['email'],
    'name'  => $user['name']
  ]
]);
