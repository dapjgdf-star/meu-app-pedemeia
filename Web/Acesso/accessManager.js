// --- C:\Meus Projetos\meu-app-pedemeia\Web\acesso\accessManager.js ---
// Este módulo lida com a lógica de autenticação (login, registro, logout)
// e a interface de usuário relacionada a ela.

// Elementos HTML relacionados à autenticação
const authSection = document.getElementById('auth-section');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const userInfo = document.getElementById('user-info');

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

// --- Elementos HTML da Aba "Configurações de Acesso" ---
const profileEmailDisplay = document.getElementById('profile-email');
const profileTypeDisplay = document.getElementById('profile-type');
const profileIneppsDisplay = document.getElementById('profile-ineps');
const accessAdminSection = document.getElementById('access-admin-section');
// --- Formulário MASTER ---
const createUserFormMaster = document.getElementById('create-user-form-master');
const newUserEmailMaster = document.getElementById('newUserEmailMaster');
const newUserPasswordMaster = document.getElementById('newUserPasswordMaster');
const newUserRoleMaster = document.getElementById('newUserRoleMaster');
const regionalSelectMaster = document.getElementById('regionalSelectMaster');
const inepSearchContainerMaster = document.getElementById('inep-search-container-master');
const inepSearchInputMaster = document.getElementById('inepSearchInputMaster');
const inepSearchResultsMaster = document.getElementById('inepSearchResultsMaster');
const selectedInepMaster = document.getElementById('selectedInepMaster');
const createNewUserButtonMaster = document.getElementById('createNewUserButtonMaster');
const createUserStatusMaster = document.getElementById('createUserStatusMaster');

// --- Formulário PONTO FOCAL (PF) ---
const createUserFormPf = document.getElementById('create-user-form-pf');
const newUserEmailPf = document.getElementById('newUserEmailPf');
const newUserPasswordPf = document.getElementById('newUserPasswordPf');
const inepSearchInputPf = document.getElementById('inepSearchInputPf');
const inepSearchResultsPf = document.getElementById('inepSearchResultsPf');
const selectedInepPf = document.getElementById('selectedInepPf');
const createNewUserButtonPf = document.getElementById('createNewUserButtonPf');
const createUserStatusPf = document.getElementById('createUserStatusPf');

// --- Elementos HTML do Formulário de Solicitação de Acesso ---
const requestNameInput = document.getElementById('requestName');
const requestEmailInput = document.getElementById('requestEmail');
const requestPasswordInput = document.getElementById('requestPassword');
const requestMatriculaInput = document.getElementById('requestMatricula');
const requestTelefoneInput = document.getElementById('requestTelefone');
const requestRegionalSelect = document.getElementById('requestRegional');
const requestInepSelect = document.getElementById('requestInep');
const requestAccessButton = document.getElementById('requestAccessButton');
// A constante 'registerErrorDisplay' (id="registerError") será reutilizada para exibir erros neste formulário.

// --- Elementos HTML do Modal LGPD ---
const lgpdModal = document.getElementById('lgpd-modal');
const lgpdCheckbox = document.getElementById('lgpd-checkbox');
const lgpdConfirmButton = document.getElementById('lgpd-confirm-button');

// --- Variáveis de Estado para a Lógica de Busca ---
let allRegionaisData = {}; // Guardará o "mapa" de todas as regionais e suas escolas
let currentRegionalSchools = {}; // Guardará apenas as escolas da regional selecionada

export function populateRequestRegionais() {
    if (!requestRegionalSelect) return;
    
    requestRegionalSelect.innerHTML = '<option value="" disabled selected>-- Selecione sua Regional --</option>';
    
    if (Object.keys(allRegionaisData).length === 0) {
        requestRegionalSelect.innerHTML = '<option value="">Falha ao carregar regionais</option>';
        console.warn("Cache 'allRegionaisData' está vazio ao popular o formulário de solicitação.");
        return;
    }

    for (const regionalId in allRegionaisData) {
        const regionalData = allRegionaisData[regionalId];
        const option = document.createElement('option');
        option.value = regionalId;
        option.textContent = regionalData.nome_exibicao;
        requestRegionalSelect.appendChild(option);
    }
}

/**
 * Popula a lista de seleção de Escolas (INEPs) com base na Regional selecionada no formulário de solicitação.
 */
