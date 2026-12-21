let roundPools = [];
let rounds = [];
let bigGameQuestionBank = [];
let bigGameQuestions = [];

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
  bigGame: { active: false, team: null, participant: 1, questionIndex: 0, score: 0, participantScores: [0, 0], firstAnswers: new Set(), waitingForSecondParticipant: false, secondsLeft: 35, timerId: null },
};

const els = {
  question: document.querySelector('#question-text'), answersList: document.querySelector('#answers-list'),
  hostAnswersList: document.querySelector('#host-answers-list'), hostBoardDetails: document.querySelector('#host-board-details'),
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
};

let activeRecognition = null;
let activeRecognitionInput = null;
let pendingQuestionSpeech = null;
const speechOutputAvailable = Boolean(window.NativeTextToSpeech) || ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
let gameMusicActive = false;

const musicPreference = (() => {
  try { return JSON.parse(localStorage.getItem('100k1-music') || '{}'); }
  catch { return {}; }
})();
const musicEls = {
  audio: document.querySelector('#game-music'),
  enabled: document.querySelector('#music-enabled'),
  volume: document.querySelector('#music-volume'),
  value: document.querySelector('#music-volume-value'),
};
if (musicPreference.enabled === false) musicEls.enabled.checked = false;
if (Number.isFinite(musicPreference.volume)) musicEls.volume.value = String(Math.max(0, Math.min(35, musicPreference.volume)));

function updateGameMusic() {
  const volume = Number(musicEls.volume.value);
  musicEls.audio.volume = volume / 100;
  musicEls.value.value = `${volume}%`;
  try { localStorage.setItem('100k1-music', JSON.stringify({ enabled: musicEls.enabled.checked, volume })); }
  catch { /* Music preferences are optional. */ }

  if (!gameMusicActive || !musicEls.enabled.checked || volume === 0) {
    musicEls.audio.pause();
    return;
  }
  if (musicEls.audio.paused) musicEls.audio.play().catch(() => {});
}

musicEls.enabled.addEventListener('change', updateGameMusic);
musicEls.volume.addEventListener('input', updateGameMusic);

const normalize = (t) => t.toLowerCase().trim().replace(/ё/g, 'е').replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ');
const answerAliasRoots = new Map();
const russianWordEndings = [
  'иями', 'остью', 'остей', 'аться', 'яться', 'иться', 'ались', 'алось', 'алась',
  'ующего', 'ующему', 'ующими', 'ующую', 'ющего', 'щего', 'щему', 'щими', 'щую',
  'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ый', 'ий', 'ых', 'их', 'ым', 'им', 'ую', 'юю',
  'ями', 'ами', 'ией', 'иям', 'иях', 'ием', 'ости', 'ость', 'ах', 'ях', 'ов', 'ев', 'ей', 'ом', 'ем', 'ой', 'ою', 'ею', 'ам', 'ям',
  'ешь', 'ишь', 'ете', 'ите', 'ют', 'ут', 'ят', 'ат', 'ет', 'ит', 'ала', 'яли', 'или', 'ало', 'ать', 'ять', 'ить', 'еть', 'оть', 'уть', 'ыть', 'ть', 'ся',
  'а', 'я', 'ы', 'и', 'у', 'ю', 'е', 'о'
].sort((a, b) => b.length - a.length);

