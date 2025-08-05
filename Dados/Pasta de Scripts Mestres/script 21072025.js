// Sua configuração do Firebase (copie do console do Firebase)
const firebaseConfig = {
    apiKey: "AIzaSyD70XMzBv94Yoohu-WEzVh47FEHbkdOcP4",
    authDomain: "127.0.0.1", // Ajustado para emulador local (ou 'localhost')
    projectId: "pedemeiaapp-seedf",
    storageBucket: "pedemeiaapp-seedf.firebasestorage.app",
    measurementId: "G-SN6VNLHLMJ"
};

// Inicialize o Firebase
const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// *** Conectar aos Emuladores Locais ***
db.useEmulator("127.0.0.1", 8080);

// Conectar ao Authentication Emulator
firebase.auth().useEmulator("http://127.0.0.1:9099");


// --- Variáveis de Configuração do Firestore ---
const COLLECTION_GERAL = 'estudantes';
const COLLECTION_EM = 'estudantes_em_regular';
const COLLECTION_FREQUENCIA = 'estudantes_frequencia';
const COLLECTION_PAGAMENTOS = 'estudantes_pagamentos';
const COLLECTION_TRANSFERIDOS = 'estudantes_transferidos';
const COLLECTION_MOVIMENTADOS_MULTIMATRICULA = 'estudantes_movimentados_multimatricula'; // Nova coleção para Etapa 5
// const COLLECTION_MOVIMENTADOS = 'estudantes_movimentados'; // Mantenha esta linha se precisar dela para um futuro


// Variáveis globais para armazenar datas de atualização das planilhas
let dataAtualizacaoEM = 'Não disponível';
let dataAtualizacaoPagamentos = 'Não disponível';
let dataAtualizacaoFrequenciaPercentual = 'Não disponível';


// Elementos HTML (Base Geral)
const fileInputGeral = document.getElementById('fileInputGeral');
const importButtonGeral = document.getElementById('importButtonGeral');
const importStatusGeral = document.getElementById('importStatusGeral');

// Elementos HTML (Ensino Médio)
const fileInputEM = document.getElementById('fileInputEM');
const importButtonEM = document.getElementById('importButtonEM');
const importStatusEM = document.getElementById('importStatusEM');

// Elementos HTML (Frequência - AGORA COM IDs NOVOS)
const fileInputFrequenciaHL = document.getElementById('fileInputFrequenciaHL');
const importButtonFrequenciaHL = document.getElementById('importButtonFrequenciaHL');
const importStatusFrequenciaHL = document.getElementById('importStatusFrequenciaHL');

const fileInputFrequenciaPercentual = document.getElementById('fileInputFrequenciaPercentual');
const importButtonFrequenciaPercentual = document.getElementById('importButtonFrequenciaPercentual');
const importStatusFrequenciaPercentual = document.getElementById('importStatusFrequenciaPercentual');


// Elementos HTML (Pagamentos)
const fileInputPagamentos = document.getElementById('fileInputPagamentos');
const importButtonPagamentos = document.getElementById('importButtonPagamentos');
const importStatusPagamentos = document.getElementById('importStatusPagamentos');

// Elementos HTML (Transferidos)
const fileInputTransferidos = document.getElementById('fileInputTransferidos');
const importButtonTransferidos = document.getElementById('importButtonTransferidos');
const importStatusTransferidos = document.getElementById('importStatusTransferidos');

// Elementos HTML (Movimentados Múltiplas Matrículas - Etapa 5)
const fileInputMovimentadosMulti = document.getElementById('fileInputMovimentadosMulti');
const importButtonMovimentadosMulti = document.getElementById('importButtonMovimentadosMulti');
const importStatusMovimentadosMulti = document.getElementById('importStatusMovimentadosMulti');

// Elementos HTML (Consulta Unificada)
const cpfInput = document.getElementById('cpfInput');
const queryButton = document.getElementById('queryButton');
const nameInput = document.getElementById('nameInput');
const queryByNameButton = document.getElementById('queryByNameButton');
const queryResultGeral = document.getElementById('queryResultGeral');
const queryResultEM = document.getElementById('queryResultEM');
const queryResultFrequencia = document.getElementById('queryResultFrequencia');
const queryResultPagamentos = document.getElementById('queryResultPagamentos');
const queryResultTransferidos = document.getElementById('queryResultTransferidos');
const queryResultMovimentadosMulti = document.getElementById('queryResultMovimentadosMulti'); // NOVO PAINEL

// --- Elementos HTML para Autenticação ---
const authSection = document.getElementById('auth-section');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const userInfo = document.getElementById('user-info');
const mainContentArea = document.getElementById('main-content-area');

const loginEmailInput = document.getElementById('loginEmail');
const loginPasswordInput = document.getElementById('loginPassword');
const loginButton = document.getElementById('loginButton');
const loginErrorDisplay = document.getElementById('loginError');

const registerEmailInput = document.getElementById('registerEmail');
const registerPasswordInput = document.getElementById('registerPassword');
const registerButton = document.getElementById('registerButton');
const registerErrorDisplay = document.getElementById('registerError');

const userEmailDisplay = document.getElementById('userEmailDisplay');
const logoutButton = document.getElementById('logoutButton');

const showRegisterLink = document.getElementById('showRegister');
const showLoginLink = document.getElementById('showLogin');


// --- Função Auxiliar para Normalizar Strings ---
function normalizeString(str) {
    if (!str) return '';
    return String(str)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[\s\u00A0]+/g, '_')
        .toUpperCase()
        .trim();
}

// --- Funções de Formatação de Chave para exibição ---
const formatKeyForDisplayGeral = (key) => {
    const friendlyNames = {
        'ESTUDANTE_NOME': 'Nome do Aluno', 'ESTUDANTE_NU_NIS': 'NIS do Aluno', 'ESTUDANTE_DT_NASCIMENTO': 'Data de Nascimento',
        'ESTUDANTE_MAE_NOME': 'Nome da Mãe', 'CO_ENTIDADE': 'Código da Entidade', 'NO_ENTIDADE': 'Nome da Entidade/Escola',
        'DATA_INICIO_PERIODO_LETIVO': 'Início Período Letivo', 'DATA_INICIO_MATRICULA': 'Início da Matrícula',
        'NU_ANO_MATRICULA': 'Ano da Matrícula', 'ESTUDANTE_ETAPA_DE_ENSINO': 'Etapa de Ensino (Código)',
        'ETAPA_ENSINO_CONSOLIDADO': 'Etapa de Ensino', 'ESTUDANTE_MATRICULA_ATIVA': 'Matrícula Ativa',
        'ESTUDANTE_CPF_ORIGINAL': 'CPF Original (se houver)', 'ESTUDANTE_NOME_NORMALIZED': 'Nome Normalizado (Busca Interna)',
        'ESTUDANTE_NOME_TOKENS': 'Palavras do Nome (Busca Interna)', 'ID_SGP_MATRICULA': 'ID da Matrícula SGP',
        'ESTUDANTE_CPF': 'CPF'
    };
    if (friendlyNames[key]) return friendlyNames[key];
    return key.replace(/_/g, ' ')
              .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
              .replace(/\b(\w)/g, char => char.toUpperCase())
              .trim();
};

const formatKeyForDisplayEM = (key) => {
    const friendlyNames = {
        'NOME_DA_UNIDADE_DE_ENSINO': 'Nome da Unidade de Ensino', 'SITUACAO': 'Situação',
        'DATA_DA_AVALIACAO': 'Data da Avaliação',
        'DESCRICAO': 'Descrição',
        'DETALHAMENTO': 'Detalhamento',
        'CPF': 'CPF do Aluno', 'NOME': 'Nome do Aluno',
        'NOME_ALUNO_NORMALIZED': 'Nome Normalizado (Busca Interna)', 'NOME_ALUNO_TOKENS': 'Palavras do Nome (Busca Interna)',
        'CO_MATRICULA_SGP': 'Matrícula SGP',
        'CODIGO_ETAPA_ENSINO': 'Etapa de Ensino',
        'DATA_IMPORTACAO_ARQUIVO': 'Data de Importação do Arquivo'
    };
    if (friendlyNames[key]) return friendlyNames[key];
    const noFormat = ['UF', 'CEP'];
    if (noFormat.includes(key.toUpperCase())) return key.toUpperCase();
    return key.replace(/_/g, ' ')
              .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
              .replace(/\b(\w)/g, char => char.toUpperCase())
              .trim();
};

const formatKeyForDisplayFrequencia = (key) => {
    const friendlyNames = {
        'ESTUDANTE_NOME': 'Nome do Aluno', 'ESTUDANTE_CPF': 'CPF do Aluno', 'CO_ENTIDADE': 'Código da Entidade',
        'NO_ENTIDADE': 'Nome da Entidade/Escola', 'NU_ANO_MATRICULA': 'Ano da Matrícula', 'ESTUDANTE_MATRICULA_ATIVA': 'Matrícula Ativa',
        'ANO_REFERENCIA': 'Ano de Referência', 'NOME_ALUNO_NORMALIZED_FREQ': 'Nome Normalizado (Busca Interna Freq)',
        'NOME_ALUNO_TOKENS_FREQ': 'Palavras do Nome (Busca Interna Freq)',
        'STATUS': 'Status', 'INEP': 'INEP',
        'ACUMULADO_PERCENTUAL': 'Acumulado'
    };
    if (friendlyNames[key]) return friendlyNames[key];
    const monthMatch = key.match(/^([A-Z]{3})_PERCENTUAL$/);
    if (monthMatch) return `Frequência ${monthMatch[1]}`;
    const noFormat = ['UF', 'CEP', 'NIS', 'CPF'];
    if (noFormat.includes(key.toUpperCase())) return key.toUpperCase();
    return key.replace(/_/g, ' ')
              .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
              .replace(/\b(\w)/g, char => char.toUpperCase())
              .trim();
};

const formatKeyForDisplayPagamentos = (key) => {
    const friendlyNames = {
        'CPF': 'CPF do Aluno', 'NIS': 'NIS do Aluno', 'NOME': 'Nome do Aluno', 'CODIGO_MATRICULA_SGP': 'Matrícula SGP',
        'CODIGO_INEP': 'Código INEP', 'NOME_DA_UNIDADE_DE_ENSINO': 'Nome da Unidade de Ensino',
        'TIPO_DE_INCENTIVO': 'Tipo de Incentivo',
        'VALOR_DO_INCENTIVO': 'Valor do Incentivo', 'PERIODO_DE_REFERENCIA': 'Período de Referência', 'DATA_DE_ATUALIZACAO': 'Processado em',
        'STATUS': 'Status', 'DATA_PREVISTA_PAGAMENTO': 'Data Prevista Pagamento', 'DESCRICAO_DE_SITUACAO_DA_PARCELA': 'Descrição da Situação',
        'DETALHES_DO_PROCESSAMENTO_DA_PARCELA': 'Detalhes do Processamento', 'DESCRICAO_PROCESSAMENTO_FREQUENCIA': 'Processamento Frequência',
        'PENDENCIA_BANCARIA': 'Pendência Bancária', 'DESCRICAO_PENDENCIA_BANCARIA': 'Descrição Pendência Bancária',
        'NOME_ALUNO_NORMALIZED_PAG': 'Nome Normalizado (Busca Interna Pag)', 'NOME_ALUNO_TOKENS_PAG': 'Palavras do Nome (Busca Interna Pag)',
        'ETAPA_ENSINO': 'Etapa de Ensino', 'REDE': 'Rede', 'MUNICIPIO_DA_UNIDADE_DE_ENSINO': 'Município da Unidade de Ensino',
    };
    if (friendlyNames[key]) return friendlyNames[key];
    return key.replace(/_/g, ' ')
              .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
              .replace(/\b(\w)/g, char => char.toUpperCase())
              .trim();
};

