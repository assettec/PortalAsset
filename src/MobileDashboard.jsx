import React, { useState, useEffect } from 'react';
import { Html5Qrcode, Html5QrcodeScanType } from 'html5-qrcode';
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
  const [equipments, setEquipments] = useState([]);
  const [equipmentsLoading, setEquipmentsLoading] = useState(false);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [showEquipmentDropdown, setShowEquipmentDropdown] = useState(false);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [groupedEquipments, setGroupedEquipments] = useState({});
  const [equipmentSearchTerm, setEquipmentSearchTerm] = useState('');
  const [selectedEquipmentForFilter, setSelectedEquipmentForFilter] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [scanner, setScanner] = useState(null);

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

      // Pré-carregar equipamentos em background para experiência instantânea
      if (equipments.length === 0 && !equipmentsLoading) {
        fetchEquipments().catch(err => console.warn('Pré-carga de equipamentos falhou:', err));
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

  const fetchEquipments = async () => {
    setEquipmentsLoading(true);
    try {
      console.log('=== BUSCANDO EQUIPAMENTOS DA WUSTRC ===');
      
      const response = await fetch('/api/get-equipments', {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        }
      });
      
      console.log('Response status equipamentos:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const result = await response.json();
      console.log('Resultado busca equipamentos:', result);
      
      if (result.success && result.equipments) {
        setEquipments(result.equipments);
        console.log(`${result.equipments.length} equipamentos carregados`);
        console.log('Primeiro equipamento:', result.equipments[0]);
      } else {
        console.error('Erro ao buscar equipamentos:', result.error);
        setEquipments([]);
      }
    } catch (err) {
      console.error('Erro ao buscar equipamentos:', err);
      setEquipments([]);
    } finally {
      setEquipmentsLoading(false);
    }
  };

  const handleEquipmentChange = (e) => {
    const value = e.target.value;
    setNovaSolicitacaoForm({ ...novaSolicitacaoForm, equipamento: value });
    
    // Filtrar equipamentos baseado no input (normalizado, parcial, combinado)
    if (value.length > 0) {
      const term = normalizeText(value);
      const filtered = equipments.filter(eq => {
        const code = normalizeText(eq.equipment_no);
        const desc = normalizeText(eq.description);
        const combined = normalizeText(buildCombinedLabel(eq));
        return (
          code.includes(term) ||
          desc.includes(term) ||
          combined.includes(term)
        );
      }).slice(0, 10);
      
      setFilteredEquipments(filtered);
      setShowEquipmentDropdown(true);
    } else {
      setFilteredEquipments([]);
      setShowEquipmentDropdown(false);
      // Se usuário limpou o campo, removemos filtro anterior do modal
      const isEmpty = value.trim().length === 0;
      if (isEmpty) {
        setSelectedEquipmentForFilter(null);
        setEquipmentSearchTerm('');
      }
    }
  };

  const selectEquipment = (equipment) => {
    const equipmentText = buildCombinedLabel(equipment);
    setNovaSolicitacaoForm({ ...novaSolicitacaoForm, equipamento: equipmentText });
    setShowEquipmentDropdown(false);
    setFilteredEquipments([]);
  };

  const filterEquipmentsBySearch = (equipmentsList, searchTerm, selectedEquipment = null) => {
    // Se há equipamento selecionado, filtrar por ele primeiro
    if (selectedEquipment) {
      // Determinar qual equipamento pai usar
      const targetParent = selectedEquipment.parent_equipment || selectedEquipment.equipment_no;
      
      // Filtrar equipamentos que pertencem ao mesmo grupo
      const relatedEquipments = equipmentsList.filter(eq => 
        eq.parent_equipment === targetParent || 
        eq.equipment_no === targetParent ||
        (eq.parent_equipment === selectedEquipment.equipment_no) ||
        (selectedEquipment.parent_equipment && eq.parent_equipment === selectedEquipment.parent_equipment)
      );
      
      // Se não há termo de busca, retornar apenas os relacionados
      if (!searchTerm) return relatedEquipments;
      
      // Se há termo de busca, filtrar dentro dos relacionados (normalizado)
      const term = normalizeText(searchTerm);
      return relatedEquipments.filter(equipment => {
        const code = normalizeText(equipment.equipment_no);
        const desc = normalizeText(equipment.description);
        const parentCode = normalizeText(equipment.parent_equipment);
        const parentDesc = normalizeText(equipment.parent_description);
        const combined = normalizeText(buildCombinedLabel(equipment));
        const parentOrg = normalizeText(equipment.parent_org || equipment.child_org || 'CNPEM');
        const parentCombined = normalizeText(`${equipment.parent_equipment || ''}-${equipment.parent_description || ''}(${equipment.parent_org || equipment.child_org || 'CNPEM'})`);
        return (
          code.includes(term) ||
          desc.includes(term) ||
          parentCode.includes(term) ||
          parentDesc.includes(term) ||
          combined.includes(term) ||
          parentCombined.includes(term) ||
          (parentOrg && parentOrg.includes(term))
        );
      });
    }
    
    // Se não há equipamento selecionado, usar busca normal
    if (!searchTerm) return equipmentsList;
    
    const term = normalizeText(searchTerm);
    const filtered = [];
    
    equipmentsList.forEach(equipment => {
      const code = normalizeText(equipment.equipment_no);
      const desc = normalizeText(equipment.description);
      const parentCode = normalizeText(equipment.parent_equipment);
      const parentDesc = normalizeText(equipment.parent_description);
      const combined = normalizeText(buildCombinedLabel(equipment));
      const parentOrg = normalizeText(equipment.parent_org || equipment.child_org || 'CNPEM');
      const parentCombined = normalizeText(`${equipment.parent_equipment || ''}-${equipment.parent_description || ''}(${equipment.parent_org || equipment.child_org || 'CNPEM'})`);

      // Verificar se o equipamento atual corresponde à busca (inclui string combinada)
      const matchesEquipment = (
        code.includes(term) ||
        desc.includes(term) ||
        parentCode.includes(term) ||
        parentDesc.includes(term) ||
        combined.includes(term) ||
        parentCombined.includes(term) ||
        (parentOrg && parentOrg.includes(term))
      );
      
      if (matchesEquipment) {
        filtered.push(equipment);
        
        // Se um filho corresponde, incluir também todos os outros filhos do mesmo pai
        const relatedChildren = equipmentsList.filter(eq => 
          eq.parent_equipment === equipment.parent_equipment && 
          !filtered.some(f => f.equipment_no === eq.equipment_no)
        );
        filtered.push(...relatedChildren);
      }
    });
    
    return filtered;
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

  const openEquipmentModal = async () => {
    // Se o campo de equipamento está vazio, zerar filtros/busca do modal
    const currentValue = (novaSolicitacaoForm.equipamento || '').trim();
    if (currentValue.length === 0) {
      setSelectedEquipmentForFilter(null);
      setEquipmentSearchTerm('');
    }

    if (equipments.length === 0) {
      try { await fetchEquipments(); } catch (e) { console.warn('Falha ao carregar equipamentos', e); }
    }

    const grouped = groupEquipmentsByParent(equipments, equipmentSearchTerm, selectedEquipmentForFilter);
    setGroupedEquipments(grouped);
    setShowEquipmentModal(true);
  };

  const closeEquipmentModal = () => {
    setShowEquipmentModal(false);
    setEquipmentSearchTerm(''); // Reset da busca
    setShowCamera(false); // Fechar câmera se estiver aberta
    if (scanner) {
      scanner.clear();
    }
  };

  const startCamera = () => {
    // Criar um overlay de câmera em tela cheia
    const cameraOverlay = document.createElement('div');
    cameraOverlay.id = 'camera-overlay';
    cameraOverlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: #000;
      z-index: 10000;
    `;

    const cameraContainer = document.createElement('div');
    cameraContainer.id = 'qr-reader-fullscreen';
    cameraContainer.style.cssText = `
      width: 100%;
      height: 100%;
    `;

    const closeButton = document.createElement('button');
    closeButton.innerHTML = '✕';
    closeButton.style.cssText = `
      background: rgba(239, 68, 68, 0.9);
      border: none;
      border-radius: 50%;
      color: white;
      width: 36px;
      height: 36px;
      font-size: 16px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    `;

    // Header preto com título e botão fechar
    const header = document.createElement('div');
    header.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 60px;
      background: rgba(0, 0, 0, 0.9);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      z-index: 10001;
    `;
    const title = document.createElement('div');
    title.textContent = 'Escanear QRCode';
    title.style.cssText = `
      color: #fff;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 0.3px;
    `;
    header.appendChild(title);
    header.appendChild(closeButton);

    cameraOverlay.appendChild(header);
    cameraOverlay.appendChild(cameraContainer);
    
    // Fechar câmera
    const closeCamera = () => {
      if (scanner) {
        scanner.clear();
      }
      const overlay = document.getElementById('camera-overlay');
      if (overlay) {
        document.body.removeChild(overlay);
      }
      setShowCamera(false);
      setScanner(null);
    };

    closeButton.onclick = closeCamera;

    // Primeiro solicita permissão para câmera via getUserMedia para garantir prompt nativo
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
      .then(stream => {
        // Captura o deviceId concedido pelo usuário (mais confiável em Android/iOS)
        let deviceIdFromPermission = null;
        try {
          const videoTrack = stream.getVideoTracks()[0];
          deviceIdFromPermission = videoTrack?.getSettings()?.deviceId || null;
        } catch {}
        // Interrompe imediatamente o stream de teste; foi apenas para garantir o prompt do navegador
        stream.getTracks().forEach(track => track.stop());

        // Inicializar leitor Html5Qrcode em tela cheia (sem UI extra)
        // Somente agora insere o overlay para evitar tela preta antes do prompt
        document.body.appendChild(cameraOverlay);
        (async () => {
          try {
            const html5Qrcode = new Html5Qrcode("qr-reader-fullscreen");

            // Usa o deviceId concedido; se não houver, tenta detectar lista e escolher traseira
            let deviceIdToUse = deviceIdFromPermission;
            if (!deviceIdToUse) {
              try {
                const cameras = await Html5Qrcode.getCameras();
                if (!cameras || cameras.length === 0) {
                  throw new Error('Nenhuma câmera encontrada');
                }
                const backCamera = cameras.find(c => /back|trás|rear|environment/i.test(c.label)) || cameras[cameras.length - 1];
                deviceIdToUse = backCamera.id;
              } catch (camErr) {
                console.warn('Falha ao listar câmeras, tentando por facingMode:', camErr);
              }
            }

            if (deviceIdToUse) {
              await html5Qrcode.start(
                deviceIdToUse,
                { fps: 10, qrbox: { width: 300, height: 300 }, aspectRatio: 1.0 },
                decodedText => {
                  console.log('QR Code detectado:', decodedText);
                  html5Qrcode.stop().then(() => {
                    html5Qrcode.clear();
                    closeCamera();
                    handleQRCodeScanned(decodedText);
                  });
                },
                errorMessage => {
                  console.log('Erro no scanner:', errorMessage);
                }
              );
            } else {
              // Fallback por facingMode (pode abrir a frontal em alguns devices)
              await html5Qrcode.start(
                { facingMode: { ideal: "environment" } },
                { fps: 10, qrbox: { width: 300, height: 300 }, aspectRatio: 1.0 },
                decodedText => {
                  console.log('QR Code detectado:', decodedText);
                  html5Qrcode.stop().then(() => {
                    html5Qrcode.clear();
                    closeCamera();
                    handleQRCodeScanned(decodedText);
                  });
                },
                errorMessage => {
                  console.log('Erro no scanner:', errorMessage);
                }
              );
            }

            setScanner(html5Qrcode);
            setShowCamera(true);
          } catch (error) {
            console.error('Erro ao iniciar Html5Qrcode:', error?.name, error?.message, error);
            let msg = 'Erro ao acessar a câmera. Verifique as permissões.';
            if (error?.name === 'NotAllowedError') msg = 'Permissão negada para câmera. Ative a permissão nas configurações do navegador.';
            if (error?.name === 'NotFoundError') msg = 'Nenhuma câmera foi encontrada no dispositivo.';
            if (error?.name === 'NotReadableError') msg = 'A câmera está em uso por outro aplicativo. Feche-o e tente novamente.';
            if (error?.name === 'OverconstrainedError') msg = 'A câmera selecionada não suporta essas configurações. Tentando outro modo.';
            alert(msg);
            closeCamera();
          }
        })();
      })
      .catch(err => {
        console.error('Permissão de câmera negada ou indisponível:', err);
        alert('Permissão de câmera negada. Ative as permissões para usar o leitor de QR Code.');
        closeCamera();
      });
  };

  const stopCamera = () => {
    setShowCamera(false);
    if (scanner) {
      scanner.clear();
      setScanner(null);
    }
    // Remover overlay se existir
    const overlay = document.getElementById('camera-overlay');
    if (overlay) {
      document.body.removeChild(overlay);
    }
  };

  const handleQRCodeScanned = (qrCodeText) => {
    // Limpar espaços
    const cleanCode = qrCodeText.trim();
    console.log('QR Code escaneado:', cleanCode);
    
    const normInput = normalizeText(cleanCode);
    const normInputAlnum = normalizeAlnum(cleanCode);

    // 1) Preferir match EXATO do próprio equipamento (código-descrição-(org))
    const exactDirect = equipments.find(eq => normalizeText(buildCombinedLabel(eq)) === normInput);
    if (exactDirect) {
      selectEquipmentFromModal(exactDirect);
      setEquipmentSearchTerm(buildCombinedLabel(exactDirect));
      return;
    }

    // 2) Preferir match EXATO do código do próprio equipamento
    const exactCode = equipments.find(eq => {
      const normCode = normalizeText(eq.equipment_no);
      const normCodeAln = normalizeAlnum(eq.equipment_no);
      return normCode === normInput || normCodeAln === normInputAlnum;
    });
    if (exactCode) {
      selectEquipmentFromModal(exactCode);
      setEquipmentSearchTerm(buildCombinedLabel(exactCode));
      return;
    }

    // 3) Match EXATO com o texto combinado do PAI → selecionar o PAI
    const parentExactSource = equipments.find(eq => normalizeText(`${eq.parent_equipment || ''}-${eq.parent_description || ''}(${eq.parent_org || eq.child_org || 'CNPEM'})`) === normInput);
    if (parentExactSource) {
      const parentEquipment = {
        equipment_no: parentExactSource.parent_equipment,
        description: parentExactSource.parent_description || '',
        child_org: parentExactSource.parent_org || parentExactSource.child_org || 'CNPEM'
      };
      selectEquipmentFromModal(parentEquipment);
      setEquipmentSearchTerm(cleanCode);
      return;
    }

    // 4) Fallback: busca parcial; se bater no PAI pelo texto combinado, priorizar PAI
    const parentPartialSource = equipments.find(eq => normalizeText(`${eq.parent_equipment || ''}-${eq.parent_description || ''}(${eq.parent_org || eq.child_org || 'CNPEM'})`).includes(normInput));
    if (parentPartialSource) {
      const parentEquipment = {
        equipment_no: parentPartialSource.parent_equipment,
        description: parentPartialSource.parent_description || '',
        child_org: parentPartialSource.parent_org || parentPartialSource.child_org || 'CNPEM'
      };
      selectEquipmentFromModal(parentEquipment);
      setEquipmentSearchTerm(cleanCode);
      return;
    }

    // 5) Por fim, tentar parcial no próprio equipamento
    const foundEquipment = equipments.find(eq => {
      const normCombined = normalizeText(buildCombinedLabel(eq));
      const normDesc = normalizeText(eq.description);
      const normCode = normalizeText(eq.equipment_no);
      return (
        normCombined.includes(normInput) ||
        normDesc.includes(normInput) ||
        normCode.includes(normInput)
      );
    });

    if (foundEquipment) {
      selectEquipmentFromModal(foundEquipment);
      setEquipmentSearchTerm(cleanCode);
    } else {
      console.log('Equipamento não encontrado para:', cleanCode);
      // Se não encontrar, mostrar no campo de busca para o usuário refinar
      setEquipmentSearchTerm(cleanCode);
      alert(`Equipamento \"${cleanCode}\" não encontrado. Verifique se o QR code está correto.`);
    }
  };

  const selectEquipmentFromModal = (equipment) => {
    const equipmentText = buildCombinedLabel(equipment);
    setNovaSolicitacaoForm({ ...novaSolicitacaoForm, equipamento: equipmentText });
    setSelectedEquipmentForFilter(equipment); // Salvar para futuras aberturas do modal
    setShowEquipmentModal(false);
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
      if (scanner) {
        scanner.clear();
      }
    };
  }, [scanner]);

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
        alert('Preencha todos os campos obrigatórios.');
        setFormLoading(false);
        return;
      }
    }
    
    try {
      const payload = {
        equipamento: novaSolicitacaoForm.equipamento,
        departamento: novaSolicitacaoForm.departamento,
        detalhes: novaSolicitacaoForm.detalhes,
        continuarTrabalho: novaSolicitacaoForm.continuarTrabalho,
        impacto: novaSolicitacaoForm.impacto,
        categoria: novaSolicitacaoForm.categoria,
        userEmail: userEmail || localStorage.getItem('userEmail') || ''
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
                      placeholder="Digite ou clique para selecionar"
                    />
                    <button
                      type="button"
                      className="equipment-select-btn"
                      onClick={openEquipmentModal}
                      disabled={equipmentsLoading}
                      aria-label="Selecionar equipamento"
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

        {/* Modal de Seleção de Equipamentos */}
        {showEquipmentModal && (
          <div className="equipment-modal-overlay">
            <div className="equipment-modal-content">
              <div className="equipment-modal-header">
                <h2>Selecionar Equipamento</h2>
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
                  placeholder="Buscar equipamento..."
                  value={equipmentSearchTerm}
                  onChange={(e) => setEquipmentSearchTerm(e.target.value)}
                />
                <button
                  type="button"
                  className="camera-btn"
                  onClick={showCamera ? stopCamera : startCamera}
                  title={showCamera ? "Parar câmera" : "Escanear QR Code"}
                >
                  {showCamera ? "📷" : "📷"}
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
                    Ver Todos
                  </button>
                )}
              </div>
              
              <div className="equipment-modal-body">
                {equipmentsLoading ? (
                  <div className="loading-message">Carregando equipamentos...</div>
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