const setup = document.getElementById("screen-setup");
const ask = document.getElementById("screen-ask");
const win = document.getElementById("screen-win");

const yourNameInput = document.getElementById("yourName");
const startBtn = document.getElementById("startBtn");

const questionText = document.getElementById("questionText");
const fromText = document.getElementById("fromText");

const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const btnRow = document.getElementById("btnRow");
const taunt = document.getElementById("taunt");

const winText = document.getElementById("winText");
const restartBtn = document.getElementById("restartBtn");

const vibePicked = document.getElementById("vibePicked");
const vibeButtons = Array.from(document.querySelectorAll(".pill"));

const CONFETTI_CANVAS = document.getElementById("confetti");
const ctx = CONFETTI_CANVAS.getContext("2d");

let yourName = "";
let noLevel = 0;

// --- love meter + chaos mode ---
let love = 0; // 0..100
let loveTimer = null;
let cheatBuffer = "";

// --- New: quiz state ---
let quiz = null; // { current, answers: {key:value} }

const taunts = [
  "Hmm… interesting choice.",
  "Are you sure sure?",
  "The NO button is looking kinda suspicious.",
  "Plot twist: YES is the correct answer.",
  "I asked the universe. It said: try again.",
  "NO is temporarily out of service.",
  "Ok but like… imagine how fun it’ll be."
];

function show(screen){
  [setup, ask, win].forEach(s => s.classList.remove("active"));
  screen.classList.add("active");
}

function normalizeName(s){
  return (s || "").trim().replace(/\s+/g, " ");
}

