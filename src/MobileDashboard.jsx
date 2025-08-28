import React, { useState, useEffect, useRef, useContext } from 'react';
import { Html5Qrcode, Html5QrcodeScanType } from 'html5-qrcode';
import './MobileDashboard.css';
import { I18nContext } from './i18n.jsx';

function MobileDashboard() {
  const { t, lang, setLang } = useContext(I18nContext);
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
  const [equipments, setEquipments] = useState([]);
  const [equipmentsLoading, setEquipmentsLoading] = useState(false);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [showEquipmentDropdown, setShowEquipmentDropdown] = useState(false);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [groupedEquipments, setGroupedEquipments] = useState({});
  const [equipmentSearchTerm, setEquipmentSearchTerm] = useState('');
  const [selectedEquipmentForFilter, setSelectedEquipmentForFilter] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const scannerRef = useRef(null);
  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [showDepartmentModal, setShowDepartmentModal] = useState(false);
  const [departmentSearchTerm, setDepartmentSearchTerm] = useState('');
  const [wudsrvOptions, setWudsrvOptions] = useState({});
  // Impacto (WUDSRV - udfchar04)
  const [showImpactModal, setShowImpactModal] = useState(false);
  const [impactSearchTerm, setImpactSearchTerm] = useState('');
  const [isLight, setIsLight] = useState(() => {
    // Carregar tema do localStorage ou usar light como padrão
    try {
      const savedTheme = localStorage.getItem('portal-theme');
      return savedTheme === 'dark' ? false : true; // Light mode como padrão
    } catch {
      return true; // Light mode como padrão
    }
  });
  const [showDrawer, setShowDrawer] = useState(false);
  const toggleDrawer = () => setShowDrawer(v => !v);
  const toggleTheme = () => {
    setIsLight(v => {
      const newTheme = !v;
      // Salvar tema no localStorage
      try {
        localStorage.setItem('portal-theme', newTheme ? 'light' : 'dark');
      } catch (error) {
        console.warn('Não foi possível salvar o tema no localStorage:', error);
      }
      return newTheme;
    });
  };

  useEffect(() => {
    try { document.body.classList.toggle('theme-light', isLight); } catch {}
  }, [isLight]);

  // Carregar equipamentos populares quando o usuário estiver disponível
  useEffect(() => {
    const loadPopularEquipmentsOnUserAvailable = async () => {
      // Verificar se temos email do usuário (após login)
      if (userEmail && userEmail.trim() !== '' && equipments.length === 0) {
        console.log('👤 Usuário disponível, carregando equipamentos populares em background...');
        
        try {
          // Carregar WUSTRC populares
          const responseWustrc = await fetch('/api/get-equipments?popular=true', {
            method: 'GET',
            headers: { 
              'Content-Type': 'application/json',
              'Cache-Control': 'no-cache'
            }
          });
          
          if (responseWustrc.ok) {
            const resultWustrc = await responseWustrc.json();
            console.log('✅ Equipamentos populares WUSTRC carregados em background:', resultWustrc.equipments?.length || 0);
            
            // Carregar WUSCND populares
            const responseWuscnd = await fetch('/api/get-equipments?source=wuscnd&popular=true', {
              method: 'GET',
              headers: { 
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache'
              }
            });
            
            if (responseWuscnd.ok) {
              const resultWuscnd = await responseWuscnd.json();
              console.log('✅ Equipamentos populares WUSCND carregados em background:', resultWuscnd.equipments?.length || 0);
              
              // Mesclar os resultados
              let allPopularEquipments = [];
              
              if (resultWustrc.success && Array.isArray(resultWustrc.equipments)) {
                allPopularEquipments = [...resultWustrc.equipments];
              }
              
              if (resultWuscnd.success && Array.isArray(resultWuscnd.equipments)) {
                // Mesclar evitando duplicatas
                const orgOf = (e) => e.child_org || e.parent_org || 'CNPEM';
                const keyOf = (e) => `${String(e.equipment_no||'').toUpperCase()}|${String(orgOf(e)).toUpperCase()}`;
                
                const existingMap = new Map(allPopularEquipments.map(e => [keyOf(e), e]));
                
                for (const e of resultWuscnd.equipments) {
                  const k = keyOf(e);
                  if (!existingMap.has(k)) {
                    existingMap.set(k, e);
                  }
                }
                
                allPopularEquipments = Array.from(existingMap.values());
              }
              
              setEquipments(allPopularEquipments);
              console.log(`✅ Total de equipamentos populares carregados em background: ${allPopularEquipments.length}`);
              
              // Processar e agrupar (sem mostrar no modal ainda)
              const grouped = groupEquipmentsByParent(allPopularEquipments, '', null);
              setGroupedEquipments(grouped);
              console.log('✅ Equipamentos populares processados e prontos para uso instantâneo!');
              
            } else {
              console.warn('❌ Falha ao carregar WUSCND populares em background');
            }
          } else {
            console.warn('❌ Falha ao carregar WUSTRC populares em background');
          }
        } catch (error) {
          console.error('❌ Erro ao carregar equipamentos populares em background:', error);
        }
      }
    };

    loadPopularEquipmentsOnUserAvailable();
  }, [userEmail, equipments.length]);

  const openImpactModal = () => {
    setImpactSearchTerm('');
    setShowImpactModal(true);
  };
  const closeImpactModal = () => {
    setShowImpactModal(false);
    setImpactSearchTerm('');
  };
  const selectImpactFromModal = (option) => {
    const label = `${option.code} - ${option.text}`;
    setNovaSolicitacaoForm(prev => ({ ...prev, impacto: label }));
    setShowImpactModal(false);
  };

  // Flag para ignorar fechamento do modal de equipamento logo após fechar a câmera (evita ghost click)
  const ignoreNextEquipmentModalCloseRef = useRef(false);

  // Helpers: normalização e label combinado (código - descrição (org))
  const normalizeText = (value) => {
    if (value === null || value === undefined) return '';
    return value
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  };

  const normalizeAlnum = (value) => {
    return normalizeText(value).replace(/[^a-z0-9]/g, '');
  };

  const buildCombinedLabel = (equipment) => {
    const code = equipment.equipment_no || '';
    const desc = equipment.description || '';
    const org = equipment.child_org || 'CNPEM';
    return `${code}-${desc}(${org})`;
  };

  const buildDepartmentLabel = (department) => {
    const code = department.department_code || '';
    const desc = department.department_desc || '';
    return `${code} - ${desc}`;
  };

  const extractCodeFromLabel = (label) => {
    if (!label) return '';
    const str = String(label);
    const idx = str.indexOf(' - ');
    return idx > -1 ? str.slice(0, idx) : str;
  };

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

      // Pré-carregar departamentos em background para experiência instantânea
      if (departments.length === 0 && !departmentsLoading) {
        fetchDepartments().catch(err => console.warn('Pré-carga de departamentos falhou:', err));
      }
    } else {
      setError('E-mail do usuário não encontrado');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Carregar WUDSRV em segundo plano
    const loadWudsrv = async () => {
      try {
        const res = await fetch('/api/get-wudsrv-options', { cache: 'no-store' });
        const data = await res.json();
        if (data && data.success) {
          setWudsrvOptions(data.lists || {});
        }
      } catch (e) {
        console.warn('Falha ao carregar WUDSRV:', e);
      }
    };
    loadWudsrv();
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

  const fetchEquipments = async (searchTerm = '') => {
    // Se não há termo de busca, não fazer nada
    if (!searchTerm || searchTerm.trim().length === 0) {
      console.log('🔍 Nenhum termo de busca fornecido - não fazendo API call');
      return;
    }
    
    // Se o termo de busca é muito curto, não fazer API call
    if (searchTerm.trim().length < 2) {
      console.log('🔍 Termo de busca muito curto (< 2 caracteres) - não fazendo API call');
      return;
    }
    
    setEquipmentsLoading(true);
    try {
      console.log('=== BUSCANDO EQUIPAMENTOS COM TERMO:', searchTerm, '===');
      
      // Buscar da WUSTRC primeiro com termo de busca
      const responseWustrc = await fetch(`/api/get-equipments?q=${encodeURIComponent(searchTerm.trim())}`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        }
      });
      
      if (!responseWustrc.ok) {
        throw new Error(`HTTP WUSTRC ${responseWustrc.status}`);
      }
      
      const resultWustrc = await responseWustrc.json();
      console.log('Resultado WUSTRC:', resultWustrc);
      
      // Buscar da WUSCND também com termo de busca
      const responseWuscnd = await fetch(`/api/get-equipments?source=wuscnd&q=${encodeURIComponent(searchTerm.trim())}`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        }
      });
      
      if (!responseWuscnd.ok) {
        throw new Error(`HTTP WUSCND ${responseWuscnd.status}`);
      }
      
      const resultWuscnd = await responseWuscnd.json();
      console.log('Resultado WUSCND:', resultWuscnd);
      
      // Combinar e mesclar os resultados
      let allEquipments = [];
      
      if (resultWustrc.success && Array.isArray(resultWustrc.equipments)) {
        allEquipments = [...resultWustrc.equipments];
        console.log(`${resultWustrc.equipments.length} equipamentos da WUSTRC`);
      }
      
      if (resultWuscnd.success && Array.isArray(resultWuscnd.equipments)) {
        console.log(`${resultWuscnd.equipments.length} equipamentos da WUSCND`);
        
        // Mesclar evitando duplicatas
        const orgOf = (e) => e.child_org || e.parent_org || 'CNPEM';
        const keyOf = (e) => `${String(e.equipment_no||'').toUpperCase()}|${String(orgOf(e)).toUpperCase()}`;
        
        const existingMap = new Map(allEquipments.map(e => [keyOf(e), e]));
        
        for (const e of resultWuscnd.equipments) {
          const k = keyOf(e);
          if (!existingMap.has(k)) {
            existingMap.set(k, e);
          } else {
            // Mesclar dados se já existir
            const base = existingMap.get(k);
            for (const kk in e) {
              if ((base[kk] === undefined || base[kk] === '' || base[kk] === null) && e[kk] !== '' && e[kk] !== null) {
                base[kk] = e[kk];
              }
            }
            existingMap.set(k, base);
          }
        }
        
        allEquipments = Array.from(existingMap.values());
      }
      
      setEquipments(allEquipments);
      console.log(`Total de equipamentos carregados: ${allEquipments.length}`);
      if (allEquipments.length > 0) {
        console.log('Primeiro equipamento:', allEquipments[0]);
      }
      
    } catch (err) {
      console.error('Erro na busca de equipamentos:', err);
      setEquipments([]);
    } finally {
      setEquipmentsLoading(false);
    }
  };

  const fetchDepartments = async () => {
    setDepartmentsLoading(true);
    try {
      console.log('=== BUSCANDO DEPARTAMENTOS DA WUDEPT ===');
      
      const response = await fetch('/api/get-departments', {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        }
      });
      
      console.log('Response status departamentos:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const result = await response.json();
      console.log('Resultado busca departamentos:', result);
      
      if (result.success && result.departments) {
        setDepartments(result.departments);
        console.log(`${result.departments.length} departamentos carregados`);
        console.log('Primeiro departamento:', result.departments[0]);
      } else {
        console.error('Erro ao buscar departamentos:', result.error);
        setDepartments([]);
      }
    } catch (err) {
      console.error('Erro na busca de departamentos:', err);
      setDepartments([]);
    } finally {
      setDepartmentsLoading(false);
    }
  };

  const handleEquipmentChange = (e) => {
    const { name, value } = e.target;
    setNovaSolicitacaoForm(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Se o campo foi limpo, resetar filtros
    if (name === 'equipamento' && !value) {
      setSelectedEquipmentForFilter(null);
      setEquipmentSearchTerm('');
      setFilteredEquipments([]);
      setShowEquipmentDropdown(false);
      return;
    }
    
    // Filtrar equipamentos baseado no input
    if (name === 'equipamento' && value) {
      const filtered = filterEquipmentsBySearch(equipments, value);
      setFilteredEquipments(filtered);
      setShowEquipmentDropdown(filtered.length > 0);
    }
  };

  const handleDepartmentChange = (e) => {
    const { name, value } = e.target;
    setNovaSolicitacaoForm(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Filtrar departamentos baseado no input
    if (name === 'departamento' && value) {
      const filtered = filterDepartmentsBySearch(departments, value);
      setFilteredDepartments(filtered);
      setShowDepartmentDropdown(filtered.length > 0);
    } else if (name === 'departamento' && !value) {
      setFilteredDepartments([]);
      setShowDepartmentDropdown(false);
    }
  };

  const selectEquipment = (equipment) => {
    const equipmentText = buildCombinedLabel(equipment);
    setNovaSolicitacaoForm({ ...novaSolicitacaoForm, equipamento: equipmentText });
    setShowEquipmentDropdown(false);
    setFilteredEquipments([]);
  };

  const filterEquipmentsBySearch = (equipmentsList, searchTerm, selectedEquipment = null) => {
    const term = (searchTerm || '').toLowerCase().trim();

    const matches = (equipment) => {
      const childCode = (equipment.equipment_no || '').toLowerCase();
      const parentCode = (equipment.parent_equipment || '').toLowerCase();
      const desc = normalizeText(equipment.description || '');
      
      // PRIORIDADE 1: Busca exata por código (mais específica)
      if (childCode === term || parentCode === term) {
        return true;
      }
      
      // PRIORIDADE 2: Busca que começa com o código (precisa)
      if (childCode.startsWith(term) || parentCode.startsWith(term)) {
        return true;
      }
      
      // PRIORIDADE 3: Busca por código parcial (se o termo for curto, deve ser mais preciso)
      if (term.length <= 5 && (childCode.includes(term) || parentCode.includes(term))) {
        return true;
      }
      
      // PRIORIDADE 4: Busca por descrição (apenas se o termo for longo o suficiente)
      if (term.length >= 3 && desc.includes(term)) {
        return true;
      }
      
      return false;
    };

    if (selectedEquipment) {
      const targetParent = selectedEquipment.parent_equipment || selectedEquipment.equipment_no;
      const relatedEquipments = equipmentsList.filter(eq => 
        eq.parent_equipment === targetParent || 
        eq.equipment_no === targetParent ||
        (eq.parent_equipment === selectedEquipment.equipment_no) ||
        (selectedEquipment.parent_equipment && eq.parent_equipment === selectedEquipment.parent_equipment)
      );
      if (!term) return relatedEquipments;
      return relatedEquipments.filter(matches);
    }

    if (!term) return equipmentsList;

    // Busca otimizada e abrangente
    return equipmentsList.filter(matches);
  };

  const filterDepartmentsBySearch = (departmentsList, searchTerm) => {
    if (!searchTerm) return departmentsList;
    const term = normalizeText(searchTerm);
    return departmentsList.filter(department => {
      const code = normalizeText(department.department_code || '');
      const desc = normalizeText(department.department_desc || '');
      const unit = normalizeText(department.unit_code || '');
      const combined = normalizeText(buildDepartmentLabel(department));
      
      // Primeiro tenta encontrar por código ou descrição
      if (code.includes(term) || desc.includes(term) || combined.includes(term)) {
        return true;
      }
      
      // Se não encontrou por código/descrição, tenta por unit_code
      if (unit.includes(term)) {
        return true;
      }
      
      return false;
    });
  };

  const groupEquipmentsByParent = (equipmentsList, searchTerm = '', selectedEquipment = null) => {
    // Primeiro filtrar se houver termo de busca ou equipamento selecionado
    const filteredEquipments = filterEquipmentsBySearch(equipmentsList, searchTerm, selectedEquipment);
    
    const grouped = {};
    
    filteredEquipments.forEach(equipment => {
      const parentKey = equipment.parent_equipment || 'Sem Agrupamento';
      const parentDesc = equipment.parent_description || '';
      
      if (!grouped[parentKey]) {
        grouped[parentKey] = {
          parent_equipment: parentKey,
          parent_description: parentDesc,
          children: []
        };
      }
      
      grouped[parentKey].children.push(equipment);
    });
    
    // Ordenar filhos por sequência dentro de cada grupo
    Object.keys(grouped).forEach(parentKey => {
      grouped[parentKey].children.sort((a, b) => {
        return (parseInt(a.sequence) || 0) - (parseInt(b.sequence) || 0);
      });
    });
    
    return grouped;
  };

  // Monitorar mudanças no campo de busca para fazer busca automática
  useEffect(() => {
    if (showEquipmentModal && equipmentSearchTerm.trim().length >= 2) {
      console.log('🔍 Termo de busca mudou para:', equipmentSearchTerm, '- fazendo busca automática...');
      // Debounce para evitar muitas chamadas
      const timeoutId = setTimeout(() => {
        fetchEquipments(equipmentSearchTerm);
      }, 300); // 300ms de delay
      
      return () => clearTimeout(timeoutId);
    } else if (showEquipmentModal && equipmentSearchTerm.trim().length === 0) {
      // Se o campo está vazio, limpar equipamentos
      console.log('🔍 Campo de busca limpo - limpando equipamentos');
      setEquipments([]);
      setGroupedEquipments({});
    }
  }, [equipmentSearchTerm, showEquipmentModal]);

  // Monitorar mudanças no estado do modal para debug
  useEffect(() => {
    console.log('🔍 showEquipmentModal mudou para:', showEquipmentModal);
    if (showEquipmentModal) {
      console.log('🎯 Modal deve estar visível agora!');
    }
  }, [showEquipmentModal]);

  const openEquipmentModal = async () => {
    console.log('🔍 openEquipmentModal chamada!');
    console.log('Estado atual:', { 
      showEquipmentModal, 
      equipmentsLength: equipments.length, 
      equipmentsLoading: false
    });
    
    // Se o campo de equipamento está vazio, zerar filtros/busca do modal
    const currentValue = (novaSolicitacaoForm.equipamento || '').trim();
    if (currentValue.length === 0) {
      setSelectedEquipmentForFilter(null);
      setEquipmentSearchTerm('');
    }

    // 1. ABRIR MODAL IMEDIATAMENTE para resposta instantânea
    console.log('🚀 Abrindo modal imediatamente...');
    setShowEquipmentModal(true);
    
    // 2. Se já temos equipamentos pré-carregados, usar imediatamente
    if (equipments.length > 0) {
      console.log('✅ Usando equipamentos já pré-carregados:', equipments.length);
      
      // Processar imediatamente os equipamentos existentes
      setEquipmentsLoading(true);
      setTimeout(() => {
        try {
          const grouped = groupEquipmentsByParent(equipments, equipmentSearchTerm, selectedEquipmentForFilter);
          setGroupedEquipments(grouped);
          console.log('✅ Equipamentos pré-carregados processados e agrupados!');
        } catch (error) {
          console.error('❌ Erro ao processar equipamentos pré-carregados:', error);
        } finally {
          setEquipmentsLoading(false);
        }
      }, 0);
      
      return; // Sair da função - equipamentos já estão prontos!
    }
    
    // 3. Se não temos equipamentos pré-carregados, carregar agora (fallback)
    console.log('📊 Nenhum equipamento pré-carregado, carregando agora...');
    setEquipmentsLoading(true);
    
    try {
      // Carregar equipamentos populares (100 de cada grid)
      const responseWustrc = await fetch('/api/get-equipments?popular=true', {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        }
      });
      
      if (responseWustrc.ok) {
        const resultWustrc = await responseWustrc.json();
        console.log('✅ Equipamentos populares WUSTRC carregados:', resultWustrc.equipments?.length || 0);
        
        // Carregar WUSCND também
        const responseWuscnd = await fetch('/api/get-equipments?source=wuscnd&popular=true', {
          method: 'GET',
          headers: { 
            'Content-Type': 'application/json',
            'Cache-Control': 'no-cache'
          }
        });
        
        if (responseWuscnd.ok) {
          const resultWuscnd = await responseWuscnd.json();
          console.log('✅ Equipamentos populares WUSCND carregados:', resultWuscnd.equipments?.length || 0);
          
          // Mesclar os resultados
          let allPopularEquipments = [];
          
          if (resultWustrc.success && Array.isArray(resultWustrc.equipments)) {
            allPopularEquipments = [...resultWustrc.equipments];
          }
          
          if (resultWuscnd.success && Array.isArray(resultWuscnd.equipments)) {
            // Mesclar evitando duplicatas
            const orgOf = (e) => e.child_org || e.parent_org || 'CNPEM';
            const keyOf = (e) => `${String(e.equipment_no||'').toUpperCase()}|${String(orgOf(e)).toUpperCase()}`;
            
            const existingMap = new Map(allPopularEquipments.map(e => [keyOf(e), e]));
            
            for (const e of resultWuscnd.equipments) {
              const k = keyOf(e);
              if (!existingMap.has(k)) {
                existingMap.set(k, e);
              }
            }
            
            allPopularEquipments = Array.from(existingMap.values());
          }
          
          setEquipments(allPopularEquipments);
          console.log(`✅ Total de equipamentos populares carregados: ${allPopularEquipments.length}`);
          
          // Processar e agrupar
          const grouped = groupEquipmentsByParent(allPopularEquipments, equipmentSearchTerm, selectedEquipmentForFilter);
          setGroupedEquipments(grouped);
          
        } else {
          console.warn('❌ Falha ao carregar WUSCND populares');
        }
      } else {
        console.warn('❌ Falha ao carregar WUSTRC populares');
      }
    } catch (error) {
      console.error('❌ Erro ao carregar equipamentos populares:', error);
    } finally {
      setEquipmentsLoading(false);
    }
  };

  const closeEquipmentModal = () => {
    if (ignoreNextEquipmentModalCloseRef.current) {
      // Reseta o flag e ignora esse fechamento causado por ghost click
      ignoreNextEquipmentModalCloseRef.current = false;
      return;
    }
    setShowEquipmentModal(false);
    setEquipmentSearchTerm('');
    setSelectedEquipmentForFilter(null);
    setShowCamera(false);
    if (scannerRef.current) {
      scannerRef.current.clear();
      scannerRef.current = null;
    }
  };

  const openDepartmentModal = async () => {
    if (departments.length === 0) {
      await fetchDepartments();
    }
    setShowDepartmentModal(true);
  };

  const closeDepartmentModal = () => {
    setShowDepartmentModal(false);
    setDepartmentSearchTerm('');
  };

  const startCamera = () => {
    setShowCamera(true);
  };

  const stopCamera = () => {
    setShowCamera(false);
  };

  const handleQRCodeScanned = async (qrCodeText) => {
    console.log('📱 QR Code escaneado:', qrCodeText);
    
    try {
      // Fechar a câmera primeiro
      setShowCamera(false);
      
      // Mostrar loading no modal de equipamentos
      setShowEquipmentModal(true);
      setEquipmentsLoading(true);
      setEquipmentSearchTerm(qrCodeText);
      
      // Buscar especificamente por este equipamento
      console.log('🔍 Buscando equipamento específico:', qrCodeText);
      
      const response = await fetch(`/api/get-equipments?q=${encodeURIComponent(qrCodeText.trim())}`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        }
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Resultado da busca por QR:', result);
        
        if (result.success && Array.isArray(result.equipments) && result.equipments.length > 0) {
          // Equipamento encontrado!
          setEquipments(result.equipments);
          
          // Processar e agrupar
          const grouped = groupEquipmentsByParent(result.equipments, qrCodeText, selectedEquipmentForFilter);
          setGroupedEquipments(grouped);
          
          // NUNCA fechar automaticamente - sempre mostrar resultados para o usuário escolher
          console.log('📋 Equipamentos encontrados, usuário deve escolher:', result.equipments.length);
          
          // Se só tem um resultado, destacar mas não selecionar automaticamente
          if (result.equipments.length === 1) {
            console.log('🎯 Um único resultado encontrado, destacando para o usuário');
            // O usuário ainda precisa clicar para confirmar
          } else {
            console.log('📋 Múltiplos resultados encontrados, usuário deve escolher');
          }
        } else {
          // Equipamento não encontrado
          console.warn('❌ Equipamento não encontrado:', qrCodeText);
          
          // Tentar buscar com termo mais amplo (remover últimos caracteres)
          const broaderSearch = qrCodeText.slice(0, -1);
          if (broaderSearch.length >= 2) {
            console.log('🔍 Tentando busca mais ampla:', broaderSearch);
            
            const responseBroader = await fetch(`/api/get-equipments?q=${encodeURIComponent(broaderSearch)}`, {
              method: 'GET',
              headers: { 
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache'
              }
            });
            
            if (responseBroader.ok) {
              const resultBroader = await responseBroader.json();
              if (resultBroader.success && Array.isArray(resultBroader.equipments) && resultBroader.equipments.length > 0) {
                console.log('✅ Encontrado com busca mais ampla:', resultBroader.equipments.length);
                setEquipments(resultBroader.equipments);
                
                const grouped = groupEquipmentsByParent(resultBroader.equipments, broaderSearch, selectedEquipmentForFilter);
                setGroupedEquipments(grouped);
                
                // Atualizar termo de busca para mostrar o que foi encontrado
                setEquipmentSearchTerm(broaderSearch);
                
                // NUNCA fechar automaticamente - usuário deve escolher
                console.log('📋 Resultados com busca mais ampla, usuário deve escolher');
              } else {
                // Mesmo com busca mais ampla não encontrou
                console.warn('❌ Não encontrado mesmo com busca mais ampla');
                setEquipments([]);
                setGroupedEquipments({});
              }
            }
          } else {
            // Termo muito curto para busca mais ampla
            setEquipments([]);
            setGroupedEquipments({});
          }
        }
      } else {
        console.error('❌ Erro na API:', response.status);
        setEquipments([]);
        setGroupedEquipments({});
      }
    } catch (error) {
      console.error('❌ Erro ao processar QR Code:', error);
      setEquipments([]);
      setGroupedEquipments({});
    } finally {
      setEquipmentsLoading(false);
    }
  };

  const selectEquipmentFromModal = (equipment) => {
    const combinedLabel = buildCombinedLabel(equipment);
    setNovaSolicitacaoForm(prev => ({
      ...prev,
      equipamento: combinedLabel
    }));
    setShowEquipmentModal(false);
    setEquipmentSearchTerm('');
    setSelectedEquipmentForFilter(equipment);
  };

  const selectDepartment = (department) => {
    const combinedLabel = buildDepartmentLabel(department);
    setNovaSolicitacaoForm(prev => ({
      ...prev,
      departamento: combinedLabel
    }));
    setShowDepartmentDropdown(false);
    setFilteredDepartments([]);
  };

  const selectDepartmentFromModal = (department) => {
    const combinedLabel = buildDepartmentLabel(department);
    setNovaSolicitacaoForm(prev => ({
      ...prev,
      departamento: combinedLabel
    }));
    setShowDepartmentModal(false);
    setDepartmentSearchTerm('');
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
    // Abrir imediatamente e, se necessário, carregar em background
    setShowNovaSolicitacao(true);
    if (equipments.length === 0 && !equipmentsLoading) {
      fetchEquipments().catch(e => console.warn('Falha ao carregar equipamentos', e));
    }
  };

  // Atualizar agrupamento quando equipments, busca ou equipamento selecionado mudarem
  useEffect(() => {
    if (equipments.length > 0 && showEquipmentModal) {
      const grouped = groupEquipmentsByParent(equipments, equipmentSearchTerm, selectedEquipmentForFilter);
      setGroupedEquipments(grouped);
      console.log('Equipamentos agrupados:', grouped);
    }
  }, [equipments, showEquipmentModal, equipmentSearchTerm, selectedEquipmentForFilter]);

  // Limpar scanner quando componente for desmontado
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear();
      }
    };
  }, [scannerRef.current]);

  useEffect(() => {
    if (!showCamera) return;

    let isStopped = false;
    let html5QrcodeInstance = null;

    const init = async () => {
      try {
        // Tenta obter deviceId via permissão prévia
        let deviceId = null;
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
          const track = stream.getVideoTracks()[0];
          deviceId = track?.getSettings()?.deviceId || null;
          stream.getTracks().forEach(t => t.stop());
        } catch {}

        html5QrcodeInstance = new Html5Qrcode('qr-reader-react');
        const config = { fps: 10, qrbox: { width: 300, height: 300 }, aspectRatio: 1.0 };

        const onSuccess = (decodedText) => {
          if (isStopped) return;
          isStopped = true;
          html5QrcodeInstance.stop().then(() => html5QrcodeInstance.clear()).finally(() => {
            setShowCamera(false);
            handleQRCodeScanned(decodedText);
          });
        };

        if (deviceId) {
          await html5QrcodeInstance.start(deviceId, config, onSuccess);
        } else {
          await html5QrcodeInstance.start({ facingMode: { ideal: 'environment' } }, config, onSuccess);
        }
      } catch (e) {
        console.error('Erro ao iniciar câmera (React overlay):', e);
        alert(t('failedCamera'));
        setShowCamera(false);
      }
    };

    init();

    return () => {
      isStopped = true;
      if (html5QrcodeInstance) {
        try { html5QrcodeInstance.stop().then(() => html5QrcodeInstance.clear()); } catch {}
      }
    };
  }, [showCamera]);

  const closeNovaSolicitacao = () => {
    setShowNovaSolicitacao(false);
    setShowEquipmentDropdown(false);
    setFilteredEquipments([]);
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

    // Validação simples
    const required = ['equipamento','departamento','detalhes','continuarTrabalho','impacto','categoria'];
    for (const field of required) {
      if (!novaSolicitacaoForm[field] || String(novaSolicitacaoForm[field]).trim() === '') {
        alert(t('formValidationRequired'));
        setFormLoading(false);
        return;
      }
    }
    
    try {
      const payload = {
        equipamento: novaSolicitacaoForm.equipamento,
        departamento: novaSolicitacaoForm.departamento,
        detalhes: novaSolicitacaoForm.detalhes,
        continuarTrabalho: extractCodeFromLabel(novaSolicitacaoForm.continuarTrabalho),
        impacto: extractCodeFromLabel(novaSolicitacaoForm.impacto),
        categoria: extractCodeFromLabel(novaSolicitacaoForm.categoria),
        emailUsuario: userEmail || localStorage.getItem('userEmail') || '',
      };

      const response = await fetch('/api/submit-service-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.status !== 'success') {
        throw new Error(result.message || 'Falha no envio');
  }

      alert(t('requestSentSuccess'));
      closeNovaSolicitacao();
    } catch (error) {
      console.error('Erro ao enviar solicitação:', error);
      alert(t('requestSendError'));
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
        <h2>{t('error')}</h2>
        <p>{error}</p>
        <button onClick={() => window.location.href = '/'}>{t('backToLogin')}</button>
      </div>
    );
  }

  return (
    <div className="mobile-dashboard">
      {/* Header */}
      <header className="mobile-header">
        <img src="/CNPEM-logo.png" alt="CNPEM Logo" className="header-logo" />
          <div className="user-info">
          <span className="user-name">{userEmail || t('user')}</span>
          <button type="button" className="menu-btn" onClick={toggleDrawer} aria-label={t('openMenu')} />
        </div>
      </header>

      {/* Drawer lateral */}
      <div className={`side-drawer ${showDrawer ? 'open' : ''}`} onClick={(e)=>e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title">{t('menu')}</div>
          <button type="button" className="drawer-close" onClick={toggleDrawer}> </button>
        </div>
        <div className="drawer-list">
          <div className="drawer-profile">
            <div className="avatar">{(userEmail || 'U').slice(0,1).toUpperCase()}</div>
            <div className="profile-info">
              <div className="profile-name">{userEmail || t('user')}</div>
              <div className="profile-sub">{t('cnpemAccount')}</div>
            </div>
          </div>
          <div className="drawer-item" onClick={toggleTheme}>
            <div className="drawer-left">
              <span className={`drawer-icon ${isLight ? 'moon' : 'sun'}`} />
              <span className="drawer-text">{isLight ? t('themeDark') : t('themeLight')}</span>
            </div>
            <span className="drawer-status">{isLight ? t('statusOn') : t('statusOff')}</span>
          </div>
          <div className="drawer-item">
            <div className="drawer-left">
              <span className="drawer-icon globe" />
              <span className="drawer-text">{t('language')}</span>
            </div>
            <select className="drawer-select" value={lang} onChange={(e)=> setLang(e.target.value)}>
              <option value="pt">Português (PT-BR)</option>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
          <button className="drawer-item-btn drawer-logout" onClick={handleLogout}>
            <span className="drawer-left"><span className="drawer-icon logout" /><span className="drawer-text">{t('logout')}</span></span>
          </button>
        </div>
      </div>
      {showDrawer && <div className="backdrop" onClick={toggleDrawer} />}

      {/* Navigation Tabs */}
      <nav className="mobile-nav">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          {t('dashboard')}
        </button>
        <button 
          className={`nav-tab ${activeTab === 'solicitacoes' ? 'active' : ''}`}
          onClick={() => setActiveTab('solicitacoes')}
        >
          {t('requests')}
        </button>

      </nav>

      {/* Content Area */}
      <main className="mobile-content">
        {activeTab === 'dashboard' && (
          <div className="dashboard-tab">
            <h2>{t('dashboard')}</h2>
            <div className="stats-grid">
              <div className="stat-card" onClick={() => handleStatusFilter('todas')}>
                <h3>{t('total')}</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : wusrvrData.length}
                </span>
              </div>
              <div className="stat-card" onClick={() => handleStatusFilter('abertas')}>
                <h3>{t('open')}</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : getStatusCount('abertas')}
                </span>
              </div>
              <div className="stat-card" onClick={() => handleStatusFilter('fechadas')}>
                <h3>{t('closed')}</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : getStatusCount('fechadas')}
                </span>
              </div>
              <div className="stat-card" onClick={() => handleStatusFilter('canceladas')}>
                <h3>{t('cancelled')}</h3>
                <span className="stat-number">
                  {loading ? <div className="loading-dots">...</div> : getStatusCount('canceladas')}
                </span>
              </div>
              {getStatusCount('acompanhamento') > 0 && (
                <div className="stat-card" onClick={() => handleStatusFilter('acompanhamento')}>
                  <h3>{t('monitoring')}</h3>
                  <span className="stat-number">
                    {loading ? <div className="loading-dots">...</div> : getStatusCount('acompanhamento')}
                  </span>
                </div>
              )}
            </div>
            
            <div className="quick-actions">
              <h3>{t('quickActions')}</h3>
              <div className="action-buttons">
                <button className="action-btn" onClick={() => setActiveTab('solicitacoes')}>
                  {t('viewRequests')}
                </button>
                <button className="action-btn" onClick={handleNovaSolicitacao}>
                  {t('newRequest')}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'solicitacoes' && (
          <div className="solicitacoes-tab">
            <div className="solicitacoes-header">
              <h2>{t('serviceRequests')}</h2>
              {statusFilter && (
                <div className="filter-info">
                  <span className="filter-badge">
                    {t('filter')}: {statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
                  </span>
                  <button className="clear-filter-btn" onClick={clearFilter}>
                    {t('clearFilter')}
                  </button>
              </div>
              )}
              </div>
            <div className="solicitacoes-list">
              {loading ? (
                <div className="loading-solicitacoes">
                  <div className="loading-dots">{t('loadingRequests')}</div>
              </div>
              ) : getFilteredData().length > 0 ? (
                getFilteredData().map((item, index) => (
                  <div 
                    key={index} 
                    className="solicitacao-card"
                    onClick={() => handleCardClick(item)}
                  >
                    <div className="card-header">
                      <h4>{t('request')} #{item['Numero Solicitacao']}</h4>
                      <span className={`status-badge ${getStatusClass(item['Status Solicitacao'])}`}>
                        {item['Status Solicitacao']}
                      </span>
                    </div>
                    <div className="card-content">
                      <div className="card-field">
                        <label>{t('date')}:</label>
                        <span>{formatDate(item['Data Solicitacao'])}</span>
                      </div>
                      <div className="card-field">
                        <label>{t('equipment')}:</label>
                        <span>{item['Equipamento']}</span>
                      </div>
                      <div className="card-field">
                        <label>{t('equipmentDesc')}:</label>
                        <span>{item['Desc Equipamento']}</span>
                      </div>
                      <div className="card-field">
                        <label>{t('workOrder')}:</label>
                        <span>{item['Ordem de Servico']}</span>
                      </div>
                      <div className="card-field">
                        <label>{t('details')}:</label>
                        <span>{item['Detalhes Solicitacao']}</span>
                      </div>
              </div>
              </div>
                ))
              ) : (
                <div className="no-data">
                  <p>{t('noData')}</p>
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
              <h3>{t('request')} #{selectedCard['Numero Solicitacao']}</h3>
              <button className="close-btn" onClick={closeCardDetail}>&times;</button>
              </div>
            <div className="modal-body">
              <div className={`modal-field status-field ${getStatusClass(selectedCard['Status Solicitacao'])}`}>
                <label>{t('status')}:</label>
                <span>{selectedCard['Status Solicitacao']}</span>
              </div>
              <div className="modal-field">
                <label>{t('requestDate')}:</label>
                <span>{formatDate(selectedCard['Data Solicitacao'])}</span>
              </div>
              <div className="modal-field">
                <label>{t('email')}:</label>
                <span>{selectedCard['e-mail principal']}</span>
              </div>
              <div className="modal-field">
                <label>{t('equipment')}:</label>
                <span>{selectedCard['Equipamento']}</span>
              </div>
              <div className="modal-field">
                <label>{t('equipmentDesc')}:</label>
                <span>{selectedCard['Desc Equipamento']}</span>
              </div>
              <div className="modal-field">
                <label>{t('workOrder')}:</label>
                <span>{selectedCard['Ordem de Servico']}</span>
              </div>
              <div className="modal-field">
                <label>{t('evolution')}:</label>
                <span>{selectedCard['Evolucao Ordem de Servico']}</span>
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
              <h2>{t('newServiceRequest')}</h2>
              <button className="close-btn" onClick={closeNovaSolicitacao}>&times;</button>
              </div>
            
            <form onSubmit={handleSubmitNovaSolicitacao} className="nova-solicitacao-form">
              <div className="form-group">
                <label htmlFor="equipamento">{t('equipmentLabel')}</label>
                <div className="equipment-input-container">
                  <div className="equipment-input-wrapper">
                    <input
                      type="text"
                      id="equipamento"
                      name="equipamento"
                      value={novaSolicitacaoForm.equipamento}
                      onChange={handleEquipmentChange}
                      onFocus={() => {
                        if (filteredEquipments.length > 0) {
                          setShowEquipmentDropdown(true);
                        }
                      }}
                      onBlur={() => {
                        // Delay para permitir clique no dropdown
                        setTimeout(() => setShowEquipmentDropdown(false), 200);
                      }}
                      required
                      placeholder={t('typeOrClick')}
                    />
                    <button
                      type="button"
                      className="equipment-select-btn"
                      onClick={openEquipmentModal}
                      disabled={equipmentsLoading}
                      aria-label={t('selectEquipment')}
                    ></button>
              </div>

                  {showEquipmentDropdown && filteredEquipments.length > 0 && (
                    <div className="equipment-dropdown">
                      {filteredEquipments.map((equipment, index) => (
                        <div
                          key={index}
                          className="equipment-option"
                          onClick={() => selectEquipment(equipment)}
                        >
                          <div className="equipment-number">{equipment.equipment_no}</div>
                          {equipment.description && (
                            <div className="equipment-description">{equipment.description}</div>
                          )}
                          {equipment.location && (
                            <div className="equipment-location">Local: {equipment.location}</div>
                          )}
              </div>
                      ))}
              </div>
                  )}
              </div>
            </div>

              <div className="form-group">
                <label htmlFor="departamento">{t('departmentLabel')}</label>
                <div className="department-input-container">
                  <div className="department-input-wrapper">
                    <input
                      type="text"
                      id="departamento"
                      name="departamento"
                      value={novaSolicitacaoForm.departamento}
                      onChange={handleDepartmentChange}
                      onFocus={() => {
                        if (filteredDepartments.length > 0) {
                          setShowDepartmentDropdown(true);
                        }
                      }}
                      onBlur={() => {
                        // Delay para permitir clique no dropdown
                        setTimeout(() => setShowDepartmentDropdown(false), 200);
                      }}
                      required
                      placeholder={t('typeOrClick')}
                    />
                    <button
                      type="button"
                      className="department-select-btn"
                      onClick={openDepartmentModal}
                      disabled={departmentsLoading}
                      aria-label={t('selectDepartment')}
                    ></button>
          </div>

                  {showDepartmentDropdown && filteredDepartments.length > 0 && (
                    <div className="department-dropdown">
                      {filteredDepartments.map((department, index) => (
                        <div
                          key={index}
                          className="department-option"
                          onClick={() => selectDepartment(department)}
                        >
                          <div className="department-code">{department.department_code}</div>
                          {department.department_desc && (
                            <div className="department-description">{department.department_desc}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="detalhes">{t('requestDetailsLabel')}</label>
                <textarea
                  id="detalhes"
                  name="detalhes"
                  value={novaSolicitacaoForm.detalhes}
                  onChange={handleFormChange}
                  required
                  placeholder={t('requestDetailsPlaceholder')}
                  rows="4"
                />
              </div>

              <div className="form-group">
                <label htmlFor="continuarTrabalho">{t('canContinueWork')}</label>
                <select
                  id="continuarTrabalho"
                  name="continuarTrabalho"
                  value={novaSolicitacaoForm.continuarTrabalho}
                  onChange={handleFormChange}
                  required
                >
                  <option value="">{t('selectOption')}</option>
                  {(wudsrvOptions.udfchar03 || []).map((opt, idx) => (
                    <option key={`ct-${idx}`} value={opt.code}>{`${opt.code} - ${opt.text}`}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="impacto">{t('impactLabel')}</label>
                <div className="department-input-container">
                  <div className="department-input-wrapper">
                    <input
                      id="impacto"
                      name="impacto"
                      type="text"
                      readOnly
                      required
                      placeholder={t('selectImpact')}
                      value={novaSolicitacaoForm.impacto || ''}
                      onClick={openImpactModal}
                    />
                    <button type="button" className="department-select-btn" onClick={openImpactModal} title={t('selectImpact')} />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="categoria">{t('categoryLabel')}</label>
                <select
                  id="categoria"
                  name="categoria"
                  value={novaSolicitacaoForm.categoria}
                  onChange={handleFormChange}
                  required
                >
                  <option value="">{t('selectCategory')}</option>
                  {(wudsrvOptions.udfchar10 || []).map((opt, idx) => (
                    <option key={`cat-${idx}`} value={opt.code}>{`${opt.code} - ${opt.text}`}</option>
                  ))}
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={closeNovaSolicitacao}>
                  {t('cancel')}
                </button>
                <button type="submit" className="btn-primary" disabled={formLoading}>
                  {formLoading ? t('sending') : t('submit')}
                </button>
              </div>
            </form>
            </div>
          </div>
        )}

        {/* Modal de Seleção de Equipamentos */}
        {showEquipmentModal && (
          <div className="equipment-modal-overlay">
            <div className="equipment-modal-content">
              <div className="equipment-modal-header">
                <h2>{t('selectEquipmentModalTitle')}</h2>
                <button 
                  type="button" 
                  className="close-modal-btn"
                  onClick={closeEquipmentModal}
                >
                  ✕
                </button>
              </div>
              
              {/* Campo de busca */}
              <div className="equipment-search-container">
                <input
                  type="text"
                  className="equipment-search-input"
                  placeholder={t('searchEquipmentPlaceholder')}
                  value={equipmentSearchTerm}
                  onChange={(e) => setEquipmentSearchTerm(e.target.value)}
                />
                <button
                  type="button"
                  className="camera-btn"
                  onClick={showCamera ? stopCamera : startCamera}
                  title={showCamera ? t('stopCamera') : 'QR'}
                >
                  {showCamera ? '📷' : '📷'}
                </button>
                {selectedEquipmentForFilter && (
                  <button
                    type="button"
                    className="clear-filter-btn"
                    onClick={() => {
                      setSelectedEquipmentForFilter(null);
                      setEquipmentSearchTerm('');
                    }}
                  >
                    {t('seeAll')}
                  </button>
                )}
              </div>
              
              <div className="equipment-modal-body">
                {equipmentsLoading ? (
                  <div className="loading-message">{t('loadingEquipments')}</div>
                ) : (
                  <div className="equipment-groups">
                    {Object.keys(groupedEquipments).map(parentKey => {
                      const group = groupedEquipments[parentKey];
                      return (
                        <div key={parentKey} className="equipment-group">
                          <div 
                            className="equipment-group-header"
                            onClick={() => {
                              // Criar objeto do equipamento pai para seleção
                              const parentEquipment = {
                                equipment_no: group.parent_equipment,
                                description: group.parent_description || '',
                                child_org: group.children[0]?.parent_org || 'CNPEM'
                              };
                              selectEquipmentFromModal(parentEquipment);
                            }}
                            style={{ cursor: 'pointer' }}
                          >
                            <h3>
                              {group.parent_equipment}
                              {group.parent_description && `-${group.parent_description}`}
                              {group.children[0]?.parent_org && `(${group.children[0].parent_org})`}
                            </h3>
                          </div>
                          
                          <div className="equipment-children">
                            {group.children.map((equipment, index) => (
                              <div
                                key={index}
                                className="equipment-item"
                                onClick={() => selectEquipmentFromModal(equipment)}
                              >
                                <div className="equipment-main-info">
                                  {equipment.equipment_no}
                                  {equipment.description && `-${equipment.description}`}
                                  {equipment.child_org && (
                                    <span className="equipment-org">({equipment.child_org})</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
    </div>
  );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal de Seleção de Departamentos */}
        {showDepartmentModal && (
          <div className="department-modal-overlay">
            <div className="department-modal-content">
              <div className="department-modal-header">
                <h2>{t('selectDepartmentModalTitle')}</h2>
                <button 
                  type="button" 
                  className="close-modal-btn"
                  onClick={closeDepartmentModal}
                >
                  ✕
                </button>
              </div>
              
              {/* Campo de busca */}
              <div className="department-search-container">
                <input
                  type="text"
                  className="department-search-input"
                  placeholder={t('searchDepartmentPlaceholder')}
                  value={departmentSearchTerm}
                  onChange={(e) => setDepartmentSearchTerm(e.target.value)}
                />
              </div>
              
              <div className="department-modal-body">
                {departmentsLoading ? (
                  <div className="loading-message">{t('loadingDepartments')}</div>
                ) : (
                  <div className="department-list">
                    {departments
                      .filter(department => {
                        if (!departmentSearchTerm) return true;
                        const term = normalizeText(departmentSearchTerm);
                        const code = normalizeText(department.department_code || '');
                        const desc = normalizeText(department.department_desc || '');
                        const unit = normalizeText(department.unit_code || '');
                        const combined = normalizeText(buildDepartmentLabel(department));
                        
                        // Primeiro tenta encontrar por código ou descrição
                        if (code.includes(term) || desc.includes(term) || combined.includes(term)) {
                          return true;
                        }
                        
                        // Se não encontrou por código/descrição, tenta por unit_code
                        if (unit.includes(term)) {
                          return true;
                        }
                        
                        return false;
                      })
                      .map((department, index) => (
                        <div
                          key={index}
                          className="department-item"
                          onClick={() => selectDepartmentFromModal(department)}
                        >
                          <div className="department-main-info">
                            <span className="department-code">{department.department_code}</span>
                            <span className="department-description">{department.department_desc}</span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Impact modal */}
        {showImpactModal && (
          <div className="department-modal-overlay" onClick={closeImpactModal}>
            <div className="department-modal-content" onClick={(e)=>e.stopPropagation()}>
              <div className="department-modal-header">
                <h2>{t('impactLabel')}</h2>
                <button 
                  type="button" 
                  className="close-modal-btn"
                  onClick={closeImpactModal}
                >
                  ✕
                </button>
              </div>
              <div className="department-modal-body">
                <div className="department-list">
                  {(wudsrvOptions.udfchar04 || []).map((opt, idx) => (
                    <div key={`imp-${idx}`} className="impact-item" onClick={() => selectImpactFromModal(opt)}>
                      <div className="impact-main-info">
                        <span className="impact-code">{opt.code}</span>
                        <span className="impact-description">{opt.text}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Camera overlay (React) */}
        {showCamera && (
          <div id="camera-overlay">
            <div id="camera-overlay-header">
              <div style={{color:'#fff', fontSize:16, fontWeight:600}}>{t('scanQrTitle')}</div>
              <button type="button" onClick={stopCamera} style={{background:'rgba(239,68,68,0.9)', border:'none', borderRadius:'50%', color:'#fff', width:36, height:36, fontSize:16, display:'flex', alignItems:'center', justifyContent:'center'}}>✕</button>
            </div>
            <div id="qr-reader-react" style={{position:'absolute', inset:0}} />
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