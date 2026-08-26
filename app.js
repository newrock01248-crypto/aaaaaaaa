// app.js - 구구단 1분 타임어택 로직

// Web Audio API 사운드 효과 매니저
class SoundEffectManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.15) {
    if (this.muted) return;
    this.init();
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }

  playCorrect() {
    if (this.muted) return;
    this.init();
    try {
      const now = this.ctx.currentTime;
      // 상쾌한 2화음 (E5 -> B5)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.frequency.setValueAtTime(659.25, now); // E5
      gain1.gain.setValueAtTime(0.12, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc1.connect(gain1);
      gain1.connect(this.ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.15);

      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.frequency.setValueAtTime(987.77, now + 0.08); // B5
      gain2.gain.setValueAtTime(0.15, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.25);
    } catch (e) {}
  }

  playWrong() {
    if (this.muted) return;
    this.init();
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.2);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {}
  }

  playCountdownTick() {
    this.playTone(440, 'sine', 0.08, 0.1);
  }

  playStartBeep() {
    this.playTone(880, 'triangle', 0.25, 0.2);
  }

  playGameOver() {
    if (this.muted) return;
    this.init();
    try {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C, E, G, High C
      const now = this.ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.12, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.3);
      });
    } catch (e) {}
  }
}

// 게임 상태 및 뷰 제어
class GugudanGame {
  constructor() {
    this.sound = new SoundEffectManager();
    this.TOTAL_TIME = 60; // 1분 (60초)
    this.timeLeft = this.TOTAL_TIME;
    this.timerInterval = null;
    this.isPlaying = false;

    // 점수 및 통계
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.wrongCount = 0;
    this.totalQuestions = 0;
    this.mistakes = [];

    // 현재 문제
    this.currentNum1 = 0;
    this.currentNum2 = 0;
    this.currentAnswer = 0;

    // DOM 요소 캐싱
    this.dom = {
      startScreen: document.getElementById('start-screen'),
      gameScreen: document.getElementById('game-screen'),
      resultScreen: document.getElementById('result-screen'),
      countdownOverlay: document.getElementById('countdown-overlay'),
      countdownNumber: document.getElementById('countdown-number'),
      
      soundToggleBtn: document.getElementById('sound-toggle-btn'),
      soundIcon: document.getElementById('sound-icon'),
      bestScoreDisplay: document.getElementById('best-score-display'),
      
      startBtn: document.getElementById('start-btn'),
      restartBtn: document.getElementById('restart-btn'),
      homeBtn: document.getElementById('home-btn'),

      scoreVal: document.getElementById('stat-score'),
      comboVal: document.getElementById('stat-combo'),
      comboItem: document.getElementById('stat-combo-item'),
      timerSeconds: document.getElementById('timer-seconds'),
      timerFill: document.getElementById('timer-fill'),
      
      problemCard: document.getElementById('problem-card'),
      num1Text: document.getElementById('num1-text'),
      num2Text: document.getElementById('num2-text'),
      answerInput: document.getElementById('answer-input'),

      // 결과 화면 엘리먼트
      resBadge: document.getElementById('res-badge'),
      resRank: document.getElementById('res-rank'),
      newRecordBadge: document.getElementById('new-record-badge'),
      resScore: document.getElementById('res-score'),
      resAccuracy: document.getElementById('res-accuracy'),
      resWrong: document.getElementById('res-wrong'),
      resSpeed: document.getElementById('res-speed'),
      mistakesCard: document.getElementById('mistakes-card'),
      mistakesList: document.getElementById('mistakes-list'),
      mistakesCountText: document.getElementById('mistakes-count-text')
    };

    this.initEvents();
    this.loadBestScore();
  }

  // 최고 기록 로드
  loadBestScore() {
    const best = localStorage.getItem('gugudan_best_score') || 0;
    if (this.dom.bestScoreDisplay) {
      this.dom.bestScoreDisplay.textContent = `${best}개`;
    }
    return parseInt(best, 10);
  }

