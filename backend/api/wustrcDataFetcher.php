<?php
// backend/api/wustrcDataFetcher.php - Buscar equipamentos da GRID WUSTRC

// Carregar configurações centralizadas
require_once __DIR__ . '/config.php';

function fetchWustrcData($searchTerm = '', $popular = false) {
    // Se não há termo de busca e não é popular, retornar vazio para performance
    if (empty(trim($searchTerm)) && !$popular) {
        return [
            'success' => true,
            'equipments' => [],
            'total' => 0,
            'message' => 'Nenhum termo de busca fornecido'
        ];
    }
    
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
        
        // Construir XML da requisição SOAP com filtro de busca
        $header = buildXmlRequestHeader($credentials['username'], $tenant['id'], $credentials['password'], $tenant['organization']);
        
        // Adicionar filtro de busca se fornecido
        $searchFilter = '';
        if (!empty(trim($searchTerm))) {
            $searchFilter = " SEARCH_CRITERIA=\"$searchTerm\"";
        }
        
        // Definir número de linhas baseado no tipo de busca
        $rowsLimit = $popular ? "100" : "1000"; // Popular: 100, Busca: 1000
        
        $xmlBody = "<Body>
            <MP0118_GetGridHeaderData_001 xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xmlns=\"http://schemas.datastream.net/MP_functions/MP0118_GetGridHeaderData_001\">
                <FUNCTION_REQUEST_INFO REQUEST_TYPE=\"LIST.HEAD_DATA.STORED\">
                    <GRID GRID_NAME=\"WUSTRC\" USER_FUNCTION_NAME=\"WUSTRC\" GRID_ID=\"\" NUMBER_OF_ROWS_FIRST_RETURNED=\"$rowsLimit\" CURSOR_POSITION=\"\" TAB_NAME=\"TAB_NAME1\" RESULT_IN_SAXORDER=\"RESU1\" TERSERESPONSE=\"TERS1\" LOCALIZE_RESULT=\"LOCA1\" CUSTOM_FIELDS_CLASS_FILTER=\"CUSTOM_FIELDS_CLASS_FILTER1\"$searchFilter xmlns=\"http://schemas.datastream.net/MP_functions/GridRequest\" />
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
        
        // Fazer requisição SOAP POST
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
            error_log("WUSTRC: Erro de conexão: " . $err);
            
            // PARA DEBUG: Mostrar que tentou conectar
            return [
                'success' => false,
                'error' => 'Erro de conexão: ' . ($err ?: 'Sem resposta do servidor'),
                'debug' => 'Tentou conectar em: ' . $soapUrl,
                'curl_error' => $err
            ];
        }
        
        // Extrair dados da resposta XML
        $equipments = extractWustrcData($response);
        
        return [
            'success' => true,
            'equipments' => $equipments,
            'total' => count($equipments)
        ];
        
    } catch (Exception $e) {
        error_log("Exception in fetchWustrcData: " . $e->getMessage());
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

function extractWustrcData($xmlString) {
    $equipments = [];
    
    try {
        error_log("=== EXTRAINDO DADOS WUSTRC ===");
        
        // Extrair mapeamento de campos usando regex
        preg_match_all('/<FIELD aliasnum="(\d+)"[^>]*label="([^"]*)"/', $xmlString, $fieldMatches);
        $fields = array_combine($fieldMatches[1], $fieldMatches[2]);
        
        error_log("WUSTRC: Campos encontrados: " . print_r($fields, true));
        
        // Extrair linhas de dados
        preg_match_all('/<ROW id="(\d+)">(.*?)<\/ROW>/s', $xmlString, $rowMatches);
        
        error_log("WUSTRC: Encontradas " . count($rowMatches[1]) . " linhas");
        
        for ($i = 0; $i < count($rowMatches[1]); $i++) {
            $rowId = $rowMatches[1][$i];
            $rowContent = $rowMatches[2][$i];
            
            $equipment = ['id' => $rowId];
            
            // Extrair colunas
            preg_match_all('/<D n="(\d+)">(.*?)<\/D>/', $rowContent, $colMatches);
            
            for ($j = 0; $j < count($colMatches[1]); $j++) {
                $colNum = $colMatches[1][$j];
                $colValue = $colMatches[2][$j];
                $fieldName = $fields[$colNum] ?? 'field_' . $colNum;
                
                // Mapear campos específicos da WUSTRC
                switch ($fieldName) {
                    case 'STC_CHILD':
                        $equipment['equipment_no'] = $colValue;
                        $equipment['child_equipment'] = $colValue;
                        break;
                    case 'STC_CHILD_DES':
                        $equipment['description'] = $colValue;
                        $equipment['child_description'] = $colValue;
                        break;
                    case 'STC_PARENT':
                        $equipment['parent_equipment'] = $colValue;
                        break;
                    case 'STC_PARENT_DES':
                        $equipment['parent_description'] = $colValue;
                        break;
                    case 'STC_SEQUENCE':
                        $equipment['sequence'] = $colValue;
                        break;
                    case 'STC_CHILDTYPE':
                        $equipment['child_type'] = $colValue;
                        break;
                    case 'STC_PARENTTYPE':
                        $equipment['parent_type'] = $colValue;
                        break;
                    case 'STC_CHILD_ORG':
                        $equipment['child_org'] = $colValue;
                        break;
                    case 'STC_PARENT_ORG':
                        $equipment['parent_org'] = $colValue;
                        break;
                    default:
                        $equipment[$fieldName] = $colValue;
                        break;
                }
            }
            
            // Só adicionar se tiver pelo menos o equipamento
            if (!empty($equipment['equipment_no'])) {
                $equipments[] = $equipment;
            }
        }
        
        // Ordenar por sequência se disponível
        if (count($equipments) > 0 && isset($equipments[0]['sequence'])) {
            usort($equipments, function($a, $b) {
                return (int)($a['sequence'] ?? 0) - (int)($b['sequence'] ?? 0);
            });
        }
        
        error_log("WUSTRC: Extraídos " . count($equipments) . " equipamentos");
        error_log("WUSTRC: Primeiro equipamento: " . print_r($equipments[0] ?? [], true));
        
        return $equipments;
        
    } catch (Exception $e) {
        error_log("Erro em extractWustrcData: " . $e->getMessage());
        return [];
    }
}



// Endpoint direto para testes
if ($_SERVER['REQUEST_METHOD'] === 'GET' && basename($_SERVER['PHP_SELF']) === 'wustrcDataFetcher.php') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    
    try {
        error_log("=== TESTE DIRETO WUSTRC INICIADO ===");
        $result = fetchWustrcData();
        error_log("=== RESULTADO TESTE WUSTRC: " . print_r($result, true) . " ===");
        echo json_encode($result, JSON_PRETTY_PRINT);
    } catch (Exception $e) {
        error_log("=== ERRO TESTE WUSTRC: " . $e->getMessage() . " ===");
        echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_PRETTY_PRINT);
    }
    exit;
}
?> 