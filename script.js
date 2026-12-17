const rounds = [
  {
    type: 'classic',
    multiplier: 1,
    question: 'Что человек проверяет перед выходом из дома?',
    answers: [['ключи', 34], ['телефон', 26], ['кошелек', 17], ['дверь', 11], ['свет', 7], ['окна', 5]]
  },
  {
    type: 'classic',
    multiplier: 2,
    question: 'Что обычно берут с собой на пикник?',
    answers: [['еду', 31], ['воду', 24], ['плед', 18], ['мяч', 12], ['посуду', 9], ['салфетки', 6]]
  },
  {
    type: 'classic',
    multiplier: 3,
    question: 'Что может разбудить человека среди ночи?',
    answers: [['шум', 32], ['будильник', 24], ['кошмар', 17], ['жажда', 12], ['ребенок', 9], ['соседи', 6]]
  },
  {
    type: 'reverse',
    multiplier: 1,
    question: 'Что можно случайно найти в кармане старой куртки?',
    answers: [['чек', 35], ['монету', 25], ['фантик', 16], ['билет', 10], ['пуговицу', 8], ['листок', 6]]
  }
];

const bigGameQuestions = [
  { question: 'Что обычно покупают к чаю?', answers: [['печенье', 38], ['торт', 25], ['конфеты', 19], ['пирог', 11], ['шоколад', 7]] },
  { question: 'Какой звук слышно утром в городе?', answers: [['машины', 36], ['будильник', 24], ['птицы', 18], ['голоса', 13], ['трамвай', 9]] },
  { question: 'Что люди делают в очереди?', answers: [['смотрят в телефон', 39], ['разговаривают', 24], ['ждут', 18], ['читают', 11], ['считают людей', 8]] },
  { question: 'Что можно взять напрокат на отдыхе?', answers: [['велосипед', 34], ['лодку', 26], ['самокат', 19], ['лыжи', 13], ['палатку', 8]] },
  { question: 'Какой подарок подходит почти на любой праздник?', answers: [['цветы', 35], ['книга', 24], ['сладости', 20], ['сертификат', 13], ['открытка', 8]] }
];

const superGameQuestions = [
  { question: 'Назовите фрукт, который часто кладут в кашу.', answers: [['банан', 36], ['яблоко', 27], ['ягоды', 19], ['груша', 11], ['изюм', 7]] },
  { question: 'Что люди обычно берут с собой в дорогу?', answers: [['воду', 33], ['телефон', 28], ['еду', 19], ['наушники', 12], ['книгу', 8]] },
  { question: 'Назовите домашнее животное, которое любит спать.', answers: [['кошка', 42], ['собака', 28], ['хомяк', 14], ['кролик', 9], ['попугай', 7]] },
  { question: 'Что можно увидеть на ночном небе?', answers: [['звезды', 39], ['луну', 31], ['облака', 14], ['самолет', 10], ['спутник', 6]] },
  { question: 'Что обычно кладут в школьный рюкзак?', answers: [['тетради', 34], ['учебники', 29], ['пенал', 18], ['воду', 11], ['перекус', 8]] }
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
  reverseAnswered: { A: false, B: false },
  bigGame: { active: false, team: null, participant: 1, questionIndex: 0, score: 0, participantScores: [0, 0], firstAnswers: new Set(), waitingForSecondParticipant: false, secondsLeft: 30, timerId: null },
  superGame: { active: false, questionIndex: 0, score: 0, secondsLeft: 30, timerId: null }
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
  bigGameSpeakBtn: document.querySelector('#big-game-speak-btn'),
  bigGameScore: document.querySelector('#big-game-score'), bigGameStartBtn: document.querySelector('#big-game-start-btn'),
  bigGameTime: document.querySelector('#big-game-time'), bigGameFeedback: document.querySelector('#big-game-feedback'),
  bigGamePlayer1Score: document.querySelector('#big-game-player1-score'), bigGamePlayer2Score: document.querySelector('#big-game-player2-score'),
  bigGameSecondStartBtn: document.querySelector('#big-game-player2-start-btn'),
  bigGameMicBtn: document.querySelector('#big-game-mic-btn'), bigGameSubmitBtn: document.querySelector('#big-game-submit-btn'),
  superGameWrap: document.querySelector('#super-game'),
  superGameQuestion: document.querySelector('#super-game-question'),
  superGameSpeakBtn: document.querySelector('#super-game-speak-btn'),
  superGameInput: document.querySelector('#super-game-input'),
  superGameScore: document.querySelector('#super-game-score'),
  superGameTime: document.querySelector('#super-game-time'),
  superGameProgress: document.querySelector('#super-game-progress'),
  superGameMicBtn: document.querySelector('#super-game-mic-btn'),
  superGameStartBtn: document.querySelector('#super-game-start-btn'),
  superGameSubmitBtn: document.querySelector('#super-game-submit-btn')
};

