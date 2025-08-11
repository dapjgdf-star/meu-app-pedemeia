// --- testeFinal.js ---
const admin = require('firebase-admin');

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

try {
    admin.initializeApp({ projectId: 'teste-final' });
} catch (e) {
    if (e.code !== 'app/duplicate-app') throw e;
    admin.app();
}

async function executarTesteFinal() {
    const db = admin.firestore();
    const docRef = db.collection('teste_final_e_definitivo').doc('a_prova_esta_aqui');

    console.log('1. TENTANDO ESCREVER o documento...');
    try {
        await docRef.set({ status: 'escrito com sucesso', timestamp: new Date() });
        console.log('✅ SUCESSO NA ESCRITA. O comando foi enviado sem erro.');
    } catch (error) {
        console.error('❌ ERRO CRÍTICO NA ESCRITA:', error);
        return; // Para o teste se a escrita falhar
    }

    console.log('\n2. PAUSA de 2 segundos para o emulador processar...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('3. TENTANDO LER o mesmo documento de volta...');
    try {
        const doc = await docRef.get();
        if (doc.exists) {
            console.log('✅✅✅ VITÓRIA! O documento foi ESCRITO e LIDO de volta.');
            console.log('Isto PROVA que a comunicação funciona. O problema é de persistência ou visualização.');
            console.log('Dados lidos:', doc.data());
        } else {
            console.error('❌❌❌ FALHA GRAVE! O script escreveu sem erro, mas ao ler de volta, o dado NÃO EXISTIA.');
            console.error('Isto aponta para um problema sério no emulador ou na sua configuração de projeto.');
        }
    } catch (error) {
        console.error('❌ ERRO CRÍTICO NA LEITURA:', error);
    }
}

executarTesteFinal();