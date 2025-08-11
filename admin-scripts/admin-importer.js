// --- admin-importer.js (VERSÃO FINAL CORRIGIDA) ---
// Descrição: Script ajustado para agrupar escolas por regional e salvar
//            no Firestore, com a correção da chamada da biblioteca XLSX.

// 1. Importar as bibliotecas necessárias
const admin = require('firebase-admin');
const XLSX = require('xlsx'); // A variável correta é 'XLSX' (maiúsculo)
const fs = require('fs');
const path = require('path');

// --- Bloco de Conexão com o Emulador ---
console.log("Tentando conectar ao emulador do Firestore...");
process.env.GCLOUD_PROJECT = "dev";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

try {
    admin.initializeApp();
    console.log("✅ SDK do Firebase Admin conectado com sucesso ao emulador!");
    console.log(`   - Projeto: '${process.env.GCLOUD_PROJECT}'`);
    console.log(`   - Host do Firestore: '${process.env.FIRESTORE_EMULATOR_HOST}'`);
} catch (e) {
    if (e.code !== 'app/duplicate-app') {
        console.error("❌ Falha ao inicializar o Firebase Admin SDK:", e);
        throw e;
    }
    admin.app();
    console.log("ℹ️  SDK do Firebase Admin já estava inicializado. Usando instância existente.");
}

const db = admin.firestore();
// --- Fim do Bloco de Conexão ---


// =======================================================================
// LÓGICA DE IMPORTAÇÃO DA PLANILHA
// =======================================================================

/**
 * Lê uma planilha XLSX e atualiza/cria as regionais e escolas no Firestore.
 * @param {string} filePath - O caminho para o arquivo XLSX.
 */
async function importFromXLSX(filePath) {
    console.log(`\nIniciando a importação do arquivo: ${filePath}`);

    // --- 1. CONFIGURAÇÃO DA LEITURA ---
    // Mapeia os nomes das colunas da sua planilha para o nosso código.
    // IMPORTANTE: Verifique se estes nomes batem EXATAMENTE com os cabeçalhos da sua planilha.
    const COLUNAS = {
        REGIONAL: 'REGIONAL',
        ESCOLA: 'ESCOLA',
        INEP: 'INEP'
    };

    // --- 2. LEITURA E PROCESSAMENTO DA PLANILHA ---
    try {
        if (!fs.existsSync(filePath)) {
            console.error(`\n🔥 ERRO: Arquivo não encontrado em ${filePath}`);
            return;
        }

        // CORREÇÃO: Usando 'XLSX' (maiúsculo) como foi importado
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
            console.error("Erro: A planilha está vazia ou não pôde ser lida.");
            return;
        }

        console.log(`Encontradas ${jsonData.length} linhas na planilha. Agrupando por regional...`);

        const regionaisParaSalvar = {};

        // Agrupa todas as escolas por regional
        for (const row of jsonData) {
            const nomeRegional = row[COLUNAS.REGIONAL];
            const nomeEscola = row[COLUNAS.ESCOLA];
            const inep = row[COLUNAS.INEP] ? String(row[COLUNAS.INEP]) : null; // Garante que o INEP seja uma string

            if (!nomeRegional || !nomeEscola || !inep) {
                console.warn("Linha ignorada por conter dados vazios:", row);
                continue;
            }

            // Se a regional ainda não foi adicionada ao nosso objeto, inicializa ela
            if (!regionaisParaSalvar[nomeRegional]) {
                regionaisParaSalvar[nomeRegional] = {
                    nome_exibicao: nomeRegional,
                    escolas: {} // Inicializa o mapa de escolas
                };
            }
            // Adiciona a escola ao mapa da regional correspondente
            regionaisParaSalvar[nomeRegional].escolas[inep] = nomeEscola;
        }

        console.log(`Dados agrupados em ${Object.keys(regionaisParaSalvar).length} regionais. Salvando no Firestore...`);

        // --- 3. SALVANDO OS DADOS NO FIRESTORE ---
        const batch = db.batch();

        for (const nomeRegional in regionaisParaSalvar) {
            const dadosRegional = regionaisParaSalvar[nomeRegional];

            // Cria um ID de documento "amigável" para o Firestore (ex: "Regional de Ceilandia" -> "regional_de_ceilandia")
            const docId = nomeRegional.toLowerCase().replace(/ /g, '_').replace(/[^a-z0-9_]/g, '');
            const docRef = db.collection('configuracao_regionais').doc(docId);

            // Usa { merge: true } para a "atualização inteligente".
            // Isso adiciona/atualiza escolas sem apagar as que já existem no documento.
            batch.set(docRef, dadosRegional, { merge: true });
        }

        await batch.commit();
        console.log(`\n🎉 Sucesso! ${Object.keys(regionaisParaSalvar).length} regionais foram salvas/atualizadas.`);

    } catch (error) {
        console.error("\n🔥 Ocorreu um erro durante a importação:", error);
    }
}


// --- EXECUÇÃO DO SCRIPT ---
// Define o nome do arquivo que o script vai procurar nesta mesma pasta
const nomeDoArquivo = 'regionais.xlsx';
const caminhoDoArquivo = path.join(__dirname, nomeDoArquivo);

// Chama a função principal para iniciar o processo
importFromXLSX(caminhoDoArquivo);
