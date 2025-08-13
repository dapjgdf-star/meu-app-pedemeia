// --- C:\Meus Projetos\meu-app-pedemeia\Web\script.js (VERSÃO COM FILTRO PALIATIVO) ---
// Este é o script principal que orquestra a aplicação e a interação com as abas.

// Importa funções do módulo accessManager.js para lidar com autenticação
import { initAuthListeners, updateAuthUI, loadAndCacheAllRegionaisData, populateRequestRegionais } from './acesso/accessManager.js';

// Sua configuração do Firebase (copie do console do Firebase)
const firebaseConfig = {
    apiKey: "AIzaSyD70XMzBv94Yoohu-WEzVh47FEHbkdOcP4",
    authDomain: "pedemeiaapp-seedf.firebaseapp.com",
    projectId: "dev",
    storageBucket: "pedemeiaapp-seedf.firebasestorage.app",
    messagingSenderId: "119365765842",
    appId: "1:119365765842:web:c2960d4578898aea067b0b",
    measurementId: "G-SN6VNLHLMJ"
};

// Inicialize o Firebase
const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// *** Conectar aos Emuladores Locais ***
db.useEmulator("127.0.0.1", 8080);
    firebase.auth().useEmulator("http://localhost:9099");
     

// --- ROTINA DE INICIALIZAÇÃO DA APLICAÇÃO ---
// Garante que os dados essenciais (regionais/escolas) sejam carregados antes de o usuário interagir.
(async () => {
    console.log("Iniciando carregamento dos dados de regionais...");
    // 1. Espera o 'mapa' de dados ser completamente carregado do Firestore.
    await loadAndCacheAllRegionaisData(db); 
    
    // 2. SOMENTE DEPOIS que os dados estiverem prontos, popula o formulário.
    populateRequestRegionais(); 
    console.log("Formulário de solicitação pronto para uso.");
})();


// --- Variáveis de Configuração do Firestore ---
const COLLECTION_GERAL = 'estudantes';
const COLLECTION_EM = 'estudantes_em_regular';
const COLLECTION_FREQUENCIA = 'estudantes_frequencia';
const COLLECTION_PAGAMENTOS = 'estudantes_pagamentos';
const COLLECTION_MOVIMENTADOS_MULTIMATRICULA = 'estudantes_movimentados_multimatricula'; // Nova coleção para Etapa 5 (EntreRedes)
const COLLECTION_MOVIMENTADOS_INTRAREDE_DF = 'estudantes_movimentados_intrarede_df'; // Nova coleção para Etapa 6 (IntraRedes)

// Elementos HTML globais necessários no script.js principal
const mainContentArea = document.getElementById('main-content-area'); // Controla a visibilidade do conteúdo principal
const tabButtons = document.querySelectorAll('.tabs-nav .tab-button'); // Botões das abas
const tabContents = document.querySelectorAll('.tab-content'); // Conteúdo das abas

// Elementos HTML (Base Geral - Importação)
const fileInputGeral = document.getElementById('fileInputGeral');
const importButtonGeral = document.getElementById('importButtonGeral');
const importStatusGeral = document.getElementById('importStatusGeral');

// Elementos HTML (Ensino Médio - Importação)
const fileInputEM = document.getElementById('fileInputEM');
const importButtonEM = document.getElementById('importButtonEM');
const importStatusEM = document.getElementById('importStatusEM');

// Elementos HTML (Frequência HL - Importação)
const fileInputFrequenciaHL = document.getElementById('fileInputFrequenciaHL');
const importButtonFrequenciaHL = document.getElementById('importButtonFrequenciaHL');
const importStatusFrequenciaHL = document.getElementById('importStatusFrequenciaHL');

// Elementos HTML (Frequência Percentual - Importação)
const fileInputFrequenciaPercentual = document.getElementById('fileInputFrequenciaPercentual');
const importButtonFrequenciaPercentual = document.getElementById('importButtonFrequenciaPercentual');
const importStatusFrequenciaPercentual = document.getElementById('importStatusFrequenciaPercentual');

// Elementos HTML (Pagamentos - Importação)
const fileInputPagamentos = document.getElementById('fileInputPagamentos');
const importButtonPagamentos = document.getElementById('importButtonPagamentos');
const importStatusPagamentos = document.getElementById('importStatusPagamentos');

// Elementos HTML (Movimentados Múltiplas Matrículas - Etapa 5 - Importação)
const fileInputMovimentadosMulti = document.getElementById('fileInputMovimentadosMulti');
const importButtonMovimentadosMulti = document.getElementById('importButtonMovimentadosMulti');
const importStatusMovimentadosMulti = document.getElementById('importStatusMovimentadosMulti');

// Elementos HTML (Movimentados Múltiplas Matrículas IntraRedes - Etapa 6 - Importação)
const fileInputIntraRede = document.getElementById('fileInputIntraRede');
const importButtonIntraRede = document.getElementById('importButtonIntraRede');
const importStatusIntraRede = document.getElementById('importStatusIntraRede');

