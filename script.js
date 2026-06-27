// =====================
// GAME STATE VARIABLES
// =====================
let board = Array(9).fill(null);
let currentPlayer = 'X';
let gameActive = true;
let gameMode = 'pvp'; // 'pvp' or 'ai'
let stats = {
    X: 0,
    O: 0,
    draws: 0
};

// Winning conditions
const winningConditions = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

// DOM Elements
const gameBoard = document.getElementById('board');
const statusDisplay = document.getElementById('status');
const newGameBtn = document.getElementById('newGameBtn');
const resetStatsBtn = document.getElementById('resetStatsBtn');
const statsXDisplay = document.getElementById('statsX');
const statsODisplay = document.getElementById('statsO');
const statsDrawDisplay = document.getElementById('statsDraw');
const winnerModal = document.getElementById('winnerModal');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const modalIcon = document.getElementById('modalIcon');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modeBtns = document.querySelectorAll('.mode-btn');
const particlesContainer = document.getElementById('particlesContainer');

// =====================
// INITIALIZATION
// =====================
document.addEventListener('DOMContentLoaded', () => {
    initializeGame();
    attachEventListeners();
    loadStatsFromStorage();
});

function initializeGame() {
    board = Array(9).fill(null);
    currentPlayer = 'X';
    gameActive = true;
    renderBoard();
    updateStatus();
}

function attachEventListeners() {
    // Game mode buttons
    modeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            handleGameModeChange(e.target.closest('.mode-btn'));
        });
    });

    // Control buttons
    newGameBtn.addEventListener('click', resetGame);
    resetStatsBtn.addEventListener('click', resetStats);
    modalCloseBtn.addEventListener('click', closeModal);

    // Square clicks
    gameBoard.addEventListener('click', (e) => {
        const square = e.target.closest('.square');
        if (square) {
            const index = parseInt(square.dataset.index);
            handleSquareClick(index);
        }
    });
}

// =====================
// GAME MODE HANDLING
// =====================
function handleGameModeChange(btn) {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    gameMode = btn.dataset.mode;
    resetGame();
}

// =====================
// BOARD RENDERING
// =====================
function renderBoard() {
    const squares = document.querySelectorAll('.square');
    squares.forEach((square, index) => {
        const content = square.querySelector('.square-content');
        const value = board[index];
        
        if (value === 'X') {
            content.textContent = '✕';
            square.classList.add('x');
            square.classList.remove('o', 'winner');
        } else if (value === 'O') {
            content.textContent = '◯';
            square.classList.add('o');
            square.classList.remove('x', 'winner');
        } else {
            content.textContent = '';
            square.classList.remove('x', 'o', 'winner', 'disabled');
        }

        if (!gameActive) {
            square.classList.add('disabled');
        }
    });
}

// =====================
// SQUARE CLICK HANDLING
// =====================
function handleSquareClick(index) {
    if (board[index] !== null || !gameActive) {
        return;
    }

    makeMove(index, currentPlayer);

    if (!gameActive) {
        return;
    }

    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';

    // AI move
    if (gameMode === 'ai' && currentPlayer === 'O') {
        setTimeout(makeAIMove, 500);
    }

    updateStatus();
}

function makeMove(index, player) {
    board[index] = player;
    createParticles(index);
    renderBoard();
    checkWinner();
}

