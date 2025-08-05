// C:\Meus Projetos\meu-app-pedemeia\functions\index.js (VERSÃO COM LÓGICA HIERÁRQUICA)

const functions = require("firebase-functions");
const admin = require("firebase-admin");
const cors = require("cors")({origin: true});

admin.initializeApp();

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
            if (error.code === 'auth/id-token-expired') {
                return res.status(401).send("Token de autenticação expirado.");
            }
            return res.status(500).send("Ocorreu um erro inesperado. Verifique os logs.");
        }
    });
});