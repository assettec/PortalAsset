<?php
require_once __DIR__ . '/wucontDataFetcher.php';
require_once __DIR__ . '/config.php';

function processRegistration($data) {
    $nome = $data['nome'] ?? '';
    $sobrenome = $data['sobrenome'] ?? '';
    $email = $data['email'] ?? '';
    $telefone = $data['telefone'] ?? '';
    if (!$nome || !$sobrenome || !$email) {
        return ['status' => 'error', 'message' => 'Por favor, preencha todos os campos.'];
    }
    $soapUrl = getInforHostFromConfig();
    if (!$soapUrl) {
        return ['status' => 'error', 'message' => 'Erro de configuração do servidor. Contate o administrador.'];
    }
    // Obter configurações
    $credentials = getCredentials();
    $tenant = getTenant();
    
    $header = buildXmlRequestHeader($credentials['username'], $tenant['id'], $credentials['password'], $tenant['organization']);
    $xmlBody = "<Body>
        <MP3520_AddContactInfo_001 xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" verb=\"Add\" noun=\"ContactInfo\" version=\"001\" xmlns=\"http://schemas.datastream.net/MP_functions/MP3520_001\">
            <ContactInfo checkupdatecount=\"chec1\" recordid=\"1\" isrecordrevoked=\"false\" xmlns=\"http://schemas.datastream.net/MP_entities/ContactInfo_001\">
                <CONTACTINFOID xmlns=\"http://schemas.datastream.net/MP_fields\">
                    <CONTACTINFOCODE></CONTACTINFOCODE>
                    <ORGANIZATIONID entity=\"User\">
                        <ORGANIZATIONCODE>*</ORGANIZATIONCODE>
                        <DESCRIPTION></DESCRIPTION>
                    </ORGANIZATIONID>
                </CONTACTINFOID>
                <EMPLOYEE xmlns=\"http://schemas.datastream.net/MP_fields\">
                    <PERSONCODE></PERSONCODE>
                    <DESCRIPTION></DESCRIPTION>
                </EMPLOYEE>
                <FIRSTNAME xmlns=\"http://schemas.datastream.net/MP_fields\">$nome</FIRSTNAME>
                <MIDDLENAME xmlns=\"http://schemas.datastream.net/MP_fields\"></MIDDLENAME>
                <LASTNAME xmlns=\"http://schemas.datastream.net/MP_fields\">$sobrenome</LASTNAME>
                <ALIAS xmlns=\"http://schemas.datastream.net/MP_fields\"></ALIAS>
                <STREETADDRESS1 xmlns=\"http://schemas.datastream.net/MP_fields\"></STREETADDRESS1>
                <STREETADDRESS2 xmlns=\"http://schemas.datastream.net/MP_fields\"></STREETADDRESS2>
                <CITY xmlns=\"http://schemas.datastream.net/MP_fields\"></CITY>
                <STATE xmlns=\"http://schemas.datastream.net/MP_fields\"></STATE>
                <ZIP xmlns=\"http://schemas.datastream.net/MP_fields\"></ZIP>
                <PRIMARYPHONE xmlns=\"http://schemas.datastream.net/MP_fields\">$telefone</PRIMARYPHONE>
                <SECONDARYPHONE xmlns=\"http://schemas.datastream.net/MP_fields\"></SECONDARYPHONE>
                <TERTIARYPHONE xmlns=\"http://schemas.datastream.net/MP_fields\"></TERTIARYPHONE>
                <PRIMARYFAX xmlns=\"http://schemas.datastream.net/MP_fields\"></PRIMARYFAX>
                <SECONDARYFAX xmlns=\"http://schemas.datastream.net/MP_fields\"></SECONDARYFAX>
                <PRIMARYEMAIL xmlns=\"http://schemas.datastream.net/MP_fields\">$email</PRIMARYEMAIL>
                <SECONDARYEMAIL xmlns=\"http://schemas.datastream.net/MP_fields\"></SECONDARYEMAIL>
                <NOTES xmlns=\"http://schemas.datastream.net/MP_fields\"></NOTES>
                <COMPANYNAME xmlns=\"http://schemas.datastream.net/MP_fields\"></COMPANYNAME>
                <EMAILFAX xmlns=\"http://schemas.datastream.net/MP_fields\"></EMAILFAX>
                <EXTERNALCONTACTID xmlns=\"http://schemas.datastream.net/MP_fields\">$email</EXTERNALCONTACTID>
                <LANGUAGEID xmlns=\"http://schemas.datastream.net/MP_fields\">
                    <LANGUAGECODE>PT</LANGUAGECODE>
                    <DESCRIPTION>PORTUGUÊS</DESCRIPTION>
                </LANGUAGEID>
            </ContactInfo>
        </MP3520_AddContactInfo_001>
    </Body>";
    $xmlRequest = "<Envelope xmlns=\"http://schemas.xmlsoap.org/soap/envelope/\" xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\">
$header
$xmlBody
</Envelope>";
    $xmlRequest = mb_convert_encoding($xmlRequest, 'UTF-8', 'auto');
    $soapAction = 'http://schemas.datastream.net/MP_functions/MP3520_001/MP3520_AddContactInfo_001';
    $ch = curl_init($soapUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $xmlRequest);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: text/xml; charset=utf-8',
        'SOAPAction: ' . $soapAction,
        'Content-Length: ' . strlen($xmlRequest),
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 20);
    $response = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);
    if ($err || !$response) {
        return [
            'status' => 'error',
            'message' => 'Erro de conexão ao tentar registrar. Tente novamente mais tarde.',
            'debug_request' => $xmlRequest,
            'debug_response' => $response,
            'debug_curl' => $err
        ];
    }
    // Verificação de sucesso baseada em múltiplos idiomas
    $successPatterns = [
        'Contact Information was successfully saved',
        'Informações de contato foi salvo com êxito',
        'Contact information saved successfully',
        'Información de contacto guardada exitosamente',
        'Contact information was saved',
        'Informações de contato salvas',
        'Contact information saved',
        'successfully saved',
        'salvo com êxito',
        'guardado exitosamente',
        'saved successfully'
    ];
    
    foreach ($successPatterns as $pattern) {
        if (stripos($response, $pattern) !== false) {
            return [
                'status' => 'success',
                'message' => 'Registro concluído com sucesso',
                'debug_request' => $xmlRequest,
                'debug_response' => $response,
                'debug_curl' => $err
            ];
        }
    }
    
    // Verificação de duplicidade baseada em múltiplos idiomas
    $duplicatePatterns = [
        'already exists',
        'duplicate',
        'já existe',
        'duplicado',
        'ya existe',
        'duplicado',
        'existing record',
        'registro existente',
        'registro duplicado'
    ];
    
    foreach ($duplicatePatterns as $pattern) {
        if (stripos($response, $pattern) !== false) {
            return [
                'status' => 'success',
                'message' => 'Registro já existente',
                'debug_request' => $xmlRequest,
                'debug_response' => $response,
                'debug_curl' => $err
            ];
        }
    }
    // Processamento XML mais robusto
    libxml_use_internal_errors(true);
    $xml = simplexml_load_string($response);
    if ($xml === false) {
        return [
            'status' => 'error',
            'message' => 'Erro ao processar resposta do servidor',
            'debug_request' => $xmlRequest,
            'debug_response' => $response,
            'debug_curl' => $err
        ];
    }
    // Verifica namespaces e busca a mensagem de sucesso
    $namespaces = $xml->getNamespaces(true);
    $soapNs = isset($namespaces['soapenv']) ? $namespaces['soapenv'] : 'http://schemas.xmlsoap.org/soap/envelope/';
    $body = $xml->children($soapNs)->Body;
    // Busca direta pela mensagem de sucesso
    foreach ($body->children() as $child) {
        if (stripos($child->getName(), 'InformationAlert') !== false) {
            foreach ($child->children() as $infoChild) {
                if (stripos($infoChild->getName(), 'Message') !== false) {
                    $msg = (string)$infoChild;
                    // Verifica se a mensagem contém indicadores de sucesso em múltiplos idiomas
                    $successIndicators = ['saved', 'salvo', 'guardado', 'success', 'sucesso', 'éxito', 'successfully'];
                    $hasSuccessIndicator = false;
                    
                    foreach ($successIndicators as $indicator) {
                        if (stripos($msg, $indicator) !== false) {
                            $hasSuccessIndicator = true;
                            break;
                        }
                    }
                    
                    if ($hasSuccessIndicator) {
                        return [
                            'status' => 'success',
                            'message' => 'Registro concluído com sucesso',
                            'debug_request' => $xmlRequest,
                            'debug_response' => $response,
                            'debug_curl' => $err
                        ];
                    }
                }
            }
        }
    }
    // Verificação adicional: se há um CONTACTINFOCODE na resposta, significa sucesso
    if (strpos($response, '<CONTACTINFOCODE>') !== false && strpos($response, '</CONTACTINFOCODE>') !== false) {
        // Extrai o código do contato
        preg_match('/<CONTACTINFOCODE>(.*?)<\/CONTACTINFOCODE>/', $response, $matches);
        $contactCode = $matches[1] ?? '';
        
        return [
            'status' => 'success',
            'message' => 'Registro concluído com sucesso' . ($contactCode ? " (Código: $contactCode)" : ''),
            'debug_request' => $xmlRequest,
            'debug_response' => $response,
            'debug_curl' => $err
        ];
    }
    
    // Verificação por códigos de informação (InfoCode) que indicam sucesso
    if (strpos($response, '<InfoCode>') !== false) {
        preg_match('/<InfoCode>(\d+)<\/InfoCode>/', $response, $matches);
        $infoCode = $matches[1] ?? '';
        
        // Códigos que geralmente indicam sucesso (pode variar por sistema)
        $successCodes = ['11', '1', '0', '200', '100'];
        if (in_array($infoCode, $successCodes)) {
            return [
                'status' => 'success',
                'message' => 'Registro concluído com sucesso',
                'debug_request' => $xmlRequest,
                'debug_response' => $response,
                'debug_curl' => $err
            ];
        }
    }
    
    // Verificação por ausência de erros críticos
    $errorPatterns = [
        'error',
        'erro',
        'failed',
        'falhou',
        'exception',
        'excepción',
        'invalid',
        'inválido',
        'not found',
        'não encontrado',
        'no encontrado'
    ];
    
    $hasError = false;
    foreach ($errorPatterns as $pattern) {
        if (stripos($response, $pattern) !== false) {
            $hasError = true;
            break;
        }
    }
    
    // Se não há erros e a resposta contém estrutura XML válida, provavelmente foi sucesso
    if (!$hasError && strpos($response, '<?xml') !== false && strpos($response, '<soapenv:Envelope') !== false) {
        return [
            'status' => 'success',
            'message' => 'Registro concluído com sucesso',
            'debug_request' => $xmlRequest,
            'debug_response' => $response,
            'debug_curl' => $err
        ];
    }
    
    // Se chegou até aqui sem encontrar sucesso, trata como erro
    return [
        'status' => 'error',
        'message' => 'Erro desconhecido ao registrar. Verifique os dados ou contate o suporte.',
        'debug_request' => $xmlRequest,
        'debug_response' => $response,
        'debug_curl' => $err
    ];
} 