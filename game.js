const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const startBtn = document.getElementById('startBtn');

canvas.width = 600;
canvas.height = 600;

const TILE_SIZE = 30;
const PLAYER_SIZE = 26;
const ENEMY_SIZE = 24;
const BULLET_SIZE = 6;
const BULLET_SPEED = 6;
const PLAYER_SPEED = 3;

let gameRunning = false;
let score = 0;
let lives = 3;
let animationId;

const keys = {};

let player = {
    x: canvas.width / 2 - PLAYER_SIZE / 2,
    y: canvas.height - PLAYER_SIZE - 10,
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    speed: PLAYER_SPEED,
    direction: 'up',
    canShoot: true,
    shootCooldown: 300
};

let bullets = [];
let enemies = [];
let enemyBullets = [];
let walls = [];

const MAP = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,1,1,0,0,1,1,1,0,0,0,1,1,1,0,0,1,1,0,0],
    [0,1,1,0,0,1,1,1,0,0,0,1,1,1,0,0,1,1,0,0],
    [0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0],
    [0,0,0,0,1,1,1,1,0,0,0,1,1,1,1,0,0,0,0,0],
    [0,0,0,0,1,1,1,1,0,0,0,1,1,1,1,0,0,0,0,0],
    [0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0],
    [0,1,1,0,0,0,0,0,1,1,1,0,0,0,0,0,1,1,0,0],
    [0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0],
    [0,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0],
    [0,1,1,0,0,0,0,1,1,0,1,1,0,0,0,0,1,1,0,0],
    [0,1,1,0,0,0,0,1,1,0,1,1,0,0,0,0,1,1,0,0],
    [0,0,0,0,0,1,1,0,0,0,0,0,1,1,0,0,0,0,0,0],
    [0,0,0,0,0,1,1,0,0,0,0,0,1,1,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
];

function initWalls() {
    walls = [];
    for (let row = 0; row < MAP.length; row++) {
        for (let col = 0; col < MAP[row].length; col++) {
            if (MAP[row][col] === 1) {
                walls.push({
                    x: col * TILE_SIZE,
                    y: row * TILE_SIZE,
                    width: TILE_SIZE,
                    height: TILE_SIZE,
                    health: 2
                });
            }
        }
    }
}

function spawnEnemy() {
    const spawnPoints = [
        { x: 30, y: 30 },
        { x: canvas.width - 54, y: 30 },
        { x: canvas.width / 2 - 12, y: 30 }
    ];
    const spawnPoint = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];

    const directions = ['down', 'left', 'right'];
    const direction = directions[Math.floor(Math.random() * directions.length)];

    enemies.push({
        x: spawnPoint.x,
        y: spawnPoint.y,
        width: ENEMY_SIZE,
        height: ENEMY_SIZE,
        speed: 1.5,
        direction: direction,
        color: '#ff4444',
        canShoot: true,
        shootCooldown: 2000,
        moveTimer: 0,
        moveInterval: 60
    });
}

function drawTank(x, y, width, height, direction, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);

    ctx.fillStyle = '#333';
    const barrelWidth = 6;
    const barrelLength = 10;

    switch(direction) {
        case 'up':
            ctx.fillRect(x + width/2 - barrelWidth/2, y - barrelLength, barrelWidth, barrelLength);
            break;
        case 'down':
            ctx.fillRect(x + width/2 - barrelWidth/2, y + height, barrelWidth, barrelLength);
            break;
        case 'left':
            ctx.fillRect(x - barrelLength, y + height/2 - barrelWidth/2, barrelLength, barrelWidth);
            break;
        case 'right':
            ctx.fillRect(x + width, y + height/2 - barrelWidth/2, barrelLength, barrelWidth);
            break;
    }

    ctx.fillStyle = '#222';
    ctx.fillRect(x + 4, y + 4, 6, 6);
    ctx.fillRect(x + width - 10, y + 4, 6, 6);
    ctx.fillRect(x + 4, y + height - 10, 6, 6);
    ctx.fillRect(x + width - 10, y + height - 10, 6, 6);
}

