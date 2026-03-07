const rounds = [
  {
    multiplier: 1,
    question: 'Что люди чаще всего берут с собой в отпуск?',
    answers: [
      ['одежда', 33],
      ['деньги', 27],
      ['документы', 16],
      ['телефон', 10],
      ['аптечка', 8],
      ['книга', 6]
    ]
  },
  {
    multiplier: 2,
    question: 'Что чаще всего стоит на кухонном столе?',
    answers: [
      ['хлеб', 28],
      ['чашка', 22],
      ['тарелка', 18],
      ['соль', 14],
      ['фрукты', 10],
      ['чайник', 8]
    ]
  },
  {
    multiplier: 3,
    question: 'Почему человек может опоздать на работу?',
    answers: [
      ['проспал', 35],
      ['пробки', 25],
      ['транспорт задержался', 16],
      ['плохая погода', 10],
      ['заболел', 8],
      ['сломался будильник', 6]
    ]
  },
  {
    multiplier: 3,
    question: 'Что обычно делают сразу после пробуждения?',
    answers: [
      ['чистят зубы', 30],
      ['пьют воду', 20],
      ['смотрят в телефон', 18],
      ['умываются', 14],
      ['завтракают', 10],
      ['заправляют кровать', 8]
    ]
  }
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
  revealedIndices: new Set()
};

const els = {
  question: document.querySelector('#question-text'),
  answersList: document.querySelector('#answers-list'),
  teamARound: document.querySelector('#team-a-round'),
  teamATotal: document.querySelector('#team-a-total'),
  teamBRound: document.querySelector('#team-b-round'),
  teamBTotal: document.querySelector('#team-b-total'),
  roundNumber: document.querySelector('#round-number'),
  roundTotal: document.querySelector('#round-total'),
  multiplier: document.querySelector('#round-multiplier'),
  strikeCount: document.querySelector('#strike-count'),
  activeTeam: document.querySelector('#active-team'),
  answerInput: document.querySelector('#answer-input'),
  logList: document.querySelector('#log-list'),
  startBtn: document.querySelector('#start-btn'),
  submitBtn: document.querySelector('#submit-btn'),
  strikeBtn: document.querySelector('#strike-btn'),
  passBtn: document.querySelector('#pass-btn'),
  stealBtn: document.querySelector('#steal-btn'),
  nextRoundBtn: document.querySelector('#next-round-btn'),
  resetBtn: document.querySelector('#reset-btn')
};

els.roundTotal.textContent = String(rounds.length);

function normalize(text) {
  return text
    .toLowerCase()
    .trim()
    .replace('ё', 'е')
    .replace(/[.,!?;:]/g, '');
}

function currentRound() {
  return rounds[state.roundIndex];
}

function oppositeTeam(team) {
  return team === 'A' ? 'B' : 'A';
}

function log(message, type = '') {
  const li = document.createElement('li');
  li.className = `log-entry ${type}`.trim();
  li.textContent = message;
  els.logList.prepend(li);
}

function renderBoard() {
  const round = currentRound();
  els.question.textContent = round.question;
  els.answersList.innerHTML = '';

  round.answers.forEach(([text, points], index) => {
    const revealed = state.revealedIndices.has(index);
    const item = document.createElement('li');
    item.className = `answer-card ${revealed ? 'revealed' : 'hidden'}`;
    item.innerHTML = `
      <span class="slot">${index + 1}</span>
      <span class="text">${revealed ? text : '████████'}</span>
      <span class="points">${revealed ? points : '—'}</span>
    `;
    els.answersList.append(item);
  });
}

function renderStatus() {
  const round = currentRound();
  els.roundNumber.textContent = String(state.roundIndex + 1);
  els.multiplier.textContent = String(round.multiplier);
  els.strikeCount.textContent = String(state.strikeCount);
  els.activeTeam.textContent = `Команда ${state.activeTeam}`;
  els.teamARound.textContent = String(state.roundScores.A);
  els.teamBRound.textContent = String(state.roundScores.B);
  els.teamATotal.textContent = String(state.totals.A);
  els.teamBTotal.textContent = String(state.totals.B);
}

function revealAllAnswers() {
  currentRound().answers.forEach((_, index) => state.revealedIndices.add(index));
  renderBoard();
}

function updateButtons() {
  const playing = state.started && !state.inSteal;
  const canSteal = state.started && state.inSteal;
  const allRevealed = state.revealedIndices.size === currentRound().answers.length;
  const hasNextRound = state.roundIndex < rounds.length - 1;

  els.startBtn.disabled = state.started;
  els.submitBtn.disabled = !playing;
  els.strikeBtn.disabled = !playing;
  els.passBtn.disabled = !playing;
  els.stealBtn.disabled = !canSteal;
  els.nextRoundBtn.disabled = !state.started || !allRevealed || !hasNextRound;
}

function awardRoundTo(team, viaSteal = false) {
  state.roundScores.A = 0;
  state.roundScores.B = 0;
  state.roundScores[team] = state.roundPoints;
  state.totals[team] += state.roundPoints;

  const reason = viaSteal ? 'на перехвате' : 'по итогам розыгрыша';
  log(
    `Команда ${team} получает ${state.roundPoints} очков ${reason}. Общий счёт: ${state.totals.A}:${state.totals.B}`,
    'success'
  );

  revealAllAnswers();
  state.inSteal = false;
  renderStatus();
  updateButtons();

  if (state.roundIndex === rounds.length - 1) {
    finishGame();
  }
}

