// Church Word Search Game
document.addEventListener('DOMContentLoaded', () => {
    // Sound Manager connection
    const sounds = typeof soundManager !== 'undefined' ? soundManager : null;

    const gridElement = document.getElementById('word-grid');
    const wordListElement = document.getElementById('words-to-find');
    const resetBtn = document.getElementById('reset-btn');
    const hintBtn = document.getElementById('hint-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const modal = document.getElementById('victory-modal');
    const gameContainer = document.getElementById('game-wrapper');
    const infoContainer = document.getElementById('church-info');

    // Word list - church themed Armenian words
    const WORDS = [
        'ԵԿԵՂԵՑԻ',
        'ԽԱՉ',
        'ԶԱՆԳ',
        'ԱՂՈԹՔ',
        'ԽՈՐԱՆ',
        'ՄՈՄ',
        'ՍՈՒՐԲ',
        'ՊԱՏԱՐԱԳ',
        'ԽԱՉՔԱՐ'
    ];

    const GRID_SIZE = 12;
    const DIRECTIONS = [
        { dx: 0, dy: 1 },   // horizontal right
        { dx: 0, dy: -1 },  // horizontal left
        { dx: 1, dy: 0 },   // vertical down
        { dx: -1, dy: 0 },  // vertical up
        { dx: 1, dy: 1 },   // diagonal down-right
        { dx: -1, dy: -1 }, // diagonal up-left
        { dx: 1, dy: -1 },  // diagonal down-left
        { dx: -1, dy: 1 }   // diagonal up-right
    ];

    // Modified to include ՈՒ as a single unit and remove standalone Ւ to avoid confusion
    const ARMENIAN_LETTERS = [
        'Ա', 'Բ', 'Գ', 'Դ', 'Ե', 'Զ', 'Է', 'Ը', 'Թ', 'Ժ', 'Ի', 'Լ', 'Խ', 'Ծ', 'Կ', 'Հ', 'Ձ', 'Ղ', 'Ճ', 'Մ',
        'Յ', 'Ն', 'Շ', 'Ո', 'Չ', 'Պ', 'Ջ', 'Ռ', 'Ս', 'Վ', 'Տ', 'Ր', 'Ց', 'ՈՒ', 'Փ', 'Ք', 'Օ', 'Ֆ'
    ];

    let grid = [];
    let foundWords = new Set();
    let isSelecting = false;
    let selectedCells = []; // Array of {row, col, element}
    let placedWords = [];
    let areWordsRevealed = false; // Initially false

    function initGame() {
        // Check if already solved
        if (localStorage.getItem('church_solved') === 'true') {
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

        foundWords.clear();
        selectedCells = [];
        placedWords = [];
        areWordsRevealed = false; // Reset hint state
        createGrid();
        placeWords();
        fillEmptyCells();
        renderGrid();
        renderWordList();
    }

    function createGrid() {
        grid = Array(GRID_SIZE).fill(null).map(() =>
            Array(GRID_SIZE).fill(null).map(() => ({ letter: '', wordId: null }))
        );
    }

    // Helper to tokenize words (treat ՈՒ as one unit)
    function tokenizeWord(word) {
        const tokens = [];
        for (let i = 0; i < word.length; i++) {
            if (word[i] === 'Ո' && word[i + 1] === 'Ւ') {
                tokens.push('ՈՒ');
                i++;
            } else {
                tokens.push(word[i]);
            }
        }
        return tokens;
    }

    function placeWords() {
        WORDS.forEach((word, wordIndex) => {
            let placed = false;
            let attempts = 0;
            const maxAttempts = 100;
            const tokens = tokenizeWord(word);

            while (!placed && attempts < maxAttempts) {
                const direction = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
                const startRow = Math.floor(Math.random() * GRID_SIZE);
                const startCol = Math.floor(Math.random() * GRID_SIZE);

                if (canPlaceWord(tokens, startRow, startCol, direction)) {
                    placeWord(tokens, startRow, startCol, direction, wordIndex);
                    placed = true;
                }
                attempts++;
            }

            if (!placed) {
                console.warn(`Could not place word: ${word}`);
            }
        });
    }

    function canPlaceWord(tokens, row, col, direction) {
        for (let i = 0; i < tokens.length; i++) {
            const newRow = row + (direction.dx * i);
            const newCol = col + (direction.dy * i);

            if (newRow < 0 || newRow >= GRID_SIZE || newCol < 0 || newCol >= GRID_SIZE) {
                return false;
            }

            const cell = grid[newRow][newCol];
            if (cell.letter !== '' && cell.letter !== tokens[i]) {
                return false;
            }
        }
        return true;
    }

    function placeWord(tokens, row, col, direction, wordId) {
        const cells = [];
        for (let i = 0; i < tokens.length; i++) {
            const newRow = row + (direction.dx * i);
            const newCol = col + (direction.dy * i);
            grid[newRow][newCol] = { letter: tokens[i], wordId };
            cells.push({ row: newRow, col: newCol });
        }
        // Store original word properly (tokens joined back matches original string)
        placedWords.push({ word: tokens.join(''), cells, wordId });
    }

    function fillEmptyCells() {
        for (let i = 0; i < GRID_SIZE; i++) {
            for (let j = 0; j < GRID_SIZE; j++) {
                if (grid[i][j].letter === '') {
                    // Random letter from ARMENIAN_LETTERS array which now includes ՈՒ
                    grid[i][j].letter = ARMENIAN_LETTERS[Math.floor(Math.random() * ARMENIAN_LETTERS.length)];
                }
            }
        }
    }

    function renderGrid() {
        gridElement.innerHTML = '';
        gridElement.style.gridTemplateColumns = `repeat(${GRID_SIZE}, 1fr)`;
        gridElement.style.gridTemplateRows = `repeat(${GRID_SIZE}, 1fr)`;

        for (let i = 0; i < GRID_SIZE; i++) {
            for (let j = 0; j < GRID_SIZE; j++) {
                const cell = document.createElement('div');
                cell.classList.add('word-cell');
                cell.textContent = grid[i][j].letter; // Works for 'ՈՒ' too
                cell.dataset.row = i;
                cell.dataset.col = j;

                cell.addEventListener('mousedown', handleCellMouseDown);
                cell.addEventListener('mouseenter', handleCellMouseEnter);
                cell.addEventListener('mouseup', handleCellMouseUp);

                // Touch support
                cell.addEventListener('touchstart', (e) => {
                    if (e.target.classList.contains('found')) return;
                    e.preventDefault();
                    isSelecting = true;
                    selectedCells = [];
                    clearSelection();
                    selectCell(e.target);
                }, { passive: false });

                gridElement.appendChild(cell);
            }
        }

        // Global touch handlers for selection
        gridElement.addEventListener('touchmove', (e) => {
            if (!isSelecting) return;
            e.preventDefault();
            const touch = e.touches[0];
            const element = document.elementFromPoint(touch.clientX, touch.clientY);

            if (element && element.classList.contains('word-cell')) {
                const row = parseInt(element.dataset.row);
                const col = parseInt(element.dataset.col);

                // Backtracking logic for touch
                if (selectedCells.length >= 2) {
                    const secondToLast = selectedCells[selectedCells.length - 2];
                    if (secondToLast.row === row && secondToLast.col === col) {
                        const lastCell = selectedCells.pop();
                        if (lastCell) lastCell.element.classList.remove('selected');
                        return;
                    }
                }
                selectCell(element);
            }
        }, { passive: false });

        gridElement.addEventListener('touchend', (e) => {
            if (isSelecting) {
                isSelecting = false;
                checkSelectedWord();
            }
        });

        // Prevent text selection during drag
        gridElement.addEventListener('selectstart', e => e.preventDefault());
    }

    function renderWordList() {
        if (!wordListElement) return;
        wordListElement.innerHTML = '';

        // Handle Hint Button Text
        if (hintBtn) {
            if (areWordsRevealed) {
                hintBtn.textContent = '👁️ Թաքցնել բառերը';
            } else {
                hintBtn.textContent = '💡 Ցույց տալ բառերը';
            }
        }

        if (!areWordsRevealed) {
            const hint = document.createElement('div');
            hint.textContent = `Գտիր ${WORDS.length} բառ`;
            hint.style.textAlign = 'center';
            hint.style.fontWeight = 'bold';
            hint.style.color = 'white';
            hint.style.padding = '10px';
            // Logic handled by the button now

            wordListElement.appendChild(hint);
            return;
        }

        WORDS.forEach(word => {
            const li = document.createElement('li');
            li.textContent = word;
            li.dataset.word = word;
            if (foundWords.has(word)) {
                li.classList.add('found');
            }
            wordListElement.appendChild(li);
        });
    }

    function handleCellMouseDown(e) {
        if (e.target.classList.contains('found')) return;

        isSelecting = true;
        selectedCells = [];
        clearSelection();
        selectCell(e.target);
    }

    function handleCellMouseEnter(e) {
        if (isSelecting) {
            const cell = e.target;
            const row = parseInt(cell.dataset.row);
            const col = parseInt(cell.dataset.col);

            // Backtracking logic:
            // Check if we are moving back to the previous cell
            if (selectedCells.length >= 2) {
                const secondToLast = selectedCells[selectedCells.length - 2];
                // If the cell we just entered matches the one before the last one
                if (secondToLast.row === row && secondToLast.col === col) {
                    // Start backtracking: remove the last cell
                    const lastCell = selectedCells.pop();
                    if (lastCell) {
                        lastCell.element.classList.remove('selected');
                    }
                    return;
                }
            }

            selectCell(cell);
        }
    }

    function handleCellMouseUp() {
        if (isSelecting) {
            isSelecting = false;
            checkSelectedWord();
        }
    }

    function selectCell(cell) {
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);

        // Check if cell is already in selection
        const alreadySelected = selectedCells.some(c => c.row === row && c.col === col);
        if (!alreadySelected) {
            selectedCells.push({ row, col, element: cell });
            cell.classList.add('selected');
            // Play click sound
            if (window.soundManager) window.soundManager.playClick();
        }
    }


    function clearSelection() {
        selectedCells.forEach(cell => {
            if (!cell.element.classList.contains('found')) {
                cell.element.classList.remove('selected');
            }
        });
        selectedCells = [];
    }

    function checkSelectedWord() {
        if (selectedCells.length === 0) return;

        // Use tokens for checking to handle ՈՒ properly
        const selectedTokens = selectedCells.map(c => grid[c.row][c.col].letter);
        const selectedWord = selectedTokens.join('');

        // Reverse the tokens, then join
        const reversedTokens = [...selectedTokens].reverse();
        const reversedWord = reversedTokens.join('');

        let matchedWord = null;
        if (WORDS.includes(selectedWord) && !foundWords.has(selectedWord)) {
            matchedWord = selectedWord;
        } else if (WORDS.includes(reversedWord) && !foundWords.has(reversedWord)) {
            matchedWord = reversedWord;
        }

        if (matchedWord) {
            foundWords.add(matchedWord);
            if (window.soundManager) window.soundManager.playCorrect();
            selectedCells.forEach(cell => {
                cell.element.classList.add('found');
                cell.element.classList.remove('selected');
            });
            renderWordList();
            checkWin();
        } else {
            clearSelection();
        }
    }

    function checkWin() {
        if (foundWords.size === WORDS.length) {
            // Play win sound
            if (window.soundManager) window.soundManager.playWin();

            // Record Win + check achievements
            if (typeof userManager !== 'undefined') {
                userManager.recordWin('church');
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
                            localStorage.setItem('church_solved', 'true');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }, 800);
                    };
                }
            }, 500);
        }
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            modal.classList.remove('active');
            initGame();
        });
    }


    if (hintBtn) {
        hintBtn.addEventListener('click', () => {
            areWordsRevealed = !areWordsRevealed; // Toggle state
            renderWordList(); // Re-render list
        });
    }

    if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
            localStorage.removeItem('church_solved');
            window.location.href = 'church-game.html?replay=true';
        });
    }

    // Handle mouse up outside grid
    document.addEventListener('mouseup', () => {
        if (isSelecting) {
            isSelecting = false;
            checkSelectedWord();
        }
    });

    initGame();
});
