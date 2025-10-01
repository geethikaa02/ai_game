class HauntQuest {
    constructor() {
        this.player = { id: null, name: '', diamonds: 25, riddleHintProgress: {} };
        this.currentScreen = 'welcome';
        this.gameData = null;
        this.selectedCells = [];
        this.foundWords = [];
        
        // --- THIS IS THE FIX ---
        // Instead of a full URL, we use a relative path.
        // The browser will automatically know to send the request to the same server
        // that it loaded the page from (e.g., http://127.0.0.1:5000).
        this.apiUrl = '/api'; // OLD VALUE was 'http://localhost:5000/api'

        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        document.getElementById('begin-btn').addEventListener('click', () => this.startGame());
        document.querySelectorAll('.difficulty-card').forEach(card => {
            card.addEventListener('click', (e) => this.selectDifficulty(e.target.closest('.difficulty-card').dataset.difficulty));
        });
        document.getElementById('oracle-btn').addEventListener('click', () => this.openOracle());
        document.getElementById('close-oracle').addEventListener('click', () => this.closeOracle());
        document.getElementById('ask-oracle').addEventListener('click', () => this.askOracle());
        document.getElementById('play-again-btn').addEventListener('click', () => this.restart());
        document.getElementById('return-portal-btn').addEventListener('click', () => this.returnToPortal());
    }

    async startGame() {
        const name = document.getElementById('player-name').value.trim();
        if (!name) {
            alert('Please enter your name!');
            return;
        }
        
        try {
            // Now this will correctly request `/api/player` from the current server
            const response = await fetch(`${this.apiUrl}/player`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: name })
            });

            // This line is important to catch server-side errors (like 404 or 500)
            if (!response.ok) {
                throw new Error(`Server responded with status: ${response.status}`);
            }

            const data = await response.json();
            
            this.player = {
                id: data.playerId,
                name: data.username,
                diamonds: data.diamonds,
                riddleHintProgress: data.riddleHintProgress || {}
            };
            
            this.showScreen('difficulty');
        } catch (error) {
            console.error('Error in startGame():', error); // Log the actual error to the console
            alert('Error connecting to server. Please ensure the backend is running and try again.');
        }
    }

    async selectDifficulty(difficulty) {
        try {
            const response = await fetch(`${this.apiUrl}/game/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ difficulty })
            });
            if (!response.ok) throw new Error(`Server error: ${response.status}`);
            const data = await response.json();
            
            this.gameData = {
                difficulty,
                gridSize: data.gridSize,
                riddles: data.riddles,
                grid: data.grid,
                placedPositions: data.placedPositions 
            };
            
            this.showScreen('game');
            this.renderGame();
        } catch (error) {
            console.error('Error in selectDifficulty():', error);
            alert('Error starting game. Please try again.');
        }
    }

    renderGame() {
        document.getElementById('player-display').textContent = this.player.name;
        document.getElementById('diamond-count').textContent = this.player.diamonds;
        
        const riddlesList = document.getElementById('riddles-list');
        riddlesList.innerHTML = this.gameData.riddles.map((r) => 
            `<div class="riddle-item ${this.foundWords.includes(r.answer) ? 'solved' : ''}" data-answer="${r.answer}">
                ${r.riddle}
            </div>`
        ).join('');
        
        const wordGrid = document.getElementById('word-grid');
        wordGrid.style.gridTemplateColumns = `repeat(${this.gameData.gridSize}, 1fr)`;
        wordGrid.innerHTML = this.gameData.grid.flat().map((letter, i) => 
            `<div class="grid-cell" data-index="${i}">${letter}</div>`
        ).join('');
        
        this.foundWords.forEach(foundWord => {
            const positions = this.gameData.placedPositions[foundWord];
            if (positions) {
                positions.forEach(([r, c]) => {
                    const index = r * this.gameData.gridSize + c;
                    document.querySelector(`[data-index="${index}"]`).classList.add('found');
                });
            }
        });

        this.addGridListeners();
    }

    addGridListeners() {
        const cells = document.querySelectorAll('.grid-cell');
        let isSelecting = false;
        
        const startSelection = (e) => {
            isSelecting = true;
            this.selectedCells = [parseInt(e.target.dataset.index)];
            this.updateSelection();
        };

        const continueSelection = (e) => {
            if (isSelecting) {
                const index = parseInt(e.target.dataset.index);
                if (!this.selectedCells.includes(index)) {
                    this.selectedCells.push(index);
                    this.updateSelection();
                }
            }
        };

        const endSelection = () => {
            if (isSelecting) {
                this.checkSelection();
                isSelecting = false;
            }
        };

        cells.forEach(cell => {
            cell.addEventListener('mousedown', startSelection);
            cell.addEventListener('mouseenter', continueSelection);
        });
        
        document.addEventListener('mouseup', endSelection);
    }

    updateSelection() {
        document.querySelectorAll('.grid-cell').forEach((cell, i) => {
            cell.classList.toggle('selected', this.selectedCells.includes(i));
        });
    }

    checkSelection() {
        if (this.selectedCells.length === 0) return;

        const selectedCoords = this.selectedCells.map(i => ({
            r: Math.floor(i / this.gameData.gridSize),
            c: i % this.gameData.gridSize
        }));
        
        let foundMatch = false;
        let matchedWord = null;

        for (const riddle of this.gameData.riddles) {
            const answer = riddle.answer;
            if (this.foundWords.includes(answer)) continue;

            const placedPositions = this.gameData.placedPositions[answer];
            if (!placedPositions) continue;

            const placedCoords = placedPositions.map(([r, c]) => ({r, c}));

            const isDirectMatch = selectedCoords.length === placedCoords.length && 
                                  selectedCoords.every((sCoord, idx) => sCoord.r === placedCoords[idx].r && sCoord.c === placedCoords[idx].c);

            const isReverseMatch = selectedCoords.length === placedCoords.length && 
                                   selectedCoords.every((sCoord, idx) => {
                                       const reversedIdx = placedCoords.length - 1 - idx;
                                       return sCoord.r === placedCoords[reversedIdx].r && sCoord.c === placedCoords[reversedIdx].c;
                                   });
            
            if (isDirectMatch || isReverseMatch) {
                foundMatch = true;
                matchedWord = answer;
                break;
            }
        }
        
        if (foundMatch) {
            this.foundWords.push(matchedWord);
            const positions = this.gameData.placedPositions[matchedWord];
            
            // Add sparkle animation to found word
            positions.forEach(([r, c]) => {
                const index = r * this.gameData.gridSize + c;
                const cell = document.querySelector(`[data-index="${index}"]`);
                cell.classList.add('found');
                cell.style.animation = 'sparkle 1s ease-out';
            });
            
            this.player.diamonds += 5;
            this.showMessage(`🌟 MYSTICAL WORD REVEALED: ${matchedWord}! +5 💎`);
            this.createParticleEffect();
            this.renderGame();
            
            if (this.foundWords.length === this.gameData.riddles.length) {
                this.showMessage('🎆 THE ANCIENT PROPHECY IS FULFILLED! ALL MYSTERIES REVEALED! 🎆');
                this.createVictoryEffect();
                setTimeout(() => this.completeGame(), 3000);
            }
        }
        
        this.selectedCells = [];
        this.updateSelection();
    }

    openOracle() {
        if (this.player.diamonds < 5) {
            this.showMessage('Not enough Arcane Diamonds! You need 💎 5 to consult the Oracle.');
            return;
        }
        
        const riddleSelect = document.getElementById('riddle-select');
        riddleSelect.innerHTML = '<option value="">Select a riddle for guidance...</option>';
        
        this.gameData.riddles.forEach((riddle, index) => {
            if (!this.foundWords.includes(riddle.answer)) {
                riddleSelect.innerHTML += `<option value="${index}">${riddle.riddle.substring(0, 50)}...</option>`;
            }
        });
        
        document.getElementById('oracle-modal').classList.remove('hidden');
    }

    closeOracle() {
        document.getElementById('oracle-modal').classList.add('hidden');
    }

    async askOracle() {
        const riddleIndex = document.getElementById('riddle-select').value;
        if (riddleIndex === "") {
            this.showMessage('Please select a riddle first!');
            return;
        }
        
        const selectedRiddle = this.gameData.riddles[parseInt(riddleIndex)];
        
        const status = document.getElementById('oracle-status');
        status.classList.add('active');
        status.textContent = 'Consulting the spectral realm...';
        
        try {
            const response = await fetch(`${this.apiUrl}/hint`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    playerId: this.player.id, 
                    riddle: selectedRiddle.riddle,
                    answer: selectedRiddle.answer
                })
            });
            
            if (response.status === 403) {
                this.showMessage('Not enough Arcane Diamonds!');
                status.classList.remove('active');
                return;
            }
            if (!response.ok) throw new Error(`Server error: ${response.status}`);
            
            const data = await response.json();
            this.player.diamonds = data.newDiamondBalance;
            this.player.riddleHintProgress = data.updatedRiddleHintProgress; 

            document.getElementById('diamond-count').textContent = this.player.diamonds;
            
            setTimeout(() => {
                status.classList.remove('active');
                const chat = document.getElementById('oracle-chat');
                chat.innerHTML += `<div style="margin-bottom: 1rem; padding: 0.5rem; background: rgba(139, 92, 246, 0.1); border-radius: 5px;"><strong>🔮 Your Question:</strong> ${selectedRiddle.riddle}</div>`;
                chat.innerHTML += `<div style="margin-bottom: 1rem; padding: 0.5rem; background: rgba(16, 185, 129, 0.1); border-radius: 5px; color: #10b981;"><strong>✨ Oracle's Wisdom:</strong> ${data.hint}</div>`;
                
                document.getElementById('riddle-select').value = ''; 
                chat.scrollTop = chat.scrollHeight; 
            }, 1500);
            
        } catch (error) {
            console.error('Error asking Oracle:', error);
            status.classList.remove('active');
            this.showMessage('The Oracle is silent... Please try again.');
        }
    }

    async completeGame() {
        try {
            const response = await fetch(`${this.apiUrl}/complete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ playerId: this.player.id })
            });
            if (!response.ok) throw new Error(`Server error: ${response.status}`);
            const data = await response.json();
            
            this.player.diamonds = data.newDiamondBalance;
            this.player.riddleHintProgress = {};
            this.showScreen('victory');
        } catch (error) {
            console.error('Error completing game:', error);
            this.showScreen('victory');
        }
    }

    showScreen(screenName) {
        document.querySelectorAll('.screen').forEach(screen => screen.classList.add('hidden'));
        document.getElementById(`${screenName}-screen`).classList.remove('hidden');
        this.currentScreen = screenName;
    }

    restart() {
        this.foundWords = [];
        this.selectedCells = [];
        this.gameData = null;
        this.player.riddleHintProgress = {};
        this.showScreen('difficulty');
    }
    
    returnToPortal() {
        this.foundWords = [];
        this.selectedCells = [];
        this.gameData = null;
        this.showScreen('welcome');
        document.getElementById('player-name').value = '';
        this.player = { id: null, name: '', diamonds: 25, riddleHintProgress: {} };
    }
    
    showMessage(message) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(45deg, #8b5cf6, #a855f7);
            color: white;
            padding: 1rem 2rem;
            border-radius: 10px;
            box-shadow: 0 0 30px rgba(139, 92, 246, 0.6);
            z-index: 10000;
            animation: mysticalPulse 0.5s ease-out;
            font-size: 1rem;
            max-width: 320px;
            text-align: center;
            border: 2px solid rgba(255, 255, 255, 0.3);
        `;
        notification.innerHTML = `✨ ${message} ✨`;
        document.body.appendChild(notification);
        
        // Add mystical sound effect
        this.playSound('success');
        
        setTimeout(() => {
            notification.style.animation = 'fadeOut 0.5s ease-in forwards';
            setTimeout(() => notification.remove(), 500);
        }, 3000);
    }

    playSound(type) {
        const audio = new Audio();
        if (type === 'success') {
            // Create a magical chime sound
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.3);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        }
    }

    createParticleEffect() {
        for (let i = 0; i < 20; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: fixed;
                width: 6px;
                height: 6px;
                background: radial-gradient(circle, #ffd700, #ff6b6b);
                border-radius: 50%;
                pointer-events: none;
                z-index: 9999;
                left: ${Math.random() * window.innerWidth}px;
                top: ${Math.random() * window.innerHeight}px;
                animation: float ${2 + Math.random() * 3}s ease-out forwards;
            `;
            document.body.appendChild(particle);
            setTimeout(() => particle.remove(), 5000);
        }
    }

    addMysticalBackground() {
        const canvas = document.createElement('canvas');
        canvas.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: -1;
            opacity: 0.3;
        `;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        document.body.appendChild(canvas);
        
        const ctx = canvas.getContext('2d');
        const stars = [];
        
        for (let i = 0; i < 100; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2,
                speed: Math.random() * 0.5
            });
        }
        
        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#8b5cf6';
            
            stars.forEach(star => {
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                ctx.fill();
                
                star.y += star.speed;
                if (star.y > canvas.height) star.y = 0;
            });
            
            requestAnimationFrame(animate);
        }
        animate();
    }

    createVictoryEffect() {
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const firework = document.createElement('div');
                firework.style.cssText = `
                    position: fixed;
                    width: 4px;
                    height: 4px;
                    background: ${['#ffd700', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4'][Math.floor(Math.random() * 5)]};
                    border-radius: 50%;
                    pointer-events: none;
                    z-index: 9999;
                    left: ${window.innerWidth / 2}px;
                    top: ${window.innerHeight / 2}px;
                    animation: explode ${1 + Math.random()}s ease-out forwards;
                    transform: rotate(${Math.random() * 360}deg);
                `;
                document.body.appendChild(firework);
                setTimeout(() => firework.remove(), 2000);
            }, i * 50);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const game = new HauntQuest();
    game.addMysticalBackground();
});