  // 최고 기록 저장
  saveBestScore(score) {
    const currentBest = this.loadBestScore();
    if (score > currentBest) {
      localStorage.setItem('gugudan_best_score', score);
      this.loadBestScore();
      return true; // 신기록 달성
    }
    return false;
  }

  initEvents() {
    // 음소거 토글
    this.dom.soundToggleBtn.addEventListener('click', () => {
      this.sound.muted = !this.sound.muted;
      this.dom.soundIcon.textContent = this.sound.muted ? '🔇' : '🔊';
    });

    // 시작 버튼
    this.dom.startBtn.addEventListener('click', () => this.startCountdown());
    this.dom.restartBtn.addEventListener('click', () => this.startCountdown());
    this.dom.homeBtn.addEventListener('click', () => this.showScreen('start'));

    // 입력 필드 실시간 이벤트
    this.dom.answerInput.addEventListener('input', (e) => this.handleInput(e));
    this.dom.answerInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.submitAnswer();
      }
    });

    // 스페이스바로 시작 지원
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        if (!this.isPlaying && this.dom.countdownOverlay.classList.contains('hidden')) {
          if (!this.dom.startScreen.classList.contains('hidden')) {
            e.preventDefault();
            this.startCountdown();
          } else if (!this.dom.resultScreen.classList.contains('hidden')) {
            e.preventDefault();
            this.startCountdown();
          }
        }
      }
    });

    // 가상 키패드 이벤트
    const keypadButtons = document.querySelectorAll('.key-btn');
    keypadButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const action = btn.dataset.key;
        this.handleKeypadAction(action);
      });
    });

    // 화면 어디를 터치해도 모바일에서 입력 포커스 유지
    this.dom.gameScreen.addEventListener('click', (e) => {
      if (!e.target.classList.contains('key-btn') && !e.target.classList.contains('icon-btn')) {
        this.dom.answerInput.focus();
      }
    });
  }

  showScreen(name) {
    this.dom.startScreen.classList.add('hidden');
    this.dom.gameScreen.classList.add('hidden');
    this.dom.resultScreen.classList.add('hidden');
    this.dom.countdownOverlay.classList.add('hidden');

    if (name === 'start') {
      this.dom.startScreen.classList.remove('hidden');
      this.loadBestScore();
    } else if (name === 'game') {
      this.dom.gameScreen.classList.remove('hidden');
    } else if (name === 'result') {
      this.dom.resultScreen.classList.remove('hidden');
    }
  }

  // 3, 2, 1 카운트다운 시작
  startCountdown() {
    this.sound.init(); // 브라우저 AudioContext 언락
    this.showScreen('game');
    this.dom.countdownOverlay.classList.remove('hidden');

    let count = 3;
    this.dom.countdownNumber.textContent = count;
    this.dom.countdownNumber.style.animation = 'none';
    void this.dom.countdownNumber.offsetWidth; // trigger reflow
    this.dom.countdownNumber.style.animation = 'countPop 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    this.sound.playCountdownTick();

    const countInterval = setInterval(() => {
      count--;
      if (count > 0) {
        this.dom.countdownNumber.textContent = count;
        this.dom.countdownNumber.style.animation = 'none';
        void this.dom.countdownNumber.offsetWidth;
        this.dom.countdownNumber.style.animation = 'countPop 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        this.sound.playCountdownTick();
      } else if (count === 0) {
        this.dom.countdownNumber.textContent = 'START!';
        this.dom.countdownNumber.style.animation = 'none';
        void this.dom.countdownNumber.offsetWidth;
        this.dom.countdownNumber.style.animation = 'countPop 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        this.sound.playStartBeep();
      } else {
        clearInterval(countInterval);
        this.dom.countdownOverlay.classList.add('hidden');
        this.startGame();
      }
    }, 900);
  }

  // 게임 본격 시작
  startGame() {
    this.isPlaying = true;
    this.timeLeft = this.TOTAL_TIME;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.wrongCount = 0;
    this.totalQuestions = 0;
    this.mistakes = [];

    this.updateStatsUI();
    this.updateTimerUI();
    this.generateProblem();

    this.dom.answerInput.value = '';
    this.dom.answerInput.focus();

    // 1초 단위 타이머
    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      this.timeLeft--;
      this.updateTimerUI();

      if (this.timeLeft <= 0) {
        this.endGame();
      }
    }, 1000);
  }

  // 문제 생성 (2~9단)
  generateProblem() {
    let n1, n2;
    // 바로 직전 문제와 동일하지 않게 생성
    do {
      n1 = Math.floor(Math.random() * 8) + 2; // 2 ~ 9
      n2 = Math.floor(Math.random() * 9) + 1; // 1 ~ 9
    } while (n1 === this.currentNum1 && n2 === this.currentNum2);

    this.currentNum1 = n1;
    this.currentNum2 = n2;
    this.currentAnswer = n1 * n2;

    this.dom.num1Text.textContent = n1;
    this.dom.num2Text.textContent = n2;
    this.dom.answerInput.value = '';
    this.dom.answerInput.focus();
  }

  // 가상 키패드 조작
  handleKeypadAction(action) {
    if (!this.isPlaying) return;

    if (action === 'backspace') {
      this.dom.answerInput.value = this.dom.answerInput.value.slice(0, -1);
    } else if (action === 'enter') {
      this.submitAnswer();
    } else if (action >= '0' && action <= '9') {
      if (this.dom.answerInput.value.length < 3) {
        this.dom.answerInput.value += action;
        this.checkAutoSubmit();
      }
    }
  }

  // 입력창 입력 감지
  handleInput(e) {
    if (!this.isPlaying) return;
    // 숫자 이외의 문자 제거
    this.dom.answerInput.value = this.dom.answerInput.value.replace(/[^0-9]/g, '');
    this.checkAutoSubmit();
  }

  // 쾌속 타임어택을 위한 자동 정답 감지
  checkAutoSubmit() {
    const val = this.dom.answerInput.value.trim();
    if (val === '') return;

    const numVal = parseInt(val, 10);

    // 입력한 숫자가 정답과 일치하면 즉시 자동 제출
    if (numVal === this.currentAnswer) {
      this.onCorrect();
    } 
    // 만약 정답 자리수(보통 1자리~2자리)보다 더 많이 입력했거나 자릿수가 찼는데 틀렸다면 엔터 없이도 빠른 피드백?
    // 하지만 2자리 수(예: 24) 입력 시 첫 글자 '2'를 쳤을 때 오답 처리되면 안 되므로
    // 정답과 문자열 길이가 같고 값이 다를 때는, 혹시 수정할 수 있도록 기다리되 자릿수 3자리가 되면 오답 판정
    else if (val.length >= 3) {
      this.onWrong(numVal);
    }
  }

  // 엔터 키 등으로 수동 제출 시
  submitAnswer() {
    if (!this.isPlaying) return;
    const val = this.dom.answerInput.value.trim();
    if (val === '') return;

    const numVal = parseInt(val, 10);
    if (numVal === this.currentAnswer) {
      this.onCorrect();
    } else {
      this.onWrong(numVal);
    }
  }

  // 정답 처리
  onCorrect() {
    this.score++;
    this.combo++;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
    this.totalQuestions++;

    this.sound.playCorrect();

    // 정답 애니메이션
    this.dom.problemCard.classList.remove('wrong');
    this.dom.problemCard.classList.add('correct');
    setTimeout(() => {
      this.dom.problemCard.classList.remove('correct');
    }, 200);

    this.updateStatsUI();
    this.generateProblem();
  }

  // 오답 처리
  onWrong(userVal) {
    this.wrongCount++;
    this.combo = 0;
    this.totalQuestions++;

    // 오답 기록 저장
    this.mistakes.push({
      num1: this.currentNum1,
      num2: this.currentNum2,
      userAns: isNaN(userVal) ? '?' : userVal,
      correctAns: this.currentAnswer
    });

    this.sound.playWrong();

    // 오답 흔들림 애니메이션
    this.dom.problemCard.classList.remove('correct');
    this.dom.problemCard.classList.add('wrong');
    setTimeout(() => {
      this.dom.problemCard.classList.remove('wrong');
    }, 300);

    this.updateStatsUI();
    this.generateProblem();
  }

  // 스탯 UI 업데이트
  updateStatsUI() {
    this.dom.scoreVal.textContent = this.score;
    this.dom.comboVal.textContent = this.combo;

    if (this.combo >= 3) {
      this.dom.comboVal.classList.add('active');
    } else {
      this.dom.comboVal.classList.remove('active');
    }
  }

  // 타이머 UI 업데이트
  updateTimerUI() {
    this.dom.timerSeconds.textContent = `${this.timeLeft}초`;
    const percentage = (this.timeLeft / this.TOTAL_TIME) * 100;
    this.dom.timerFill.style.width = `${percentage}%`;

    // 10초 이하 위험 경고 표시
    if (this.timeLeft <= 10) {
      this.dom.timerFill.classList.add('danger');
      this.dom.timerSeconds.classList.add('danger');
    } else {
      this.dom.timerFill.classList.remove('danger');
      this.dom.timerSeconds.classList.remove('danger');
    }
  }

  // 게임 종료
  endGame() {
    this.isPlaying = false;
    clearInterval(this.timerInterval);

    this.sound.playGameOver();

    // 결과 계산
    const isNewRecord = this.saveBestScore(this.score);
    const accuracy = this.totalQuestions > 0 
      ? Math.round((this.score / this.totalQuestions) * 100) 
      : 0;
    
    // 초당 풀이 속도(초/문제)
    const speed = this.score > 0 
      ? (60 / this.score).toFixed(1) 
      : '-';

    // 랭크 및 뱃지 판정
    let rankInfo = { badge: '🌱', title: '구구단 새싹' };
    if (this.score >= 50) {
      rankInfo = { badge: '🏆', title: '구구단 신 (God)' };
    } else if (this.score >= 40) {
      rankInfo = { badge: '👑', title: '구구단 마스터' };
    } else if (this.score >= 30) {
      rankInfo = { badge: '⚡', title: '번개 암산왕' };
    } else if (this.score >= 20) {
      rankInfo = { badge: '⭐', title: '구구단 달인' };
    } else if (this.score >= 10) {
      rankInfo = { badge: '🎯', title: '구구단 실력자' };
    }

    // UI 반영
    this.dom.resBadge.textContent = rankInfo.badge;
    this.dom.resRank.textContent = rankInfo.title;
    this.dom.resScore.textContent = `${this.score}개`;
    this.dom.resAccuracy.textContent = `${accuracy}%`;
    this.dom.resWrong.textContent = `${this.wrongCount}개`;
    this.dom.resSpeed.textContent = speed !== '-' ? `${speed}초` : '-';

    // 신기록 뱃지 표시
    if (isNewRecord && this.score > 0) {
      this.dom.newRecordBadge.classList.remove('hidden');
    } else {
      this.dom.newRecordBadge.classList.add('hidden');
    }

    // 오답 노트 렌더링
    if (this.mistakes.length > 0) {
      this.dom.mistakesCard.classList.remove('hidden');
      this.dom.mistakesCountText.textContent = `총 ${this.mistakes.length}개`;
      this.dom.mistakesList.innerHTML = this.mistakes.map(m => `
        <div class="mistake-tag">
          <span>${m.num1} × ${m.num2} =</span>
          <span class="wrong-ans">${m.userAns}</span>
          <span class="correct-ans">${m.correctAns}</span>
        </div>
      `).join('');
    } else {
      this.dom.mistakesCard.classList.add('hidden');
    }

    // 결과 화면 전환
    this.showScreen('result');

    // 폭죽 효과 (20개 이상 또는 신기록 달성 시)
    if (this.score >= 20 || isNewRecord) {
      if (window.confetti) {
        window.confetti.start(4000);
      }
    }
  }
}

// DOM 준비 완료 시 게임 인스턴스 생성
document.addEventListener('DOMContentLoaded', () => {
  window.game = new GugudanGame();
});
