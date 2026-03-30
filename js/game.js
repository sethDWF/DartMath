/**
 * Game state machine for DartMath.
 */
const Game = (() => {
    const STATES = {
        IDLE: 'IDLE',
        CHOOSE_MODE: 'CHOOSE_MODE',
        THROWING: 'THROWING',
        AWAITING_ANSWER: 'AWAITING_ANSWER',
        SHOWING_RESULT: 'SHOWING_RESULT',
        GAME_OVER: 'GAME_OVER',
    };

    let state = {
        status: STATES.IDLE,
        startingScore: 0,
        currentScore: 0,
        round: 0,
        currentThrow: null,
        history: [],
        stats: { correct: 0, total: 0 },
    };

    let onStateChange = null;

    function getState() {
        return { ...state };
    }

    function setCallback(cb) {
        onStateChange = cb;
    }

    function notify() {
        if (onStateChange) onStateChange(getState());
    }

    function startNewGame() {
        state.status = STATES.CHOOSE_MODE;
        notify();
    }

    function selectMode(mode) {
        state.startingScore = mode;
        state.currentScore = mode;
        state.round = 0;
        state.history = [];
        state.stats = { correct: 0, total: 0 };
        state.status = STATES.THROWING;
        notify();
    }

    function setThrow(throwData) {
        state.currentThrow = throwData;
        state.round++;
    }

    function throwComplete() {
        state.status = STATES.AWAITING_ANSWER;
        notify();
    }

    function submitAnswer(userAnswer) {
        const expectedAnswer = state.currentScore - state.currentThrow.total;
        const isCorrect = userAnswer === expectedAnswer;

        state.stats.total++;
        if (isCorrect) state.stats.correct++;

        const roundEntry = {
            round: state.round,
            throwTotal: state.currentThrow.total,
            previousScore: state.currentScore,
            expectedAnswer,
            userAnswer,
            correct: isCorrect,
        };

        state.history.push(roundEntry);
        state.currentScore = expectedAnswer;
        state.status = STATES.SHOWING_RESULT;

        notify();
        return roundEntry;
    }

    function nextRound() {
        if (state.currentScore <= 0) {
            state.status = STATES.GAME_OVER;
            notify();
            return;
        }
        state.status = STATES.THROWING;
        notify();
    }

    function reset() {
        state = {
            status: STATES.IDLE,
            startingScore: 0,
            currentScore: 0,
            round: 0,
            currentThrow: null,
            history: [],
            stats: { correct: 0, total: 0 },
        };
        notify();
    }

    return { STATES, getState, setCallback, startNewGame, selectMode, setThrow, throwComplete, submitAnswer, nextRound, reset };
})();