function populateRequestInepts() {
    if (!requestInepSelect || !requestRegionalSelect) return;

    const selectedRegionalId = requestRegionalSelect.value;

    // --- MUDANÇAS AQUI ---
    requestInepSelect.disabled = true; // 1. Desabilita o campo
    requestInepSelect.innerHTML = '<option value="">Carregando escolas...</option>'; // 2. Mostra o feedback

    // Um pequeno delay para simular a busca na rede e permitir que o navegador renderize a mensagem
    setTimeout(() => {
        if (selectedRegionalId && allRegionaisData[selectedRegionalId] && allRegionaisData[selectedRegionalId].escolas) {
            const escolas = allRegionaisData[selectedRegionalId].escolas;
            requestInepSelect.innerHTML = '<option value="" disabled selected>-- Selecione sua Escola --</option>';
            
            const sortedEscolas = Object.entries(escolas).sort((a, b) => a[1].localeCompare(b[1]));

            sortedEscolas.forEach(([inep, nomeEscola]) => {
                const option = document.createElement('option');
                option.value = inep;
                option.textContent = `${nomeEscola} (${inep})`;
                requestInepSelect.appendChild(option);
            });
        } else {
            requestInepSelect.innerHTML = '<option value="">Nenhuma escola encontrada para esta regional</option>';
        }

        requestInepSelect.disabled = false; // 3. Reabilita o campo no final
    }, 200); // Delay de 200ms
}

/**
 * Inicializa os event listeners para os botões e links de autenticação.
 * Deve ser chamada uma vez quando o DOM estiver carregado.
 */
function initAuthListeners(db) {
    // --- OUVINTES DE LOGIN/CADASTRO/LOGOUT (sem alterações) ---
    showRegisterLink.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
    });

    showLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        registerForm.style.display = 'none';
        loginForm.style.display = 'block';
    });

    // --- LÓGICA DO NOVO FLUXO DE SOLICITAÇÃO DE ACESSO ---

    // 1. Popula a lista de regionais no formulário de solicitação assim que a página carrega.
    

    // 2. Adiciona um "ouvinte" que popula as escolas sempre que uma regional é selecionada.
    if (requestRegionalSelect) {
        requestRegionalSelect.addEventListener('change', populateRequestInepts);
    }
    
    // 3. Adiciona o "ouvinte" principal para o botão "Enviar Solicitação".
    if (requestAccessButton) {
        requestAccessButton.addEventListener('click', async () => {
            // Limpa mensagens de erro anteriores
            registerErrorDisplay.textContent = '';

            // Coleta todos os dados do novo formulário em um objeto
            const requestData = {
                nome: requestNameInput.value.trim(),
                email: requestEmailInput.value.trim(),
                password: requestPasswordInput.value,
                matricula: requestMatriculaInput.value.trim(),
                telefone: requestTelefoneInput.value.trim(),
                regional: requestRegionalSelect.value,
                inep: requestInepSelect.value,
            };

            // Validação de campos obrigatórios no lado do cliente
            if (!requestData.nome || !requestData.email || !requestData.password || !requestData.regional || !requestData.inep) {
                registerErrorDisplay.textContent = 'Por favor, preencha todos os campos obrigatórios.';
                return;
            }

            // Desabilita o botão para evitar cliques múltiplos
            requestAccessButton.disabled = true;
            requestAccessButton.textContent = 'Enviando...';

            try {
                // Monta a URL da nossa função no emulador
                const projectId = firebase.app().options.projectId;
                const functionUrl = `http://localhost:5001/${projectId}/us-central1/requestAccess`;

                // Chama a Cloud Function usando a API fetch do navegador
                const response = await fetch(functionUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ data: requestData })
                });
                
                const result = await response.json();

                // Se a resposta do servidor não for 'ok' (ex: erro 4xx ou 5xx), lança um erro
                if (!response.ok) {
                    throw new Error(result.data.message || 'Ocorreu um erro no servidor.');
                }
                
                // Se tudo deu certo, exibe a mensagem de sucesso e leva o usuário para a tela de login
                alert(result.data.message);
                loginForm.style.display = 'block';
                registerForm.style.display = 'none';
                if (registerForm.querySelector('form')) {
                    registerForm.querySelector('form').reset();
                } else {
                    requestNameInput.value = '';
                    requestEmailInput.value = '';
                    requestPasswordInput.value = '';
                    requestMatriculaInput.value = '';
                    requestTelefoneInput.value = '';
                }

            } catch (error) {
                // Em caso de erro, exibe a mensagem na tela
                console.error("Erro ao enviar solicitação de acesso:", error);
                registerErrorDisplay.textContent = error.message;
            } finally {
                // Reabilita o botão independentemente do resultado
                requestAccessButton.disabled = false;
                requestAccessButton.textContent = 'Enviar Solicitação';
            }
        });
    }

    // --- ADIÇÃO: Máscara para o campo de Telefone ---
    if (requestTelefoneInput) {
        requestTelefoneInput.addEventListener('input', (e) => {
            const input = e.target;
            // Remove tudo que não for dígito e limita a 11 caracteres
            let value = input.value.replace(/\D/g, '').substring(0, 11);
            const len = value.length;

            if (len === 0) {
                input.value = '';
            } else if (len <= 2) {
                input.value = `(${value}`;
            } else if (len <= 7) {
                input.value = `(${value.substring(0, 2)}) ${value.substring(2)}`;
            } else {
                input.value = `(${value.substring(0, 2)}) ${value.substring(2, 7)}-${value.substring(7)}`;
            }
        });
    }

    loginButton.addEventListener('click', async () => {
        const email = loginEmailInput.value;
        const password = loginPasswordInput.value;
        try {
            await firebase.auth().signInWithEmailAndPassword(email, password);
        } catch (error) {
            loginErrorDisplay.textContent = error.message;
        }
    });

    logoutButton.addEventListener('click', async () => {
        await firebase.auth().signOut();
    });

    // =========================================================================
    // OUVINTES DO FORMULÁRIO MASTER
    // =========================================================================
    newUserRoleMaster.addEventListener('change', () => {
        const selectedRole = newUserRoleMaster.value;
        const permissionsContainer = document.getElementById('permissions-container-master');
        clearInepSelection('master');
        if (selectedRole === 'master') {
            permissionsContainer.style.display = 'none';
        } else if (selectedRole === 'ponto_focal') {
            permissionsContainer.style.display = 'block';
            inepSearchContainerMaster.style.display = 'none';
        } else { // secretario_escolar
            permissionsContainer.style.display = 'block';
            inepSearchContainerMaster.style.display = 'block';
        }
    });

    regionalSelectMaster.addEventListener('change', () => {
        const selectedRegionalId = regionalSelectMaster.value;
        clearInepSelection('master');
        if (selectedRegionalId && allRegionaisData[selectedRegionalId]) {
            currentRegionalSchools = allRegionaisData[selectedRegionalId].escolas || {};
        } else {
            currentRegionalSchools = {};
        }
    });

    inepSearchInputMaster.addEventListener('input', (e) => {
        handleSearchInput(e.target.value, 'master');
    });

    createNewUserButtonMaster.addEventListener('click', () => {
        handleUserCreation(db, 'master');
    });

    // =========================================================================
    // OUVINTES DO FORMULÁRIO PONTO FOCAL
    // =========================================================================
    inepSearchInputPf.addEventListener('input', (e) => {
        handleSearchInput(e.target.value, 'pf');
    });
    
    createNewUserButtonPf.addEventListener('click', () => {
        handleUserCreation(db, 'pf');
    });
}