const formatKeyForDisplayTransferidos = (key) => {
    const friendlyNames = {
        'CPF': 'CPF do Aluno', 'NIS': 'NIS do Aluno', 'NOME': 'Nome do Aluno',
        'ORIGEM_ESCOLA_CODIGO_INEP': 'Origem (Cód. INEP)', 'ORIGEM_ESCOLA_NOME': 'Origem (Nome Escola)',
        'DESTINO_ESCOLA_CODIGO_INEP': 'Destino (Cód. INEP)', 'DESTINO_ESCOLA_NOME': 'Destino (Nome Escola)',
        'DATA_TRANSFERENCIA': 'Data da Transferência', 'MOTIVO_TRANSFERENCIA': 'Motivo',
        'NOME_ALUNO_NORMALIZED_TRANSF': 'Nome Normalizado (Busca Interna Transf)', 'NOME_ALUNO_TOKENS_TRANSF': 'Palavras do Nome (Busca Interna Transf)',
    };
    if (friendlyNames[key]) return friendlyNames[key];
    return key.replace(/_/g, ' ')
              .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
              .replace(/\b(\w)/g, char => char.toUpperCase())
              .trim();
};
// --- Função para formatar CPF ---
function formatCpf(cpf) {
    if (!cpf) return '';
    const cleanCpf = String(cpf).replace(/\D/g, '');
    if (cleanCpf.length === 11) {
        return cleanCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }
    return cleanCpf;
}

// --- FUNÇÃO AUXILIAR PARA HIGIENIZAR HTML ---
function sanitizeHTML(text) {
    // Se o texto for nulo, indefinido ou vazio, retorna um hífen.
    if (!text || String(text).trim() === '') return '-';

    const tempDiv = document.createElement('div');
    tempDiv.textContent = text; // O browser converte o texto para ser seguro
    return tempDiv.innerHTML; // Retornamos a string segura
}

// --- Função Auxiliar para Limpar o Conteúdo do Painel, Mantendo o Título ---
function clearPanelContent(panelElement) {
    let currentChild = panelElement.firstElementChild;
    while (currentChild) {
        if (!currentChild.classList.contains('panel-title')) {
            let nextSibling = currentChild.nextElementSibling;
            currentChild.remove();
            currentChild = nextSibling;
        } else {
            currentChild = currentChild.nextElementSibling;
        }
    }
}

// --- Ordem das Colunas para Exibição ---
const displayOrderGeral = [
    'ESTUDANTE_NOME',
    'ESTUDANTE_CPF',
    'ESTUDANTE_NU_NIS',
    'ESTUDANTE_DT_NASCIMENTO',
    'ESTUDANTE_MAE_NOME',
    'CO_ENTIDADE',
    'NO_ENTIDADE',
    'DATA_INICIO_PERIODO_LETIVO',
    'DATA_INICIO_MATRICULA',
    'NU_ANO_MATRICULA',
    'ESTUDANTE_ETAPA_DE_ENSINO',
    'ETAPA_ENSINO_CONSOLIDADO',
    'ESTUDANTE_MATRICULA_ATIVA',
    'ID_SGP_MATRICULA'
];

const displayOrderEM = [
    'NOME',
    'NOME_DA_UNIDADE_DE_ENSINO',
    'SITUACAO',
    'DATA_DA_AVALIACAO',
    'DESCRICAO',
    'DETALHAMENTO',
    'CO_MATRICULA_SGP',
    'CODIGO_ETAPA_ENSINO'
];

const monthsOrder = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const displayOrderFrequenciaHeaderHL = [
    'ESTUDANTE_NOME', 'CO_ENTIDADE', 'NO_ENTIDADE', 'NU_ANO_MATRICULA',
    'ESTUDANTE_MATRICULA_ATIVA', 'ANO_REFERENCIA'
];
const displayOrderFrequenciaHeaderPercentual = [
    'NOME_DO_ESTUDANTE', 'CPF', 'NIS', 'INEP', 'STATUS'
];


const displayOrderPagamentosHeader = [
    'NOME', 'NIS', 'CODIGO_MATRICULA_SGP', 'CODIGO_INEP', 'NOME_DA_UNIDADE_DE_ENSINO'
];

const displayOrderPagamentosParcela = [
    'TIPO_DE_INCENTIVO', 'VALOR_DO_INCENTIVO', 'PERIODO_DE_REFERENCIA',
    'DATA_DE_ATUALIZACAO', 'DATA_PREVISTA_PAGAMENTO', 'STATUS',
    // Comente (desligue) temporariamente as linhas abaixo com //
    // 'DESCRICAO_DE_SITUACAO_DA_PARCELA',
    'DETALHES_DO_PROCESSAMENTO_DA_PARCELA',
    // 'DESCRICAO_PROCESSAMENTO_FREQUENCIA',
    'PENDENCIA_BANCARIA', 'DESCRICAO_PENDENCIA_BANCARIA'
];

const displayOrderTransferidos = [
    'NOME', 'CPF', 'NIS', 'ORIGEM_ESCOLA_NOME', 'ORIGEM_ESCOLA_CODIGO_INEP',
    'DESTINO_ESCOLA_NOME', 'DESTINO_ESCOLA_CODIGO_INEP', 'DATA_TRANSFERENCIA', 'MOTIVO_TRANSFERENCIA',
];

const displayOrderMovimentadosMulti = [
    'ESTUDANTE_NOME',
    'ESTUDANTE_CPF',
    'ESTUDANTE_NU_NIS',
    'ID_SGP_MATRICULA', // Importante para diferenciar matrículas do mesmo CPF
    'CO_MATRICULA_REDE',
    'ESTUDANTE_NOME_SOCIAL',
    'CO_ENTIDADE',
    'NO_ENTIDADE',
    'NU_ANO_MATRICULA',
    'ESTUDANTE_ETAPA_DE_ENSINO',
    'ESTUDANTE_ANO_PERIODO',
    'MATRICULA_SITUACAO_FINAL',
    'DATA_FIM_OU_APROVACAO',
    'DATA_CONCLUSAO_ENSINO_MEDIO',
];

const formatKeyForDisplayMovimentadosMulti = (key) => {
    const friendlyNames = {
        'CO_MATRICULA_REDE': 'Código Matrícula Rede',
        'ID_SGP_MATRICULA': 'ID Matrícula SGP',
        'ESTUDANTE_CPF': 'CPF do Estudante',
        'ESTUDANTE_NU_NIS': 'NIS do Estudante',
        'ESTUDANTE_NOME': 'Nome do Estudante',
        'ESTUDANTE_NOME_SOCIAL': 'Nome Social',
        'CO_ENTIDADE': 'Código da Entidade',
        'NO_ENTIDADE': 'Nome da Entidade',
        'NU_ANO_MATRICULA': 'Ano da Matrícula',
        'ESTUDANTE_ETAPA_DE_ENSINO': 'Etapa de Ensino',
        'ESTUDANTE_ANO_PERIODO': 'Ano/Período Estudante',
        'MATRICULA_SITUACAO_FINAL': 'Situação Final Matrícula',
        'DATA_FIM_OU_APROVACAO': 'Data Fim/Aprovação',
        'DATA_CONCLUSAO_ENSINO_MEDIO': 'Data Conclusão Ensino Médio',
        'NOME_ALUNO_NORMALIZED_MOV_MM': 'Nome Normalizado (Busca Interna)',
        'NOME_ALUNO_TOKENS_MOV_MM': 'Palavras do Nome (Busca Interna)',
    };
    if (friendlyNames[key]) return friendlyNames[key];
    return key.replace(/_/g, ' ')
              .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
              .replace(/\b(\w)/g, char => char.toUpperCase())
              .trim();
};


// --- Função Auxiliar para Limpar o Conteúdo do Painel, Mantendo o Título ---
function clearPanelContent(panelElement) {
    let currentChild = panelElement.firstElementChild;
    while (currentChild) {
        if (!currentChild.classList.contains('panel-title')) {
            let nextSibling = currentChild.nextElementSibling;
            currentChild.remove();
            currentChild = nextSibling;
        } else {
            currentChild = currentChild.nextElementSibling;
        }
    }
}