// Elementos HTML (Consulta Unificada)
const cpfInput = document.getElementById('cpfInput');
const queryButton = document.getElementById('queryButton');
const nameInput = document.getElementById('nameInput');
const queryByNameButton = document.getElementById('queryByNameButton');
const queryResultGeral = document.getElementById('queryResultGeral');
const queryResultEM = document.getElementById('queryResultEM');
const queryResultFrequencia = document.getElementById('queryResultFrequencia');
const queryResultPagamentos = document.getElementById('queryResultPagamentos');
const queryResultMovimentadosMulti = document.getElementById('queryResultMovimentadosMulti');
const queryResultIntraRede = document.getElementById('queryResultIntraRede');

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
        'NOME_ALUNO_NORMALIZED_PAG': 'Nome Normalizado (Busca Interna Pag)', 'NOME_ALUNO_TOKENS_PAG': 'Palavras do Nome (Busca Interna Pag)',
        'ETAPA_ENSINO': 'Etapa de Ensino', 'REDE': 'Rede', 'MUNICIPIO_DA_UNIDADE_DE_ENSINO': 'Município da Unidade de Ensino',
    };
    if (friendlyNames[key]) return friendlyNames[key];
    return key.replace(/_/g, ' ')
        .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
        .replace(/\b(\w)/g, char => char.toUpperCase())
        .trim();
};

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
        'ESTUDANTE_NOME_NORMALIZED_MOV_MM': 'Nome Normalizado (Busca Interna)',
        'ESTUDANTE_NOME_TOKENS_MOV_MM': 'Palavras do Nome (Busca Interna)',
    };
    if (friendlyNames[key]) return friendlyNames[key];
    return key.replace(/_/g, ' ')
        .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
        .replace(/\b(\w)/g, char => char.toUpperCase())
        .trim();
};

// NOVAS DEFINIÇÕES DE ORDEM DE EXIBIÇÃO E FORMATAÇÃO PARA ETAPA 6 (INTRAREDE)
const displayOrderIntraRede = [
    'ESTUDANTE_NOME',
    'ESTUDANTE_CPF',
    'ESTUDANTE_NU_NIS',
    'ID_SGP_MATRICULA', // Chave única da matrícula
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

const formatKeyForDisplayIntraRede = (key) => {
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
        'ESTUDANTE_NOME_NORMALIZED_MOV_IR': 'Nome Normalizado (Busca Interna)',
        'ESTUDANTE_NOME_TOKENS_MOV_IR': 'Palavras do Nome (Busca Interna)',
    };
    if (friendlyNames[key]) return friendlyNames[key];
    return key.replace(/_/g, ' ')
        .replace(/(e|da|do|das|dos)\b/g, str => str.toLowerCase())
        .replace(/\b(\w)/g, char => char.toUpperCase())
        .trim();
};

// --- Função Auxiliar para formatar CPF ---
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
    // Adiciona uma mensagem padrão se o painel estiver vazio após a limpeza
    if (!panelElement.children.length || (panelElement.children.length === 1 && panelElement.firstElementChild.classList.contains('panel-title'))) {
        const defaultMessage = panelElement.id === 'queryResultGeral' ? '  ' :
                                panelElement.id === 'queryResultEM' ? '  ' :
                                panelElement.id === 'queryResultFrequencia' ? '  ' :
                                panelElement.id === 'queryResultPagamentos' ? '  ' :
                                panelElement.id === 'queryResultMovimentadosMulti' ? '  ' :
                                panelElement.id === 'queryResultIntraRede' ? '  ' :
                                '  ';
        panelElement.insertAdjacentHTML('beforeend', `<p>${defaultMessage}</p>`);
    }
}

// --- Ordem das Colunas para Exibição (ADICIONADAS DO CÓDIGO FONTE) ---
const displayOrderGeral = [
    'ESTUDANTE_NOME', 'ESTUDANTE_CPF', 'ESTUDANTE_NU_NIS', 'ESTUDANTE_DT_NASCIMENTO', 'ESTUDANTE_MAE_NOME',
    'CO_ENTIDADE', 'NO_ENTIDADE', 'DATA_INICIO_PERIODO_LETIVO', 'DATA_INICIO_MATRICULA', 'NU_ANO_MATRICULA',
    'ESTUDANTE_ETAPA_DE_ENSINO', 'ETAPA_ENSINO_CONSOLIDADO', 'ESTUDANTE_MATRICULA_ATIVA', 'ID_SGP_MATRICULA'
];
const displayOrderEM = [
    'NOME', 'CPF', 'NOME_DA_UNIDADE_DE_ENSINO', 'CODIGO_INEP', 'CO_MATRICULA_SGP',
    'CODIGO_ETAPA_ENSINO', 'SITUACAO', 'DATA_DA_AVALIACAO', 'DESCRICAO', 'DETALHAMENTO'
];
const monthsOrder = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const displayOrderPagamentosParcela = [
    'TIPO_DE_INCENTIVO', 'VALOR_DO_INCENTIVO', 'PERIODO_DE_REFERENCIA', 'DATA_DE_ATUALIZACAO',
    'DATA_PREVISTA_PAGAMENTO', 'STATUS', 'DETALHES_DO_PROCESSAMENTO_DA_PARCELA',
];

