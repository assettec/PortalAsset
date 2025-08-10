<?php
// backend/api/wuscndDataFetcher.php - Buscar equipamentos da GRID WUSCND (complementar)

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/wustrcDataFetcher.php'; // reutiliza buildXmlRequestHeader, getInforHostFromConfig e extractWustrcData

function fetchWuscndData() {
    try {
        $soapUrl = getInforHostFromConfig();
        if (!$soapUrl) {
            return [
                'success' => false,
                'error' => 'Erro de configuração do servidor. Contate o administrador.'
            ];
        }

        $credentials = getCredentials();
        $tenant = getTenant();

        $header = buildXmlRequestHeader($credentials['username'], $tenant['id'], $credentials['password'], $tenant['organization']);
        $xmlBody = "<Body>
            <MP0118_GetGridHeaderData_001 xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xmlns=\"http://schemas.datastream.net/MP_functions/MP0118_GetGridHeaderData_001\">
                <FUNCTION_REQUEST_INFO REQUEST_TYPE=\"LIST.HEAD_DATA.STORED\">
                    <GRID GRID_NAME=\"WUSCND\" USER_FUNCTION_NAME=\"WUSCND\" GRID_ID=\"\" NUMBER_OF_ROWS_FIRST_RETURNED=\"1000000000\" CURSOR_POSITION=\"\" TAB_NAME=\"TAB_NAME1\" RESULT_IN_SAXORDER=\"RESU1\" TERSERESPONSE=\"TERS1\" LOCALIZE_RESULT=\"LOCA1\" CUSTOM_FIELDS_CLASS_FILTER=\"CUSTOM_FIELDS_CLASS_FILTER1\" xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
                    <GRID_TYPE TYPE=\"LIST\" xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
                </FUNCTION_REQUEST_INFO>
            </MP0118_GetGridHeaderData_001>
        </Body>";

        $xmlRequest = "<Envelope xmlns=\"http://schemas.xmlsoap.org/soap/envelope/\" xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\">
$header
$xmlBody
</Envelope>";

        $xmlRequest = mb_convert_encoding($xmlRequest, 'UTF-8', 'auto');
        $soapAction = 'http://schemas.datastream.net/MP_functions/MP0118_GetGridHeaderData_001';

        $ch = curl_init($soapUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $xmlRequest);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: text/xml; charset=utf-8',
            'SOAPAction: ' . $soapAction,
            'Content-Length: ' . strlen($xmlRequest),
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

        $response = curl_exec($ch);
        $err = curl_error($ch);
        curl_close($ch);

        if ($err || !$response) {
            error_log("WUSCND: Erro de conexão: " . $err);
            return [
                'success' => false,
                'error' => 'Erro de conexão: ' . ($err ?: 'Sem resposta do servidor'),
                'debug' => 'Tentou conectar em: ' . $soapUrl,
                'curl_error' => $err
            ];
        }

        // Reusar o extrator da WUSTRC (labels/aliases idênticos)
        $equipments = extractWustrcData($response);

        return [
            'success' => true,
            'equipments' => $equipments,
            'total' => count($equipments)
        ];
    } catch (Exception $e) {
        error_log("Exception in fetchWuscndData: " . $e->getMessage());
        return [
            'success' => false,
            'error' => 'Error: ' . $e->getMessage()
        ];
    }
}

// Endpoint direto para testes
if ($_SERVER['REQUEST_METHOD'] === 'GET' && basename($_SERVER['PHP_SELF']) === 'wuscndDataFetcher.php') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Cache-Control: no-cache, no-store, must-revalidate');
    header('Pragma: no-cache');
    header('Expires: 0');

    try {
        $result = fetchWuscndData();
        echo json_encode($result, JSON_PRETTY_PRINT);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_PRETTY_PRINT);
    }
    exit;
} 