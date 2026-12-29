const http = require('http');
const mineflayer = require('mineflayer');

// سيرفر صغير لإبقاء الخدمة شغالة على Render
const PORT = process.env.PORT || 10000;
http
  .createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Snickers AFK bot is running!');
  })
  .listen(PORT, () => {
    console.log(`Health check on ${PORT}`);
  });

const HOST = process.env.MC_HOST || 'MuXRz.aternos.me';
const MC_PORT = Number(process.env.MC_PORT) || 25565;
const USERNAME = process.env.MC_USERNAME || 'Snickers';
const VERSION = process.env.MC_VERSION || undefined;

function createBot() {
  console.log(`🔄 محاولة الاتصال بالسيرفر: ${HOST}`);

  const bot = mineflayer.createBot({
    host: HOST,
    port: MC_PORT,
    username: USERNAME,
    version: VERSION,
  });

  let moveInterval = null;
  let sleepInterval = null;
  let isSleeping = false;

  bot.on('spawn', () => {
    console.log(`✅ البوت (${USERNAME}) دخل السيرفر وجاهز (حركة عشوائية + نوم تلقائي)`);

    // 1) حركة ونقز عشوائي كل 4 إلى 8 ثواني
    const actions = ['forward', 'back', 'left', 'right'];
    moveInterval = setInterval(() => {
      if (isSleeping || bot.isSleeping) return;

      // تدوير الكاميرا بشكل عشوائي خفيف
      const yaw = (Math.random() - 0.5) * Math.PI * 2;
      const pitch = (Math.random() - 0.5) * 0.6;
      bot.look(yaw, pitch, false).catch(() => {});

      // نقز عشوائي (70% احتمال)
      const doJump = Math.random() < 0.7;
      if (doJump) bot.setControlState('jump', true);

      // حركة قصيرة عشان ما يبتعد عن السرير (60% احتمال)
      const moveAction =
        Math.random() < 0.6
          ? actions[Math.floor(Math.random() * actions.length)]
          : null;
      if (moveAction) bot.setControlState(moveAction, true);

      setTimeout(() => {
        if (doJump) bot.setControlState('jump', false);
        if (moveAction) bot.setControlState(moveAction, false);
      }, 400 + Math.floor(Math.random() * 500));
    }, 5000);

    // 2) فحص الوقت والنوم تلقائياً عند قدوم الليل أو العاصفة
    sleepInterval = setInterval(async () => {
      if (isSleeping || bot.isSleeping) return;

      const timeOfDay = bot.time.timeOfDay;
      const isNight = timeOfDay >= 12541 && timeOfDay <= 23458;
      const isThunder = bot.thunderState > 0;

      if (!isNight && !isThunder) return;

      const bed = bot.findBlock({
        matching: (block) => block && block.name.includes('bed'),
        maxDistance: 5,
      });

      if (!bed) return;

      try {
        isSleeping = true;
        bot.clearControlStates();
        await bot.lookAt(bed.position.offset(0.5, 0.5, 0.5));
        await bot.sleep(bed);
        console.log('😴 دخل الليل — البوت نام في السرير!');
      } catch (err) {
        isSleeping = false;
      }
    }, 4000);
  });

  bot.on('sleep', () => {
    isSleeping = true;
  });

  bot.on('wake', () => {
    isSleeping = false;
    console.log('☀️ طلع الصبح — البوت صحى من السرير!');
  });

  function cleanup() {
    if (moveInterval) clearInterval(moveInterval);
    if (sleepInterval) clearInterval(sleepInterval);
    moveInterval = null;
    sleepInterval = null;
    isSleeping = false;
  }

  bot.on('kicked', (reason) => console.log('⚠️ تم طرد البوت:', reason));
  bot.on('error', (err) => console.log('❌ خطأ:', err.message));
  bot.on('end', () => {
    cleanup();
    console.log('🔌 انقطع الاتصال، إعادة المحاولة بعد 10 ثواني...');
    setTimeout(createBot, 10000);
  });
}

createBot();