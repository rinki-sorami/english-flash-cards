'use strict';

const sourceInput = document.getElementById('source-input');
const loadButton = document.getElementById('load-button');
const clearButton = document.getElementById('clear-button');
const inputErrors = document.getElementById('input-errors');
const loadStatus = document.getElementById('load-status');

const questionWord = document.getElementById('question-word');
const questionSentence = document.getElementById('question-sentence');
const weblioLink = document.getElementById('weblio-link');
const eijiroLink = document.getElementById('eijiro-link');
const wordAudioButton = document.getElementById('word-audio-button');
const sentenceAudioButton = document.getElementById('sentence-audio-button');
const toggleSentenceButton = document.getElementById('toggle-sentence-button');
const okButton = document.getElementById('ok-button');
const ngButton = document.getElementById('ng-button');
const questionStatus = document.getElementById('question-status');

const learnedList = document.getElementById('learned-list');
const pendingList = document.getElementById('pending-list');
const learnedCount = document.getElementById('learned-count');
const pendingCount = document.getElementById('pending-count');

const volumeControl = document.getElementById('volume-control');
const volumeValue = document.getElementById('volume-value');
const rateControl = document.getElementById('rate-control');
const rateValue = document.getElementById('rate-value');
const voiceSelect = document.getElementById('voice-select');

let rows = [];
let questions = [];
let currentQuestion = null;
let voices = [];
let sentenceVisible = false;

function getSelectedLanguage() {
  const selected = document.querySelector(
    'input[name="voice-language"]:checked'
  );

  return selected ? selected.value : 'en-US';
}

function getSelectedVoice() {
  return voices.find(
    (voice) => voice.name === voiceSelect.value
  ) || null;
}

function speak(text) {
  if (!text || !('speechSynthesis' in window)) {
    questionStatus.textContent =
      'このブラウザでは音声読み上げを利用できません。';

    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.rate = Number(rateControl.value);
  utterance.volume = Number(volumeControl.value);
  utterance.lang = getSelectedLanguage();

  const voice = getSelectedVoice();

  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }

  window.speechSynthesis.speak(utterance);
}

function refreshVoiceOptions() {
  const language = getSelectedLanguage();
  const previousName = voiceSelect.value;

  const matchingVoices = voices.filter(
    (voice) =>
      voice.lang.toLowerCase() === language.toLowerCase()
  );

  voiceSelect.replaceChildren();

  const defaultOption = document.createElement('option');

  defaultOption.value = '';
  defaultOption.textContent = '既定の音声';

  voiceSelect.appendChild(defaultOption);

  matchingVoices.forEach((voice) => {
    const option = document.createElement('option');

    option.value = voice.name;

    option.textContent =
      `${voice.name} (${voice.lang})` +
      `${voice.localService ? '' : ' [online]'}`;

    voiceSelect.appendChild(option);
  });

  if (
    matchingVoices.some(
      (voice) => voice.name === previousName
    )
  ) {
    voiceSelect.value = previousName;
  } else if (matchingVoices.length > 0) {
    const preferred =
      matchingVoices.find((voice) => voice.default) ||
      matchingVoices[0];

    voiceSelect.value = preferred.name;
  }
}

function updateCounts() {
  learnedCount.textContent =
    `${learnedList.children.length}行`;

  pendingCount.textContent =
    `${pendingList.children.length}行`;
}

function insertRowInOrder(list, row) {
  const item = row.listItem;

  const nextItem = Array.from(list.children).find(
    (existing) =>
      Number(existing.dataset.rowIndex) > row.index
  );

  if (nextItem) {
    list.insertBefore(item, nextItem);
  } else {
    list.appendChild(item);
  }
}

function moveRowToLearned(row) {
  if (row.learned) {
    return;
  }

  row.learned = true;

  insertRowInOrder(learnedList, row);

  updateCounts();
}

function updateRowCompletion(row) {
  if (
    row.words.length > 0 &&
    row.words.every(
      (word) => word.remembered === true
    )
  ) {
    moveRowToLearned(row);
  }
}

function getUnaskedQuestions() {
  return questions.filter(
    (question) => !question.asked
  );
}

function finishQuestions() {
  currentQuestion = null;

  questionWord.textContent =
    'すべての出題が完了しました。';

  questionSentence.textContent = '';

  questionSentence.classList.remove('visible');

  weblioLink.removeAttribute('href');
  eijiroLink.removeAttribute('href');

  wordAudioButton.disabled = true;
  sentenceAudioButton.disabled = true;
  toggleSentenceButton.disabled = true;
  okButton.disabled = true;
  ngButton.disabled = true;

  questionStatus.textContent =
    '全単語の出題が完了しました。2周目の出題はありません。';
}

function showNextQuestion() {
  const remaining = getUnaskedQuestions();

  if (remaining.length === 0) {
    finishQuestions();
    return;
  }

  const randomIndex = Math.floor(
    Math.random() * remaining.length
  );

  currentQuestion = remaining[randomIndex];

  currentQuestion.asked = true;

  questionWord.textContent =
    currentQuestion.word;

  questionSentence.textContent =
    currentQuestion.row.sentence;

  questionSentence.classList.remove('visible');

  sentenceVisible = false;

  weblioLink.href =
    `https://ejje.weblio.jp/content/${encodeURIComponent(currentQuestion.word)}`;

  eijiroLink.href =
    `https://eow.alc.co.jp/search?q=${encodeURIComponent(currentQuestion.word)}`;

  wordAudioButton.disabled = false;
  sentenceAudioButton.disabled = false;
  toggleSentenceButton.disabled = false;
  okButton.disabled = false;
  ngButton.disabled = false;

  toggleSentenceButton.textContent = '英文を表示';

  questionStatus.textContent =
    `残り ${remaining.length} 語（今回を含む）`;

  speak(currentQuestion.word);
}

