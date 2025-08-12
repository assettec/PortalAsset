<?php
// backend/api/submitServiceRequest.php
// Envia a nova solicitação de serviço via SOAP (MP0810_AddInterfaceTransactions_001)

require_once __DIR__ . '/config.php';

function ssr_getInforHostFromConfig() {
    try {
        $server = getServer();
        return 'https://' . $server['server'] . ':' . $server['port'] . '/axis/services/EWSConnector';
    } catch (Exception $e) {
        error_log("Erro ao obter configuração do servidor (submitService): " . $e->getMessage());
        return false;
    }
}

function ssr_buildXmlRequestHeader($username, $tenant, $password, $organization) {
    return "    <Header>\n        <Security xmlns=\"http://schemas.xmlsoap.org/ws/2002/04/secext\">\n            <UsernameToken>\n                <Username>{$username}@{$tenant}</Username>\n                <Password>{$password}</Password>\n            </UsernameToken>\n        </Security>\n        <SessionScenario xmlns=\"http://schemas.datastream.net/headers\">terminate</SessionScenario>\n        <Organization xmlns=\"http://schemas.datastream.net/headers\">{$organization}</Organization>\n    </Header>";
}

function ssr_xml_escape($value) {
    return htmlspecialchars($value ?? '', ENT_QUOTES | ENT_XML1, 'UTF-8');
}

function submitServiceRequest($payload) {
    try {
        $soapUrl = ssr_getInforHostFromConfig();
        if (!$soapUrl) {
            return [ 'status' => 'error', 'message' => 'Erro de configuração do servidor.' ];
        }

        $credentials = getCredentials();
        $tenant = getTenant();

        $PROMPTDATA1  = ssr_xml_escape($payload['equipamento'] ?? ''); // Equipamento
        $PROMPTDATA2  = ssr_xml_escape($payload['departamento'] ?? ''); // Departamento solicitante
        $PROMPTDATA3  = ssr_xml_escape($payload['continuarTrabalho'] ?? ''); // É possível continuar o trabalho?
        $PROMPTDATA4  = ssr_xml_escape($payload['impacto'] ?? ''); // Impacto
        $PROMPTDATA5  = ssr_xml_escape($payload['categoria'] ?? ''); // Categoria
        $PROMPTDATA6  = ssr_xml_escape($payload['emailUsuario'] ?? ''); // Email do usuário
        $PROMPTDATA50 = 'COCT'; // COCT - valor fixo
        $PROMPTDATA51 = ssr_xml_escape($payload['detalhes'] ?? ''); // Detalhes da Solicitação

        // Cabeçalho
        $header = ssr_buildXmlRequestHeader(
            $credentials['username'],
            $tenant['id'],
            $credentials['password'],
            $tenant['organization']
        );

        // Corpo conforme especificado
        $xmlBody = " <Body>\n" .
            "  <MP0810_AddInterfaceTransactions_001 xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" verb=\"Add\" noun=\"InterfaceTransactions\" version=\"001\" xmlns=\"http://schemas.datastream.net/MP_functions/MP0810_001\">\n" .
            "  <InterfaceTransactions xmlns=\"http://schemas.datastream.net/MP_entities/InterfaceTransactions_001\">\n" .
            "  <TrackingData xmlns=\"http://schemas.datastream.net/MP_entities/TrackingData_001\">\n" .
            "  <TRANSCODE xmlns=\"http://schemas.datastream.net/MP_fields\">M201</TRANSCODE> \n" .
            "  <PROMPTDATA1 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA1}</PROMPTDATA1> \n" .
            "  <PROMPTDATA2 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA2}</PROMPTDATA2> \n" .
            "  <PROMPTDATA3 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA3}</PROMPTDATA3> \n" .
            "  <PROMPTDATA4 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA4}</PROMPTDATA4> \n" .
            "  <PROMPTDATA5 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA5}</PROMPTDATA5> \n" .
            "  <PROMPTDATA6 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA6}</PROMPTDATA6> \n" .
            "  <PROMPTDATA50 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA50}</PROMPTDATA50> \n" .
            "  <PROMPTDATA51 xmlns=\"http://schemas.datastream.net/MP_fields\">{$PROMPTDATA51}</PROMPTDATA51> \n" .
            "  </TrackingData>\n" .
            "  </InterfaceTransactions>\n" .
            "  </MP0810_AddInterfaceTransactions_001>" .
            "    </Body>\n";

        $xmlRequest = "<Envelope xmlns=\"http://schemas.xmlsoap.org/soap/envelope/\" xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\">\n" .
            $header . "\n" .
            $xmlBody .
            "</Envelope>";

        $xmlRequest = mb_convert_encoding($xmlRequest, 'UTF-8', 'auto');
        $soapAction = 'http://schemas.datastream.net/MP_functions/MP0810_AddInterfaceTransactions_001';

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
        $statusCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($err || !$response || $statusCode !== 200) {
            return [
                'status' => 'error',
                'message' => 'Falha ao enviar a solicitação.',
                'http_status' => $statusCode,
                'debug' => [ 'curl_error' => $err, 'request' => $xmlRequest, 'response' => $response ]
            ];
        }

        // Sinal simples de sucesso: HTTP 200 e presença de qualquer retorno
        return [ 'status' => 'success', 'message' => 'Solicitação enviada com sucesso.', 'raw' => $response ];

    } catch (Exception $e) {
        return [ 'status' => 'error', 'message' => 'Erro: ' . $e->getMessage() ];
    }
}

// Endpoint direto
if ($_SERVER['REQUEST_METHOD'] === 'POST' && basename($_SERVER['SCRIPT_NAME']) === 'submitServiceRequest.php') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: POST');
    header('Access-Control-Allow-Headers: Content-Type');

    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $result = submitServiceRequest($input);
    echo json_encode($result);
    exit;
} 