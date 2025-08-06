<?php
/**
 * Config Manager - Gerencia configurações do sistema
 * Lê o arquivo config.xml e fornece acesso às configurações
 */

class ConfigManager {
    private $config = null;
    private $configFile = __DIR__ . '/config.xml';
    
    public function __construct() {
        $this->loadConfig();
    }
    
    /**
     * Carrega o arquivo de configuração XML
     */
    private function loadConfig() {
        if (!file_exists($this->configFile)) {
            throw new Exception('Arquivo de configuração não encontrado: ' . $this->configFile);
        }
        
        $xmlContent = file_get_contents($this->configFile);
        $this->config = simplexml_load_string($xmlContent);
        
        if ($this->config === false) {
            throw new Exception('Erro ao carregar arquivo de configuração XML');
        }
    }
    
    /**
     * Obtém uma configuração específica
     */
    public function get($path) {
        $keys = explode('.', $path);
        $current = $this->config;
        
        foreach ($keys as $key) {
            if (isset($current->$key)) {
                $current = $current->$key;
            } else {
                return null;
            }
        }
        
        return (string) $current;
    }
    
    /**
     * Obtém credenciais de acesso
     */
    public function getCredentials() {
        return [
            'username' => $this->get('credentials.username'),
            'password' => $this->get('credentials.password')
        ];
    }
    
    /**
     * Obtém configurações do tenant
     */
    public function getTenant() {
        return [
            'id' => $this->get('tenant.id'),
            'organization' => $this->get('tenant.organization')
        ];
    }
    
    /**
     * Obtém configurações do servidor
     */
    public function getServer() {
        return [
            'server' => $this->get('core.server'),
            'port' => $this->get('core.ports.https')
        ];
    }
    
    /**
     * Obtém endpoints da API
     */
    public function getEndpoints() {
        return [
            'wucont' => $this->get('api.endpoints.wucont'),
            'wusrvr' => $this->get('api.endpoints.wusrvr'),
            'register' => $this->get('api.endpoints.register')
        ];
    }
    
    /**
     * Obtém URL completa do servidor
     */
    public function getServerUrl() {
        $server = $this->getServer();
        return 'https://' . $server['server'] . ':' . $server['port'];
    }
    
    /**
     * Obtém todas as configurações como array
     */
    public function getAll() {
        return [
            'credentials' => $this->getCredentials(),
            'tenant' => $this->getTenant(),
            'server' => $this->getServer(),
            'endpoints' => $this->getEndpoints(),
            'serverUrl' => $this->getServerUrl()
        ];
    }
}

// Função helper para facilitar o uso
function getConfig($path = null) {
    static $configManager = null;
    
    if ($configManager === null) {
        $configManager = new ConfigManager();
    }
    
    if ($path === null) {
        return $configManager->getAll();
    }
    
    return $configManager->get($path);
}

// Função helper para obter credenciais
function getCredentials() {
    return getConfig()['credentials'];
}

// Função helper para obter tenant
function getTenant() {
    return getConfig()['tenant'];
}

// Função helper para obter servidor
function getServer() {
    return getConfig()['server'];
}

// Função helper para obter endpoints
function getEndpoints() {
    return getConfig()['endpoints'];
}

// Função helper para obter URL do servidor
function getServerUrl() {
    return getConfig()['serverUrl'];
}
?> 