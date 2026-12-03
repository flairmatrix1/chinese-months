'use strict';

const months = [
  { hanzi: '一月', pinyin: 'yī yuè', russian: 'Январь' },
  { hanzi: '二月', pinyin: 'èr yuè', russian: 'Февраль' },
  { hanzi: '三月', pinyin: 'sān yuè', russian: 'Март' },
  { hanzi: '四月', pinyin: 'sì yuè', russian: 'Апрель' },
  { hanzi: '五月', pinyin: 'wǔ yuè', russian: 'Май' },
  { hanzi: '六月', pinyin: 'liù yuè', russian: 'Июнь' },
  { hanzi: '七月', pinyin: 'qī yuè', russian: 'Июль' },
  { hanzi: '八月', pinyin: 'bā yuè', russian: 'Август' },
  { hanzi: '九月', pinyin: 'jiǔ yuè', russian: 'Сентябрь' },
  { hanzi: '十月', pinyin: 'shí yuè', russian: 'Октябрь' },
  { hanzi: '十一月', pinyin: 'shíyī yuè', russian: 'Ноябрь' },
  { hanzi: '十二月', pinyin: 'shí’èr yuè', russian: 'Декабрь' },
];

const monthDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const numerals = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const numeralPinyin = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ', 'shí'];

const screen = document.querySelector('#screen');
const nav = document.querySelector('.modes');
const audioStatus = document.querySelector('#audio-status');
const soundIcon = '<span class="sound" aria-hidden="true">🔊</span>';
const rounds = {};
let mode = 'study';
let activeSpeech = null;

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function calendarDate(month, day) {
  const tens = Math.floor(day / 10);
  const units = day % 10;
  const monthName = months[month - 1];
  const prefix = tens > 1 ? numerals[tens] + '十' : tens ? '十' : '';
  const pinyinPrefix = tens > 1 ? numeralPinyin[tens] + 'shí' : tens ? 'shí' : '';
  const boundary = tens && units === 2 ? '’' : '';
  return {
    day,
    month,
    hanzi: monthName.hanzi + prefix + (units ? numerals[units] : '') + '号',
    pinyin: monthName.pinyin + ' ' + pinyinPrefix + boundary + (units ? numeralPinyin[units] : '') + ' hào',
  };
}

function newRound(which) {
  if (which === 'order') {
    return { board: shuffle(months), position: 0, mistakes: 0, wrong: null };
  }
  if (which === 'dates') {
    const questions = shuffle(monthDays.map((days, index) => ({
      target: calendarDate(index + 1, 1 + Math.floor(Math.random() * days)),
    })));
    return { questions, position: 0, correct: 0, started: false, answer: null };
  }
  const questions = shuffle(months).map((target) => ({
    target,
    options: shuffle([target, ...shuffle(months.filter((m) => m !== target)).slice(0, 3)]),
  }));
  return { questions, position: 0, answer: null, correct: 0 };
}

function stopAudio() {
  if (activeSpeech) {
    activeSpeech = null;
    window.speechSynthesis.cancel();
  }
  audioStatus.textContent = '';
}

function speak(month) {
  stopAudio();
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    audioStatus.textContent = 'В этом браузере озвучка недоступна.';
    return;
  }

  const voices = window.speechSynthesis.getVoices();
  const mainland = voices.filter((voice) => /^zh[-_]cn$|^cmn[-_]cn$/i.test(voice.lang));
  const voice = mainland.find((item) => /ting.?ting|mei-jia|xiaoxiao/i.test(item.name))
    || mainland[0]
    || voices.find((item) => /^(zh|cmn)(?:[-_](tw|hans|hant))?$/i.test(item.lang));
  if (voices.length && !voice) {
    audioStatus.textContent = 'Китайский голос недоступен. Включите китайский голос в настройках устройства.';
    return;
  }

  const utterance = new SpeechSynthesisUtterance(month.hanzi);
  utterance.lang = voice?.lang || 'zh-CN';
  if (voice) utterance.voice = voice;
  utterance.rate = 0.85;
  activeSpeech = utterance;
  utterance.onend = () => {
    if (activeSpeech === utterance) activeSpeech = null;
  };
  utterance.onerror = () => {
    if (activeSpeech !== utterance) return;
    activeSpeech = null;
    audioStatus.textContent = 'Озвучка не запустилась. Проверьте, включён ли китайский голос на устройстве.';
  };
  window.speechSynthesis.speak(utterance);
}

function renderStudy() {
  const cards = months.map((month, index) => `
    <button type="button" class="month-card" data-play="${index}" aria-description="Послушать произношение">
      ${soundIcon}
      <span class="hanzi" lang="zh-Hans">${month.hanzi}</span>
      <span class="pinyin" lang="zh-Latn-pinyin">${month.pinyin}</span>
      <span class="translation">${month.russian}</span>
    </button>`).join('');
  return `
    <div class="hero">
      <div>
        <h2 tabindex="-1" data-focus>Как назвать месяц</h2>
        <p>Сначала номер месяца, потом <span lang="zh-Hans">月</span> <span lang="zh-Latn-pinyin">(yuè)</span>.
          Нажмите на карточку, чтобы послушать.</p>
      </div>
      <div class="example" aria-hidden="true"><span class="hz" lang="zh-Hans">三月</span> март</div>
    </div>
    <div class="month-grid">${cards}</div>`;
}