let activeRecognition = null;
let activeRecognitionInput = null;
let pendingQuestionSpeech = null;
const speechOutputAvailable = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

els.roundTotal.textContent = String(rounds.length);

const normalize = (t) => t.toLowerCase().trim().replace(/ё/g, 'е').replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ');
const russianWordEndings = [
  'иями', 'остью', 'остей', 'аться', 'яться', 'иться', 'ались', 'алось', 'алась',
  'ующего', 'ующему', 'ующими', 'ующую', 'ющего', 'щего', 'щему', 'щими', 'щую',
  'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ый', 'ий', 'ых', 'их', 'ым', 'им', 'ую', 'юю',
  'ями', 'ами', 'ией', 'иям', 'иях', 'ием', 'ости', 'ость', 'ах', 'ях', 'ов', 'ев', 'ей', 'ом', 'ем', 'ой', 'ою', 'ею', 'ам', 'ям',
  'ешь', 'ишь', 'ете', 'ите', 'ют', 'ут', 'ят', 'ат', 'ет', 'ит', 'ала', 'яли', 'или', 'ало', 'ать', 'ять', 'ить', 'еть', 'оть', 'уть', 'ыть', 'ть', 'ся',
  'а', 'я', 'ы', 'и', 'у', 'ю', 'е', 'о'
].sort((a, b) => b.length - a.length);

function stemRussianWord(word) {
  if (word.length < 4) return word;
  const ending = russianWordEndings.find((suffix) => word.endsWith(suffix) && word.length - suffix.length >= 3);
  return ending ? word.slice(0, -ending.length) : word;
}

function canonicalBigGameAnswer(answer) {
  return normalize(answer).split(' ').map(stemRussianWord).join(' ');
}
const currentRound = () => rounds[state.roundIndex];
const oppositeTeam = (t) => (t === 'A' ? 'B' : 'A');

function log(message, type = '') {
  const li = document.createElement('li');
  li.className = `log-entry ${type}`.trim();
  li.textContent = message;
  els.logList.prepend(li);
}

function stopVoiceRecognition(input) {
  if (!activeRecognition || (input && activeRecognitionInput !== input)) return;
  try {
    activeRecognition.stop();
  } catch {
    // The recognizer may already have ended while its final event is pending.
  }
}

function speakQuestion(text) {
  if (!speechOutputAvailable || !text) return;
  pendingQuestionSpeech = text;
  if (activeRecognition) return;

  const question = pendingQuestionSpeech;
  pendingQuestionSpeech = null;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(question);
  utterance.lang = 'ru-RU';
  utterance.rate = 1;
  const russianVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('ru'));
  if (russianVoice) utterance.voice = russianVoice;
  window.speechSynthesis.speak(utterance);
}

