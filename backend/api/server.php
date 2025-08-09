<?php
// backend/api/server.php: roteador robusto para /api/register-user, /api/check-user e /api/get-wusrvr-data
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Carregar configurações centralizadas
require_once __DIR__ . '/config.php';

// Log para debug
error_log("Server.php acessado - URI: " . $_SERVER['REQUEST_URI'] . " - Method: " . $_SERVER['REQUEST_METHOD']);

$uri = $_SERVER['REQUEST_URI'];
$method = $_SERVER['REQUEST_METHOD'];

// Aceita URLs que terminam com /api/register-user ou /api/check-user, mesmo que precedidas de outros caminhos
if ($method === 'POST' && preg_match('#/api/register-user$#', $uri)) {
    require_once __DIR__ . '/processRegistration.php';
    $input = json_decode(file_get_contents('php://input'), true);
    $result = processRegistration($input);
    if ($result['status'] === 'success') {
        echo json_encode($result);
    } else {
        http_response_code(400);
        echo json_encode($result);
    }
    exit;
}

if ($method === 'POST' && preg_match('#/api/check-user$#', $uri)) {
    error_log("Check-user endpoint acessado");
    echo json_encode(['exists' => true]);
    exit;
}

if ($method === 'POST' && preg_match('#/api/get-wusrvr-data$#', $uri)) {
    require_once __DIR__ . '/wusrvrDataFetcher.php';
    $input = json_decode(file_get_contents('php://input'), true);
    $result = fetchWusrvrData($input['email'] ?? '');
    echo json_encode($result);
    exit;
}

if ($method === 'POST' && preg_match('#/api/check-email$#', $uri)) {
    require_once __DIR__ . '/wucontChecker.php';
    $input = json_decode(file_get_contents('php://input'), true);
    $result = checkEmailInWucont($input['email'] ?? '');
    echo json_encode($result);
    exit;
}

if ($method === 'GET' && preg_match('#/api/get-equipments$#', $uri)) {
    // Headers para evitar cache
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');
    
    require_once __DIR__ . '/wustrcDataFetcher.php';
    $result = fetchWustrcData();
    echo json_encode($result);
    exit;
}

if ($method === 'GET' && preg_match('#/api/get-departments$#', $uri)) {
    // Headers para evitar cache
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');
    
    require_once __DIR__ . '/wudeptDataFetcher.php';
    $result = fetchWudeptData();
    echo json_encode($result);
    exit;
}

if ($method === 'GET' && preg_match('#/api/get-wudsrv-options$#', $uri)) {
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');

    require_once __DIR__ . '/wudsrvDataFetcher.php';
    $result = fetchWudsrvData();
    echo json_encode($result);
    exit;
}

if ($method === 'POST' && preg_match('#/api/submit-service-request$#', $uri)) {
    require_once __DIR__ . '/submitServiceRequest.php';
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $result = submitServiceRequest($input);
    echo json_encode($result);
    exit;
}

// Para debug: mostre a URI recebida
// echo json_encode(['uri' => $uri]); exit;

http_response_code(404);
echo json_encode(['error' => 'Endpoint não encontrado']); 