function renderScore(round) {
  return `
      <div class="summary">
        <h2 tabindex="-1" data-focus>Раунд завершён</h2>
        <strong>${round.correct} из ${round.questions.length}</strong>
        <p>Правильных ответов</p>
        <button type="button" class="primary" data-repeat>Ещё раз</button>
      </div>`;
}

function renderQuiz(round) {
  if (round.position === round.questions.length) return renderScore(round);

  const question = round.questions[round.position];
  const target = question.target;
  const targetIndex = months.indexOf(target);
  const graded = round.answer !== null;
  const listening = mode === 'listen';
  const options = question.options.map((month) => {
    const index = months.indexOf(month);
    const result = graded && month === target ? 'right' : graded && month === round.answer ? 'wrong' : '';
    return `<button type="button" class="answer" data-answer="${index}"
      data-result="${result}" ${graded ? 'disabled' : ''}>${month.russian}</button>`;
  }).join('');

  const text = round.answer === target ? 'Верно!' : 'Правильный ответ';
  const result = graded ? `
    <p class="answer-note"><strong>${text}</strong> ·
      <span lang="zh-Hans">${target.hanzi}</span> ·
      <span lang="zh-Latn-pinyin">${target.pinyin}</span> · ${target.russian}</p>
    <div class="result-actions">
      ${listening ? '' : `<button type="button" class="secondary" data-play="${targetIndex}">${soundIcon} Послушать</button>`}
      <button type="button" class="primary" data-next>${round.position + 1 < months.length ? 'Следующий' : 'Результат'}</button>
    </div>` : '';

  return `
    <div class="question">
      <p class="round-label">Месяц ${round.position + 1} из ${months.length}</p>
      <h2 tabindex="-1" data-focus>${listening ? 'Какой месяц звучит?' : 'Какой это месяц?'}</h2>
      ${listening
        ? `<button type="button" class="listen-button" data-play="${targetIndex}">${soundIcon} Послушать</button>`
        : `<p class="prompt" lang="zh-Hans">${target.hanzi}</p>`}
    </div>
    <div class="answers">${options}</div>
    <div class="result" aria-live="polite">${result}</div>`;
}

function renderDates(round) {
  if (!round.started) {
    return `
      <div class="summary date-intro">
        <h2 tabindex="-1" data-focus>Как звучит дата</h2>
        <div>Сначала называют месяц, затем число с <span lang="zh-Hans">号</span> (hào).</div>
        <div class="date-example">
          <span lang="zh-Hans">四月一号</span> · <span lang="zh-Latn-pinyin">sì yuè yī hào</span> · 1 апреля
        </div>
        <div>После озвучки впишите число и номер месяца цифрами.</div>
        <button type="button" class="primary" data-start-dates>Начать диктант</button>
      </div>`;
  }
  if (round.position === round.questions.length) return renderScore(round);

  const { target } = round.questions[round.position];
  const answer = round.answer;
  const solved = answer?.day === target.day && answer.month === target.month;
  const fields = [
    { key: 'day', label: 'Число' },
    { key: 'month', label: 'Номер месяца' },
  ].map(({ key, label }) => `
    <label class="date-field">
      ${label}
      <input name="${key}" type="text" inputmode="numeric" maxlength="2" autocomplete="off"${answer
        ? ` readonly value="${answer[key]}" data-result="${answer[key] === target[key] ? 'right' : 'wrong'}"`
        : ''}>
    </label>`).join('');

  const feedback = answer ? `
    <div class="result date-result" role="status">
      <p class="answer-note"><strong>${solved ? 'Верно!' : 'Правильный ответ'}</strong> ·
        ${String(target.day).padStart(2, '0')}.${String(target.month).padStart(2, '0')} ·
        <span lang="zh-Hans">${target.hanzi}</span> ·
        <span lang="zh-Latn-pinyin">${target.pinyin}</span>
      </p>
      <button type="button" class="primary" data-next>${round.position + 1 < round.questions.length
        ? 'Следующая дата' : 'Результат'}</button>
    </div>` : '';

  return `
    <div class="question">
      <p class="round-label">Дата ${round.position + 1} из ${round.questions.length}</p>
      <h2 tabindex="-1" data-focus>Какая дата звучит?</h2>
      <button type="button" class="listen-button" data-play-date>${soundIcon} Послушать дату</button>
    </div>
    <form class="date-form" novalidate>
      ${fields}
      ${answer ? '' : '<p class="date-error" role="status"></p><button type="submit" class="primary">Проверить</button>'}
    </form>
    ${feedback}`;
}

