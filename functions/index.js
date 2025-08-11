// C:\Meus Projetos\meu-app-pedemeia\functions\index.js (VERSÃO COMPLETA E CORRIGIDA)

// --- 1. Importações ---
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const cors = require("cors")({origin: true});
const XLSX = require('xlsx'); // Dependência para a nova função
const fs = require('fs');     // Dependência para a nova função
const path = require('path');

// --- 2. Inicialização do Admin SDK ---
const { FieldValue } = require("firebase-admin/firestore");
admin.initializeApp();

// --- 3. Constantes e Funções Auxiliares Globais ---
const db = admin.firestore();

// Constantes copiadas do seu script importadorFirebase.js
const COLLECTION_GERAL = 'estudantes';
// (Se outras funções de importação precisarem de mais constantes, elas virão aqui)

// Funções auxiliares copiadas do seu script importadorFirebase.js
function normalizeString(str) {
    if (!str) return '';
    return String(str).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s\u00A0]+/g, '_').toUpperCase().trim();
}

// --- SUAS FUNÇÕES ORIGINAIS (INTACTAS) ---

exports.createUser = functions.https.onRequest((req, res) => {
    return cors(req, res, async () => {
        try {
            // --- PASSO 1: Verificação de Autenticação (Quem está chamando?) ---
            const authorizationHeader = req.headers.authorization || "";
            if (!authorizationHeader.startsWith("Bearer ")) {
                console.error("Token de autenticação ausente.");
                return res.status(401).send("Não autenticado.");
            }

            const idToken = authorizationHeader.split("Bearer ")[1];
            const decodedToken = await admin.auth().verifyIdToken(idToken);
            const callerUid = decodedToken.uid;

            // --- PASSO 2: Verificação de Permissão (O que ele pode fazer?) ---
            const userProfileRef = admin.firestore().collection("perfis_usuarios").doc(callerUid);
            const userProfileSnap = await userProfileRef.get();

            if (!userProfileSnap.exists) {
                return res.status(403).send("Perfil do usuário chamador não encontrado.");
            }

            const callerProfile = userProfileSnap.data();
            const callerRole = callerProfile.tipo_perfil;
            const data = req.body.data; // Dados do novo usuário a ser criado

            // --- NOVA LÓGICA DE PERMISSÃO HIERÁRQUICA ---

            // Regra Geral: Apenas 'master' e 'ponto_focal' podem criar usuários.
            if (callerRole !== "master" && callerRole !== "ponto_focal") {
                console.error(`Usuário ${callerUid} (${callerRole}) tentou criar usuário sem permissão.`);
                return res.status(403).send("Permissão negada. Apenas administradores podem criar usuários.");
            }

            // Regras Específicas para 'ponto_focal'
            if (callerRole === "ponto_focal") {
                // REGRA 1: Ponto Focal só pode criar Secretário Escolar.
                if (data.tipo_perfil !== "secretario_escolar") {
                    console.error(`Ponto Focal ${callerUid} tentou criar um usuário do tipo '${data.tipo_perfil}'.`);
                    return res.status(403).send("Permissão negada. Pontos Focais só podem criar Secretários Escolares.");
                }

                // REGRA 2: O INEP do novo secretário DEVE estar na lista de INEPs permitidos do Ponto Focal.
                const targetInep = data.ineps_permitidos[0]; // Secretário só tem um INEP.
                const callerAllowedIneps = callerProfile.ineps_permitidos || [];

                if (!callerAllowedIneps.includes(targetInep)) {
                    console.error(`Ponto Focal ${callerUid} tentou atribuir o INEP ${targetInep}, que não está em sua lista de permissões.`);
                    return res.status(403).send("Permissão negada. Você só pode criar usuários para escolas dentro da sua regional.");
                }
            }
            // O perfil 'master' pula essas verificações e pode fazer tudo.

            // --- PASSO 3: Criação do Usuário (Se todas as permissões passaram) ---
            const {email, password, tipo_perfil, ineps_permitidos} = data;

            const userRecord = await admin.auth().createUser({
                email: email,
                password: password,
                emailVerified: false,
                disabled: false,
            });
            console.log("Usuário criado com sucesso no Authentication:", userRecord.uid);

            const newProfileData = {
                email: email,
                tipo_perfil: tipo_perfil,
                ineps_permitidos: ineps_permitidos || [],
                status: "ativo",
            };

            await admin.firestore().collection("perfis_usuarios").doc(userRecord.uid).set(newProfileData);
            console.log("Perfil criado com sucesso no Firestore para o UID:", userRecord.uid);

            // --- PASSO 4: Enviar uma resposta de sucesso ---
            return res.status(200).send({
                data: {
                    status: "success",
                    message: `Usuário ${email} criado com sucesso!`,
                    uid: userRecord.uid,
                },
            });

         } catch (error) {
            console.error("Erro detalhado na Cloud Function:", error);

            // NOVO BLOCO: Identifica o erro específico de e-mail duplicado
            if (error.code === 'auth/email-already-exists') {
                // Retorna um status 409 (Conflito) e uma mensagem clara
                return res.status(409).send("Este e-mail já está cadastrado no sistema.");
            }

            if (error.code === 'auth/id-token-expired') {
                return res.status(401).send("Token de autenticação expirado.");
            }
            
            // Se não for nenhum dos erros conhecidos, retorna o erro genérico
            return res.status(500).send("Ocorreu um erro inesperado. Verifique os logs.");
        }
    });
});