// ###################################################################################
// ## INÍCIO DO BLOCO COMENTADO - CORREÇÃO                                          ##
// ## O código abaixo é uma implementação alternativa que estava causando o erro    ##
// ## de sintaxe. Ele foi comentado para preservar seu conteúdo sem quebrar a       ##
// ## aplicação.                                                                    ##
// ###################################################################################

/*
    // --- MUDANÇA 2: NOVOS OUVINTES PARA O FORMULÁRIO DE ADMIN ---

    // Ouvinte para a lista "Tipo de Perfil"
    newUserRoleSelect.addEventListener('change', () => {
        const selectedRole = newUserRoleSelect.value;
        const permissionsContainer = document.getElementById('permissions-container');

        if (selectedRole === 'master') {
            permissionsContainer.style.display = 'none'; // Esconde tudo para Master
        } else if (selectedRole === 'ponto_focal') {
            permissionsContainer.style.display = 'block';
            inepSelectContainer.style.display = 'none'; // Mostra Regionais, esconde INEPs
        } else { // para 'secretario_escolar'
            permissionsContainer.style.display = 'block';
            inepSelectContainer.style.display = 'block'; // Mostra tudo
        }
    });

    // Ouvinte para a lista "Regional de Ensino"
    regionalSelect.addEventListener('change', () => {
        const selectedRegionalId = regionalSelect.value;
        // Chama nossa função "buscadora" de INEPs
        populateIneptsForRegional(db, selectedRegionalId);
    });

    // Ouvinte para o botão "Criar Novo Usuário" - VERSÃO PLANO C
    createNewUserButton.addEventListener('click', async () => {
        const currentUser = firebase.auth().currentUser;
        if (!currentUser) {
            createUserStatus.textContent = 'Erro: Nenhum usuário logado.';
            createUserStatus.style.color = 'red';
            return;
        }

        // 1. Coleta todos os dados do formulário (como antes)
        const email = newUserEmailInput.value;
        const password = newUserPasswordInput.value;
        const tipo_perfil = newUserRoleSelect.value;
        let ineps_permitidos = [];

        // 2. Monta a lista de INEPs de acordo com o perfil (como antes)
        if (tipo_perfil === 'master') {
            ineps_permitidos = ['TODOS'];
        } else if (tipo_perfil === 'ponto_focal') {
            const regionalDoc = await db.collection('configuracao_regionais').doc(regionalSelect.value).get();
            if (regionalDoc.exists) {
                ineps_permitidos = regionalDoc.data().ineps || [];
            }
        } else { // para 'secretario_escolar'
            ineps_permitidos = [inepSelect.value];
        }

        if (!email || !password) {
            createUserStatus.textContent = 'E-mail e Senha são obrigatórios.';
            createUserStatus.style.color = 'red';
            return;
        }

        createUserStatus.textContent = 'Criando usuário...';
        createUserStatus.style.color = 'orange';

        try {
            // 3. Pega o "crachá" (ID Token) do usuário logado. Esta é a grande mudança!
            const idToken = await currentUser.getIdToken();

            // 4. Prepara a URL da nossa função NO EMULADOR
            const functionUrl = 'http://localhost:5001/pedemeiaapp-seedf/us-central1/createUser';

            // 5. Chama a função usando o 'fetch' do navegador, enviando o "crachá" manualmente.
            const response = await fetch(functionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + idToken // <-- Enviando o crachá!
                },
                body: JSON.stringify({
                    data: { email, password, tipo_perfil, ineps_permitidos }
                })
            });

            // 6. Analisa a resposta do servidor
            if (!response.ok) {
                // Se o servidor respondeu com um erro, lê a mensagem de erro.
                const errorText = await response.text();
                throw new Error(errorText);
            }

            const result = await response.json();
            
            // 7. Mostra o resultado de sucesso que veio da função
            createUserStatus.textContent = result.data.message;
            createUserStatus.style.color = 'green';
            
            newUserEmailInput.value = '';
            newUserPasswordInput.value = '';

        } catch (error) {
            // 8. Mostra a mensagem de erro
            console.error("Erro ao chamar a Cloud Function 'createUser':", error);
            createUserStatus.textContent = `Erro: ${error.message}`;
            createUserStatus.style.color = 'red';
        }
    });
}
*/

