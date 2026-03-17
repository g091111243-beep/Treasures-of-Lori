// Lori Fortress Jigsaw Puzzle - Flexible Placement Mechanics
const GRID_ROWS = 4;
const GRID_COLS = 6;
const TILE_COUNT = GRID_ROWS * GRID_COLS;

let BOARD_WIDTH, BOARD_HEIGHT, TILE_W, TILE_H;
let isSolved = false;
let draggedPiece = null;

function updateDimensions() {
    const board = document.getElementById('board');
    if (!board) return;

    BOARD_WIDTH = board.offsetWidth;
    BOARD_HEIGHT = board.offsetHeight;
    TILE_W = BOARD_WIDTH / GRID_COLS;
    TILE_H = BOARD_HEIGHT / GRID_ROWS;
}

function initGame() {
    const tray = document.getElementById('puzzle-tray');
    const board = document.getElementById('board');
    tray.innerHTML = '';
    board.innerHTML = '';

    updateDimensions();

    board.style.gridTemplateColumns = `repeat(${GRID_COLS}, 1fr)`;
    board.style.gridTemplateRows = `repeat(${GRID_ROWS}, 1fr)`;

    isSolved = false;

    const urlParams = new URLSearchParams(window.location.search);

    if (urlParams.get('info') === 'true') {
        showInfo();
        return;
    }

    if (urlParams.get('replay') === 'true') {
        localStorage.removeItem('lori_solved');
    }

    if (localStorage.getItem('lori_solved') === 'true') {
        showInfo();
        return;
    }

    localStorage.removeItem('lori_solved');

    // Create slots on board
    for (let i = 0; i < TILE_COUNT; i++) {
        const slot = document.createElement('div');
        slot.classList.add('puzzle-slot');
        slot.dataset.index = i;
        slot.addEventListener('dragover', e => e.preventDefault());
        slot.addEventListener('drop', handleDrop);
        board.appendChild(slot);
    }

    // Create pieces in tray
    let indices = Array.from({ length: TILE_COUNT }, (_, i) => i);
    shuffleArray(indices);

    indices.forEach(idx => {
        const piece = document.createElement('div');
        piece.classList.add('puzzle-tile');
        piece.dataset.correctIndex = idx;
        piece.draggable = true;

        const row = Math.floor(idx / GRID_COLS);
        const col = idx % GRID_COLS;

        piece.style.backgroundImage = "url('https://hushardzan.am/wp-content/uploads/2024/06/%D4%BC%D5%B8%D5%BC%D5%AB-%D5%A2%D5%A5%D6%80%D5%A4.jpg')";
        // Use percentages for background size and position for better responsiveness
        piece.style.backgroundSize = `${GRID_COLS * 100}% ${GRID_ROWS * 100}%`;
        piece.style.backgroundPosition = `${(col / (GRID_COLS - 1)) * 100}% ${(row / (GRID_ROWS - 1)) * 100}%`;

        // Initial size for tray
        piece.style.width = `100px`;
        piece.style.height = `66px`;
        piece.style.border = '1px solid rgba(255, 255, 255, 0.4)';

        piece.addEventListener('dragstart', e => {
            if (isSolved) { e.preventDefault(); return; }
            draggedPiece = piece;
            piece.classList.add('dragging');
        });

        piece.addEventListener('dragend', () => piece.classList.remove('dragging'));

        // Touch Support
        piece.addEventListener('touchstart', handleTouchStart, { passive: false });
        piece.addEventListener('touchmove', handleTouchMove, { passive: false });
        piece.addEventListener('touchend', handleTouchEnd, { passive: false });

        tray.appendChild(piece);
    });
}

let touchOffsetX, touchOffsetY;
let currentHoveredSlot = null;

function handleTouchStart(e) {
    if (isSolved) return;
    e.preventDefault();
    draggedPiece = this;
    const touch = e.touches[0];
    const rect = draggedPiece.getBoundingClientRect();
    touchOffsetX = touch.clientX - rect.left;
    touchOffsetY = touch.clientY - rect.top;

    draggedPiece.classList.add('dragging');
    draggedPiece.style.position = 'fixed';
    draggedPiece.style.zIndex = '1000';
    moveAt(touch.clientX, touch.clientY);
}

function handleTouchMove(e) {
    if (!draggedPiece) return;
    e.preventDefault();
    const touch = e.touches[0];
    moveAt(touch.clientX, touch.clientY);

    // Find if hovering over a slot
    const elements = document.elementsFromPoint(touch.clientX, touch.clientY);
    const slot = elements.find(el => el.classList.contains('puzzle-slot'));

    if (slot) {
        if (currentHoveredSlot) currentHoveredSlot.style.background = 'rgba(255, 255, 255, 0.05)';
        currentHoveredSlot = slot;
        currentHoveredSlot.style.background = 'rgba(124, 252, 0, 0.2)';
    } else {
        if (currentHoveredSlot) currentHoveredSlot.style.background = 'rgba(255, 255, 255, 0.05)';
        currentHoveredSlot = null;
    }
}