exports.requestAccess = functions.https.onRequest((req, res) => {
    return cors(req, res, async () => {
        if (req.method !== 'POST') {
            return res.status(405).send('Método não permitido');
        }
        try {
            const { nome, email, password, matricula, telefone, regional, inep } = req.body.data;
            if (!nome || !email || !password || !regional || !inep) {
                return res.status(400).send({ data: { status: "error", message: "Dados incompletos. Nome, e-mail, senha, regional e escola são obrigatórios." } });
            }
            const userRecord = await admin.auth().createUser({
                email: email,
                password: password,
                displayName: nome,
                emailVerified: false,
                disabled: false,
            });
            console.log("Usuário criado no Authentication com UID:", userRecord.uid);
            console.log("Debug:", {
                adminObjectExists: !!admin,
                firestoreServiceExists: !!admin.firestore,
                fieldValueObjectExists: !!admin.firestore.FieldValue
            });
            const newProfileData = {
                nome: nome,
                email: email,
                matricula: matricula || null,
                telefone: telefone || null,
                regional_ensino: regional,
                ineps_permitidos: [inep],
                tipo_perfil: "solicitante",
                status: "pendente",
                data_solicitacao: FieldValue.serverTimestamp(),
                termo_responsabilidade_aceito: false,
                data_aceite_termo: null
            };
            await admin.firestore().collection("perfis_usuarios").doc(userRecord.uid).set(newProfileData);
            console.log("Perfil pendente criado no Firestore para o UID:", userRecord.uid);
            return res.status(200).send({ data: { status: "success", message: "Solicitação de acesso enviada com sucesso! Aguarde a aprovação de um administrador." } });
        } catch (error) {
            console.error("Erro detalhado na função 'requestAccess':", error);
            if (error.code === 'auth/email-already-exists') {
                return res.status(409).send({ data: { status: "error", message: "Este e-mail já está em uso no sistema." } });
            }
            return res.status(500).send({ data: { status: "error", message: "Ocorreu um erro inesperado ao processar sua solicitação." } });
        }
    });
});