// --- Função Auxiliar para Exibir Resultados ---
async function displayResults(resultPanelElement, results, type, updateDateInfo = '') {
    // Primeiro, limpa todo o conteúdo dinâmico (incluindo "Consultando...")
    clearPanelContent(resultPanelElement);

    let content = '';

    // Exibe a data de atualização em destaque para a Etapa 2 (Ensino Médio e EJA), se for uma data válida
    if (type === 'em' && updateDateInfo &&
        !updateDateInfo.includes('Não disponível') && !updateDateInfo.includes('Data não encontrada')) {
        content += `<p class="update-date-info">${updateDateInfo}</p>`;
    }
    // Para as outras etapas, se houver updateDateInfo e não for a Etapa EM, exibir de forma genérica
    else if (updateDateInfo && type !== 'em' &&
             !updateDateInfo.includes('Não disponível') && !updateDateInfo.includes('Data não encontrada')) {
        content += `<p class="update-date-info">${updateDateInfo}</p>`;
    }


    if (results.length === 0) {
        // Ajustado para incluir o novo tipo de coleção no feedback
        let collectionFriendlyName = '';
        switch (type) {
            case 'geral': collectionFriendlyName = 'Geral'; break;
            case 'em': collectionFriendlyName = 'Ensino Médio e EJA'; break;
            case 'frequencia': collectionFriendlyName = 'Frequência'; break;
            case 'pagamentos': collectionFriendlyName = 'Pagamentos'; break;
            case 'transferidos': collectionFriendlyName = 'Transferidos'; break;
            case 'movimentadosMulti': collectionFriendlyName = 'Matrículas Movimentadas'; break; // Novo
            default: collectionFriendlyName = 'desconhecida';
        }
        content += `<p>Nenhum resultado encontrado na Base ${collectionFriendlyName}.</p>`;
        resultPanelElement.insertAdjacentHTML('beforeend', content);
        return;
    }

    results.forEach((result, index) => {
        const data = result.data;
        content += `<div class="student-result-card">`;

        let displayOrder = [];
        let formatKeyFunc;

        switch (type) {
            case 'geral':
                displayOrder = displayOrderGeral;
                formatKeyFunc = formatKeyForDisplayGeral;
                break;
            case 'em':
                displayOrder = displayOrderEM;
                formatKeyFunc = formatKeyForDisplayEM;
                break;
            case 'frequencia':
                // SEÇÃO 1: Dados do Estudante
                content += `
                    <h4>Dados do Estudante</h4>
                    <table>
                        <tr><th>CPF (ID do Documento):</th><td>${formatCpf(data.ESTUDANTE_CPF || data.CPF || result.id)}</td></tr>
                        <tr><th>Nome do Aluno:</th><td>${data.ESTUDANTE_NOME || data.NOME_DO_ESTUDANTE || ''}</td></tr>
                        <tr><th>NIS do Aluno:</th><td>${data.NIS || ''}</td></tr>
                        <tr><th>Código da Entidade:</th><td>${data.CO_ENTIDADE || ''}</td></tr>
                        <tr><th>Nome da Entidade/Escola:</th><td>${data.NO_ENTIDADE || ''}</td></tr>
                        <tr><th>Ano da Matrícula:</th><td>${data.NU_ANO_MATRICULA || ''}</td></tr>
                        <tr><th>Matrícula Ativa:</th><td>${data.ESTUDANTE_MATRICULA_ATIVA || data.STATUS || ''}</td></tr>
                        <tr><th>Ano de Referência:</th><td>${data.ANO_REFERENCIA || ''}</td></tr>
                    </table>
                `;

                // SEÇÃO 2: Frequência Mensal e Acumulada
                content += `<h5>Frequência Mensal e Acumulada:</h5>`;
                if (data.FREQUENCIA_MESES && Object.keys(data.FREQUENCIA_MESES).length > 0) {
                    content += `<div class="frequencia-table-container"><table><thead><tr>`;
                    monthsOrder.forEach(month => {
                        content += `<th>${month}</th>`;
                    });
                    content += `<th>Acumulado</th>`;
                    content += `</tr></thead><tbody><tr>`;

                    monthsOrder.forEach(month => {
                        const freqKey = `${month}_PERCENTUAL`;
                        const value = data.FREQUENCIA_MESES[freqKey] || '-';
                        content += `<td>${value}</td>`;
                    });
                    content += `<td><span style="color: ${data.ACUMULADO_COLOR || 'black'};">${data.ACUMULADO_PERCENTUAL || '-'}</span></td>`;
                    content += `</tbody></table></div>`;
                    content += `<p class="frequencia-note">* Valores em % com 2 casas decimais. Frequência abaixo de 80% em vermelho.</p>`;
                } else {
                    content += `<p>Dados de frequência mensal não disponíveis.</p>`;
                }
                break;
            case 'pagamentos':
                // SEÇÃO 1: Dados do Estudante (com base no layout da Etapa 3)
                content += `
                    <h4>Dados do Estudante</h4>
                    <table>
                        <tr><th>CPF (ID do Documento):</th><td>${formatCpf(data.CPF || result.id)}</td></tr>
                        <tr><th>Nome do Aluno:</th><td>${data.NOME || ''}</td></tr>
                        <tr><th>NIS do Aluno:</th><td>${data.NIS || ''}</td></tr>
                        <tr><th>Matrícula SGP:</th><td>${data.CODIGO_MATRICULA_SGP || ''}</td></tr>
                        <tr><th>Código INEP:</th><td>${data.CODIGO_INEP || ''}</td></tr>
                        <tr><th>Nome da Unidade de Ensino:</th><td>${data.NOME_DA_UNIDADE_DE_ENSINO || ''}</td></tr>
                        ${ (data.MUNICIPIO_DA_UNIDADE_DE_ENSINO) ? `<tr><th>Município da Unidade de Ensino:</th><td>${data.MUNICIPIO_DA_UNIDADE_DE_ENSINO || ''}</td></tr>` : '' }
                        ${ (data.ETAPA_ENSINO) ? `<tr><th>Etapa de Ensino:</th><td>${data.ETAPA_ENSINO || ''}</td></tr>` : '' }
                        ${ (data.REDE) ? `<tr><th>Rede:</th><td>${data.REDE || ''}</td></tr>` : '' }
                    </table>
                `;

                // SEÇÃO 2: Detalhes das Parcelas
                content += `<h5>Detalhes das Parcelas:</h5>`;

                // DEBUG LOGS ACRESCENTADOS
                console.log("DEBUG - Dados do estudante para pagamentos (data object):", data);
                console.log("DEBUG - Array de PARCELAS:", data.PARCELAS);
                console.log("DEBUG - Quantidade de parcelas:", data.PARCELAS ? data.PARCELAS.length : "N/A");
                // FIM DOS DEBUG LOGS

                if (data.PARCELAS && data.PARCELAS.length > 0) {
                    // Lógica de ordenação das parcelas
                    const sortedParcelas = [...data.PARCELAS].sort((a, b) => {
                        // Prioridade 1: "Matrícula" sempre primeiro
                        const tipoA = String(a.TIPO_DE_INCENTIVO || '').trim();
                        const tipoB = String(b.TIPO_DE_INCENTIVO || '').trim();

                        if (tipoA === 'Matrícula' && tipoB !== 'Matrícula') return -1;
                        if (tipoA !== 'Matrícula' && tipoB === 'Matrícula') return 1;

                        // Prioridade 2: Ordenar por PERIODO_DE_REFERENCIA (numérico crescente) - NOVA LÓGICA
                        const periodoA = parseInt(a.PERIODO_DE_REFERENCIA, 10) || 0;
                        const periodoB = parseInt(b.PERIODO_DE_REFERENCIA, 10) || 0;

                        if (periodoA !== periodoB) {
                            return periodoA - periodoB;
                        }

                        // Critérios de desempate (mantidos da lógica anterior)
                        const dateA = a.DATA_PREVISTA_PAGAMENTO ? new Date(a.DATA_PREVISTA_PAGAMENTO.split('/').reverse().join('-')) : new Date(0);
                        const dateB = b.DATA_PREVISTA_PAGAMENTO ? new Date(b.DATA_PREVISTA_PAGAMENTO.split('/').reverse().join('-')) : new Date(0);

                        if (dateA.getTime() !== dateB.getTime()) {
                            return dateA.getTime() - dateB.getTime();
                        }

                        // Se as datas são iguais (ou ambas inválidas), usar ordem customizada de Tipos de Incentivo
                        const orderMap = {
                            'Matrícula': 0,
                            'Frequência': 1,
                            'Incentivo Conclusão': 2,
                            'ENEM': 3,
                        };
                        const orderA = orderMap[tipoA] !== undefined ? orderMap[tipoA] : 99;
                        const orderB = orderMap[tipoB] !== undefined ? orderMap[tipoB] : 99;

                        return orderA - orderB;
                    });

                    content += `<div class="pagamentos-table-container"><table><thead><tr>`;
                    displayOrderPagamentosParcela.forEach(key => {
                        content += `<th>${formatKeyForDisplayPagamentos(key)}</th>`;
                    });
                    content += `</tr></thead><tbody>`;
                    sortedParcelas.forEach(parcela => {
                        // DEBUG LOG ACRESCENTADO:
                        console.log("DEBUG - Parcela individual sendo processada:", parcela);
                        content += `<tr>`;
                        displayOrderPagamentosParcela.forEach(key => {
                            let value = parcela[key];
                            // DEBUG LOG ACRESCENTADO:
                            console.log(`DEBUG - Para Parcela: ${parcela.TIPO_DE_INCENTIVO}, Chave: ${key}, Valor: ${value}`);

                            if (value === undefined || value === null || String(value).trim() === '') {
                                value = '-'; // Exibe hífen para valores vazios
                            }

                            // Formatação condicional para o Status
                            let statusClass = '';
                            if (key === 'STATUS') {
                                const statusValue = String(value).toLowerCase();
                                if (statusValue === 'pago') {
                                    statusClass = 'status-pago';
                                } else if (statusValue === 'bloqueado') {
                                    statusClass = 'status-bloqueado';
                                }
                            }

                            content += `<td class="${statusClass}">${value}</td>`;
                        });
                        content += `</tr>`;
                    });
                    content += `</tbody></table></div>`;
                } else {
                    content += `<p>Nenhuma parcela de pagamento encontrada para este aluno.</p>`;
                }
                break;
            case 'transferidos':
                displayOrder = displayOrderTransferidos;
                formatKeyFunc = formatKeyForDisplayTransferidos;
                break;
            case 'movimentadosMulti': // NOVO TIPO
                displayOrder = displayOrderMovimentadosMulti;
                formatKeyFunc = formatKeyForDisplayMovimentadosMulti;
                break;
        }

        // Para os tipos que usam o displayOrder padrão (geral, EM, transferidos, movimentadosMulti)
        if (type !== 'frequencia' && type !== 'pagamentos') {
            content += `<table>`;
            displayOrder.forEach(key => {
                const value = data[key] !== undefined && data[key] !== null ? data[key] : '';
                if (String(value).trim() === '' && key !== 'ESTUDANTE_CPF' && key !== 'CPF') {
                    return;
                }
                // OTIMIZAÇÃO: Garante que campos "ORIGINAL" e "TOKENS" não sejam exibidos no painel.
                if (key.includes('_ORIGINAL') || key.includes('_TOKENS')) return;

                if (key === 'ESTUDANTE_CPF' || key === 'CPF') {
                    content += `<tr><th>${formatKeyFunc(key)}:</th><td>${formatCpf(value)}</td></tr>`;
                } else {
                    content += `<tr><th>${formatKeyFunc(key)}:</th><td>${value}</td></tr>`;
                }
            });
            content += `</table>`;
        }

        content += `</div>`;
        // Adiciona separador entre múltiplos resultados do mesmo tipo (como matrículas para movimentadosMulti)
        if (index < results.length - 1 && (type === 'geral' || type === 'em' || type === 'transferidos' || type === 'movimentadosMulti')) {
             content += `<hr class="student-separator">`;
        }
    });

    resultPanelElement.insertAdjacentHTML('beforeend', content);
}

// --- Funções de Autenticação ---
showRegisterLink.addEventListener('click', (e) => {
    e.preventDefault(); loginForm.style.display = 'none'; registerForm.style.display = 'block';
    loginErrorDisplay.textContent = ''; registerErrorDisplay.textContent = '';
});

showLoginLink.addEventListener('click', (e) => {
    e.preventDefault(); registerForm.style.display = 'none'; loginForm.style.display = 'block';
    loginErrorDisplay.textContent = ''; registerErrorDisplay.textContent = '';
});

registerButton.addEventListener('click', async () => {
    const email = registerEmailInput.value; const password = registerPasswordInput.value; registerErrorDisplay.textContent = '';
    try {
        await firebase.auth().createUserWithEmailAndPassword(email, password);
        alert('Cadastro realizado com sucesso! Você será logado automaticamente.');
    }
    catch (error) {
        console.error('Erro no cadastro:', error); let errorMessage = 'Erro ao cadastrar. Tente novamente.';
        if (error.code === 'auth/email-already-in-use') { errorMessage = 'E-mail já cadastrado. Tente fazer login ou use outro e-mail.'; }
        else if (error.code === 'auth/weak-password') { errorMessage = 'Senha muito fraca. Mínimo de 6 caracteres.'; }
        else if (error.code === 'auth/invalid-email') { errorMessage = 'E-mail inválido.'; }
        registerErrorDisplay.textContent = errorMessage;
    }
});

loginButton.addEventListener('click', async () => {
    const email = loginEmailInput.value; const password = loginPasswordInput.value; loginErrorDisplay.textContent = '';
    try {
        await firebase.auth().signInWithEmailAndPassword(email, password);
    }
    catch (error) {
        console.error('Erro no login:', error); let errorMessage = 'E-mail ou senha incorretos. Tente novamente.';
        if (error.code === 'auth/user-not-found') { errorMessage = 'Usuário não encontrado. Cadastre-se.'; }
        else if (error.code === 'auth/wrong-password') { errorMessage = 'Senha incorreta.'; }
        else if (error.code === 'auth/invalid-email') { errorMessage = 'E-mail inválido.'; }
        loginErrorDisplay.textContent = errorMessage;
    }
});

logoutButton.addEventListener('click', async () => {
    try {
        await firebase.auth().signOut();
    }
    catch (error) {
        console.error('Erro ao fazer logout:', error);
        alert('Não foi possível sair. Tente novamente.');
    }
});

firebase.auth().onAuthStateChanged((user) => {
    if (user) {
        userEmailDisplay.textContent = user.email; userInfo.style.display = 'block'; authSection.style.display = 'block';
        loginForm.style.display = 'none'; registerForm.style.display = 'none';
        mainContentArea.style.display = 'block'; console.log('Usuário logado:', user.email);
    } else {
        userInfo.style.display = 'none'; authSection.style.display = 'block'; loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        mainContentArea.style.display = 'none'; console.log('Nenhum usuário logado.');
    }
});


// --- Funções de Importação (todas AJUSTADAS para Batched Writes e Progresso Percentual) ---

// --- Função para Importar Dados Gerais ---
importButtonGeral.addEventListener('click', () => {
    const file = fileInputGeral.files[0];
    if (!file) { importStatusGeral.textContent = 'Por favor, selecione um arquivo XLSX ou CSV para a Base Geral.'; return; }
    importStatusGeral.textContent = 'Iniciando importação de dados gerais... 0.00%'; // Inicializa o percentual
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: null });
            if (rawJson.length === 0) { importStatusGeral.textContent = 'Erro: O arquivo da Base Geral está vazio ou não pôde ser lido.'; console.error("Arquivo Base Geral vazio ou sem dados."); return; }
            const headers = rawJson[0].map(header => {
                if (typeof header === 'string') return normalizeString(header);
                return normalizeString(String(header || ''));
            }).filter(header => header !== '');
            const dataRows = rawJson.slice(1);
            let importedCount = 0; let autoIdImportedCount = 0; let errorCount = 0;
            const BATCH_SIZE = 400; let batch = db.batch(); let batchCounter = 0;
            for (let i = 0; i < dataRows.length; i++) {
                const row = dataRows[i]; const obj = {};
                headers.forEach((header, index) => { if (header) obj[header] = row[index] === undefined || row[index] === null ? '' : row[index]; });
                const studentName = obj['ESTUDANTE_NOME'] || ''; const studentNameNormalized = normalizeString(studentName);
                const nameTokens = studentNameNormalized.split('_').filter(token => token.length > 1);
                const cpfRaw = obj['ESTUDANTE_CPF'];
                const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;

                const alunoData = {};
                for (const key in obj) {
                    let value = obj[key];
                    if (typeof value === 'string') value = value.trim();
                    if (['NIS', 'CEP', 'CODIGO_INEP_DA_ESCOLA', 'NUMERO', 'CONTA_CAIXA'].includes(key)) value = String(value).replace(/\D/g, '');
                    alunoData[key] = value || '';
                }

                if (cpfCleaned && cpfCleaned.length === 11) {
                    alunoData['ESTUDANTE_CPF'] = cpfCleaned;
                } else {
                    alunoData['ESTUDANTE_CPF'] = '';
                }

                alunoData['ESTUDANTE_NOME_NORMALIZED'] = studentNameNormalized;
                alunoData['ESTUDANTE_NOME_TOKENS'] = nameTokens;

                if (cpfCleaned && cpfCleaned.length === 11) {
                    const docRef = db.collection(COLLECTION_GERAL).doc(cpfCleaned);
                    batch.set(docRef, alunoData, { merge: true });
                    importedCount++;
                } else {
                    let reason = '';
                    if (cpfCleaned === null || cpfCleaned === '') reason = 'CPF ausente ou nulo.';
                    else if (cpfCleaned.length !== 11) reason = `CPF com ${cpfCleaned.length} dígitos (esperado 11): ${cpfCleaned}`;
                    else reason = `Problema desconhecido com CPF: ${cpfCleaned}`;
                    console.warn(`Linha ${i + 2} ignorada por CPF inválido/ausente (${reason}) na Base Geral. Tentando importar com ID automático. Dados da linha:`, obj);
                    alunoData['CPF_ORIGINAL'] = cpfRaw || ''; // Corrigido de CPF_ORIGINAL_EM para CPF_ORIGINAL
                    batch.set(db.collection(COLLECTION_GERAL).doc(), alunoData);
                    autoIdImportedCount++;
                }
                batchCounter++;
                if (batchCounter === BATCH_SIZE || i === dataRows.length - 1) {
                    try {
                        await batch.commit();
                        const percent = ((i + 1) / dataRows.length * 100).toFixed(2);
                        importStatusGeral.textContent = `Importando dados gerais: ${percent}% (${i + 1}/${dataRows.length} processados)`;
                        batch = db.batch(); batchCounter = 0;
                    } catch (error) { console.error(`Erro ao enviar lote para a Base Geral (Linha ${i + 2}):`, error); errorCount += batchCounter; batch = db.batch(); batchCounter = 0; }
                }
            }
            importStatusGeral.textContent = `Importação da Base Geral concluída. ${importedCount} alunos (com CPF) importados/atualizados, ${autoIdImportedCount} alunos (sem CPF) importados, ${errorCount} falhas na importação.`;
        } catch (parseError) { importStatusGeral.textContent = `Erro ao ler o arquivo da Base Geral: ${parseError.message}. Verifique o formato do arquivo e o cabeçalho das colunas.`; console.error("Erro no FileReader/XLSX.read (Base Geral):", parseError); }
    };
    reader.onerror = (error) => { importStatusGeral.textContent = `Erro ao carregar o arquivo da Base Geral: ${error.message}`; console.error("Erro no FileReader (Base Geral):", error); };
    reader.readAsArrayBuffer(file);
});

