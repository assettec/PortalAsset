<?php
// test-api.php - Teste simples da API
header('Content-Type: text/plain; charset=utf-8');

echo "=== TESTE API EQUIPAMENTOS ===\n\n";

// Testar busca por 101-P01
$url = 'http://localhost/PORTAL-APP/api/get-equipments?q=101-P01&source=wuscnd';
echo "URL: $url\n\n";

$context = stream_context_create([
    'http' => [
        'method' => 'GET',
        'header' => 'Content-Type: application/json'
    ]
]);

$response = file_get_contents($url, false, $context);

if ($response === false) {
    echo "ERRO: Falha ao fazer requisição\n";
} else {
    echo "RESPOSTA:\n";
    echo $response . "\n";
    
    // Tentar parsear JSON
    $data = json_decode($response, true);
    if ($data && isset($data['equipments'])) {
        echo "\n=== EQUIPAMENTOS ENCONTRADOS ===\n";
        echo "Total: " . count($data['equipments']) . "\n";
        
        foreach ($data['equipments'] as $i => $eq) {
            $code = $eq['equipment_no'] ?? 'N/A';
            $desc = $eq['description'] ?? 'N/A';
            echo ($i + 1) . ". $code - $desc\n";
        }
    }
}
?> 