// ###################################################################################
// ## FIM DO BLOCO COMENTADO                                                        ##
// ###################################################################################

/**
 * Função central para criar o usuário, chamada pelos botões de ambos os formulários.
 * @param {object} db - Instância do Firestore.
* @param {string} formType - 'master' ou 'pf', para saber de qual formulário pegar os dados.
 */
async function handleUserCreation(db, formType) {
    const currentUser = firebase.auth().currentUser;
    if (!currentUser) {
        const statusElement = (formType === 'master' ? createUserStatusMaster : createUserStatusPf);
        statusElement.textContent = 'Erro: Nenhum usuário logado.';
        statusElement.style.color = 'red';
        return;
    }

    // Pega os dados do formulário correto
    const email = (formType === 'master' ? newUserEmailMaster : newUserEmailPf).value;
    const password = (formType === 'master' ? newUserPasswordMaster : newUserPasswordPf).value;
    const tipo_perfil = (formType === 'master' ? newUserRoleMaster.value : 'secretario_escolar');
    const statusElement = (formType === 'master' ? createUserStatusMaster : createUserStatusPf);
    let ineps_permitidos = [];

    // Monta a lista de INEPs permitidos
    if (tipo_perfil === 'master') {
        ineps_permitidos = ['TODOS'];
    } else if (tipo_perfil === 'ponto_focal') {
        const selectedRegionalId = regionalSelectMaster.value;
        if (selectedRegionalId && allRegionaisData[selectedRegionalId]) {
            ineps_permitidos = Object.keys(allRegionaisData[selectedRegionalId].escolas || {});
        }
    } else { // secretario_escolar
        const selectedInepValue = (formType === 'master' ? selectedInepMaster : selectedInepPf).value;
        if (selectedInepValue) {
            ineps_permitidos = [selectedInepValue];
        }
    }

    if (!email || !password || (tipo_perfil !== 'master' && ineps_permitidos.length === 0)) {
        statusElement.textContent = 'Erro: Preencha todos os campos obrigatórios.';
        statusElement.style.color = 'red';
        return;
    }

    statusElement.textContent = 'Criando usuário...';
    statusElement.style.color = 'orange';

    try {
        const idToken = await currentUser.getIdToken();
        const projectId = firebase.app().options.projectId;
        const functionUrl = `http://localhost:5001/${projectId}/us-central1/createUser`;

        const response = await fetch(functionUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + idToken
            },
            body: JSON.stringify({
                data: { email, password, tipo_perfil, ineps_permitidos }
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText);
        }

        const result = await response.json();
        statusElement.textContent = result.data.message;
        statusElement.style.color = 'green';
        
        if (formType === 'master') {
            newUserEmailMaster.value = '';
            newUserPasswordMaster.value = '';
            clearInepSelection('master');
        } else {
            newUserEmailPf.value = '';
            newUserPasswordPf.value = '';
            clearInepSelection('pf');
        }

    } catch (error) {
        console.error("Erro ao chamar a Cloud Function 'createUser':", error);
        statusElement.textContent = `Erro: ${error.message}`;
        statusElement.style.color = 'red';
    }
}

