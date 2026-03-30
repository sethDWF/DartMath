/**
 * App orchestration - wires DOM to Game and Dartboard.
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize dartboard
    const boardContainer = document.getElementById('dartboard-container');
    Dartboard.createDartboard(boardContainer);

    // DOM elements
    const screens = {
        start: document.getElementById('start-screen'),
        mode: document.getElementById('mode-screen'),
        game: document.getElementById('game-screen'),
        gameover: document.getElementById('gameover-screen'),
    };

    const els = {
        newGameBtn: document.getElementById('new-game-btn'),
        modeButtons: document.querySelectorAll('.mode-btn'),
        gameMode: document.getElementById('game-mode'),
        currentScore: document.getElementById('current-score'),
        throwDisplay: document.getElementById('throw-display'),
        throwTotal: document.getElementById('throw-total'),
        answerSection: document.getElementById('answer-section'),
        answerInput: document.getElementById('answer-input'),
        submitBtn: document.getElementById('submit-btn'),
        resultSection: document.getElementById('result-section'),
        resultMessage: document.getElementById('result-message'),
        correctAnswer: document.getElementById('correct-answer'),
        nextRoundBtn: document.getElementById('next-round-btn'),
        roundsList: document.getElementById('rounds-list'),
        roundNumber: document.getElementById('round-number'),
        correctCount: document.getElementById('correct-count'),
        totalCount: document.getElementById('total-count'),
        finalStats: document.getElementById('final-stats'),
        playAgainBtn: document.getElementById('play-again-btn'),
        difficultySlider: document.getElementById('difficulty-slider'),
        difficultyLabel: document.getElementById('difficulty-label'),
    };

    // Difficulty slider: maps slider value (0-9) to a score range
    // Each step = a "tens" band: 0→10s-20s, 1→20s-30s, ... 9→100+
    const DIFFICULTY_RANGES = [
        { min: 10, max: 29, label: '10s-20s' },
        { min: 15, max: 39, label: '20s-30s' },
        { min: 20, max: 49, label: '30s-40s' },
        { min: 25, max: 59, label: '30s-50s' },
        { min: 30, max: 69, label: '40s-60s' },
        { min: 40, max: 79, label: '50s-70s' },
        { min: 50, max: 89, label: '60s-80s' },
        { min: 55, max: 99, label: '70s-90s' },
        { min: 60, max: 110, label: '80s-100s' },
        { min: 70, max: 130, label: '90s-120s' },
    ];

    function getDifficultyRange() {
        const idx = parseInt(els.difficultySlider.value);
        return DIFFICULTY_RANGES[idx];
    }

    function updateDifficultyLabel() {
        const range = getDifficultyRange();
        els.difficultyLabel.textContent = range.label;
    }

    els.difficultySlider.addEventListener('input', updateDifficultyLabel);
    updateDifficultyLabel();

    // Show only the given screen
    function showScreen(name) {
        for (const [key, el] of Object.entries(screens)) {
            el.classList.toggle('hidden', key !== name);
        }
    }

    // State change handler
    Game.setCallback(async (state) => {
        const { STATES } = Game;

        switch (state.status) {
            case STATES.IDLE:
                showScreen('start');
                Dartboard.clearDarts();
                els.roundsList.innerHTML = '';
                break;

            case STATES.CHOOSE_MODE:
                showScreen('mode');
                break;

            case STATES.THROWING:
                showScreen('game');
                els.answerSection.classList.add('hidden');
                els.resultSection.classList.add('hidden');
                els.gameMode.textContent = state.startingScore;
                els.currentScore.textContent = state.currentScore;
                updateStats(state);

                // Show throw display with dart scores reset
                els.throwDisplay.classList.remove('hidden');
                els.throwTotal.textContent = '...';
                for (let di = 0; di < 3; di++) {
                    const scoreEl = document.getElementById(`dart-score-${di}`);
                    scoreEl.textContent = '?';
                    scoreEl.classList.remove('revealed');
                }

                // Generate and animate throw with per-dart callback
                const range = getDifficultyRange();
                const throwData = Dartboard.generateThrow(state.currentScore, range.min, range.max);
                Game.setThrow(throwData);

                await Dartboard.animateDarts(throwData.darts, (dartIndex, dart) => {
                    const scoreEl = document.getElementById(`dart-score-${dartIndex}`);
                    scoreEl.textContent = Dartboard.formatDartScore(dart);
                    scoreEl.classList.add('revealed');
                });

                // Show total after all darts have landed
                els.throwTotal.textContent = throwData.total;
                Game.throwComplete();
                break;

            case STATES.AWAITING_ANSWER:
                els.throwDisplay.classList.remove('hidden');
                els.throwTotal.textContent = state.currentThrow.total;
                els.answerSection.classList.remove('hidden');
                els.resultSection.classList.add('hidden');
                els.answerInput.value = '';
                els.answerInput.focus();
                updateStats(state);
                break;

            case STATES.SHOWING_RESULT: {
                els.answerSection.classList.add('hidden');
                els.resultSection.classList.remove('hidden');
                const lastRound = state.history[state.history.length - 1];

                if (lastRound.correct) {
                    els.resultMessage.textContent = 'Correct!';
                    els.resultMessage.className = 'result-message correct';
                    els.correctAnswer.textContent = '';
                } else {
                    els.resultMessage.textContent = 'Wrong!';
                    els.resultMessage.className = 'result-message incorrect';
                    els.correctAnswer.textContent = `Answer was ${lastRound.expectedAnswer}`;
                }

                els.currentScore.textContent = state.currentScore;
                updateStats(state);
                addRoundEntry(lastRound);

                // Change button text if game will be over
                els.nextRoundBtn.textContent = state.currentScore <= 0 ? 'See Results' : 'Next Round';
                break;
            }

            case STATES.GAME_OVER:
                showScreen('gameover');
                const pct = state.stats.total > 0
                    ? Math.round((state.stats.correct / state.stats.total) * 100)
                    : 0;
                els.finalStats.textContent =
                    `${state.stats.correct} / ${state.stats.total} correct (${pct}%) over ${state.round} rounds`;
                break;
        }
    });

    function updateStats(state) {
        els.roundNumber.textContent = state.round;
        els.correctCount.textContent = state.stats.correct;
        els.totalCount.textContent = state.stats.total;
    }

    function addRoundEntry(entry) {
        const div = document.createElement('div');
        div.className = `round-entry ${entry.correct ? 'right' : 'wrong'}`;
        div.innerHTML = `
            <span>R${entry.round}: ${entry.previousScore} - ${entry.throwTotal}</span>
            <span>= ${entry.expectedAnswer} ${entry.correct ? '' : '(you: ' + entry.userAnswer + ')'}</span>
        `;
        els.roundsList.prepend(div);
    }

    // Event listeners
    els.newGameBtn.addEventListener('click', () => Game.startNewGame());

    els.modeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = parseInt(btn.dataset.mode);
            els.roundsList.innerHTML = '';
            Dartboard.clearDarts();
            Game.selectMode(mode);
        });
    });

    els.submitBtn.addEventListener('click', submitAnswer);

    els.answerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitAnswer();
    });

    els.nextRoundBtn.addEventListener('click', () => Game.nextRound());

    els.playAgainBtn.addEventListener('click', () => Game.reset());

    function submitAnswer() {
        const val = els.answerInput.value.trim();
        if (val === '') return;
        const num = parseInt(val, 10);
        if (isNaN(num)) return;
        Game.submitAnswer(num);
    }
});