exports.approveAccess = functions.https.onRequest((req, res) => {
    return cors(req, res, async () => {
        if (req.method !== 'POST') {
            return res.status(405).send('Método não permitido');
        }
        try {
            const authorizationHeader = req.headers.authorization || "";
            if (!authorizationHeader.startsWith("Bearer ")) {
                return res.status(401).send("Não autenticado.");
            }
            const idToken = authorizationHeader.split("Bearer ")[1];
            const decodedToken = await admin.auth().verifyIdToken(idToken);
            const adminUid = decodedToken.uid;
            const adminProfileSnap = await admin.firestore().collection("perfis_usuarios").doc(adminUid).get();
            if (!adminProfileSnap.exists) {
                return res.status(403).send("Perfil do administrador não encontrado.");
            }
            const adminProfile = adminProfileSnap.data();
            const adminRole = adminProfile.tipo_perfil;
            if (adminRole !== "master" && adminRole !== "ponto_focal") {
                return res.status(403).send("Permissão negada. Apenas administradores podem executar esta ação.");
            }
            const { targetUid, newStatus, finalRole } = req.body.data;
            if (!targetUid || !newStatus || !finalRole) {
                return res.status(400).send("Dados incompletos. 'targetUid', 'newStatus' e 'finalRole' são necessários.");
            }
            if (newStatus !== 'ativo' && newStatus !== 'negado') {
                return res.status(400).send("Status inválido. Use 'ativo' ou 'negado'.");
            }
            if (adminRole === 'ponto_focal') {
                const targetUserSnap = await admin.firestore().collection("perfis_usuarios").doc(targetUid).get();
                if (!targetUserSnap.exists) {
                    return res.status(404).send("Usuário alvo não encontrado.");
                }
                const targetUserRegional = targetUserSnap.data().regional_ensino;
                if (adminProfile.regional_ensino !== targetUserRegional) {
                    return res.status(403).send("Permissão negada. Você só pode gerenciar usuários da sua regional.");
                }
            }
            const targetProfileRef = admin.firestore().collection("perfis_usuarios").doc(targetUid);
            await targetProfileRef.update({
                status: newStatus,
                tipo_perfil: finalRole,
                data_decisao: FieldValue.serverTimestamp(),
                aprovado_por: adminUid
            });
            console.log(`Usuário ${targetUid} teve seu status alterado para '${newStatus}' pelo admin ${adminUid}`);
            return res.status(200).send({ data: { status: "success", message: `Usuário ${newStatus === 'ativo' ? 'aprovado' : 'negado'} com sucesso!` } });
        } catch (error) {
            console.error("Erro na função 'approveAccess':", error);
            return res.status(500).send("Ocorreu um erro inesperado.");
        }
    });
});

exports.acceptTerms = functions.https.onRequest((req, res) => {
    return cors(req, res, async () => {
        if (req.method !== 'POST') {
            return res.status(405).send('Método não permitido');
        }
        try {
            const authorizationHeader = req.headers.authorization || "";
            if (!authorizationHeader.startsWith("Bearer ")) {
                return res.status(401).send("Não autenticado.");
            }
            const idToken = authorizationHeader.split("Bearer ")[1];
            const decodedToken = await admin.auth().verifyIdToken(idToken);
            const uid = decodedToken.uid;
            const userProfileRef = admin.firestore().collection("perfis_usuarios").doc(uid);
            await userProfileRef.update({
                termo_responsabilidade_aceito: true,
                data_aceite_termo: FieldValue.serverTimestamp()
            });
            console.log(`Usuário ${uid} aceitou os termos de responsabilidade.`);
            return res.status(200).send({ data: { status: "success", message: "Termos aceitos com sucesso!" } });
        } catch (error) {
            console.error("Erro na função 'acceptTerms':", error);
            return res.status(500).send("Ocorreu um erro inesperado ao aceitar os termos.");
        }
    });
});


