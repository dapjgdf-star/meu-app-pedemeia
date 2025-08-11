// --- scripts/saveEmulator.js ---
const http = require('http');

// MUDANÇA CRÍTICA AQUI
const projectId = 'demo-meu-app'; // Usando um ID no padrão "demo-"

const exportPath = 'firebase-emulator-data';

const options = {
    hostname: '127.0.0.1',
    port: 8080,
    path: `/emulator/v1/projects/${projectId}/databases/(default):export`,
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer owner'
    },
};
// ... o resto do arquivo continua igual ...
const postData = JSON.stringify({});

console.log(`Enviando solicitação para o Firestore salvar os dados em: ./${exportPath}`);
console.log(`Endpoint: http://${options.hostname}:${options.port}${options.path}`);

const req = http.request(options, (res) => {
    let responseBody = '';
    res.on('data', (chunk) => {
        responseBody += chunk;
    });
    res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
            console.log('✅ SUCESSO! O emulador do Firestore confirmou o salvamento dos dados.');
        } else {
            console.error('❌ FALHA! O emulador do Firestore retornou um erro.');
            console.error(`Status: ${res.statusCode}`);
            try {
                console.error('Resposta:', JSON.stringify(JSON.parse(responseBody), null, 2));
            } catch (e) {
                console.error('Resposta (texto puro):', responseBody);
            }
        }
    });
});

req.on('error', (error) => {
    console.error('❌ ERRO CRÍTICO: Não foi possível se conectar ao emulador do Firestore.');
    console.error(error.message);
});

req.write(postData);
req.end();
