// ==================== PANCINGAN WEB SERVER UNTUK RENDER ====================
const express = require('express');
const app = express();
const PORT = process.env.PORT || 8080;
app.get('/', (req, res) => res.send('✅ ApipGacorKali Server is Running!'));
app.listen(PORT, () => console.log(`🚀 Web Server aktif di port ${PORT}`));
// ===========================================================================

const mineflayer = require('mineflayer');
const TelegramBot = require('node-telegram-bot-api');

/**
 * ==========================================
 * KONFIGURASI UTAMA - SETTINGAN KHUSUS PIP
 * ==========================================
 */
const TELE_TOKEN = '8795043034:AAH3nwC_-ectrsGhxk8thl6Gi79aGf_bz1U'; 
const MY_CHAT_ID = '5009868337'; 
const MASTER_IGN = 'oooiiiuuupy'; 
const AUTHORIZED_PLAYERS = ['oooiiiuuupy']; 
const PASSWORD_LOGIN = '/login apipgacor'; 

const teleBot = new TelegramBot(TELE_TOKEN, {polling: true});
let startTime = Date.now();
let isSitting = false; 
let targetToTrack = null; 

function createBot() {
  const bot = mineflayer.createBot({
    host: 'play.garadez.com',
    port: 25565,
    username: 'ApipGacorKali',
    version: "1.21",
    connectTimeout: 60000 
  });

  const mainKeyboard = {
    reply_markup: {
      keyboard: [
        ['/home', 'Status Darah', 'Cek Lokasi'], 
        ['Cek Tas', 'Makan', 'Cek Status Bot'],
        ['Hadap Depan', '/sit', 'Berdiri (Shift)'],
        ['Buang Semua Item']
      ],
      resize_keyboard: true
    }
  };

  /**
   * FITUR TRACKING (MEMANTAU)
   */
  bot.on('physicTick', () => {
    if (targetToTrack) {
      const targetEntity = bot.players[targetToTrack]?.entity;
      if (targetEntity) {
        bot.lookAt(targetEntity.position.offset(0, targetEntity.height, 0));
      }
    }
  });

  /**
   * NOTIFIKASI DAMAGE (DIPUKUL ORANG + NICK)
   */
  bot.on('entityHurt', (entity) => {
    if (entity.username === bot.username) {
      const attacker = bot.nearestEntity((e) => e.type === 'player' || e.type === 'mob');
      const attackerName = attacker ? (attacker.username || attacker.displayName || attacker.name) : "Tidak dikenal";
      teleBot.sendMessage(MY_CHAT_ID, `⚠️ **BOT DISERANG!**\n💢 Pemukul: \`${attackerName}\`\n❤️ Sisa HP: ${Math.round(bot.health)}`);
    }
  });

  function getFullStatus() {
    const diff = Math.floor((Date.now() - startTime) / 1000);
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    const monitoring = targetToTrack ? targetToTrack : "Tidak ada";
    return `📊 **DASHBOARD STATUS**\n⌛ Uptime: ${h}j ${m}m ${s}d\n🎭 Pose: ${isSitting ? "Duduk" : "Berdiri"}\n👀 Memantau: ${monitoring}\n❤️ HP: ${Math.round(bot.health)} | 🍖 Lapar: ${Math.round(bot.food)}`;
  }

  function getInventorySummary() {
    const items = bot.inventory.items();
    if (items.length === 0) return "Tas kosong, Pip.";
    let text = "🎒 **Isi Tas:**\n";
    for (const item of items) text += `- ${item.displayName} (x${item.count})\n`;
    return text;
  }

  bot.on('spawn', () => {
    startTime = Date.now();
    isSitting = false;
    setTimeout(() => {
        bot.chat(PASSWORD_LOGIN);
        teleBot.sendMessage(MY_CHAT_ID, "✅ **ApipGacorKali Aktif!**\nFitur Cek Lokasi & Damage Fixed.", mainKeyboard);
    }, 3000); 
  });

  /**
   * EVENT WHISPER (KONTROL IN-GAME)
   */
  bot.on('whisper', async (username, message) => {
    if (!AUTHORIZED_PLAYERS.includes(username)) return;
    let command = message.replace(/^->\s*me\]\s*/i, '').replace(/^me\]\s*/i, '').trim();
    const lowerCmd = command.toLowerCase();

    if (lowerCmd.startsWith('memantau ')) {
        targetToTrack = command.split(' ')[1];
        teleBot.sendMessage(MY_CHAT_ID, `👀 Mulai memantau: ${targetToTrack}`);
        return;
    }
    if (lowerCmd === 'stop memantau') {
        targetToTrack = null;
        teleBot.sendMessage(MY_CHAT_ID, `🛑 Berhenti memantau.`);
        return;
    }

    if (command.startsWith('/')) {
      bot.chat(command);
      return;
    }

    const keywords = ['cek tas', 'makan', 'duduk', '/sit', 'berdiri', 'hadap depan', 'cek status bot'];
    if (keywords.includes(lowerCmd)) {
      if (lowerCmd === 'cek status bot') teleBot.sendMessage(MY_CHAT_ID, getFullStatus());
      else if (lowerCmd === 'cek tas') teleBot.sendMessage(MY_CHAT_ID, getInventorySummary());
      else if (lowerCmd === 'hadap depan') { targetToTrack = null; bot.look(0, 0, true); }
      else if (lowerCmd === 'makan') {
        const food = bot.inventory.items().find(i => ['golden_carrot', 'cooked_beef', 'steak', 'bread', 'apple'].includes(i.name));
        if (food) { await bot.equip(food, 'hand'); bot.activateItem(); setTimeout(() => bot.deactivateItem(), 3000); }
      } else if (['duduk', '/sit'].includes(lowerCmd)) { bot.chat('/sit'); isSitting = true; }
      else if (lowerCmd === 'berdiri') {
        bot.setControlState('sneak', true);
        setTimeout(() => { bot.setControlState('sneak', false); isSitting = false; }, 250);
      }
      return;
    }
    if (command.length > 0) bot.chat(command);
  });

  /**
   *
