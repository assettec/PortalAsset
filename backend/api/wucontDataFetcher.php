<?php
// Carregar configurações centralizadas
require_once __DIR__ . '/config.php';

// Constantes específicas do WUCONT
const GRID_NAME = 'WUCONT';
const USER_FUNCTION_NAME = 'WUCONT';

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