// --- Função para Importar Dados Ensino Médio ---
importButtonEM.addEventListener('click', () => {
    const file = fileInputEM.files[0];
    if (!file) { importStatusEM.textContent = 'Por favor, selecione um arquivo XLSX ou CSV para os Dados do Ensino Médio e EJA.'; return; }
    importStatusEM.textContent = 'Iniciando importação de dados do Ensino Médio e EJA... 0.00%'; // Inicializa o percentual
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: null });
            if (rawJson.length === 0) { importStatusEM.textContent = 'Erro: O arquivo dos Dados do Ensino Médio e EJA está vazio ou não pôde ser lido.'; console.error("Arquivo Ensino Médio e EJA vazio ou sem dados."); return; }

            // Captura a data de atualização da primeira linha, primeira célula (A1)
            let dataAtualizacaoEMLocal = '';
            if (rawJson[0] && rawJson[0][0]) {
                const dateMatch = String(rawJson[0][0]).match(/(\d{2}\/\d{2}\/\d{4})/);
                if (dateMatch) {
                    dataAtualizacaoEMLocal = `Atualizado em: ${dateMatch[0]}`;
                } else {
                    dataAtualizacaoEMLocal = '';
                }
            } else {
                dataAtualizacaoEMLocal = '';
            }
            dataAtualizacaoEM = dataAtualizacaoEMLocal;

            const headers = rawJson[1].map(header => {
                if (typeof header === 'string') return normalizeString(header);
                return normalizeString(String(header || ''));
            });
            const dataRows = rawJson.slice(2);
            let importedCount = 0; let autoIdImportedCount = 0; let errorCount = 0;
            const BATCH_SIZE = 400; let batch = db.batch(); let batchCounter = 0;
            for (let i = 0; i < dataRows.length; i++) {
                const row = dataRows[i]; const obj = {};
                headers.forEach((header, index) => { if (header) obj[header] = row[index] === undefined || row[index] === null ? '' : row[index]; });
                const cpfRaw = obj['CPF']; const studentName = obj['NOME'] || '';
                const studentNameNormalized = normalizeString(studentName); const nameTokens = studentNameNormalized.split('_').filter(token => token.length > 1);
                const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;
                const alunoData = {};
                for (const key in obj) {
                    if (key === 'CPF') continue;
                    let value = obj[key]; if (typeof value === 'string') value = value.trim();
                    if (['NIS', 'CEP', 'CODIGO_INEP_DA_ESCOOLA', 'NUMERO', 'CONTA_CAIXA'].includes(key)) value = String(value).replace(/\D/g, '');
                    alunoData[key] = value || '';
                }

                alunoData['DATA_DA_AVALIACAO'] = obj['DATA_DA_AVALIACAO'] || '';
                alunoData['DESCRICAO'] = obj['DESCRICAO'] || '';
                alunoData['CODIGO_ETAPA_ENSINO'] = obj['CODIGO_ETAPA_ENSINO'] || '';
                alunoData['DETALHAMENTO'] = obj['DETALHAMENTO'] || obj['DETALHES'] || '';

                alunoData['NOME_ALUNO_NORMALIZED'] = studentNameNormalized; alunoData['NOME_ALUNO_TOKENS'] = nameTokens;
                alunoData['DATA_IMPORTACAO_ARQUIVO'] = dataAtualizacaoEM;


                if (cpfCleaned && cpfCleaned.length === 11) {
                    const docRef = db.collection(COLLECTION_EM).doc(`EM-${cpfCleaned}`); batch.set(docRef, alunoData, { merge: true });
                    importedCount++;
                } else {
                    let reason = '';
                    if (cpfCleaned === null || cpfCleaned === '') reason = 'CPF ausente ou nulo.';
                    else if (cpfCleaned.length !== 11) reason = `CPF com ${cpfCleaned.length} dígitos (esperado 11): ${cpfCleaned}`;
                    else reason = `Problema desconhecido com CPF: ${cpfCleaned}`;
                    console.warn(`Linha ${i + 3} ignorada por CPF inválido/ausente (${reason}) nos Dados do Ensino Médio e EJA. Tentando importar com ID automático. Dados da linha:`, obj);
                    alunoData['CPF_ORIGINAL_EM'] = cpfRaw || '';
                    batch.set(db.collection(COLLECTION_EM).doc(), alunoData); autoIdImportedCount++;
                }
                batchCounter++;
                if (batchCounter === BATCH_SIZE || i === dataRows.length - 1) {
                    try {
                        await batch.commit();
                        const percent = ((i + 1) / dataRows.length * 100).toFixed(2);
                        importStatusEM.textContent = `Importando dados EM: ${percent}% (${i + 1}/${dataRows.length} processados)`;
                        batch = db.batch(); batchCounter = 0;
                    } catch (error) { console.error(`Erro ao enviar lote para os Dados do Ensino Médio e EJA (Linha ${i + 3}):`, error); errorCount += batchCounter; batch = db.batch(); batchCounter = 0; }
                }
            }
            importStatusEM.textContent = `Importação dos Dados do Ensino Médio e EJA concluída. ${importedCount} alunos (com CPF) importados/atualizados, ${autoIdImportedCount} alunos (sem CPF) importados, ${errorCount} falhas na importação. Data do arquivo: ${dataAtualizacaoEM}.`;
        } catch (parseError) { importStatusEM.textContent = `Erro ao ler o arquivo dos Dados do Ensino Médio e EJA: ${parseError.message}. Verifique o formato do arquivo e o cabeçalho das colunas.`; console.error("Erro no FileReader/XLSX.read (Ensino Médio e EJA):", parseError); }
    };
    reader.onerror = (error) => { importStatusEM.textContent = `Erro ao carregar o arquivo dos Dados do Ensino Médio e EJA: ${error.message}`; console.error("Erro no FileReader (Ensino Médio e EJA):", error); };
    reader.readAsArrayBuffer(file);
});

