<?php
// backphp-diego/providers/providers.php
declare(strict_types=1);

// Habilitar CORS para desarrollo
$allowedOrigins = [
  'https://neimancerrajeriadelautomotor.com',
  'http://localhost:5173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
}

header("Access-Control-Allow-Credentials: true");

header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

// Responder rápido las OPTIONS (preflight)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(200);
  exit;
}

header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/../bd/bd.php';
require __DIR__ . '/../config.php';

/* ========== HELPERS ========== */
function out($data, int $status = 200) {
  http_response_code($status);
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}
function only_digits(string $v): string { return preg_replace('/\D+/', '', $v) ?? ''; }
function nonempty_str($v): ?string { $v = isset($v) ? trim((string)$v) : null; return ($v === '' ? null : $v); }
function clamp_int($v, int $min, int $max): int { return max($min, min($max, (int)$v)); }

/* Mapping seguro */
function public_provider(array $r): array {
  return [
    'id'                     => (int)$r['id'],
    'cuit'                   => $r['cuit'],
    'company_name'           => $r['company_name'],
    'fantasy_name'           => $r['fantasy_name'],
    'estimated_payment_days' => isset($r['estimated_payment_days']) ? (int)$r['estimated_payment_days'] : null,
    'is_active'              => (int)$r['is_active'],
    'created_at'             => $r['created_at'],
    'updated_at'             => $r['updated_at'],
  ];
}

function exists_cuit_provider(string $cuit, ?int $excludeId = null): bool {
  $sql = "SELECT 1 FROM providers WHERE cuit = :c";
  $p = [':c' => $cuit];
  if ($excludeId !== null) {
    $sql .= " AND id <> :id";
    $p[':id'] = $excludeId;
  }
  return (bool) db_select("$sql LIMIT 1", $p)->fetchColumn();
}

/* ========== INPUT ========== */
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$raw = file_get_contents('php://input');
$body = $raw ? json_decode($raw, true) : null;
if (!$body && !empty($_POST)) $body = $_POST;

$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

// Logs de depuración
error_log("RAW BODY: $raw");
error_log("JSON BODY: " . print_r($body, true));