function listenForAnswer(input, button, submitAnswer, isGameActive, isCurrentPrompt = isGameActive) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    return log('Голосовой ввод не поддерживается этим браузером. Используйте Chrome или введите ответ вручную.', 'error');
  }
  if (activeRecognition) activeRecognition.stop();

  const recognition = new Recognition();
  activeRecognition = recognition;
  activeRecognitionInput = input;
  recognition.lang = 'ru-RU';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  button.disabled = true;
  button.textContent = 'Слушаю…';
  let answerSubmitted = false;

  recognition.onresult = (event) => {
    if (answerSubmitted || !isCurrentPrompt()) return;
    const result = event.results?.[event.resultIndex] || event.results?.[0];
    if (!result || result.isFinal === false) return;
    const transcript = result[0]?.transcript?.trim();
    if (!transcript) {
      log('Не удалось распознать ответ. Попробуйте ещё раз или введите его вручную.', 'error');
      return;
    }
    answerSubmitted = true;
    input.value = transcript;
    submitAnswer();
    try {
      recognition.stop();
    } catch {
      // Recognition may already be stopping after its final result.
    }
  };
  recognition.onerror = (event) => {
    const messages = {
      'not-allowed': 'Разрешите доступ к микрофону в настройках браузера.',
      'service-not-allowed': 'Браузер не разрешил распознавание речи.',
      'audio-capture': 'Микрофон не найден или недоступен.',
      'no-speech': 'Речь не услышана. Нажмите микрофон и попробуйте ещё раз.',
      network: 'Сервис распознавания речи недоступен. Можно ввести ответ вручную.'
    };
    if (event.error !== 'aborted') log(messages[event.error] || 'Не удалось распознать речь. Попробуйте ещё раз.', 'error');
  };
  recognition.onend = () => {
    if (activeRecognition === recognition) {
      activeRecognition = null;
      activeRecognitionInput = null;
    }
    button.textContent = '🎙 Ответить голосом';
    button.disabled = !isGameActive();
    if (pendingQuestionSpeech && !activeRecognition) speakQuestion(pendingQuestionSpeech);
  };

  try {
    recognition.start();
  } catch {
    activeRecognition = null;
    activeRecognitionInput = null;
    button.textContent = '🎙 Ответить голосом';
    button.disabled = !isGameActive();
    log('Не удалось включить микрофон. Проверьте разрешения браузера.', 'error');
  }
}

function isReverseRound() { return currentRound().type === 'reverse'; }

function pointsForAnswer(index) {
  const [_, base] = currentRound().answers[index];
  if (!isReverseRound()) return base * currentRound().multiplier;
  const reverseScale = [15, 30, 45, 60, 90, 120];
  return reverseScale[index] || base;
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
  els.strikeBtn.disabled = !playing || isReverseRound();
  els.passBtn.disabled = !playing || isReverseRound();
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
  els.bigGameMicBtn.disabled = true;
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
  state.reverseAnswered = { A: false, B: false };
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
  if (isReverseRound()) return submitReverseAnswer();
  const input = normalize(els.answerInput.value);
  if (!input) return log('Введите ответ.', 'error');
  const idx = currentRound().answers.findIndex(([a]) => normalize(a) === input);
  if (idx === -1) return log('Ответ не найден на табло. Используйте «Промах».', 'error');
  handleCorrectAnswer(idx);
  els.answerInput.value = '';
}

function submitReverseAnswer() {
  const team = state.activeTeam;
  const input = normalize(els.answerInput.value);
  if (!input) return log('Введите ответ команды.', 'error');
  if (state.reverseAnswered[team]) return log(`Команда ${team} уже ответила в этом раунде.`, 'error');
  const idx = currentRound().answers.findIndex(([answer]) => normalize(answer) === input);
  state.reverseAnswered[team] = true;
  if (idx !== -1) {
    const [text] = currentRound().answers[idx];
    const earned = pointsForAnswer(idx);
    state.roundScores[team] += earned; state.totals[team] += earned;
    state.revealedIndices.add(idx);
    log(`Команда ${team}: «${text}» — ${earned} очков.`, 'success');
    renderBoard();
  } else log(`Команда ${team}: ответа нет на табло — 0 очков.`, 'error');
  els.answerInput.value = '';
  if (!state.reverseAnswered[oppositeTeam(team)]) state.activeTeam = oppositeTeam(team);
  else {
    revealAllAnswers();
    log('Игра наоборот завершена: каждая команда дала по одному ответу.');
    if (state.roundIndex === rounds.length - 1) finishMainGame();
  }
  renderStatus(); updateButtons();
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
  clearInterval(state.bigGame.timerId);
  state.bigGame = { active: true, team: state.bigGame.team, participant: 1, questionIndex: 0, score: 0, participantScores: [0, 0], firstAnswers: new Set(), waitingForSecondParticipant: false, secondsLeft: 30, timerId: null };
  els.bigGameScore.textContent = '0';
  els.bigGamePlayer1Score.textContent = '0'; els.bigGamePlayer2Score.textContent = '0';
  els.bigGameFeedback.textContent = ''; els.bigGameInput.disabled = false;
  els.bigGameStartBtn.disabled = true;
  els.bigGameMicBtn.disabled = false;
  els.bigGameSpeakBtn.disabled = !speechOutputAvailable;
  els.bigGameSubmitBtn.disabled = false;
  els.bigGameSecondStartBtn.disabled = true; els.bigGameSecondStartBtn.hidden = true;
  beginBigGameParticipant();
}

