<?php
declare(strict_types=1);

/* ========= CORS ========= */
$allowedOrigins = [
  'https://neimancerrajeriadelautomotor.com',
  'http://localhost:5173'
];


$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
}

header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type, X-Requested-With");
header("Access-Control-Allow-Methods: POST, DELETE, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(200);
  exit;
}

header('Content-Type: application/json; charset=utf-8');

/* ========= BOOTSTRAP ========= */
require __DIR__ . '/../bd/bd.php';

function out($data, int $status = 200) {
  http_response_code($status);
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

/* ============================================================
   ======================= DELETE DOC ==========================
   ============================================================ */
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {

  $id = isset($_GET['id']) ? (int)$_GET['id'] : null;
  if (!$id) out(['message' => 'Falta id'], 400);

  $doc = db_select(
    "SELECT file_path FROM invoice_vehicle_documents WHERE id = :id",
    [':id' => $id]
  )->fetch();

  if (!$doc) out(['message' => 'Documento no encontrado'], 404);

  /* borrar archivo físico */
  $fsPath = dirname(__DIR__) . '/' . ltrim($doc['file_path'], '/');
  if (file_exists($fsPath)) {
    @unlink($fsPath);
  }

  /* borrar registro */
  db_exec(
    "DELETE FROM invoice_vehicle_documents WHERE id = :id",
    [':id' => $id]
  );

  out(['ok' => true]);
}

/* ============================================================
   ======================= POST UPLOAD =========================
   ============================================================ */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  out(['message' => 'Método no permitido'], 405);
}

/* ========= VALIDACIONES ========= */
$invoice_id = isset($_POST['invoice_id']) ? (int)$_POST['invoice_id'] : null;
if (!$invoice_id) {
  out(['message' => 'invoice_id requerido'], 422);
}

if (!isset($_FILES['vehicle_docs'])) {
  out(['message' => 'Falta vehicle_docs[]'], 400);
}

/* ========= EXISTE INVOICE ========= */
$invoice = db_select(
  "SELECT id FROM invoices WHERE id = :id",
  [':id' => $invoice_id]
)->fetch();

if (!$invoice) {
  out(['message' => 'La invoice no existe'], 404);
}

/* ========= CONFIG ========= */
$SITE_ROOT_FS   = str_replace('\\','/', dirname(__DIR__));
$UPLOADS_FS_DIR = $SITE_ROOT_FS . '/uploads/vehicle_docs';

if (!is_dir($UPLOADS_FS_DIR)) {
  mkdir($UPLOADS_FS_DIR, 0775, true);
}

$MAX_BYTES = 10 * 1024 * 1024;
$ALLOWED_MIME = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp'
];

/* ========= PROCESO ========= */
$files = $_FILES['vehicle_docs'];
$stored = [];

for ($i = 0; $i < count($files['name']); $i++) {

  if ($files['error'][$i] !== UPLOAD_ERR_OK) continue;
  if ($files['size'][$i] > $MAX_BYTES) continue;

  $tmp  = $files['tmp_name'][$i];
  $orig = $files['name'][$i];

  $mime = finfo_file(finfo_open(FILEINFO_MIME_TYPE), $tmp);
  if (!in_array($mime, $ALLOWED_MIME, true)) continue;

  $safe = preg_replace('/[^A-Za-z0-9._-]+/', '_', $orig);
  $dest = time() . '_' . bin2hex(random_bytes(4)) . '_' . $safe;

  $fsPath  = $UPLOADS_FS_DIR . '/' . $dest;
  $webPath = '/uploads/vehicle_docs/' . $dest;

  if (!move_uploaded_file($tmp, $fsPath)) continue;

  db_exec(
    "INSERT INTO invoice_vehicle_documents
     (invoice_id, file_path, mime, original_name)
     VALUES (:iid, :path, :mime, :orig)",
    [
      ':iid'  => $invoice_id,
      ':path' => $webPath,
      ':mime' => $mime,
      ':orig' => $orig
    ]
  );

  $stored[] = [
    'path' => $webPath,
    'mime' => $mime,
    'original_name' => $orig
  ];
}

out([
  'ok' => true,
  'invoice_id' => $invoice_id,
  'files' => $stored
]);
