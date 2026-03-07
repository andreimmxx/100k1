const rounds = [
  {
    type: 'classic',
    multiplier: 1,
    question: 'Что люди чаще всего берут с собой в отпуск?',
    answers: [['одежда', 33], ['деньги', 27], ['документы', 16], ['телефон', 10], ['аптечка', 8], ['книга', 6]]
  },
  {
    type: 'classic',
    multiplier: 2,
    question: 'Что чаще всего стоит на кухонном столе?',
    answers: [['хлеб', 28], ['чашка', 22], ['тарелка', 18], ['соль', 14], ['фрукты', 10], ['чайник', 8]]
  },
  {
    type: 'classic',
    multiplier: 3,
    question: 'Почему человек может опоздать на работу?',
    answers: [['проспал', 35], ['пробки', 25], ['транспорт задержался', 16], ['плохая погода', 10], ['заболел', 8], ['сломался будильник', 6]]
  },
  {
    type: 'reverse',
    multiplier: 1,
    question: 'Назовите популярный домашний завтрак.',
    answers: [['каша', 35], ['яичница', 25], ['бутерброд', 16], ['блинчики', 10], ['творог', 8], ['йогурт', 6]]
  }
];

const bigGameQuestions = [
  { question: 'Что люди делают сразу после звонка будильника?', answers: [['выключают', 41], ['встают', 27], ['дремлют', 18], ['смотрят телефон', 9], ['пьют воду', 5]] },
  { question: 'Какой предмет чаще всего забывают дома?', answers: [['ключи', 39], ['телефон', 26], ['кошелек', 20], ['документы', 9], ['наушники', 6]] },
  { question: 'Что берут с собой в кино?', answers: [['попкорн', 36], ['напиток', 29], ['деньги', 17], ['друга', 10], ['плед', 8]] },
  { question: 'Что обычно стоит в прихожей?', answers: [['обувь', 34], ['вешалка', 26], ['зеркало', 18], ['зонт', 12], ['тумба', 10]] },
  { question: 'За что хвалят ученика?', answers: [['оценки', 42], ['поведение', 24], ['старание', 16], ['помощь другим', 10], ['победу в олимпиаде', 8]] }
];

const state = {
  roundIndex: 0,
  activeTeam: 'A',
  strikeCount: 0,
  roundPoints: 0,
  started: false,
  inSteal: false,
  controllingTeam: 'A',
  totals: { A: 0, B: 0 },
  roundScores: { A: 0, B: 0 },
  revealedIndices: new Set(),
  bigGame: { active: false, team: null, questionIndex: 0, score: 0 }
};

const els = {
  question: document.querySelector('#question-text'), answersList: document.querySelector('#answers-list'),
  teamARound: document.querySelector('#team-a-round'), teamATotal: document.querySelector('#team-a-total'),
  teamBRound: document.querySelector('#team-b-round'), teamBTotal: document.querySelector('#team-b-total'),
  roundNumber: document.querySelector('#round-number'), roundTotal: document.querySelector('#round-total'),
  multiplier: document.querySelector('#round-multiplier'), strikeCount: document.querySelector('#strike-count'),
  activeTeam: document.querySelector('#active-team'), answerInput: document.querySelector('#answer-input'),
  logList: document.querySelector('#log-list'), startBtn: document.querySelector('#start-btn'),
  submitBtn: document.querySelector('#submit-btn'), strikeBtn: document.querySelector('#strike-btn'),
  passBtn: document.querySelector('#pass-btn'), stealBtn: document.querySelector('#steal-btn'),
  nextRoundBtn: document.querySelector('#next-round-btn'), resetBtn: document.querySelector('#reset-btn'),
  bigGameWrap: document.querySelector('#big-game'), bigGameTeam: document.querySelector('#big-game-team'),
  bigGameQuestion: document.querySelector('#big-game-question'), bigGameInput: document.querySelector('#big-game-input'),
  bigGameScore: document.querySelector('#big-game-score'), bigGameStartBtn: document.querySelector('#big-game-start-btn'),
  bigGameSubmitBtn: document.querySelector('#big-game-submit-btn')
};

els.roundTotal.textContent = String(rounds.length);

const normalize = (t) => t.toLowerCase().trim().replace('ё', 'е').replace(/[.,!?;:]/g, '');
const currentRound = () => rounds[state.roundIndex];
const oppositeTeam = (t) => (t === 'A' ? 'B' : 'A');

function log(message, type = '') {
  const li = document.createElement('li');
  li.className = `log-entry ${type}`.trim();
  li.textContent = message;
  els.logList.prepend(li);
}

function isReverseRound() { return currentRound().type === 'reverse'; }

function pointsForAnswer(index) {
  const [_, base] = currentRound().answers[index];
  if (!isReverseRound()) return base * currentRound().multiplier;
  const reverseScale = [15, 30, 45, 60, 90, 120];
  const mirroredIndex = currentRound().answers.length - 1 - index;
  return reverseScale[mirroredIndex] || base;
}

