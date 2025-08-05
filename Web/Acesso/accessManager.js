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

// --- Variáveis de Estado para a Lógica de Busca ---
let allRegionaisData = {}; // Guardará o "mapa" de todas as regionais e suas escolas
let currentRegionalSchools = {}; // Guardará apenas as escolas da regional selecionada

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

    registerButton.addEventListener('click', async () => {
        const email = registerEmailInput.value;
        const password = registerPasswordInput.value;
        try {
            await firebase.auth().createUserWithEmailAndPassword(email, password);
            alert('Cadastro realizado com sucesso!');
        } catch (error) {
            registerErrorDisplay.textContent = error.message;
        }
    });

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
// ## INÍCIO DO BLOCO COMENTADO - CORREÇÃO                                          ##
// ## O código abaixo é uma implementação alternativa que estava causando o erro    ##
// ## de sintaxe. Ele foi comentado para preservar seu conteúdo sem quebrar a       ##
// ## aplicação.                                                                    ##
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
// ## FIM DO BLOCO COMENTADO                                                        ##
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
export function updateAuthUI(user, db) { // <-- MUDANÇA 1: Adicionamos o 'db' aqui
    const mainContentArea = document.getElementById('main-content-area');

    if (user) {
        // --- Comportamento de login ---
        userEmailDisplay.textContent = user.email;
        userInfo.style.display = 'block';
        authSection.style.display = 'block';
        loginForm.style.display = 'none';
        registerForm.style.display = 'none';
        mainContentArea.style.display = 'block';
        console.log('Usuário logado:', user.email);

        // MUDANÇA 2: Chamamos nossa nova função para buscar o perfil!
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
 * Busca o perfil do usuário no Firestore, atualiza a UI, e adapta o formulário de admin.
 * Para Pontos Focais, exibe a contagem de secretários por INEP em formato de tags.
 * @param {object} db - A instância do Firestore database.
 * @param {object} user - O objeto de usuário do Firebase Auth.
 */
async function loadAndDisplayUserProfile(db, user) {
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
            profileTypeDisplay.textContent = userProfile.tipo_perfil || 'Não definido';

            // --- LÓGICA DE EXIBIÇÃO DE INEPS (ATUALIZADA PARA TAGS) ---
            
            // Limpa o conteúdo anterior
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

                // Cria uma "tag" para cada INEP
                userProfile.ineps_permitidos.forEach(inep => {
                    const tag = document.createElement('span');
                    tag.className = 'inep-tag'; // Classe geral para todas as tags
                    if (inepCounts[inep]) {
                        const count = inepCounts[inep];
                        tag.innerHTML = `${inep}<sup>(${count})</sup>`;
                        tag.classList.add('assigned'); // Classe específica para as verdes
                    } else {
                        tag.textContent = inep;
                    }
                    profileIneppsDisplay.appendChild(tag);
                });

            } else {
                // Para Master e outros, exibe de forma simples (mas ainda como tags)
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
            // --- FIM DA LÓGICA DE EXIBIÇÃO ---

            // Lógica para mostrar/adaptar a seção de administração (mantida)
            if (userProfile.tipo_perfil === 'master' || userProfile.tipo_perfil === 'ponto_focal') {
                if (accessAdminSection) {
                    accessAdminSection.style.display = 'block';
                    await populateRegionaisSelect(db);

                    if (userProfile.tipo_perfil === 'master') {
                        createUserFormMaster.style.display = 'block';
                    } else { // Ponto Focal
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
 * Busca as regionais no Firestore, preenche a lista de seleção E guarda os dados
 * em uma variável global para a busca.
 * @param {object} db - A instância do Firestore database.
 */
async function populateRegionaisSelect(db) {
    // Alvo agora é fixo para a lista de seleção do Master
    const selectElement = regionalSelectMaster;
    selectElement.innerHTML = '<option value="">Carregando regionais...</option>';
    allRegionaisData = {}; 
    try {
        const regionaisSnapshot = await db.collection('configuracao_regionais').get();
        selectElement.innerHTML = '<option value="">-- Selecione uma Regional --</option>';
        regionaisSnapshot.forEach(doc => {
            const regionalData = doc.data();
            allRegionaisData[doc.id] = regionalData;
            const option = document.createElement('option');
            option.value = doc.id;
            option.textContent = regionalData.nome_exibicao;
            selectElement.appendChild(option);
        });
    } catch (error) {
        console.error("Erro ao carregar regionais:", error);
        selectElement.innerHTML = '<option value="">Falha ao carregar regionais</option>';
    }
}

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