/**
 * Atualiza a interface do usuário com base no estado de autenticação.
 * Esta função deve ser chamada pelo onAuthStateChanged no script.js.
 * @param {firebase.User} user - O objeto de usuário do Firebase (null se deslogado).
 */
export function updateAuthUI(user, db) {
    const mainContentArea = document.getElementById('main-content-area');

    if (user) {
        // --- Comportamento de login ---
        userEmailDisplay.textContent = user.email;
        userInfo.style.display = 'block';
        authSection.style.display = 'block';
        loginForm.style.display = 'none';
        registerForm.style.display = 'none';
        
        // MUDANÇA CRÍTICA: Não mostramos mais o conteúdo principal aqui.
        // A função loadAndDisplayUserProfile agora decide quando mostrá-lo, após a verificação do LGPD.
        mainContentArea.style.display = 'none'; 
        
        console.log('Usuário logado:', user.email);
        loadAndDisplayUserProfile(db, user);

    } else {
        // --- Comportamento de logout ---
        userInfo.style.display = 'none';
        authSection.style.display = 'block';
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        mainContentArea.style.display = 'none';
        console.log('Nenhum usuário logado.');
    }
}

/**
 * Busca o perfil do usuário no Firestore e gerencia o fluxo de LGPD e permissões.
 * @param {object} db - A instância do Firestore database.
 * @param {object} user - O objeto de usuário do Firebase Auth.
 */