// --- Função para Importar Dados de Frequência (Formato HL - AJUSTADA para Batched Writes e Progresso Percentual) ---
importButtonFrequenciaHL.addEventListener('click', () => {
    const file = fileInputFrequenciaHL.files[0];
    if (!file) { importStatusFrequenciaHL.textContent = 'Por favor, selecione um arquivo XLSX ou CSV para a Frequência (Formato HL).'; return; }
    importStatusFrequenciaHL.textContent = 'Iniciando importação de dados de Frequência (Formato HL)... 0.00%'; // Inicializa o percentual
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: null });
            if (rawJson.length < 2) { importStatusFrequenciaHL.textContent = 'Erro: O arquivo de Frequência (HL) está vazio ou não tem dados suficientes.'; console.error("Arquivo de Frequência (HL) vazio ou sem dados."); return; }
            const headers = rawJson[0].map(header => {
                if (typeof header === 'string') return normalizeString(header);
                return normalizeString(String(header || ''));
            });
            const dataRows = rawJson.slice(1);
            const studentsFrequenciaData = {};
            for (let i = 0; i < dataRows.length; i++) {
                const row = dataRows[i]; const obj = {};
                headers.forEach((header, index) => { if (header) obj[header] = row[index] === undefined || row[index] === null ? '' : row[index]; });
                const cpfRaw = obj['ESTUDANTE_CPF']; const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;
                if (!cpfCleaned || cpfCleaned.length !== 11) { console.warn(`Linha ${i + 2} ignorada por CPF inválido/ausente (${cpfRaw}) na Frequência (HL). Dados da linha:`, obj); continue; }
                if (!studentsFrequenciaData[cpfCleaned]) {
                    studentsFrequenciaData[cpfCleaned] = {
                        ESTUDANTE_CPF: cpfCleaned, ESTUDANTE_NOME: obj['ESTUDANTE_NOME'] || '',
                        CO_ENTIDADE: obj['CO_ENTIDADE'] || '', NO_ENTIDADE: obj['NO_ENTIDADE'] || '',
                        NU_ANO_MATRICULA: obj['NU_ANO_MATRICULA'] || '', ESTUDANTE_MATRICULA_ATIVA: obj['ESTUDANTE_MATRICULA_ATIVA'] || '',
                        ANO_REFERENCIA: obj['ANO_REFERENCIA'] || '', FREQUENCIA_MESES: {},
                        HL_PRESENTE_TOTAL: 0, HL_OFERTADA_TOTAL: 0, NUM_MESES_COM_DADOS: 0
                    };
                    const studentNameNormalized = normalizeString(obj['ESTUDANTE_NOME'] || '');
                    studentsFrequenciaData[cpfCleaned]['NOME_ALUNO_NORMALIZED_FREQ'] = studentNameNormalized;
                    studentsFrequenciaData[cpfCleaned]['NOME_ALUNO_TOKENS_FREQ'] = studentNameNormalized.split('_').filter(token => token.length > 1);
                }
                const mesReferencia = obj['MES_REFERENCIA']; const hlPresente = parseFloat(obj['HL_PRESENTE_PERIODO']);
                const hlOfertada = parseFloat(obj['HL_OFERTADA_PERIODO']);
                if (mesReferencia && !isNaN(hlPresente) && !isNaN(hlOfertada) && hlOfertada > 0) {
                    const percentual = (hlPresente / hlOfertada) * 100;
                    const mesAbbr = monthsOrder[parseInt(mesReferencia) - 1];
                    if (mesAbbr) {
                        studentsFrequenciaData[cpfCleaned].FREQUENCIA_MESES[`${mesAbbr}_PERCENTUAL`] = percentual.toFixed(2) + '%';
                        studentsFrequenciaData[cpfCleaned].HL_PRESENTE_TOTAL += hlPresente;
                        studentsFrequenciaData[cpfCleaned].HL_OFERTADA_TOTAL += hlOfertada;
                        if (hlPresente > 0 || hlOfertada > 0) studentsFrequenciaData[cpfCleaned].NUM_MESES_COM_DADOS++;
                    }
                } else { console.warn(`Dados de frequência inválidos para CPF ${cpfCleaned} no mês ${mesReferencia} (Linha ${i + 2}).`); }
                // Atualiza o progresso durante o processamento das linhas do arquivo
                const fileProcessPercent = ((i + 1) / dataRows.length * 100).toFixed(2);
                importStatusFrequenciaHL.textContent = `Processando Frequência (HL) do arquivo: ${fileProcessPercent}% (${i + 1}/${dataRows.length} linhas lidas)`;
            }
            let importedCount = 0; let errorCount = 0;
            const studentsToImport = Object.values(studentsFrequenciaData);
            studentsToImport.forEach(studentData => {
                if (studentData.HL_OFERTADA_TOTAL > 0) studentData.ACUMULADO_PERCENTUAL = ((studentData.HL_PRESENTE_TOTAL / studentData.HL_OFERTADA_TOTAL) * 100).toFixed(2) + '%';
                else studentData.ACUMULADO_PERCENTUAL = '0.00%';
                if (studentData.ACUMULADO_PERCENTUAL && parseFloat(studentData.ACUMULADO_PERCENTUAL) < 80) studentData.ACUMULADO_COLOR = 'red';
                else studentData.ACUMULADO_COLOR = 'green';
                delete studentData.HL_PRESENTE_TOTAL; delete studentData.HL_OFERTADA_TOTAL; delete studentData.NUM_MESES_COM_DADOS;
            });
            const BATCH_SIZE = 400; let batch = db.batch(); let batchCounter = 0;
            for (let i = 0; i < studentsToImport.length; i++) {
                const studentData = studentsToImport[i];
                // Adicionando prefixo 'FREQ-HL-'
                const docRef = db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-HL-${studentData.ESTUDANTE_CPF}`);
                batch.set(docRef, studentData, { merge: true }); importedCount++;
                batchCounter++;
                if (batchCounter === BATCH_SIZE || i === studentsToImport.length - 1) {
                    try {
                        await batch.commit();
                        const percent = ((i + 1) / studentsToImport.length * 100).toFixed(2);
                        importStatusFrequenciaHL.textContent = `Importando dados Frequência (HL): ${percent}% (${i + 1}/${studentsToImport.length} processados)`;
                        batch = db.batch(); batchCounter = 0;
                    } catch (error) { console.error(`Erro ao enviar lote para a Frequência (HL) (Aluno CPF ${studentData.ESTUDANTE_CPF}):`, error); errorCount += batchCounter; batch = db.batch(); batchCounter = 0; }
                }
            }
            importStatusFrequenciaHL.textContent = `Importação de Frequência (HL) concluída. ${importedCount} alunos importados/atualizados, ${errorCount} falhas.`;
        } catch (parseError) { importStatusFrequenciaHL.textContent = `Erro ao ler o arquivo de Frequência (HL): ${parseError.message}. Verifique o formato do arquivo e o cabeçalho das colunas.`; console.error("Erro no FileReader/XLSX.read (Frequência HL):", parseError); }
    };
    reader.onerror = (error) => { importStatusFrequenciaHL.textContent = `Erro ao carregar o arquivo de Frequência (HL): ${error.message}`; console.error("Erro no FileReader (Frequência HL):", error); };
    reader.readAsArrayBuffer(file);
});

// --- NOVA FUNÇÃO: Importar Dados de Frequência (Formato Percentual - AJUSTADA para Progresso Percentual) ---
importButtonFrequenciaPercentual.addEventListener('click', () => {
    const file = fileInputFrequenciaPercentual.files[0];
    if (!file) { importStatusFrequenciaPercentual.textContent = 'Por favor, selecione um arquivo XLSX ou CSV para a Frequência (Percentual).'; return; }
    importStatusFrequenciaPercentual.textContent = 'Iniciando importação de dados de Frequência (Percentual)... 0.00%'; // Inicializa o percentual
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: null });

            if (rawJson.length < 2) {
                importStatusFrequenciaPercentual.textContent = 'Erro: O arquivo de Frequência (Percentual) está vazio ou não tem dados suficientes.';
                console.error("Arquivo de Frequência (Percentual) vazio ou sem dados.");
                return;
            }

            let dataAtualizacaoFrequenciaPercentualLocal = 'Não disponível';
            if (rawJson[0] && rawJson[0][0]) {
                const dateMatch = String(rawJson[0][0]).match(/(\d{2}\/\d{2}\/\d{4})/);
                if (dateMatch) {
                    dataAtualizacaoFrequenciaPercentualLocal = `Atualizado em: ${dateMatch[0]}`;
                } else {
                    dataAtualizacaoFrequenciaPercentualLocal = 'Data não encontrada na célula A1 da primeira linha.';
                }
            } else {
                dataAtualizacaoFrequenciaPercentualLocal = 'Data não encontrada na célula A1 da primeira linha.';
            }
            dataAtualizacaoFrequenciaPercentual = dataAtualizacaoFrequenciaPercentualLocal;

            const headers = rawJson[1].map(header => {
                if (typeof header === 'string') return normalizeString(header);
                return normalizeString(String(header || ''));
            }).filter(header => header !== '');

            const dataRows = rawJson.slice(2);

            const studentsFrequenciaData = {};

            for (let i = 0; i < dataRows.length; i++) {
                const row = dataRows[i]; const obj = {};
                headers.forEach((header, index) => { if (header) obj[header] = row[index] === undefined || row[index] === null ? '' : row[index]; });

                const cpfRaw = obj['CPF'];
                const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;

                if (!cpfCleaned || cpfCleaned.length !== 11) {
                    console.warn(`Linha ${i + 3} ignorada por CPF inválido/ausente (${cpfRaw}) na Frequência (Percentual). Dados da linha:`, obj);
                    continue;
                }

                if (!studentsFrequenciaData[cpfCleaned]) {
                    studentsFrequenciaData[cpfCleaned] = {
                        CPF: cpfCleaned, NOME: obj['NOME_DO_ESTUDANTE'] || '',
                        NOME_DO_ESTUDANTE: obj['NOME_DO_ESTUDANTE'] || '',
                        NIS: obj['NIS'] || '', INEP: obj['INEP'] || '', STATUS: obj['STATUS'] || '',
                        FREQUENCIA_MESES: {},
                        ACUMULADO_PERCENTUAL: '',
                        ACUMULADO_COLOR: 'black',
                        DATA_ATUALIZACAO_ARQUIVO: dataAtualizacaoFrequenciaPercentualLocal,
                    };
                    const studentNameNormalized = normalizeString(obj['NOME_DO_ESTUDANTE'] || '');
                    studentsFrequenciaData[cpfCleaned]['NOME_ALUNO_NORMALIZED_FREQ'] = studentNameNormalized;
                    studentsFrequenciaData[cpfCleaned]['NOME_ALUNO_TOKENS_FREQ'] = studentNameNormalized.split('_').filter(token => token.length > 1);
                }

                ['FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'AGO', 'SET', 'OUT', 'NOV'].forEach(mes => {
                    const percentual = obj[mes] || '-';
                    studentsFrequenciaData[cpfCleaned].FREQUENCIA_MESES[`${mes}_PERCENTUAL`] = String(percentual).trim();
                });

                const acumuladoPercentual = String(obj['ACUMULADO'] || '0%').trim();
                studentsFrequenciaData[cpfCleaned].ACUMULADO_PERCENTUAL = acumuladoPercentual;

                const numericAcumulado = parseFloat(acumuladoPercentual.replace('%', '').replace(',', '.'));
                if (!isNaN(numericAcumulado) && numericAcumulado < 80) {
                    studentsFrequenciaData[cpfCleaned].ACUMULADO_COLOR = 'red';
                } else {
                    studentsFrequenciaData[cpfCleaned].ACUMULADO_COLOR = 'green';
                }
                // Atualiza o progresso durante o processamento das linhas do arquivo
                const fileProcessPercent = ((i + 1) / dataRows.length * 100).toFixed(2);
                importStatusFrequenciaPercentual.textContent = `Processando Frequência (Percentual) do arquivo: ${fileProcessPercent}% (${i + 1}/${dataRows.length} linhas lidas)`;
            }

            let importedCount = 0; let errorCount = 0;
            const studentsToImport = Object.values(studentsFrequenciaData);
            const BATCH_SIZE = 400; let batch = db.batch(); let batchCounter = 0;

            for (let i = 0; i < studentsToImport.length; i++) {
                const studentData = studentsToImport[i];
                // Adicionando prefixo 'FREQ-PD-'
                const docRef = db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-PD-${studentData.CPF}`);
                batch.set(docRef, studentData, { merge: true }); importedCount++;
                batchCounter++;
                if (batchCounter === BATCH_SIZE || i === studentsToImport.length - 1) {
                    try {
                        await batch.commit();
                        const percent = ((i + 1) / studentsToImport.length * 100).toFixed(2);
                        importStatusFrequenciaPercentual.textContent = `Importando dados Frequência (Percentual): ${percent}% (${i + 1}/${studentsToImport.length} processados)`;
                        batch = db.batch(); batchCounter = 0;
                    } catch (error) { console.error(`Erro ao enviar lote para a Frequência (Percentual) (Aluno CPF ${studentData.CPF}):`, error); errorCount += batchCounter; batch = db.batch(); batchCounter = 0; }
                }
            }
            importStatusFrequenciaPercentual.textContent = `Importação de Frequência (Percentual) concluída. ${importedCount} alunos importados/atualizados, ${errorCount} falhas. Data do arquivo: ${dataAtualizacaoFrequenciaPercentual}.`;
        } catch (parseError) { importStatusFrequenciaPercentual.textContent = `Erro ao ler o arquivo de Frequência (Percentual): ${parseError.message}. Verifique o formato do arquivo e o cabeçalho das colunas.`; console.error("Erro no FileReader/XLSX.read (Frequência Percentual):", parseError); }
    };
    reader.onerror = (error) => { importStatusFrequenciaPercentual.textContent = `Erro ao carregar o arquivo de Frequência (Percentual): ${error.message}`; console.error("Erro no FileReader (Frequência Percentual):", error); };
    reader.readAsArrayBuffer(file);
});

