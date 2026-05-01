<?php
// users.php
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
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Credentials: true");

// Responder preflight inmediatamente
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* ============== BOOTSTRAP ============== */
require __DIR__ . '/../bd/bd.php';
require __DIR__ . '/../config.php';

/* ============== HELPERS ============== */
function out($data, int $status = 200) {
  http_response_code($status);
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}
function nonempty_str($v): ?string {
  $v = isset($v) ? trim((string)$v) : null;
  return ($v === '' ? null : $v);
}

/* === proyección pública (lo que devuelven los GET) === */
function public_user(array $row): array {
  return [
    'id'    => isset($row['id']) ? (int)$row['id'] : null,
    'email' => $row['email'] ?? null,
    'name'  => $row['name'] ?? null
  ];
}

function exists_email(string $email, ?int $excludeId = null): bool {
  $sql = 'SELECT 1 FROM users WHERE email = :e';
  $p   = [':e' => $email];
  if ($excludeId !== null) { $sql .= ' AND id <> :id'; $p[':id'] = $excludeId; }
  return (bool) db_select($sql . ' LIMIT 1', $p)->fetchColumn();
}

/* ============== INPUT ============== */
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$raw = file_get_contents('php://input');
$body = $raw ? json_decode($raw, true) : null;
if (!$body && !empty($_POST)) $body = $_POST;
if (!$body) $body = [];

$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

/* ============== ROUTER ============== */
try {
  switch ($method) {

    /* -------- GET -------- */
    case 'GET': {
      // GET /users.php?id=1
      if ($id) {
        $row = db_select('SELECT id,email,name FROM users WHERE id=:id LIMIT 1', [':id'=>$id])->fetch();
        if (!$row) out(['message'=>'No encontrado'], 404);
        out(['user' => public_user($row)]);
      }

      // GET /users.php?limit=&offset=&q=
      $limit  = max(1, min(100, (int)($_GET['limit'] ?? 50)));
      $offset = max(0, (int)($_GET['offset'] ?? 0));
      $q      = nonempty_str($_GET['q'] ?? null);

      $where = [];
      $params = [];

      if ($q) {
        $where[] = '(email LIKE :q OR name LIKE :q)';
        $params[':q'] = '%' . $q . '%';
      }

      $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';
      $total = (int) db_select("SELECT COUNT(*) FROM users $whereSql", $params)->fetchColumn();

      $sql = "
        SELECT id,email,name
        FROM users
        $whereSql
        ORDER BY id DESC
        LIMIT $limit OFFSET $offset
      ";
      $rows = db_select($sql, $params)->fetchAll();
      $users = array_map('public_user', $rows ?: []);

      out(['users'=>$users, 'total'=>$total, 'limit'=>$limit, 'offset'=>$offset]);
    }

    /* -------- POST (create) -------- */
    case 'POST': {
      $email    = strtolower(trim((string)($body['email'] ?? '')));
      $name     = trim((string)($body['name'] ?? ''));
      $password = (string)($body['password'] ?? '');

      if (!filter_var($email, FILTER_VALIDATE_EMAIL)) out(['message'=>'Email inválido'], 422);
      if ($name === '') out(['message'=>'name es requerido'], 422);
      if ($password === '') out(['message'=>'password es requerido'], 422);

      if (exists_email($email)) out(['message'=>'Email ya registrado'], 409);

      $hash = password_hash($password, PASSWORD_DEFAULT);

      db_exec(
        "INSERT INTO users (email,name,password) VALUES (:e,:n,:p)",
        [':e'=>$email, ':n'=>$name, ':p'=>$hash]
      );

      $newId = (int) last_id();
      $created = db_select(
        'SELECT id,email,name FROM users WHERE id=:id LIMIT 1',
        [':id'=>$newId]
      )->fetch();

      out(['message'=>'Creado', 'user'=>public_user($created)], 201);
    }

    /* -------- PUT (update) -------- */
    case 'PUT': {
      if (!$id) out(['message'=>'Falta id'], 400);

      $curr = db_select('SELECT * FROM users WHERE id=:id LIMIT 1', [':id'=>$id])->fetch();
      if (!$curr) out(['message'=>'No encontrado'], 404);

      // Si el campo no viene, se conserva el actual
      $email    = array_key_exists('email', $body)    ? strtolower(trim((string)$body['email'])) : $curr['email'];
      $name     = array_key_exists('name', $body)     ? trim((string)$body['name']) : $curr['name'];
      $password = array_key_exists('password', $body) ? (string)$body['password'] : null;

      if (!filter_var($email, FILTER_VALIDATE_EMAIL)) out(['message'=>'Email inválido'], 422);
      if ($name === '') out(['message'=>'name no puede ser vacío'], 422);

      if ($email !== $curr['email'] && exists_email($email, $id)) out(['message'=>'Email ya registrado'], 409);

      // construir campos dinámicos
      $p = [':e'=>$email, ':n'=>$name, ':id'=>$id];
      $set = 'email=:e, name=:n';

      if ($password !== null && $password !== '') {
        $set .= ', password=:p';
        $p[':p'] = password_hash($password, PASSWORD_DEFAULT);
      }

      db_exec("UPDATE users SET $set WHERE id=:id", $p);

      $updated = db_select('SELECT id,email,name FROM users WHERE id=:id LIMIT 1', [':id'=>$id])->fetch();
      out(['message'=>'Actualizado', 'user'=>public_user($updated)]);
    }

    /* -------- DELETE -------- */
    case 'DELETE': {
      if (!$id) out(['message'=>'Falta id'], 400);
      db_exec('DELETE FROM users WHERE id=:id LIMIT 1', [':id'=>$id]);
      out(['ok'=>true, 'deleted'=>$id]);
    }

    default:
      out(['message' => 'Método no permitido'], 405);
  }

} catch (Throwable $e) {
  $msg = $e->getMessage();
  if (stripos($msg, 'duplicate') !== false && stripos($msg, 'email') !== false) {
    out(['message'=>'Email ya registrado'], 409);
  }
  out(['message'=>'Error de servidor', 'detail'=>$msg], 500);
}
