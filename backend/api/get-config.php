<?php
/**
 * Endpoint para fornecer configurações em formato JSON
 * Permite que o frontend acesse as configurações centralizadas
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Carregar configurações
require_once __DIR__ . '/config.php';

try {
    $config = getConfig();
    
    // Remover senha por segurança
    unset($config['credentials']['password']);
    
    echo json_encode($config, JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'error' => 'Erro ao carregar configurações',
        'message' => $e->getMessage()
    ]);
}
?> 