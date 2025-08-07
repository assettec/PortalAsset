import React, { useState, useEffect } from 'react';
import './MobileDashboard.css';

function MobileDashboard() {
  const [userEmail, setUserEmail] = useState('');
  const [wusrvrData, setWusrvrData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedCard, setSelectedCard] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);
  const [showNovaSolicitacao, setShowNovaSolicitacao] = useState(false);
  const [novaSolicitacaoForm, setNovaSolicitacaoForm] = useState({
    equipamento: '',
    departamento: '',
    detalhes: '',
    continuarTrabalho: '',
    impacto: '',
    categoria: ''
  });
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    // Pegar o email e dados do localStorage
    const email = localStorage.getItem('userEmail');
    const savedWusrvrData = localStorage.getItem('wusrvrData');
    
    if (email) {
      setUserEmail(email);
      
      // Se já temos os dados salvos, usar eles diretamente
      if (savedWusrvrData) {
        try {
          const parsedData = JSON.parse(savedWusrvrData);
          console.log('=== DADOS CARREGADOS DO LOCALSTORAGE ===');
          console.log('Dados:', parsedData);
          setWusrvrData(parsedData);
          setLoading(false);
        } catch (parseError) {
          console.error('Erro ao parsear dados do localStorage:', parseError);
          // Se der erro no parse, buscar novamente
          fetchWusrvrData(email);
        }
      } else {
        // Se não temos dados salvos, buscar do servidor
        console.log('=== DADOS NÃO ENCONTRADOS NO LOCALSTORAGE - BUSCANDO DO SERVIDOR ===');
        fetchWusrvrData(email);
      }
    } else {
      setError('E-mail do usuário não encontrado');
      setLoading(false);
    }
  }, []);

  // RESTAURA scroll quando componente é desmontado
  useEffect(() => {
    return () => {
      document.body.classList.remove('modal-open');
      document.querySelector('.mobile-dashboard')?.classList.remove('modal-active');
    };
  }, []);

  // CONTROLA scroll baseado no estado do modal
  useEffect(() => {
    if (showNovaSolicitacao) {
      document.body.classList.add('modal-open');
      document.querySelector('.mobile-dashboard')?.classList.add('modal-active');
    } else {
      document.body.classList.remove('modal-open');
      document.querySelector('.mobile-dashboard')?.classList.remove('modal-active');
    }
  }, [showNovaSolicitacao]);

    // CONTROLA scroll quando teclado abre/fecha - SOLUÇÃO BASEADA EM RESIZE
  useEffect(() => {
    if (!showNovaSolicitacao) return;

    let originalHeight = window.innerHeight;
    let isKeyboardOpen = false;

    const handleResize = () => {
      const newHeight = window.innerHeight;
      const heightDifference = originalHeight - newHeight;

      // Consideramos teclado aberto se a altura diminuiu significativamente
      if (heightDifference > 100 && !isKeyboardOpen) {
        isKeyboardOpen = true;
        document.body.classList.add('keyboard-open');
        console.log('Teclado aberto detectado - altura diminuiu:', heightDifference);
      } 
      // Consideramos teclado fechado se a altura voltou ao normal
      else if (heightDifference < 50 && isKeyboardOpen) {
        isKeyboardOpen = false;
        document.body.classList.remove('keyboard-open');
        console.log('Teclado fechado detectado - altura restaurada');
        originalHeight = newHeight;
      }
    };

    const handleFocusIn = (e) => {
      const isInForm = e.target.closest('.nova-solicitacao-form');
      if (isInForm && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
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
      document.body.classList.remove('keyboard-open');
    };
  }, [showNovaSolicitacao]);

  const fetchWusrvrData = async (email) => {
    try {
      console.log('=== INÍCIO DA REQUISIÇÃO WUSRVR ===');
      console.log('Email:', email);
      
      // Tentar diferentes URLs para acessar o SOAP
      const possibleUrls = [
        '/api/get-wusrvr-data',
        '/backend/api/wusrvrDataFetcher.php',
        '/backend/api/server.php'
      ];
      
      let lastError = null;
      
      for (const url of possibleUrls) {
        try {
          console.log(`Tentando URL: ${url}`);
          
          const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email })
      });
      
          console.log(`Response status para ${url}:`, response.status);
          console.log(`Response ok para ${url}:`, response.ok);
          
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          
          const responseText = await response.text();
          console.log(`Response text para ${url}:`, responseText.substring(0, 200));
          
          // Tentar parsear como JSON
          let result;
          try {
            result = JSON.parse(responseText);
          } catch (parseError) {
            console.error(`Erro ao parsear JSON de ${url}:`, parseError);
            console.error('Response completa:', responseText);
            throw new Error('Resposta não é JSON válido');
          }
          
          console.log(`Resultado de ${url}:`, result);
      
          if (result.status === 'success' && result.data) {
            console.log('Dados recebidos com sucesso:', result.data);
            setWusrvrData(result.data);
            setLoading(false);
            return; // Sucesso, sair do loop
      } else {
            throw new Error(result.message || 'Resposta sem dados válidos');
      }
          
        } catch (urlError) {
          console.error(`Erro com URL ${url}:`, urlError);
          lastError = urlError;
          continue; // Tentar próxima URL
        }
      }
      
      // Se chegou aqui, nenhuma URL funcionou
      throw lastError || new Error('Nenhuma URL funcionou');
      
    } catch (err) {
      console.error('=== ERRO NA REQUISIÇÃO WUSRVR ===');
      console.error('Tipo do erro:', err.name);
      console.error('Mensagem do erro:', err.message);
      console.error('Erro completo:', err);
      
      // Determinar o tipo de erro para mostrar mensagem mais específica
      let errorMessage = 'Erro de conexão. Tente novamente.';
      
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        errorMessage = 'Erro de rede. Verifique sua conexão.';
      } else if (err.name === 'SyntaxError') {
        errorMessage = 'Erro no formato da resposta do servidor.';
      } else if (err.message.includes('HTTP')) {
        errorMessage = `Erro do servidor: ${err.message}`;
      } else if (err.message.includes('JSON')) {
        errorMessage = 'Erro no formato da resposta do servidor.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('userEmail');
    localStorage.removeItem('wusrvrData');
    window.location.href = '/';
  };

  const handleCardClick = (cardData) => {
    setSelectedCard(cardData);
  };

  const closeCardDetail = () => {
    setSelectedCard(null);
  };

  // Funções de contagem e filtro
  const getStatusCount = (status) => {
    if (!wusrvrData || wusrvrData.length === 0) return 0;
    
    const statusLower = status.toLowerCase();
    return wusrvrData.filter(item => {
      const itemStatus = item['Status Solicitacao']?.toLowerCase() || '';
      if (statusLower === 'abertas') {
        return itemStatus.includes('aberta') || itemStatus.includes('open');
      } else if (statusLower === 'fechadas') {
        return itemStatus.includes('fechada') || itemStatus.includes('closed');
      } else if (statusLower === 'execução') {
        return itemStatus.includes('execução') || itemStatus.includes('progress');
      } else if (statusLower === 'canceladas') {
        return itemStatus.includes('cancelado') || itemStatus.includes('cancelled');
      } else if (statusLower === 'acompanhamento') {
        return itemStatus.includes('acompanhamento') || itemStatus.includes('monitoring');
      }
      return false;
    }).length;
  };

  const handleStatusFilter = (status) => {
    // Se for "todas", não aplicar filtro
    if (status === 'todas') {
      setStatusFilter(null);
    } else {
      setStatusFilter(status);
    }
    setActiveTab('solicitacoes');
  };

  const clearFilter = () => {
    setStatusFilter(null);
  };

  const handleNovaSolicitacao = () => {
    setShowNovaSolicitacao(true);
  };

  const closeNovaSolicitacao = () => {
    setShowNovaSolicitacao(false);
    setNovaSolicitacaoForm({
      equipamento: '',
      departamento: '',
      detalhes: '',
      continuarTrabalho: '',
      impacto: '',
      categoria: ''
    });
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setNovaSolicitacaoForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitNovaSolicitacao = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    
    try {
      // Aqui você pode implementar a lógica para enviar a solicitação
      console.log('Nova solicitação:', novaSolicitacaoForm);
      
      // Simular envio (substitua pela sua API real)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      alert('Solicitação enviada com sucesso!');
      closeNovaSolicitacao();
    } catch (error) {
      console.error('Erro ao enviar solicitação:', error);
      alert('Erro ao enviar solicitação. Tente novamente.');
    } finally {
      setFormLoading(false);
    }
  };

  const getFilteredData = () => {
    if (!statusFilter || !wusrvrData) return wusrvrData;
    
    const statusLower = statusFilter.toLowerCase();
    return wusrvrData.filter(item => {
      const itemStatus = item['Status Solicitacao']?.toLowerCase() || '';
      if (statusLower === 'abertas') {
        return itemStatus.includes('aberta') || itemStatus.includes('open');
      } else if (statusLower === 'fechadas') {
        return itemStatus.includes('fechada') || itemStatus.includes('closed');
      } else if (statusLower === 'execução') {
        return itemStatus.includes('execução') || itemStatus.includes('progress');
      } else if (statusLower === 'canceladas') {
        return itemStatus.includes('cancelado') || itemStatus.includes('cancelled');
      } else if (statusLower === 'acompanhamento') {
        return itemStatus.includes('acompanhamento') || itemStatus.includes('monitoring');
  }
      return true;
    });
  };

  if (error) {
    return (
      <div className="mobile-error">
        <h2>Erro</h2>
        <p>{error}</p>
        <button onClick={() => window.location.href = '/'}>Voltar ao Login</button>
      </div>
    );
  }

  return (
    <div className="mobile-dashboard">
      {/* Header */}
      <header className="mobile-header">
        <img src="/CNPEM-logo.png" alt="CNPEM Logo" className="header-logo" />
          <div className="user-info">
          <span className="user-name">{userEmail || 'Usuário'}</span>
            <button onClick={handleLogout} className="logout-btn">Sair</button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="mobile-nav">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button 
          className={`nav-tab ${activeTab === 'solicitacoes' ? 'active' : ''}`}
          onClick={() => setActiveTab('solicitacoes')}
        >
          Solicitações
        </button>

      </nav>

      {/* Content Area */}
      <main className="mobile-content">
        {activeTab === 'dashboard' && (
          <div className="dashboard-tab">
            <h2>Dashboard</h2>
            <div className="stats-grid">
              <div className="stat-card" onClick={() => handleStatusFilter('todas')}>
                <h3>Total</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : wusrvrData.length}
                </span>
              </div>
              <div className="stat-card" onClick={() => handleStatusFilter('abertas')}>
                <h3>Em Aberto</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : getStatusCount('abertas')}
                </span>
              </div>
              <div className="stat-card" onClick={() => handleStatusFilter('fechadas')}>
                <h3>Fechadas</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : getStatusCount('fechadas')}
                </span>
              </div>
              <div className="stat-card" onClick={() => handleStatusFilter('canceladas')}>
                <h3>Canceladas</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : getStatusCount('canceladas')}
                </span>
              </div>
              {getStatusCount('acompanhamento') > 0 && (
                <div className="stat-card" onClick={() => handleStatusFilter('acompanhamento')}>
                  <h3>Acompanhamento</h3>
                  <span className="stat-number">
                    {loading ? <div className="loading-dots">...</div> : getStatusCount('acompanhamento')}
                  </span>
                </div>
              )}
            </div>
            
            <div className="quick-actions">
              <h3>Ações Rápidas</h3>
              <div className="action-buttons">
                <button className="action-btn" onClick={() => setActiveTab('solicitacoes')}>
                  Ver Solicitações
                </button>
                <button className="action-btn" onClick={handleNovaSolicitacao}>
                  Nova Solicitação
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'solicitacoes' && (
          <div className="solicitacoes-tab">
            <div className="solicitacoes-header">
              <h2>Solicitações de Serviço</h2>
              {statusFilter && (
                <div className="filter-info">
                  <span className="filter-badge">
                    Filtro: {statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
                  </span>
                  <button className="clear-filter-btn" onClick={clearFilter}>
                    Limpar Filtro
                  </button>
                </div>
              )}
            </div>
            <div className="solicitacoes-list">
              {loading ? (
                <div className="loading-solicitacoes">
                  <div className="loading-dots">Carregando solicitações...</div>
                </div>
              ) : getFilteredData().length > 0 ? (
                getFilteredData().map((item, index) => (
                  <div 
                    key={index} 
                    className="solicitacao-card"
                    onClick={() => handleCardClick(item)}
                  >
                    <div className="card-header">
                      <h4>Solicitação #{item['Numero Solicitacao']}</h4>
                      <span className={`status-badge ${getStatusClass(item['Status Solicitacao'])}`}>
                        {item['Status Solicitacao']}
                      </span>
                    </div>
                    <div className="card-content">
                      <div className="card-field">
                        <label>Data:</label>
                        <span>{formatDate(item['Data Solicitacao'])}</span>
                      </div>
                      <div className="card-field">
                        <label>Equipamento:</label>
                        <span>{item['Equipamento']}</span>
                      </div>
                      <div className="card-field">
                        <label>Descrição:</label>
                        <span>{item['Desc Equipamento']}</span>
                      </div>
                      <div className="card-field">
                        <label>Ordem de Serviço:</label>
                        <span>{item['Ordem de Servico']}</span>
                      </div>
                      <div className="card-field">
                        <label>Detalhes:</label>
                        <span>{item['Detalhes Solicitacao']}</span>
                      </div>
              </div>
              </div>
                ))
              ) : (
                <div className="no-data">
                  <p>Nenhuma solicitação encontrada</p>
              </div>
              )}
            </div>
          </div>
        )}


      </main>

      {/* Modal de Detalhes */}
      {selectedCard && (
        <div className="modal-overlay" onClick={closeCardDetail}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={`modal-header ${getStatusClass(selectedCard['Status Solicitacao'])}`}>
              <h3>Solicitação #{selectedCard['Numero Solicitacao']}</h3>
              <button className="close-btn" onClick={closeCardDetail}>&times;</button>
            </div>
            <div className="modal-body">
              <div className={`modal-field status-field ${getStatusClass(selectedCard['Status Solicitacao'])}`}>
                <label>Status:</label>
                <span>{selectedCard['Status Solicitacao']}</span>
              </div>
              <div className="modal-field">
                <label>Data da Solicitação:</label>
                <span>{formatDate(selectedCard['Data Solicitacao'])}</span>
              </div>
              <div className="modal-field">
                <label>E-mail:</label>
                <span>{selectedCard['e-mail principal']}</span>
              </div>
              <div className="modal-field">
                <label>Equipamento:</label>
                <span>{selectedCard['Equipamento']}</span>
              </div>
              <div className="modal-field">
                <label>Descrição do Equipamento:</label>
                <span>{selectedCard['Desc Equipamento']}</span>
              </div>
              <div className="modal-field">
                <label>Ordem de Serviço:</label>
                <span>{selectedCard['Ordem de Servico']}</span>
              </div>
              <div className="modal-field">
                <label>Evolução da Ordem:</label>
                <span>{selectedCard['Evolucao Ordem de Servico']}</span>
              </div>
              <div className="modal-field">
                <label>Detalhes da Solicitação:</label>
                <span>{selectedCard['Detalhes Solicitacao']}</span>
              </div>
              </div>
            </div>
          </div>
        )}

      {/* Tela Nova Solicitação */}
      {showNovaSolicitacao && (
        <div className="nova-solicitacao-overlay">
          <div className="nova-solicitacao-content">
            <div className="nova-solicitacao-header">
              <h2>Nova Solicitação de Serviço</h2>
              <button className="close-btn" onClick={closeNovaSolicitacao}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmitNovaSolicitacao} className="nova-solicitacao-form">
              <div className="form-group">
                <label htmlFor="equipamento">Equipamento *</label>
                <input
                  type="text"
                  id="equipamento"
                  name="equipamento"
                  value={novaSolicitacaoForm.equipamento}
                  onChange={handleFormChange}
                  required
                  placeholder="Digite o nome do equipamento"
                />
              </div>

              <div className="form-group">
                <label htmlFor="departamento">Departamento Solicitante *</label>
                <input
                  type="text"
                  id="departamento"
                  name="departamento"
                  value={novaSolicitacaoForm.departamento}
                  onChange={handleFormChange}
                  required
                  placeholder="Digite o departamento"
                />
              </div>

              <div className="form-group">
                <label htmlFor="detalhes">Detalhes da Solicitação *</label>
                <textarea
                  id="detalhes"
                  name="detalhes"
                  value={novaSolicitacaoForm.detalhes}
                  onChange={handleFormChange}
                  required
                  placeholder="Descreva detalhadamente o problema ou serviço solicitado"
                  rows="4"
                />
              </div>

              <div className="form-group">
                <label htmlFor="continuarTrabalho">É possível continuar o trabalho? *</label>
                <select
                  id="continuarTrabalho"
                  name="continuarTrabalho"
                  value={novaSolicitacaoForm.continuarTrabalho}
                  onChange={handleFormChange}
                  required
                >
                  <option value="">Selecione uma opção</option>
                  <option value="sim">Sim</option>
                  <option value="nao">Não</option>
                  <option value="parcial">Parcialmente</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="impacto">Qual é o impacto para a instituição? *</label>
                <select
                  id="impacto"
                  name="impacto"
                  value={novaSolicitacaoForm.impacto}
                  onChange={handleFormChange}
                  required
                >
                  <option value="">Selecione uma opção</option>
                  <option value="baixo">Baixo</option>
                  <option value="medio">Médio</option>
                  <option value="alto">Alto</option>
                  <option value="critico">Crítico</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="categoria">O serviço solicitado se encaixa em qual categoria? *</label>
                <select
                  id="categoria"
                  name="categoria"
                  value={novaSolicitacaoForm.categoria}
                  onChange={handleFormChange}
                  required
                >
                  <option value="">Selecione uma categoria</option>
                  <option value="manutencao">Manutenção Preventiva</option>
                  <option value="corretiva">Manutenção Corretiva</option>
                  <option value="calibracao">Calibração</option>
                  <option value="instalacao">Instalação</option>
                  <option value="reparo">Reparo</option>
                  <option value="outro">Outro</option>
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={closeNovaSolicitacao}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={formLoading}>
                  {formLoading ? 'Enviando...' : 'Enviar Solicitação'}
                </button>
              </div>
            </form>
            </div>
          </div>
        )}
    </div>
  );
}

// Funções auxiliares
function getStatusClass(status) {
  if (!status) return 'unknown';
  
  const statusLower = status.toLowerCase();
  if (statusLower.includes('aberta') || statusLower.includes('open')) return 'open';
  if (statusLower.includes('fechada') || statusLower.includes('closed')) return 'closed';
  if (statusLower.includes('execução') || statusLower.includes('progress')) return 'in-progress';
  if (statusLower.includes('cancelado') || statusLower.includes('cancelled')) return 'cancelled';
  if (statusLower.includes('aprovada') || statusLower.includes('approved')) return 'approved';
  if (statusLower.includes('acompanhamento') || statusLower.includes('monitoring')) return 'monitoring';
  
  return 'unknown';
}

function formatDate(dateString) {
  if (!dateString) return 'N/A';
  
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateString;
  }
}

export default MobileDashboard; 