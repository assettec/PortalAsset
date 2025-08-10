<?php
// test-debug.php - Debug da busca de equipamentos
header('Content-Type: text/plain; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once 'backend/api/config.php';
require_once 'backend/api/wustrcDataFetcher.php';
require_once 'backend/api/wuscndDataFetcher.php';

// Aceitar parâmetros via linha de comando ou GET
$query = '';
$source = 'both';

if (php_sapi_name() === 'cli') {
    // Linha de comando
    if (isset($argv[1])) {
        $query = $argv[1];
    }
    if (isset($argv[2])) {
        $source = $argv[2];
    }
} else {
    // Web
    $query = $_GET['q'] ?? '';
    $source = $_GET['source'] ?? 'both';
}

echo "=== DEBUG BUSCA EQUIPAMENTOS ===\n";
echo "Query: '$query'\n";
echo "Source: '$source'\n\n";

// Testar WUSTRC
echo "=== TESTANDO WUSTRC ===\n";
$wustrc = fetchWustrcData();
echo "WUSTRC Success: " . ($wustrc['success'] ? 'true' : 'false') . "\n";
echo "WUSTRC Total: " . count($wustrc['equipments'] ?? []) . "\n";
if ($wustrc['success'] && !empty($wustrc['equipments'])) {
    echo "WUSTRC Primeiro: " . json_encode($wustrc['equipments'][0]) . "\n";
}

// Testar WUSCND
echo "\n=== TESTANDO WUSCND ===\n";
$wuscnd = fetchWuscndData();
echo "WUSCND Success: " . ($wuscnd['success'] ? 'true' : 'false') . "\n";
echo "WUSCND Total: " . count($wuscnd['equipments'] ?? []) . "\n";
if ($wuscnd['success'] && !empty($wuscnd['equipments'])) {
    echo "WUSCND Primeiro: " . json_encode($wuscnd['equipments'][0]) . "\n";
}

// Testar busca combinada
echo "\n=== TESTANDO BUSCA COMBINADA ===\n";
$allEquipments = [];

if ($wustrc['success']) {
    $allEquipments = array_merge($allEquipments, $wustrc['equipments'] ?? []);
}
if ($wuscnd['success']) {
    $allEquipments = array_merge($allEquipments, $wuscnd['equipments'] ?? []);
}

echo "Total combinado: " . count($allEquipments) . "\n";

// Função de busca
$filter = function(array $list) use ($query) {
    if ($query === '') return $list;
    $q = mb_strtolower($query, 'UTF-8');
    $normalize = function($s){
        $s = is_string($s) ? $s : json_encode($s);
        $s = iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$s);
        return strtolower($s);
    };
    $out = [];
    foreach ($list as $e) {
        $org = $e['child_org'] ?? ($e['parent_org'] ?? 'CNPEM');
        $code = $normalize($e['equipment_no'] ?? '');
        $desc = $normalize($e['description'] ?? '');
        $parent = $normalize(($e['parent_equipment'] ?? '') . '-' . ($e['parent_description'] ?? ''));
        $combined = $normalize(($e['equipment_no'] ?? '') . '-' . ($e['description'] ?? '') . '(' . $org . ')');
        $parentCombined = $normalize(($e['parent_equipment'] ?? '') . '-' . ($e['parent_description'] ?? '') . '(' . $org . ')');
        $nq = $normalize($q);
        
        echo "  Testando: code='$code', desc='$desc', combined='$combined'\n";
        echo "  Query: '$nq'\n";
        
        if ($code !== '' && (strpos($code, $nq) === 0 || $code === $nq)) { 
            echo "  -> MATCH por código\n";
            $out[] = $e; 
            continue; 
        }
        if ($desc !== '' && strpos($desc, $nq) !== false) { 
            echo "  -> MATCH por descrição\n";
            $out[] = $e; 
            continue; 
        }
        if ($parent !== '' && strpos($parent, $nq) !== false) { 
            echo "  -> MATCH por pai\n";
            $out[] = $e; 
            continue; 
        }
        if ($combined !== '' && strpos($combined, $nq) !== false) { 
            echo "  -> MATCH por label combinado\n";
            $out[] = $e; 
            continue; 
        }
        if ($parentCombined !== '' && strpos($parentCombined, $nq) !== false) { 
            echo "  -> MATCH por label combinado do pai\n";
            $out[] = $e; 
            continue; 
        }
        echo "  -> SEM MATCH\n";
    }
    return $out;
};

if ($query !== '') {
    echo "\n=== APLICANDO FILTRO ===\n";
    $filtered = $filter($allEquipments);
    echo "Resultados filtrados: " . count($filtered) . "\n";
    
    foreach ($filtered as $i => $eq) {
        echo "  " . ($i+1) . ". " . ($eq['equipment_no'] ?? 'N/A') . " - " . ($eq['description'] ?? 'N/A') . " (" . ($eq['child_org'] ?? $eq['parent_org'] ?? 'CNPEM') . ")\n";
    }
}

echo "\n=== FIM DEBUG ===\n";
?> 