function respond(remembered) {
  if (!currentQuestion) {
    return;
  }

  const answered = currentQuestion;

  answered.remembered = remembered;

  updateRowCompletion(answered.row);

  showNextQuestion();
}

function resetQuestionArea() {
  currentQuestion = null;

  questionWord.textContent =
    'ここに英単語が表示されます';

  questionSentence.textContent = '';

  questionSentence.classList.remove('visible');

  weblioLink.removeAttribute('href');
  eijiroLink.removeAttribute('href');

  wordAudioButton.disabled = true;
  sentenceAudioButton.disabled = true;
  toggleSentenceButton.disabled = true;
  okButton.disabled = true;
  ngButton.disabled = true;

  toggleSentenceButton.textContent = '英文を表示';

  questionStatus.textContent =
    '対象群を読み込んでください。';
}

function parseInput(text) {
  const parsedRows = [];
  const errors = [];

  const lines = text.split(/\r?\n/);

  lines.forEach((line, lineIndex) => {
    if (line.trim() === '') {
      return;
    }

    const fields = line.split('\t');

    const sentence = (fields.shift() || '').trim();

    const words = fields
      .map((field) => field.trim())
      .filter((word) => /[A-Za-z]/.test(word));

    if (words.length === 0) {
      errors.push(
        `${lineIndex + 1}行目：英単語がありません。該当する英文：${sentence || '（英文欄が空です）'}`
      );

      return;
    }

    parsedRows.push({
      index: lineIndex,
      raw: line,
      sentence,
      learned: false,

      words: words.map((word, wordIndex) => ({
        id: `${lineIndex}-${wordIndex}`,
        word,
        asked: false,
        remembered: null
      }))
    });
  });

  return {
    parsedRows,
    errors
  };
}

function loadSource() {
  inputErrors.textContent = '';
  loadStatus.textContent = '';

  const result = parseInput(sourceInput.value);

  if (result.errors.length > 0) {
    inputErrors.textContent =
      result.errors.join('\n');
  }

  if (result.parsedRows.length === 0) {
    if (result.errors.length === 0) {
      inputErrors.textContent =
        '英単語がありません。英文と TAB 区切りの英単語を入力してください。';
    }

    return;
  }

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  rows = result.parsedRows;

  questions = [];

  learnedList.replaceChildren();
  pendingList.replaceChildren();

  rows.forEach((row) => {
    const item = document.createElement('li');

    item.textContent = row.raw;

    item.dataset.rowIndex =
      String(row.index);

    row.listItem = item;

    pendingList.appendChild(item);

    row.words.forEach((word) => {
      word.row = row;

      questions.push(word);
    });
  });

  updateCounts();

  showNextQuestion();

  const wordCount = questions.length;

  loadStatus.textContent =
    `${rows.length}行、${wordCount}語を読み込みました。`;
}

loadButton.addEventListener(
  'click',
  loadSource
);

clearButton.addEventListener('click', () => {
  sourceInput.value = '';

  inputErrors.textContent = '';
  loadStatus.textContent = '';
});

toggleSentenceButton.addEventListener(
  'click',
  () => {
    if (!currentQuestion) {
      return;
    }

    sentenceVisible = !sentenceVisible;

    questionSentence.classList.toggle(
      'visible',
      sentenceVisible
    );

    toggleSentenceButton.textContent =
      sentenceVisible ? '英文を隠す' : '英文を表示';
  }
);

wordAudioButton.addEventListener('click', () => {
  if (currentQuestion) {
    speak(currentQuestion.word);
  }
});

sentenceAudioButton.addEventListener('click', () => {
  if (currentQuestion) {
    speak(currentQuestion.row.sentence);
  }
});

okButton.addEventListener('click', () => {
  respond(true);
});

ngButton.addEventListener('click', () => {
  respond(false);
});

volumeControl.addEventListener('input', () => {
  volumeValue.value =
    Number(volumeControl.value).toFixed(1);

  volumeValue.textContent =
    volumeValue.value;
});

rateControl.addEventListener('input', () => {
  rateValue.value =
    Number(rateControl.value).toFixed(1);

  rateValue.textContent =
    rateValue.value;
});

document
  .querySelectorAll('input[name="voice-language"]')
  .forEach((radio) => {
    radio.addEventListener(
      'change',
      refreshVoiceOptions
    );
  });

voiceSelect.addEventListener('change', () => {
  // 選択した音声は次回の読み上げから適用されます。
});

if ('speechSynthesis' in window) {
  voices = window.speechSynthesis.getVoices();

  refreshVoiceOptions();

  window.speechSynthesis.addEventListener(
    'voiceschanged',
    () => {
      voices = window.speechSynthesis.getVoices();

      refreshVoiceOptions();
    }
  );
} else {
  voiceSelect.disabled = true;

  questionStatus.textContent =
    'このブラウザでは SpeechSynthesis を利用できません。';
}

resetQuestionArea();

volumeValue.value =
  Number(volumeControl.value).toFixed(1);

volumeValue.textContent =
  volumeValue.value;

rateValue.value =
  Number(rateControl.value).toFixed(1);

rateValue.textContent =
  rateValue.value;