// ############ INÍCIO DO BLOCO DE CÓDIGO FINAL (VERSÃO 100% HÍBRIDA) ############

// --- Função Auxiliar para Exibir Resultados (VERSÃO FINAL) ---
async function displayResults(resultPanelElement, results, type, updateDateInfo = '') {
    clearPanelContent(resultPanelElement);
    let content = '';

    if (updateDateInfo && !updateDateInfo.includes('Não disponível') && !updateDateInfo.includes('Data não encontrada')) {
        content += `<p class="update-date-info">${updateDateInfo}</p>`;
    }

    if (!Array.isArray(results)) {
        console.error(`'displayResults' esperava um array para o tipo '${type}', mas recebeu:`, results);
        content += `<p>Ocorreu um erro interno ao processar os resultados (tipo: ${type}).</p>`;
        resultPanelElement.insertAdjacentHTML('beforeend', content);
        return;
    }

    if (results.length === 0) {
        let collectionFriendlyName = '';
        switch (type) {
            case 'geral': collectionFriendlyName = 'Geral (Backup)'; break;
            case 'em': collectionFriendlyName = 'Ensino Médio e EJA'; break;
            case 'frequencia': collectionFriendlyName = 'Frequência'; break;
            case 'pagamentos': collectionFriendlyName = 'Pagamentos'; break;
            case 'movimentadosMulti': collectionFriendlyName = 'Matrículas EntreRedes'; break;
            case 'intrarede': collectionFriendlyName = 'Matrículas IntraRede'; break;
            default: collectionFriendlyName = 'desconhecida';
        }
        content += `<p>Nenhum resultado encontrado na Base ${collectionFriendlyName}.</p>`;
        resultPanelElement.insertAdjacentHTML('beforeend', content);
        return;
    }

    results.forEach((result, index) => {
        if (!result || !result.data) {
            console.warn(`AVISO: Item de resultado inválido para o tipo '${type}'. Pulando item.`, { item: result });
            return;
        }

        const data = result.data;
        content += `<div class="student-result-card">`;
        let displayOrder = [];
        let formatKeyFunc;

        switch (type) {
            case 'geral':
            case 'em':
                displayOrder = (type === 'geral') ? displayOrderGeral : displayOrderEM;
                formatKeyFunc = (type === 'geral') ? formatKeyForDisplayGeral : formatKeyForDisplayEM;
                break;
            case 'frequencia':
                const getValueOrFallbackFrequencia = (value) => (value !== undefined && value !== null && String(value).trim() !== '') ? value : 'N/D';
                content += `<h4>Dados do Estudante</h4><table>
                    <tr><th>CPF (ID do Documento):</th><td>${formatCpf(data.CPF || result.id.split('-').pop())}</td></tr>
                    <tr><th>Nome do Aluno:</th><td>${getValueOrFallbackFrequencia(data.NOME)}</td></tr>
                    <tr><th>NIS do Aluno:</th><td>${getValueOrFallbackFrequencia(data.NIS)}</td></tr>
                    <tr><th>Código da Entidade:</th><td>${getValueOrFallbackFrequencia(data.CODIGO_ENTIDADE || data.INEP)}</td></tr>
                    <tr><th>Matrícula SGP:</th><td>${getValueOrFallbackFrequencia(data.MATRICULA_SGP)}</td></tr>
                    <tr><th>Ano de Referência:</th><td>${getValueOrFallbackFrequencia(data.ANO_REFERENCIA)}</td></tr>
                    <tr><th>Matrícula Ativa:</th><td>${getValueOrFallbackFrequencia(data.ESTUDANTE_MATRICULA_ATIVA || data.STATUS)}</td></tr>
                    <tr><th>Nome da Entidade/Escola:</th><td>${getValueOrFallbackFrequencia(data.NO_ENTIDADE)}</td></tr>
                </table>`;
                content += `<h5>Frequência Mensal e Acumulada:</h5>`;
                if (data.FREQUENCIA_MESES && Object.keys(data.FREQUENCIA_MESES).length > 0) {
                    content += `<div class="frequencia-table-container"><table><thead><tr>`;
                    monthsOrder.forEach(month => { content += `<th>${month}</th>`; });
                    content += `<th>Acumulado</th></tr></thead><tbody><tr>`;
                    monthsOrder.forEach(month => {
                        const freqKey = `${month}_PERCENTUAL`;
                        const value = data.FREQUENCIA_MESES[freqKey] || '-';
                        content += `<td>${value}</td>`;
                    });
                    let acumuladoValue = String(data.ACUMULADO_PERCENTUAL || '-').replace('%', '');
                    let acumuladoColor = 'black';
                    if (!isNaN(parseFloat(acumuladoValue)) && parseFloat(acumuladoValue) < 80) {
                        acumuladoColor = 'red';
                    }
                    content += `<td><span style="color: ${acumuladoColor};">${data.ACUMULADO_PERCENTUAL || '-'}</span></td>`;
                    content += `</tbody></table></div>`;
                } else {
                    content += `<p>Dados de frequência mensal não disponíveis.</p>`;
                }
                break;
            case 'pagamentos':
                 content += `<h4>Dados do Estudante</h4><table>
                    <tr><th>CPF (ID do Documento):</th><td>${formatCpf(data.CPF || result.id.split('-').pop())}</td></tr>
                    <tr><th>Nome do Aluno:</th><td>${data.NOME || ''}</td></tr>
                    <tr><th>NIS do Aluno:</th><td>${data.NIS || ''}</td></tr>
                    <tr><th>Matrícula SGP:</th><td>${data.CODIGO_MATRICULA_SGP || ''}</td></tr>
                    <tr><th>Código INEP:</th><td>${data.CODIGO_INEP || ''}</td></tr>
                    <tr><th>Nome da Unidade de Ensino:</th><td>${data.NOME_DA_UNIDADE_DE_ENSINO || ''}</td></tr>
                    ${ (data.MUNICIPIO_DA_UNIDADE_DE_ENSINO) ? `<tr><th>Município da Unidade de Ensino:</th><td>${data.MUNICIPIO_DA_UNIDADE_DE_ENSINO || ''}</td></tr>` : '' }
                    ${ (data.ETAPA_ENSINO) ? `<tr><th>Etapa de Ensino:</th><td>${data.ETAPA_ENSINO || ''}</td></tr>` : '' }
                    ${ (data.REDE) ? `<tr><th>Rede:</th><td>${data.REDE || ''}</td></tr>` : '' }
                </table>`;
                content += `<h5>Detalhes das Parcelas:</h5>`;
                if (data.PARCELAS && data.PARCELAS.length > 0) {
                    const sortedParcelas = [...data.PARCELAS].sort((a, b) => {
                        const tipoA = a.TIPO_DE_INCENTIVO || '';
                        const tipoB = b.TIPO_DE_INCENTIVO || '';
                        if (tipoA === 'Matrícula' && tipoB !== 'Matrícula') return -1;
                        if (tipoB === 'Matrícula' && tipoA !== 'Matrícula') return 1;
                        const periodoA = parseInt(a.PERIODO_DE_REFERENCIA, 10) || 0;
                        const periodoB = parseInt(b.PERIODO_DE_REFERENCIA, 10) || 0;
                        return periodoA - periodoB;
                    });
                    content += `<div class="pagamentos-table-container"><table><thead><tr>`;
                    displayOrderPagamentosParcela.forEach(key => { content += `<th>${formatKeyForDisplayPagamentos(key)}</th>`; });
                    content += `</tr></thead><tbody>`;
                    sortedParcelas.forEach(parcela => {
                        content += `<tr>`;
                        displayOrderPagamentosParcela.forEach(key => {
                            let value = parcela[key] || '-';
                            let statusClass = (key === 'STATUS' && String(value).toLowerCase() === 'pago') ? 'status-pago' : (key === 'STATUS' && String(value).toLowerCase() === 'bloqueado') ? 'status-bloqueado' : '';
                            content += `<td class="${statusClass}">${value}</td>`;
                        });
                        content += `</tr>`;
                    });
                    content += `</tbody></table></div>`;
                } else {
                    content += `<p>Nenhuma parcela de pagamento encontrada para este aluno.</p>`;
                }
                break;
            case 'movimentadosMulti':
                displayOrder = displayOrderMovimentadosMulti;
                formatKeyFunc = formatKeyForDisplayMovimentadosMulti;
                break;
            case 'intrarede':
                displayOrder = displayOrderIntraRede;
                formatKeyFunc = formatKeyForDisplayIntraRede;
                break;
        }

        if (type !== 'frequencia' && type !== 'pagamentos') {
            content += `<div class="grid-results-container">`;
            displayOrder.forEach(key => {
                const value = data[key] !== undefined && data[key] !== null ? data[key] : '';
                if (key.includes('_ORIGINAL') || key.includes('_TOKENS')) return;
                if (String(value).trim() === '' && key !== 'ESTUDANTE_CPF' && key !== 'CPF') return;
                let displayValue = (key === 'ESTUDANTE_CPF' || key === 'CPF') ? formatCpf(value) : value;
                content += `<div class="data-box"><label class="data-label">${formatKeyFunc(key)}</label><span class="data-value">${displayValue || '-'}</span></div>`;
            });
            content += `</div>`;
        }

        content += `</div>`;
        if (index < results.length - 1) {
            content += `<hr class="student-separator">`;
        }
    });

    resultPanelElement.insertAdjacentHTML('beforeend', content);
}