function startSecondBigGameParticipant() {
  const g = state.bigGame;
  if (!g.active || !g.waitingForSecondParticipant) return;
  g.waitingForSecondParticipant = false;
  els.bigGameSecondStartBtn.disabled = true; els.bigGameSecondStartBtn.hidden = true;
  els.bigGameInput.disabled = false; els.bigGameSubmitBtn.disabled = false;
  els.bigGameMicBtn.disabled = false; els.bigGameSpeakBtn.disabled = !speechOutputAvailable;
  beginBigGameParticipant();
}

function beginBigGameParticipant() {
  const g = state.bigGame;
  g.questionIndex = 0;
  g.secondsLeft = g.participant === 1 ? 30 : 35;
  els.bigGameTime.textContent = String(g.secondsLeft);
  els.bigGameTeam.textContent = `Участник ${g.participant}: 5 вопросов за ${g.secondsLeft} секунд.`;
  showBigGameQuestion();
  log(`Большая игра: участник ${g.participant} начинает раунд (${g.secondsLeft} секунд).`, 'success');
  g.timerId = setInterval(() => {
    g.secondsLeft -= 1; els.bigGameTime.textContent = String(g.secondsLeft);
    if (g.secondsLeft <= 0) finishBigGameParticipant();
  }, 1000);
}

function showBigGameQuestion() {
  const q = bigGameQuestions[state.bigGame.questionIndex];
  if (!q) return;
  els.bigGameQuestion.textContent = `Вопрос ${state.bigGame.questionIndex + 1}: ${q.question}`;
  els.bigGameInput.value = '';
  speakQuestion(q.question);
}

function playBuzzer() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(175, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.38);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.4);
    osc.onended = () => ctx.close();
  } catch { /* Audio is optional if browser sound is unavailable. */ }
}

function finishBigGameParticipant() {
  const g = state.bigGame;
  if (!g.active) return;
  clearInterval(g.timerId); g.timerId = null;
  if (g.participant === 1) {
    g.participant = 2;
    g.waitingForSecondParticipant = true;
    pendingQuestionSpeech = null; window.speechSynthesis?.cancel();
    stopVoiceRecognition(els.bigGameInput);
    els.bigGameInput.disabled = true; els.bigGameSubmitBtn.disabled = true;
    els.bigGameMicBtn.disabled = true; els.bigGameSpeakBtn.disabled = true;
    els.bigGameQuestion.textContent = 'Участник 1 завершил ответы.';
    els.bigGameFeedback.textContent = 'Передайте ход. Участник 2 начнет свои 35 секунд после нажатия кнопки.';
    els.bigGameSecondStartBtn.disabled = false; els.bigGameSecondStartBtn.hidden = false;
    log('Первый участник завершил раунд. Ожидается нажатие кнопки для старта второго участника.');
    return;
  }
  g.active = false;
  stopVoiceRecognition(els.bigGameInput);
  els.bigGameMicBtn.disabled = true; els.bigGameSpeakBtn.disabled = true;
  els.bigGameSubmitBtn.disabled = true; els.bigGameInput.disabled = true;
  window.speechSynthesis?.cancel();
  const win = g.score >= 200;
  els.bigGameQuestion.textContent = `Финиш! Общий результат: ${g.score} из 200. ${win ? 'Приз в большой игре выигран!' : 'До 200 очков не хватило.'}`;
  els.bigGameFeedback.textContent = '';
  log(els.bigGameQuestion.textContent, win ? 'success' : 'error');
}