// --- Função para Importar Dados de Monitoramento de Pagamentos (AJUSTADA para Progresso Percentual) ---
importButtonPagamentos.addEventListener('click', () => {
    const file = fileInputPagamentos.files[0];
    if (!file) {
        importStatusPagamentos.textContent = 'Por favor, selecione um arquivo XLSX ou CSV para os Pagamentos.';
        return;
    }

    importStatusPagamentos.textContent = 'Iniciando importação de dados de Pagamentos... 0.00%'; // Inicializa o percentual

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            // ALTERADO: Usar raw: true para obter valores brutos da planilha
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

            if (rawJson.length < 3) {
                importStatusPagamentos.textContent = 'Erro: O arquivo de Pagamentos está vazio ou não tem dados suficientes (min. 3 linhas).';
                console.error("Arquivo de Pagamentos vazio ou sem dados (online code validation).");
                return;
            }

            // EXTRAÇÃO DE DATA (CÓDIGO ONLINE)
            if (rawJson[0] && rawJson[0][0]) {
                const dateMatch = String(rawJson[0][0]).match(/(\d{2}\/\d{2}\/\d{4})/);
                if (dateMatch) {
                    dataAtualizacaoPagamentos = `Processado em: ${dateMatch[0]}`;
                } else {
                    dataAtualizacaoPagamentos = 'Data não encontrada na célula A1 da primeira linha. Verifique a célula.';
                }
            } else {
                dataAtualizacaoPagamentos = 'Data não encontrada na célula A1 da primeira linha. Verifique a célula.';
            }

            const headers = rawJson[1].map(header => { // Cabeçalhos na SEGUNDA linha (índice 1)
                if (typeof header === 'string') return normalizeString(header);
                return normalizeString(String(header || ''));
            }).filter(header => header !== '');

            console.log("Cabeçalhos normalizados e filtrados (Pagamentos - Debug Online):", headers);

            const dataRows = rawJson.slice(2); // Dados começam da TERCEIRA linha (índice 2)

            const studentsPagamentosData = new Map(); // Usando Map para agregação mais robusta

            let processedRowNumber = 0;

            // --- FASE 1: AGREGAR DADOS DE PARCELAS EM MEMÓRIA POR ESTUDANTE ---
            for (const row of dataRows) {
                const obj = {};
                headers.forEach((header, index) => {
                    if (header) obj[header] = row[index] === undefined || row[index] === null ? '' : row[index];
                });

                const cpfRaw = obj['CPF'];
                const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;

                console.log(`DEBUG IMP: Processando Linha ${processedRowNumber + 3} - CPF Limpo: ${cpfCleaned}`);
                console.log("DEBUG IMP: Objeto da linha (obj):", obj);

                if (!cpfCleaned || cpfCleaned.length !== 11) {
                    console.warn(`Linha ${processedRowNumber + 3} ignorada por CPF inválido/ausente (${cpfRaw}) nos Pagamentos. Dados da linha:`, obj);
                    processedRowNumber++;
                    continue;
                }

                let studentEntry = studentsPagamentosData.get(cpfCleaned);
                if (!studentEntry) {
                    console.log(`DEBUG IMP: Inicializando estudante para CPF: ${cpfCleaned}`);
                    studentEntry = {
                        CPF: cpfCleaned,
                        NIS: obj['NIS'] || '',
                        NOME: obj['NOME'] || '',
                        CODIGO_MATRICULA_SGP: obj['CODIGO_MATRICULA_SGP'] || '',
                        CODIGO_INEP: obj['CODIGO_INEP'] || '',
                        NOME_DA_UNIDADE_DE_ENSINO: obj['NOME_DA_UNIDADE_DE_ENSINO'] || '',
                        MUNICIPIO_DA_UNIDADE_DE_ENSINO: obj['MUNICIPIO_DA_UNIDADE_DE_ENSINO'] || '',
                        ETAPA_ENSINO: obj['ETAPA_ENSINO'] || '',
                        REDE: obj['REDE'] || '',
                        NOME_ALUNO_NORMALIZED_PAG: normalizeString(obj['NOME'] || ''),
                        NOME_ALUNO_TOKENS_PAG: normalizeString(obj['NOME'] || '').split('_').filter(token => token.length > 1),
                        DATA_IMPORTACAO_ARQUIVO: dataAtualizacaoPagamentos,
                        PARCELAS: []
                    };
                    studentsPagamentosData.set(cpfCleaned, studentEntry);
                }

                const parcelaDetails = {
                    TIPO_DE_INCENTIVO: obj['TIPO_DE_INCENTIVO'] || '',
                    VALOR_DO_INCENTIVO: obj['VALOR_DO_INCENTIVO'] || '',
                    PERIODO_DE_REFERENCIA: obj['PERIODO_DE_REFERENCIA'] || '',
                    DATA_DE_ATUALIZACAO: obj['DATA_DE_ATUALIZACAO'] || '',
                    STATUS: obj['STATUS'] || '',
                    DATA_PREVISTA_PAGAMENTO: obj['DATA_PREVISTA_PAGAMENTO'] || '',
                    DESCRICAO_DE_SITUACAO_DA_PARCELA: obj['DESCRICAO_DE_SITUACAO_DA_PARCELA'] || '',
                    DETALHES_DO_PROCESSAMENTO_DA_PARCELA: obj['DETALHES_DO_PROCESSAMENTO_DA_PARCELA'] || '',
                    DESCRICAO_PROCESSAMENTO_FREQUENCIA: obj['DESCRICAO_PROCESSAMENTO_FREQUENCIA'] || '',
                    PENDENCIA_BANCARIA: obj['PENDENCIA_BANCARIA'] || '',
                    DESCRICAO_PENDENCIA_BANCARIA: obj['DESCRICAO_PENDENCIA_BANCARIA'] || ''
                };
                // Conversão específica para VALOR_DO_INCENTIVO se raw:true e ele for número (float) ou string com ponto
                if (typeof parcelaDetails.VALOR_DO_INCENTIVO === 'number') {
                    // Formata como moeda brasileira
                    parcelaDetails.VALOR_DO_INCENTIVO = `R$ ${parcelaDetails.VALOR_DO_INCENTIVO.toFixed(2).replace('.', ',')}`;
                } else if (typeof parcelaDetails.VALOR_DO_INCENTIVO === 'string') {
                    // Se for string e tiver ponto como separador decimal, substitui por vírgula para display
                    parcelaDetails.VALOR_DO_INCENTIVO = `R$ ${parcelaDetails.VALOR_DO_INCENTIVO.replace('.', ',')}`;
                } else {
                    parcelaDetails.VALOR_DO_INCENTIVO = `R$ 0,00`; // Default para caso não seja número nem string
                }


                console.log(`DEBUG IMP: Adicionando parcela ao CPF ${cpfCleaned} - Tipo: ${parcelaDetails.TIPO_DE_INCENTIVO}`);
                console.log("DEBUG IMP: Detalhes da Parcela (parcelaDetails):", parcelaDetails);
                studentEntry.PARCELAS.push(parcelaDetails);
                processedRowNumber++;
                // Atualiza o progresso durante o processamento das linhas do arquivo
                const fileProcessPercent = ((processedRowNumber) / dataRows.length * 100).toFixed(2);
                importStatusPagamentos.textContent = `Processando Pagamentos do arquivo: ${fileProcessPercent}% (${processedRowNumber}/${dataRows.length} linhas lidas)`;
            } // Fim do loop for (const row of dataRows)
            console.log("DEBUG IMP: Agregação studentsPagamentosData finalizada:", studentsPagamentosData);
            console.log("DEBUG IMP: Estudantes a serem salvos (Object.values ou Array.from(Map.values())):", Array.from(studentsPagamentosData.values()));

            // --- FASE 2: ORDENAR PARCELAS DE CADA ESTUDANTE EM MEMÓRIA ---
            const studentsToSave = Array.from(studentsPagamentosData.values());
            studentsToSave.forEach(student => {
                student.PARCELAS.sort((a, b) => {
                    const tipoA = String(a.TIPO_DE_INCENTIVO || '').trim();
                    const tipoB = String(b.TIPO_DE_INCENTIVO || '').trim();

                    // Prioridade 1: "Matrícula" sempre primeiro
                    if (tipoA === 'Matrícula' && tipoB !== 'Matrícula') return -1;
                    if (tipoA !== 'Matrícula' && tipoB === 'Matrícula') return 1;

                    // Prioridade 2: Ordenar por PERIODO_DE_REFERENCIA (numérico crescente) - NOVA LÓGICA
                    const periodoA = parseInt(a.PERIODO_DE_REFERENCIA, 10) || 0;
                    const periodoB = parseInt(b.PERIODO_DE_REFERENCIA, 10) || 0;

                    if (periodoA !== periodoB) {
                        return periodoA - periodoB;
                    }

                    // Critérios de desempate (mantidos da lógica anterior)
                    const dateA = a.DATA_PREVISTA_PAGAMENTO ? new Date(a.DATA_PREVISTA_PAGAMENTO.split('/').reverse().join('-')) : new Date(0);
                    const dateB = b.DATA_PREVISTA_PAGAMENTO ? new Date(b.DATA_PREVISTA_PAGAMENTO.split('/').reverse().join('-')) : new Date(0);

                    if (dateA.getTime() !== dateB.getTime()) {
                        return dateA.getTime() - dateB.getTime();
                    }

                    // Se as datas são iguais (ou ambas inválidas), usar ordem customizada de Tipos de Incentivo
                    const orderMap = {
                        'Matrícula': 0,
                        'Frequência': 1,
                        'Incentivo Conclusão': 2,
                        'ENEM': 3,
                    };
                    const orderA = orderMap[tipoA] !== undefined ? orderMap[tipoA] : 99;
                    const orderB = orderMap[tipoB] !== undefined ? orderMap[tipoB] : 99;

                    return orderA - orderB;
                });
            });

            // --- FASE 3: SALVAR DADOS AGREGADOS E ORDENADOS NO FIRESTORE USANDO BATCH ---
            const BATCH_SIZE = 400;
            let batch = db.batch();
            let currentBatchCount = 0;
            let importedCount = 0;
            let errorCount = 0;

            for (let i = 0; i < studentsToSave.length; i++) {
                const studentData = studentsToSave[i];
                // Adicionando prefixo 'PAG-'
                const docRef = db.collection(COLLECTION_PAGAMENTOS).doc(`PAG-${studentData.CPF}`);
                batch.delete(docRef); // DELETA o documento existente
                batch.set(docRef, studentData); // RECria o documento com a estrutura correta (sem merge, cria do zero)

                // ACRESCENTADO: Log do objeto studentData COMPLETO antes de ser salvo no batch
                console.log(`DEBUG IMP FINAL SAVE - CPF: ${studentData.CPF}, Objeto Completo:`, studentData);

                currentBatchCount++;

                if (currentBatchCount === BATCH_SIZE || i === studentsToSave.length - 1) {
                    try {
                        await batch.commit();
                        importedCount += currentBatchCount;
                        const percent = ((i + 1) / studentsToSave.length * 100).toFixed(2);
                        importStatusPagamentos.textContent = `Importando dados Pagamentos: ${percent}% (${importedCount} importados, ${errorCount} falhas)`;
                        batch = db.batch();
                        currentBatchCount = 0;
                    } catch (error) {
                        console.error(`Erro ao enviar lote para Pagamentos (batch commit - delete/set):`, error);
                        errorCount += currentBatchCount;
                        batch = db.batch();
                        currentBatchCount = 0;
                    }
                }
            }

            importStatusPagamentos.textContent = `Importação de Pagamentos concluída. ${importedCount} alunos importados/atualizados, ${errorCount} falhas. Data do arquivo: ${dataAtualizacaoPagamentos}.`;
        } catch (parseError) {
            importStatusPagamentos.textContent = `Erro ao ler o arquivo de Pagamentos: ${parseError.message}. Verifique o formato do arquivo e o cabeçalho das colunas.`;
            console.error("Erro no FileReader/XLSX.read (Pagamentos):", parseError);
        }
    };

    reader.onerror = (error) => {
        importStatusPagamentos.textContent = `Erro ao carregar o arquivo de Pagamentos: ${error.message}`;
        console.error("Erro no FileReader (Pagamentos):", error);
    };

    reader.readAsArrayBuffer(file);
});


// --- NOVA FUNÇÃO: Importar Dados de Estudantes Transferidos (AJUSTADA para Progresso Percentual) ---
importButtonTransferidos.addEventListener('click', () => {
    const file = fileInputTransferidos.files[0];
    if (!file) { importStatusTransferidos.textContent = 'Por favor, selecione um arquivo XLSX ou CSV para os Estudantes Transferidos.'; return; }
    importStatusTransferidos.textContent = 'Iniciando importação de dados de Transferidos... 0.00%'; // Inicializa o percentual
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: null });

            if (rawJson.length < 1) {
                importStatusTransferidos.textContent = 'Erro: O arquivo de Transferidos está vazio ou não pôde ser lido.';
                console.error("Arquivo de Transferidos vazio ou sem dados.");
                return;
            }

            const headers = rawJson[0].map(header => {
                if (typeof header === 'string') return normalizeString(header);
                return normalizeString(String(header || ''));
            }).filter(header => header !== '');

            const dataRows = rawJson.slice(1);
            let importedCount = 0;
            let autoIdImportedCount = 0;
            let errorCount = 0;
            const BATCH_SIZE = 400;
            let batch = db.batch();
            let batchCounter = 0;

            for (let i = 0; i < dataRows.length; i++) {
                const row = dataRows[i];
                const obj = {};
                headers.forEach((header, index) => {
                    if (header) obj[header] = row[index] === undefined || row[index] === null ? '' : row[index];
                });

                const studentName = obj['NOME'] || '';
                const studentNameNormalized = normalizeString(studentName);
                const nameTokens = studentNameNormalized.split('_').filter(token => token.length > 1);

                const cpfRaw = obj['CPF'];
                const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;

                const alunoData = {};
                for (const key in obj) {
                    if (key === 'CPF') continue;
                    let value = obj[key];
                    if (typeof value === 'string') value = value.trim();
                    alunoData[key] = value || '';
                }
                alunoData['NOME_ALUNO_NORMALIZED_TRANSF'] = studentNameNormalized;
                alunoData['NOME_ALUNO_TOKENS_TRANSF'] = nameTokens;

                if (cpfCleaned && cpfCleaned.length === 11) {
                    // Adicionando prefixo 'TRANSF-'
                    const docRef = db.collection(COLLECTION_TRANSFERIDOS).doc(`TRANSF-${cpfCleaned}`);
                    batch.set(docRef, alunoData, { merge: true });
                    importedCount++;
                } else {
                    let reason = '';
                    if (cpfCleaned === null || cpfCleaned === '') reason = 'CPF ausente ou nulo.';
                    else if (cpfCleaned.length !== 11) reason = `CPF com ${cpfCleaned.length} dígitos (esperado 11): ${cpfCleaned}`;
                    else reason = `Problema desconhecido com CPF: ${cpfCleaned}`;
                    console.warn(`Linha ${i + 2} ignorada por CPF inválido/ausente (${reason}) em Transferidos. Tentando importar com ID automático. Dados da linha:`, obj);
                    alunoData['CPF_ORIGINAL_TRANSFERIDOS'] = cpfRaw || '';
                    batch.set(db.collection(COLLECTION_TRANSFERIDOS).doc(), alunoData);
                    autoIdImportedCount++;
                }
                batchCounter++;

                if (batchCounter === BATCH_SIZE || i === dataRows.length - 1) {
                    try {
                        await batch.commit();
                        const percent = ((i + 1) / dataRows.length * 100).toFixed(2);
                        importStatusTransferidos.textContent = `Importando dados Transferidos: ${percent}% (${i + 1}/${dataRows.length} processados)`;
                        batch = db.batch();
                        batchCounter = 0;
                    } catch (error) {
                        console.error(`Erro ao enviar lote para Transferidos (Linha ${i + 2}):`, error);
                        errorCount += batchCounter;
                        batch = db.batch();
                        batchCounter = 0;
                    }
                }
            }
            importStatusTransferidos.textContent = `Importação de Estudantes Transferidos concluída. ${importedCount} alunos (com CPF) importados/atualizados, ${autoIdImportedCount} alunos (sem CPF) importados, ${errorCount} falhas na importação.`;
        } catch (parseError) {
            importStatusTransferidos.textContent = `Erro ao ler o arquivo de Transferidos: ${parseError.message}. Verifique o formato do arquivo e o cabeçalho das colunas.`;
            console.error("Erro no FileReader/XLSX.read (Transferidos):", parseError);
        }
    };
    reader.onerror = (error) => { importStatusTransferidos.textContent = `Erro ao carregar o arquivo de Transferidos: ${error.message}`; console.error("Erro no FileReader (Transferidos):", error); };
    reader.readAsArrayBuffer(file);
});