// --- SEÇÃO DE BUSCA HÍBRIDA (VERSÃO FINAL 100% HÍBRIDA) ---
async function performHybridSearch(searchType, searchValue) {
    const allResultPanels = [queryResultGeral, queryResultEM, queryResultFrequencia, queryResultPagamentos, queryResultMovimentadosMulti, queryResultIntraRede];
    allResultPanels.forEach(panel => {
        clearPanelContent(panel);
        panel.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    });

    try {
        // A promessa da API é criada para AMBOS os tipos de busca (cpf_sgp e nome)
        const apiSearchPromise = fetch(`http://127.0.0.1:3000/search?field=${searchType}&value=${encodeURIComponent(searchValue)}`)
            .then(res => res.ok ? res.json() : Promise.reject(`Falha na API (HTTP ${res.status})`))
            .catch(err => {
                console.error("Erro na busca via API (Etapa 1):", err);
                return []; // Retorna um array vazio em caso de erro para não quebrar a aplicação
            });

        const firestoreSearchPromises = [];
        const cleanInput = searchValue.replace(/\D/g, '');
        const isCpf = cleanInput.length === 11;
        const cpf = isCpf ? cleanInput : null;
        const sgpId = /^\d+$/.test(searchValue) ? parseInt(searchValue, 10) : searchValue;

        if (searchType === 'cpf_sgp') {
            // Lógica de busca para a coleção 'Ensino Médio' (schema próprio)
            const searchEM = async () => {
                const queries = [];
                if (cpf) queries.push(db.collection(COLLECTION_EM).where('CPF', '==', cpf).get());
                queries.push(db.collection(COLLECTION_EM).where('CO_MATRICULA_SGP', '==', sgpId).get());
                const snapshots = await Promise.all(queries);
                const allDocs = new Map();
                snapshots.forEach(snapshot => snapshot.docs.forEach(doc => allDocs.set(doc.id, doc)));
                return Array.from(allDocs.values()).map(doc => ({ id: doc.id, data: doc.data() }));
            };
            // Lógica de busca para 'Movimentados' (schema padrão "Geral")
            const searchMovimentados = async (collection) => {
                const queries = [];
                if (cpf) queries.push(db.collection(collection).where('ESTUDANTE_CPF', '==', cpf).get());
                queries.push(db.collection(collection).where('ID_SGP_MATRICULA', '==', sgpId).get());
                const snapshots = await Promise.all(queries);
                const allDocs = new Map();
                snapshots.forEach(snapshot => snapshot.docs.forEach(doc => allDocs.set(doc.id, doc)));
                return Array.from(allDocs.values()).map(doc => ({ id: doc.id, data: doc.data() }));
            };
            
            firestoreSearchPromises.push(searchEM());
            firestoreSearchPromises.push(searchMovimentados(COLLECTION_MOVIMENTADOS_MULTIMATRICULA));
            firestoreSearchPromises.push(searchMovimentados(COLLECTION_MOVIMENTADOS_INTRAREDE_DF));
            // Frequência e Pagamentos (só busca por CPF)
            firestoreSearchPromises.push( (async () => { if (!cpf) return []; let doc = await db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-HL-${cpf}`).get(); if (!doc.exists) doc = await db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-PD-${cpf}`).get(); return doc.exists ? [{ id: doc.id, data: doc.data() }] : []; })() );
            firestoreSearchPromises.push( (async () => { if (!cpf) return []; const doc = await db.collection(COLLECTION_PAGAMENTOS).doc(`PAG-${cpf}`).get(); return doc.exists ? [{ id: doc.id, data: doc.data() }] : []; })() );

        } else if (searchType === 'nome') {
            // Lógica de busca por nome para TODAS as coleções do Firestore
            const performNameSearch = (collection, field) => db.collection(collection).where(field, '>=', normalizeString(searchValue)).where(field, '<', normalizeString(searchValue) + '\uf8ff').get().then(s => s.docs.map(d => ({ id: d.id, data: d.data() })));
            
            firestoreSearchPromises.push(performNameSearch(COLLECTION_EM, 'NOME_ALUNO_NORMALIZED'));
            firestoreSearchPromises.push(performNameSearch(COLLECTION_MOVIMENTADOS_MULTIMATRICULA, 'ESTUDANTE_NOME_NORMALIZED_MOV_MM'));
            firestoreSearchPromises.push(performNameSearch(COLLECTION_MOVIMENTADOS_INTRAREDE_DF, 'ESTUDANTE_NOME_NORMALIZED_MOV_IR'));
            firestoreSearchPromises.push(performNameSearch(COLLECTION_FREQUENCIA, 'NOME_ALUNO_NORMALIZED_FREQ'));
            firestoreSearchPromises.push(performNameSearch(COLLECTION_PAGAMENTOS, 'NOME_ALUNO_NORMALIZED_PAG'));
        }

        // Executa a promessa da API e as promessas do Firestore em paralelo
        const resultsFromPromises = await Promise.all([apiSearchPromise, ...firestoreSearchPromises]);

        const [apiResults, ...firestoreResults] = resultsFromPromises;

        // Desestrutura os resultados do Firestore na ordem correta
        const [
            resultsEM,
            resultsMovMulti,
            resultsIntraRede,
            resultsFrequencia,
            resultsPagamentos
        ] = firestoreResults;

        // Exibe todos os resultados nos painéis corretos
        await displayResults(queryResultGeral, apiResults, 'geral');
        await displayResults(queryResultEM, resultsEM, 'em');
        await displayResults(queryResultMovimentadosMulti, resultsMovMulti, 'movimentadosMulti');
        await displayResults(queryResultIntraRede, resultsIntraRede, 'intrarede');
        await displayResults(queryResultFrequencia, resultsFrequencia, 'frequencia');
        await displayResults(queryResultPagamentos, resultsPagamentos, 'pagamentos');

    } catch (error) {
        console.error('Erro geral na busca híbrida:', error);
        allResultPanels.forEach(panel => {
            clearPanelContent(panel);
            panel.insertAdjacentHTML('beforeend', `<p>Ocorreu um erro ao realizar a busca. Verifique o console (F12) para detalhes.</p>`);
        });
    }
}

