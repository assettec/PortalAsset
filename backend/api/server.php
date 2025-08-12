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
$path = parse_url($uri, PHP_URL_PATH) ?: $uri;

// Aceita URLs que terminam com /api/register-user ou /api/check-user, mesmo que precedidas de outros caminhos
if ($method === 'POST' && preg_match('#/api/register-user$#', $path)) {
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

if ($method === 'POST' && preg_match('#/api/check-user$#', $path)) {
    error_log("Check-user endpoint acessado");
    echo json_encode(['exists' => true]);
    exit;
}

if ($method === 'POST' && preg_match('#/api/get-wusrvr-data$#', $path)) {
    require_once __DIR__ . '/wusrvrDataFetcher.php';
    $input = json_decode(file_get_contents('php://input'), true);
    $result = fetchWusrvrData($input['email'] ?? '');
    echo json_encode($result);
    exit;
}

if ($method === 'POST' && preg_match('#/api/check-email$#', $path)) {
    require_once __DIR__ . '/wucontChecker.php';
    $input = json_decode(file_get_contents('php://input'), true);
    $result = checkEmailInWucont($input['email'] ?? '');
    echo json_encode($result);
    exit;
}

if ($method === 'GET' && preg_match('#/api/get-equipments$#', $path)) {
    // Headers para evitar cache
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');

    // Parâmetros opcionais: source=wustrc|wuscnd|both|auto, q=termo, popular=true|false
    $source = isset($_GET['source']) ? strtolower(trim($_GET['source'])) : 'wustrc';
    $query = isset($_GET['q']) ? trim($_GET['q']) : '';
    $popular = isset($_GET['popular']) ? filter_var($_GET['popular'], FILTER_VALIDATE_BOOLEAN) : false;

    require_once __DIR__ . '/wustrcDataFetcher.php';
    require_once __DIR__ . '/wuscndDataFetcher.php';

    $resp = ['success' => true, 'equipments' => [], 'total' => 0];

    $filter = function(array $list) use ($query) {
        if ($query === '') return $list;
        $q = mb_strtolower($query, 'UTF-8');
        $normalize = function($s){
            $s = is_string($s) ? $s : json_encode($s);
            $s = iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$s);
            return strtolower($s);
        };
        $out = [];
        foreach ($list as $e) {
            $org = $e['child_org'] ?? ($e['parent_org'] ?? 'CNPEM');
            $code = $normalize($e['equipment_no'] ?? '');
            $desc = $normalize($e['description'] ?? '');
            $parent = $normalize(($e['parent_equipment'] ?? '') . '-' . ($e['parent_description'] ?? ''));
            $combined = $normalize(($e['equipment_no'] ?? '') . '-' . ($e['description'] ?? '') . '(' . $org . ')');
            $parentCombined = $normalize(($e['parent_equipment'] ?? '') . '-' . ($e['parent_description'] ?? '') . '(' . $org . ')');
            $nq = $normalize($q);
            if ($code !== '' && (strpos($code, $nq) === 0 || $code === $nq)) { $out[] = $e; continue; }
            if ($desc !== '' && strpos($desc, $nq) !== false) { $out[] = $e; continue; }
            if ($parent !== '' && strpos($parent, $nq) !== false) { $out[] = $e; continue; }
            if ($combined !== '' && strpos($combined, $nq) !== false) { $out[] = $e; continue; }
            if ($parentCombined !== '' && strpos($parentCombined, $nq) !== false) { $out[] = $e; continue; }
        }
        return $out;
    };

    $dedupMerge = function(array $a, array $b) {
        $map = [];
        $keyFn = function($e){
            $org = $e['child_org'] ?? ($e['parent_org'] ?? 'CNPEM');
            return strtoupper(trim($e['equipment_no'] ?? '')) . '|' . strtoupper(trim($org));
        };
        foreach ($a as $e) {
            $k = $keyFn($e);
            if ($k !== '|') $map[$k] = $e; // preferir WUSTRC por ordem de merge
        }
        foreach ($b as $e) {
            $k = $keyFn($e);
            if ($k === '|') continue;
            if (!isset($map[$k])) {
                $map[$k] = $e;
            } else {
                // completar campos faltantes
                $base = $map[$k];
                foreach ($e as $kk => $vv) {
                    if ((!isset($base[$kk]) || $base[$kk] === '' || $base[$kk] === null) && $vv !== '' && $vv !== null) {
                        $base[$kk] = $vv;
                    }
                }
                $map[$k] = $base;
            }
        }
        return array_values($map);
    };

    try {
        if ($source === 'wustrc') {
            $r1 = fetchWustrcData($query, $popular);
            $list = $r1['success'] ? ($r1['equipments'] ?? []) : [];
            $list = $filter($list);
            $resp['equipments'] = $list;
            $resp['total'] = count($list);
            echo json_encode($resp); exit;
        }
        if ($source === 'wuscnd') {
            $r2 = fetchWuscndData($query, $popular);
            $list = $r2['success'] ? ($r2['equipments'] ?? []) : [];
            $list = $filter($list);
            $resp['equipments'] = $list;
            $resp['total'] = count($list);
            echo json_encode($resp); exit;
        }
        // both|auto: tentar WUSTRC primeiro
        $r1 = fetchWustrcData($query, $popular);
        $list1 = $r1['success'] ? ($r1['equipments'] ?? []) : [];
        $list1f = $filter($list1);

        if ($source === 'auto' && $query !== '' && count($list1f) > 0) {
            $resp['equipments'] = $list1f;
            $resp['total'] = count($list1f);
            echo json_encode($resp); exit;
        }

        $r2 = fetchWuscndData($query, $popular);
        $list2 = $r2['success'] ? ($r2['equipments'] ?? []) : [];
        $list2f = $filter($list2);

        $merged = $dedupMerge($source === 'both' ? $list1 : $list1f, $source === 'both' ? $list2 : $list2f);
        $resp['equipments'] = $merged;
        $resp['total'] = count($merged);
        echo json_encode($resp); exit;
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        exit;
    }
}

if ($method === 'GET' && preg_match('#/api/get-departments$#', $path)) {
    // Headers para evitar cache
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');
    
    require_once __DIR__ . '/wudeptDataFetcher.php';
    $result = fetchWudeptData();
    echo json_encode($result);
    exit;
}

if ($method === 'GET' && preg_match('#/api/get-wudsrv-options$#', $path)) {
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');

    require_once __DIR__ . '/wudsrvDataFetcher.php';
    $result = fetchWudsrvData();
    echo json_encode($result);
    exit;
}

if ($method === 'POST' && preg_match('#/api/submit-service-request$#', $path)) {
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