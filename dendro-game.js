document.addEventListener('DOMContentLoaded', () => {
    const board = document.getElementById('board');
    const shuffleBtn = document.getElementById('shuffle-btn');
    const hintBtn = document.getElementById('hint-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const modal = document.getElementById('victory-modal');

    // IDs must match HTML
    const gameContainer = document.getElementById('game-wrapper');
    const infoContainer = document.getElementById('dendro-info');

    // Config - 3x3 grid
    const rows = 3;
    const cols = 3;
    const tiles = [];
    let emptyTileIndex = rows * cols - 1; // Last tile is empty initially
    let isSolved = false;
    let showNumbers = false; // Numbers hidden by default

    // Initialize Board
    function initGame() {
        if (!board) {
            console.error('Board element not found!');
            return;
        }

        board.innerHTML = '';
        tiles.length = 0;
        isSolved = false;
        showNumbers = false;

        // Check if already solved
        if (localStorage.getItem('dendro_solved') === 'true') {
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

        // Set board to 3x3 grid
        board.style.display = 'grid';
        board.style.gridTemplateColumns = 'repeat(3, 1fr)';
        board.style.gridTemplateRows = 'repeat(3, 1fr)';
        board.style.gap = '5px';
        board.style.margin = '0 auto';
        board.style.padding = '10px';
        board.style.background = 'rgba(0, 0, 0, 0.3)';
        board.style.borderRadius = '15px';

        // Create tiles (1-8 + empty)
        for (let i = 0; i < rows * cols; i++) {
            const tile = document.createElement('div');
            tile.classList.add('puzzle-tile', 'numpuz-tile');
            tile.dataset.index = i;

            // Calculate background position for the image
            const row = Math.floor(i / cols);
            const col = i % cols;

            // bg X/Y percentages
            const bgX = (col / (cols - 1)) * 100;
            const bgY = (row / (rows - 1)) * 100;

            tile.style.backgroundImage = 'url("https://d23etkghwwc7sj.cloudfront.net/uploads/sightseeing/images/66d19f4ebc69a_%D5%A4%D5%A5%D5%B61.png")';
            tile.style.backgroundSize = '300% 300%'; // 3x3 grid
            tile.style.backgroundPosition = `${bgX}% ${bgY}%`;

            // Add Number (1-15) - hidden by default
            if (i !== rows * cols - 1) {
                const numberSpan = document.createElement('span');
                numberSpan.textContent = i + 1;
                numberSpan.classList.add('tile-number');
                numberSpan.style.display = 'none'; // Hidden by default
                tile.appendChild(numberSpan);
            } else {
                // Make last tile empty
                tile.classList.add('empty');
                tile.style.backgroundImage = 'none';
            }

            tile.addEventListener('click', () => handleTileClick(i));

            tiles.push({
                element: tile,
                currentIndex: i, // Where it is currently on the board
                correctIndex: i  // Where it SHOULD be
            });

            board.appendChild(tile);
        }

        // Shuffle DATA immediately before rendering
        shuffleDataInternal();

        // Render
        renderTiles();
    }

    // Shuffle only the data indices, no DOM manipulation yet
    function shuffleDataInternal() {
        let moves = 1000;
        const emptyTileOriginalIndex = rows * cols - 1;

        for (let i = 0; i < moves; i++) {
            const emptyTileObj = tiles.find(t => t.correctIndex === emptyTileOriginalIndex);
            const emptyPos = emptyTileObj.currentIndex;

            const neighbors = [];
            const row = Math.floor(emptyPos / cols);
            const col = emptyPos % cols;

            if (row > 0) neighbors.push(emptyPos - cols);
            if (row < rows - 1) neighbors.push(emptyPos + cols);
            if (col > 0) neighbors.push(emptyPos - 1);
            if (col < cols - 1) neighbors.push(emptyPos + 1);

            const randomNeighborPos = neighbors[Math.floor(Math.random() * neighbors.length)];
            const neighborTileObj = tiles.find(t => t.currentIndex === randomNeighborPos);

            // Swap indices
            const tempIndex = neighborTileObj.currentIndex;
            neighborTileObj.currentIndex = emptyTileObj.currentIndex;
            emptyTileObj.currentIndex = tempIndex;
        }

        isSolved = false;
    }

    function handleTileClick(clickedOriginalIndex) {
        if (isSolved) return;

        // Find the current position of the clicked tile in the array
        const clickedTileObj = tiles.find(t => t.correctIndex === clickedOriginalIndex);
        const currentPos = clickedTileObj.currentIndex;

        // Find empty tile current position
        const emptyTileObj = tiles.find(t => t.correctIndex === rows * cols - 1);
        const emptyPos = emptyTileObj.currentIndex;

        if (isAdjacent(currentPos, emptyPos)) {
            swapTiles(clickedTileObj, emptyTileObj);
            // Play slide click sound
            if (window.soundManager) window.soundManager.playClick();
            checkWin();
        }
    }

    function isAdjacent(pos1, pos2) {
        const row1 = Math.floor(pos1 / cols);
        const col1 = pos1 % cols;
        const row2 = Math.floor(pos2 / cols);
        const col2 = pos2 % cols;

        return (Math.abs(row1 - row2) + Math.abs(col1 - col2)) === 1;
    }

    function swapTiles(tile1, tile2) {
        // Swap currentIndex values
        const tempIndex = tile1.currentIndex;
        tile1.currentIndex = tile2.currentIndex;
        tile2.currentIndex = tempIndex;

        // Visual update
        renderTiles();
    }

    function renderTiles() {
        // Sort based on currentIndex (0 to 15)
        const sortedTiles = [...tiles].sort((a, b) => a.currentIndex - b.currentIndex);
        board.innerHTML = '';
        sortedTiles.forEach(t => board.appendChild(t.element));
    }

    // Button-triggered shuffle
    function shuffleAndReset() {
        modal.classList.remove('active');
        initGame(); // Re-initializes and shuffles instantly
    }

    function checkWin() {
        // Collect all current tiles from DOM to match visual state
        // (Our logic updates 'tiles' array, but good to be safe)
        const isCorrect = tiles.every(t => t.currentIndex === t.correctIndex);

        if (isCorrect && !isSolved) {
            isSolved = true;

            // Play win sound + check achievements
            if (window.soundManager) window.soundManager.playWin();
            if (typeof userManager !== 'undefined') {
                userManager.recordWin('dendro');
                const user = userManager.currentUser || userManager.loadUser();
                if (user && window.AchievementManager) {
                    AchievementManager.checkAndAward(user.id, user.wins);
                }
            }

            setTimeout(() => {
                modal.classList.add('active');

                // Show completed image for the empty tile
                const emptyTile = tiles.find(t => t.correctIndex === rows * cols - 1);
                if (emptyTile && emptyTile.element) {
                    emptyTile.element.classList.remove('empty');
                    emptyTile.element.style.backgroundImage = 'url("https://d23etkghwwc7sj.cloudfront.net/uploads/sightseeing/images/66d19f4ebc69a_%D5%A4%D5%A5%D5%B61.png")';
                    emptyTile.element.style.border = 'none';
                    emptyTile.element.style.boxShadow = 'none';
                }

                // Clear numbers from all tiles
                tiles.forEach(t => {
                    const numSpan = t.element.querySelector('.tile-number');
                    if (numSpan) numSpan.remove();
                });

                // Set up the "Next Page" button click listener
                const nextBtn = document.getElementById('next-page-btn');
                if (nextBtn) {
                    nextBtn.onclick = () => {
                        modal.classList.remove('active');

                        // Smooth fade out of the game container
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
                                // Trigger reflow to ensure the transition works
                                infoContainer.offsetHeight;
                                infoContainer.style.opacity = '1';
                            }
                            localStorage.setItem('dendro_solved', 'true');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }, 800);
                    };
                }
            }, 300);
        }
    }

    if (shuffleBtn) {
        shuffleBtn.addEventListener('click', shuffleAndReset);
    }

    if (hintBtn) {
        hintBtn.addEventListener('click', () => {
            showNumbers = !showNumbers;
            tiles.forEach(t => {
                const numSpan = t.element.querySelector('.tile-number');
                if (numSpan) {
                    numSpan.style.display = showNumbers ? 'flex' : 'none';
                }
            });
            // Update button text
            hintBtn.textContent = showNumbers ? '💡 Թաքցնել թվերը' : '💡 Ցույց տալ թվերը';
        });
    }

    if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
            localStorage.removeItem('dendro_solved');
            window.location.href = 'dendro-game.html?replay=true';
        });
    }

    // Start
    initGame();
});