// Listeners para os botões de busca
queryButton.addEventListener('click', () => {
    const inputValue = cpfInput.value.trim();
    if (inputValue) performHybridSearch('cpf_sgp', inputValue);
    else alert('Por favor, digite um CPF ou ID SGP.');
});

queryByNameButton.addEventListener('click', () => {
    const nameToQuery = nameInput.value.trim();
    if (nameToQuery) performHybridSearch('nome', nameToQuery);
    else alert('Por favor, digite um nome para consultar.');
});

// Listener para o input de CPF
cpfInput.addEventListener('input', (event) => {
    event.target.value = event.target.value.replace(/\D/g, '');
});

// ############ FIM DO BLOCO DE CÓDIGO FINAL (VERSÃO 100% HÍBRIDA) ############



cpfInput.addEventListener('input', (event) => {
    event.target.value = event.target.value.replace(/\D/g, '');
});

// --- FUNÇÃO DE CONSULTA POR NOME (REFINADA) ---
queryByNameButton.addEventListener('click', async () => {
    const nameToQuery = nameInput.value.trim();
    const allResultPanels = [queryResultGeral, queryResultEM, queryResultFrequencia, queryResultPagamentos, queryResultMovimentadosMulti, queryResultIntraRede];
    allResultPanels.forEach(panel => {
        clearPanelContent(panel);
        panel.insertAdjacentHTML('beforeend', '<p>Consultando...</p>');
    });
    if (!nameToQuery) {
        allResultPanels.forEach(panel => {
            clearPanelContent(panel);
            panel.insertAdjacentHTML('beforeend', '<p>Por favor, digite um nome para consultar.</p>');
        });
        return;
    }
    try {
        // Normaliza o texto da busca (remove acentos, espaços extras e converte para maiúsculas)
        const normalizedQuery = normalizeString(nameToQuery);
        // Esta função agora busca por prefixo (começa com)
        const performRefinedNameSearch = async (collectionName, nameFieldNormalized) => {
            // O caractere \uf8ff é um ponto de código Unicode muito alto.
            // Ao usá-lo, a consulta busca todos os documentos que começam com 'normalizedQuery'
            const endStr = normalizedQuery + '\uf8ff';
            const querySnapshot = await db.collection(collectionName)
                .where(nameFieldNormalized, '>=', normalizedQuery)
                .where(nameFieldNormalized, '<', endStr)
                .get();
            return querySnapshot.docs.map(doc => ({ id: doc.id, data: doc.data() }));
        };
        // Executa a busca refinada em todas as coleções em paralelo
        const [
            resultsGeral,
            resultsEM,
            resultsFrequencia,
            resultsPagamentos,
            resultsMovimentadosMulti,
            resultsIntraRede
        ] = await Promise.all([
            performRefinedNameSearch(COLLECTION_GERAL, 'ESTUDANTE_NOME_NORMALIZED'),
            performRefinedNameSearch(COLLECTION_EM, 'NOME_ALUNO_NORMALIZED'),
            performRefinedNameSearch(COLLECTION_FREQUENCIA, 'NOME_ALUNO_NORMALIZED_FREQ'),
            performRefinedNameSearch(COLLECTION_PAGAMENTOS, 'NOME_ALUNO_NORMALIZED_PAG'),
            performRefinedNameSearch(COLLECTION_MOVIMENTADOS_MULTIMATRICULA, 'ESTUDANTE_NOME_NORMALIZED_MOV_MM'),
            performRefinedNameSearch(COLLECTION_MOVIMENTADOS_INTRAREDE_DF, 'ESTUDANTE_NOME_NORMALIZED_MOV_IR')
        ]);
        // Exibe os resultados
        await displayResults(queryResultGeral, resultsGeral, 'geral');
        const dataAtualizacaoEMForDisplay = resultsEM.length > 0 ? resultsEM[0].data.DATA_IMPORTACAO_ARQUIVO : '';
        await displayResults(queryResultEM, resultsEM, 'em', dataAtualizacaoEMForDisplay);
        const dataAtualizacaoFrequenciaForDisplay = resultsFrequencia.length > 0 ? (resultsFrequencia[0].data.DATA_ATUALIZACAO_ARQUIVO || resultsFrequencia[0].data.DATA_IMPORTACAO_ARQUIVO) : '';
        await displayResults(queryResultFrequencia, resultsFrequencia, 'frequencia', dataAtualizacaoFrequenciaForDisplay);
        const dataAtualizacaoPagamentosForDisplay = resultsPagamentos.length > 0 ? resultsPagamentos[0].data.DATA_IMPORTACAO_ARQUIVO : '';
        await displayResults(queryResultPagamentos, resultsPagamentos, 'pagamentos', dataAtualizacaoPagamentosForDisplay);
        await displayResults(queryResultMovimentadosMulti, resultsMovimentadosMulti, 'movimentadosMulti');
        await displayResults(queryResultIntraRede, resultsIntraRede, 'intrarede');
    } catch (error) {
        console.error('Erro ao consultar por nome:', error);
        allResultPanels.forEach(panel => {
            clearPanelContent(panel);
            panel.insertAdjacentHTML('beforeend', `<p>Erro ao consultar por nome: ${error.message}</p>`);
        });
    }
});

