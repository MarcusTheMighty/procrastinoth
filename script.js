document.addEventListener('DOMContentLoaded', () => {
  const segments = document.querySelectorAll('.story-segment');
  const buttons = document.querySelectorAll('button[data-function]');
  const focusBar = document.getElementById('focus-bar');
  const focusValue = document.getElementById('focus-value');
  const timeValue = document.getElementById('time-value');
  const breakValue = document.getElementById('break-value');
  const progressValue = document.getElementById('progress-value');
  const storyStrip = document.getElementById('story-strip');

  const START_FOCUS = 70;
  const START_TIME = 360; // minutes (6 hours until the deadline)
  const SECRET_FOCUS = 80; // finish with Focus at or above this, on a clean
  // run (never fell into the loop), to reach the secret ending
  const LINES_NEEDED = 100; // lines of code written before a finish counts
  // as a real finish; finishing earlier submits a half-finished project

  let focus = START_FOCUS;
  let timeLeft = START_TIME;
  let breakCount = 0;
  let linesWritten = 0;
  let loopEntries = 0;
  let seg13Uses = 0; // how often the player has taken the segment13 break:
  // its Focus cost escalates with each use (see changeSegment)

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
    segment15: { focus: 5, time: 30 }, // Close the tab and get back to it.
    segment17: { focus: 5, time: 30 }, // Close the articles. Back to work.
    segment22: { focus: 5, time: 30 }, // Close YouTube and get on with it.
    segment24: { focus: 5, time: 30 }, // Leave the chat and write code.
    segment27: { focus: 5, time: 30 }, // Go back to what you know works.
    segment29: { focus: 5, time: 30 }, // Stop researching and type.
    segment31: { focus: 5, time: 30 }, // Get up and write the next line.
    // Jumping straight back in right after a break: still scattered, so
    // it costs a little Focus instead of restoring it.
    segment7: { focus: -3, time: 30 }, // Sit back down and try to focus.
    segment10: { focus: 5, time: 30 }, // Enough reading. Open the editor.
    // Productive-looking traps: priced like distractions. Organizing,
    // researching, and tutorial-watching feel like work, but they eat
    // the same Focus and time as the obvious distractions do.
    segment3: { focus: -10, time: 60 }, // Research productivity techniques.
    segment6: { focus: -10, time: 30 }, // Read a productivity article.
    segment11: { focus: -10, time: 60 }, // Continue researching.
    segment18: { focus: -10, time: 30 }, // Organize your workspace.
    segment26: { focus: -10, time: 30 }, // Keep trying to implement new techniques.
    segment30: { focus: -10, time: 30 }, // Organize your notes.
    segment33: { focus: -12, time: 60 }, // Watch a tutorial on the framework first.
    segment34: { focus: -10, time: 30 }, // Reorganize your desk so you can focus.
    segment35: { focus: -10, time: 60 }, // Read one more article about the best setup.
    segment36: { focus: -10, time: 30 }, // Check the project requirements doc again.
    segment37: { focus: -10, time: 30 }, // Tidy your files before you start.
    // Distractions drain Focus and eat the most time.
    segment5: { focus: -15, time: 60 }, // Check social media quickly.
    segment8: { focus: -15, time: 120 }, // Watch a YouTube video.
    segment12: { focus: -15, time: 120 }, // Take a short nap.
    segment14: { focus: -15, time: 60 }, // Check your phone for notifications.
    segment16: { focus: -12, time: 60 }, // Watch a video on time management.
    segment23: { focus: -15, time: 60 }, // Read comments on the video.
    // Breaks: good ones restore a little Focus, aimless ones cost Focus.
    // A real break (stretch) is the right call after a scattered return.
    segment2: { focus: -10, time: 30 }, // Take a quick break first.
    segment13: { focus: -10, time: 30 }, // Take another break.
    segment20: { focus: -10, time: 30 }, // Take another short break.
    segment28: { focus: -10, time: 30 }, // Take a short break.
    segment9: { focus: 5, time: 30 }, // Make a cup of coffee.
    segment21: { focus: 8, time: 30 }, // Stretch and do some exercises.
    segment25: { focus: 5, time: 30 }, // Make another cup of coffee.
    segment32: { focus: 5, time: 30 }, // Have a cup of coffee first.
    // Endings and loop navigation: no delta of their own, except the loop
    // escape, which costs 60 minutes per attempt, and entering the loop,
    // which costs 5 Focus: the loop is a punishment, not a free reset.
    finishCoding: { focus: 0, time: 0 },
    procrastinationLoop: { focus: -5, time: 0 },
    escapeLoop: { focus: 0, time: 60 },
    restartStory: { focus: 0, time: 0 }
  };

  // Lines of code written by each coding choice. The finish only counts
  // as a real finish once LINES_NEEDED lines are written.
  const CODING_LINES = {
    segment1: 25,
    segment4: 30,
    segment7: 20,
    segment10: 20,
    segment15: 20,
    segment17: 20,
    segment19: 30,
    segment22: 20,
    segment24: 20,
    segment27: 20,
    segment29: 20,
    segment31: 25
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
    if (progressValue) progressValue.textContent = linesWritten;
    // Live game state for the creature visuals: the title sketch's glow
    // breathes with Focus, and the story strip flares when a choice
    // costs Focus (see PROC_FLARE_AT in changeSegment).
    window.PROC_FOCUS = focus;
    updateFinishButtons();
  }

  // The Finish button says what it really is: submitting early means
  // submitting unfinished work, and the label says so.
  function updateFinishButtons() {
    buttons.forEach(function (b) {
      if (b.getAttribute('data-function') === 'finishCoding') {
        b.textContent = linesWritten >= LINES_NEEDED
          ? 'Finish your project.'
          : 'Submit what you have.';
      }
    });
  }

  // The live strip under the HUD shows on the story, not on the title
  // screen (which has the full monster sketch) or the endings (which
  // have their own scenes).
  const STRIP_HIDDEN = new Set([
    'intro1', 'failure', 'success', 'secret-ending',
    'half-finished', 'procrastination-loop'
  ]);

  function showSegment(id) {
    segments.forEach(segment => {
      segment.classList.remove('active');
    });
    document.getElementById(id).classList.add('active');
    if (storyStrip) {
      storyStrip.style.display = STRIP_HIDDEN.has(id) ? 'none' : 'block';
    }
  }

  function resetGame() {
    focus = START_FOCUS;
    timeLeft = START_TIME;
    breakCount = 0;
    linesWritten = 0;
    loopEntries = 0;
    seg13Uses = 0;
    updateHUD();
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const functionName = button.getAttribute('data-function');
      changeSegment(functionName);
    });
  });

  function changeSegment(functionName) {
    // Restart: reset all state and go straight to the start of the
    // battle, skipping the intro title screen. A fresh page load
    // still shows the intro; only the restart action skips it.
    if (functionName === 'restartStory') {
      resetGame();
      showSegment('start');
      return;
    }

    // Loop escape: chance scales with Focus instead of a flat dice roll.
    // chance = 0.3 + Focus / 200, capped at 0.8. Every attempt costs
    // 60 minutes and a failed escape costs 10 Focus, so the loop eats
    // the deadline as well as Focus.
    if (functionName === 'escapeLoop') {
      timeLeft = Math.max(timeLeft - CHOICE_DELTAS.escapeLoop.time, 0);
      const chance = Math.min(0.3 + focus / 200, 0.8);
      if (Math.random() < chance) {
        breakCount = Math.max(breakCount - 1, 0); // reward: reduce break count
        updateHUD();
        if (timeLeft <= 0) {
          showSegment('failure');
          return;
        }
        showSegment('start');
      } else {
        focus = Math.max(focus - 10, 0);
        window.PROC_FLARE_AT = Date.now(); // the loop holds: the creature feeds
        updateHUD();
        if (focus <= 0 || timeLeft <= 0) {
          showSegment('failure');
          return;
        }
        showSegment('procrastination-loop');
      }
      return;
    }

    // Apply this choice's Focus and time deltas. The segment13 break
    // escalates: -10 the first time, then -15, -20, -25, so the
    // break-then-code grind can no longer run forever at zero cost.
    // (The code's +10 refund stays; the break itself gets dearer.)
    let delta = CHOICE_DELTAS[functionName] || { focus: 0, time: 0 };
    if (functionName === 'segment13') {
      delta = { focus: -(10 + 5 * seg13Uses), time: 30 };
      seg13Uses++;
    }
    focus = Math.min(Math.max(focus + delta.focus, 0), 100);
    timeLeft = Math.max(timeLeft - delta.time, 0);
    if (CODING_LINES[functionName]) linesWritten += CODING_LINES[functionName];
    if (BREAK_CHOICES.has(functionName)) breakCount++;
    // A choice that costs Focus is the creature feeding: stamp the
    // time so the story strip can flare its eyes briefly.
    if (delta.focus < 0) window.PROC_FLARE_AT = Date.now();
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
      case 'segment33':
        showSegment('segment33');
        break;
      case 'segment34':
        showSegment('segment34');
        break;
      case 'segment35':
        showSegment('segment35');
        break;
      case 'segment36':
        showSegment('segment36');
        break;
      case 'segment37':
        showSegment('segment37');
        break;
      case 'finishCoding':
        // Finishing early submits a half-finished project. A full finish
        // with high Focus on a run that never fell into the loop reaches
        // the secret ending; any other full finish is the success ending.
        // No threshold is shown to the player anywhere.
        if (linesWritten < LINES_NEEDED) {
          showSegment('half-finished');
        } else if (focus >= SECRET_FOCUS && loopEntries === 0) {
          showSegment('secret-ending');
        } else {
          showSegment('success');
        }
        break;
      case 'procrastinationLoop':
        loopEntries++;
        showSegment('procrastination-loop');
        break;
      default:
        showSegment('start');
        break;
    }
  }

  updateHUD();
  // Title screen on load: also sets the strip hidden for intro1.
  showSegment('intro1');
});