/* ========== ROUTER ========== */
try {

  /* ======= GET ======= */
  if ($method === 'GET') {

    // Detalle
    if ($id) {
      $row = db_select("SELECT * FROM providers WHERE id=:id LIMIT 1", [':id'=>$id])->fetch();
      if (!$row) out(['message'=>'No encontrado'], 404);
      out(['provider'=>public_provider($row)]);
    }

    // Listado
    $limit = clamp_int($_GET['limit'] ?? 50, 1, 200);
    $offset = max(0, (int)($_GET['offset'] ?? 0));
    $q = nonempty_str($_GET['q'] ?? null);

    $where = [];
    $params = [];

    if ($q) {
      $digits = only_digits($q);
      $or = ["company_name LIKE :q", "fantasy_name LIKE :q"];
      $params[':q'] = "%$q%";
      if ($digits !== '') {
        $or[] = "cuit LIKE :qd";
        $params[':qd'] = "%$digits%";
      }
      $where[] = "(".implode(" OR ", $or).")";
    }
    if (isset($_GET['active']) && $_GET['active'] !== '') {
  $active = (int) $_GET['active'];
  $where[] = "is_active = :active";
  $params[':active'] = $active;
}


    $whereSQL = $where ? "WHERE ".implode(" AND ", $where) : "";

    $total = (int) db_select("SELECT COUNT(*) FROM providers $whereSQL", $params)->fetchColumn();

    $rows = db_select("
      SELECT * FROM providers
      $whereSQL
      ORDER BY created_at DESC
      LIMIT $limit OFFSET $offset
    ", $params)->fetchAll();

    out([
      'providers' => array_map('public_provider', $rows ?: []),
      'total' => $total,
      'limit' => $limit,
      'offset' => $offset
    ]);
  }

  /* ======= POST (create) ======= */
  if ($method === 'POST') {

    $cuit     = only_digits((string)($body['cuit'] ?? ''));
    $company  = trim((string)($body['company_name'] ?? ''));
    $fantasy  = trim((string)($body['fantasy_name'] ?? ''));
    $days     = $body['estimated_payment_days'] ?? null;

    // Nuevo: is_active soportado
    $is_active = array_key_exists('is_active', $body)
                 ? (int)$body['is_active']
                 : 1; // default activo

    if (!preg_match('/^\d{11}$/', $cuit)) out(['message'=>'CUIT inválido'], 422);
    if ($company === '') out(['message'=>'company_name es requerido'], 422);
    if ($fantasy === '') out(['message'=>'fantasy_name es requerido'], 422);

    if (exists_cuit_provider($cuit)) out(['message'=>'CUIT ya registrado'], 409);

    db_exec("
      INSERT INTO providers (cuit, company_name, fantasy_name, estimated_payment_days, is_active)
      VALUES (:c, :co, :fa, :d, :a)
    ", [
      ':c'  => $cuit,
      ':co' => $company,
      ':fa' => $fantasy,
      ':d'  => $days,
      ':a'  => $is_active,
    ]);

    $newId = (int) last_id();
    $row = db_select("SELECT * FROM providers WHERE id=:id LIMIT 1", [':id'=>$newId])->fetch();

    out(['message'=>'Creado','provider'=>public_provider($row)], 201);
  }

  /* ======= PUT (update) ======= */
  if ($method === 'PUT') {

    if (!$id) out(['message'=>'Falta id'], 400);

    $curr = db_select("SELECT * FROM providers WHERE id=:id LIMIT 1", [':id'=>$id])->fetch();
    if (!$curr) out(['message'=>'No encontrado'], 404);

    $cuit = array_key_exists('cuit', $body) ? only_digits((string)$body['cuit']) : $curr['cuit'];
    $company = array_key_exists('company_name', $body) ? trim((string)$body['company_name']) : $curr['company_name'];
    $fantasy = array_key_exists('fantasy_name', $body) ? trim((string)$body['fantasy_name']) : $curr['fantasy_name'];
    $days = array_key_exists('estimated_payment_days', $body)
            ? ($body['estimated_payment_days'] ?? null)
            : $curr['estimated_payment_days'];

    // Nuevo: soportar is_active en update
    $is_active = array_key_exists('is_active', $body)
                 ? (int)$body['is_active']
                 : (int)$curr['is_active'];

    error_log("UPDATE PROVIDER ID $id => " . print_r($body, true));

    if (!preg_match('/^\d{11}$/', $cuit)) out(['message'=>'CUIT inválido'], 422);
    if ($company === '') out(['message'=>'company_name requerido'], 422);
    if ($fantasy === '') out(['message'=>'fantasy_name requerido'], 422);

    if ($cuit !== $curr['cuit'] && exists_cuit_provider($cuit, $id))
      out(['message'=>'CUIT ya registrado'],409);

    db_exec("
      UPDATE providers
      SET 
        cuit=:c,
        company_name=:co,
        fantasy_name=:fa,
        estimated_payment_days=:d,
        is_active=:a
      WHERE id=:id
    ", [
      ':c'  => $cuit,
      ':co' => $company,
      ':fa' => $fantasy,
      ':d'  => $days,
      ':a'  => $is_active,
      ':id' => $id
    ]);

    $row = db_select("SELECT * FROM providers WHERE id=:id LIMIT 1", [':id'=>$id])->fetch();
    out(['message'=>'Actualizado','provider'=>public_provider($row)]);
  }

  /* ======= DELETE ======= */
/* ======= DELETE (activar/desactivar) ======= */
if ($method === 'DELETE') {

    $id = isset($_GET['id']) ? (int)$_GET['id'] : null;
    $newState = isset($_GET['is_active']) ? (int)$_GET['is_active'] : null;

    if (!$id) out(['message'=>"Falta id"],400);
    if ($newState === null) out(['message'=>"Falta is_active"],400);

    db_exec("UPDATE providers SET is_active=:a WHERE id=:id", [
        ':a' => $newState,
        ':id' => $id
    ]);

    // devolver formato compatible con el slice
    out([
        'ok' => true,
        'id' => $id,
        'is_active' => $newState,
        'message' => $newState === 1 ? 'Activado' : 'Desactivado'
    ]);
}

} catch (Throwable $e) {
  out(['message'=>'Error de servidor','detail'=>$e->getMessage()],500);
}