function finishGame() {
  const { A, B } = state.totals;
  let result = 'Ничья!';
  if (A > B) result = 'Победила Команда А!';
  if (B > A) result = 'Победила Команда Б!';

  log(`Игра завершена. ${result} Финальный счёт ${A}:${B}.`, 'success');
  els.submitBtn.disabled = true;
  els.strikeBtn.disabled = true;
  els.passBtn.disabled = true;
  els.stealBtn.disabled = true;
  els.nextRoundBtn.disabled = true;
}

function startRound() {
  state.strikeCount = 0;
  state.roundPoints = 0;
  state.roundScores.A = 0;
  state.roundScores.B = 0;
  state.revealedIndices = new Set();
  state.inSteal = false;
  state.controllingTeam = state.activeTeam;

  renderBoard();
  renderStatus();
  updateButtons();

  log(
    `Раунд ${state.roundIndex + 1} начался. Вопрос: «${currentRound().question}». Ход у Команды ${state.activeTeam}.`
  );
}

function handleCorrectAnswer(answerIndex) {
  if (state.revealedIndices.has(answerIndex)) {
    log('Этот ответ уже открыт. Введите другой вариант.', 'error');
    return;
  }

  const round = currentRound();
  const [text, points] = round.answers[answerIndex];
  const scored = points * round.multiplier;

  state.revealedIndices.add(answerIndex);
  state.roundPoints += scored;

  log(`Открыт ответ «${text}» (+${scored} очков).`, 'success');
  renderBoard();

  if (state.revealedIndices.size === round.answers.length) {
    awardRoundTo(state.controllingTeam, false);
    return;
  }

  renderStatus();
  updateButtons();
}

function submitMainAnswer() {
  const input = normalize(els.answerInput.value);
  if (!input) {
    log('Введите ответ перед отправкой.', 'error');
    return;
  }

  const answerIndex = currentRound().answers.findIndex(([answer]) => normalize(answer) === input);
  if (answerIndex === -1) {
    log('Ответ не найден на табло. Нажмите «Промах» или попробуйте другой.', 'error');
    return;
  }

  handleCorrectAnswer(answerIndex);
  els.answerInput.value = '';
}

function registerStrike() {
  state.strikeCount += 1;
  log(`Промах! У Команды ${state.controllingTeam} уже ${state.strikeCount} из 3.`, 'error');
  renderStatus();

  if (state.strikeCount >= 3) {
    state.inSteal = true;
    state.activeTeam = oppositeTeam(state.controllingTeam);
    log(
      `Три промаха. Команда ${state.activeTeam} получает право на перехват. Нажмите «Ответ на перехват».`
    );
  }

  renderStatus();
  updateButtons();
}

function passControl() {
  state.activeTeam = oppositeTeam(state.activeTeam);
  state.controllingTeam = state.activeTeam;
  state.strikeCount = 0;
  log(`Переигровка: ход переходит к Команде ${state.activeTeam}.`);
  renderStatus();
}

function resolveSteal() {
  const input = normalize(els.answerInput.value);
  if (!input) {
    log('Введите ответ на перехват.', 'error');
    return;
  }

  const round = currentRound();
  const answerIndex = round.answers.findIndex(([answer]) => normalize(answer) === input);
  const valid = answerIndex !== -1 && !state.revealedIndices.has(answerIndex);

  if (valid) {
    const [text, points] = round.answers[answerIndex];
    const scored = points * round.multiplier;
    state.revealedIndices.add(answerIndex);
    state.roundPoints += scored;
    log(`Перехват успешен: «${text}» (+${scored} очков).`, 'success');
    renderBoard();
    awardRoundTo(state.activeTeam, true);
  } else {
    log('Неверный ответ на перехват. Очки остаются у стартовавшей команды.', 'error');
    awardRoundTo(state.controllingTeam, false);
  }

  els.answerInput.value = '';
}

function nextRound() {
  if (state.roundIndex >= rounds.length - 1) {
    finishGame();
    return;
  }

  state.roundIndex += 1;
  state.activeTeam = oppositeTeam(state.activeTeam);
  startRound();
}

function resetGame() {
  state.roundIndex = 0;
  state.activeTeam = 'A';
  state.strikeCount = 0;
  state.roundPoints = 0;
  state.started = false;
  state.inSteal = false;
  state.controllingTeam = 'A';
  state.totals = { A: 0, B: 0 };
  state.roundScores = { A: 0, B: 0 };
  state.revealedIndices = new Set();

  els.question.textContent = 'Вопрос появится после старта игры';
  els.answersList.innerHTML = '';
  els.logList.innerHTML = '';
  renderStatus();
  updateButtons();
  log('Игра сброшена. Нажмите «Старт игры», чтобы начать.');
}

els.startBtn.addEventListener('click', () => {
  state.started = true;
  startRound();
});
els.submitBtn.addEventListener('click', submitMainAnswer);
els.strikeBtn.addEventListener('click', registerStrike);
els.passBtn.addEventListener('click', passControl);
els.stealBtn.addEventListener('click', resolveSteal);
els.nextRoundBtn.addEventListener('click', nextRound);
els.resetBtn.addEventListener('click', resetGame);
els.answerInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    if (state.inSteal) {
      resolveSteal();
    } else {
      submitMainAnswer();
    }
  }
});

resetGame();