function resizeCanvas(){
  const rect = CONFETTI_CANVAS.getBoundingClientRect();
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  CONFETTI_CANVAS.width = Math.floor(rect.width * dpr);
  CONFETTI_CANVAS.height = Math.floor(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);

function ensureAskExtras(){
  if (!document.getElementById("loveMeter")){
    const meter = document.createElement("div");
    meter.className = "meter";
    meter.id = "loveMeter";
    meter.innerHTML = `
      <div class="meterTop">
        <div class="meterLabel">Love Meter</div>
        <div class="meterPct" id="lovePct">0%</div>
      </div>
      <div class="bar"><span id="loveBar"></span></div>
      <div class="tiny">Hover YES to charge it. Try typing <b>LOVE</b> 👀</div>
    `;
    ask.appendChild(meter);
  }

  if (!document.getElementById("valModal")){
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.id = "valModal";
    modal.innerHTML = `
      <div class="modalCard">
        <h3 class="modalTitle">VALENTINE_PROTOCOL.exe</h3>
        <div class="codeLike" id="modalText">
          Initializing...<br/>
          Searching for "NO" permission...<br/>
          Result: <b>DENIED</b> ✅
        </div>
        <div class="modalActions">
          <button class="btn ghost" id="modalOk">Understood</button>
        </div>
      </div>
    `;
    document.querySelector(".card").appendChild(modal);

    modal.querySelector("#modalOk").addEventListener("click", () => {
      modal.classList.remove("show");
    });
  }
}

function ensureWinQuizUI(){
  if (document.getElementById("quizRoot")) return;

  const root = document.createElement("div");
  root.id = "quizRoot";
  root.innerHTML = `
    <div class="quiz">
      <h3 class="quizTitle">Quick Date Planning Quiz</h3>
      <p class="sub" id="quizSubtitle">Answer 5 questions and I’ll generate our plan.</p>

      <div id="quizQuestion"></div>
      <div id="quizOptions" class="quizOptions"></div>

      <div class="quizNav">
        <button class="btn" id="quizBack" type="button">Back</button>
        <button class="btn primary" id="quizNext" type="button">Next</button>
      </div>

      <div class="quizDone" id="quizDone" style="display:none;">
        <h3>Plan generated ✅</h3>
        <pre class="quizSummary" id="quizSummary"></pre>

        <div class="quizEmail">
          <label class="label" for="notifyEmail">Email to send the plan to (optional)</label>
          <input class="input" id="notifyEmail" type="email" placeholder="name@example.com" />
          <button class="btn primary" id="sendEmailBtn" type="button">Send me this plan</button>
          <p class="tiny" id="sendStatus"></p>
        </div>
      </div>
    </div>
  `;
  // Put it near the top of the win screen (before vibes)
  win.insertBefore(root, win.querySelector(".vibes"));

  document.getElementById("quizBack").addEventListener("click", quizBack);
  document.getElementById("quizNext").addEventListener("click", quizNext);
  document.getElementById("sendEmailBtn").addEventListener("click", sendPlanEmail);
}

function setLove(v){
  love = Math.max(0, Math.min(100, v));
  const bar = document.getElementById("loveBar");
  const pct = document.getElementById("lovePct");
  if (bar) bar.style.width = `${love}%`;
  if (pct) pct.textContent = `${Math.round(love)}%`;

  if (love >= 100){
    taunt.textContent = "Love Meter maxed. Clicking YES is basically destiny now.";
    yesBtn.textContent = "YES (DESTINY)";
  } else {
    yesBtn.textContent = "YES";
  }
}

function pulseParty(on){
  document.body.classList.toggle("party", !!on);
}

function shakeCard(on){
  document.querySelector(".card").classList.toggle("shake", !!on);
}

function start(){
  yourName = normalizeName(yourNameInput.value) || "Anonymous Rizzler";
  localStorage.setItem("val_your_name", yourName);

  questionText.textContent = "Will you be my Valentine and go out with me for a day?";
  fromText.textContent = `— from ${yourName}`;
  taunt.textContent = "";

  ensureAskExtras();

  noLevel = 0;
  setLove(0);
  pulseParty(false);
  shakeCard(false);

  resetNoButton();
  show(ask);
}

function resetNoButton(){
  noBtn.style.position = "static";
  noBtn.style.left = "";
  noBtn.style.top = "";
  noBtn.style.transform = "";
}

function showModal(){
  const modal = document.getElementById("valModal");
  if (modal) modal.classList.add("show");
}

function dodgeNo(){
  noLevel++;
  taunt.textContent = taunts[Math.min(noLevel - 1, taunts.length - 1)];
  if (noLevel >= 3) pulseParty(true);
  if (noLevel >= 4) shakeCard(true);
  if (noLevel === 5) showModal();

  const card = document.querySelector(".card");
  const cardRect = card.getBoundingClientRect();
  const rowRect = btnRow.getBoundingClientRect();

  const padding = 18;
  const maxX = cardRect.width - noBtn.offsetWidth - padding;
  const maxY = cardRect.height - noBtn.offsetHeight - padding;

  noBtn.style.position = "absolute";
  const x = Math.max(padding, Math.min(maxX, Math.random() * cardRect.width));
  const y = Math.max(rowRect.top - cardRect.top, Math.min(maxY, Math.random() * cardRect.height));

  noBtn.style.left = `${x}px`;
  noBtn.style.top = `${y}px`;

  const scale = Math.max(0.52, 1 - noLevel * 0.085);
  const rot = (Math.random() * 22 - 11);
  noBtn.style.transform = `scale(${scale}) rotate(${rot}deg)`;
}

function winScreen(){
  show(win);
  winText.textContent = `${yourName} is officially invited to the cutest date ever. Choose our vibe:`;
  vibePicked.textContent = "";
  resizeCanvas();
  launchConfetti(160);

  ensureWinQuizUI();
  startQuiz();
}

/* -------------------- QUIZ -------------------- */

const QUIZ_QUESTIONS = [
  {
    key: "day",
    title: "When should our date happen?",
    options: ["This weekend", "Weeknight", "Next week", "Surprise me"]
  },
  {
    key: "start",
    title: "How should we start?",
    options: ["Coffee", "Boba", "Dinner", "Snack-run"]
  },
  {
    key: "activity",
    title: "Main activity:",
    options: ["Arcade", "Movies", "Mini-golf", "Museum", "Walk + talk"]
  },
  {
    key: "energy",
    title: "Energy level:",
    options: ["Chill + cozy", "Fun + loud", "Romantic", "Chaotic (respectfully)"]
  },
  {
    key: "end",
    title: "How should we end the date?",
    options: ["Dessert", "Sunset view", "More games", "Second secret stop"]
  }
];

function startQuiz(){
  quiz = { current: 0, answers: {} };
  document.getElementById("quizDone").style.display = "none";
  document.getElementById("quizBack").disabled = true;
  document.getElementById("quizNext").textContent = "Next";
  renderQuiz();
}

function renderQuiz(){
  const q = QUIZ_QUESTIONS[quiz.current];
  const qEl = document.getElementById("quizQuestion");
  const opts = document.getElementById("quizOptions");

  qEl.innerHTML = `<h4 style="margin:10px 0 8px;">${q.title}</h4>`;
  opts.innerHTML = "";

  q.options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "pill";
    btn.type = "button";
    btn.textContent = opt;

    const selected = quiz.answers[q.key] === opt;
    if (selected) btn.style.borderColor = "var(--primary)";

    btn.addEventListener("click", () => {
      quiz.answers[q.key] = opt;
      renderQuiz();
    });

    opts.appendChild(btn);
  });

  document.getElementById("quizBack").disabled = quiz.current === 0;
  document.getElementById("quizNext").textContent =
    quiz.current === QUIZ_QUESTIONS.length - 1 ? "Finish" : "Next";
}

function quizNext(){
  const q = QUIZ_QUESTIONS[quiz.current];
  if (!quiz.answers[q.key]){
    taunt.textContent = "Pick an option first 😄";
    return;
  }

  if (quiz.current < QUIZ_QUESTIONS.length - 1){
    quiz.current++;
    renderQuiz();
  } else {
    finishQuiz();
  }
}