function submitBigGameAnswer() {
  const g = state.bigGame;
  if (!g.active) return;
  const input = normalize(els.bigGameInput.value);
  if (!input) return log('Введите ответ для большой игры.', 'error');
  const questionIndex = g.questionIndex, q = bigGameQuestions[questionIndex];
  const canonicalInput = canonicalBigGameAnswer(input);
  const found = q.answers.find(([a]) => canonicalBigGameAnswer(a) === canonicalInput);
  const repeated = g.participant === 2 && g.firstAnswers.has(`${questionIndex}:${canonicalInput}`);
  if (g.participant === 1) g.firstAnswers.add(`${questionIndex}:${canonicalInput}`);
  const earned = found && !repeated ? found[1] : 0;
  if (repeated) {
    playBuzzer();
    els.bigGameFeedback.textContent = `ПОВТОР! «${input}» уже называл первый участник. Попробуйте ещё раз — время идёт.`;
    els.bigGameFeedback.className = 'answer-feedback duplicate';
    log(`Большая игра: повтор «${input}». Участник 2 отвечает на этот же вопрос; время продолжает идти.`, 'error');
    els.bigGameInput.value = '';
    return;
  } else {
    els.bigGameFeedback.textContent = found ? `Ответ принят: +${earned} очков.` : 'Ответа нет на табло — 0 очков.';
    els.bigGameFeedback.className = `answer-feedback ${found ? 'correct' : 'wrong'}`;
  }
  g.score += earned; g.participantScores[g.participant - 1] += earned;
  els.bigGameScore.textContent = String(g.score);
  els.bigGamePlayer1Score.textContent = String(g.participantScores[0]);
  els.bigGamePlayer2Score.textContent = String(g.participantScores[1]);
  log(repeated ? `Большая игра: повтор «${input}» — 0 очков.` : `Большая игра, участник ${g.participant}: «${input}» = ${earned} очков.`, earned > 0 ? 'success' : 'error');
  g.questionIndex += 1; els.bigGameInput.value = '';
  if (g.questionIndex >= bigGameQuestions.length) {
    finishBigGameParticipant();
    return;
  }
  showBigGameQuestion();
}

function finishSuperGame() {
  if (!state.superGame.active) return;
  state.superGame.active = false;
  clearInterval(state.superGame.timerId);
  state.superGame.timerId = null;
  pendingQuestionSpeech = null;
  window.speechSynthesis?.cancel();
  stopVoiceRecognition(els.superGameInput);
  els.superGameMicBtn.disabled = true;
  els.superGameSpeakBtn.disabled = true;
  els.superGameSubmitBtn.disabled = true;
  els.superGameInput.disabled = true;
  els.superGameStartBtn.disabled = false;
  els.superGameStartBtn.textContent = 'Сыграть ещё раз';
  const won = state.superGame.score >= 100;
  els.superGameQuestion.textContent = `${state.superGame.questionIndex === 5 ? 'Все вопросы пройдены' : 'Время вышло'}! Набрано ${state.superGame.score} из 100. ${won ? 'Суперигра выиграна!' : 'Попробуйте ещё раз!'}`;
  log(`Суперигра завершена: ${state.superGame.score} очков за ${state.superGame.questionIndex} вопросов.`, won ? 'success' : 'error');
}

function startSuperGame() {
  clearInterval(state.superGame.timerId);
  state.superGame = { active: true, questionIndex: 0, score: 0, secondsLeft: 30, timerId: null };
  els.superGameStartBtn.disabled = true;
  els.superGameStartBtn.textContent = 'Суперигра идёт…';
  els.superGameSubmitBtn.disabled = false;
  els.superGameMicBtn.disabled = false;
  els.superGameInput.disabled = false;
  els.superGameInput.value = '';
  els.superGameInput.focus();
  els.superGameScore.textContent = '0';
  els.superGameTime.textContent = '30';
  els.superGameProgress.textContent = '1 / 5';
  els.superGameQuestion.textContent = `Вопрос 1: ${superGameQuestions[0].question}`;
  els.superGameSpeakBtn.disabled = !speechOutputAvailable;
  speakQuestion(superGameQuestions[0].question);
  log('Суперигра началась. Пять вопросов за 30 секунд!', 'success');
  state.superGame.timerId = setInterval(() => {
    state.superGame.secondsLeft -= 1;
    els.superGameTime.textContent = String(state.superGame.secondsLeft);
    if (state.superGame.secondsLeft <= 0) finishSuperGame();
  }, 1000);
}

function submitSuperGameAnswer() {
  if (!state.superGame.active) return;
  const input = normalize(els.superGameInput.value);
  if (!input) return log('Введите ответ для суперигры.', 'error');
  const q = superGameQuestions[state.superGame.questionIndex];
  const found = q.answers.find(([answer]) => normalize(answer) === input);
  const earned = found ? found[1] : 0;
  state.superGame.score += earned;
  state.superGame.questionIndex += 1;
  els.superGameScore.textContent = String(state.superGame.score);
  els.superGameInput.value = '';
  log(`Суперигра: «${input}» = ${earned} очков.`, earned > 0 ? 'success' : 'error');

  if (state.superGame.questionIndex >= superGameQuestions.length) {
    finishSuperGame();
    return;
  }
  els.superGameProgress.textContent = `${state.superGame.questionIndex + 1} / 5`;
  els.superGameQuestion.textContent = `Вопрос ${state.superGame.questionIndex + 1}: ${superGameQuestions[state.superGame.questionIndex].question}`;
  speakQuestion(superGameQuestions[state.superGame.questionIndex].question);
  els.superGameInput.focus();
}