async function loadAndDisplayUserProfile(db, user) {
    const mainContentArea = document.getElementById('main-content-area');
    
    // Reseta o formulário para o estado padrão
    if(accessAdminSection) accessAdminSection.style.display = 'none';
    if (createUserFormMaster) createUserFormMaster.style.display = 'none';
    if (createUserFormPf) createUserFormPf.style.display = 'none';
    
    profileEmailDisplay.textContent = user.email;
    
    try {
        const docRef = db.collection('perfis_usuarios').doc(user.uid);
        const docSnap = await docRef.get();
        
        if (docSnap.exists) {
            const userProfile = docSnap.data();

            // --- NOVA LÓGICA DE VERIFICAÇÃO LGPD (CORRIGIDA) ---
            if (userProfile.termo_responsabilidade_aceito === false) {
                // 1. Se o termo NÃO foi aceito, exibe o modal e configura seus botões.
                lgpdModal.style.display = 'flex';

                lgpdCheckbox.addEventListener('change', () => {
                    lgpdConfirmButton.disabled = !lgpdCheckbox.checked;
                });

                lgpdConfirmButton.addEventListener('click', async () => {
                    lgpdConfirmButton.disabled = true;
                    lgpdConfirmButton.textContent = 'Confirmando...';
                    try {
                        const idToken = await user.getIdToken();
                        const projectId = firebase.app().options.projectId;
                        // ATENÇÃO: Verifique se a porta 5001 é a correta para suas functions, conforme logs anteriores.
                        const functionUrl = `http://127.0.0.1:5001/dev/us-central1/acceptTerms`;

                        const response = await fetch(functionUrl, {
                            method: 'POST',
                            headers: {
                                'Authorization': 'Bearer ' + idToken,
                                'Content-Type': 'application/json'
                            }
                        });

                        if (!response.ok) throw new Error('Falha ao aceitar os termos.');

                        // Se teve sucesso, esconde o modal e libera o acesso ao sistema
                        lgpdModal.style.display = 'none';
                        mainContentArea.style.display = 'block';
                        // Recarrega os dados do perfil para exibir as informações corretas
                        loadAndDisplayUserProfile(db, user);

                    } catch (error) {
                        console.error("Erro ao chamar acceptTerms:", error);
                        alert("Não foi possível salvar sua confirmação. Tente novamente.");
                        lgpdConfirmButton.disabled = false;
                        lgpdConfirmButton.textContent = 'Confirmar e Acessar o Sistema';
                    }
                });
                
            } else {
                // 2. Se o termo JÁ foi aceito, exibe a área principal e carrega os dados do perfil.
                mainContentArea.style.display = 'block';

                // --- NOVA LÓGICA DE PERSONALIZAÇÃO DA MENSAGEM ---
                const welcomeMessage = document.getElementById('welcome-message');
                if (welcomeMessage && userProfile.nome) {
                    welcomeMessage.textContent = `Bem-vindo(a), ${userProfile.nome}!`;
                }
                // --- FIM DA NOVA LÓGICA ---

                profileTypeDisplay.textContent = userProfile.tipo_perfil || 'Não definido';
                
                profileIneppsDisplay.innerHTML = ''; 
                
                if (userProfile.tipo_perfil === 'ponto_focal' && userProfile.ineps_permitidos) {
                    const secretariosQuery = db.collection('perfis_usuarios').where('tipo_perfil', '==', 'secretario_escolar');
                    const secretariosSnapshot = await secretariosQuery.get();
                    const inepCounts = {};
                    secretariosSnapshot.forEach(doc => {
                        const secretario = doc.data();
                        if (secretario.ineps_permitidos && secretario.ineps_permitidos.length > 0) {
                            const inep = secretario.ineps_permitidos[0];
                            inepCounts[inep] = (inepCounts[inep] || 0) + 1;
                        }
                    });

                    userProfile.ineps_permitidos.forEach(inep => {
                        const tag = document.createElement('span');
                        tag.className = 'inep-tag';
                        if (inepCounts[inep]) {
                            const count = inepCounts[inep];
                            tag.innerHTML = `${inep}<sup>(${count})</sup>`;
                            tag.classList.add('assigned');
                        } else {
                            tag.textContent = inep;
                        }
                        profileIneppsDisplay.appendChild(tag);
                    });

                } else {
                    if (userProfile.ineps_permitidos && userProfile.ineps_permitidos.length > 0) {
                         userProfile.ineps_permitidos.forEach(inep => {
                            const tag = document.createElement('span');
                            tag.className = 'inep-tag';
                            tag.textContent = inep;
                            profileIneppsDisplay.appendChild(tag);
                        });
                    } else {
                        profileIneppsDisplay.textContent = 'Nenhum INEP associado.';
                    }
                }
                
                if (userProfile.tipo_perfil === 'master' || userProfile.tipo_perfil === 'ponto_focal') {
                    loadAndDisplayPendingRequests(db, userProfile);
                    
                    if (accessAdminSection) {
                        accessAdminSection.style.display = 'block';
                        populateRegionaisSelect();

                        if (userProfile.tipo_perfil === 'master') {
                            createUserFormMaster.style.display = 'block';
                        } else {
                            createUserFormPf.style.display = 'block';
                            const firstInep = userProfile.ineps_permitidos[0];
                            let foundRegionalId = null;
                            for (const regionalId in allRegionaisData) {
                                const regional = allRegionaisData[regionalId];
                                if (regional.escolas && regional.escolas[firstInep]) {
                                    foundRegionalId = regionalId;
                                    break;
                                }
                            }
                            if (foundRegionalId) {
                                currentRegionalSchools = allRegionaisData[foundRegionalId].escolas || {};
                            }
                        }
                    }
                }
            }

        } else {
            console.warn(`Nenhum perfil encontrado no Firestore para o usuário com UID: ${user.uid}`);
            profileTypeDisplay.textContent = 'Perfil não configurado.';
            profileIneppsDisplay.textContent = 'N/A';
        }
    } catch (error) {
        console.error('Erro ao buscar perfil do usuário:', error);
        profileTypeDisplay.textContent = 'Erro ao carregar perfil.';
        profileIneppsDisplay.textContent = 'Erro.';
    }
}

