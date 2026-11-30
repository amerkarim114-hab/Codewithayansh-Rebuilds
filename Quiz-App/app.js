/* ==========================================================================
   Amer Karim - Quiz App
   Loads questions.json, runs a 20 second timer per question, scores the
   answers and keeps a best score in localStorage.
   ========================================================================== */
(function () {
  "use strict";

  var QUESTION_TIME = 20;      /* seconds per question */
  var FEEDBACK_DELAY = 750;    /* ms to show the right answer */
  var STORAGE_KEY = "amer-quiz-best";

  var els = {
    category: document.getElementById("category"),
    count: document.getElementById("questionsCount"),
    title: document.getElementById("questionTitle"),
    answers: document.getElementById("answersArea"),
    submit: document.getElementById("submitBtn"),
    bullets: document.getElementById("bullets"),
    countDown: document.getElementById("countDown"),
    results: document.getElementById("results"),
    progress: document.getElementById("progressBar"),
    hint: document.getElementById("hint")
  };

  var questions = [];
  var index = 0;
  var score = 0;
  var timerId = null;
  var locked = false;

  /* 1. Data --------------------------------------------------------------- */
  function loadQuestions() {
    fetch("questions.json")
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        if (!Array.isArray(data) || !data.length) throw new Error("empty question list");
        questions = data;
        start();
      })
      .catch(function () {
        els.title.textContent = "The questions could not be loaded.";
        els.hint.textContent = "Open the page from a server (GitHub Pages or a local one), not from the file system.";
      });
  }

  /* 2. Start and restart -------------------------------------------------- */
  function start() {
    index = 0;
    score = 0;
    locked = false;
    els.results.innerHTML = "";
    els.submit.hidden = false;
    els.count.textContent = String(questions.length);
    buildBullets();
    renderQuestion();
  }

  function buildBullets() {
    els.bullets.innerHTML = "";
    for (var i = 0; i < questions.length; i += 1) {
      var dot = document.createElement("span");
      els.bullets.appendChild(dot);
    }
  }

  /* 3. Render one question ------------------------------------------------ */
  function renderQuestion() {
    var question = questions[index];

    els.title.textContent = question.title;
    els.answers.innerHTML = "";
    els.submit.disabled = true;
    locked = false;

    for (var i = 1; i <= 4; i += 1) {
      var text = question["answer_" + i];
      if (!text) continue;

      var wrapper = document.createElement("div");
      wrapper.className = "answer";

      var input = document.createElement("input");
      input.type = "radio";
      input.name = "question";
      input.id = "answer_" + i;
      input.value = text;
      input.dataset.answer = text;

      var label = document.createElement("label");
      label.htmlFor = "answer_" + i;
      label.textContent = text;

      wrapper.appendChild(input);
      wrapper.appendChild(label);
      els.answers.appendChild(wrapper);
    }

    els.answers.onchange = function () {
      els.submit.disabled = false;
    };

    markBullets();
    updateProgress();
    startTimer();
  }

  /* 4. Timer -------------------------------------------------------------- */
  function startTimer() {
    stopTimer();
    var remaining = QUESTION_TIME;
    paintTimer(remaining);

    timerId = window.setInterval(function () {
      remaining -= 1;
      paintTimer(remaining);
      if (remaining <= 0) {
        stopTimer();
        finishQuestion(true);
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function paintTimer(seconds) {
    var safe = Math.max(seconds, 0);
    var mm = String(Math.floor(safe / 60)).padStart(2, "0");
    var ss = String(safe % 60).padStart(2, "0");
    els.countDown.textContent = mm + ":" + ss;
    els.countDown.classList.toggle("is-low", safe <= 5);
  }

  /* 5. Answering ---------------------------------------------------------- */
  function chosenAnswer() {
    var picked = els.answers.querySelector('input[name="question"]:checked');
    return picked ? picked.dataset.answer : null;
  }

  function finishQuestion(timedOut) {
    if (locked) return;
    locked = true;
    stopTimer();

    var question = questions[index];
    var mine = chosenAnswer();
    var right = mine !== null && mine.trim() === String(question.right_answer).trim();

    if (right) score += 1;

    /* show the right answer and the wrong pick */
    Array.prototype.forEach.call(els.answers.querySelectorAll(".answer"), function (node) {
      var input = node.querySelector("input");
      node.classList.add("is-locked");
      if (input.dataset.answer.trim() === String(question.right_answer).trim()) {
        node.classList.add("is-correct");
      } else if (input.checked) {
        node.classList.add("is-wrong");
      }
    });

    var dot = els.bullets.children[index];
    if (dot) {
      dot.classList.remove("on");
      dot.classList.add(right ? "done-right" : "done-wrong");
    }

    if (timedOut && mine === null) {
      els.countDown.textContent = "00:00";
    }

    index += 1;
    els.submit.disabled = true;

    window.setTimeout(function () {
      if (index < questions.length) {
        renderQuestion();
      } else {
        showResults();
      }
    }, FEEDBACK_DELAY);
  }

  /* 6. Bullets and progress ----------------------------------------------- */
  function markBullets() {
    Array.prototype.forEach.call(els.bullets.children, function (dot, i) {
      dot.classList.toggle("on", i === index);
    });
  }

  function updateProgress() {
    var percent = questions.length ? (index / questions.length) * 100 : 0;
    els.progress.style.width = percent + "%";
  }

  /* 7. Results ------------------------------------------------------------ */
  function showResults() {
    var total = questions.length;
    var percent = Math.round((score / total) * 100);
    var label;
    var className;

    if (score === total) { label = "Perfect"; className = "perfect"; }
    else if (score > total / 2) { label = "Good"; className = "good"; }
    else { label = "Bad"; className = "bad"; }

    var best = readBest();
    var isRecord = best === null || percent > best;
    if (isRecord) writeBest(percent);

    els.answers.innerHTML = "";
    els.submit.hidden = true;
    els.progress.style.width = "100%";
    els.countDown.textContent = "00:00";
    els.countDown.classList.remove("is-low");
    els.hint.hidden = true;

    els.results.innerHTML =
      '<p class="label ' + className + '">' + label + "</p>" +
      '<p class="score"><span>' + score + "</span> / " + total + "</p>" +
      '<p class="detail">' + percent + "% correct" + (score === total ? " — every answer right." : ".") + "</p>" +
      '<p class="best">' + (isRecord ? "New best score." : "Best score: " + best + "%.") + "</p>" +
      '<button class="again" type="button" id="againBtn">Try again</button>';

    document.getElementById("againBtn").addEventListener("click", function () {
      els.hint.hidden = false;
      start();
    });
  }

  function readBest() {
    try {
      var stored = window.localStorage.getItem(STORAGE_KEY);
      return stored === null ? null : parseInt(stored, 10);
    } catch (error) {
      return null;
    }
  }

  function writeBest(value) {
    try { window.localStorage.setItem(STORAGE_KEY, String(value)); } catch (error) { /* private mode */ }
  }

  /* 8. Controls ----------------------------------------------------------- */
  els.submit.addEventListener("click", function () {
    if (els.submit.disabled) return;
    finishQuestion(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !els.submit.hidden) {
      if (!els.submit.disabled) {
        event.preventDefault();
        finishQuestion(false);
      }
      return;
    }
    if (event.key >= "1" && event.key <= "4") {
      var input = document.getElementById("answer_" + event.key);
      if (input && !locked) {
        input.checked = true;
        els.submit.disabled = false;
      }
    }
  });

  /* 9. Go ---------------------------------------------------------------- */
  loadQuestions();
})();
