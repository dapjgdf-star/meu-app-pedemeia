// --- searchApi.js (VERSÃO FINAL - BILINGUE E ADAPTADA AOS DADOS INCONSISTENTES) ---
// Esta versão foi projetada para ler o formato de backup misto (chaves com nome e numéricas).

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const readline = require('readline');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());

const jsonlPath = path.join(__dirname, '../Data/backup_completo.jsonl');

// Função para normalizar e corrigir um CPF
function normalizeAndFixCpf(cpfString) {
    if (!cpfString) return null;
    let cleanCpf = String(cpfString).replace(/\D/g, '');
    if (cleanCpf.length === 10) {
        cleanCpf = '0' + cleanCpf;
    }
    return cleanCpf.length === 11 ? cleanCpf : null;
}

app.get('/search', async (req, res) => {
    const { field, value } = req.query;

    if (!field || !value) {
        return res.status(400).json({ error: 'Os parâmetros "field" e "value" são obrigatórios.' });
    }

    console.log(`[API Bilingue] Recebida busca por tipo "${field}" com valor "${value}"`);

    try {
        if (!fs.existsSync(jsonlPath)) {
            console.error(`[API Bilingue] Erro: Arquivo de backup não encontrado em ${jsonlPath}`);
            return res.status(500).json({ error: 'Arquivo de backup não encontrado no servidor.' });
        }

        const fileStream = fs.createReadStream(jsonlPath);
        const rl = readline.createInterface({
            input: fileStream,
            crlfDelay: Infinity
        });

        const resultados = [];
        
        for await (const line of rl) {
            try {
                const docData = JSON.parse(line);
                let match = false;

                // Verifica se a linha tem o formato bom (com nomes de colunas)
                if (docData.ESTUDANTE_CPF || docData.CPF || docData.ESTUDANTE_NOME || docData.NOME) {
                    if (field === 'cpf_sgp') {
                        const valorBuscaLimpo = normalizeAndFixCpf(value) || value;
                        const cpf1 = normalizeAndFixCpf(docData.ESTUDANTE_CPF);
                        const cpf2 = normalizeAndFixCpf(docData.CPF);
                        const sgp1 = docData.ID_SGP_MATRICULA ? String(docData.ID_SGP_MATRICULA) : null;
                        const sgp2 = docData.CO_MATRICULA_SGP ? String(docData.CO_MATRICULA_SGP) : null;
                        if (cpf1 === valorBuscaLimpo || cpf2 === valorBuscaLimpo || sgp1 === valorBuscaLimpo || sgp2 === valorBuscaLimpo) {
                            match = true;
                        }
                    } else if (field === 'nome') {
                        const valorBuscaUpper = value.toUpperCase();
                        const nome1 = docData.ESTUDANTE_NOME ? String(docData.ESTUDANTE_NOME).toUpperCase() : '';
                        const nome2 = docData.NOME ? String(docData.NOME).toUpperCase() : '';
                        if (nome1.includes(valorBuscaUpper) || nome2.includes(valorBuscaUpper)) {
                            match = true;
                        }
                    }
                } else { // Se não, assume o formato mau (com chaves numéricas) e procura em todos os valores
                    const values = Object.values(docData);
                    if (field === 'cpf_sgp') {
                        const valorBuscaLimpo = normalizeAndFixCpf(value) || value;
                        for (const cellValue of values) {
                            if (cellValue) {
                                const cleanCellValue = normalizeAndFixCpf(cellValue) || String(cellValue);
                                if (cleanCellValue === valorBuscaLimpo) {
                                    match = true;
                                    break;
                                }
                            }
                        }
                    } else if (field === 'nome') {
                        const valorBuscaUpper = value.toUpperCase();
                        for (const cellValue of values) {
                            if (cellValue && String(cellValue).toUpperCase().includes(valorBuscaUpper)) {
                                if (String(cellValue).split(' ').length > 1) {
                                    match = true;
                                    break;
                                }
                            }
                        }
                    }
                }
                
                if (match) {
                    resultados.push({ id: docData.ID_SGP_MATRICULA || docData.ESTUDANTE_CPF, data: docData });
                }
            } catch (parseError) {
                // Ignora linhas mal formatadas
            }
        }

        console.log(`[API Bilingue] Busca concluída. ${resultados.length} resultados encontrados.`);
        res.json(resultados);

    } catch (error) {
        console.error('[API Bilingue] Erro ao processar a busca:', error);
        res.status(500).json({ error: 'Erro interno no servidor de busca.' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Mini-backend de pesquisa (Bilingue) rodando em http://127.0.0.1:${PORT}`);
});