/**
 * NOVA FUNÇÃO CENTRAL: Busca os dados de todas as regionais e escolas no Firestore
 * e armazena na variável 'allRegionaisData' para ser usada como um cache local.
 * @param {object} db - Instância do Firestore.
 */
export async function loadAndCacheAllRegionaisData(db) {
    try {
        const regionaisSnapshot = await db.collection('configuracao_regionais').get();
        allRegionaisData = {}; // Limpa o cache antigo
        regionaisSnapshot.forEach(doc => {
            allRegionaisData[doc.id] = doc.data();
        });
        console.log("Cache de Regionais e Escolas carregado com sucesso.");
    } catch (error) {
        console.error("ERRO CRÍTICO: Falha ao carregar dados iniciais de regionais.", error);
        allRegionaisData = {}; // Garante que o cache esteja limpo em caso de erro
    }
}


/**
 * Busca as regionais no Firestore, preenche a lista de seleção E guarda os dados
 * em uma variável global para a busca.
 * --- VERSÃO MODIFICADA: Agora apenas lê do cache 'allRegionaisData' ---
 */
function populateRegionaisSelect() {
    // Alvo agora é fixo para a lista de seleção do Master
    const selectElement = regionalSelectMaster;
    selectElement.innerHTML = '<option value="">-- Selecione uma Regional --</option>';
    
    // Itera sobre os dados já carregados na variável global
    for (const regionalId in allRegionaisData) {
        const regionalData = allRegionaisData[regionalId];
        const option = document.createElement('option');
        option.value = regionalId;
        option.textContent = regionalData.nome_exibicao;
        selectElement.appendChild(option);
    }
}

/**
 * Processa a decisão de aprovar ou negar uma solicitação de acesso.
 * @param {string} targetUid - O UID do usuário cuja solicitação está sendo processada.
 * @param {string} newStatus - A decisão ('ativo' ou 'negado').
 * @param {HTMLElement} cardElement - O elemento HTML do card para ser removido da UI.
 */
async function handleApprovalDecision(targetUid, newStatus, cardElement) {
    const finalRole = 'secretario_escolar'; // Por padrão, as solicitações aprovadas viram Secretário Escolar
    
    try {
        const idToken = await firebase.auth().currentUser.getIdToken();
        const projectId = firebase.app().options.projectId;
        const functionUrl = `http://localhost:5001/${projectId}/us-central1/approveAccess`;

        const response = await fetch(functionUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + idToken
            },
            body: JSON.stringify({
                data: { targetUid, newStatus, finalRole }
            })
        });

        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.data.message || 'Erro ao processar a solicitação.');
        }

        alert(result.data.message);
        cardElement.remove(); // Remove o card da lista na interface

    } catch (error) {
        console.error('Erro ao tentar processar decisão de acesso:', error);
        alert(`Erro: ${error.message}`);
    }
}


/**
 * Busca e exibe as solicitações de acesso pendentes para o administrador logado.
 * @param {object} db - Instância do Firestore.
 * @param {object} adminProfile - O perfil do administrador logado.
 */
async function loadAndDisplayPendingRequests(db, adminProfile) {
    const requestsSection = document.getElementById('pending-requests-section');
    const requestsListDiv = document.getElementById('pending-requests-list');
    if (!requestsSection || !requestsListDiv) return;

    try {
        // Constrói a query base
        let query = db.collection('perfis_usuarios').where('status', '==', 'pendente');

        // Se for Ponto Focal, filtra pela sua regional de ensino
        if (adminProfile.tipo_perfil === 'ponto_focal') {
            query = query.where('regional_ensino', '==', adminProfile.regional_ensino);
        }

        const snapshot = await query.get();

        requestsListDiv.innerHTML = ''; // Limpa a lista antes de popular

        if (snapshot.empty) {
            requestsListDiv.innerHTML = '<p>Nenhuma solicitação pendente no momento.</p>';
            requestsSection.style.display = 'block'; // Mostra a seção mesmo vazia
            return;
        }

        requestsSection.style.display = 'block'; // Torna a seção visível

        snapshot.forEach(doc => {
            const request = doc.data();
            const card = document.createElement('div');
            card.className = 'request-card';
            card.innerHTML = `
                <h4>${request.nome}</h4>
                <p><strong>E-mail:</strong> ${request.email}</p>
                <p><strong>Telefone:</strong> ${request.telefone || 'Não informado'}</p>
                <p><strong>Regional Solicitada:</strong> ${request.regional_ensino}</p>
                <p><strong>Data da Solicitação:</strong> ${new Date(request.data_solicitacao.seconds * 1000).toLocaleDateString()}</p>
                <div class="request-actions">
                    <button class="approve-btn">Aprovar</button>
                    <button class="deny-btn">Negar</button>
                </div>
            `;

            // Adiciona os event listeners aos botões de ação
            card.querySelector('.approve-btn').addEventListener('click', () => handleApprovalDecision(doc.id, 'ativo', card));
            card.querySelector('.deny-btn').addEventListener('click', () => handleApprovalDecision(doc.id, 'negado', card));

            requestsListDiv.appendChild(card);
        });

    } catch (error) {
        console.error("Erro ao carregar solicitações pendentes:", error);
        requestsListDiv.innerHTML = '<p>Ocorreu um erro ao buscar as solicitações.</p>';
    }
}