// =====================
// PARTICLE EFFECTS
// =====================
function createParticles(index) {
    const square = document.querySelector(`[data-index="${index}"]`);
    if (!square) return;

    const rect = square.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    for (let i = 0; i < 8; i++) {
        const particle = document.createElement('div');
        particle.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            width: 8px;
            height: 8px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            border-radius: 50%;
            pointer-events: none;
            z-index: 100;
        `;

        particlesContainer.appendChild(particle);

        const angle = (i / 8) * Math.PI * 2;
        const velocity = {
            x: Math.cos(angle) * (3 + Math.random() * 2),
            y: Math.sin(angle) * (3 + Math.random() * 2)
        };

        let posX = x;
        let posY = y;
        let life = 1;

        function animateParticle() {
            life -= 0.05;
            posX += velocity.x;
            posY += velocity.y;
            velocity.y += 0.1; // gravity

            particle.style.left = posX + 'px';
            particle.style.top = posY + 'px';
            particle.style.opacity = life;
            particle.style.transform = `scale(${life})`;

            if (life > 0) {
                requestAnimationFrame(animateParticle);
            } else {
                particle.remove();
            }
        }

        animateParticle();
    }
}

// =====================
// AI OPPONENT
// =====================
function makeAIMove() {
    const availableSpots = board
        .map((val, idx) => val === null ? idx : null)
        .filter(val => val !== null);

    if (availableSpots.length === 0) {
        return;
    }

    let bestScore = -Infinity;
    let bestMove = availableSpots[0];

    availableSpots.forEach(index => {
        board[index] = 'O';
        const score = minimax(board, 0, false);
        board[index] = null;

        if (score > bestScore) {
            bestScore = score;
            bestMove = index;
        }
    });

    makeMove(bestMove, 'O');

    if (gameActive) {
        currentPlayer = 'X';
        updateStatus();
    }
}

function minimax(testBoard, depth, isMaximizing) {
    const result = checkWinnerForMinimax(testBoard);

    if (result !== null) {
        if (result === 'O') {
            return 10 - depth;
        } else if (result === 'X') {
            return depth - 10;
        } else {
            return 0; // Draw
        }
    }

    if (isMaximizing) {
        let bestScore = -Infinity;

        for (let i = 0; i < 9; i++) {
            if (testBoard[i] === null) {
                testBoard[i] = 'O';
                const score = minimax(testBoard, depth + 1, false);
                testBoard[i] = null;
                bestScore = Math.max(score, bestScore);
            }
        }

        return bestScore;
    } else {
        let bestScore = Infinity;

        for (let i = 0; i < 9; i++) {
            if (testBoard[i] === null) {
                testBoard[i] = 'X';
                const score = minimax(testBoard, depth + 1, true);
                testBoard[i] = null;
                bestScore = Math.min(score, bestScore);
            }
        }

        return bestScore;
    }
}

function checkWinnerForMinimax(testBoard) {
    for (let condition of winningConditions) {
        const [a, b, c] = condition;
        if (testBoard[a] && testBoard[a] === testBoard[b] && testBoard[a] === testBoard[c]) {
            return testBoard[a];
        }
    }

    if (testBoard.every(cell => cell !== null)) {
        return 'draw';
    }

    return null;
}

// =====================
// WINNER DETECTION
// =====================
function checkWinner() {
    // Check winning conditions
    for (let condition of winningConditions) {
        const [a, b, c] = condition;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            gameActive = false;
            const winner = board[a];
            stats[winner]++;
            highlightWinningSquares(condition);
            saveStatsToStorage();
            updateStats();
            showWinnerModal(winner);
            return;
        }
    }

    // Check for draw
    if (board.every(cell => cell !== null)) {
        gameActive = false;
        stats.draws++;
        saveStatsToStorage();
        updateStats();
        showWinnerModal('draw');
    }
}

function highlightWinningSquares(condition) {
    condition.forEach(index => {
        const square = document.querySelector(`[data-index="${index}"]`);
        if (square) {
            square.classList.add('winner');
        }
    });
}

// =====================
// MODAL HANDLING
// =====================
function showWinnerModal(result) {
    if (result === 'X') {
        modalIcon.textContent = '🎉';
        modalTitle.textContent = 'Player X Wins!';
        modalMessage.textContent = 'Congratulations! Player X takes the victory!';
    } else if (result === 'O') {
        modalIcon.textContent = gameMode === 'ai' ? '🤖' : '🎉';
        modalTitle.textContent = gameMode === 'ai' ? 'AI Wins!' : 'Player O Wins!';
        modalMessage.textContent = gameMode === 'ai' 
            ? 'The AI defeated you this time. Try again!' 
            : 'Congratulations! Player O takes the victory!';
    } else {
        modalIcon.textContent = '🤝';
        modalTitle.textContent = "It's a Draw!";
        modalMessage.textContent = 'Both players played well. Well matched!';
    }

    winnerModal.classList.add('active');
}

function closeModal() {
    winnerModal.classList.remove('active');
    resetGame();
}

// =====================
// STATUS UPDATE
// =====================
function updateStatus() {
    const statusIcon = statusDisplay.querySelector('.status-icon');
    const statusText = statusDisplay.querySelector('.status-text');

    if (!gameActive) {
        return;
    }

    if (gameMode === 'ai' && currentPlayer === 'O') {
        statusIcon.textContent = '🤖';
        statusText.textContent = "AI is thinking...";
    } else {
        statusIcon.textContent = currentPlayer === 'X' ? '❌' : '⭕';
        statusText.textContent = `Player ${currentPlayer}'s turn`;
    }
}

// =====================
// GAME CONTROL
// =====================
function resetGame() {
    board = Array(9).fill(null);
    currentPlayer = 'X';
    gameActive = true;
    renderBoard();
    updateStatus();
}

function resetStats() {
    stats = { X: 0, O: 0, draws: 0 };
    updateStats();
    saveStatsToStorage();
    resetGame();
}

function updateStats() {
    statsXDisplay.textContent = stats.X;
    statsODisplay.textContent = stats.O;
    statsDrawDisplay.textContent = stats.draws;
}

// =====================
// LOCAL STORAGE
// =====================
function saveStatsToStorage() {
    try {
        localStorage.setItem('ticTacToeStats', JSON.stringify(stats));
    } catch (e) {
        console.warn('Could not save stats to localStorage:', e);
    }
}

function loadStatsFromStorage() {
    try {
        const saved = localStorage.getItem('ticTacToeStats');
        if (saved) {
            stats = JSON.parse(saved);
            updateStats();
        }
    } catch (e) {
        console.warn('Could not load stats from localStorage:', e);
    }
}

// =====================
// ANIMATION HELPERS
// =====================
function animateValue(element, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        element.textContent = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// =====================
// KEYBOARD SUPPORT
// =====================
document.addEventListener('keydown', (e) => {
    if (!gameActive && e.code === 'Space') {
        e.preventDefault();
        resetGame();
    }
});

console.log('Tic Tac Toe Game Loaded Successfully!');
console.log('Features:');
console.log('- 2 Player Mode');
console.log('- AI Opponent with Minimax Algorithm');
console.log('- Particle Effects');
console.log('- Local Storage for Stats');
console.log('- Responsive Design');
console.log('- Beautiful Animations');