function handleTouchEnd(e) {
    if (!draggedPiece) return;
    e.preventDefault();

    draggedPiece.classList.remove('dragging');
    draggedPiece.style.position = '';
    draggedPiece.style.zIndex = '';
    draggedPiece.style.left = '';
    draggedPiece.style.top = '';

    if (currentHoveredSlot) {
        currentHoveredSlot.style.background = 'rgba(255, 255, 255, 0.05)';
        handleDropOnSlot(currentHoveredSlot);
    } else {
        // Return to tray or previous position
        if (!draggedPiece.parentElement.classList.contains('puzzle-slot')) {
            document.getElementById('puzzle-tray').appendChild(draggedPiece);
        }
    }

    draggedPiece = null;
    currentHoveredSlot = null;
}

function moveAt(pageX, pageY) {
    draggedPiece.style.left = pageX - touchOffsetX + 'px';
    draggedPiece.style.top = pageY - touchOffsetY + 'px';
}

function handleDropOnSlot(slot) {
    const existingPiece = slot.querySelector('.puzzle-tile');
    const draggedParent = draggedPiece.parentElement;
    const isDraggedFromSlot = draggedParent.classList.contains('puzzle-slot');

    if (existingPiece && existingPiece !== draggedPiece) {
        if (isDraggedFromSlot) {
            draggedParent.appendChild(existingPiece);
            existingPiece.dataset.placed = "true";
            updatePieceState(existingPiece, draggedParent);
        } else {
            document.getElementById('puzzle-tray').appendChild(existingPiece);
            existingPiece.dataset.placed = "false";
            existingPiece.removeAttribute('data-is-correct');
            existingPiece.draggable = true;
            existingPiece.style.cursor = "grab";
        }
    }

    slot.appendChild(draggedPiece);
    draggedPiece.dataset.placed = "true";
    draggedPiece.style.margin = '0';
    updatePieceState(draggedPiece, slot);
    checkWin();
}

function updatePieceState(piece, slot) {
    if (piece.dataset.correctIndex === slot.dataset.index) {
        piece.dataset.isCorrect = "true";
        piece.draggable = false;
        piece.style.cursor = "default";
        if (typeof soundManager !== 'undefined') soundManager.playCorrect();
    } else {
        piece.dataset.isCorrect = "false";
        piece.draggable = true;
        piece.style.cursor = "grab";
    }
}

function handleDrop(e) {
    if (isSolved) return;
    e.preventDefault();
    handleDropOnSlot(this);
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function checkWin() {
    const slots = document.querySelectorAll('.puzzle-slot');
    let winCount = 0;

    slots.forEach(slot => {
        const piece = slot.querySelector('.puzzle-tile');
        if (piece && piece.dataset.correctIndex === slot.dataset.index) {
            winCount++;
        }
    });

    if (winCount === TILE_COUNT) {
        isSolved = true;
        // Lock all pieces
        document.querySelectorAll('.puzzle-tile').forEach(p => p.draggable = false);

        // Play win sound
        if (window.soundManager) window.soundManager.playWin();

        // Record win + check achievements
        if (typeof userManager !== 'undefined') {
            userManager.recordWin('lori');
            const user = userManager.currentUser || userManager.loadUser();
            if (user && window.AchievementManager) {
                AchievementManager.checkAndAward(user.id, user.wins);
            }
        }

        setTimeout(showVictory, 500);
    }
}

function showVictory() {
    document.getElementById('victory-modal').classList.add('active');
}

function showInfo() {
    document.title = "Լոռի Բերդ - Տեղեկություն";
    document.getElementById('game-wrapper').style.display = 'none';
    document.getElementById('lori-info').style.display = 'block';
    localStorage.setItem('lori_solved', 'true');
}

function toggleHint() {
    const hint = document.getElementById('board-hint');
    const btn = document.getElementById('hint-btn');
    if (hint.style.display === 'none') {
        hint.style.display = 'block';
        btn.textContent = '👁️ Թաքցնել հուշումը';
    } else {
        hint.style.display = 'none';
        btn.textContent = '👁️ Ցույց տալ հուշումը';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initGame();
    document.getElementById('shuffle-btn')?.addEventListener('click', () => {
        localStorage.removeItem('lori_solved');
        const url = new URL(window.location);
        url.searchParams.set('replay', 'true');
        window.history.pushState({}, '', url);
        initGame();
    });
    document.getElementById('hint-btn')?.addEventListener('click', toggleHint);
    document.getElementById('next-page-btn')?.addEventListener('click', () => {
        document.getElementById('victory-modal').classList.remove('active');
        showInfo();
    });
    document.getElementById('play-again-btn')?.addEventListener('click', () => {
        localStorage.removeItem('lori_solved');
        window.location.href = 'lori-game.html?replay=true';
    });
});