function drawBullet(bullet, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(bullet.x + BULLET_SIZE/2, bullet.y + BULLET_SIZE/2, BULLET_SIZE/2, 0, Math.PI * 2);
    ctx.fill();
}

function drawWalls() {
    walls.forEach(wall => {
        const alpha = wall.health / 2;
        ctx.fillStyle = `rgba(139, 69, 19, ${alpha})`;
        ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 2;
        ctx.strokeRect(wall.x, wall.y, wall.width, wall.height);
    });
}

function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function movePlayer() {
    let newX = player.x;
    let newY = player.y;

    if (keys['ArrowUp'] || keys['KeyW']) {
        newY -= player.speed;
        player.direction = 'up';
    }
    if (keys['ArrowDown'] || keys['KeyS']) {
        newY += player.speed;
        player.direction = 'down';
    }
    if (keys['ArrowLeft'] || keys['KeyA']) {
        newX -= player.speed;
        player.direction = 'left';
    }
    if (keys['ArrowRight'] || keys['KeyD']) {
        newX += player.speed;
        player.direction = 'right';
    }

    const testRect = { x: newX, y: newY, width: player.width, height: player.height };
    let canMove = true;

    if (newX < 0 || newX + player.width > canvas.width ||
        newY < 0 || newY + player.height > canvas.height) {
        canMove = false;
    }

    walls.forEach(wall => {
        if (checkCollision(testRect, wall)) {
            canMove = false;
        }
    });

    if (canMove) {
        player.x = newX;
        player.y = newY;
    }
}

function shoot() {
    if (!player.canShoot) return;

    let bulletX = player.x + player.width / 2 - BULLET_SIZE / 2;
    let bulletY = player.y + player.height / 2 - BULLET_SIZE / 2;
    let bulletVx = 0;
    let bulletVy = 0;

    switch(player.direction) {
        case 'up':
            bulletY = player.y - BULLET_SIZE;
            bulletVy = -BULLET_SPEED;
            break;
        case 'down':
            bulletY = player.y + player.height;
            bulletVy = BULLET_SPEED;
            break;
        case 'left':
            bulletX = player.x - BULLET_SIZE;
            bulletVx = -BULLET_SPEED;
            break;
        case 'right':
            bulletX = player.x + player.width;
            bulletVx = BULLET_SPEED;
            break;
    }

    bullets.push({
        x: bulletX,
        y: bulletY,
        width: BULLET_SIZE,
        height: BULLET_SIZE,
        vx: bulletVx,
        vy: bulletVy
    });

    player.canShoot = false;
    setTimeout(() => player.canShoot = true, player.shootCooldown);
}

function enemyShoot(enemy) {
    if (!enemy.canShoot) return;

    let bulletX = enemy.x + enemy.width / 2 - BULLET_SIZE / 2;
    let bulletY = enemy.y + enemy.height / 2 - BULLET_SIZE / 2;
    let bulletVx = 0;
    let bulletVy = 0;

    switch(enemy.direction) {
        case 'up':
            bulletY = enemy.y - BULLET_SIZE;
            bulletVy = -BULLET_SPEED * 0.7;
            break;
        case 'down':
            bulletY = enemy.y + enemy.height;
            bulletVy = BULLET_SPEED * 0.7;
            break;
        case 'left':
            bulletX = enemy.x - BULLET_SIZE;
            bulletVx = -BULLET_SPEED * 0.7;
            break;
        case 'right':
            bulletX = enemy.x + enemy.width;
            bulletVx = BULLET_SPEED * 0.7;
            break;
    }

    enemyBullets.push({
        x: bulletX,
        y: bulletY,
        width: BULLET_SIZE,
        height: BULLET_SIZE,
        vx: bulletVx,
        vy: bulletVy
    });

    enemy.canShoot = false;
    setTimeout(() => enemy.canShoot = true, enemy.shootCooldown);
}

