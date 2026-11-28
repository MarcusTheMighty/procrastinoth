document.addEventListener('DOMContentLoaded', () => {
  const segments = document.querySelectorAll('.story-segment');
  const buttons = document.querySelectorAll('button[data-function]');
  const focusBar = document.getElementById('focus-bar');
  const focusValue = document.getElementById('focus-value');
  const timeValue = document.getElementById('time-value');
  const breakValue = document.getElementById('break-value');

  const START_FOCUS = 70;
  const START_TIME = 480; // minutes (8 hours until the deadline)
  const SECRET_FOCUS = 80; // finish with Focus at or above this to reach the secret ending

  let focus = START_FOCUS;
  let timeLeft = START_TIME;
  let breakCount = 0;

  // Per-choice deltas, keyed by the button's data-function value.
  // focus: Focus change from the choice. time: in-game minutes the choice costs.
  const CHOICE_DELTAS = {
    // Intro navigation: no cost, the story has not started yet.
    intro2: { focus: 0, time: 0 },
    intro3: { focus: 0, time: 0 },
    intro4: { focus: 0, time: 0 },
    startStory: { focus: 0, time: 0 },
    // Coding and staying focused build Focus.
    segment1: { focus: 8, time: 30 }, // Start coding immediately.
    segment4: { focus: 10, time: 30 }, // Stay focused and continue coding.
    segment19: { focus: 10, time: 30 }, // Push through and keep coding.
    segment7: { focus: 5, time: 30 }, // Return to coding.
    segment10: { focus: 5, time: 30 }, // Return to coding.
    segment15: { focus: 5, time: 30 }, // Close social media and return to coding.
    segment17: { focus: 5, time: 30 }, // Close the articles and return to coding.
    segment22: { focus: 5, time: 30 }, // Close YouTube and return to coding.
    segment24: { focus: 5, time: 30 }, // Return to coding.
    segment27: { focus: 5, time: 30 }, // Return to your usual coding method.
    segment29: { focus: 5, time: 30 }, // Return to coding.
    segment31: { focus: 5, time: 30 }, // Get up and start coding immediately.
    // Research and organizing are neutral: they cost time but little Focus.
    segment3: { focus: -5, time: 30 }, // Research productivity techniques.
    segment6: { focus: -5, time: 30 }, // Read a productivity article.
    segment11: { focus: -5, time: 60 }, // Continue researching.
    segment18: { focus: 0, time: 30 }, // Organize your workspace.
    segment26: { focus: 0, time: 30 }, // Keep trying to implement new techniques.
    segment30: { focus: 0, time: 30 }, // Organize your notes.
    // Distractions drain Focus and eat the most time.
    segment5: { focus: -15, time: 60 }, // Check social media quickly.
    segment8: { focus: -15, time: 120 }, // Watch a YouTube video.
    segment12: { focus: -15, time: 120 }, // Take a short nap.
    segment14: { focus: -15, time: 60 }, // Check your phone for notifications.
    segment16: { focus: -12, time: 60 }, // Watch a video on time management.
    segment23: { focus: -15, time: 60 }, // Read comments on the video.
    // Breaks: good ones restore a little Focus, aimless ones cost Focus.
    segment2: { focus: -10, time: 30 }, // Take a quick break first.
    segment13: { focus: -10, time: 30 }, // Take another break.
    segment20: { focus: -10, time: 30 }, // Take another short break.
    segment28: { focus: -10, time: 30 }, // Take a short break.
    segment9: { focus: 5, time: 30 }, // Make a cup of coffee.
    segment21: { focus: 5, time: 30 }, // Stretch and do some exercises.
    segment25: { focus: 5, time: 30 }, // Make another cup of coffee.
    segment32: { focus: 5, time: 30 }, // Have a cup of coffee first.
    // Endings and loop navigation: no delta of their own.
    finishCoding: { focus: 0, time: 0 },
    procrastinationLoop: { focus: 0, time: 0 },
    escapeLoop: { focus: 0, time: 0 },
    restartStory: { focus: 0, time: 0 }
  };

  // Choices that count as taking a break, for the HUD counter.
  const BREAK_CHOICES = new Set([
    'segment2', 'segment9', 'segment13', 'segment20',
    'segment21', 'segment25', 'segment28', 'segment32'
  ]);

  function formatTime(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h + 'h ' + String(m).padStart(2, '0') + 'm';
  }

  function updateHUD() {
    if (!focusBar || !focusValue || !timeValue || !breakValue) return;
    const shownFocus = Math.max(focus, 0);
    focusBar.style.width = shownFocus + '%';
    focusBar.style.backgroundColor =
      focus >= 50 ? '#1e88e5' : (focus >= 30 ? '#e67e22' : '#c0392b');
    focusValue.textContent = shownFocus;
    timeValue.textContent = formatTime(Math.max(timeLeft, 0));
    breakValue.textContent = breakCount;
  }

  function showSegment(id) {
    segments.forEach(segment => {
      segment.classList.remove('active');
    });
    document.getElementById(id).classList.add('active');
  }

  function resetGame() {
    focus = START_FOCUS;
    timeLeft = START_TIME;
    breakCount = 0;
    updateHUD();
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const functionName = button.getAttribute('data-function');
      changeSegment(functionName);
    });
  });

  function changeSegment(functionName) {
    // Restart: reset all state and go back to the intro.
    if (functionName === 'restartStory') {
      resetGame();
      showSegment('intro1');
      return;
    }

    // Loop escape: chance scales with Focus instead of a flat dice roll.
    // chance = 0.3 + Focus / 200, capped at 0.8. A failed escape costs 10 Focus.
    if (functionName === 'escapeLoop') {
      const chance = Math.min(0.3 + focus / 200, 0.8);
      if (Math.random() < chance) {
        breakCount = Math.max(breakCount - 1, 0); // reward: reduce break count
        updateHUD();
        showSegment('start');
      } else {
        focus = Math.max(focus - 10, 0);
        updateHUD();
        if (focus <= 0) {
          showSegment('failure');
          return;
        }
        showSegment('procrastination-loop');
      }
      return;
    }

    // Apply this choice's Focus and time deltas.
    const delta = CHOICE_DELTAS[functionName] || { focus: 0, time: 0 };
    focus = Math.min(Math.max(focus + delta.focus, 0), 100);
    timeLeft = Math.max(timeLeft - delta.time, 0);
    if (BREAK_CHOICES.has(functionName)) breakCount++;
    updateHUD();

    // Out of Focus or out of time: the project is incomplete.
    if (focus <= 0 || timeLeft <= 0) {
      showSegment('failure');
      return;
    }

    switch (functionName) {
      case 'intro2':
        showSegment('intro2');
        break;
      case 'intro3':
        showSegment('intro3');
        break;
      case 'intro4':
        showSegment('intro4');
        break;
      case 'startStory':
        showSegment('start');
        break;
      case 'segment1':
        showSegment('segment1');
        break;
      case 'segment2':
        showSegment('segment2');
        break;
      case 'segment3':
        showSegment('segment3');
        break;
      case 'segment4':
        showSegment('segment4');
        break;
      case 'segment5':
        showSegment('segment5');
        break;
      case 'segment6':
        showSegment('segment6');
        break;
      case 'segment7':
        showSegment('segment7');
        break;
      case 'segment8':
        showSegment('segment8');
        break;
      case 'segment9':
        showSegment('segment9');
        break;
      case 'segment10':
        showSegment('segment10');
        break;
      case 'segment11':
        showSegment('segment11');
        break;
      case 'segment12':
        showSegment('segment12');
        break;
      case 'segment13':
        showSegment('segment13');
        break;
      case 'segment14':
        showSegment('segment14');
        break;
      case 'segment15':
        showSegment('segment15');
        break;
      case 'segment16':
        showSegment('segment16');
        break;
      case 'segment17':
        showSegment('segment17');
        break;
      case 'segment18':
        showSegment('segment18');
        break;
      case 'segment19':
        showSegment('segment19');
        break;
      case 'segment20':
        showSegment('segment20');
        break;
      case 'segment21':
        showSegment('segment21');
        break;
      case 'segment22':
        showSegment('segment22');
        break;
      case 'segment23':
        showSegment('segment23');
        break;
      case 'segment24':
        showSegment('segment24');
        break;
      case 'segment25':
        showSegment('segment25');
        break;
      case 'segment26':
        showSegment('segment26');
        break;
      case 'segment27':
        showSegment('segment27');
        break;
      case 'segment28':
        showSegment('segment28');
        break;
      case 'segment29':
        showSegment('segment29');
        break;
      case 'segment30':
        showSegment('segment30');
        break;
      case 'segment31':
        showSegment('segment31');
        break;
      case 'segment32':
        showSegment('segment32');
        break;
      case 'finishCoding':
        // Finish with Focus at or above 80 to banish Procrastinoth completely.
        if (focus >= SECRET_FOCUS) {
          showSegment('secret-ending');
        } else {
          showSegment('success');
        }
        break;
      case 'procrastinationLoop':
        showSegment('procrastination-loop');
        break;
      default:
        showSegment('start');
        break;
    }
  }

  updateHUD();
});
