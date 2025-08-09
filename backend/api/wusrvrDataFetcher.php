<?php
// backend/api/wusrvrDataFetcher.php - Código baseado no test-wusrvr.php que funciona

// Carregar configurações centralizadas
require_once __DIR__ . '/config.php';

function fetchWusrvrData($email) {
    try {
        // Usar a mesma URL que funciona no registro
        $soapUrl = getInforHostFromConfig();
        if (!$soapUrl) {
            return [
                'status' => 'error',
                'message' => 'Erro de configuração do servidor. Contate o administrador.'
            ];
        }
        
        // Obter configurações
        $credentials = getCredentials();
        $tenant = getTenant();
        
        // Construir XML da requisição SOAP usando a mesma estrutura do registro
        $header = buildXmlRequestHeader($credentials['username'], $tenant['id'], $credentials['password'], $tenant['organization']);
        $xmlBody = "<Body>
            <MP0118_GetGridHeaderData_001 xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xmlns=\"http://schemas.datastream.net/MP_functions/MP0118_GetGridHeaderData_001\">
                <FUNCTION_REQUEST_INFO REQUEST_TYPE=\"LIST.HEAD_DATA.STORED\">
                    <GRID GRID_NAME=\"WUSRVR\" USER_FUNCTION_NAME=\"WUSRVR\" GRID_ID=\"\" NUMBER_OF_ROWS_FIRST_RETURNED=\"1000000000\" CURSOR_POSITION=\"\" TAB_NAME=\"TAB_NAME1\" RESULT_IN_SAXORDER=\"RESU1\" TERSERESPONSE=\"TERS1\" LOCALIZE_RESULT=\"LOCA1\" CUSTOM_FIELDS_CLASS_FILTER=\"CUSTOM_FIELDS_CLASS_FILTER1\" xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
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
        
        // Fazer requisição SOAP POST usando a mesma estrutura do registro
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
            return [
                'status' => 'error',
                'message' => 'Erro de conexão ao buscar dados. Tente novamente mais tarde.',
                'debug_request' => $xmlRequest,
                'debug_response' => $response,
                'debug_curl' => $err
            ];
        }
        
        // Extrair dados da resposta diretamente da string XML
        $data = extractWusrvrData($response, $email);
        
        return [
            'status' => 'success',
            'data' => $data,
            'total_records' => count($data)
        ];
        
    } catch (Exception $e) {
        return [
            'status' => 'error',
            'message' => 'Erro: ' . $e->getMessage()
        ];
    }
}

function getInforHostFromConfig() {
    try {
        $server = getServer();
        return 'https://' . $server['server'] . ':' . $server['port'] . '/axis/services/EWSConnector';
    } catch (Exception $e) {
        error_log("Erro ao obter configuração do servidor: " . $e->getMessage());
        return false;
    }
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

function extractWusrvrData($xml, $userEmail = '') {
    $data = [];
    
    try {
        // Converter para string se for objeto SimpleXML
        $xmlString = is_string($xml) ? $xml : $xml->asXML();
        
        // Extrair mapeamento de campos usando regex
        preg_match_all('/<FIELD aliasnum="(\d+)"[^>]*label="([^"]*)"/', $xmlString, $fieldMatches);
        $fields = array_combine($fieldMatches[1], $fieldMatches[2]);
        
        // Extrair linhas de dados
        preg_match_all('/<ROW id="(\d+)">(.*?)<\/ROW>/s', $xmlString, $rowMatches);
        
        for ($i = 0; $i < count($rowMatches[1]); $i++) {
            $rowId = $rowMatches[1][$i];
            $rowContent = $rowMatches[2][$i];
            
            $rowData = ['id' => $rowId];
            
            // Extrair colunas
            preg_match_all('/<D n="(\d+)">(.*?)<\/D>/', $rowContent, $colMatches);
            
            for ($j = 0; $j < count($colMatches[1]); $j++) {
                $colNum = $colMatches[1][$j];
                $colValue = $colMatches[2][$j];
                $fieldName = $fields[$colNum] ?? 'field_' . $colNum;
                $rowData[$fieldName] = $colValue;
            }
            
            // Filtrar por email do usuário se fornecido
            if (!empty($userEmail)) {
                $recordEmail = $rowData['e-mail principal'] ?? $rowData['Email'] ?? $rowData['email'] ?? '';
                if (!empty($recordEmail) && strtolower(trim($recordEmail)) === strtolower(trim($userEmail))) {
                    $data[] = $rowData;
                }
            } else {
                // Se não houver email para filtrar, incluir todos os registros
                $data[] = $rowData;
            }
        }
        
        return $data;
        
    } catch (Exception $e) {
        error_log("Erro em extractWusrvrData (Regex): " . $e->getMessage());
        return [];
    }
}

// Endpoint direto para quando o arquivo for chamado diretamente
if ($_SERVER['REQUEST_METHOD'] === 'POST' && basename($_SERVER['SCRIPT_NAME']) === 'wusrvrDataFetcher.php') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: POST');
    header('Access-Control-Allow-Headers: Content-Type');
    
    $input = json_decode(file_get_contents('php://input'), true);
    $email = $input['email'] ?? '';
    
    if (empty($email)) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Email é obrigatório'
        ]);
        exit;
    }
    
    $result = fetchWusrvrData($email);
    echo json_encode($result);
    exit;
}
?> 