// --- NOSSA NOVA FUNÇÃO DE IMPORTAÇÃO ---
exports.importarDadosGerais = functions.https.onRequest(async (req, res) => {
    console.log("A função 'importarDadosGerais' foi acionada via HTTP!");
    const filePath = path.join(__dirname, 'planilha-estudantes-rede-27_1-1.xlsx');

    try {
        let importedCount = 0;
        let autoIdImportedCount = 0;
        let errorCount = 0;

        console.log(`[GERAL] Iniciando importação de dados gerais do arquivo: ${filePath}`);
        const data = fs.readFileSync(filePath);
        const workbook = XLSX.read(data, { type: 'buffer', raw: true, defval: null });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });

        if (rawJson.length < 2) {
            console.error('[GERAL] Erro: O arquivo da Base Geral está vazio ou não pôde ser lido.');
            return res.status(400).send('Erro: O arquivo da Base Geral está vazio ou não pôde ser lido.');
        }

        const headers = rawJson[0].map(h => normalizeString(String(h || ''))).filter(h => h !== '');
        const dataRows = rawJson.slice(1);
        const BATCH_SIZE = 400;
        let batch = db.batch();

        for (let i = 0; i < dataRows.length; i++) {
            const row = dataRows[i];
            const obj = {};
            headers.forEach((header, index) => { obj[header] = row[index] ?? ''; });

            const studentName = obj['ESTUDANTE_NOME'] || '';
            const studentNameNormalized = normalizeString(studentName);
            const nameTokens = studentNameNormalized.split('_').filter(token => token.length > 1);
            const cpfRaw = obj['ESTUDANTE_CPF'];
            const cpfCleaned = cpfRaw ? String(cpfRaw).replace(/\D/g, '') : null;

            const alunoData = {};
            for (const key in obj) {
                let value = obj[key];
                if (typeof value === 'string') value = value.trim();
                if (['NIS', 'CEP', 'CODIGO_INEP_DA_ESCOLA', 'NUMERO', 'CONTA_CAIXA', 'ESTUDANTE_NU_NIS'].includes(key)) value = String(value).replace(/\D/g, '');
                alunoData[key] = value || '';
            }

            alunoData['ESTUDANTE_CPF'] = (cpfCleaned && cpfCleaned.length === 11) ? cpfCleaned : '';
            alunoData['ESTUDANTE_NOME_NORMALIZED'] = studentNameNormalized;
            alunoData['ESTUDANTE_NOME_TOKENS'] = nameTokens;

            const idSgpMatricula = String(alunoData['ID_SGP_MATRICULA'] || '').trim();

            if (cpfCleaned && cpfCleaned.length === 11 && idSgpMatricula) {
                const docId = `${cpfCleaned}-${idSgpMatricula}`;
                batch.set(db.collection(COLLECTION_GERAL).doc(docId), alunoData);
                importedCount++;
            } else {
                console.warn(`[GERAL] Linha ${i + 2}: CPF ou ID_SGP_MATRICULA inválido/ausente. Importando com ID automático.`);
                alunoData['CPF_ORIGINAL'] = cpfRaw || '';
                batch.set(db.collection(COLLECTION_GERAL).doc(), alunoData);
                autoIdImportedCount++;
            }

            if ((i + 1) % BATCH_SIZE === 0 || i === dataRows.length - 1) {
                try {
                    await batch.commit();
                    console.log(`[GERAL] Importando: ${((i + 1) / dataRows.length * 100).toFixed(2)}%`);
                    batch = db.batch();
                } catch (error) {
                    console.error(`[GERAL] Erro no lote (a partir da linha ${i + 2}):`, error);
                    errorCount++;
                    batch = db.batch();
                }
            }
        }
        
        const mensagemSucesso = `[GERAL] Importação concluída. ${importedCount} com CPF, ${autoIdImportedCount} sem CPF, ${errorCount} lotes com falha.`;
        console.log(mensagemSucesso);
        res.status(200).send(mensagemSucesso);

    } catch (error) {
        console.error("ERRO FATAL durante a importação pela Cloud Function:", error);
        res.status(500).send("Ocorreu um erro fatal durante a importação. Verifique os logs do emulador.");
    }
});