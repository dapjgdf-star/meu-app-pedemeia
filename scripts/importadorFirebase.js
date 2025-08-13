// --- importadorFirebase.js (VERSÃO CORRIGIDA E OTIMIZADA PARA O EMULADOR) ---
// Data da Correção: 06 de agosto de 2025
// Descrição: Versão com a lógica de conexão ao emulador corrigida com base nos testes.

// 1. Importar as bibliotecas necessárias
const admin = require('firebase-admin');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// --- Bloco de Conexão Definitivo (À Prova de Fantasmas) ---
// Com base no seu teste, forçamos o script a se anunciar da mesma forma
// que os scripts dentro da pasta `functions` fazem, definindo as variáveis de ambiente.
console.log("Forçando conexão explícita com o emulador...");
process.env.GCLOUD_PROJECT = "dev"; // Força o ID do projeto para o Admin SDK
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"; // Força o endereço do Firestore

// Com as variáveis acima definidas, o initializeApp() encontra o emulador automaticamente.
try {
    admin.initializeApp();
    console.log("SDK do Firebase Admin inicializado e conectado ao emulador 'oficial'.");
} catch (e) {
    // Se o app já foi inicializado (em execuções de teste anteriores), apenas pega a instância atual.
    if (e.code !== 'app/duplicate-app') throw e;
    admin.app();
}

const db = admin.firestore();
// --- Fim do Bloco de Conexão ---


// --- Constantes das Coleções ---
const COLLECTION_GERAL = 'estudantes';
// ... (O RESTANTE DO SEU CÓDIGO PERMANECE EXATAMENTE IGUAL) ...
const COLLECTION_EM = 'estudantes_em_regular';
const COLLECTION_FREQUENCIA = 'estudantes_frequencia';
const COLLECTION_PAGAMENTOS = 'estudantes_pagamentos';
const COLLECTION_MOVIMENTADOS_MULTIMATRICULA = 'estudantes_movimentados_multimatricula';
const COLLECTION_MOVIMENTADOS_INTRAREDE_DF = 'estudantes_movimentados_intrarede_df';
const ALL_COLLECTIONS_LIST = [
    COLLECTION_GERAL,
    COLLECTION_EM,
    COLLECTION_FREQUENCIA,
    COLLECTION_PAGAMENTOS,
    COLLECTION_MOVIMENTADOS_MULTIMATRICULA,
    COLLECTION_MOVIMENTADOS_INTRAREDE_DF
];

// --- Funções de Gerenciamento (Limpar, Exportar, Importar JSON) ---

async function limparColecaoUnica(collectionName) {
    console.log(`[LIMPEZA] Iniciando limpeza da coleção: ${collectionName}`);
    const collectionRef = db.collection(collectionName);
    let deletedCount = 0;
    const BATCH_SIZE = 250;

    while (true) {
        const snapshot = await collectionRef.limit(BATCH_SIZE).get();
        if (snapshot.empty) {
            break;
        }
        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        await batch.commit();
        deletedCount += snapshot.size;
        console.log(`[LIMPEZA] ... ${deletedCount} documentos deletados em ${collectionName}.`);
        await new Promise(resolve => setTimeout(resolve, 50)); // Pausa para não sobrecarregar
    }
    console.log(`[LIMPEZA] Limpeza da coleção "${collectionName}" concluída. Total: ${deletedCount} documentos deletados.`);
    return deletedCount;
}

async function limparColecao(collectionName) {
    if (collectionName === 'COLLECTION_ALL') {
        console.log(`[LIMPEZA GERAL] Iniciando limpeza de TODAS as coleções do Firestore...`);
        for (const col of ALL_COLLECTIONS_LIST) {
            await limparColecaoUnica(col);
        }
        console.log(`[LIMPEZA GERAL] Limpeza de TODAS as coleções concluída.`);
    } else {
        await limparColecaoUnica(collectionName);
    }
}

async function exportarColecaoParaJSON(collectionName, outputPath) {
    console.log(`[EXPORTAR JSON] Iniciando exportação da coleção "${collectionName}" para "${outputPath}"`);
    const collectionRef = db.collection(collectionName);
    let allDocs = [];
    const snapshot = await collectionRef.get();
    snapshot.docs.forEach(doc => {
        allDocs.push({ _documentId: doc.id, ...doc.data() });
    });
    const jsonData = JSON.stringify(allDocs, null, 2);
    fs.writeFileSync(outputPath, jsonData, 'utf8');
    console.log(`[EXPORTAR JSON] Exportação concluída. ${snapshot.size} documentos salvos em ${outputPath}.`);
    return snapshot.size;
}

async function importarJSONParaColecao(inputPath, collectionName) {
    console.log(`[IMPORTAR JSON] Iniciando importação de "${inputPath}" para a coleção "${collectionName}"`);
    let importedCount = 0;
    const BATCH_SIZE = 250;
    const rawData = fs.readFileSync(inputPath, 'utf8');
    const jsonData = JSON.parse(rawData);

    if (!Array.isArray(jsonData)) {
        console.error(`[IMPORTAR JSON] Erro: O arquivo JSON não contém um array.`);
        return 0;
    }

    let batch = db.batch();
    for (let i = 0; i < jsonData.length; i++) {
        const docData = jsonData[i];
        let docRef;
        if (docData._documentId) {
            docRef = db.collection(collectionName).doc(docData._documentId);
            delete docData._documentId;
        } else {
            docRef = db.collection(collectionName).doc();
        }
        batch.set(docRef, docData);
        importedCount++;
        if ((i + 1) % BATCH_SIZE === 0 || i === jsonData.length - 1) {
            await batch.commit();
            console.log(`[IMPORTAR JSON] ... ${i + 1}/${jsonData.length} documentos processados.`);
            batch = db.batch();
        }
    }
    console.log(`[IMPORTAR JSON] Importação concluída. ${importedCount} documentos importados.`);
    return importedCount;
}

