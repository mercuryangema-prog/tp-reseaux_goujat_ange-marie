// Éléments DOM
const counterDisplay = document.getElementById('counterValue');
const incrementBtn = document.getElementById('incrementBtn');
const decrementBtn = document.getElementById('decrementBtn');
const statusText = document.getElementById('statusText');
const modeRadios = document.querySelectorAll('input[name="mode"]');

// Variables globales
let currentMode = 'ajax';
let pollingInterval = null;
let websocket = null;

// Mise à jour de l'affichage du compteur
function updateCounter(value) {
    counterDisplay.textContent = value;
    // Animation de mise à jour
    counterDisplay.parentElement.style.transform = 'scale(1.1)';
    setTimeout(() => {
        counterDisplay.parentElement.style.transform = 'scale(1)';
    }, 200);
}

// ============== MODE AJAX SIMPLE ==============
async function ajaxIncrement() {
    try {
        const response = await fetch('/increment', { method: 'POST' });
        const data = await response.json();
        updateCounter(data.counterValue);
    } catch (error) {
        console.error('Erreur lors de l\'incrémentation:', error);
    }
}

async function ajaxDecrement() {
    try {
        const response = await fetch('/decrement', { method: 'POST' });
        const data = await response.json();
        updateCounter(data.counterValue);
    } catch (error) {
        console.error('Erreur lors de la décrémentation:', error);
    }
}

// ============== MODE POLLING ==============
async function pollCounter() {
    try {
        const response = await fetch('/counter');
        const data = await response.json();
        updateCounter(data.counterValue);
    } catch (error) {
        console.error('Erreur lors du polling:', error);
    }
}

function startPolling() {
    // Arrêter le polling précédent si existant
    stopPolling();
    
    // Récupérer la valeur initiale
    pollCounter();
    
    // Configurer le polling toutes les 5 secondes
    pollingInterval = setInterval(pollCounter, 5000);
    statusText.textContent = 'Mode: Polling (mise à jour toutes les 5s)';
}

function stopPolling() {
    if (pollingInterval) {
        clearInterval(pollingInterval);
        pollingInterval = null;
    }
}

// ============== MODE WEBSOCKET ==============
function connectWebSocket() {
    // Fermer la connexion WebSocket précédente si existante
    disconnectWebSocket();
    
    // Créer une nouvelle connexion WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    websocket = new WebSocket(wsUrl);
    
    websocket.onopen = function(event) {
        console.log('WebSocket connecté');
        statusText.textContent = 'Mode: WebSocket (temps réel) - Connecté ✓';
        statusText.style.background = '#d4edda';
        statusText.style.color = '#155724';
    };
    
    websocket.onmessage = function(event) {
        const data = JSON.parse(event.data);
        updateCounter(data.counterValue);
    };
    
    websocket.onerror = function(error) {
        console.error('Erreur WebSocket:', error);
        statusText.textContent = 'Mode: WebSocket - Erreur de connexion ✗';
        statusText.style.background = '#f8d7da';
        statusText.style.color = '#721c24';
    };
    
    websocket.onclose = function(event) {
        console.log('WebSocket déconnecté');
        if (currentMode === 'websocket') {
            statusText.textContent = 'Mode: WebSocket - Déconnecté';
            statusText.style.background = '#fff3cd';
            statusText.style.color = '#856404';
        }
    };
}

function disconnectWebSocket() {
    if (websocket) {
        websocket.close();
        websocket = null;
    }
}

function wsIncrement() {
    if (websocket && websocket.readyState === WebSocket.OPEN) {
        websocket.send('1');
    }
}

function wsDecrement() {
    if (websocket && websocket.readyState === WebSocket.OPEN) {
        websocket.send('-1');
    }
}

// ============== GESTION DES ÉVÉNEMENTS ==============
incrementBtn.addEventListener('click', () => {
    switch (currentMode) {
        case 'ajax':
            ajaxIncrement();
            break;
        case 'polling':
            ajaxIncrement();
            break;
        case 'websocket':
            wsIncrement();
            break;
    }
});

decrementBtn.addEventListener('click', () => {
    switch (currentMode) {
        case 'ajax':
            ajaxDecrement();
            break;
        case 'polling':
            ajaxDecrement();
            break;
        case 'websocket':
            wsDecrement();
            break;
    }
});

// Gestion du changement de mode
modeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        currentMode = e.target.value;
        
        // Réinitialiser les styles du statut
        statusText.style.background = '#e7f3ff';
        statusText.style.color = '#004085';
        
        // Arrêter tous les modes
        stopPolling();
        disconnectWebSocket();
        
        // Démarrer le nouveau mode
        switch (currentMode) {
            case 'ajax':
                statusText.textContent = 'Mode: AJAX simple (pas de synchronisation automatique)';
                // Récupérer la valeur actuelle
                fetch('/counter')
                    .then(res => res.json())
                    .then(data => updateCounter(data.counterValue));
                break;
            case 'polling':
                startPolling();
                break;
            case 'websocket':
                connectWebSocket();
                break;
        }
    });
});

// Initialisation au chargement de la page
window.addEventListener('load', () => {
    // Récupérer la valeur initiale du compteur
    fetch('/counter')
        .then(res => res.json())
        .then(data => updateCounter(data.counterValue))
        .catch(error => console.error('Erreur lors de l\'initialisation:', error));
});

// Nettoyer les connexions avant de fermer la page
window.addEventListener('beforeunload', () => {
    stopPolling();
    disconnectWebSocket();
});