function moveEnemies() {
    enemies.forEach(enemy => {
        enemy.moveTimer++;

        if (enemy.moveTimer >= enemy.moveInterval) {
            enemy.moveTimer = 0;
            const directions = ['up', 'down', 'left', 'right'];
            enemy.direction = directions[Math.floor(Math.random() * directions.length)];
        }

        let newX = enemy.x;
        let newY = enemy.y;

        switch(enemy.direction) {
            case 'up': newY -= enemy.speed; break;
            case 'down': newY += enemy.speed; break;
            case 'left': newX -= enemy.speed; break;
            case 'right': newX += enemy.speed; break;
        }

        const testRect = { x: newX, y: newY, width: enemy.width, height: enemy.height };
        let canMove = true;

        if (newX < 0 || newX + enemy.width > canvas.width ||
            newY < 0 || newY + enemy.height > canvas.height) {
            canMove = false;
            enemy.moveTimer = enemy.moveInterval;
        }

        walls.forEach(wall => {
            if (checkCollision(testRect, wall)) {
                canMove = false;
                enemy.moveTimer = enemy.moveInterval;
            }
        });

        if (canMove) {
            enemy.x = newX;
            enemy.y = newY;
        }

        if (Math.random() < 0.02) {
            enemyShoot(enemy);
        }
    });
}

function updateBullets() {
    bullets.forEach((bullet, index) => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        if (bullet.x < 0 || bullet.x > canvas.width ||
            bullet.y < 0 || bullet.y > canvas.height) {
            bullets.splice(index, 1);
            return;
        }

        walls.forEach((wall, wallIndex) => {
            if (checkCollision(bullet, wall)) {
                bullets.splice(index, 1);
                wall.health--;
                if (wall.health <= 0) {
                    walls.splice(wallIndex, 1);
                }
            }
        });

        enemies.forEach((enemy, enemyIndex) => {
            if (checkCollision(bullet, enemy)) {
                bullets.splice(index, 1);
                enemies.splice(enemyIndex, 1);
                score += 100;
                scoreElement.textContent = score;
            }
        });
    });

    enemyBullets.forEach((bullet, index) => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        if (bullet.x < 0 || bullet.x > canvas.width ||
            bullet.y < 0 || bullet.y > canvas.height) {
            enemyBullets.splice(index, 1);
            return;
        }

        walls.forEach((wall, wallIndex) => {
            if (checkCollision(bullet, wall)) {
                enemyBullets.splice(index, 1);
                wall.health--;
                if (wall.health <= 0) {
                    walls.splice(wallIndex, 1);
                }
            }
        });

        if (checkCollision(bullet, player)) {
            enemyBullets.splice(index, 1);
            lives--;
            livesElement.textContent = lives;
            if (lives <= 0) {
                gameOver();
            }
        }
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawWalls();

    drawTank(player.x, player.y, player.width, player.height, player.direction, '#00ff88');

    enemies.forEach(enemy => {
        drawTank(enemy.x, enemy.y, enemy.width, enemy.height, enemy.direction, enemy.color);
    });

    bullets.forEach(bullet => {
        drawBullet(bullet, '#00ff88');
    });

    enemyBullets.forEach(bullet => {
        drawBullet(bullet, '#ff4444');
    });
}

function gameLoop() {
    if (!gameRunning) return;

    movePlayer();
    moveEnemies();
    updateBullets();
    draw();

    if (enemies.length < 3 && Math.random() < 0.01) {
        spawnEnemy();
    }

    animationId = requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameRunning = false;
    cancelAnimationFrame(animationId);
    alert(`游戏结束！\n最终得分: ${score}`);
    startBtn.textContent = '重新开始';
    startBtn.style.display = 'block';
}

function startGame() {
    gameRunning = true;
    score = 0;
    lives = 3;
    bullets = [];
    enemies = [];
    enemyBullets = [];

    scoreElement.textContent = score;
    livesElement.textContent = lives;

    player.x = canvas.width / 2 - PLAYER_SIZE / 2;
    player.y = canvas.height - PLAYER_SIZE - 10;
    player.direction = 'up';

    initWalls();

    for (let i = 0; i < 3; i++) {
        spawnEnemy();
    }

    startBtn.style.display = 'none';
    gameLoop();
}

document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space' && gameRunning) {
        shoot();
    }
    if (e.code === 'KeyR') {
        startGame();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

startBtn.addEventListener('click', startGame);

draw();