// --- Funções Auxiliares ---
function normalizeString(str) {
    if (!str) return '';
    return String(str).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s\u00A0]+/g, '_').toUpperCase().trim();
}

const monthsOrder = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

// --- Funções de Importação de Planilhas (Lógica do arquivo estável) ---

// Função para a planilha "Base Geral" - VERSÃO CORRIGIDA
async function importarDadosGerais(filePath, startRow, endRow) {
    console.log(`[GERAL] Iniciando importação de dados gerais do arquivo: ${filePath}`);
    if (startRow && endRow) {
        console.log(`[GERAL] MODO PEDAÇO: Processando o intervalo de linhas do Excel: ${startRow} a ${endRow}`);
    } else {
        console.log(`[GERAL] MODO COMPLETO: Processando o arquivo inteiro.`);
    }

    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    const headers = rawJson[0].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
    
    const allDataRows = rawJson.slice(1);
    const startIndex = startRow ? startRow - 2 : 0;
    const endIndex = endRow ? endRow - 1 : allDataRows.length;
    const dataRows = allDataRows.slice(startIndex, endIndex);
    
    console.log(`[GERAL] Total de linhas a processar nesta execução: ${dataRows.length}`);

    if (dataRows.length === 0) {
        console.log("[GERAL] Nenhuma linha para processar no intervalo especificado. Encerrando.");
        return;
    }

    let importedCount = 0;
    let autoIdImportedCount = 0;
    let errorCount = 0;
    const BATCH_SIZE = 250;
    let batch = db.batch();

    for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const currentExcelRow = (startIndex + i + 2);
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

        const cpfRaw = obj['ESTUDANTE_CPF'];
        const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;
        const idSgpMatricula = String(obj['ID_SGP_MATRICULA'] || '').trim();

        const alunoData = {};
        for (const key in obj) {
            alunoData[key] = obj[key] || '';
        }
        alunoData['ESTUDANTE_CPF'] = (cpfCleaned && cpfCleaned.length === 11) ? cpfCleaned : '';
        
        if (cpfCleaned && cpfCleaned.length === 11 && idSgpMatricula) {
            const docId = `${cpfCleaned}-${idSgpMatricula}`;
            batch.set(db.collection(COLLECTION_GERAL).doc(docId), alunoData);
            importedCount++;
        } else {
            console.warn(`[GERAL] Linha ${currentExcelRow}: CPF ou ID_SGP_MATRICULA inválido/ausente. Importando com ID automático.`);
            alunoData['CPF_ORIGINAL'] = cpfRaw || '';
            batch.set(db.collection(COLLECTION_GERAL).doc(), alunoData);
            autoIdImportedCount++;
        }

        if ((i + 1) % BATCH_SIZE === 0 || i === dataRows.length - 1) {
            try {
                await batch.commit();
                const overallProgress = ((startIndex + i + 1) / allDataRows.length * 100).toFixed(2);
                console.log(`[GERAL] Lote enviado. Progresso geral aproximado: ${overallProgress}%`);
                await new Promise(resolve => setTimeout(resolve, 200)); 
                batch = db.batch();
            } catch (error) {
                console.error(`[GERAL] Erro no lote (a partir da linha Excel ${currentExcelRow}):`, error);
                errorCount++;
                batch = db.batch();
            }
        }
    }
    console.log(`[GERAL] Importação deste PEDAÇO concluída. ${importedCount} com CPF, ${autoIdImportedCount} sem CPF, ${errorCount} lotes com falha.`);
}


