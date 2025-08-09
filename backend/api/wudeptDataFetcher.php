<?php
// backend/api/wudeptDataFetcher.php - Buscar departamentos da GRID WUDEPT

// Carregar configurações centralizadas
require_once __DIR__ . '/config.php';

function fetchWudeptData() {
    try {
        // Usar a mesma URL que funciona no registro
        $soapUrl = getInforHostFromConfig();
        if (!$soapUrl) {
            return [
                'success' => false,
                'error' => 'Erro de configuração do servidor. Contate o administrador.'
            ];
        }
        
        // Obter configurações
        $credentials = getCredentials();
        $tenant = getTenant();
        
        // Construir XML da requisição SOAP usando a mesma estrutura do WUSTRC
        $header = buildXmlRequestHeader($credentials['username'], $tenant['id'], $credentials['password'], $tenant['organization']);
        $xmlBody = "<Body>
            <MP0118_GetGridHeaderData_001 xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xmlns=\"http://schemas.datastream.net/MP_functions/MP0118_GetGridHeaderData_001\">
                <FUNCTION_REQUEST_INFO REQUEST_TYPE=\"LIST.HEAD_DATA.STORED\">
                    <GRID GRID_NAME=\"WUDEPT\" USER_FUNCTION_NAME=\"WUDEPT\" GRID_ID=\"\" NUMBER_OF_ROWS_FIRST_RETURNED=\"1000000000\" CURSOR_POSITION=\"\" TAB_NAME=\"TAB_NAME1\" RESULT_IN_SAXORDER=\"RESU1\" TERSERESPONSE=\"TERS1\" LOCALIZE_RESULT=\"LOCA1\" CUSTOM_FIELDS_CLASS_FILTER=\"CUSTOM_FIELDS_CLASS_FILTER1\" xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
                    <GRID_TYPE TYPE=\"LIST\" xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
                </FUNCTION_REQUEST_INFO>
            </MP0118_GetGridHeaderData_001>
        </Body>";
        
        $xmlRequest = "<Envelope xmlns=\"http://schemas.xmlsoap.org/soap/envelope/\" xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\">
$header
$xmlBody
</Envelope>";
        
        error_log("=== REQUISIÇÃO WUDEPT INICIADA ===");
        error_log("URL: $soapUrl");
        error_log("XML Request: $xmlRequest");
        
        // Configurar cURL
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
            CURLOPT_VERBOSE => false
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);
        
        error_log("=== RESPOSTA WUDEPT ===");
        error_log("HTTP Code: $httpCode");
        error_log("CURL Error: $curlError");
        error_log("Response length: " . strlen($response));
        
        if ($curlError) {
            throw new Exception("Erro cURL: $curlError");
        }
        
        if ($httpCode !== 200) {
            throw new Exception("HTTP Error: $httpCode");
        }
        
        if (empty($response)) {
            throw new Exception("Resposta vazia do servidor");
        }
        
        error_log("Response preview: " . substr($response, 0, 500));
        
        // Extrair dados da resposta
        $departments = extractWudeptData($response);
        
        if (empty($departments)) {
            return [
                'success' => false,
                'error' => 'Nenhum departamento encontrado na resposta'
            ];
        }
        
        return [
            'success' => true,
            'departments' => $departments,
            'count' => count($departments)
        ];
        
    } catch (Exception $e) {
        error_log("=== ERRO WUDEPT: " . $e->getMessage() . " ===");
        return [
            'success' => false,
            'error' => 'Error: ' . $e->getMessage()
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

function extractWudeptData($xmlString) {
    $departments = [];
    
    try {
        error_log("=== EXTRAINDO DADOS WUDEPT ===");
        
        // Extrair mapeamento de campos usando regex
        preg_match_all('/<FIELD aliasnum="(\d+)"[^>]*label="([^"]*)"/', $xmlString, $fieldMatches);
        $fields = array_combine($fieldMatches[1], $fieldMatches[2]);
        
        error_log("WUDEPT: Campos encontrados: " . print_r($fields, true));
        
        // Extrair linhas de dados
        preg_match_all('/<ROW id="(\d+)">(.*?)<\/ROW>/s', $xmlString, $rowMatches);
        
        error_log("WUDEPT: Encontradas " . count($rowMatches[1]) . " linhas");
        
        for ($i = 0; $i < count($rowMatches[1]); $i++) {
            $rowId = $rowMatches[1][$i];
            $rowContent = $rowMatches[2][$i];
            
            $department = ['id' => $rowId];
            
            // Extrair colunas
            preg_match_all('/<D n="(\d+)">(.*?)<\/D>/', $rowContent, $colMatches);
            
            for ($j = 0; $j < count($colMatches[1]); $j++) {
                $colNum = $colMatches[1][$j];
                $colValue = $colMatches[2][$j];
                $fieldName = $fields[$colNum] ?? 'field_' . $colNum;
                
                // Mapear campos específicos da WUDEPT
                switch ($fieldName) {
                    case 'DEPARTMENTCODE':
                        $department['department_code'] = $colValue;
                        break;
                    case 'DEPARTMENTDESC':
                        $department['department_desc'] = $colValue;
                        break;
                    case 'UNITCODE':
                        $department['unit_code'] = $colValue;
                        break;
                    default:
                        $department[$fieldName] = $colValue;
                        break;
                }
            }
            
            // Só adicionar se tiver pelo menos o código do departamento
            if (!empty($department['department_code'])) {
                $departments[] = $department;
            }
        }
        
        error_log("WUDEPT: Extraídos " . count($departments) . " departamentos");
        error_log("WUDEPT: Primeiro departamento: " . print_r($departments[0] ?? [], true));
        
        return $departments;
        
    } catch (Exception $e) {
        error_log("Erro em extractWudeptData: " . $e->getMessage());
        return [];
    }
}

// Endpoint direto para testes
if ($_SERVER['REQUEST_METHOD'] === 'GET' && basename($_SERVER['PHP_SELF']) === 'wudeptDataFetcher.php') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    
    try {
        error_log("=== TESTE DIRETO WUDEPT INICIADO ===");
        $result = fetchWudeptData();
        error_log("=== RESULTADO TESTE WUDEPT: " . print_r($result, true) . " ===");
        echo json_encode($result, JSON_PRETTY_PRINT);
    } catch (Exception $e) {
        error_log("=== ERRO TESTE WUDEPT: " . $e->getMessage() . " ===");
        echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_PRETTY_PRINT);
    }
    exit;
}
?> 