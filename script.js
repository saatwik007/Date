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

// --- Love meter + chaos mode ---
let love = 0; // 0..100
let loveTimer = null;
let cheatBuffer = "";

// NEW: timers for rage mode auto-stop + YES animation lock
let rageStopTimer = null;
let yesAnimating = false;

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
  // Insert Love Meter + Modal into the Ask screen once.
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
      <div class="tiny">Hover YES to charge it. Clicking YES will instantly max it 😄</div>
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

function setLove(v){
  love = Math.max(0, Math.min(100, v));
  const bar = document.getElementById("loveBar");
  const pct = document.getElementById("lovePct");
  if (bar) bar.style.width = `${love}%`;
  if (pct) pct.textContent = `${Math.round(love)}%`;

  if (love >= 100){
    taunt.textContent = "Love Meter maxed. OKAYYYYY ✅";
    yesBtn.textContent = "YES (LOCKED)";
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

/** NEW: stop rage mode after 5 seconds (resets timer if triggered again) */
function startRageMode(){
  pulseParty(true);
  shakeCard(true);

  if (rageStopTimer) clearTimeout(rageStopTimer);
  rageStopTimer = setTimeout(() => {
    shakeCard(false);
    pulseParty(false);
    rageStopTimer = null;
  }, 5000);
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

  // reset rage mode/timers
  if (rageStopTimer) clearTimeout(rageStopTimer);
  rageStopTimer = null;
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

  // Rage mode: start shaking + hue shift, but auto-stop after 5 seconds
  if (noLevel >= 4) startRageMode();
  if (noLevel === 5) showModal();

  // Make NO flee around the card area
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
}

/** NEW: on YES click, animate Love Meter to 100% then go to next screen */
async function yesClickFlow(){
  if (yesAnimating) return;
  yesAnimating = true;

  // stop hover charging, then force a "fill-up" animation
  stopCharging();

  // If the meter isn't on the screen yet (edge case), create it.
  ensureAskExtras();

  // Smoothly ramp to 100 over ~900ms
  const startLove = love;
  const durationMs = 900;
  const startTime = performance.now();

  taunt.textContent = "Processing YES... charging Love Meter 💗";

  function step(now){
    const t = Math.min(1, (now - startTime) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
    setLove(startLove + (100 - startLove) * eased);

    if (t < 1){
      requestAnimationFrame(step);
    } else {
      // tiny pause so they see 100%
      setTimeout(() => {
        yesAnimating = false;
        winScreen();
      }, 250);
    }
  }

  requestAnimationFrame(step);
}

// Love meter behavior (hover)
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

restartBtn.addEventListener("click", () => show(setup));
startBtn.addEventListener("click", start);
yourNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") start();
});

// Load saved name if present
const saved = localStorage.getItem("val_your_name");
if (saved) yourNameInput.value = saved;

noBtn.addEventListener("mouseenter", dodgeNo);
noBtn.addEventListener("click", dodgeNo);

yesBtn.addEventListener("mouseenter", startCharging);
yesBtn.addEventListener("mouseleave", stopCharging);

// IMPORTANT CHANGE: YES now runs the animated flow
yesBtn.addEventListener("click", yesClickFlow);

vibeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const vibe = btn.dataset.vibe;
    vibePicked.textContent = `Locked in: ${vibe}. Now text me “YES” and the vibe 😄`;
  });
});

// Secret cheat code: type LOVE anywhere
window.addEventListener("keydown", (e) => {
  if (e.key.length !== 1) return;
  cheatBuffer = (cheatBuffer + e.key).toUpperCase().slice(-10);
  if (cheatBuffer.endsWith("LOVE")){
    taunt.textContent = "CHEAT CODE ACCEPTED. Skipping straight to YES 😤❤️";
    setLove(100);
    winScreen();
  }
});

/* Tiny confetti */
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