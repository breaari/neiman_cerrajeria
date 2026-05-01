<?php
// invoices.php
declare(strict_types=1);

/* ========= CORS (with credentials) ========= */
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
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);
header('Content-Type: application/json');


/* ============== BOOTSTRAP ============== */
require __DIR__ . '/../bd/bd.php';
require __DIR__ . '/../config.php';

/* ============== HELPERS ============== */
function out($data, int $status=200) { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
function clamp_int($v, int $min, int $max): int { $i=(int)$v; return max($min, min($max, $i)); }
function parse_boolish($v): ?int {
  if ($v === null) return null;
  $s = strtolower(trim((string)$v));
  if (in_array($s, ['1','true','sí','si','yes'], true)) return 1;
  if (in_array($s, ['0','false','no'], true)) return 0;
  return null;
}
function nonempty_str($v): ?string { $v = isset($v)? trim((string)$v) : null; return ($v === '' ? null : $v); }
function parse_datetime($v): ?string {
  if ($v === null) return null;
  $ts = strtotime((string)$v);
  if ($ts === false) return null;
  return date('Y-m-d H:i:s', $ts);
}
function parse_date($v): ?string {
  if ($v === null) return null;
  $ts = strtotime((string)$v);
  if ($ts === false) return null;
  return date('Y-m-d', $ts);
}
function int_or_null($v): ?int {
  if ($v === null || $v === '') return null;
  return is_numeric($v) ? (int)$v : null;
}

/* ============== PUBLIC SHAPE ============== */
function public_invoice(array $row): array {
  return [
    'id'                   => (int)$row['id'],
    'company_id'           => isset($row['company_id']) ? (int)$row['company_id'] : null,
    'voucher_number'       => $row['voucher_number'],
    'invoice_date'         => $row['invoice_date'] ?? null,

    'payment_status'       => $row['payment_status'],
    'paid_at'              => $row['paid_at'] ?? null,
    'receipt_path'         => $row['receipt_path'] ?? null,

    'insured_system'       => (int)$row['insured_system'],

    'estimated_payment_days'=> isset($row['estimated_payment_days']) ? (int)$row['estimated_payment_days'] : null,
    'estimated_payment_date'=> $row['estimated_payment_date'] ?? null,

    'observations'         => $row['observations'] ?? null,

    'siniestro_number'     => $row['siniestro_number'] ?? null,
    'license_plate'        => $row['license_plate'] ?? null,
    'vehicle_model'        => $row['vehicle_model'] ?? null,

    'archive_path'         => $row['archive_path'] ?? null,
    'upload_date'          => $row['upload_date'],
    'upload_month'         => (int)$row['upload_month'],
  ];
}

/* ============== INPUT ============== */
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$body = null;
$raw = file_get_contents('php://input');
if ($raw) {
  $j = json_decode($raw, true);
  if (is_array($j)) $body = $j;
}
if (!$body && !empty($_POST)) $body = $_POST;

$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

$PAYMENT_STATUS = ['Pendiente', 'Pagado'];

try {
  switch ($method) {

    /* ===================== GET ===================== */
    case 'GET': {
      if ($id) {
        $row = db_select("SELECT * FROM invoices WHERE id=:id LIMIT 1", [':id'=>$id])->fetch();
        if (!$row) out(['message'=>'No encontrado'], 404);
        $docs = db_select(
  "SELECT id, file_path, mime, original_name, created_at
   FROM invoice_vehicle_documents
   WHERE invoice_id = :id
   ORDER BY created_at ASC",
  [':id' => $id]
)->fetchAll();

      out([
  'invoice' => public_invoice($row),
  'vehicle_documents' => $docs
      ]);
      break;   // ← corta el switch
}   

      $limit   = clamp_int($_GET['limit']  ?? 50, 1, 100);
      $offset  = max(0, (int)($_GET['offset'] ?? 0));

      $company_id  = int_or_null($_GET['company_id'] ?? null);
      $status      = nonempty_str($_GET['payment_status'] ?? ($_GET['status'] ?? null));
      $month       = int_or_null($_GET['month'] ?? null);
      $from        = parse_datetime($_GET['date_from'] ?? null);
      $to          = parse_datetime($_GET['date_to']   ?? null);
      $q           = nonempty_str($_GET['q'] ?? null);

      $where = [];
      $params = [];

      if ($company_id  !== null) { $where[] = 'company_id = :cid'; $params[':cid']=$company_id; }
      if ($status !== null && in_array($status, $PAYMENT_STATUS, true)) {
        $where[] = 'payment_status = :ps'; $params[':ps']=$status;
      }
      if ($month !== null) { $where[] = 'upload_month = :um'; $params[':um']=$month; }
      if ($from !== null)  { $where[] = 'upload_date >= :df'; $params[':df']=$from; }
      if ($to   !== null)  { $where[] = 'upload_date <= :dt'; $params[':dt']=$to; }

      if ($q !== null) {
  $where[] = "(
    license_plate LIKE :q
    OR voucher_number LIKE :q
    OR siniestro_number LIKE :q
  )";
  $params[':q'] = "%$q%";
}


      $whereSql = $where ? "WHERE ".implode(' AND ', $where) : '';

      $total = (int)db_select("SELECT COUNT(*) FROM invoices $whereSql", $params)->fetchColumn();

      $rows = db_select(
        "SELECT * FROM invoices
         $whereSql
         ORDER BY upload_date DESC, id DESC
         LIMIT $limit OFFSET $offset",
        $params
      )->fetchAll();

      out(['invoices'=>array_map('public_invoice',$rows),'total'=>$total,'limit'=>$limit,'offset'=>$offset]);
    }

    /* ===================== POST (CREATE) ===================== */
    case 'POST': {
      $company_id   = int_or_null($body['company_id'] ?? null);
      $voucher_number = nonempty_str($body['voucher_number'] ?? null);
      $invoice_date   = parse_date($body['invoice_date'] ?? null);

      $payment_status = nonempty_str($body['payment_status'] ?? 'Pendiente');
      $paid_at        = parse_datetime($body['paid_at'] ?? null);
      $receipt_path   = nonempty_str($body['receipt_path'] ?? null);

      $insured_system = (int)(($body['insured_system'] ?? 0) ? 1 : 0);
      $estimated_days = int_or_null($body['estimated_payment_days'] ?? null);
      $estimated_date = parse_datetime($body['estimated_payment_date'] ?? null);

      $observations     = nonempty_str($body['observations'] ?? null);
      $siniestro_number = nonempty_str($body['siniestro_number'] ?? null);
      $license_plate    = nonempty_str($body['license_plate'] ?? null);
      $vehicle_model    = nonempty_str($body['vehicle_model'] ?? null);

      $upload_date    = parse_datetime($body['upload_date'] ?? 'now');
      $archive_path   = nonempty_str($body['archive_path'] ?? null);

if ($payment_status === null) {
  $payment_status = 'Pendiente';
}
if (!in_array($payment_status, $PAYMENT_STATUS, true)) {
  $payment_status = 'Pendiente';
}


      $upload_month = (int)date('n', strtotime($upload_date));

      db_exec(
        "INSERT INTO invoices (
         company_id, voucher_number, invoice_date,
          payment_status, paid_at, receipt_path,
         insured_system,
          estimated_payment_days, estimated_payment_date,
          observations, siniestro_number, license_plate, vehicle_model,
          upload_date, upload_month, archive_path,
          created_at, updated_at
        ) VALUES (
  :cid, :vn, :idate,
  :ps, :paid_at, :rp,
  :ins,
  :epd, :epdate,
  :obs, :sin, :lp, :vm,
  :ud, :um, :ap,
  NOW(), NOW()
)
",
        [
           ':cid'=>$company_id,
          ':vn'=>$voucher_number, ':idate'=>$invoice_date,
          ':ps'=>$payment_status, ':paid_at'=>$paid_at, ':rp'=>$receipt_path,
           ':ins'=>$insured_system,
          ':epd'=>$estimated_days, ':epdate'=>$estimated_date,
          ':obs'=>$observations, ':sin'=>$siniestro_number, ':lp'=>$license_plate,
          ':vm'=>$vehicle_model,
          ':ud'=>$upload_date, ':um'=>$upload_month, ':ap'=>$archive_path
        ]
      );

      $newId = (int)last_id();
      $row = db_select("SELECT * FROM invoices WHERE id=:id", [':id'=>$newId])->fetch();
      out(['message'=>'Creado','invoice'=>public_invoice($row)],201);
    }

    /* ===================== PUT (UPDATE) ===================== */
    case 'PUT': {
      if (!$id) out(['message'=>'Falta id'],400);
      $curr = db_select("SELECT * FROM invoices WHERE id=:id", [':id'=>$id])->fetch();
      if (!$curr) out(['message'=>'No encontrado'],404);

      $company_id = array_key_exists('company_id',$body)
        ? int_or_null($body['company_id'])
        : (int)$curr['company_id'];

      $voucher_number = array_key_exists('voucher_number',$body)
        ? nonempty_str($body['voucher_number'])
        : $curr['voucher_number'];

      $invoice_date = array_key_exists('invoice_date',$body)
        ? parse_date($body['invoice_date'])
        : $curr['invoice_date'];

      $payment_status = array_key_exists('payment_status',$body)
        ? nonempty_str($body['payment_status'])
        : $curr['payment_status'];

      $paid_at = array_key_exists('paid_at',$body)
        ? parse_datetime($body['paid_at'])
        : $curr['paid_at'];

      $receipt_path = array_key_exists('receipt_path',$body)
        ? nonempty_str($body['receipt_path'])
        : $curr['receipt_path'];

      $insured_system = array_key_exists('insured_system',$body)
        ? (int)((bool)$body['insured_system'])
        : (int)$curr['insured_system'];

      $estimated_days = array_key_exists('estimated_payment_days',$body)
        ? int_or_null($body['estimated_payment_days'])
        : $curr['estimated_payment_days'];

      $estimated_date = array_key_exists('estimated_payment_date',$body)
        ? parse_datetime($body['estimated_payment_date'])
        : $curr['estimated_payment_date'];

      $archive_path = array_key_exists('archive_path',$body)
        ? nonempty_str($body['archive_path'])
        : $curr['archive_path'];

      $upload_date = array_key_exists('upload_date',$body)
        ? parse_datetime($body['upload_date'])
        : $curr['upload_date'];

      $observations = array_key_exists('observations',$body)
        ? nonempty_str($body['observations'])
        : $curr['observations'];

      $siniestro_number = array_key_exists('siniestro_number',$body)
        ? nonempty_str($body['siniestro_number'])
        : $curr['siniestro_number'];

      $license_plate = array_key_exists('license_plate',$body)
        ? nonempty_str($body['license_plate'])
        : $curr['license_plate'];

      $vehicle_model = array_key_exists('vehicle_model',$body)
        ? nonempty_str($body['vehicle_model'])
        : $curr['vehicle_model'];

      if (!in_array($payment_status,$PAYMENT_STATUS,true)) out(['message'=>'payment_status inválido'],422);

      $upload_month = (int)date('n', strtotime($upload_date));

      db_exec(
        "UPDATE invoices SET
          company_id=:cid,
          voucher_number=:vn,
          invoice_date=:idate,
          payment_status=:ps,
          paid_at=:paidat,
          receipt_path=:rp,
          insured_system=:ins,
          estimated_payment_days=:epd,
          estimated_payment_date=:epdate,
          observations=:obs,
          siniestro_number=:sin,
          license_plate=:lp,
          vehicle_model=:vm,
          upload_date=:ud,
          upload_month=:um,
          archive_path=:ap,
          updated_at=NOW()
         WHERE id=:id",
        [
          ':cid'=>$company_id,
          ':vn'=>$voucher_number,
          ':idate'=>$invoice_date,
          ':ps'=>$payment_status,
          ':paidat'=>$paid_at,
          ':rp'=>$receipt_path,
          ':ins'=>$insured_system,
          ':epd'=>$estimated_days,
          ':epdate'=>$estimated_date,
          ':obs'=>$observations,
          ':sin'=>$siniestro_number,
          ':lp'=>$license_plate,
          ':vm'=>$vehicle_model,
          ':ud'=>$upload_date,
          ':um'=>$upload_month,
          ':ap'=>$archive_path,
          ':id'=>$id
        ]
      );

      $row = db_select("SELECT * FROM invoices WHERE id=:id", [':id'=>$id])->fetch();
      out(['message'=>'Actualizado','invoice'=>public_invoice($row)]);
    }

    /* ===================== DELETE ===================== */
    case 'DELETE': {
      if (!$id) out(['message'=>'Falta id'],400);

      $reason = nonempty_str($_GET['reason'] ?? null) ?? 'Marcada como no válida (DELETE)';
      db_exec("DELETE FROM invoices WHERE id=:id", [':id' => $id]);
out(['message'=>'Factura eliminada']);

    }

    default:
      out(['message'=>'Método no permitido'],405);
  }

} catch (Exception $e) {
    http_response_code(422);
    echo json_encode([
        'message' => 'Datos inválidos',
        'detail' => $e->getMessage(),
        'body' => $_POST
    ]);
    exit;
}
