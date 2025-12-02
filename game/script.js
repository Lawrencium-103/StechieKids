document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element Selection ---
    const gameBoardElement = document.getElementById('game-board');
    const messageArea = document.getElementById('message-area');
    const startResetButton = document.getElementById('start-reset-button');
    const timerElement = document.getElementById('timer');
    const movesElement = document.getElementById('moves');
    const gemsLeftElement = document.getElementById('gems-left');

    const resultsScreen = document.getElementById('results-screen');
    const finalTimeElement = document.getElementById('final-time');
    const finalMovesElement = document.getElementById('final-moves');
    const speedRatingElement = document.getElementById('speed-rating');
    const performanceMeterFill = document.getElementById('performance-meter-fill');
    const performanceScoreText = document.getElementById('performance-score-text');
    const resultsMessageElement = document.getElementById('results-message');
    const playAgainButton = document.getElementById('play-again-button');
    const gameElementsContainer = document.getElementById('game-elements');

    const btnUp = document.getElementById('btn-up');
    const btnLeft = document.getElementById('btn-left');
    const btnDown = document.getElementById('btn-down');
    const btnRight = document.getElementById('btn-right');

    // Sound Effects Audio Elements
    const sfxMove = document.getElementById('sfx-move');
    const sfxCollect = document.getElementById('sfx-collect');
    const sfxWin = document.getElementById('sfx-win');
    const sfxBump = document.getElementById('sfx-bump');

    // SoundCloud Widget
    let scWidget = null;
    const iframeElement = document.getElementById('soundcloud-widget');
    if (iframeElement) {
        try {
            scWidget = SC.Widget(iframeElement);
            scWidget.bind(SC.Widget.Events.READY, function() {
                console.log('SoundCloud Widget is ready.');
            });
        } catch (e) {
            console.error("Error initializing SoundCloud Widget:", e);
            scWidget = null;
        }
    } else {
        console.warn("SoundCloud iframe element not found.");
    }

    // --- Game Configuration & State ---
    const COLS = 10;
    const ROWS = 10;
    const WALL_DENSITY = 0.25; // Controls how many walls appear. 0.25 = 25% chance
    let cellSize = 0;

    let boardModelCharacters = [];
    let player = { x: 0, y: 0, element: null };
    let gems = [];
    let totalGemsToCollect = 0;
    let collectedGemsCount = 0;
    let movesCount = 0;
    let gameTimerInterval = null;
    let secondsElapsed = 0;
    let gameActive = false;

    const gemData = {
        A: { class: 'communication', name: 'Art of Communication Gem', message: "AOC Gem! Communication is key!" },
        S: { class: 'problem-solving', name: 'Problem Solving Gem', message: "PSP Gem! Thinking sharp!" },
        M: { class: 'computer-mastery', name: 'Computer Mastery Gem', message: "PCM Gem! Tech savvy!" },
        C: { class: 'coding', name: 'Coding Gem', message: "Coding Gem! Building blocks of future!" },
        V: { class: 'vr-edtech', name: 'VR/EdTech Gem', message: "VRE Gem! New realities explored!" }
    };
    const gemTypeChars = Object.keys(gemData);

    // This static layout is no longer used, but kept for reference if needed.
    // const initialLayout = [ ... ];

    /**
     * **NEW FUNCTION**
     * Generates a new, random, playable board layout.
     * @returns {Array<Array<any>>} A 2D array representing the new game board.
     */
    function generateDynamicLayout() {
        // 1. Create an empty grid (all floor tiles)
        let newBoard = Array(ROWS).fill().map(() => Array(COLS).fill(0));

        // 2. Place random walls based on density
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (Math.random() < WALL_DENSITY) {
                    newBoard[r][c] = 1; // 1 represents a wall
                }
            }
        }
        
        // 3. Find all empty (non-wall) cells available for player and gems
        let emptyCells = [];
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (newBoard[r][c] === 0) {
                    emptyCells.push({ x: c, y: r });
                }
            }
        }

        // Failsafe: If maze is too dense, regenerate it to ensure playability
        if (emptyCells.length < gemTypeChars.length + 1) {
            console.warn("Maze was too dense, regenerating...");
            return generateDynamicLayout();
        }

        // 4. Shuffle the empty cells to randomize placement
        for (let i = emptyCells.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [emptyCells[i], emptyCells[j]] = [emptyCells[j], emptyCells[i]]; // Swap elements
        }
        
        // 5. Place the Player ('P') in the first available random empty cell
        const playerPos = emptyCells.pop();
        newBoard[playerPos.y][playerPos.x] = 'P';

        // 6. Place the Gems in the next available random empty cells
        gemTypeChars.forEach(gemChar => {
            if (emptyCells.length > 0) {
                const gemPos = emptyCells.pop();
                newBoard[gemPos.y][gemPos.x] = gemChar;
            }
        });
        
        return newBoard;
    }


    function playSound(soundElement) {
        if (soundElement && soundElement.src) {
            soundElement.currentTime = 0;
            soundElement.play().catch(error => {
                if (error.name !== "NotAllowedError") {
                    console.warn("SFX play failed:", error);
                }
            });
        }
    }

    function calculateCellSizeAndDrawBoard() {
        if (!gameBoardElement) return;
        gameBoardElement.innerHTML = '';
        
        const boardRect = gameBoardElement.getBoundingClientRect();
        let boardWidthEffective = boardRect.width;

        if (boardWidthEffective === 0) {
            const containerWidth = gameBoardElement.parentElement.clientWidth || 320;
            const availableHeight = window.innerHeight * 0.5;
            boardWidthEffective = Math.min(containerWidth, availableHeight);
        }
        cellSize = boardWidthEffective / COLS;
        
        gameBoardElement.style.height = `${cellSize * ROWS}px`;
        gameBoardElement.style.width = `${cellSize * COLS}px`;

        // *** THE KEY CHANGE IS HERE ***
        // Instead of using a static layout, we generate a new one every time.
        boardModelCharacters = generateDynamicLayout();
        
        gems = [];
        totalGemsToCollect = 0;

        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const layoutChar = boardModelCharacters[r][c];
                let tileElement = null;

                if (layoutChar === 1) {
                    tileElement = document.createElement('div');
                    tileElement.className = 'wall-tile';
                    tileElement.style.width = `${cellSize * 0.95}px`;
                    tileElement.style.height = `${cellSize * 0.95}px`;
                    const offset = (cellSize * (1 - 0.95)) / 2;
                    tileElement.style.left = `${c * cellSize + offset}px`;
                    tileElement.style.top = `${r * cellSize + offset}px`;
                } else if (layoutChar === 'P') {
                    player.x = c;
                    player.y = r;
                } else if (gemTypeChars.includes(String(layoutChar))) {
                    tileElement = document.createElement('div');
                    tileElement.className = `gem-tile ${gemData[layoutChar].class}`;
                    tileElement.dataset.gemType = layoutChar;
                    tileElement.style.width = `${cellSize * 0.65}px`;
                    tileElement.style.height = `${cellSize * 0.65}px`;
                    const offset = (cellSize * (1 - 0.65)) / 2;
                    tileElement.style.left = `${c * cellSize + offset}px`;
                    tileElement.style.top = `${r * cellSize + offset}px`;
                    gems.push({ x: c, y: r, type: layoutChar, element: tileElement, collected: false });
                    totalGemsToCollect++;
                }

                if (tileElement) {
                    gameBoardElement.appendChild(tileElement);
                }
            }
        }

        if (player.element) player.element.remove();
        player.element = document.createElement('div');
        player.element.className = 'player-tile';
        player.element.style.width = `${cellSize * 0.7}px`;
        player.element.style.height = `${cellSize * 0.7}px`;
        gameBoardElement.appendChild(player.element);
        positionPlayerElement();
    }
    
    function positionPlayerElement() {
        if (player.element && cellSize > 0) {
            const playerSize = cellSize * 0.7;
            const offset = (cellSize - playerSize) / 2;
            player.element.style.transform = `translate(${player.x * cellSize + offset}px, ${player.y * cellSize + offset}px)`;
        }
    }

    function startGame() {
        gameActive = true;
        collectedGemsCount = 0;
        movesCount = 0;
        secondsElapsed = 0;
        if (gameTimerInterval) clearInterval(gameTimerInterval);

        resultsScreen.classList.add('hide');
        gameElementsContainer.classList.remove('hide');
        messageArea.classList.remove('win');
        startResetButton.textContent = "Reset Game";
        
        calculateCellSizeAndDrawBoard(); 

        messageArea.textContent = "Navigate the maze and collect all gems!";
        timerElement.textContent = "0s";
        movesElement.textContent = "0";
        gemsLeftElement.textContent = totalGemsToCollect;

        if (scWidget) {
            scWidget.play();
        }

        gameTimerInterval = setInterval(() => {
            if (!gameActive) return;
            secondsElapsed++;
            timerElement.textContent = `${secondsElapsed}s`;
        }, 1000);
    }

    function movePlayer(dx, dy) {
        if (!gameActive) return;

        const newX = player.x + dx;
        const newY = player.y + dy;

        if (newX >= 0 && newX < COLS && newY >= 0 && newY < ROWS) {
            if (boardModelCharacters[newY][newX] !== 1) { 
                player.x = newX;
                player.y = newY;
                positionPlayerElement();
                movesCount++;
                movesElement.textContent = movesCount;
                playSound(sfxMove); 

                const foundGem = gems.find(g => g.x === player.x && g.y === player.y && !g.collected);
                if (foundGem) {
                    gemCollected(foundGem);
                } else {
                    if (collectedGemsCount < totalGemsToCollect) {
                        messageArea.textContent = "Keep exploring!";
                    }
                }
            } else {
                playSound(sfxBump); 
            }
        }
    }

    function gemCollected(gem) {
        gem.collected = true;
        gem.element.classList.add('collected');
        playSound(sfxCollect); 
        
        collectedGemsCount++;
        gemsLeftElement.textContent = totalGemsToCollect - collectedGemsCount;
        messageArea.textContent = gemData[gem.type].message;
        boardModelCharacters[gem.y][gem.x] = 0; 

        if (collectedGemsCount === totalGemsToCollect) {
            endGame();
        }
    }

    function endGame() {
        gameActive = false;
        clearInterval(gameTimerInterval);
        messageArea.textContent = "All gems collected! Path cleared!";
        messageArea.classList.add('win');

        if (scWidget) scWidget.pause();
        playSound(sfxWin);

        finalTimeElement.textContent = `${secondsElapsed}s`;
        finalMovesElement.textContent = movesCount;

        const baseTimeScore = Math.max(0, 120 - secondsElapsed);
        const idealMoves = totalGemsToCollect + Math.round((ROWS + COLS) / 2.5) ; 
        const movePenalty = Math.max(0, movesCount - idealMoves);
        const baseMoveScore = Math.max(0, 100 - (movePenalty * 3)); 
        
        let performanceScore = Math.round((baseTimeScore * 0.5 + baseMoveScore * 0.5));
        performanceScore = Math.max(10, Math.min(100, performanceScore));

        performanceMeterFill.style.width = `${performanceScore}%`;
        performanceScoreText.textContent = `Performance: ${performanceScore}%`;

        let rating = "";
        let ratingMessage = "";
        if (performanceScore >= 90) {
            rating = "Lightning Quick Pathfinder!";
            ratingMessage = "Incredible speed and strategy! Stechie Kids can channel this talent into amazing creations!";
        } else if (performanceScore >= 70) {
            rating = "Swift Explorer!";
            ratingMessage = "Excellent work! Imagine these skills sharpened at Stechie Kids!";
        } else if (performanceScore >= 50) {
            rating = "Steady Navigator!";
            ratingMessage = "Great job! Stechie Kids programs build skill and confidence with practice.";
        } else {
            rating = "Determined Learner!";
            ratingMessage = "You persevered! Stechie Kids helps build skills step-by-step.";
        }
        speedRatingElement.textContent = rating;
        resultsMessageElement.textContent = ratingMessage;

        gameElementsContainer.classList.add('hide');
        resultsScreen.classList.remove('hide');
    }

    // Event Listeners
    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            if (gameActive) movePlayer(
                e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0,
                e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
            );
        }
    });

    if (btnUp) btnUp.addEventListener('click', () => { if (gameActive) movePlayer(0, -1); });
    if (btnLeft) btnLeft.addEventListener('click', () => { if (gameActive) movePlayer(-1, 0); });
    if (btnDown) btnDown.addEventListener('click', () => { if (gameActive) movePlayer(0, 1); });
    if (btnRight) btnRight.addEventListener('click', () => { if (gameActive) movePlayer(1, 0); });
    
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (!gameElementsContainer.classList.contains('hide') || gameActive) {
                 calculateCellSizeAndDrawBoard();
            }
        }, 200);
    });

    startResetButton.addEventListener('click', startGame);
    playAgainButton.addEventListener('click', startGame);

    const gameRegForm = document.getElementById('game-registration-form');
    if (gameRegForm) {
        gameRegForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Thank you for your interest! (Demo submission)');
        });
    }

    // Initial state setup
    gameElementsContainer.classList.add('hide');
    resultsScreen.classList.add('hide');
    startResetButton.textContent = "Start Game";
    messageArea.textContent = "Get ready to find the Stechie Skill Gems!";
    if(gemsLeftElement && gemTypeChars) gemsLeftElement.textContent = gemTypeChars.length;
});