// --- Funções de Consulta (todas unificadas e AJUSTADAS para Prefixos de ID) ---
queryButton.addEventListener('click', async () => {
    const cpf = cpfInput.value.replace(/\D/g, '');

    // Limpa o conteúdo dinâmico (mantendo o título fixo) E adiciona a mensagem "Consultando..."
    clearPanelContent(queryResultGeral);
    queryResultGeral.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultEM);
    queryResultEM.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultFrequencia);
    queryResultFrequencia.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultPagamentos);
    queryResultPagamentos.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultTransferidos);
    queryResultTransferidos.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultMovimentadosMulti); // LIMPA NOVO PAINEL
    queryResultMovimentadosMulti.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');

    if (!cpf || cpf.length !== 11) {
        // Limpa novamente (removendo o "Consultando...") e adiciona a mensagem de erro
        clearPanelContent(queryResultGeral);
        queryResultGeral.insertAdjacentHTML('beforeend', '<p class="missing-cpf-message">Por favor, digite um CPF válido (11 dígitos numéricos).</p>');
        clearPanelContent(queryResultEM);
        queryResultEM.insertAdjacentHTML('beforeend', '<p class="missing-cpf-message">Por favor, digite um CPF válido (11 dígitos numéricos).</p>');
        clearPanelContent(queryResultFrequencia);
        queryResultFrequencia.insertAdjacentHTML('beforeend', '<p class="missing-cpf-message">Por favor, digite um CPF válido (11 dígitos numéricos).</p>');
        clearPanelContent(queryResultPagamentos);
        queryResultPagamentos.insertAdjacentHTML('beforeend', '<p class="missing-cpf-message">Por favor, digite um CPF válido (11 dígitos numéricos).</p>');
        clearPanelContent(queryResultTransferidos);
        queryResultTransferidos.insertAdjacentHTML('beforeend', '<p class="missing-cpf-message">Por favor, digite um CPF válido (11 dígitos numéricos).</p>');
        clearPanelContent(queryResultMovimentadosMulti); // LIMPA NOVO PAINEL
        queryResultMovimentadosMulti.insertAdjacentHTML('beforeend', '<p class="missing-cpf-message">Por favor, digite um CPF válido (11 dígitos numéricos).</p>');
        return;
    }

    // DECLARAR VARIÁVEIS COM 'let' ANTES DO BLOCO TRY
    let docGeral, resultsGeral;
    let docEM, resultsEM;
    let docFrequencia, resultsFrequencia;
    let docPagamentos, resultsPagamentos;
    let docTransferidos, resultsTransferidos;
    let docsMovimentadosMulti, resultsMovimentadosMulti; // NOVA VARIÁVEL

    try {
        // Consulta na coleção GERAL (sem prefixo)
        docGeral = await db.collection(COLLECTION_GERAL).doc(cpf).get();
        resultsGeral = docGeral.exists ? [{ id: docGeral.id, data: docGeral.data() }] : [];
        await displayResults(queryResultGeral, resultsGeral, 'geral');

        // Consulta na coleção EM (com prefixo EM-)
        docEM = await db.collection(COLLECTION_EM).doc(`EM-${cpf}`).get();
        resultsEM = docEM.exists ? [{ id: docEM.id, data: docEM.data() }] : [];
        await displayResults(queryResultEM, resultsEM, 'em', dataAtualizacaoEM);

        // Consulta na coleção Frequência (tentando ambos os prefixos: HL e PD)
        let foundFrequencia = false;
        docFrequencia = await db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-HL-${cpf}`).get();
        if (docFrequencia.exists) {
            foundFrequencia = true;
        } else {
            docFrequencia = await db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-PD-${cpf}`).get();
            if (docFrequencia.exists) {
                foundFrequencia = true;
            }
        }
        resultsFrequencia = foundFrequencia ? [{ id: docFrequencia.id, data: docFrequencia.data() }] : [];
        await displayResults(queryResultFrequencia, resultsFrequencia, 'frequencia', dataAtualizacaoFrequenciaPercentual || '');

        // Consulta na coleção Pagamentos (com prefixo PAG-)
        docPagamentos = await db.collection(COLLECTION_PAGAMENTOS).doc(`PAG-${cpf}`).get();
        resultsPagamentos = docPagamentos.exists ? [{ id: docPagamentos.id, data: docPagamentos.data() }] : [];
        await displayResults(queryResultPagamentos, resultsPagamentos, 'pagamentos', dataAtualizacaoPagamentos);

        // Consulta na coleção Transferidos (com prefixo TRANSF-)
        docTransferidos = await db.collection(COLLECTION_TRANSFERIDOS).doc(`TRANSF-${cpf}`).get();
        resultsTransferidos = docTransferidos.exists ? [{ id: docTransferidos.id, data: docTransferidos.data() }] : [];
        await displayResults(queryResultTransferidos, resultsTransferidos, 'transferidos');
        // Consulta na coleção Movimentados Múltiplas Matrículas (busca pelo campo ESTUDANTE_CPF)
        const snapshotMovMulti = await db.collection(COLLECTION_MOVIMENTADOS_MULTIMATRICULA)
                                            .where('ESTUDANTE_CPF', '==', cpf)
                                            .get();
        resultsMovimentadosMulti = snapshotMovMulti.docs.map(doc => ({ id: doc.id, data: doc.data() }));
        await displayResults(queryResultMovimentadosMulti, resultsMovimentadosMulti, 'movimentadosMulti'); // NOVO TIPO

    } catch (error) {
        console.error('Erro ao consultar CPF:', error);
        clearPanelContent(queryResultGeral);
        queryResultGeral.insertAdjacentHTML('beforeend', `<p>Erro ao consultar CPF: ${error.message}</p>`);
        clearPanelContent(queryResultEM);
        queryResultEM.insertAdjacentHTML('beforeend', `<p>Erro ao consultar CPF: ${error.message}</p>`);
        clearPanelContent(queryResultFrequencia);
        queryResultFrequencia.insertAdjacentHTML('beforeend', `<p>Erro ao consultar CPF: ${error.message}</p>`);
        clearPanelContent(queryResultPagamentos);
        queryResultPagamentos.insertAdjacentHTML('beforeend', `<p>Erro ao consultar CPF: ${error.message}</p>`);
        clearPanelContent(queryResultTransferidos);
        queryResultTransferidos.insertAdjacentHTML('beforeend', `<p>Erro ao consultar CPF: ${error.message}</p>`);
        clearPanelContent(queryResultMovimentadosMulti); // LIMPA NOVO PAINEL
        queryResultMovimentadosMulti.insertAdjacentHTML('beforeend', `<p>Erro ao consultar CPF: ${error.message}</p>`);
    }
});