// Função para a planilha "Ensino Médio e EJA"
async function importarDadosEM(filePath) {
    console.log(`[EM] Iniciando importação de dados do Ensino Médio e EJA do arquivo: ${filePath}`);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    if (rawJson.length < 3) { // Data + Cabeçalho + pelo menos 1 linha de dados
        console.error('[EM] Erro: O arquivo de EM/EJA está vazio ou com formato incorreto.');
        return;
    }

    let dataAtualizacaoEMLocal = 'Não disponível';
    if (rawJson[0] && rawJson[0][0]) {
        const dateMatch = String(rawJson[0][0]).match(/(\d{2}\/\d{2}\/\d{4})/);
        if (dateMatch) dataAtualizacaoEMLocal = `Atualizado em: ${dateMatch[0]}`;
    }

    const headers = rawJson[1].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
    const dataRows = rawJson.slice(2);

    let importedCount = 0;
    let autoIdImportedCount = 0;
    let errorCount = 0;
    const BATCH_SIZE = 250;
    let batch = db.batch();

    for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

        const cpfRaw = obj['CPF'];
        const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;
        const studentName = obj['NOME'] || '';
        const studentNameNormalized = normalizeString(studentName);
        const nameTokens = studentNameNormalized.split('_').filter(token => token.length > 1);

        // --- INÍCIO DA NOVA LÓGICA DE ID E GRAVAÇÃO (ETAPA 2) ---
        const alunoData = {};
        for (const key in obj) {
            // REMOVIDA a linha que pulava o CPF. Agora todos os campos são incluídos.
            alunoData[key] = obj[key] || '';
        }
        
        // NOVO: Garante que o CPF limpo seja o valor final no objeto.
        alunoData['CPF'] = cpfCleaned; 

        alunoData['NOME_ALUNO_NORMALIZED'] = studentNameNormalized;
        alunoData['NOME_ALUNO_TOKENS'] = nameTokens;
        alunoData['DATA_IMPORTACAO_ARQUIVO'] = dataAtualizacaoEMLocal;
        
        const sgpId = String(alunoData['CO_MATRICULA_SGP'] || '').trim();

        if (cpfCleaned && cpfCleaned.length === 11 && sgpId) {
            // NOVO: Criação do ID com Chave Composta (CPF + ID SGP)
            const docId = `EM-${cpfCleaned}-${sgpId}`;
            batch.set(db.collection(COLLECTION_EM).doc(docId), alunoData); // Usamos .set() para garantir que o documento seja novo
            importedCount++;
        } else {
            console.warn(`[EM] Linha ${i + 3}: CPF ou CO_MATRICULA_SGP inválido/ausente. Importando com ID automático.`);
            alunoData['CPF_ORIGINAL_EM'] = cpfRaw || '';
            batch.set(db.collection(COLLECTION_EM).doc(), alunoData);
            autoIdImportedCount++;
        }
        // --- FIM DA NOVA LÓGICA DE ID E GRAVAÇÃO (ETAPA 2) ---

        alunoData['NOME_ALUNO_NORMALIZED'] = studentNameNormalized;
        alunoData['NOME_ALUNO_TOKENS'] = nameTokens;
        alunoData['DATA_IMPORTACAO_ARQUIVO'] = dataAtualizacaoEMLocal;

        if (cpfCleaned && cpfCleaned.length === 11) {
            batch.set(db.collection(COLLECTION_EM).doc(`EM-${cpfCleaned}`), alunoData, { merge: true });
            importedCount++;
        } else {
            console.warn(`[EM] Linha ${i + 3}: CPF inválido/ausente. Importando com ID automático.`);
            alunoData['CPF_ORIGINAL_EM'] = cpfRaw || '';
            batch.set(db.collection(COLLECTION_EM).doc(), alunoData);
            autoIdImportedCount++;
        }

        if ((i + 1) % BATCH_SIZE === 0 || i === dataRows.length - 1) {
            try {
                await batch.commit();
                console.log(`[EM] Importando: ${((i + 1) / dataRows.length * 100).toFixed(2)}%`);
                batch = db.batch();
            } catch (error) {
                console.error(`[EM] Erro no lote (a partir da linha ${i + 3}):`, error);
                errorCount++;
                batch = db.batch();
            }
        }
    }
    console.log(`[EM] Importação concluída. ${importedCount} com CPF, ${autoIdImportedCount} sem CPF, ${errorCount} lotes com falha. Data do arquivo: ${dataAtualizacaoEMLocal}.`);
}

