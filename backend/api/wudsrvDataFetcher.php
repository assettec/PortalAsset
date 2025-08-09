<?php
// backend/api/wudsrvDataFetcher.php - Buscar listas da GRID WUDSRV

require_once __DIR__ . '/config.php';

function fetchWudsrvData() {
    try {
        $soapUrl = getInforHostFromConfig();
        if (!$soapUrl) {
            return ['success' => false, 'error' => 'Erro de configuração do servidor'];
        }
        $credentials = getCredentials();
        $tenant = getTenant();
        $header = buildXmlRequestHeader($credentials['username'], $tenant['id'], $credentials['password'], $tenant['organization']);
        $xmlBody = "<Body>
            <MP0118_GetGridHeaderData_001 xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xmlns=\"http://schemas.datastream.net/MP_functions/MP0118_GetGridHeaderData_001\">
                <FUNCTION_REQUEST_INFO REQUEST_TYPE=\"LIST.HEAD_DATA.STORED\">
                    <GRID GRID_NAME=\"WUDSRV\" USER_FUNCTION_NAME=\"WUDSRV\" GRID_ID=\"\" NUMBER_OF_ROWS_FIRST_RETURNED=\"1000000000\" CURSOR_POSITION=\"\" TAB_NAME=\"TAB_NAME1\" RESULT_IN_SAXORDER=\"RESU1\" TERSERESPONSE=\"TERS1\" LOCALIZE_RESULT=\"LOCA1\" CUSTOM_FIELDS_CLASS_FILTER=\"CUSTOM_FIELDS_CLASS_FILTER1\" xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
                    <GRID_TYPE TYPE=\"LIST\" xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
                </FUNCTION_REQUEST_INFO>
            </MP0118_GetGridHeaderData_001>
        </Body>";
        $xmlRequest = "<Envelope xmlns=\"http://schemas.xmlsoap.org/soap/envelope/\" xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\">
$header
$xmlBody
</Envelope>";

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $soapUrl,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $xmlRequest,
            CURLOPT_HTTPHEADER => [
                'Content-Type: text/xml; charset=utf-8',
                'SOAPAction: ""',
                'Content-Length: ' . strlen($xmlRequest)
            ],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => false,
        ]);
        $response = curl_exec($ch);
        $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($err) return ['success'=>false,'error'=>"Erro cURL: $err"];
        if ($http !== 200) return ['success'=>false,'error'=>"HTTP $http"];
        if (!$response) return ['success'=>false,'error'=>'Resposta vazia'];

        $lists = extractWudsrvData($response);
        return ['success'=>true,'lists'=>$lists];
    } catch (Exception $e) {
        return ['success'=>false,'error'=>$e->getMessage()];
    }
}

function getInforHostFromConfig() {
    try { $s = getServer(); return 'https://' . $s['server'] . ':' . $s['port'] . '/axis/services/EWSConnector'; } catch (Exception $e) { return false; }
}

function buildXmlRequestHeader($username, $tenant, $password, $organization) {
    return "    <Header>
        <Security xmlns=\"http://schemas.xmlsoap.org/ws/2002/04/secext\">
            <UsernameToken>
                <Username>{$username}@{$tenant}</Username>
                <Password>{$password}</Password>
            </UsernameToken>
        </Security>
        <SessionScenario xmlns=\"http://schemas.datastream.net/headers\">terminate</SessionScenario>
        <Organization xmlns=\"http://schemas.datastream.net/headers\">{$organization}</Organization>
    </Header>";
}

function extractWudsrvData($xmlString) {
    $items = [];
    preg_match_all('/<FIELD aliasnum=\"(\d+)\"[^>]*label=\"([^\"]*)\"/', $xmlString, $fieldMatches);
    $fields = array_combine($fieldMatches[1], $fieldMatches[2]);

    preg_match_all('/<ROW id=\"(\d+)\">(.*?)<\/ROW>/s', $xmlString, $rowMatches);
    for ($i=0; $i<count($rowMatches[1]); $i++) {
        $rowContent = $rowMatches[2][$i];
        $row = [];
        preg_match_all('/<D n=\"(\d+)\">(.*?)<\/D>/', $rowContent, $colMatches);
        for ($j=0; $j<count($colMatches[1]); $j++) {
            $colNum = $colMatches[1][$j];
            $colValue = trim($colMatches[2][$j]);
            $fieldName = $fields[$colNum] ?? ('field_' . $colNum);
            switch ($fieldName) {
                case 'DES_FIELD': $row['des_field'] = strtolower($colValue); break;
                case 'DES_CODE': $row['des_code'] = $colValue; break;
                case 'DES_TEXT': $row['des_text'] = $colValue; break;
                case 'DES_LANG': $row['des_lang'] = strtoupper($colValue); break;
                default: $row[$fieldName] = $colValue; break;
            }
        }
        if (!empty($row['des_field']) && !empty($row['des_code']) && isset($row['des_text'])) {
            $items[] = $row;
        }
    }

    // Agrupar por des_field e, dentro de cada grupo, preferir PT; depois EN; senão qualquer
    $grouped = [];
    foreach ($items as $it) {
        $key = $it['des_field'];
        if (!isset($grouped[$key])) $grouped[$key] = [];
        $grouped[$key][] = $it;
    }

    $result = [];
    foreach ($grouped as $field => $rows) {
        $pt = array_values(array_filter($rows, fn($x)=>($x['des_lang'] ?? '')==='PT'));
        $en = array_values(array_filter($rows, fn($x)=>($x['des_lang'] ?? '')==='EN'));
        $chosen = count($pt)>0 ? $pt : (count($en)>0 ? $en : $rows);
        // Ordenar por código numérico quando possível
        usort($chosen, function($a,$b){
            $an = is_numeric($a['des_code']) ? intval($a['des_code']) : PHP_INT_MAX;
            $bn = is_numeric($b['des_code']) ? intval($b['des_code']) : PHP_INT_MAX;
            if ($an === PHP_INT_MAX && $bn === PHP_INT_MAX) return strcmp($a['des_code'],$b['des_code']);
            return $an <=> $bn;
        });
        $result[$field] = array_map(function($x){
            return [
                'code' => $x['des_code'],
                'text' => $x['des_text'],
                'label' => $x['des_code'] . ' - ' . $x['des_text']
            ];
        }, $chosen);
    }

    return $result;
}

// Endpoint de teste direto
if ($_SERVER['REQUEST_METHOD']==='GET' && basename($_SERVER['PHP_SELF'])==='wudsrvDataFetcher.php') {
    header('Content-Type: application/json');
    echo json_encode(fetchWudsrvData());
    exit;
} 