queryByNameButton.addEventListener('click', async () => {
    const nameToQuery = nameInput.value.trim();

    // Limpa o conteúdo dinâmico (mantendo o título fixo) E adiciona a mensagem "Consultando..."
    clearPanelContent(queryResultGeral);
    queryResultGeral.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultEM);
    queryResultEM.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultFrequencia);
    queryResultFrequencia.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultPagamentos);
    queryResultPagamentos.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultTransferidos);
    queryResultTransferidos.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    clearPanelContent(queryResultMovimentadosMulti); // LIMPA NOVO PAINEL
    queryResultMovimentadosMulti.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');

    if (!nameToQuery) {
        // Limpa novamente (removendo o "Consultando...") e adiciona a mensagem de erro
        clearPanelContent(queryResultGeral);
        queryResultGeral.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome ou parte de um nome para consultar.</p>');
        clearPanelContent(queryResultEM);
        queryResultEM.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome ou parte de um nome para consultar.</p>');
        clearPanelContent(queryResultFrequencia);
        queryResultFrequencia.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome ou parte de um nome para consultar.</p>');
        clearPanelContent(queryResultPagamentos);
        queryResultPagamentos.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome ou parte de um nome para consultar.</p>');
        clearPanelContent(queryResultTransferidos);
        queryResultTransferidos.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome ou parte de um nome para consultar.</p>');
        clearPanelContent(queryResultMovimentadosMulti); // NOVO PAINEL
        queryResultMovimentadosMulti.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome ou parte de um nome para consultar.</p>');
        return;
    }

    // DECLARAR VARIÁVEIS COM 'let' ANTES DO BLOCO TRY
    let resultsGeral;
    let resultsEM;
    let resultsFrequencia;
    let resultsPagamentos;
    let resultsTransferidos;
    let docsMovimentadosMulti, resultsMovimentadosMulti; // NOVA VARIÁVEL

    try {
        const normalizedQuery = normalizeString(nameToQuery);
        const normalizedQueryTokens = normalizedQuery.split('_').filter(token => token.length > 1);

        if (normalizedQueryTokens.length === 0 && nameToQuery.length > 1) {
             // Limpa e exibe a mensagem de erro
             clearPanelContent(queryResultGeral);
             queryResultGeral.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome válido para pesquisa (pelo menos uma palavra com mais de uma letra).</p>');
             clearPanelContent(queryResultEM);
             queryResultEM.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome válido para pesquisa (pelo menos uma palavra com mais de uma letra).</p>');
             clearPanelContent(queryResultFrequencia);
             queryResultFrequencia.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome válido para pesquisa (pelo menos uma palavra com mais de uma letra).</p>');
             clearPanelContent(queryResultPagamentos);
             queryResultPagamentos.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome válido para pesquisa (pelo menos uma palavra com mais de uma letra).</p>');
             clearPanelContent(queryResultTransferidos);
             queryResultTransferidos.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome válido para pesquisa (pelo menos uma palavra com mais de uma letra).</p>');
             clearPanelContent(queryResultMovimentadosMulti); // NOVO PAINEL
             queryResultMovimentadosMulti.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome válido para pesquisa (pelo menos uma palavra com mais de uma letra).</p>');
             return;
        }


        // --- Função auxiliar para realizar a busca por nome em uma coleção ---
        const performNameSearch = async (collectionName, nameFieldNormalized, nameTokensField, isExactNameSearchContext) => {
            let snapshots = [];

            // Tenta buscar por nome exato primeiro
            const exactSnapshot = await db.collection(collectionName)
                                            .where(nameFieldNormalized, '==', normalizedQuery)
                                            .get();
            if (!exactSnapshot.empty) {
                snapshots.push(exactSnapshot);
                isExactNameSearchContext = true; // Força contexto de busca exata se encontrado
            } else {
                // Se não encontrou exato, busca por tokens
                const tokenPromises = normalizedQueryTokens.map(token => {
                    return db.collection(collectionName)
                                             .where(nameTokensField, 'array-contains', token)
                                             .get();
                });
                snapshots = await Promise.all(tokenPromises);
            }

            const allDocs = new Map();
            snapshots.forEach(snapshot => {
                snapshot.forEach(doc => {
                    // Cuidado: As buscas por nome aqui retornarão documentos com ID PREFIXADO.
                    // Se quisermos apenas o CPF para a assinatura, precisamos extraí-lo do ID se houver prefixo.
                    // Para evitar complexidade excessiva aqui e garantir que a desduplicação
                    // seja consistente em todo o processo (inclusive se documentos sem CPF forem importados),
                    // a assinatura deve usar dados do documento que sejam consistentes, não apenas o ID do documento,
                    // especialmente se o ID pode ser gerado automaticamente.
                    // O código atual já usa dados do documento para a assinatura, o que é ideal.
                    if (!allDocs.has(doc.id)) {
                        allDocs.set(doc.id, { id: doc.id, data: doc.data() });
                    }
                });
            });

            let studentDocs = Array.from(allDocs.values());

            const uniqueStudentsByData = [];
            const seenStudentsByData = new Set();
            studentDocs.forEach(student => {
                       // Criar uma "assinatura" do aluno para verificar duplicatas com base nos dados
                       // Importante: A desduplicação por nome, data de nascimento, mãe e NIS é robusta
                       // e não depende do formato do ID do documento.
                       const studentNameForSignature = student.data['ESTUDANTE_NOME'] || student.data['NOME'] || '';
                       const studentBirthDateForSignature = student.data['ESTUDANTE_DT_NASCIMENTO'] || student.data['DATA_DE_NASCIMENTO'] || '';
                       const studentMotherNameForSignature = student.data['ESTUDANTE_MAE_NOME'] || '';
                       const studentNISForSignature = student.data['ESTUDANTE_NU_NIS'] || student.data['NIS'] || '';


                       const studentSignature = `${studentNameForSignature}-${studentBirthDateForSignature}-${studentMotherNameForSignature}-${studentNISForSignature}`;

                if (!seenStudentsByData.has(studentSignature)) {
                    seenStudentsByData.add(studentSignature);
                    uniqueStudentsByData.push(student);
                } else {
                    console.log(`Duplicata encontrada e ignorada para exibição para "${studentNameForSignature}" (ID: ${student.id}) na coleção ${collectionName}`);
                }
            });

            // Se a busca principal resultou em um nome exato, retorne apenas esses resultados.
            // Isso evita que a busca por tokens traga resultados irrelevantes quando um nome exato é encontrado.
            if (isExactNameSearchContext) {
                return uniqueStudentsByData;
            }
            return uniqueStudentsByData;
        };


        // --- Determina se a busca principal é por nome exato ---
        // Este é um pré-check para otimizar, se um nome exato for encontrado em alguma coleção,
        // as buscas por token nas outras coleções podem ser ignoradas ou filtradas de forma diferente
        // para não trazer resultados muito amplos.
        // Por enquanto, vamos manter como estava, buscando em todas e deixando a função performNameSearch decidir.
        let isOverallExactNameSearch = false;
        // Exemplo de como poderia ser usado se quiséssemos um comportamento mais estrito para "exato":
        // const tempExactSnapshotGeral = await db.collection(COLLECTION_GERAL).where('ESTUDANTE_NOME_NORMALIZED', '==', normalizedQuery).limit(1).get();
        // if (!tempExactSnapshotGeral.empty) { isOverallExactNameSearch = true; }
        // ... e assim por diante para outras coleções.
        // Por agora, as funções performNameSearch já tratam isso internamente.


        resultsGeral = await performNameSearch(COLLECTION_GERAL, 'ESTUDANTE_NOME_NORMALIZED', 'ESTUDANTE_NOME_TOKENS', isOverallExactNameSearch);
        await displayResults(queryResultGeral, resultsGeral, 'geral');

        resultsEM = await performNameSearch(COLLECTION_EM, 'NOME_ALUNO_NORMALIZED', 'NOME_ALUNO_TOKENS', isOverallExactNameSearch);
        await displayResults(queryResultEM, resultsEM, 'em', dataAtualizacaoEM);

        resultsFrequencia = await performNameSearch(COLLECTION_FREQUENCIA, 'NOME_ALUNO_NORMALIZED_FREQ', 'NOME_ALUNO_TOKENS_FREQ', isOverallExactNameSearch);
        await displayResults(queryResultFrequencia, resultsFrequencia, 'frequencia', dataAtualizacaoFrequenciaPercentual || '');

        resultsPagamentos = await performNameSearch(COLLECTION_PAGAMENTOS, 'NOME_ALUNO_NORMALIZED_PAG', 'NOME_ALUNO_TOKENS_PAG', isOverallExactNameSearch);
        await displayResults(queryResultPagamentos, resultsPagamentos, 'pagamentos', dataAtualizacaoPagamentos);

        resultsTransferidos = await performNameSearch(COLLECTION_TRANSFERIDOS, 'NOME_ALUNO_NORMALIZED_TRANSF', 'NOME_ALUNO_TOKENS_TRANSF', isOverallExactNameSearch);
        await displayResults(queryResultTransferidos, resultsTransferidos, 'transferidos');

        resultsMovimentadosMulti = await performNameSearch(COLLECTION_MOVIMENTADOS_MULTIMATRICULA, 'ESTUDANTE_NOME_NORMALIZED_MOV_MM', 'ESTUDANTE_NOME_TOKENS_MOV_MM', isOverallExactNameSearch);
        await displayResults(queryResultMovimentadosMulti, resultsMovimentadosMulti, 'movimentadosMulti');


    } catch (error) {
        console.error('Erro ao consultar por nome:', error);
        clearPanelContent(queryResultGeral);
        queryResultGeral.insertAdjacentHTML('beforeend', `<p>Erro ao consultar por nome: ${error.message}</p>`);
        clearPanelContent(queryResultEM);
        queryResultEM.insertAdjacentHTML('beforeend', `<p>Erro ao consultar por nome: ${error.message}</p>`);
        clearPanelContent(queryResultFrequencia);
        queryResultFrequencia.insertAdjacentHTML('beforeend', `<p>Erro ao consultar por nome: ${error.message}</p>`);
        clearPanelContent(queryResultPagamentos);
        queryResultPagamentos.insertAdjacentHTML('beforeend', `<p>Erro ao consultar por nome: ${error.message}</p>`);
        clearPanelContent(queryResultTransferidos);
        queryResultTransferidos.insertAdjacentHTML('beforeend', `<p>Erro ao consultar por nome: ${error.message}</p>`);
    }
});

cpfInput.addEventListener('input', (event) => {
    event.target.value = event.target.value.replace(/\D/g, '');
});

// --- Função para Importar Dados de Estudantes Movimentados Múltiplas Matrículas IntraRede (DF) - Etapa 5 ---
importButtonMovimentadosMulti.addEventListener('click', () => {
    const file = fileInputMovimentadosMulti.files[0];
    if (!file) { importStatusMovimentadosMulti.textContent = 'Por favor, selecione um arquivo XLSX ou CSV para as Matrículas Movimentadas.'; return; }
    importStatusMovimentadosMulti.textContent = 'Iniciando importação de Matrículas Movimentadas... 0.00%';
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: null });

            if (rawJson.length < 1) {
                importStatusMovimentadosMulti.textContent = 'Erro: O arquivo de Matrículas Movimentadas está vazio ou não pôde ser lido.';
                console.error("Arquivo de Matrículas Movimentadas vazio ou sem dados.");
                return;
            }

            const headers = rawJson[0].map(header => {
                if (typeof header === 'string') return normalizeString(header);
                return normalizeString(String(header || ''));
            }).filter(header => header !== '');

            const dataRows = rawJson.slice(1);
            let importedCount = 0;
            let autoIdImportedCount = 0; // Menos provável de ser usado aqui, mas mantido por consistência
            let errorCount = 0;
            const BATCH_SIZE = 400;
            let batch = db.batch();
            let batchCounter = 0;

            for (let i = 0; i < dataRows.length; i++) {
                const row = dataRows[i];
                const obj = {};
                headers.forEach((header, index) => {
                    if (header) obj[header] = row[index] === undefined || row[index] === null ? '' : row[index];
                });

                const studentName = obj['ESTUDANTE_NOME'] || '';
                const studentNameNormalized = normalizeString(studentName);
                const nameTokens = studentNameNormalized.split('_').filter(token => token.length > 1);

                const cpfRaw = obj['ESTUDANTE_CPF'];
                const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;
                const idSgpMatricula = obj['ID_SGP_MATRICULA'] ? String(obj['ID_SGP_MATRICULA']).replace(/\D/g, '') : null; // Limpa ID_SGP_MATRICULA

                const matriculaData = {};
                for (const key in obj) {
                    let value = obj[key];
                    if (typeof value === 'string') value = value.trim();
                    matriculaData[key] = value || '';
                }
                // Adiciona campos para busca por nome
                matriculaData['ESTUDANTE_NOME_NORMALIZED_MOV_MM'] = studentNameNormalized;
                matriculaData['ESTUDANTE_NOME_TOKENS_MOV_MM'] = nameTokens;
                // Garante que o CPF esteja limpo nos dados também
                matriculaData['ESTUDANTE_CPF'] = cpfCleaned || '';


                // ID ÚNICO COMPOSTO: MOV-MM-{CPF}-{ID_SGP_MATRICULA}
                if (cpfCleaned && cpfCleaned.length === 11 && idSgpMatricula) {
                    const docId = `MOV-MM-${cpfCleaned}-${idSgpMatricula}`;
                    const docRef = db.collection(COLLECTION_MOVIMENTADOS_MULTIMATRICULA).doc(docId);
                    batch.set(docRef, matriculaData, { merge: true });
                    importedCount++;
                } else {
                    let reason = '';
                    if (!cpfCleaned || cpfCleaned.length !== 11) reason = 'CPF inválido/ausente.';
                    else if (!idSgpMatricula) reason = 'ID_SGP_MATRICULA ausente/inválido.';
                    console.warn(`Linha ${i + 2} ignorada por CPF ou ID_SGP_MATRICULA inválido/ausente (${cpfRaw}, ${obj['ID_SGP_MATRICULA']}) em Matrículas Movimentadas. Tentando importar com ID automático. Dados da linha:`, obj);
                    // Se não tiver CPF ou ID_SGP_MATRICULA, ainda assim tentar importar com ID automático para não perder a linha
                    matriculaData['CPF_ORIGINAL_MOV_MM'] = cpfRaw || '';
                    matriculaData['ID_SGP_MATRICULA_ORIGINAL_MOV_MM'] = obj['ID_SGP_MATRICULA'] || '';
                    batch.set(db.collection(COLLECTION_MOVIMENTADOS_MULTIMATRICULA).doc(), matriculaData);
                    autoIdImportedCount++;
                }
                batchCounter++;

                if (batchCounter === BATCH_SIZE || i === dataRows.length - 1) {
                    try {
                        await batch.commit();
                        const percent = ((i + 1) / dataRows.length * 100).toFixed(2);
                        importStatusMovimentadosMulti.textContent = `Importando Matrículas Movimentadas: ${percent}% (${i + 1}/${dataRows.length} processados)`;
                        batch = db.batch();
                        currentBatchCount = 0;
                    } catch (error) {
                        console.error(`Erro ao enviar lote para Matrículas Movimentadas (Linha ${i + 2}):`, error);
                        errorCount += batchCounter;
                        batch = db.batch();
                        currentBatchCount = 0;
                    }
                }
            }
            importStatusMovimentadosMulti.textContent = `Importação de Matrículas Movimentadas concluída. ${importedCount} matrículas (com CPF e ID_SGP_MATRICULA) importadas/atualizadas, ${autoIdImportedCount} matrículas (sem CPF/ID_SGP_MATRICULA) importadas, ${errorCount} falhas na importação.`;
        } catch (parseError) {
            importStatusMovimentadosMulti.textContent = `Erro ao ler o arquivo de Matrículas Movimentadas: ${parseError.message}. Verifique o formato do arquivo e o cabeçalho das colunas.`;
            console.error("Erro no FileReader/XLSX.read (Matrículas Movimentadas):", parseError);
        }
    };
    reader.onerror = (error) => { importStatusMovimentadosMulti.textContent = `Erro ao carregar o arquivo de Matrículas Movimentadas: ${error.message}`; console.error("Erro no FileReader (Matrículas Movimentadas):", error); };
    reader.readAsArrayBuffer(file);
});