function renderBoard() {
  const round = currentRound();
  const titlePrefix = isReverseRound() ? 'Игра наоборот: ' : '';
  els.question.textContent = `${titlePrefix}${round.question}`;
  els.answersList.innerHTML = '';
  round.answers.forEach(([text], index) => {
    const revealed = state.revealedIndices.has(index);
    const pts = pointsForAnswer(index);
    const item = document.createElement('li');
    item.className = `answer-card ${revealed ? 'revealed' : 'hidden'}`;
    item.innerHTML = `<span class="slot">${index + 1}</span><span class="text">${revealed ? text : '████████'}</span><span class="points">${revealed ? pts : '—'}</span>`;
    els.answersList.append(item);
  });
}

function renderStatus() {
  els.roundNumber.textContent = String(state.roundIndex + 1);
  els.multiplier.textContent = isReverseRound() ? 'наоборот' : `×${currentRound().multiplier}`;
  els.strikeCount.textContent = String(state.strikeCount);
  els.activeTeam.textContent = `Команда ${state.activeTeam}`;
  els.teamARound.textContent = String(state.roundScores.A);
  els.teamBRound.textContent = String(state.roundScores.B);
  els.teamATotal.textContent = String(state.totals.A);
  els.teamBTotal.textContent = String(state.totals.B);
}

function revealAllAnswers() { currentRound().answers.forEach((_, i) => state.revealedIndices.add(i)); renderBoard(); }

function updateButtons() {
  const playing = state.started && !state.inSteal && !state.bigGame.active;
  const canSteal = state.started && state.inSteal;
  const allRevealed = state.revealedIndices.size === currentRound().answers.length;
  const hasNextRound = state.roundIndex < rounds.length - 1;
  els.startBtn.disabled = state.started;
  els.submitBtn.disabled = !playing;
  els.strikeBtn.disabled = !playing;
  els.passBtn.disabled = !playing;
  els.stealBtn.disabled = !canSteal;
  els.nextRoundBtn.disabled = !state.started || !allRevealed || !hasNextRound || state.bigGame.active;
}

function finishMainGame() {
  const { A, B } = state.totals;
  const winner = A >= B ? 'A' : 'B';
  log(`Основная игра завершена. В большую игру выходит Команда ${winner}.`, 'success');
  state.bigGame.team = winner;
  els.bigGameWrap.hidden = false;
  els.bigGameTeam.textContent = `Играет Команда ${winner}. Нужно набрать 200 очков.`;
  els.bigGameStartBtn.disabled = false;
  els.bigGameSubmitBtn.disabled = true;
  els.submitBtn.disabled = true;
  els.strikeBtn.disabled = true;
  els.passBtn.disabled = true;
  els.stealBtn.disabled = true;
  els.nextRoundBtn.disabled = true;
}

function awardRoundTo(team, viaSteal = false) {
  state.roundScores.A = 0;
  state.roundScores.B = 0;
  state.roundScores[team] = state.roundPoints;
  state.totals[team] += state.roundPoints;
  log(`Команда ${team} получает ${state.roundPoints} очков ${viaSteal ? 'на перехвате' : 'по итогам розыгрыша'}.`, 'success');
  revealAllAnswers();
  state.inSteal = false;
  renderStatus();
  updateButtons();
  if (state.roundIndex === rounds.length - 1) finishMainGame();
}

function startRound() {
  state.strikeCount = 0;
  state.roundPoints = 0;
  state.roundScores = { A: 0, B: 0 };
  state.revealedIndices = new Set();
  state.inSteal = false;
  state.controllingTeam = state.activeTeam;
  renderBoard();
  renderStatus();
  updateButtons();
  log(`Этап ${state.roundIndex + 1} начался. Ход у Команды ${state.activeTeam}.`);
}

function handleCorrectAnswer(answerIndex) {
  if (state.revealedIndices.has(answerIndex)) return log('Этот ответ уже открыт.', 'error');
  const [text] = currentRound().answers[answerIndex];
  const scored = pointsForAnswer(answerIndex);
  state.revealedIndices.add(answerIndex);
  state.roundPoints += scored;
  log(`Открыт ответ «${text}» (+${scored}).`, 'success');
  renderBoard();
  if (state.revealedIndices.size === currentRound().answers.length) return awardRoundTo(state.controllingTeam, false);
  renderStatus(); updateButtons();
}

function submitMainAnswer() {
  const input = normalize(els.answerInput.value);
  if (!input) return log('Введите ответ.', 'error');
  const idx = currentRound().answers.findIndex(([a]) => normalize(a) === input);
  if (idx === -1) return log('Ответ не найден на табло. Используйте «Промах».', 'error');
  handleCorrectAnswer(idx);
  els.answerInput.value = '';
}

function registerStrike() {
  state.strikeCount += 1;
  log(`Промах! ${state.strikeCount} из 3.`, 'error');
  if (state.strikeCount >= 3) {
    state.inSteal = true;
    state.activeTeam = oppositeTeam(state.controllingTeam);
    log(`Три промаха. Перехват у Команды ${state.activeTeam}.`);
  }
  renderStatus(); updateButtons();
}

