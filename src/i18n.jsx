import React, { createContext, useCallback, useMemo, useState } from 'react';

export const I18nContext = createContext({
  lang: 'pt',
  setLang: () => {},
  t: (key, params) => key,
});

const DICTS = {
  pt: {
    menu: 'Menu',
    themeLight: 'Modo light',
    themeDark: 'Modo dark',
    statusOn: 'Ativo',
    statusOff: 'Desligado',
    language: 'Idioma',
    logout: 'Sair',
    openMenu: 'Abrir menu',
    user: 'Usuário',
    cnpemAccount: 'Conta CNPEM',

    dashboard: 'Dashboard',
    requests: 'Solicitações',
    total: 'Total',
    open: 'Em Aberto',
    closed: 'Fechadas',
    cancelled: 'Canceladas',
    monitoring: 'Acompanhamento',

    quickActions: 'Ações Rápidas',
    viewRequests: 'Ver Solicitações',
    newRequest: 'Criar Solicitação',

    serviceRequests: 'Solicitações de Serviço',
    filter: 'Filtro',
    clearFilter: 'Limpar Filtro',
    loadingRequests: 'Carregando solicitações...',
    noData: 'Nenhuma solicitação encontrada',

    request: 'Solicitação',
    date: 'Data',
    equipment: 'Equipamento',
    equipmentDesc: 'Descrição',
    workOrder: 'Ordem de Serviço',
    details: 'Detalhes',
    status: 'Status',
    requestDate: 'Data da Solicitação',
    email: 'E-mail',
    evolution: 'Evolução da Ordem',

    newServiceRequest: 'Criar Solicitação de Serviço',
    equipmentLabel: 'Equipamento *',
    typeOrClick: 'Digite ou clique para selecionar',
    selectEquipment: 'Selecionar equipamento',
    departmentLabel: 'Departamento Solicitante *',
    selectDepartment: 'Selecionar departamento',
    requestDetailsLabel: 'Detalhes da Solicitação *',
    requestDetailsPlaceholder: 'Descreva detalhadamente o problema ou serviço solicitado',
    canContinueWork: 'É possível continuar o trabalho? *',
    selectOption: 'Selecione uma opção',
    impactLabel: 'Qual é o impacto para a instituição? *',
    selectImpact: 'Selecionar impacto...',
    categoryLabel: 'O serviço solicitado se encaixa em qual categoria? *',
    selectCategory: 'Selecione uma categoria',
    cancel: 'Cancelar',
    submit: 'Enviar Solicitação',
    sending: 'Enviando...',

    selectEquipmentModalTitle: 'Selecionar Equipamento',
    searchEquipmentPlaceholder: 'Buscar equipamento...',
    seeAll: 'Ver Todos',
    loadingEquipments: 'Carregando equipamentos...',

    selectDepartmentModalTitle: 'Selecionar Departamento',
    searchDepartmentPlaceholder: 'Buscar departamento...',
    loadingDepartments: 'Carregando departamentos...',

    error: 'Erro',
    backToLogin: 'Voltar ao Login',

    scanQrTitle: 'Escanear QRCode',
    stopCamera: 'Parar câmera',

    failedCamera: 'Não foi possível iniciar a câmera. Verifique as permissões.',
    equipNotFound: 'Equipamento "{code}" não encontrado. Verifique se o QR code está correto.',
    formValidationRequired: 'Preencha todos os campos obrigatórios.',
    requestSentSuccess: 'Solicitação enviada com sucesso!',
    requestSendError: 'Erro ao enviar solicitação. Tente novamente.',
  },
  en: {
    menu: 'Menu',
    themeLight: 'Light mode',
    themeDark: 'Dark mode',
    statusOn: 'On',
    statusOff: 'Off',
    language: 'Language',
    logout: 'Logout',
    openMenu: 'Open menu',
    user: 'User',
    cnpemAccount: 'CNPEM Account',

    dashboard: 'Dashboard',
    requests: 'Requests',
    total: 'Total',
    open: 'Open',
    closed: 'Closed',
    cancelled: 'Cancelled',
    monitoring: 'Monitoring',

    quickActions: 'Quick Actions',
    viewRequests: 'View Requests',
    newRequest: 'Create Request',

    serviceRequests: 'Service Requests',
    filter: 'Filter',
    clearFilter: 'Clear Filter',
    loadingRequests: 'Loading requests...',
    noData: 'No requests found',

    request: 'Request',
    date: 'Date',
    equipment: 'Equipment',
    equipmentDesc: 'Description',
    workOrder: 'Work Order',
    details: 'Details',
    status: 'Status',
    requestDate: 'Request Date',
    email: 'Email',
    evolution: 'Work Order Evolution',

    newServiceRequest: 'Create Service Request',
    equipmentLabel: 'Equipment *',
    typeOrClick: 'Type or click to select',
    selectEquipment: 'Select equipment',
    departmentLabel: 'Requesting Department *',
    selectDepartment: 'Select department',
    requestDetailsLabel: 'Request Details *',
    requestDetailsPlaceholder: 'Describe the problem or requested service in detail',
    canContinueWork: 'Is it possible to continue working? *',
    selectOption: 'Select an option',
    impactLabel: 'What is the impact for the institution? *',
    selectImpact: 'Select impact...',
    categoryLabel: 'Which category does the requested service fit into? *',
    selectCategory: 'Select a category',
    cancel: 'Cancel',
    submit: 'Submit Request',
    sending: 'Sending...',

    selectEquipmentModalTitle: 'Select Equipment',
    searchEquipmentPlaceholder: 'Search equipment...',
    seeAll: 'See All',
    loadingEquipments: 'Loading equipments...',

    selectDepartmentModalTitle: 'Select Department',
    searchDepartmentPlaceholder: 'Search department...',
    loadingDepartments: 'Loading departments...',

    error: 'Error',
    backToLogin: 'Back to Login',

    scanQrTitle: 'Scan QR Code',
    stopCamera: 'Stop camera',

    failedCamera: 'Could not start the camera. Check permissions.',
    equipNotFound: 'Equipment "{code}" not found. Check if the QR code is correct.',
    formValidationRequired: 'Please fill in all required fields.',
    requestSentSuccess: 'Request successfully sent!',
    requestSendError: 'Error submitting request. Please try again.',
  },
  es: {
    menu: 'Menú',
    themeLight: 'Modo claro',
    themeDark: 'Modo oscuro',
    statusOn: 'Activo',
    statusOff: 'Apagado',
    language: 'Idioma',
    logout: 'Salir',
    openMenu: 'Abrir menú',
    user: 'Usuario',
    cnpemAccount: 'Cuenta CNPEM',

    dashboard: 'Panel',
    requests: 'Solicitudes',
    total: 'Total',
    open: 'Abiertas',
    closed: 'Cerradas',
    cancelled: 'Canceladas',
    monitoring: 'Seguimiento',

    quickActions: 'Acciones Rápidas',
    viewRequests: 'Ver Solicitudes',
    newRequest: 'Crear Solicitud',

    serviceRequests: 'Solicitudes de Servicio',
    filter: 'Filtro',
    clearFilter: 'Limpiar Filtro',
    loadingRequests: 'Cargando solicitudes...',
    noData: 'No se encontraron solicitudes',

    request: 'Solicitud',
    date: 'Fecha',
    equipment: 'Equipo',
    equipmentDesc: 'Descripción',
    workOrder: 'Orden de Trabajo',
    details: 'Detalles',
    status: 'Estado',
    requestDate: 'Fecha de la Solicitud',
    email: 'Correo',
    evolution: 'Evolución de la Orden',

    newServiceRequest: 'Crear Solicitud de Servicio',
    equipmentLabel: 'Equipo *',
    typeOrClick: 'Escriba o haga clic para seleccionar',
    selectEquipment: 'Seleccionar equipo',
    departmentLabel: 'Departamento Solicitante *',
    selectDepartment: 'Seleccionar departamento',
    requestDetailsLabel: 'Detalles de la Solicitud *',
    requestDetailsPlaceholder: 'Describa en detalle el problema o servicio solicitado',
    canContinueWork: '¿Es posible continuar el trabajo? *',
    selectOption: 'Seleccione una opción',
    impactLabel: '¿Cuál es el impacto para la institución? *',
    selectImpact: 'Seleccionar impacto...',
    categoryLabel: '¿En qué categoría encaja el servicio solicitado? *',
    selectCategory: 'Seleccione una categoría',
    cancel: 'Cancelar',
    submit: 'Enviar Solicitud',
    sending: 'Enviando...',

    selectEquipmentModalTitle: 'Seleccionar Equipo',
    searchEquipmentPlaceholder: 'Buscar equipo...',
    seeAll: 'Ver Todos',
    loadingEquipments: 'Cargando equipos...',

    selectDepartmentModalTitle: 'Seleccionar Departamento',
    searchDepartmentPlaceholder: 'Buscar departamento...',
    loadingDepartments: 'Cargando departamentos...',

    error: 'Error',
    backToLogin: 'Volver al Inicio',

    scanQrTitle: 'Escanear QR',
    stopCamera: 'Detener cámara',

    failedCamera: 'No fue posible iniciar la cámara. Verifique los permisos.',
    equipNotFound: 'Equipo "{code}" no encontrado. Verifique que el código QR sea correcto.',
    formValidationRequired: 'Complete todos los campos obligatorios.',
    requestSentSuccess: '¡Solicitud enviada con éxito!',
    requestSendError: 'Error al enviar la solicitud. Inténtelo de nuevo.',
  },
};

export function I18nProvider({ children }) {
  const initialStored = (typeof window !== 'undefined' && localStorage.getItem('lang')) || 'pt';
  const initial = initialStored === 'en' || initialStored === 'es' ? initialStored : 'pt';
  const [lang, setLangState] = useState(initial);

  const setLang = useCallback((next) => {
    const normalized = next === 'en' || next === 'es' ? next : 'pt';
    setLangState(normalized);
    try { localStorage.setItem('lang', normalized); } catch {}
    try { document.documentElement.setAttribute('lang', normalized === 'en' ? 'en' : normalized === 'es' ? 'es' : 'pt-BR'); } catch {}
  }, []);

  const t = useCallback((key, params) => {
    const dict = DICTS[lang] || DICTS.pt;
    let value = dict[key] || DICTS.pt[key] || key;
    if (params && typeof value === 'string') {
      Object.entries(params).forEach(([k, v]) => {
        value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      });
    }
    return value;
  }, [lang]);

  const contextValue = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  );
} 