// --- Funções de Importação (todas AJUSTADAS para Batched Writes e Progresso Percentual) ---

// --- Função para Importar Dados Gerais (AGORA SIMPLESMENTE INFORMA O USUÁRIO) ---
importButtonGeral.addEventListener('click', () => {
    importStatusGeral.innerHTML = `
        <p>Para importar a <strong>Base Geral</strong>, por favor, abra um terminal na pasta <code>C:\\Meus Projetos\\firebase-importer</code> e execute:</p>
        <pre><code class="terminal-command">set NODE_OPTIONS=--max-old-space-size=8192 && node importadorFirebase.js geral "C:\\Meus Projetos\\firebase-importer\\Data\\planilha-estudantes-rede-27_1-1.xlsx"</code></pre>
        <p>Lembre-se de que os emuladores do Firebase devem estar rodando na porta 8080.</p>
        <p>Para pausar, clique na tela novamente.</p>
    `;
    fileInputGeral.disabled = true;
});
// --- Função para Importar Dados Ensino Médio (AGORA SIMPLESMENTE INFORMA O USUÁRIO) ---
importButtonEM.addEventListener('click', () => {
    importStatusEM.innerHTML = `
        <p>Para importar a <strong>Base de Ensino Médio e EJA</strong>, por favor, abra um terminal na pasta <code>C:\\Meus Projetos\\firebase-importer</code> e execute:</p>
        <pre><code class="terminal-command">set NODE_OPTIONS=--max-old-space-size=8192 && node importadorFirebase.js em "C:\\Meus Projetos\\firebase-importer\\Data\\status-estudante-programa-EMR e EJA -rede-27_1-1.xlsx"</code></pre>
        <p>Lembre-se de que os emuladores do Firebase devem estar rodando na porta 8080.</p>
        <p>Para pausar, clique na tela novamente.</p>
    `;
    fileInputEM.disabled = true;
});
// --- Função para Importar Dados de Frequência (Formato HL) (AGORA SIMPLESMENTE INFORMA O USUÁRIO) ---
importButtonFrequenciaHL.addEventListener('click', () => {
    importStatusFrequenciaHL.innerHTML = `
        <p>Para importar a <strong>Frequência (Formato HL)</strong>, por favor, abra um terminal na pasta <code>C:\\Meus Projetos\\firebase-importer</code> e execute:</p>
        <pre><code class="terminal-command">set NODE_OPTIONS=--max-old-space-size=8192 && node importadorFirebase.js frequencia_hl "C:\\Meus Projetos\\firebase-importer\\Data\\frequencia-estudante-rede-27_1_Geral.xlsx"</code></pre>
        <p>Lembre-se de que os emuladores do Firebase devem estar rodando na porta 8080.</p>
        <p>Para pausar, clique na tela novamente.</p>
    `;
    fileInputFrequenciaHL.disabled = true;
});
// --- NOVA FUNÇÃO: Importar Dados de Frequência (Formato Percentual) (AGORA SIMPLESMENTE INFORMA O USUÁRIO) ---
importButtonFrequenciaPercentual.addEventListener('click', () => {
    importStatusFrequenciaPercentual.innerHTML = `
        <p>Para importar a <strong>Frequência (Percentual)</strong>, por favor, abra um terminal na pasta <code>C:\\Meus Projetos\\firebase-importer</code> e execute:</p>
        <pre><code class="terminal-command">set NODE_OPTIONS=--max-old-space-size=8192 && node importadorFirebase.js frequencia_percentual "C:\\Meus Projetos\\firebase-importer\\Data\\Frequencia-EMR-e-EJA-rede-27_1-1.xlsx"</code></pre>
        <p>Lembre-se de que os emuladores do Firebase devem estar rodando na porta 8080.</p>
        <p>Para pausar, clique na tela novamente.</p>
    `;
    fileInputFrequenciaPercentual.disabled = true;
});
// --- Função para Importar Dados de Monitoramento de Pagamentos (AGORA SIMPLESMENTE INFORMA O USUÁRIO) ---
importButtonPagamentos.addEventListener('click', () => {
    importStatusPagamentos.innerHTML = `
        <p>Para importar os dados de <strong>Pagamentos</strong>, por favor, abra um terminal na pasta <code>C:\\Meus Projetos\\firebase-importer</code> e execute:</p>
        <pre><code class="terminal-command">set NODE_OPTIONS=--max-old-space-size=8192 && node importadorFirebase.js pagamentos "C:\\Meus Projetos\\firebase-importer\\Data\\acompanhamento-estudantes-EMR e EJA-rede-27_1-1.xlsx"</code></pre>
        <p>Lembre-se de que os emuladores do Firebase devem estar rodando na porta 8080.</p>
        <p>Para pausar, clique na tela novamente.</p>
    `;
    fileInputPagamentos.disabled = true;
});
// --- Função para Importar Dados de Estudantes Movimentados Múltiplas Matrículas EntreRedes (Etapa 5) (AGORA SIMPLESMENTE INFORMA O USUÁRIO) ---
importButtonMovimentadosMulti.addEventListener('click', () => {
    importStatusMovimentadosMulti.innerHTML = `
        <p>Para importar as <strong>Matrículas EntreRedes</strong>, por favor, abra um terminal na pasta <code>C:\\Meus Projetos\\firebase-importer</code> e execute:</p>
        <pre><code class="terminal-command">set NODE_OPTIONS=--max-old-space-size=8192 && node importadorFirebase.js movimentados_multi "C:\\Meus Projetos\\firebase-importer\\Data\\Relatório de duplicidade de matrículas ativas entre redes 18-06-25.xlsx"</code></pre>
        <p>Lembre-se de que os emuladores do Firebase devem estar rodando na porta 8080.</p>
        <p>Para pausar, clique na tela novamente.</p>
    `;
    fileInputMovimentadosMulti.disabled = true;
});
// --- Função para Importar Dados de Estudantes Movimentados Múltiplas Matrículas IntraRedes (Etapa 6) (AGORA SIMPLESMENTE INFORMA O USUÁRIO) ---
importButtonIntraRede.addEventListener('click', () => {
    importStatusIntraRede.innerHTML = `
        <p>Para importar as <strong>Matrículas IntraRede</strong>, por favor, abra um terminal na pasta <code>C:\\Meus Projetos\\firebase-importer</code> e execute:</p>
        <pre><code class="terminal-command">set NODE_OPTIONS=--max-old-space-size=8192 && node importadorFirebase.js intrarede "C:\\Meus Projetos\\firebase-importer\\Data\\Relatório de duplicidade de matrículas ativas intrarrede 18-06-25.xlsx"</code></pre>
        <p>Lembre-se de que os emuladores do Firebase devem estar rodando na porta 8080.</p>
        <p>Para pausar, clique na tela novamente.</p>
    `;
    fileInputIntraRede.disabled = true;
});
// --- Event Listener Global de Autenticação Firebase ---
// Esta função é chamada sempre que o estado de autenticação do Firebase muda
firebase.auth().onAuthStateChanged((user) => {
    updateAuthUI(user, db); // Chama a função do accessManager.js para gerenciar a UI de login/logout
    if (user) {
        // Se o usuário estiver logado, configura a UI principal (abas)
        handleUserLoggedInUI();
    }
});
// --- Nova função para gerenciar a UI após o login (abas)
function handleUserLoggedInUI() {
    const tabButtons = document.querySelectorAll('.tabs-nav .tab-button'); // Elemento global de abas
    const tabContents = document.querySelectorAll('.tab-content'); // Elemento global de conteúdo de abas
    tabContents.forEach(content => content.classList.remove('active'));
    tabButtons.forEach(button => button.classList.remove('active'));
    // Ativa a primeira aba por padrão ao logar (Visão Geral)
    document.getElementById('tab-content-overview').classList.add('active');
    document.querySelector('.tab-button[data-tab="overview"]').classList.add('active');
    // Adiciona listeners para os botões das abas
    tabButtons.forEach(button => {
        button.removeEventListener('click', handleTabClick); // Remove para evitar duplicidade
        button.addEventListener('click', handleTabClick);
    });
}
// --- FUNÇÃO DE GERENCIAMENTO DE ABAS (ÚNICA OCORRÊNCIA) ---
function handleTabClick(event) {
    const tabId = event.target.dataset.tab; // Pega o ID da aba do atributo data-tab
    // Remove a classe 'active' de todos os botões e conteúdos de aba
    document.querySelectorAll('.tab-button').forEach(button => button.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    // Adiciona a classe 'active' ao botão clicado e ao seu conteúdo correspondente
    event.target.classList.add('active');
    document.getElementById(`tab-content-${tabId}`).classList.add('active');
}
// --- PONTO DE ENTRADA PRINCIPAL DO SCRIPT ---
document.addEventListener('DOMContentLoaded', () => {
    initAuthListeners(db);

    const cpfInput = document.getElementById('cpfInput');
    const queryButton = document.getElementById('queryButton');
    const nameInput = document.getElementById('nameInput');
    const queryByNameButton = document.getElementById('queryByNameButton');
    const queryResultGeral = document.getElementById('queryResultGeral');
    const queryResultEM = document.getElementById('queryResultEM');
    const queryResultFrequencia = document.getElementById('queryResultFrequencia');
    const queryResultPagamentos = document.getElementById('queryResultPagamentos');
    const queryResultMovimentadosMulti = document.getElementById('queryResultMovimentadosMulti');
    const queryResultIntraRede = document.getElementById('queryResultIntraRede');
    
    
    // Adiciona os event listeners para as abas
    const tabButtons = document.querySelectorAll('.tab-button');
});