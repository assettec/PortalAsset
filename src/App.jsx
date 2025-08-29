import React, { useState, useEffect } from 'react';
import './App.css';
import './Modal.css';

const LOGO_SRC = '/CNPEM-logo.png';

function App() {
  const [showRegister, setShowRegister] = useState(false);
  const [registerMsg, setRegisterMsg] = useState('');
  const [registerMsgColor, setRegisterMsgColor] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [regForm, setRegForm] = useState({ nome: '', sobrenome: '', email: '', telefone: '' });
  const [loginEmail, setLoginEmail] = useState('');

  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // CONTROLA scroll quando teclado abre/fecha na página de login - SOLUÇÃO AGRESSIVA
  useEffect(() => {
    let originalHeight = window.innerHeight;
    let isKeyboardOpen = false;

    const preventScroll = (e) => {
      if (isKeyboardOpen) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };

    const handleResize = () => {
      const newHeight = window.innerHeight;
      const heightDifference = originalHeight - newHeight;

      // Consideramos teclado aberto se a altura diminuiu significativamente
      if (heightDifference > 100 && !isKeyboardOpen) {
        isKeyboardOpen = true;
        document.body.classList.add('keyboard-open');
        console.log('Teclado aberto detectado na página de login - altura diminuiu:', heightDifference);
        
        // BLOQUEIA eventos de scroll
        document.addEventListener('touchmove', preventScroll, { passive: false });
        document.addEventListener('wheel', preventScroll, { passive: false });
        document.addEventListener('scroll', preventScroll, { passive: false });
        
        // BLOQUEIA no login-container também
        const loginContainer = document.querySelector('.login-container');
        if (loginContainer) {
          loginContainer.addEventListener('touchmove', preventScroll, { passive: false });
          loginContainer.addEventListener('wheel', preventScroll, { passive: false });
          loginContainer.addEventListener('scroll', preventScroll, { passive: false });
        }
      } 
      // Consideramos teclado fechado se a altura voltou ao normal
      else if (heightDifference < 50 && isKeyboardOpen) {
        isKeyboardOpen = false;
        document.body.classList.remove('keyboard-open');
        console.log('Teclado fechado detectado na página de login - altura restaurada');
        originalHeight = newHeight;
        
        // REMOVE eventos de scroll
        document.removeEventListener('touchmove', preventScroll);
        document.removeEventListener('wheel', preventScroll);
        document.removeEventListener('scroll', preventScroll);
        
        // REMOVE do login-container também
        const loginContainer = document.querySelector('.login-container');
        if (loginContainer) {
          loginContainer.removeEventListener('touchmove', preventScroll);
          loginContainer.removeEventListener('wheel', preventScroll);
          loginContainer.removeEventListener('scroll', preventScroll);
        }
      }
    };

    const handleFocusIn = (e) => {
      const isInLoginForm = e.target.closest('.login-container');
      if (isInLoginForm && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
        // Força scroll para o elemento
        setTimeout(() => {
          e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('focusin', handleFocusIn);
      
      // Remove eventos de scroll
      document.removeEventListener('touchmove', preventScroll);
      document.removeEventListener('wheel', preventScroll);
      document.removeEventListener('scroll', preventScroll);
      
      // Remove do login-container
      const loginContainer = document.querySelector('.login-container');
      if (loginContainer) {
        loginContainer.removeEventListener('touchmove', preventScroll);
        loginContainer.removeEventListener('wheel', preventScroll);
        loginContainer.removeEventListener('scroll', preventScroll);
      }
      
      document.body.classList.remove('keyboard-open');
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    
    console.log('=== INÍCIO DO LOGIN ===');
    console.log('Email:', loginEmail);

    // DETECÇÃO DE DISPOSITIVO
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
    const isPWA = window.matchMedia('(display-mode: standalone)').matches ||
                  window.navigator.standalone === true ||
                  document.referrer.includes('android-app://');

    console.log('=== DETECÇÃO DE DISPOSITIVO ===');
    console.log('- User Agent:', navigator.userAgent);
    console.log('- Window Width:', window.innerWidth);
    console.log('- Is Mobile:', isMobile);
    console.log('- Is PWA:', isPWA);
    console.log('- Display Mode:', window.matchMedia('(display-mode: standalone)').matches);
    console.log('- Navigator Standalone:', window.navigator.standalone);
    console.log('- Document Referrer:', document.referrer);

    if (isMobile) {
      console.log('=== VERIFICANDO EMAIL NO MOBILE ===');
      
      try {
        // Verificar se o email existe na WUCONT
        const response = await fetch('/api/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail })
      });
        
        const data = await response.json();
        console.log('Resposta da verificação:', data);
        
        if (data.status === 'success') {
          if (data.email_exists) {
            console.log('=== EMAIL ENCONTRADO - CARREGANDO DADOS DO USUÁRIO ===');
            
            // Carregar dados do WUSRVR durante o login
            try {
              console.log('=== CARREGANDO DADOS WUSRVR ===');
              
              // Tentar diferentes URLs para acessar o SOAP
              const possibleUrls = [
                '/api/get-wusrvr-data',
                '/backend/api/wusrvrDataFetcher.php',
                '/backend/api/server.php'
              ];
              
              let wusrvrData = null;
              let lastError = null;
              
              for (const url of possibleUrls) {
                try {
                  console.log(`Tentando URL: ${url}`);
                  
                  const wusrvrResponse = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: loginEmail })
                  });
                  
                  if (!wusrvrResponse.ok) {
                    throw new Error(`HTTP ${wusrvrResponse.status}: ${wusrvrResponse.statusText}`);
                  }
                  
                  const wusrvrResponseText = await wusrvrResponse.text();
                  const wusrvrResult = JSON.parse(wusrvrResponseText);
                  
                  if (wusrvrResult.status === 'success' && wusrvrResult.data) {
                    console.log('Dados WUSRVR carregados com sucesso:', wusrvrResult.data);
                    wusrvrData = wusrvrResult.data;
                    break; // Sucesso, sair do loop
                  } else {
                    throw new Error(wusrvrResult.message || 'Resposta sem dados válidos');
                  }
                  
                } catch (urlError) {
                  console.error(`Erro com URL ${url}:`, urlError);
                  lastError = urlError;
                  continue; // Tentar próxima URL
                }
              }
              
              // Salvar dados no localStorage para uso no dashboard
              if (wusrvrData) {
                localStorage.setItem('userEmail', loginEmail);
                localStorage.setItem('wusrvrData', JSON.stringify(wusrvrData));
                console.log('=== DADOS SALVOS - REDIRECIONANDO PARA MOBILE DASHBOARD ===');
                window.location.href = '/mobile-dashboard';
              } else {
                console.log('=== ERRO AO CARREGAR DADOS WUSRVR ===');
                setLoginError('Erro ao carregar dados do usuário. Tente novamente.');
                setLoginLoading(false);
              }
              
            } catch (wusrvrError) {
              console.error('Erro ao carregar dados WUSRVR:', wusrvrError);
              setLoginError('Erro ao carregar dados do usuário. Tente novamente.');
              setLoginLoading(false);
            }
            
          } else {
            console.log('=== EMAIL NÃO ENCONTRADO ===');
            setLoginError('Email não encontrado no sistema. Por favor, registre-se primeiro.');
            setLoginLoading(false);
          }
        } else {
          console.log('=== ERRO NA VERIFICAÇÃO ===');
          setLoginError('Erro ao verificar email. Tente novamente.');
          setLoginLoading(false);
        }
      } catch (error) {
        console.error('Erro na verificação:', error);
        setLoginError('Erro de conexão. Tente novamente.');
        setLoginLoading(false);
      }
    } else {
      console.log('=== REDIRECIONANDO PARA SSO (DESKTOP) ===');
      // Buscar configurações do servidor
      try {
        const configResponse = await fetch('/backend/api/get-config.php');
        if (configResponse.ok) {
          const config = await configResponse.json();
          const tenant = config.tenant.id;
          const server = config.server.server;
          const hxgnUrl = `https://${server}/web/base/portallogindisp?tenant=${tenant}`;
          console.log('SSO URL:', hxgnUrl);
          window.location.href = hxgnUrl;
      } else {
          // Fallback para configurações hardcoded
          const tenant = 'BVNPM1735306475_TST';
          const hxgnUrl = `https://us1.eam.hxgnsmartcloud.com/web/base/portallogindisp?tenant=${tenant}`;
          console.log('SSO URL (fallback):', hxgnUrl);
          window.location.href = hxgnUrl;
      }
      } catch (error) {
        console.error('Erro ao buscar configurações:', error);
        // Fallback para configurações hardcoded
        const tenant = 'BVNPM1735306475_TST';
        const hxgnUrl = `https://us1.eam.hxgnsmartcloud.com/web/base/portallogindisp?tenant=${tenant}`;
        console.log('SSO URL (fallback):', hxgnUrl);
        window.location.href = hxgnUrl;
      }
    }
  };

  const handleRegisterChange = (e) => {
    setRegForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegisterLoading(true);
    setRegisterMsg('');
    setRegisterMsgColor('');
    try {
      const resp = await fetch('/api/register-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm)
      });
      const data = await resp.json();
      setRegisterMsg(data.message || 'Usuário registrado com sucesso!');
      setRegisterMsgColor(resp.ok ? '#22c55e' : '#ef4444');
      if (resp.ok) setRegForm({ nome: '', sobrenome: '', email: '', telefone: '' });
    } catch {
      setRegisterMsg('Erro de conexão. Tente novamente.');
      setRegisterMsgColor('#ef4444');
    }
    setRegisterLoading(false);
  };

  return (
    <div className="main-bg">
      <svg className="background-mesh" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <g stroke="#fff" strokeWidth="1.2">
          <polyline points="0,900 300,800 600,900 900,800 1200,900 1500,800 1920,900" />
          <polyline points="0,700 400,600 800,700 1200,600 1600,700 1920,600" />
          <polyline points="0,500 500,400 1000,500 1500,400 1920,500" />
          <polyline points="0,300 600,200 1200,300 1920,200" />
          <polyline points="0,100 800,0 1920,100" />
          <circle cx="300" cy="800" r="8" fill="#3b82f6">
            <animate attributeName="r" values="8;12;8" dur="2.5s" repeatCount="indefinite" />
          </circle>
          <circle cx="900" cy="800" r="8" fill="#38bdf8">
            <animate attributeName="r" values="8;12;8" dur="2.2s" repeatCount="indefinite" />
          </circle>
          <circle cx="1500" cy="800" r="8" fill="#2563eb">
            <animate attributeName="r" values="8;12;8" dur="2.7s" repeatCount="indefinite" />
          </circle>
          <circle cx="400" cy="600" r="7" fill="#2563eb">
            <animate attributeName="r" values="7;11;7" dur="2.1s" repeatCount="indefinite" />
          </circle>
          <circle cx="1200" cy="600" r="7" fill="#38bdf8">
            <animate attributeName="r" values="7;11;7" dur="2.3s" repeatCount="indefinite" />
          </circle>
          <circle cx="500" cy="400" r="6" fill="#21a1ff">
            <animate attributeName="r" values="6;10;6" dur="2.4s" repeatCount="indefinite" />
          </circle>
          <circle cx="1500" cy="400" r="6" fill="#21a1ff">
            <animate attributeName="r" values="6;10;6" dur="2.6s" repeatCount="indefinite" />
          </circle>
          <circle cx="600" cy="200" r="5" fill="#38bdf8">
            <animate attributeName="r" values="5;9;5" dur="2.2s" repeatCount="indefinite" />
          </circle>
        </g>
      </svg>
      <div className="form-halo"></div>
      <div className="login-container">
        <img src={LOGO_SRC} alt="Logo AssetTec" className="logo-asset" />
        <h1>Acesse o Portal para serviços de<br />manutenção</h1>
        <form onSubmit={handleLogin} autoComplete="off">
          <div className="form-group">
            <label htmlFor="email">E-mail:</label>
            <input
              type="email"
              id="email"
              name="email"
              required
              placeholder="usuario@email.com"
              value={loginEmail}
              onChange={e => setLoginEmail(e.target.value)}
              autoComplete="username"
            />
          </div>
          <button type="submit" disabled={loginLoading}>
            {loginLoading ? 'Verificando...' : 'Entrar'}
          </button>
          {loginError && (
            <div style={{ 
              color: '#ef4444', 
              marginTop: 12, 
              textAlign: 'center', 
              fontWeight: 600,
              fontSize: '14px',
              padding: '8px 12px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.3)'
            }}>
              {loginError}
            </div>
          )}
          <button type="button" className="register-btn" onClick={() => { setShowRegister(true); setRegForm(f => ({ ...f, email: '' })); setRegisterMsg(''); }}>Criar uma conta</button>
        </form>
        <div className="info">
          <img src="/AssetLogo.png" alt="Asset Logo" className="asset-logo-small" />
        </div>
      </div>
      <div className="footer">&copy; 2025 Asset. Todos os direitos reservados.</div>
      {showRegister && (
        <div className="modal-registro" onClick={e => { if (e.target.className === 'modal-registro') setShowRegister(false); }}>
          <div className="modal-registro-content">
            <span className="modal-registro-close" onClick={() => setShowRegister(false)}>&times;</span>
            <h2>Registrar novo usuário</h2>
            <form onSubmit={handleRegister} autoComplete="off">
              <div className="form-group">
                <label htmlFor="regNome">Nome</label>
                <input type="text" id="regNome" name="nome" required autoComplete="off" value={regForm.nome} onChange={handleRegisterChange} />
              </div>
              <div className="form-group">
                <label htmlFor="regSobrenome">Sobrenome</label>
                <input type="text" id="regSobrenome" name="sobrenome" required autoComplete="off" value={regForm.sobrenome} onChange={handleRegisterChange} />
              </div>
              <div className="form-group">
                <label htmlFor="regEmail">E-mail</label>
                <input type="email" id="regEmail" name="email" required autoComplete="off" value={regForm.email} onChange={handleRegisterChange} />
              </div>
              <div className="form-group">
                <label htmlFor="regTelefone">Telefone Principal/Ramal:</label>
                <input type="tel" id="regTelefone" name="telefone" autoComplete="off" value={regForm.telefone} onChange={handleRegisterChange} />
              </div>
              <button type="submit" disabled={registerLoading}>{registerLoading ? 'Registrando...' : 'Registrar'}</button>
            </form>
            {registerMsg && <div style={{ color: registerMsgColor, marginTop: 18, textAlign: 'center', fontWeight: 600 }}>{registerMsg}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
