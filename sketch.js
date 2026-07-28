// ============================================================
//  MAIN MENU SKETCH
//  All original elements preserved: circles, grain texture, title,
//  and clicking the canvas toggles the circles gray <-> color.
//  The menu controls are real HTML buttons in index.html/main.js so
//  media playback gets a reliable user gesture.
// ============================================================

let isGray = false; // toggles the circles gray <-> original color

const circles = [
  {
    xRatio: 0.3,
    yRatio: 0.3,
    dRatio: 0.62,
    color: [220, 30, 30],
    xAmp: 0.035,
    yAmp: 0.045,
    xSpeed: 0.009,
    ySpeed: 0.008,
    phase: 0,
  }, // red
  {
    xRatio: 0.62,
    yRatio: 0.55,
    dRatio: 0.62,
    color: [230, 190, 20],
    xAmp: 0.045,
    yAmp: 0.03,
    xSpeed: 0.005,
    ySpeed: 0.007,
    phase: 2,
  }, // yellow
  {
    xRatio: 0.42,
    yRatio: 0.72,
    dRatio: 0.62,
    color: [30, 170, 70],
    xAmp: 0.04,
    yAmp: 0.04,
    xSpeed: 0.007,
    ySpeed: 0.005,
    phase: 4,
  }, // green
];

let grain;
const grainScale = 6;
let menuActive = true; // draw loop pauses once Start is clicked, resumes on back button

function setup() {
  const c = createCanvas(windowWidth, windowHeight);
  c.parent("menu"); // attach the canvas inside the #menu div, no border/fill around it
  noStroke();
  grain = createGraphics(floor(width / grainScale), floor(height / grainScale));
  grain.noStroke();
  // sound.play();
}

function draw() {
  if (!menuActive) return;
  background(0);
  drawCircle(circles[0]);
  drawCircle(circles[1]);
  drawCircle(circles[2]);
  drawTitle();
  drawGrain();
}

function drawCircle(c) {
  const hoverX = sin(frameCount * c.xSpeed + c.phase) * width * c.xAmp;
  const hoverY = cos(frameCount * c.ySpeed + c.phase) * height * c.yAmp;
  const x = width * c.xRatio + hoverX;
  const y = height * c.yRatio + hoverY;
  const d = min(width, height) * c.dRatio;
  let col = c.color;
  if (isGray) {
    const g = (col[0] + col[1] + col[2]) / 3;
    col = [g, g, g];
  }
  const layers = 40;
  for (let i = layers; i > 0; i--) {
    const t = i / layers;
    const size = d * (1 + t * 0.9);
    const alpha = 10 * (1 - t) + 2;
    fill(col[0], col[1], col[2], alpha);
    ellipse(x, y, size, size);
  }
  fill(col[0], col[1], col[2], 60);
  ellipse(x, y, d * 0.8, d * 0.8);
}

function drawTitle() {
  const titleSize = min(width, height) * 0.075;
  const subtitleSize = min(width, height) * 0.025;
  const titleX = width * 0.25;
  const titleY = height * 0.5;

  push();
  fill(255);
  noStroke();
  textFont("Helvetica");
  textSize(titleSize);
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  text("To Live and Die in LA", titleX, titleY);
  pop();

  push();
  fill(255);
  noStroke();
  textFont("Helvetica");
  textSize(subtitleSize);
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  text("A Blog by John Shmuck", titleX, titleY + titleSize * 0.8);
  pop();
}

function drawGrain() {
  grain.loadPixels();
  const d = grain.pixelDensity();
  const gw = grain.width * d;
  const gh = grain.height * d;
  for (let i = 0; i < gw * gh * 4; i += 4) {
    const v = random(255);
    grain.pixels[i] = v;
    grain.pixels[i + 1] = v;
    grain.pixels[i + 2] = v;
    grain.pixels[i + 3] = random(5, 25);
  }
  grain.updatePixels();
  push();
  blendMode(OVERLAY);
  image(grain, 0, 0, width, height);
  blendMode(BLEND);
  pop();
}

function windowResized() {
  if (menuActive) resizeCanvas(windowWidth, windowHeight);
}

function mousePressed(event) {
  if (!menuActive) return; // menu is hidden, ignore clicks on the (paused) canvas
  // p5's mousePressed fires for clicks anywhere on the page, not just the
  // canvas -- ignore clicks that landed on the Start/Auto-Scroll/Audio/Radio
  // buttons so pressing them doesn't also flip the circles gray <-> color
  if (event && event.target && event.target.closest && event.target.closest(".menu-link")) {
    return;
  }
  isGray = !isGray;
}

window.pauseMenuSketch = function () {
  menuActive = false;
  noLoop();
};

// to return from the story screen to the menu
window.resumeMenuSketch = function () {
  menuActive = true;
  resizeCanvas(windowWidth, windowHeight);
  loop();
};