function shuffleArray(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function prepareRoundQuestions() {
  rounds = roundPools.map(({ type, multiplier, questions }) => ({
    type,
    multiplier,
    ...shuffleArray(questions)[0]
  }));
  els.roundTotal.textContent = String(rounds.length);
}

function stemRussianWord(word) {
  if (word.length < 4) return word;
  const ending = russianWordEndings.find((suffix) => word.endsWith(suffix) && word.length - suffix.length >= 3);
  return ending ? word.slice(0, -ending.length) : word;
}

function stemAnswer(answer) {
  return normalize(answer).split(' ').map(stemRussianWord).join(' ');
}

function configureAnswerAliases(groups = []) {
  answerAliasRoots.clear();
  groups.forEach((group) => {
    if (!Array.isArray(group) || group.length < 2) return;
    const canonical = stemAnswer(group[0]);
    group.forEach((alias) => answerAliasRoots.set(stemAnswer(alias), canonical));
  });
}

function canonicalAnswer(answer) {
  const stemmed = stemAnswer(answer);
  return answerAliasRoots.get(stemmed) || stemmed;
}

function findAnswerIndex(answers, response) {
  const canonicalResponse = canonicalAnswer(response);
  return answers.findIndex(([answer]) => canonicalAnswer(answer) === canonicalResponse);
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
  if (window.NativeTextToSpeech) {
    window.NativeTextToSpeech.stop().catch(() => {}).finally(() => {
      window.NativeTextToSpeech.speak({ text: question, lang: 'ru-RU', rate: 1, pitch: 1, volume: 1 }).catch((error) => {
        log(`Не удалось озвучить вопрос: ${error.message || 'проверьте синтез речи Android.'}`, 'error');
      });
    });
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(question);
  utterance.lang = 'ru-RU';
  utterance.rate = 1;
  const russianVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('ru'));
  if (russianVoice) utterance.voice = russianVoice;
  window.speechSynthesis.speak(utterance);
}

function cancelQuestionSpeech() {
  if (window.NativeTextToSpeech) window.NativeTextToSpeech.stop().catch(() => {});
  window.speechSynthesis?.cancel();
}

function listenForAnswer(input, button, submitAnswer, isGameActive, isCurrentPrompt = isGameActive) {
  const nativeRecognition = window.NativeSpeechRecognition;
  if (nativeRecognition) {
    listenWithNativeSpeechRecognition(nativeRecognition, input, button, submitAnswer, isGameActive, isCurrentPrompt);
    return;
  }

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

async function listenWithNativeSpeechRecognition(Recognition, input, button, submitAnswer, isGameActive, isCurrentPrompt) {
  if (activeRecognition) stopVoiceRecognition();
  const controller = { stop: () => Recognition.stop().catch(() => {}) };
  activeRecognition = controller;
  activeRecognitionInput = input;
  button.disabled = true;
  button.textContent = 'Слушаю…';

  try {
    let permission = await Recognition.checkPermissions();
    if (permission.speechRecognition !== 'granted') permission = await Recognition.requestPermissions();
    if (permission.speechRecognition !== 'granted') throw new Error('Доступ к микрофону не разрешен.');
    const result = await Recognition.start({
      language: 'ru-RU',
      maxResults: 1,
      prompt: 'Назовите ответ',
      partialResults: false,
      popup: true,
    });
    if (isCurrentPrompt()) {
      const transcript = result.matches?.[0]?.trim();
      if (transcript) {
        input.value = transcript;
        submitAnswer();
      } else {
        log('Не удалось распознать ответ. Попробуйте еще раз или введите его вручную.', 'error');
      }
    }
  } catch (error) {
    if (isCurrentPrompt() && isGameActive()) {
      log(error.message || 'Не удалось распознать речь. Проверьте разрешение микрофона.', 'error');
    }
  } finally {
    if (activeRecognition === controller) {
      activeRecognition = null;
      activeRecognitionInput = null;
      button.textContent = '🎙 Ответить голосом';
      button.disabled = !isGameActive();
      if (pendingQuestionSpeech) speakQuestion(pendingQuestionSpeech);
    }
  }
}

function isReverseRound() { return currentRound().type === 'reverse'; }

function pointsForAnswer(index) {
  const [_, base] = currentRound().answers[index];
  if (!isReverseRound()) return base * currentRound().multiplier;
  const reverseScale = [15, 30, 45, 60, 90, 120];
  return reverseScale[index] || base;
}

const byId = id => document.getElementById(id);
const names = { A: 'Команда А', B: 'Команда Б' };
document.querySelectorAll('[data-name]').forEach(field => {
  const team = field.dataset.name;
  field.value = names[team];
  field.onfocus = () => field.select();
  field.onchange = () => {
    names[team] = field.value.trim() || names[team];
    document.querySelectorAll(`[data-name="${team}"]`).forEach(input => input.value = names[team]);
    renderStatus();
  };
  field.onkeydown = event => { if (event.key === 'Enter') field.blur(); };
});
byId('settings-btn').onclick = () => byId('settings').showModal();
document.querySelectorAll('.close').forEach(button => button.onclick = () => button.closest('dialog').close());
byId('sound').textContent = '♫';
byId('sound').onclick = () => {
  musicEls.audio.muted = !musicEls.audio.muted;
  byId('sound').textContent = musicEls.audio.muted ? '×' : '♫';
  byId('sound').ariaLabel = musicEls.audio.muted ? 'Включить звук' : 'Выключить звук';
  if (musicEls.audio.muted) cancelQuestionSpeech();
};
function changeTrack(source) {
  if (musicEls.audio.src.startsWith('blob:')) URL.revokeObjectURL(musicEls.audio.src);
  musicEls.audio.src = source;
  updateGameMusic();
}
byId('track').onchange = event => {
  const file = event.target.files[0];
  if (file) changeTrack(URL.createObjectURL(file));
};
byId('default-track').onclick = () => {
  byId('track').value = '';
  changeTrack('assets/bgm/SunsetWalk.ogg');
};

function renderBoard() {
  const round = currentRound();
  const titlePrefix = isReverseRound() ? 'Игра наоборот: ' : '';
  if (state.started) els.question.textContent = `${titlePrefix}${round.question}`;
  const previous = [...els.answersList.querySelectorAll('.answer-card')];
  els.answersList.innerHTML = '';
  round.answers.forEach(([text], index) => {
    const revealed = state.revealedIndices.has(index);
    const pts = pointsForAnswer(index);
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `answer-card ${revealed ? 'revealed' : 'hidden'}`;
    button.innerHTML = `<span class="slot">${index + 1}</span><span class="text"><i></i></span><span class="points">${revealed ? pts : ''}</span>`;
    if (revealed) {
      button.querySelector('.text').textContent = text;
      if (!previous[index]?.classList.contains('revealed')) button.classList.add('flip');
    }
    button.disabled = !state.started || state.bigGame.active || (revealed && !isReverseRound()) || (isReverseRound() && state.reverseAnswered.A && state.reverseAnswered.B);
    button.setAttribute('aria-label', revealed ? `Ответ ${index + 1}: ${text}, ${pts} очков` : `Открыть поле ${index + 1}`);
    button.addEventListener('click', () => revealGameAnswer(index));
    item.append(button);
    els.answersList.append(item);
  });
  els.hostAnswersList.innerHTML = '';
  if (!state.started) return;
  round.answers.forEach(([text], index) => {
    const item = document.createElement('li');
    const choice = document.createElement('button');
    choice.textContent = `${index + 1}. ${text} — ${pointsForAnswer(index)} очков`;
    choice.disabled = els.answersList.children[index].firstChild.disabled;
    choice.onclick = () => revealGameAnswer(index);
    item.append(choice);
    els.hostAnswersList.append(item);
  });
}

function renderStatus() {
  els.roundNumber.textContent = String(state.roundIndex + 1);
  els.multiplier.textContent = isReverseRound() ? 'наоборот' : `×${currentRound().multiplier}`;
  els.strikeCount.textContent = String(state.strikeCount);
  els.activeTeam.textContent = names[state.activeTeam];
  for (const team of ['A','B']) {
    const card = byId(`team-${team}`);
    card.classList.toggle('active', team === state.activeTeam);
    card.querySelectorAll('.crosses i').forEach((cross,index) => cross.classList.toggle('lit', team === state.controllingTeam && index < state.strikeCount));
  }
  els.teamARound.textContent = String(state.roundScores.A);
  els.teamBRound.textContent = String(state.roundScores.B);
  els.teamATotal.textContent = String(state.totals.A);
  els.teamBTotal.textContent = String(state.totals.B);
}

function revealAllAnswers() { currentRound().answers.forEach((_, i) => state.revealedIndices.add(i)); renderBoard(); }

function updateButtons() {
  const playing = state.started && !state.inSteal && !state.bigGame.active && state.revealedIndices.size < currentRound().answers.length;
  els.answerInput.disabled = !playing && !state.inSteal;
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

function revealGameAnswer(answerIndex) {
  if (!state.started || state.bigGame.active || (state.revealedIndices.has(answerIndex) && !isReverseRound())) return;
  if (state.inSteal) {
    const [text] = currentRound().answers[answerIndex];
    state.revealedIndices.add(answerIndex);
    state.roundPoints += pointsForAnswer(answerIndex);
    renderBoard();
    log(`Ведущий открыл «${text}» для перехвата.`, 'success');
    awardRoundTo(state.activeTeam, true);
    return;
  }
  if (isReverseRound()) {
    applyReverseAnswer(answerIndex);
    return;
  }
  handleCorrectAnswer(answerIndex);
}

function finishMainGame() {
  const { A, B } = state.totals;
  const winner = A >= B ? 'A' : 'B';
  log(`Основная игра завершена. В большую игру выходит Команда ${winner}.`, 'success');
  state.bigGame.team = winner;
  openFinal();
  els.bigGameTeam.textContent = `Играет ${names[winner]}. Нужно набрать 200 очков.`;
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
  gameMusicActive = true;
  updateGameMusic();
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
  const idx = findAnswerIndex(currentRound().answers, input);
  if (idx === -1) return log('Ответ не найден на табло. Используйте «Промах».', 'error');
  handleCorrectAnswer(idx);
  els.answerInput.value = '';
}

function submitReverseAnswer() {
  const team = state.activeTeam;
  const input = normalize(els.answerInput.value);
  if (!input) return log('Введите ответ команды.', 'error');
  if (state.reverseAnswered[team]) return log(`Команда ${team} уже ответила в этом раунде.`, 'error');
  const idx = findAnswerIndex(currentRound().answers, input);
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
  completeReverseTurn(team);
}

function applyReverseAnswer(answerIndex) {
  const team = state.activeTeam;
  if (state.reverseAnswered[team]) return log(`Команда ${team} уже ответила в этом раунде.`, 'error');
  const [text] = currentRound().answers[answerIndex];
  const earned = pointsForAnswer(answerIndex);
  state.reverseAnswered[team] = true;
  state.roundScores[team] += earned;
  state.totals[team] += earned;
  state.revealedIndices.add(answerIndex);
  log(`Ведущий засчитал команде ${team} ответ «${text}» (+${earned}).`, 'success');
  renderBoard();
  completeReverseTurn(team);
}

function completeReverseTurn(team) {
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
  const idx = findAnswerIndex(currentRound().answers, input);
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
  gameMusicActive = true;
  updateGameMusic();
  clearInterval(state.bigGame.timerId);
  bigGameQuestions = shuffleArray(bigGameQuestionBank).slice(0, 5);
  state.bigGame = { active: true, team: state.bigGame.team, participant: 1, questionIndex: 0, score: 0, participantScores: [0, 0], firstAnswers: new Set(), waitingForSecondParticipant: false, secondsLeft: 35, timerId: null };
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
  g.secondsLeft = g.participant === 1 ? 35 : 40;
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
    pendingQuestionSpeech = null; cancelQuestionSpeech();
    stopVoiceRecognition(els.bigGameInput);
    els.bigGameInput.disabled = true; els.bigGameSubmitBtn.disabled = true;
    els.bigGameMicBtn.disabled = true; els.bigGameSpeakBtn.disabled = true;
    els.bigGameQuestion.textContent = 'Участник 1 завершил ответы.';
    els.bigGameFeedback.textContent = 'Передайте ход. Участник 2 начнет свои 40 секунд после нажатия кнопки.';
    els.bigGameSecondStartBtn.disabled = false; els.bigGameSecondStartBtn.hidden = false;
    log('Первый участник завершил раунд. Ожидается нажатие кнопки для старта второго участника.');
    return;
  }
  g.active = false;
  gameMusicActive = false;
  updateGameMusic();
  stopVoiceRecognition(els.bigGameInput);
  els.bigGameMicBtn.disabled = true; els.bigGameSpeakBtn.disabled = true;
  els.bigGameSubmitBtn.disabled = true; els.bigGameInput.disabled = true;
  cancelQuestionSpeech();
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
  const canonicalInput = canonicalAnswer(input);
  const foundIndex = findAnswerIndex(q.answers, input);
  const found = foundIndex === -1 ? null : q.answers[foundIndex];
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

function resetGame() {
  gameMusicActive = false;
  updateGameMusic();
  pendingQuestionSpeech = null;
  cancelQuestionSpeech();
  stopVoiceRecognition();
  clearInterval(state.bigGame.timerId);
  prepareRoundQuestions();
  bigGameQuestions = [];
  state.roundIndex = 0; state.activeTeam = 'A'; state.strikeCount = 0; state.roundPoints = 0;
  state.started = false; state.inSteal = false; state.controllingTeam = 'A';
  state.totals = { A: 0, B: 0 }; state.roundScores = { A: 0, B: 0 }; state.revealedIndices = new Set();
  state.reverseAnswered = { A: false, B: false };
  state.bigGame = { active: false, team: null, participant: 1, questionIndex: 0, score: 0, participantScores: [0, 0], firstAnswers: new Set(), waitingForSecondParticipant: false, secondsLeft: 35, timerId: null };
  els.question.textContent = 'Вопрос появится после старта игры';
  els.answersList.innerHTML = ''; els.hostAnswersList.innerHTML = ''; els.logList.innerHTML = '';
  els.hostBoardDetails.open = false;
  renderBoard();
  byId('final').disabled = false;
  els.answerInput.value = '';
  els.bigGameQuestion.textContent = 'Нажмите «Начать большую игру»';
  els.bigGameInput.value = ''; els.bigGameScore.textContent = '0';
  els.bigGameInput.disabled = false; els.bigGameTime.textContent = '35'; els.bigGameFeedback.textContent = '';
  els.bigGamePlayer1Score.textContent = '0'; els.bigGamePlayer2Score.textContent = '0';
  els.bigGameSecondStartBtn.disabled = true; els.bigGameSecondStartBtn.hidden = true;
  els.bigGameSpeakBtn.disabled = true;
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
function openFinal() {
  els.bigGameWrap.hidden = false;
  els.bigGameTeam.textContent = 'Два игрока · 5 вопросов · 200 очков';
  els.bigGameStartBtn.disabled = false;
  els.bigGameMicBtn.disabled = els.bigGameSubmitBtn.disabled = els.bigGameInput.disabled = true;
  els.bigGameWrap.showModal();
}
byId('final').onclick = openFinal;
byId('stop').onclick = resetGame;
els.bigGameWrap.onclose = () => {
  clearInterval(state.bigGame.timerId);
  state.bigGame.active = false;
  pendingQuestionSpeech = null;
  cancelQuestionSpeech();
  stopVoiceRecognition();
  gameMusicActive = state.started;
  updateGameMusic();
  els.bigGameSecondStartBtn.hidden = true;
  els.bigGameSpeakBtn.disabled = true;
  els.bigGameInput.value = els.bigGameFeedback.textContent = '';
  els.bigGameQuestion.textContent = 'Нажмите «Начать большую игру»';
  els.bigGameTime.textContent = '35';
  els.bigGameScore.textContent = els.bigGamePlayer1Score.textContent = els.bigGamePlayer2Score.textContent = '0';
  updateButtons();
};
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
els.answerInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  state.inSteal ? resolveSteal() : submitMainAnswer();
});
els.bigGameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !els.bigGameSubmitBtn.disabled) submitBigGameAnswer();
});
async function loadQuestionBank() {
  els.startBtn.disabled = true;
  try {
    const [response, extraResponse] = await Promise.all([
      fetch('./questions.json', { cache: 'no-store' }),
      fetch('./questions-extra.json', { cache: 'no-store' }),
    ]);
    if (!response.ok || !extraResponse.ok) throw new Error(`HTTP ${response.status}/${extraResponse.status}`);
    const [questionData, extraData] = await Promise.all([response.json(), extraResponse.json()]);
    if (!Array.isArray(questionData.rounds) || questionData.rounds.length !== 4 || questionData.rounds.some((round) => !Array.isArray(round.questions) || round.questions.length < 5)) {
      throw new Error('В questions.json должны быть четыре набора минимум по пять вопросов.');
    }
    if (!Array.isArray(extraData.rounds) || extraData.rounds.length !== 4 || extraData.rounds.some((round) => !Array.isArray(round.questions) || round.questions.length < 25)) {
      throw new Error('В questions-extra.json должно быть по 25 дополнительных вопросов для каждого раунда.');
    }
    if (!Array.isArray(questionData.bigGameQuestions) || questionData.bigGameQuestions.length < 5 || !Array.isArray(extraData.bigGameQuestions) || extraData.bigGameQuestions.length < 25) {
      throw new Error('В questions-extra.json должно быть 25 дополнительных вопросов большой игры.');
    }
    roundPools = questionData.rounds.map((round, index) => ({
      ...round,
      questions: [...round.questions, ...extraData.rounds[index].questions],
    }));
    bigGameQuestionBank = [...questionData.bigGameQuestions, ...extraData.bigGameQuestions];
    configureAnswerAliases(questionData.answerAliases);
    resetGame();
  } catch (error) {
    els.question.textContent = 'Не удалось загрузить файлы вопросов. Запустите игру через start-game.bat.';
    els.startBtn.disabled = true;
    log(`Ошибка загрузки банка вопросов: ${error.message}`, 'error');
  }
}

loadQuestionBank();
