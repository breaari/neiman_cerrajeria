<?php
// api/auth.php
declare(strict_types=1);

require __DIR__ . '/../config.php';

function unauthorized() {
  http_response_code(401);
  echo json_encode(['message' => 'No autorizado']);
  exit;
}

if (!isset($_SERVER['HTTP_AUTHORIZATION'])) unauthorized();

$auth = trim($_SERVER['HTTP_AUTHORIZATION']);
if (strpos($auth, 'Bearer ') !== 0) unauthorized();

$jwt = substr($auth, 7);
$parts = explode('.', $jwt);
if (count($parts) !== 3) unauthorized();

[$h64, $p64, $s64] = $parts;
$unsigned = $h64 . "." . $p64;

$signature = base64_decode(strtr($s64, '-_','+/'));
$expected = hash_hmac('sha256', $unsigned, JWT_SECRET, true);

if (!hash_equals($expected, $signature)) unauthorized();

$payload = json_decode(base64_decode(strtr($p64, '-_','+/')), true);

if (!$payload || !isset($payload['exp']) || $payload['exp'] < time()) unauthorized();

/* Exportar datos del usuario autenticado */
$AUTH_USER = $payload;