function quizBack(){
  if (quiz.current > 0){
    quiz.current--;
    renderQuiz();
  }
}

function buildPlanSummary(){
  const a = quiz.answers;
  return [
    `From: ${yourName}`,
    `Date timing: ${a.day}`,
    `Start: ${a.start}`,
    `Main activity: ${a.activity}`,
    `Energy: ${a.energy}`,
    `Ending: ${a.end}`,
    "",
    "Reply with: ✅ YES + a time that works"
  ].join("\n");
}

function finishQuiz(){
  const summary = buildPlanSummary();
  document.getElementById("quizDone").style.display = "block";
  document.getElementById("quizSummary").textContent = summary;
  taunt.textContent = "Plan created. This is officially cute.";
}

/* -------------------- EMAIL SENDING (needs backend) -------------------- */

// You will replace this with your deployed endpoint (see section below)
const EMAIL_ENDPOINT_URL = ""; // e.g. "https://your-netlify-site.netlify.app/.netlify/functions/send-plan"

async function sendPlanEmail(){
  const email = document.getElementById("notifyEmail").value.trim();
  const status = document.getElementById("sendStatus");
  status.textContent = "";

  if (!email){
    status.textContent = "Add an email address first (or skip).";
    return;
  }

  if (!EMAIL_ENDPOINT_URL){
    status.textContent = "Email endpoint not configured yet. (We need a backend/service.)";
    return;
  }

  const payload = {
    to: email,
    subject: "Your Valentine Date Plan 💌",
    planText: buildPlanSummary()
  };

  try{
    status.textContent = "Sending...";
    const res = await fetch(EMAIL_ENDPOINT_URL, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });

    if (!res.ok){
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }

    status.textContent = "Sent! Check your inbox (and spam just in case).";
  } catch (err){
    status.textContent = `Send failed: ${err.message}`;
  }
}

/* -------------------- Love meter behavior -------------------- */

function startCharging(){
  if (loveTimer) return;
  loveTimer = setInterval(() => setLove(love + 2.5), 60);
}
function stopCharging(){
  if (loveTimer){
    clearInterval(loveTimer);
    loveTimer = null;
  }
}

/* -------------------- Events -------------------- */

restartBtn.addEventListener("click", () => show(setup));
startBtn.addEventListener("click", start);
yourNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") start();
});

const saved = localStorage.getItem("val_your_name");
if (saved) yourNameInput.value = saved;

noBtn.addEventListener("mouseenter", dodgeNo);
noBtn.addEventListener("click", dodgeNo);

yesBtn.addEventListener("mouseenter", startCharging);
yesBtn.addEventListener("mouseleave", stopCharging);
yesBtn.addEventListener("click", winScreen);

vibeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const vibe = btn.dataset.vibe;
    vibePicked.textContent = `Locked in: ${vibe}. Now text me “YES” and the vibe 😄`;
  });
});

window.addEventListener("keydown", (e) => {
  if (e.key.length !== 1) return;
  cheatBuffer = (cheatBuffer + e.key).toUpperCase().slice(-10);
  if (cheatBuffer.endsWith("LOVE")){
    taunt.textContent = "CHEAT CODE ACCEPTED. Skipping straight to YES 😤❤️";
    winScreen();
  }
});

/* -------------------- Tiny confetti -------------------- */

function launchConfetti(count = 100){
  const rect = CONFETTI_CANVAS.getBoundingClientRect();
  const W = rect.width, H = rect.height;

  const pieces = Array.from({length: count}, () => ({
    x: Math.random() * W,
    y: -20 - Math.random() * H,
    vx: (Math.random() - 0.5) * 3.2,
    vy: 2 + Math.random() * 4.8,
    r: 3 + Math.random() * 5,
    a: Math.random() * Math.PI * 2,
    va: (Math.random() - 0.5) * 0.25,
    color: ["#ff2d55","#2b59ff","#ffd166","#06d6a0","#8338ec"][Math.floor(Math.random()*5)]
  }));

  let frames = 0;
  function tick(){
    frames++;
    ctx.clearRect(0,0, W,H);

    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.a += p.va;
      p.vy *= 0.995;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r, -p.r, p.r*2, p.r*2);
      ctx.restore();
    });

    if (frames < 200) requestAnimationFrame(tick);
    else ctx.clearRect(0,0, W,H);
  }
  tick();
}

const EMAILJS_PUBLIC_KEY = "PASTE_YOUR_EMAILJS_PUBLIC_KEY_HERE"; // do NOT commit if you don't want it visible
const EMAILJS_SERVICE_ID = "service_cgj4dwu";
const EMAILJS_TEMPLATE_ID = "template_14sphei";