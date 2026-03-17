// Museum Memory Game
document.addEventListener('DOMContentLoaded', () => {
    const gridElement = document.getElementById('memory-grid');
    const restartBtn = document.getElementById('restart-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const modal = document.getElementById('victory-modal');
    const gameContainer = document.getElementById('game-wrapper');
    const infoContainer = document.getElementById('museum-info');

    // Card items related to Stepan Shahumyan and Museum
    const CARD_ITEMS = [
        { id: 'statue', icon: '🗿', label: 'Արձան' },
        { id: 'book', icon: '📚', label: 'Գիրք' },
        { id: 'letter', icon: '✉️', label: 'Նամակ' },
        { id: 'house', icon: '🏠', label: 'Տուն' },
        { id: 'photo', icon: '🖼️', label: 'Նկար' },
        { id: 'pen', icon: '✒️', label: 'Գրիչ' },
        { id: 'glasses', icon: '👓', label: 'Ակնոց' },
        { id: 'map', icon: '🗺️', label: 'Քարտեզ' }
    ];

    let cards = []; // Will hold pairs
    let flippedCards = [];
    let matchedPairs = 0;
    let isLocked = false;

    function initGame() {
        // Check if already solved
        if (localStorage.getItem('museum_solved') === 'true') {
            if (infoContainer) infoContainer.style.display = 'block';
            if (gameContainer) gameContainer.style.display = 'none';
            return;
        }

        // Ensure info is hidden and game is shown
        if (infoContainer) infoContainer.style.display = 'none';
        if (gameContainer) {
            gameContainer.style.display = 'block';
            gameContainer.style.opacity = '1';
        }

        resetGameVariables();
        generateCards();
        renderGrid();
    }

    function resetGameVariables() {
        flippedCards = [];
        matchedPairs = 0;
        isLocked = false;

        // Create pairs and shuffle
        cards = [...CARD_ITEMS, ...CARD_ITEMS];
        shuffle(cards);
    }

    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    function generateCards() {
        // Just logical preparation, rendering happens in renderGrid
    }

    function renderGrid() {
        gridElement.innerHTML = '';
        cards.forEach((item, index) => {
            const card = document.createElement('div');
            card.classList.add('memory-card');
            card.dataset.id = item.id;
            card.dataset.index = index;

            const frontFace = document.createElement('div');
            frontFace.classList.add('front-face');
            frontFace.innerHTML = `<span class="card-icon">${item.icon}</span><span class="card-label">${item.label}</span>`;

            const backFace = document.createElement('div');
            backFace.classList.add('back-face');
            backFace.textContent = '?';

            card.appendChild(frontFace);
            card.appendChild(backFace);

            card.addEventListener('click', flipCard);
            gridElement.appendChild(card);
        });
    }

    function flipCard() {
        if (isLocked) return;
        if (this.classList.contains('flip')) return; // Already flipped

        this.classList.add('flip');
        flippedCards.push(this);

        if (flippedCards.length === 2) {
            checkForMatch();
        }
    }

    function checkForMatch() {
        isLocked = true;
        const [card1, card2] = flippedCards;
        const match = card1.dataset.id === card2.dataset.id;

        if (match) {
            if (typeof soundManager !== 'undefined') soundManager.playCorrect();
            disableCards();
        } else {
            unflipCards();
        }
    }

    function disableCards() {
        flippedCards[0].removeEventListener('click', flipCard);
        flippedCards[1].removeEventListener('click', flipCard);

        flippedCards[0].classList.add('matched');
        flippedCards[1].classList.add('matched');

        flippedCards = [];
        matchedPairs++;
        isLocked = false;

        if (matchedPairs === CARD_ITEMS.length) {
            handleWin();
        }
    }

    function unflipCards() {
        setTimeout(() => {
            flippedCards[0].classList.remove('flip');
            flippedCards[1].classList.remove('flip');
            flippedCards = [];
            isLocked = false;
        }, 1000);
    }

    function handleWin() {
        // Play win sound
        if (window.soundManager) window.soundManager.playWin();

        // Record Win + check achievements
        if (typeof userManager !== 'undefined') {
            userManager.recordWin('museum');
            const user = userManager.currentUser || userManager.loadUser();
            if (user && window.AchievementManager) {
                AchievementManager.checkAndAward(user.id, user.wins);
            }
        }

        setTimeout(() => {
            modal.classList.add('active');

            const nextBtn = document.getElementById('next-page-btn');
            if (nextBtn) {
                nextBtn.onclick = () => {
                    modal.classList.remove('active');

                    if (gameContainer) {
                        gameContainer.style.opacity = '0';
                        gameContainer.style.transition = 'opacity 0.8s ease';
                    }

                    setTimeout(() => {
                        if (gameContainer) gameContainer.style.display = 'none';
                        if (infoContainer) {
                            infoContainer.style.display = 'block';
                            infoContainer.style.opacity = '0';
                            infoContainer.style.transition = 'opacity 1s ease';
                            infoContainer.offsetHeight;
                            infoContainer.style.opacity = '1';
                        }
                        localStorage.setItem('museum_solved', 'true');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }, 800);
                };
            }
        }, 500);
    }

    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            initGame();
        });
    }

    if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
            localStorage.removeItem('museum_solved');
            window.location.href = 'museum-game.html?replay=true';
        });
    }

    initGame();
});
