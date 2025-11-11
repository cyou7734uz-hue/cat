// Dino runner style game (p5.js)
// Controls: Space/Up to jump, Down to duck, Click/Tap to jump. Press Space/Click to restart on game over.

let dino;
let obstacles = [];
let groundY;
let speed = 6;
let baseSpeed = 6;
let spawnTimer = 0;
let spawnInterval = 90; // frames between spawns (will vary)
let score = 0;
let highScore = 0;
let gameOverFlag = false;
let started = false;

function setup() {
    // 自動調整到視窗寬度，並限制高度與寬度，類似 chromedino
    let w = min(1000, max(600, windowWidth - 40));
    let h = 180;
    let canvas = createCanvas(w, h);
    canvas.parent(document.querySelector('.wrap'));
    pixelDensity(1);

    groundY = height - 30;
    dino = new Dino(50, groundY);

    textFont('Segoe UI, Arial');
}

function draw() {
    background(247); // chromedino 背景色

    // 地面
    stroke(200);
    strokeWeight(2);
    line(0, groundY, width, groundY);

    // 如果遊戲尚未開始，顯示提示
        if (!started) {
            // 顯示靜止的恐龍（drawDino 未定義，改用 dino.show()）
            dino.show();
        fill(120);
        noStroke();
        textSize(14);
        textAlign(CENTER, CENTER);
        text('按 Space 或 點擊開始', width / 2, height / 2 - 10);
        text('分數會隨時間增加', width / 2, height / 2 + 12);
        return;
    }

    // 更新速度（依分數緩慢增加）
    speed = baseSpeed + floor(score / 100);

    // 更新與繪製恐龍
    dino.update();
    dino.show();

    // 障礙物生成
    if (!gameOverFlag) {
        spawnTimer++;
        if (spawnTimer > spawnInterval) {
            spawnTimer = 0;
            spawnInterval = int(random(60, 120));
            obstacles.push(new Obstacle(width + 20));
        }
    }

    // 更新障礙物（反向迭代以刪除）
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let o = obstacles[i];
        if (!gameOverFlag) o.update();
        o.show();
        if (o.offscreen()) obstacles.splice(i, 1);
        if (dino.hits(o) && !gameOverFlag) {
            lose();
        }
    }

    // 分數更新
    if (!gameOverFlag && frameCount % 6 === 0) {
        score++;
    }

    // 顯示分數（右上）
    fill(100);
    noStroke();
    textSize(16);
    textAlign(RIGHT, TOP);
    text(pad(score, 5), width - 12, 8);
    textAlign(LEFT, TOP);
    text('HI ' + pad(highScore, 5), 12, 8);

    // 如果遊戲結束，顯示提示
    if (gameOverFlag) {
        fill(60);
        textAlign(CENTER, CENTER);
        textSize(24);
        text('GAME OVER', width / 2, height / 2 - 8);
        textSize(14);
        text('按 Space 或 點擊重新開始', width / 2, height / 2 + 18);
    }
}

function pad(n, width) {
    let s = '' + n;
    while (s.length < width) s = '0' + s;
    return s;
}

function lose() {
    gameOverFlag = true;
    started = true;
    if (score > highScore) highScore = score;
}

function resetGame() {
    obstacles = [];
    score = 0;
    spawnTimer = 0;
    spawnInterval = 90;
    baseSpeed = 6;
    speed = baseSpeed;
    gameOverFlag = false;
    dino.reset();
}

function keyPressed() {
    if (key === ' ' || keyCode === UP_ARROW) {
        if (gameOverFlag) {
            resetGame();
            loop();
        } else {
            started = true;
            dino.jump();
        }
    } else if (keyCode === DOWN_ARROW) {
        dino.duck(true);
    }
}

function keyReleased() {
    if (keyCode === DOWN_ARROW) dino.duck(false);
}

function mousePressed() {
    if (gameOverFlag) {
        resetGame();
    } else {
        started = true;
        dino.jump();
    }
    // prevent default touch behavior on mobile
    return false;
}

function touchStarted() {
    return mousePressed();
}

function windowResized() {
    let w = min(1000, max(600, windowWidth - 40));
    resizeCanvas(w, height);
    groundY = height - 30;
}

// Dino class
class Dino {
    constructor(x, groundY) {
        this.x = x;
        this.r = 44; // size for drawing
        this.groundY = groundY;
        this.y = groundY - this.r;
        this.vy = 0;
        this.gravity = 1.6;
        this.jumpForce = -18;
        this.ducking = false;
    }

    reset() {
        this.y = this.groundY - this.r;
        this.vy = 0;
        this.ducking = false;
    }

    jump() {
        if (this.onGround()) {
            this.vy = this.jumpForce;
        }
    }

    duck(flag) {
        this.ducking = flag;
    }

    onGround() {
        return this.y >= this.groundY - this.r - 0.1;
    }

    update() {
        // duck affects height only visually and for collision
        if (!this.onGround()) this.vy += this.gravity;
        this.y += this.vy;
        if (this.y > this.groundY - this.r) {
            this.y = this.groundY - this.r;
            this.vy = 0;
        }
    }

    show() {
        noStroke();
        fill(40);
        push();
        translate(this.x, this.y);
        // simplified pixel dino (rectangle + head + eye)
        if (this.ducking && this.onGround()) {
            // ducking (shorter)
            rect(0, 14, 48, 30);
            rect(44, 20, 12, 10);
        } else {
            rect(0, 0, 48, 44);
            rect(44, 6, 14, 12);
        }
        // eye
        fill(250);
        rect(34, 10, 6, 6);
        pop();
    }

    hits(ob) {
        // basic AABB collision
        let dinoW = this.ducking && this.onGround() ? 60 : 62;
        let dinoH = this.ducking && this.onGround() ? 30 : 44;
        let dx1 = this.x;
        let dy1 = this.y + (this.ducking && this.onGround() ? 14 : 0);
        let dx2 = dx1 + dinoW;
        let dy2 = dy1 + dinoH;

        let ox1 = ob.x;
        let oy1 = ob.y;
        let ox2 = ob.x + ob.w;
        let oy2 = ob.y + ob.h;

        return dx2 > ox1 && dx1 < ox2 && dy2 > oy1 && dy1 < oy2;
    }
}

// Obstacle class
class Obstacle {
    constructor(x) {
        this.x = x;
        // random between small cactus or tall cactus or bird (simplified)
        let t = random();
        if (t < 0.6) {
            // cactus small
            this.w = int(random(14, 26));
            this.h = int(random(30, 50));
            this.y = groundY - this.h;
        } else {
            // taller cactus
            this.w = int(random(20, 36));
            this.h = int(random(40, 70));
            this.y = groundY - this.h;
        }
    }

    update() {
        this.x -= speed;
    }

    show() {
        noStroke();
        fill(60);
        rect(this.x, this.y, this.w, this.h);
    }

    offscreen() {
        return this.x + this.w < -20;
    }
}