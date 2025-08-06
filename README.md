# 🚀 Portal Asset - Sistema de Manutenção

Sistema completo de portal para serviços de manutenção, desenvolvido com React, PHP e integração SOAP com sistemas Infor.

## 📋 Índice

- [Funcionalidades](#-funcionalidades)
- [Tecnologias](#-tecnologias)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Instalação](#-instalação)
- [Configuração](#-configuração)
- [Uso](#-uso)
- [API Endpoints](#-api-endpoints)
- [Responsividade](#-responsividade)
- [Contribuição](#-contribuição)

## ✨ Funcionalidades

### 🔐 Sistema de Autenticação
- **Login por email** com verificação na base WUCONT
- **Registro de novos usuários** na base de dados
- **Redirecionamento automático** para SSO (desktop) ou dashboard mobile
- **Detecção automática** de dispositivo (mobile/desktop)

### 📱 Dashboard Mobile
- **Interface responsiva** otimizada para dispositivos móveis
- **Estatísticas em tempo real** das solicitações
- **Filtros por status** (Abertas, Fechadas, Canceladas, etc.)
- **Modal de detalhes** com informações completas
- **Navegação intuitiva** entre Dashboard e Solicitações

### 🔧 Integração SOAP
- **Conexão com Infor EAM** via SOAP
- **Busca de dados WUSRVR** (solicitações de serviço)
- **Verificação WUCONT** (contatos/usuários)
- **Registro de novos usuários** na base

### ⚙️ Configuração Centralizada
- **Arquivo config.xml** para todas as configurações
- **Credenciais centralizadas** e seguras
- **Fácil manutenção** pelo cliente

## 🛠️ Tecnologias

### Frontend
- **React 18** - Framework principal
- **Vite** - Build tool e dev server
- **CSS3** - Estilização responsiva
- **PWA** - Progressive Web App

### Backend
- **PHP 8+** - Linguagem backend
- **SOAP** - Integração com Infor EAM
- **cURL** - Requisições HTTP
- **XML** - Processamento de dados

### Infraestrutura
- **XAMPP** - Servidor local
- **Apache** - Web server
- **Git** - Controle de versão

## 📁 Estrutura do Projeto

```
PORTAL-APP/
├── src/                          # Código fonte React
│   ├── App.jsx                   # Componente principal
│   ├── MobileDashboard.jsx       # Dashboard mobile
│   ├── App.css                   # Estilos principais
│   └── MobileDashboard.css       # Estilos mobile
├── backend/api/                  # Backend PHP
│   ├── server.php                # Roteador principal
│   ├── config.php                # Gerenciador de configurações
│   ├── config.xml                # Configurações centralizadas
│   ├── wucontChecker.php         # Verificação de email
│   ├── wusrvrDataFetcher.php     # Busca dados WUSRVR
│   ├── processRegistration.php   # Registro de usuários
│   └── get-config.php            # Endpoint de configurações
├── public/                       # Arquivos públicos
├── dist/                         # Build de produção
├── .htaccess                     # Configuração Apache
└── package.json                  # Dependências Node.js
```

## 🚀 Instalação

### Pré-requisitos
- **XAMPP** instalado e configurado
- **Node.js** 16+ instalado
- **Git** instalado

### Passos

1. **Clone o repositório**
   ```bash
   git clone https://github.com/assettec/PortalAsset.git
   cd PortalAsset
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Configure o XAMPP**
   - Copie o projeto para `C:\xampp\htdocs\`
   - Inicie Apache no XAMPP Control Panel

4. **Configure as credenciais**
   - Edite `backend/api/config.xml`
   - Atualize username, password, tenant e servidor

## ⚙️ Configuração

### Arquivo config.xml
```xml
<config>
    <core>
        <server>us1.eam.hxgnsmartcloud.com</server>
        <ports>
            <https>443</https>
        </ports>
    </core>
    
    <credentials>
        <username>SEU_USUARIO</username>
        <password>SUA_SENHA</password>
    </credentials>
    
    <tenant>
        <id>SEU_TENANT_ID</id>
        <organization>*</organization>
    </tenant>
</config>
```

### Variáveis importantes
- **server**: Host do servidor Infor EAM
- **username/password**: Credenciais de acesso
- **tenant**: ID do tenant no sistema Infor

## 📖 Uso

### Desenvolvimento
```bash
npm run dev          # Inicia servidor de desenvolvimento
npm run build        # Gera build de produção
npm run preview      # Visualiza build de produção
```

### Produção
1. Execute `npm run build`
2. Copie os arquivos para o servidor web
3. Configure o Apache com mod_rewrite habilitado

## 🔌 API Endpoints

### Autenticação
- `POST /api/check-email` - Verifica se email existe
- `POST /api/register-user` - Registra novo usuário

### Dados
- `POST /api/get-wusrvr-data` - Busca dados WUSRVR
- `GET /backend/api/get-config.php` - Retorna configurações

### Exemplo de uso
```javascript
// Verificar email
const response = await fetch('/api/check-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'usuario@email.com' })
});
```

## 📱 Responsividade

O sistema é **100% responsivo** e otimizado para:

- 📱 **Mobile pequeno** (320px - 480px)
- 📱 **Mobile médio** (481px - 768px)
- 📱 **Tablet** (769px - 1024px)
- 💻 **Desktop** (1025px+)

### Características
- **CSS Grid** responsivo
- **Flexbox** para layouts
- **Clamp()** para valores fluidos
- **Media queries** específicas
- **Viewport units** (vw, vh)

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## 👥 Equipe

- **AssetTec** - Desenvolvimento e manutenção

## 📞 Suporte

Para suporte técnico ou dúvidas, entre em contato com a equipe AssetTec.

---

**Portal Asset** - Sistema completo de manutenção para sua empresa! 🚀