function passControl() {
  state.activeTeam = oppositeTeam(state.activeTeam);
  state.controllingTeam = state.activeTeam;
  state.strikeCount = 0;
  log(`Пас: ход у Команды ${state.activeTeam}.`);
  renderStatus();
}

function resolveSteal() {
  const input = normalize(els.answerInput.value);
  if (!input) return log('Введите ответ на перехват.', 'error');
  const idx = currentRound().answers.findIndex(([a]) => normalize(a) === input);
  if (idx !== -1 && !state.revealedIndices.has(idx)) {
    const [text] = currentRound().answers[idx];
    const scored = pointsForAnswer(idx);
    state.revealedIndices.add(idx);
    state.roundPoints += scored;
    log(`Перехват успешен: «${text}» (+${scored}).`, 'success');
    renderBoard();
    awardRoundTo(state.activeTeam, true);
  } else {
    log('Перехват неудачный. Очки у стартовавшей команды.', 'error');
    awardRoundTo(state.controllingTeam, false);
  }
  els.answerInput.value = '';
}

function nextRound() {
  if (state.roundIndex >= rounds.length - 1) return finishMainGame();
  state.roundIndex += 1;
  state.activeTeam = oppositeTeam(state.activeTeam);
  startRound();
}

function startBigGame() {
  state.bigGame.active = true;
  state.bigGame.questionIndex = 0;
  state.bigGame.score = 0;
  els.bigGameScore.textContent = '0';
  els.bigGameStartBtn.disabled = true;
  els.bigGameSubmitBtn.disabled = false;
  els.bigGameQuestion.textContent = `Вопрос 1: ${bigGameQuestions[0].question}`;
  log('Большая игра началась. Дайте 5 ответов.', 'success');
}

function submitBigGameAnswer() {
  const input = normalize(els.bigGameInput.value);
  if (!input) return log('Введите ответ для большой игры.', 'error');
  const q = bigGameQuestions[state.bigGame.questionIndex];
  const found = q.answers.find(([a]) => normalize(a) === input);
  const earned = found ? found[1] : 0;
  state.bigGame.score += earned;
  els.bigGameScore.textContent = String(state.bigGame.score);
  log(`Большая игра: «${input}» = ${earned} очков.`, earned > 0 ? 'success' : 'error');
  state.bigGame.questionIndex += 1;
  els.bigGameInput.value = '';

  if (state.bigGame.questionIndex >= bigGameQuestions.length) {
    state.bigGame.active = false;
    els.bigGameSubmitBtn.disabled = true;
    const win = state.bigGame.score >= 200;
    els.bigGameQuestion.textContent = win
      ? `Финиш! Набрано ${state.bigGame.score}. Приз в большой игре выигран!`
      : `Финиш! Набрано ${state.bigGame.score}. До 200 очков не хватило.`;
    log(els.bigGameQuestion.textContent, win ? 'success' : 'error');
    return;
  }

  const nextQ = bigGameQuestions[state.bigGame.questionIndex];
  els.bigGameQuestion.textContent = `Вопрос ${state.bigGame.questionIndex + 1}: ${nextQ.question}`;
}

function resetGame() {
  state.roundIndex = 0; state.activeTeam = 'A'; state.strikeCount = 0; state.roundPoints = 0;
  state.started = false; state.inSteal = false; state.controllingTeam = 'A';
  state.totals = { A: 0, B: 0 }; state.roundScores = { A: 0, B: 0 }; state.revealedIndices = new Set();
  state.bigGame = { active: false, team: null, questionIndex: 0, score: 0 };
  els.question.textContent = 'Вопрос появится после старта игры';
  els.answersList.innerHTML = ''; els.logList.innerHTML = '';
  els.bigGameWrap.hidden = true; els.bigGameQuestion.textContent = 'Нажмите «Начать большую игру»';
  els.bigGameInput.value = ''; els.bigGameScore.textContent = '0';
  renderStatus(); updateButtons();
  log('Игра сброшена. Нажмите «Старт игры».');
}

els.startBtn.addEventListener('click', () => { state.started = true; startRound(); });
els.submitBtn.addEventListener('click', submitMainAnswer);
els.strikeBtn.addEventListener('click', registerStrike);
els.passBtn.addEventListener('click', passControl);
els.stealBtn.addEventListener('click', resolveSteal);
els.nextRoundBtn.addEventListener('click', nextRound);
els.resetBtn.addEventListener('click', resetGame);
els.bigGameStartBtn.addEventListener('click', startBigGame);
els.bigGameSubmitBtn.addEventListener('click', submitBigGameAnswer);
els.answerInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  state.inSteal ? resolveSteal() : submitMainAnswer();
});
els.bigGameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !els.bigGameSubmitBtn.disabled) submitBigGameAnswer();
});

resetGame();