/**
 * Busca os INEPs de uma regional específica e preenche a lista de seleção de INEPs.

/**
 * Busca os INEPs de uma regional específica e preenche a lista de seleção de INEPs.
 * @param {object} db - A instância do Firestore database.
 * @param {string} regionalId - O ID do documento da regional selecionada (ex: 'regional_ceilandia').
 */
async function populateIneptsForRegional(db, regionalId) {
    // Se nenhuma regional for selecionada, limpa a lista de INEPs e volta ao estado inicial.
    if (!regionalId) {
        inepSelect.innerHTML = '<option value="">Selecione uma regional primeiro</option>';
        return;
    }

    inepSelect.innerHTML = '<option value="">Carregando INEPs...</option>';

    try {
        const regionalDocRef = db.collection('configuracao_regionais').doc(regionalId);
        const regionalDocSnap = await regionalDocRef.get();

        if (regionalDocSnap.exists) {
            const regionalData = regionalDocSnap.data();
            const ineps = regionalData.ineps || []; // Pega o array de ineps

            inepSelect.innerHTML = '<option value="">-- Selecione um INEP --</option>';

            if (ineps.length === 0) {
                inepSelect.innerHTML = '<option value="">Nenhum INEP encontrado para esta regional</option>';
                return;
            }

            // Para cada INEP no array, cria uma nova opção na lista
            ineps.forEach(inepCode => {
                const option = document.createElement('option');
                option.value = inepCode;
                option.textContent = inepCode; // O valor e o texto serão o próprio código INEP
                inepSelect.appendChild(option);
            });
        } else {
            throw new Error("Documento da regional não encontrado.");
        }
    } catch (error) {
        console.error("Erro ao carregar INEPs:", error);
        inepSelect.innerHTML = '<option value="">Falha ao carregar INEPs</option>';
    }
}

/**
 * Limpa a seleção de INEP e os resultados da busca.
 */
function clearInepSelection(formType) {
    if (formType === 'master') {
        inepSearchResultsMaster.innerHTML = '';
        inepSearchInputMaster.value = '';
        selectedInepMaster.value = '';
    } else { // para 'pf'
        inepSearchResultsPf.innerHTML = '';
        inepSearchInputPf.value = '';
        selectedInepPf.value = '';
    }
}

function selectInepResult(inep, schoolName, formType) {
    if (formType === 'master') {
        inepSearchInputMaster.value = `${inep} - ${schoolName}`;
        selectedInepMaster.value = inep;
        inepSearchResultsMaster.innerHTML = '';
    } else { // para 'pf'
        inepSearchInputPf.value = `${inep} - ${schoolName}`;
        selectedInepPf.value = inep;
        inepSearchResultsPf.innerHTML = '';
    }
}

function handleSearchInput(searchTerm, formType) {
    const resultsContainer = (formType === 'master' ? inepSearchResultsMaster : inepSearchResultsPf);
    resultsContainer.innerHTML = '';
    if (!searchTerm || searchTerm.length < 2) {
        return;
    }
    const searchTermUpper = searchTerm.toUpperCase();
    const results = Object.entries(currentRegionalSchools)
        .filter(([inep, schoolName]) => {
            return inep.includes(searchTermUpper) || schoolName.toUpperCase().includes(searchTermUpper);
        });

    results.forEach(([inep, schoolName]) => {
        const resultItem = document.createElement('div');
        resultItem.textContent = `${inep} - ${schoolName}`;
        resultItem.className = 'search-result-item';
        resultItem.addEventListener('click', () => selectInepResult(inep, schoolName, formType));
        resultsContainer.appendChild(resultItem);
    });
}

// Exporta as funções para que o script.js principal possa usá-las
export { initAuthListeners };

// Futuras funções de gerenciamento de usuários (listar, editar, etc.) serão adicionadas aqui.