function resetGame() {
  pendingQuestionSpeech = null;
  window.speechSynthesis?.cancel();
  stopVoiceRecognition();
  clearInterval(state.superGame.timerId);
  clearInterval(state.bigGame.timerId);
  state.roundIndex = 0; state.activeTeam = 'A'; state.strikeCount = 0; state.roundPoints = 0;
  state.started = false; state.inSteal = false; state.controllingTeam = 'A';
  state.totals = { A: 0, B: 0 }; state.roundScores = { A: 0, B: 0 }; state.revealedIndices = new Set();
  state.reverseAnswered = { A: false, B: false };
  state.bigGame = { active: false, team: null, participant: 1, questionIndex: 0, score: 0, participantScores: [0, 0], firstAnswers: new Set(), waitingForSecondParticipant: false, secondsLeft: 30, timerId: null };
  state.superGame = { active: false, questionIndex: 0, score: 0, secondsLeft: 30, timerId: null };
  els.question.textContent = 'Вопрос появится после старта игры';
  els.answersList.innerHTML = ''; els.logList.innerHTML = '';
  els.bigGameWrap.hidden = true; els.bigGameQuestion.textContent = 'Нажмите «Начать большую игру»';
  els.bigGameInput.value = ''; els.bigGameScore.textContent = '0';
  els.bigGameInput.disabled = false; els.bigGameTime.textContent = '30'; els.bigGameFeedback.textContent = '';
  els.bigGamePlayer1Score.textContent = '0'; els.bigGamePlayer2Score.textContent = '0';
  els.bigGameSecondStartBtn.disabled = true; els.bigGameSecondStartBtn.hidden = true;
  els.superGameQuestion.textContent = 'Нажмите «Начать суперигру»';
  els.superGameInput.value = ''; els.superGameInput.disabled = true;
  els.superGameScore.textContent = '0'; els.superGameTime.textContent = '30';
  els.superGameProgress.textContent = '0 / 5';
  els.superGameStartBtn.disabled = false; els.superGameSubmitBtn.disabled = true;
  els.superGameMicBtn.disabled = true;
  els.bigGameSpeakBtn.disabled = true; els.superGameSpeakBtn.disabled = true;
  els.superGameStartBtn.textContent = 'Начать суперигру';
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
els.bigGameSecondStartBtn.addEventListener('click', startSecondBigGameParticipant);
els.bigGameSubmitBtn.addEventListener('click', submitBigGameAnswer);
els.bigGameSpeakBtn.addEventListener('click', () => speakQuestion(els.bigGameQuestion.textContent.replace(/^Вопрос \d+: /, '')));
els.bigGameMicBtn.addEventListener('click', () => {
  const participant = state.bigGame.participant;
  const questionIndex = state.bigGame.questionIndex;
  listenForAnswer(
    els.bigGameInput,
    els.bigGameMicBtn,
    submitBigGameAnswer,
    () => state.bigGame.active && !state.bigGame.waitingForSecondParticipant,
    () => state.bigGame.active && !state.bigGame.waitingForSecondParticipant && state.bigGame.participant === participant && state.bigGame.questionIndex === questionIndex
  );
});
els.superGameStartBtn.addEventListener('click', startSuperGame);
els.superGameSubmitBtn.addEventListener('click', submitSuperGameAnswer);
els.superGameSpeakBtn.addEventListener('click', () => speakQuestion(els.superGameQuestion.textContent.replace(/^Вопрос \d+: /, '')));
els.superGameMicBtn.addEventListener('click', () => listenForAnswer(
  els.superGameInput,
  els.superGameMicBtn,
  submitSuperGameAnswer,
  () => state.superGame.active
));
els.answerInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  state.inSteal ? resolveSteal() : submitMainAnswer();
});
els.bigGameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !els.bigGameSubmitBtn.disabled) submitBigGameAnswer();
});
els.superGameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !els.superGameSubmitBtn.disabled) submitSuperGameAnswer();
});

resetGame();

