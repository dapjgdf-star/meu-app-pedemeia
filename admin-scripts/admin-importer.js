// Importa as ferramentas que instalamos
const admin = require('firebase-admin');
const xlsx = require('xlsx');
const path = require('path');

// --- INÍCIO DA CONFIGURAÇÃO ---

// 1. Conecta nossa chave de acesso de administrador
const serviceAccount = require('./serviceAccountKey.json');

// 2. ID do seu projeto (para conectar ao emulador)
const projectId = 'pedemeiaapp-seedf';

// 3. Inicializa o Firebase Admin SDK
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// 4. Aponta o SDK para o Emulador do Firestore
const db = admin.firestore();
db.settings({
    host: "localhost:8080",
    ssl: false
});

console.log(`Conectado ao Firestore do projeto '${projectId}' no emulador.`);

// --- FIM DA CONFIGURAÇÃO ---


// =======================================================================
// LÓGICA DE IMPORTAÇÃO DA PLANILHA (import-xlsx)
// =======================================================================

/**
 * Lê uma planilha XLSX e atualiza/cria as regionais e escolas no Firestore.
 * @param {string} filePath - O caminho para o arquivo XLSX.
 */
async function importFromXLSX(filePath) {
    console.log(`Iniciando a importação do arquivo: ${filePath}`);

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
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = xlsx.utils.sheet_to_json(worksheet);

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
            const inep = String(row[COLUNAS.INEP]); // Garante que o INEP seja uma string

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
        for (const nomeRegional in regionaisParaSalvar) {
            const dadosRegional = regionaisParaSalvar[nomeRegional];
            
            // Cria um ID de documento "amigável" para o Firestore (ex: "Regional de Ceilandia" -> "regional_de_ceilandia")
            const docId = nomeRegional.toLowerCase().replace(/ /g, '_').replace(/[^a-z0-9_]/g, '');
            
            const docRef = db.collection('configuracao_regionais').doc(docId);
            
            // Usa { merge: true } para a "atualização inteligente" que você pediu.
            // Isso adiciona/atualiza escolas sem apagar as que já existem no documento.
            await docRef.set(dadosRegional, { merge: true });
            console.log(`- Regional '${nomeRegional}' salva com sucesso no documento '${docId}'.`);
        }

        console.log("\nImportação concluída com sucesso!");

    } catch (error) {
        console.error("\nOcorreu um erro durante a importação:", error);
    }
}


// --- EXECUÇÃO DO SCRIPT ---
// Define o nome do arquivo que o script vai procurar nesta mesma pasta
const nomeDoArquivo = 'regionais.xlsx';
const caminhoDoArquivo = path.join(__dirname, nomeDoArquivo);

// Chama a função principal para iniciar o processo
importFromXLSX(caminhoDoArquivo);