// Função para a planilha "Frequência (Formato HL)"
async function importarFrequenciaHL(filePath) {
    console.log(`[FREQ-HL] Iniciando importação de Frequência (HL) do arquivo: ${filePath}`);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    if (rawJson.length < 2) {
        console.error('[FREQ-HL] Erro: Arquivo de Frequência (HL) vazio ou com formato incorreto.');
        return;
    }
    const headers = rawJson[0].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
    const dataRows = rawJson.slice(1);
    const studentsFrequenciaData = {};

    for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

        const cpfCleaned = String(obj['ESTUDANTE_CPF'] || '').replace(/\D/g, '');
        if (!cpfCleaned || cpfCleaned.length !== 11) {
            console.warn(`[FREQ-HL] Linha ${i + 2}: CPF inválido/ausente.`);
            continue;
        }

        if (!studentsFrequenciaData[cpfCleaned]) {
            const studentNameNormalized = normalizeString(obj['ESTUDANTE_NOME'] || '');
            studentsFrequenciaData[cpfCleaned] = {
                ESTUDANTE_CPF: cpfCleaned, ESTUDANTE_NOME: obj['ESTUDANTE_NOME'] || '',
                NOME_ALUNO_NORMALIZED_FREQ: studentNameNormalized,
                NOME_ALUNO_TOKENS_FREQ: studentNameNormalized.split('_').filter(t => t.length > 1),
                FREQUENCIA_MESES: {}, HL_PRESENTE_TOTAL: 0, HL_OFERTADA_TOTAL: 0,
            };
        }

        const mesReferencia = obj['MES_REFERENCIA'];
        const hlPresente = parseFloat(obj['HL_PRESENTE_PERIODO']);
        const hlOfertada = parseFloat(obj['HL_OFERTADA_PERIODO']);

        if (mesReferencia && !isNaN(hlPresente) && !isNaN(hlOfertada) && hlOfertada > 0) {
            const mesAbbr = monthsOrder[parseInt(mesReferencia) - 1];
            if (mesAbbr) {
                studentsFrequenciaData[cpfCleaned].FREQUENCIA_MESES[`${mesAbbr}_PERCENTUAL`] = ((hlPresente / hlOfertada) * 100).toFixed(2) + '%';
                studentsFrequenciaData[cpfCleaned].HL_PRESENTE_TOTAL += hlPresente;
                studentsFrequenciaData[cpfCleaned].HL_OFERTADA_TOTAL += hlOfertada;
            }
        }
    }

    const studentsToImport = Object.values(studentsFrequenciaData);
    studentsToImport.forEach(s => {
        s.ACUMULADO_PERCENTUAL = s.HL_OFERTADA_TOTAL > 0 ? ((s.HL_PRESENTE_TOTAL / s.HL_OFERTADA_TOTAL) * 100).toFixed(2) + '%' : '0.00%';
        delete s.HL_PRESENTE_TOTAL;
        delete s.HL_OFERTADA_TOTAL;
    });

    let batch = db.batch();
    for (let i = 0; i < studentsToImport.length; i++) {
        const studentData = studentsToImport[i];
        batch.set(db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-HL-${studentData.ESTUDANTE_CPF}`), studentData, { merge: true });
        if ((i + 1) % 400 === 0 || i === studentsToImport.length - 1) {
            await batch.commit();
            console.log(`[FREQ-HL] Importando para Firestore: ${((i + 1) / studentsToImport.length * 100).toFixed(2)}%`);
            batch = db.batch();
        }
    }
    console.log(`[FREQ-HL] Importação concluída. ${studentsToImport.length} alunos agregados e importados.`);
}

// Função para a planilha "Frequência (Formato Percentual)"
async function importarFrequenciaPercentual(filePath) {
    console.log(`[FREQ-PD] Iniciando importação de Frequência (Percentual) do arquivo: ${filePath}`);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    if (rawJson.length < 3) {
        console.error('[FREQ-PD] Erro: Arquivo de Frequência (Percentual) vazio ou com formato incorreto.');
        return;
    }
    
    let dataAtualizacaoLocal = 'Não disponível';
    if (rawJson[0] && rawJson[0][0]) {
        const dateMatch = String(rawJson[0][0]).match(/(\d{2}\/\d{2}\/\d{4})/);
        if (dateMatch) dataAtualizacaoLocal = `Atualizado em: ${dateMatch[0]}`;
    }

    const headers = rawJson[1].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
    const dataRows = rawJson.slice(2);
    
    let batch = db.batch();
    for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

        const cpfCleaned = String(obj['CPF'] || '').replace(/\D/g, '');
        if (!cpfCleaned || cpfCleaned.length !== 11) {
            console.warn(`[FREQ-PD] Linha ${i + 3}: CPF inválido/ausente.`);
            continue;
        }

        const studentNameNormalized = normalizeString(obj['NOME_DO_ESTUDANTE'] || '');
        const studentData = {
            CPF: cpfCleaned,
            NOME: obj['NOME_DO_ESTUDANTE'] || '', // Mapeado da planilha
            // Adicionando os campos que estavam faltando no nível raiz do Firestore para Frequência
            // Usando os nomes que você forneceu da planilha (normalizados)
            NIS: obj['NIS'] || '', // Da Coluna C2 (NIS)
            CODIGO_ENTIDADE: obj['INEP'] || '', // Da Coluna D2 (INEP) - Assumindo que 'INEP' é o cabeçalho real da planilha
            MATRICULA_SGP: obj['MATRICULA_SGP'] || '', // Da Coluna E2 (Matrícula SGP)
            ANO_REFERENCIA: obj['ANO_REFERENCIA'] || '', // Assumindo que 'ANO_REFERENCIA' é o cabeçalho real da Coluna A1
            
            NOME_ALUNO_NORMALIZED_FREQ: studentNameNormalized,
            NOME_ALUNO_TOKENS_FREQ: studentNameNormalized.split('_').filter(t => t.length > 1),
            ACUMULADO_PERCENTUAL: String(obj['ACUMULADO'] || '0%').trim(),
            DATA_ATUALIZACAO_ARQUIVO: dataAtualizacaoLocal,
            FREQUENCIA_MESES: {},
        };

        ['FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'AGO', 'SET', 'OUT', 'NOV'].forEach(mes => {
            studentData.FREQUENCIA_MESES[`${mes}_PERCENTUAL`] = String(obj[mes] || '-').trim();
        });

        batch.set(db.collection(COLLECTION_FREQUENCIA).doc(`FREQ-PD-${cpfCleaned}`), studentData, { merge: true });

        if ((i + 1) % 400 === 0 || i === dataRows.length - 1) {
            await batch.commit();
            console.log(`[FREQ-PD] Importando para Firestore: ${((i + 1) / dataRows.length * 100).toFixed(2)}%`);
            batch = db.batch();
        }
    }
    console.log(`[FREQ-PD] Importação concluída. ${dataRows.length} linhas processadas.`);
}


// Função para a planilha "Acompanhamento de Pagamentos"
async function importarPagamentos(filePath) {
    console.log(`[PAGAMENTOS] Iniciando importação de Pagamentos do arquivo: ${filePath}`);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    if (rawJson.length < 3) {
        console.error('[PAGAMENTOS] Erro: Arquivo de Pagamentos com formato incorreto.');
        return;
    }

    let dataAtualizacaoLocal = 'Não disponível';
    if (rawJson[0] && rawJson[0][0]) {
        const dateMatch = String(rawJson[0][0]).match(/(\d{2}\/\d{2}\/\d{4})/);
        if (dateMatch) dataAtualizacaoLocal = `Processado em: ${dateMatch[0]}`;
    }

    // A planilha de pagamentos tem um layout único que precisa ser mapeado
    const headersMap = {
        A: 'CPF', B: 'NIS', C: 'NOME', D: 'CODIGO_MATRICULA_SGP', E: 'ETAPA_ENSINO',
        F: 'REDE', G: 'CODIGO_INEP', H: 'NOME_DA_UNIDADE_DE_ENSINO', I: 'MUNICIPIO_DA_UNIDADE_DE_ENSINO',
        J: 'TIPO_DE_INCENTIVO', K: 'VALOR_DO_INCENTIVO', L: 'PERIODO_DE_REFERENCIA',
        M: 'DATA_DE_ATUALIZACAO', N: 'STATUS', O: 'DATA_PREVISTA_PAGAMENTO',
        P: 'DESCRICAO_DE_SITUACAO_DA_PARCELA', Q: 'DETALHES_DO_PROCESSAMENTO_DA_PARCELA',
        R: 'DESCRICAO_PROCESSAMENTO_FREQUENCIA', S: 'PENDENCIA_BANCARIA', T: 'DESCRICAO_PENDENCIA_BANCARIA'
    };
    const headers = rawJson[1].map((h, i) => headersMap[XLSX.utils.encode_col(i)] || normalizeString(String(h || ''))).filter(h => h !== '');
    const dataRows = rawJson.slice(2);
    
    const studentsPagamentosData = new Map();

    for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

        const cpfCleaned = String(obj['CPF'] || '').replace(/\D/g, '');
        if (!cpfCleaned || cpfCleaned.length !== 11) {
            console.warn(`[PAGAMENTOS] Linha ${i + 3}: CPF inválido/ausente.`);
            continue;
        }

        let studentEntry = studentsPagamentosData.get(cpfCleaned);
        if (!studentEntry) {
            const studentNameNormalized = normalizeString(obj['NOME'] || '');
            studentEntry = {
                CPF: cpfCleaned, 
                NOME: obj['NOME'] || '', // Mapeado da planilha
                NIS: obj['NIS'] || '', // Mapeado da planilha (Coluna B2)
                CODIGO_MATRICULA_SGP: obj['CODIGO_MATRICULA_SGP'] || '', // Mapeado da planilha (Coluna D2)
                CODIGO_INEP: obj['CODIGO_INEP'] || '', // Mapeado da planilha (Coluna G2)
                NOME_DA_UNIDADE_DE_ENSINO: obj['NOME_DA_UNIDADE_DE_ENSINO'] || '', // Mapeado da planilha (Coluna H2)
                MUNICIPIO_DA_UNIDADE_DE_ENSINO: obj['MUNICIPIO_DA_UNIDADE_DE_ENSINO'] || '', // Mapeado da planilha (Coluna I2)
                ETAPA_ENSINO: obj['ETAPA_ENSINO'] || '', // Mapeado da planilha (Coluna E2)
                
                NOME_ALUNO_NORMALIZED_PAG: studentNameNormalized,
                NOME_ALUNO_TOKENS_PAG: studentNameNormalized.split('_').filter(t => t.length > 1),
                DATA_IMPORTACAO_ARQUIVO: dataAtualizacaoLocal, 
                PARCELAS: []
            };
            studentsPagamentosData.set(cpfCleaned, studentEntry);
        }

        const parcelaDetails = {
            TIPO_DE_INCENTIVO: obj['TIPO_DE_INCENTIVO'] || '',
            VALOR_DO_INCENTIVO: obj['VALOR_DO_INCENTIVO'] || '',
            PERIODO_DE_REFERENCIA: obj['PERIODO_DE_REFERENCIA'] || '',
            // Adicionando o campo DATA_DE_ATUALIZACAO aqui
            DATA_DE_ATUALIZACAO: obj['DATA_DE_ATUALIZACAO'] || '', 
            STATUS: obj['STATUS'] || '',
            DATA_PREVISTA_PAGAMENTO: obj['DATA_PREVISTA_PAGAMENTO'] || '',
            DESCRICAO_DE_SITUACAO_DA_PARCELA: obj['DESCRICAO_DE_SITUACAO_DA_PARCELA'] || '', // Este já deveria estar lá, mas confirmei
            DETALHES_DO_PROCESSAMENTO_DA_PARCELA: obj['DETALHES_DO_PROCESSAMENTO_DA_PARCELA'] || '',
            DESCRICAO_PROCESSAMENTO_FREQUENCIA: obj['DESCRICAO_PROCESSAMENTO_FREQUENCIA'] || '', // Este também
            PENDENCIA_BANCARIA: obj['PENDENCIA_BANCARIA'] || '', // E este
            DESCRICAO_PENDENCIA_BANCARIA: obj['DESCRICAO_PENDENCIA_BANCARIA'] || '', // E este
        };
        studentEntry.PARCELAS.push(parcelaDetails);
    }
    
    const studentsToSave = Array.from(studentsPagamentosData.values());
    let batch = db.batch();
    for (let i = 0; i < studentsToSave.length; i++) {
        const studentData = studentsToSave[i];
        // Importante: Deletar e recriar para garantir que o array de parcelas seja substituído, não mesclado.
        const docRef = db.collection(COLLECTION_PAGAMENTOS).doc(`PAG-${studentData.CPF}`);
        batch.delete(docRef);
        batch.set(docRef, studentData);

        if ((i + 1) % 250 === 0 || i === studentsToSave.length - 1) { // Lotes menores por causa do delete+set
            await batch.commit();
            console.log(`[PAGAMENTOS] Importando para Firestore: ${((i + 1) / studentsToSave.length * 100).toFixed(2)}%`);
            batch = db.batch();
        }
    }
    console.log(`[PAGAMENTOS] Importação concluída. ${studentsToSave.length} alunos agregados e importados.`);
}


// Função para a planilha "Movimentados Multi-matrícula"
async function importarMovimentadosMulti(filePath) {
    console.log(`[MOV-MULTI] Iniciando importação de Matrículas EntreRedes do arquivo: ${filePath}`);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    if (rawJson.length < 2) {
        console.error('[MOV-MULTI] Erro: Arquivo de Matrículas EntreRedes vazio ou com formato incorreto.');
        return;
    }

    const headers = rawJson[0].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
    const dataRows = rawJson.slice(1);
    
    let batch = db.batch();
    for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

        const cpfCleaned = String(obj['ESTUDANTE_CPF'] || '').replace(/\D/g, '');
        const idSgpMatricula = String(obj['ID_SGP_MATRICULA'] || '').replace(/\D/g, '');

        if (cpfCleaned && cpfCleaned.length === 11 && idSgpMatricula) {
            const studentNameNormalized = normalizeString(obj['ESTUDANTE_NOME'] || '');
            const matriculaData = {
                ...obj,
                ESTUDANTE_CPF: cpfCleaned,
                ESTUDANTE_NOME_NORMALIZED_MOV_MM: studentNameNormalized,
                ESTUDANTE_NOME_TOKENS_MOV_MM: studentNameNormalized.split('_').filter(t => t.length > 1),
            };
            const docId = `MOV-MM-${cpfCleaned}-${idSgpMatricula}`;
            batch.set(db.collection(COLLECTION_MOVIMENTADOS_MULTIMATRICULA).doc(docId), matriculaData, { merge: true });
        } else {
             console.warn(`[MOV-MULTI] Linha ${i + 2}: CPF ou ID_SGP_MATRICULA inválido/ausente.`);
        }
        
        if ((i + 1) % 400 === 0 || i === dataRows.length - 1) {
            await batch.commit();
            console.log(`[MOV-MULTI] Importando: ${((i + 1) / dataRows.length * 100).toFixed(2)}%`);
            batch = db.batch();
        }
    }
    console.log(`[MOV-MULTI] Importação concluída.`);
}

// Função para a planilha "Movimentados Intra-rede"
async function importarIntraRede(filePath) {
    console.log(`[INTRA-REDE] Iniciando importação de Matrículas IntraRede do arquivo: ${filePath}`);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    if (rawJson.length < 2) {
        console.error('[INTRA-REDE] Erro: Arquivo de Matrículas IntraRede vazio ou com formato incorreto.');
        return;
    }

    const headers = rawJson[0].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
    const dataRows = rawJson.slice(1);

    let batch = db.batch();
    for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

        const cpfCleaned = String(obj['ESTUDANTE_CPF'] || '').replace(/\D/g, '');
        const idSgpMatricula = String(obj['ID_SGP_MATRICULA'] || '').replace(/\D/g, '');

        if (cpfCleaned && cpfCleaned.length === 11 && idSgpMatricula) {
            const studentNameNormalized = normalizeString(obj['ESTUDANTE_NOME'] || '');
            const matriculaData = {
                ...obj,
                ESTUDANTE_CPF: cpfCleaned,
                ESTUDANTE_NOME_NORMALIZED_MOV_IR: studentNameNormalized,
                ESTUDANTE_NOME_TOKENS_MOV_IR: studentNameNormalized.split('_').filter(t => t.length > 1),
            };
            const docId = `MOV-IR-${cpfCleaned}-${idSgpMatricula}`;
            batch.set(db.collection(COLLECTION_MOVIMENTADOS_INTRAREDE_DF).doc(docId), matriculaData, { merge: true });
        } else {
             console.warn(`[INTRA-REDE] Linha ${i + 2}: CPF ou ID_SGP_MATRICULA inválido/ausente.`);
        }
        
        if ((i + 1) % 400 === 0 || i === dataRows.length - 1) {
            await batch.commit();
            console.log(`[INTRA-REDE] Importando: ${((i + 1) / dataRows.length * 100).toFixed(2)}%`);
            batch = db.batch();
        }
    }
    console.log(`[INTRA-REDE] Importação concluída.`);
}

// --- FUNÇÃO MESTRA PARA GERAR O BACKUP CORRETO E CONSOLIDADO ---
async function gerarBackupConsolidado(outputJsonlPath, ...inputXlsxPaths) {
    console.log('[BACKUP MESTRE] Iniciando a criação do backup consolidado e corrigido...');
    
    // Garante que o ficheiro de saída esteja limpo antes de começar
    if (fs.existsSync(outputJsonlPath)) {
        fs.unlinkSync(outputJsonlPath);
        console.log(`[BACKUP MESTRE] Ficheiro de backup antigo "${outputJsonlPath}" eliminado.`);
    }

    let headers = [];

    // Primeiro, lê os cabeçalhos do PRIMEIRO ficheiro
    try {
        const firstFilePath = inputXlsxPaths[0];
        console.log(`[BACKUP MESTRE] Lendo cabeçalhos de: "${firstFilePath}"`);
        const firstFileData = fs.readFileSync(firstFilePath);
        const firstWorkbook = XLSX.read(firstFileData, { type: 'buffer' });
        const firstSheetName = firstWorkbook.SheetNames[0];
        const firstWorksheet = firstWorkbook.Sheets[firstSheetName];
        const firstJson = XLSX.utils.sheet_to_json(firstWorksheet, { header: 1, raw: true, defval: null });
        
        if (firstJson.length > 0) {
            headers = firstJson[0].map(h => normalizeString(String(h || '')));
            console.log(`[BACKUP MESTRE] Cabeçalhos capturados com sucesso.`);
        } else {
            throw new Error("O primeiro ficheiro está vazio ou não tem cabeçalhos.");
        }
    } catch (error) {
        console.error("[BACKUP MESTRE] Erro fatal ao ler os cabeçalhos. O processo não pode continuar.", error);
        return;
    }

    const stream = fs.createWriteStream(outputJsonlPath, { flags: 'a' });

    // Agora, processa TODOS os ficheiros
    for (const filePath of inputXlsxPaths) {
        console.log(`[BACKUP MESTRE] Processando dados de: "${filePath}"`);
        const fileData = fs.readFileSync(filePath);
        const workbook = XLSX.read(fileData, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Converte para JSON, mas IGNORA a primeira linha (que seria o cabeçalho)
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null }).slice(1);

        for (const row of jsonData) {
            const normalizedRow = {};
            headers.forEach((header, index) => {
                if (header) { // Ignora colunas sem cabeçalho
                    normalizedRow[header] = row[index];
                }
            });
            stream.write(JSON.stringify(normalizedRow) + '\n');
        }
        console.log(`[BACKUP MESTRE] ... ${jsonData.length} linhas de dados de "${filePath}" adicionadas.`);
    }

    stream.end();
    console.log(`[BACKUP MESTRE] Criação do backup em "${outputJsonlPath}" concluída com sucesso!`);
}

// #################### INÍCIO DO CÓDIGO PARA ADICIONAR ####################

// --- NOVAS FUNÇÕES PARA O PLANO DEFINITIVO ---

// Função para converter um XLSX em um arquivo JSON Lines (.jsonl), adicionando ao final.
async function converterXLSXParaJSONL(xlsxPath, jsonlPath) {
    console.log(`[JSONL] Convertendo "${xlsxPath}" e adicionando em "${jsonlPath}"`);
    
    // Lê a planilha
    const data = fs.readFileSync(xlsxPath);
    const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

    const headers = rawJson[0].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
    const dataRows = rawJson.slice(1);

    // Cria um stream de escrita que adiciona ao final do arquivo
    const stream = fs.createWriteStream(jsonlPath, { flags: 'a' });

    for (const row of dataRows) {
        const obj = {};
        headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });
        
        // Escreve o objeto como uma linha no arquivo .jsonl
        stream.write(JSON.stringify(obj) + '\n');
    }

    stream.end();
    console.log(`[JSONL] ${dataRows.length} linhas de "${xlsxPath}" foram adicionadas com sucesso em "${jsonlPath}".`);
}

// Função para importar um arquivo JSON Lines (.jsonl) para o Firestore - VERSÃO CONTINUÁVEL
async function importarJSONLParaColecao(jsonlPath, collectionName, startLine = 1) {
    console.log(`[JSONL-IMPORT] Iniciando importação de "${jsonlPath}" para a coleção "${collectionName}".`);
    if (startLine > 1) {
        console.log(`[JSONL-IMPORT] CONTINUANDO A PARTIR DA LINHA: ${startLine}`);
    }
    
    const BATCH_SIZE = 250; // Lotes menores para evitar timeout
    let batch = db.batch();
    let importedCount = 0;
    let currentLine = 0;

    const fileStream = fs.createReadStream(jsonlPath);
    const rl = require('readline').createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });
    
    // Lê o arquivo linha por linha
    for await (const line of rl) {
        currentLine++;
        if (currentLine < startLine) {
            continue; // Pula as linhas que já foram importadas
        }

        const docData = JSON.parse(line);
        let docRef;

        const cpfRaw = docData['ESTUDANTE_CPF'];
        const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;
        const idSgpMatricula = String(docData['ID_SGP_MATRICULA'] || '').trim();

        if (cpfCleaned && cpfCleaned.length === 11 && idSgpMatricula) {
            const docId = `${cpfCleaned}-${idSgpMatricula}`;
            docRef = db.collection(collectionName).doc(docId);
        } else {
            docRef = db.collection(collectionName).doc();
        }

        batch.set(docRef, docData);
        importedCount++;

        if (importedCount % BATCH_SIZE === 0) {
            await batch.commit();
            // Adiciona uma pequena pausa para o emulador processar
            await new Promise(resolve => setTimeout(resolve, 50)); 
            console.log(`[JSONL-IMPORT] ... Lote enviado. Total de linhas processadas nesta execução: ${importedCount} (parou na linha ${currentLine})`);
            batch = db.batch();
        }
    }

    // Envia o último lote, se houver
    if (batch.length > 0) {
        await batch.commit();
    }

    console.log(`[JSONL-IMPORT] Importação concluída. Total de linhas processadas nesta execução: ${importedCount}.`);
    return importedCount;
}

// --- Função Principal (Roteador de Comandos) ---
async function main() {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        console.log('Uso: node importadorFirebase.js <operacao> [argumentos...] [--start <linha_inicial>] [--end <linha_final>]');
        console.log('Uso: node importadorFirebase.js <operacao> [argumentos...]');
        console.log('Operações de importação XLSX: geral, em, frequencia_hl, frequencia_percentual, pagamentos, movimentados_multi, intrarede');
        console.log('  Ex: node importadorFirebase.js em "C:/caminho/arquivo_em.xlsx"');
        console.log('Operações de gerenciamento: limpar, exportar_json, importar_json');
        console.log('  Ex: node importadorFirebase.js limpar COLLECTION_ALL');
        console.log('  Ex: node importadorFirebase.js exportar_json estudantes "C:/backup/estudantes.json"');
        return;
    }

    const tipoOperacao = args[0];
    const arg1 = args[1];
    const arg2 = args[2];
    
    let startRow, endRow;
    const startIndex = args.indexOf('--start');
    if (startIndex !== -1 && args[startIndex + 1]) {
        startRow = parseInt(args[startIndex + 1], 10);
    }
    const endIndex = args.indexOf('--end');
    if (endIndex !== -1 && args[endIndex + 1]) {
        endRow = parseInt(args[endIndex + 1], 10);
    }

    let startLine = 1;
    const startLineIndex = args.indexOf('--startLine');
    if (startLineIndex !== -1 && args[startLineIndex + 1]) {
        startLine = parseInt(args[startLineIndex + 1], 10);
    }

    try {
        switch (tipoOperacao) {
            case 'geral':
                if (!arg1 || !fs.existsSync(arg1)) {
                    console.error(`Erro: Arquivo não encontrado para a operação "${tipoOperacao}": ${arg1}`);
                    return;
                }
                // Passa os parâmetros de start/end para a função
                await importarDadosGerais(arg1, startRow, endRow);
                break;
            case 'em':
            case 'frequencia_hl':
            case 'frequencia_percentual':
            case 'pagamentos':
            case 'movimentados_multi':
            case 'intrarede':
                if (!arg1 || !fs.existsSync(arg1)) {
                    console.error(`Erro: Arquivo não encontrado para a operação "${tipoOperacao}": ${arg1}`);
                    return;
                }
                const importFunctions = {
                    geral: importarDadosGerais, em: importarDadosEM, frequencia_hl: importarFrequenciaHL,
                    frequencia_percentual: importarFrequenciaPercentual, pagamentos: importarPagamentos,
                    movimentados_multi: importarMovimentadosMulti, intrarede: importarIntraRede
                };
                await importFunctions[tipoOperacao](arg1);
                break;

            case 'limpar':
                if (!arg1) {
                    console.error('Erro: Especifique a coleção a limpar ou "COLLECTION_ALL".');
                    return;
                }
                await limparColecao(arg1);
                break;

            case 'exportar_json':
                if (!arg1 || !arg2) {
                    console.error('Erro: Especifique a coleção e o caminho do arquivo de saída.');
                    return;
                }
                await exportarColecaoParaJSON(arg1, arg2);
                break;

            case 'importar_json':
                if (!arg1 || !fs.existsSync(arg1) || !arg2) {
                    console.error('Erro: Especifique um arquivo JSON existente e a coleção de destino.');
                    return;
                }
                await importarJSONParaColecao(arg1, arg2);
                break;

            case 'converter_xlsx_jsonl':
                if (!arg1 || !arg2) {
                    console.error('Erro: Especifique o arquivo XLSX de entrada e o arquivo JSONL de saída.');
                    return;
                }
                await converterXLSXParaJSONL(arg1, arg2);
                break;

            case 'importar_jsonl':
                if (!arg1 || !arg2) {
                    console.error('Erro: Especifique o arquivo JSONL de entrada e a coleção de destino.');
                    return;
                }
                await importarJSONLParaColecao(arg1, arg2, startLine);
                break;
            case 'gerar_backup':
                if (args.length < 3) {
                    console.error('Erro: Uso: gerar_backup <arquivo_saida.jsonl> <arquivo_entrada1.xlsx> [arquivo_entrada2.xlsx] ...');
                    return;
                }
                const outputPath = args[1];
                const inputPaths = args.slice(2);
                await gerarBackupConsolidado(outputPath, ...inputPaths);
                break;

            default:
                console.error(`Tipo de operação desconhecido: "${tipoOperacao}".`);
        }

    } catch (error) {
        console.error(`ERRO FATAL durante a operação "${tipoOperacao}":`, error);
        process.exit(1); // Encerra o processo com código de erro
    }
}

// Inicia a execução do script
main();