function renderOrder(round) {
  if (round.position === months.length) {
    return `
      <div class="summary">
        <h2 tabindex="-1" data-focus>Все месяцы на месте</h2>
        <strong>${round.position} из ${months.length}</strong>
        <p>Ошибок: ${round.mistakes}</p>
        <button type="button" class="primary" data-repeat>Ещё раз</button>
      </div>`;
  }

  const sequence = months.map((month, index) => {
    const filled = index < round.position;
    return filled
      ? `<li data-filled="true" lang="zh-Hans">${month.hanzi}</li>`
      : `<li>${index + 1}</li>`;
  }).join('');
  const board = round.board.map((month) => {
    const index = months.indexOf(month);
    return `<button type="button" class="order-choice" data-order="${index}" lang="zh-Hans"
      ${index < round.position ? 'disabled' : ''}
      data-result="${index === round.wrong ? 'wrong' : ''}">${month.hanzi}</button>`;
  }).join('');

  return `
    <div class="hero">
      <div>
        <h2 tabindex="-1" data-focus>Поставьте месяцы по порядку</h2>
        <p>Нажимайте на карточки от января до декабря.</p>
      </div>
      <div class="example">${round.position} из ${months.length}</div>
    </div>
    <ol class="sequence" aria-label="Собранные месяцы">${sequence}</ol>
    <div class="order-board">${board}</div>
    <p class="order-feedback" role="status">${round.wrong === null ? '' : 'Нужен другой месяц. Попробуйте ещё раз.'}</p>`;
}

function render() {
  if (mode === 'study') {
    screen.innerHTML = renderStudy();
    return;
  }
  const round = rounds[mode];
  if (mode === 'dates') {
    screen.innerHTML = renderDates(round);
  } else {
    screen.innerHTML = mode === 'order' ? renderOrder(round) : renderQuiz(round);
  }
}

function focusTask() {
  screen.querySelector('[data-focus]')?.focus({ preventScroll: true });
}

nav.addEventListener('click', (event) => {
  const button = event.target.closest('[data-mode]');
  if (!button || button.dataset.mode === mode) return;
  stopAudio();
  mode = button.dataset.mode;
  if (mode !== 'study' && !rounds[mode]) rounds[mode] = newRound(mode);
  nav.querySelectorAll('[data-mode]').forEach((item) => {
    item.setAttribute('aria-pressed', String(item === button));
  });
  render();
});

screen.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const round = rounds[mode];

  if ('startDates' in button.dataset) {
    round.started = true;
    render();
    focusTask();
  } else if ('playDate' in button.dataset) {
    speak(round.questions[round.position].target);
  } else if ('play' in button.dataset) {
    speak(months[Number(button.dataset.play)]);
  } else if ('answer' in button.dataset && round.answer === null) {
    round.answer = months[Number(button.dataset.answer)];
    if (round.answer === round.questions[round.position].target) round.correct += 1;
    render();
    screen.querySelector('[data-next]').focus({ preventScroll: true });
  } else if ('next' in button.dataset) {
    stopAudio();
    round.position += 1;
    round.answer = null;
    render();
    focusTask();
  } else if ('order' in button.dataset) {
    const index = Number(button.dataset.order);
    if (index === round.position) {
      round.position += 1;
      round.wrong = null;
    } else {
      round.wrong = index;
      round.mistakes += 1;
    }
    render();
    const currentChoice = screen.querySelector(`[data-order="${index}"]:not(:disabled)`);
    const nextChoice = screen.querySelector('[data-order]:not(:disabled)');
    const focus = currentChoice || nextChoice;
    if (focus) focus.focus({ preventScroll: true });
    else focusTask();
  } else if ('repeat' in button.dataset) {
    stopAudio();
    rounds[mode] = newRound(mode);
    if (mode === 'dates') rounds[mode].started = true;
    render();
    focusTask();
  }
});

screen.addEventListener('submit', (event) => {
  if (mode !== 'dates' || !event.target.matches('.date-form')) return;
  event.preventDefault();
  const round = rounds.dates;
  if (round.answer) return;
  const fields = event.target.elements;
  const dayText = fields.day.value.trim();
  const monthText = fields.month.value.trim();
  const day = Number(dayText);
  const month = Number(monthText);

  fields.day.removeAttribute('aria-invalid');
  fields.month.removeAttribute('aria-invalid');
  const setError = (field, message) => {
    event.target.querySelector('.date-error').textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  };

  if (!/^\d{1,2}$/.test(dayText) || day < 1 || day > 31) {
    setError(fields.day, 'Введите число от 1 до 31.');
    return;
  }
  if (!/^\d{1,2}$/.test(monthText) || month < 1 || month > 12) {
    setError(fields.month, 'Введите номер месяца от 1 до 12.');
    return;
  }
  if (day > monthDays[month - 1]) {
    setError(fields.day, 'В этом месяце нет такого числа.');
    return;
  }
  const { target } = round.questions[round.position];
  round.answer = { day, month };
  if (target.day === day && target.month === month) round.correct += 1;
  render();
  screen.querySelector('[data-next]').focus({ preventScroll: true });
});

render();
