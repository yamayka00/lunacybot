// ============================================
// 🤖 LunacyMedia Telegram Bot + API Server
// ============================================
// Для Railway:
//   1. Добавь переменные окружения: BOT_TOKEN, ADMIN_IDS
//   2. Railway автоматически задаёт PORT
//
// Локально:
//   node bot.js
// ============================================

import TelegramBot from 'node-telegram-bot-api';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// ⚙️ НАСТРОЙКИ
// ============================================
// Railway: задай BOT_TOKEN и ADMIN_IDS в переменных окружения
// Локально: можно вписать прямо сюда

const BOT_TOKEN = process.env.BOT_TOKEN || '8709520060:AAFiJ5RGR0Cv_EFtx7kTUDoYfgPx8U6j008';
const API_PORT = parseInt(process.env.PORT || '3001');

// ============================================
// 👑 СПИСОК АДМИНОВ
// ============================================
// В Railway: задай переменную ADMIN_IDS = "7822594120,123456789"
// Локально: впиши ID через запятую в массив ниже

const ADMIN_IDS = process.env.ADMIN_IDS
  ? process.env.ADMIN_IDS.split(',').map(id => parseInt(id.trim()))
  : [7822594120];

// ============================================
// 📦 База данных (JSON файл)
// ============================================

const DB_FILE = process.env.DB_PATH || './lunacy_db.json';

const defaultDB = {
  users: {},
  team: {},
  applications: [],
  payouts: [],
  stats: { totalPaid: 0, payoutsProcessed: 0 }
};

let db = { ...defaultDB };

function saveDB() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (e) {
    console.error('❌ Ошибка сохранения БД:', e.message);
  }
}

function loadDB() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      db = { ...defaultDB, ...data };
      if (!db.users) db.users = {};
      if (!db.team) db.team = {};
      if (!db.applications) db.applications = [];
      if (!db.payouts) db.payouts = [];
      if (!db.stats) db.stats = { totalPaid: 0, payoutsProcessed: 0 };
      console.log('✅ БД загружена');
    } else {
      saveDB();
      console.log('📄 Создана новая БД');
    }
  } catch (e) {
    console.log('⚠️ Ошибка загрузки БД, создаю новую:', e.message);
    saveDB();
  }
}

loadDB();

// ============================================
// 🤖 Инициализация бота
// ============================================

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

console.log('🤖 Бот подключается к Telegram...');

bot.on('polling_error', (error) => {
  console.error('❌ Ошибка polling:', error.code, error.message);
});

// ============================================
// 🔄 Состояния пользователей (для форм)
// ============================================

const userStates = {};
function setState(id, s) { userStates[id] = s; }
function getState(id) { return userStates[id] || null; }
function clearState(id) { delete userStates[id]; }

// ============================================
// ⌨️ Клавиатуры
// ============================================

function getMainKeyboard() {
  return {
    reply_markup: {
      keyboard: [
        [{ text: '📝 Заявка' }, { text: '💰 Прайс' }],
        [{ text: 'ℹ️ Информация' }, { text: '💸 Выплата' }],
        [{ text: '👤 Профиль' }],
      ],
      resize_keyboard: true,
    }
  };
}

// ============================================
// 📌 /start — Приветствие
// ============================================

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  if (!db.users[chatId]) {
    db.users[chatId] = {
      telegramId: chatId,
      name: msg.from.first_name || '',
      username: msg.from.username ? '@' + msg.from.username : 'нет',
      totalEarned: 0,
      payoutsReceived: 0,
      payoutsPending: 0,
      status: '',
      joinDate: new Date().toISOString(),
    };
    saveDB();
  }

  bot.sendMessage(chatId,
    'Привет! Это бот медиа команды проекта *LunacyGrief*\n\n' +
    'Здесь ты можешь ознакомиться с прайсом видео и подать заявку в команду!',
    { parse_mode: 'Markdown', ...getMainKeyboard() }
  );
});

// ============================================
// 📝 Заявка на вступление
// ============================================

bot.onText(/📝 Заявка/, (msg) => {
  const chatId = msg.chat.id;

  if (db.team[chatId]) {
    bot.sendMessage(chatId, '✅ Вы уже в команде!');
    return;
  }

  bot.sendMessage(chatId, '📹 Выберите платформу:', {
    reply_markup: {
      inline_keyboard: [
        [
          { text: '🎬 YouTube', callback_data: 'join_youtube' },
          { text: '🎵 TikTok', callback_data: 'join_tiktok' },
        ]
      ]
    }
  });
});

// ============================================
// 💰 Прайс
// ============================================

bot.onText(/💰 Прайс/, (msg) => {
  const chatId = msg.chat.id;

  const text =
    '💰 Цены за просмотры\n\n' +
    '⚠️ Важные условия при подаче на выплату:\n\n' +
    '• Просмотры не стакаются. (Нельзя скидывать 2 и более видосов на одну выплату)\n\n' +
    '• Если видео-ролику больше 1 дня — выплата не будет осуществлена\n\n' +
    '━━━━━━━━━━━━━━━━━━\n\n' +
    '📊 Сам прайс за просмотры:\n\n' +
    'Если вы достигли отметки ниже прописанных просмотров, смело подавайте заявку на выплату.\n\n' +
    '🔹 4000 просмотров = 300 рублей\n' +
    '🔹 2000 просмотров = 200 рублей\n\n' +
    '━━━━━━━━━━━━━━━━━━\n\n' +
    '💳 Реквизиты для получения выплат:\n\n' +
    'При подаче заявки на выплату вы выбираете удобный способ:\n\n' +
    '🏦 СБП — по номеру телефона (Т-Банк, Сбер и др.)\n' +
    '  Пример: по СБП +7 999 123-45-67 Т-Банк\n\n' +
    '🎮 FunPay — на ваш аккаунт FunPay\n' +
    '  Пример: funpay.com/users/ваш_ник\n\n' +
    '🏛 Другой банк — перевод на карту\n' +
    '  Пример: 2200 **** **** 1234 Сбер';

  bot.sendMessage(chatId, text);
});

// ============================================
// ℹ️ Информация
// ============================================

bot.onText(/ℹ️ Информация/, (msg) => {
  const chatId = msg.chat.id;

  bot.sendMessage(chatId,
    'ℹ️ Информация о проекте\n\n' +
    '🎮 LunacyGrief — это медиа проект, который объединяет талантливых контент-мейкеров.\n\n' +
    '📹 Мы создаём качественный видео-контент и помогаем авторам монетизировать их творчество.\n\n' +
    '💼 Присоединяйся к нашей команде и начни зарабатывать на своём контенте!\n\n' +
    '🌐 Поддерживаемые платформы: YouTube и TikTok\n\n' +
    '📩 По всем вопросам обращайтесь к администрации.'
  );
});

// ============================================
// 💸 Выплата
// ============================================

bot.onText(/💸 Выплата/, (msg) => {
  const chatId = msg.chat.id;

  if (!db.team[chatId]) {
    bot.sendMessage(chatId, '❌ Вы не в команде! Сначала подайте заявку на вступление.');
    return;
  }

  bot.sendMessage(chatId, '📹 Выберите платформу для выплаты:', {
    reply_markup: {
      inline_keyboard: [
        [
          { text: '🎬 YouTube', callback_data: 'payout_youtube' },
          { text: '🎵 TikTok', callback_data: 'payout_tiktok' },
        ]
      ]
    }
  });
});

// ============================================
// 👤 Профиль
// ============================================

bot.onText(/👤 Профиль/, (msg) => {
  const chatId = msg.chat.id;
  const user = db.users[chatId];

  if (!user) {
    bot.sendMessage(chatId, 'Профиль не найден. Нажмите /start');
    return;
  }

  const isInTeam = !!db.team[chatId];
  const status = isInTeam ? 'В команде ✅' : (user.status || 'Не в команде');

  bot.sendMessage(chatId,
    '👤 Ваш профиль\n\n' +
    '📛 Имя: ' + user.name + '\n' +
    '🆔 Telegram ID: ' + user.telegramId + '\n' +
    '📱 Username: ' + user.username + '\n\n' +
    '━━━━━━━━━━━━━━━━━━\n\n' +
    '⏳ Статус: ' + status + '\n\n' +
    '━━━━━━━━━━━━━━━━━━\n\n' +
    '💰 Финансы:\n\n' +
    '💵 Всего заработано: ' + (user.totalEarned || 0) + '₽\n' +
    '📊 Выплат получено: ' + (user.payoutsReceived || 0) + '\n' +
    '⏳ Выплат ожидает: ' + (user.payoutsPending || 0)
  );
});

// ============================================
// 🔘 Callback queries (инлайн кнопки)
// ============================================

bot.on('callback_query', (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;
  bot.answerCallbackQuery(query.id);

  if (data === 'join_youtube' || data === 'join_tiktok') {
    const platform = data === 'join_youtube' ? 'youtube' : 'tiktok';
    setState(chatId, { step: 'join_link', platform, type: 'join' });
    bot.sendMessage(chatId, '🔗 Отправьте ссылку на ваш профиль:');
    return;
  }

  if (data === 'payout_youtube' || data === 'payout_tiktok') {
    const platform = data === 'payout_youtube' ? 'youtube' : 'tiktok';
    setState(chatId, { step: 'payout_views', platform, type: 'payout' });
    bot.sendMessage(chatId, '👁 Сколько просмотров на видео? (число)');
    return;
  }

  if (data.startsWith('admin_approve_join_')) {
    const appId = data.replace('admin_approve_join_', '');
    const app = db.applications.find(a => a.id === appId);
    if (app && app.status === 'pending') {
      app.status = 'approved';
      db.team[app.telegramId] = {
        telegramId: app.telegramId,
        name: app.name,
        username: app.username,
        platform: app.platform,
        profileLink: app.profileLink,
        subscribers: app.subscribers,
        avgViews: app.avgViews,
        joinDate: new Date().toISOString().split('T')[0],
        totalEarned: 0, payoutsReceived: 0, payoutsPending: 0,
      };
      if (db.users[app.telegramId]) db.users[app.telegramId].status = 'В команде ✅';
      saveDB();
      bot.editMessageText('✅ Заявка от ' + app.name + ' одобрена!', { chat_id: chatId, message_id: query.message.message_id });
      bot.sendMessage(app.telegramId, '🎉 Ваша заявка на вступление в команду LunacyGrief одобрена!\n\nТеперь вы можете подавать заявки на выплаты.').catch(() => {});
    }
    return;
  }

  if (data.startsWith('admin_reject_join_')) {
    const appId = data.replace('admin_reject_join_', '');
    const app = db.applications.find(a => a.id === appId);
    if (app && app.status === 'pending') {
      app.status = 'rejected';
      saveDB();
      bot.editMessageText('❌ Заявка от ' + app.name + ' отклонена.', { chat_id: chatId, message_id: query.message.message_id });
      bot.sendMessage(app.telegramId, '😔 К сожалению, ваша заявка на вступление была отклонена.').catch(() => {});
    }
    return;
  }

  if (data.startsWith('admin_approve_payout_')) {
    const appId = data.replace('admin_approve_payout_', '');
    const app = db.payouts.find(a => a.id === appId);
    if (app && app.status === 'pending') {
      app.status = 'approved';
      db.stats.totalPaid += app.amount;
      db.stats.payoutsProcessed += 1;
      if (db.users[app.telegramId]) {
        db.users[app.telegramId].totalEarned = (db.users[app.telegramId].totalEarned || 0) + app.amount;
        db.users[app.telegramId].payoutsReceived = (db.users[app.telegramId].payoutsReceived || 0) + 1;
        if (db.users[app.telegramId].payoutsPending > 0) db.users[app.telegramId].payoutsPending -= 1;
      }
      if (db.team[app.telegramId]) {
        db.team[app.telegramId].totalEarned = (db.team[app.telegramId].totalEarned || 0) + app.amount;
        db.team[app.telegramId].payoutsReceived = (db.team[app.telegramId].payoutsReceived || 0) + 1;
      }
      saveDB();
      bot.editMessageText('✅ Выплата ' + app.amount + '₽ для ' + app.name + ' одобрена!', { chat_id: chatId, message_id: query.message.message_id });
      bot.sendMessage(app.telegramId, '🎉 Выплата одобрена!\n\n💰 Сумма: ' + app.amount + '₽\n💳 Реквизиты: ' + app.requisites + '\n\nДеньги будут отправлены в ближайшее время!').catch(() => {});
    }
    return;
  }

  if (data.startsWith('admin_reject_payout_')) {
    const appId = data.replace('admin_reject_payout_', '');
    const app = db.payouts.find(a => a.id === appId);
    if (app && app.status === 'pending') {
      app.status = 'rejected';
      if (db.users[app.telegramId] && db.users[app.telegramId].payoutsPending > 0) {
        db.users[app.telegramId].payoutsPending -= 1;
      }
      saveDB();
      bot.editMessageText('❌ Выплата для ' + app.name + ' отклонена.', { chat_id: chatId, message_id: query.message.message_id });
      bot.sendMessage(app.telegramId, '😔 Ваша заявка на выплату была отклонена. Проверьте условия и попробуйте снова.').catch(() => {});
    }
    return;
  }
});

// ============================================
// 📝 Пошаговые формы
// ============================================

bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;
  const state = getState(chatId);

  if (!state || !text) return;

  if (text.startsWith('/') || ['📝', '💰', 'ℹ️', '💸', '👤', '🔧'].some(e => text.startsWith(e))) {
    clearState(chatId);
    return;
  }

  // ---- ЗАЯВКА НА ВСТУПЛЕНИЕ ----
  if (state.type === 'join') {
    if (state.step === 'join_link') {
      state.profileLink = text;
      state.step = 'join_subscribers';
      setState(chatId, state);
      bot.sendMessage(chatId, '👥 Сколько у вас подписчиков? (число)');
      return;
    }
    if (state.step === 'join_subscribers') {
      const num = parseInt(text.replace(/\s/g, ''));
      if (isNaN(num)) { bot.sendMessage(chatId, '❌ Введите число!'); return; }
      state.subscribers = num;
      state.step = 'join_views';
      setState(chatId, state);
      bot.sendMessage(chatId, '👁 Средние просмотры на видео? (число)');
      return;
    }
    if (state.step === 'join_views') {
      const num = parseInt(text.replace(/\s/g, ''));
      if (isNaN(num)) { bot.sendMessage(chatId, '❌ Введите число!'); return; }
      state.avgViews = num;
      state.step = 'join_reason';
      setState(chatId, state);
      bot.sendMessage(chatId, '💬 Почему хотите к нам?');
      return;
    }
    if (state.step === 'join_reason') {
      state.reason = text;
      const appId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
      const application = {
        id: appId,
        type: 'join',
        telegramId: chatId,
        name: msg.from.first_name || 'Без имени',
        username: msg.from.username ? '@' + msg.from.username : 'нет',
        platform: state.platform,
        profileLink: state.profileLink,
        subscribers: state.subscribers,
        avgViews: state.avgViews,
        reason: state.reason,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      db.applications.push(application);
      saveDB();
      clearState(chatId);
      bot.sendMessage(chatId, '✅ Заявка отправлена!\n\nОжидайте ответа от администрации.');

      const pe = state.platform === 'youtube' ? '🎬 YouTube' : '🎵 TikTok';
      ADMIN_IDS.forEach(adminId => {
        bot.sendMessage(adminId,
          '📝 Новая заявка на вступление!\n\n' +
          '👤 Имя: ' + application.name + '\n' +
          '📱 Username: ' + application.username + '\n' +
          '🆔 ID: ' + application.telegramId + '\n' +
          '📹 Платформа: ' + pe + '\n' +
          '🔗 Профиль: ' + application.profileLink + '\n' +
          '👥 Подписчики: ' + application.subscribers + '\n' +
          '👁 Ср. просмотры: ' + application.avgViews + '\n' +
          '💬 Причина: ' + application.reason,
          {
            reply_markup: {
              inline_keyboard: [[
                { text: '✅ Одобрить', callback_data: 'admin_approve_join_' + appId },
                { text: '❌ Отклонить', callback_data: 'admin_reject_join_' + appId },
              ]]
            }
          }
        ).catch(() => {});
      });
      return;
    }
  }

  // ---- ЗАЯВКА НА ВЫПЛАТУ ----
  if (state.type === 'payout') {
    if (state.step === 'payout_views') {
      const num = parseInt(text.replace(/\s/g, ''));
      if (isNaN(num)) { bot.sendMessage(chatId, '❌ Введите число!'); return; }
      let amount = 0;
      if (num >= 4000) amount = 300;
      else if (num >= 2000) amount = 200;
      else {
        bot.sendMessage(chatId, '❌ Минимум 2000 просмотров для выплаты!');
        clearState(chatId);
        return;
      }
      state.views = num;
      state.amount = amount;
      state.step = 'payout_requisites';
      setState(chatId, state);
      bot.sendMessage(chatId,
        '💰 Сумма выплаты: ' + amount + '₽\n\n' +
        '💳 Укажите ваши реквизиты:\n\n' +
        '• СБП: +7 999 123-45-67 Т-Банк\n' +
        '• FunPay: funpay.com/users/ник\n' +
        '• Карта: 2200 **** **** 1234 Сбер'
      );
      return;
    }
    if (state.step === 'payout_requisites') {
      state.requisites = text;
      state.step = 'payout_video';
      setState(chatId, state);
      bot.sendMessage(chatId, '🔗 Отправьте ссылку на видео:');
      return;
    }
    if (state.step === 'payout_video') {
      state.videoLink = text;
      const appId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
      const payout = {
        id: appId,
        type: 'payout',
        telegramId: chatId,
        name: msg.from.first_name || 'Без имени',
        username: msg.from.username ? '@' + msg.from.username : 'нет',
        platform: state.platform,
        views: state.views,
        requisites: state.requisites,
        videoLink: state.videoLink,
        amount: state.amount,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      db.payouts.push(payout);
      if (db.users[chatId]) db.users[chatId].payoutsPending = (db.users[chatId].payoutsPending || 0) + 1;
      saveDB();
      clearState(chatId);
      bot.sendMessage(chatId,
        '✅ Заявка на выплату отправлена!\n\n' +
        '💰 Сумма: ' + state.amount + '₽\n' +
        '👁 Просмотры: ' + state.views + '\n' +
        '💳 Реквизиты: ' + state.requisites + '\n\n' +
        'Ожидайте подтверждения от администрации.'
      );

      const pe = state.platform === 'youtube' ? '🎬 YouTube' : '🎵 TikTok';
      ADMIN_IDS.forEach(adminId => {
        bot.sendMessage(adminId,
          '💸 Новая заявка на выплату!\n\n' +
          '👤 Имя: ' + payout.name + '\n' +
          '📱 Username: ' + payout.username + '\n' +
          '🆔 ID: ' + payout.telegramId + '\n' +
          '📹 Платформа: ' + pe + '\n' +
          '👁 Просмотры: ' + payout.views + '\n' +
          '💰 Сумма: ' + payout.amount + '₽\n' +
          '💳 Реквизиты: ' + payout.requisites + '\n' +
          '🔗 Видео: ' + payout.videoLink,
          {
            reply_markup: {
              inline_keyboard: [[
                { text: '✅ Одобрить', callback_data: 'admin_approve_payout_' + appId },
                { text: '❌ Отклонить', callback_data: 'admin_reject_payout_' + appId },
              ]]
            }
          }
        ).catch(() => {});
      });
      return;
    }
  }
});

// ============================================
// 🌐 API СЕРВЕР
// ============================================

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(body)); }
      catch { resolve({}); }
    });
  });
}

function sendJSON(res, data, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Id',
  });
  res.end(JSON.stringify(data));
}

function isAdmin(req) {
  const tgId = parseInt(req.headers['x-telegram-id'] || '0');
  return ADMIN_IDS.includes(tgId);
}

const server = http.createServer(async (req, res) => {
  // CORS
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Id',
    });
    res.end();
    return;
  }

  const url = req.url;

  // ---- Раздача статики из dist/ ----
  if (!url.startsWith('/api/')) {
    const distPath = path.join(__dirname, 'dist');
    let filePath = url === '/' ? '/index.html' : url;
    const fullPath = path.join(distPath, filePath);

    try {
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        const ext = path.extname(fullPath);
        const mimeTypes = {
          '.html': 'text/html; charset=utf-8',
          '.js': 'application/javascript; charset=utf-8',
          '.css': 'text/css; charset=utf-8',
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.svg': 'image/svg+xml',
          '.json': 'application/json',
          '.ico': 'image/x-icon',
          '.woff': 'font/woff',
          '.woff2': 'font/woff2',
        };
        res.writeHead(200, {
          'Content-Type': mimeTypes[ext] || 'application/octet-stream',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(fs.readFileSync(fullPath));
        return;
      }
    } catch {}

    // SPA fallback
    try {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.readFileSync(indexPath));
        return;
      }
    } catch {}

    sendJSON(res, { error: 'dist/ не найден. Выполните: npm run build' }, 404);
    return;
  }

  // ---- Проверка прав админа ----
  if (url.startsWith('/api/')) {
    if (!isAdmin(req)) {
      sendJSON(res, { error: 'Нет доступа' }, 403);
      return;
    }
  }

  // GET /api/check
  if (url === '/api/check' && req.method === 'GET') {
    sendJSON(res, { ok: true, admin: true });
    return;
  }

  // GET /api/applications
  if (url === '/api/applications' && req.method === 'GET') {
    const all = [...db.applications, ...db.payouts];
    sendJSON(res, all);
    return;
  }

  // GET /api/team
  if (url === '/api/team' && req.method === 'GET') {
    sendJSON(res, Object.values(db.team));
    return;
  }

  // GET /api/stats
  if (url === '/api/stats' && req.method === 'GET') {
    const pendingAll = [...db.applications, ...db.payouts].filter(a => a.status === 'pending');
    sendJSON(res, {
      totalPaid: db.stats.totalPaid,
      payoutsProcessed: db.stats.payoutsProcessed,
      payoutsPending: db.payouts.filter(p => p.status === 'pending').length,
      totalMembers: Object.keys(db.team).length,
      totalApplications: pendingAll.length,
      pendingJoins: db.applications.filter(a => a.status === 'pending').length,
      pendingPayouts: db.payouts.filter(p => p.status === 'pending').length,
    });
    return;
  }

  // GET /api/users — все пользователи бота (для рассылки)
  if (url === '/api/users' && req.method === 'GET') {
    const usersArray = Object.values(db.users).map(u => ({
      telegramId: u.telegramId,
      name: u.name,
      username: u.username,
      totalEarned: u.totalEarned || 0,
      payoutsReceived: u.payoutsReceived || 0,
      payoutsPending: u.payoutsPending || 0,
      status: u.status || '',
      joinDate: u.joinDate || '',
    }));
    sendJSON(res, usersArray);
    return;
  }

  // POST /api/broadcast — рассылка сообщений
  if (url === '/api/broadcast' && req.method === 'POST') {
    const body = await parseBody(req);
    const { message } = body;

    if (!message || !message.trim()) {
      sendJSON(res, { error: 'Пустое сообщение' }, 400);
      return;
    }

    const userIds = Object.keys(db.users);
    let sent = 0;
    let failed = 0;

    console.log('📢 Рассылка: "' + message.substring(0, 50) + '..." → ' + userIds.length + ' пользователям');

    for (const id of userIds) {
      try {
        await bot.sendMessage(id, message, { parse_mode: 'Markdown' });
        sent++;
      } catch (err) {
        console.log('   ❌ Не удалось отправить ' + id + ': ' + err.message);
        failed++;
      }
    }

    console.log('📢 Рассылка завершена: ✅ ' + sent + ' / ❌ ' + failed);
    sendJSON(res, { sent, failed });
    return;
  }

  // POST /api/approve
  if (url === '/api/approve' && req.method === 'POST') {
    const body = await parseBody(req);
    const { id, type } = body;

    if (type === 'join') {
      const app = db.applications.find(a => a.id === id);
      if (app && app.status === 'pending') {
        app.status = 'approved';
        db.team[app.telegramId] = {
          telegramId: app.telegramId,
          name: app.name,
          username: app.username,
          platform: app.platform,
          profileLink: app.profileLink,
          subscribers: app.subscribers,
          avgViews: app.avgViews,
          joinDate: new Date().toISOString().split('T')[0],
          totalEarned: 0, payoutsReceived: 0, payoutsPending: 0,
        };
        if (db.users[app.telegramId]) db.users[app.telegramId].status = 'В команде ✅';
        saveDB();
        bot.sendMessage(app.telegramId, '🎉 Ваша заявка на вступление в команду LunacyGrief одобрена!\n\nТеперь вы можете подавать заявки на выплаты.').catch(() => {});
        sendJSON(res, { ok: true });
        return;
      }
    }

    if (type === 'payout') {
      const app = db.payouts.find(a => a.id === id);
      if (app && app.status === 'pending') {
        app.status = 'approved';
        db.stats.totalPaid += app.amount;
        db.stats.payoutsProcessed += 1;
        if (db.users[app.telegramId]) {
          db.users[app.telegramId].totalEarned = (db.users[app.telegramId].totalEarned || 0) + app.amount;
          db.users[app.telegramId].payoutsReceived = (db.users[app.telegramId].payoutsReceived || 0) + 1;
          if (db.users[app.telegramId].payoutsPending > 0) db.users[app.telegramId].payoutsPending -= 1;
        }
        if (db.team[app.telegramId]) {
          db.team[app.telegramId].totalEarned = (db.team[app.telegramId].totalEarned || 0) + app.amount;
          db.team[app.telegramId].payoutsReceived = (db.team[app.telegramId].payoutsReceived || 0) + 1;
        }
        saveDB();
        bot.sendMessage(app.telegramId, '🎉 Выплата одобрена!\n\n💰 Сумма: ' + app.amount + '₽\n💳 Реквизиты: ' + app.requisites + '\n\nДеньги будут отправлены в ближайшее время!').catch(() => {});
        sendJSON(res, { ok: true });
        return;
      }
    }

    sendJSON(res, { error: 'Заявка не найдена' }, 404);
    return;
  }

  // POST /api/reject
  if (url === '/api/reject' && req.method === 'POST') {
    const body = await parseBody(req);
    const { id, type } = body;

    if (type === 'join') {
      const app = db.applications.find(a => a.id === id);
      if (app && app.status === 'pending') {
        app.status = 'rejected';
        saveDB();
        bot.sendMessage(app.telegramId, '😔 К сожалению, ваша заявка на вступление была отклонена.').catch(() => {});
        sendJSON(res, { ok: true });
        return;
      }
    }

    if (type === 'payout') {
      const app = db.payouts.find(a => a.id === id);
      if (app && app.status === 'pending') {
        app.status = 'rejected';
        if (db.users[app.telegramId] && db.users[app.telegramId].payoutsPending > 0) {
          db.users[app.telegramId].payoutsPending -= 1;
        }
        saveDB();
        bot.sendMessage(app.telegramId, '😔 Ваша заявка на выплату была отклонена.').catch(() => {});
        sendJSON(res, { ok: true });
        return;
      }
    }

    sendJSON(res, { error: 'Заявка не найдена' }, 404);
    return;
  }

  // POST /api/kick
  if (url === '/api/kick' && req.method === 'POST') {
    const body = await parseBody(req);
    const { telegramId } = body;

    if (db.team[telegramId]) {
      delete db.team[telegramId];
      if (db.users[telegramId]) db.users[telegramId].status = 'Исключён ❌';
      saveDB();
      bot.sendMessage(telegramId, '😔 Вы были исключены из команды LunacyGrief.').catch(() => {});
      sendJSON(res, { ok: true });
      return;
    }

    sendJSON(res, { error: 'Участник не найден' }, 404);
    return;
  }

  sendJSON(res, { error: 'Not found' }, 404);
});

server.listen(API_PORT, '0.0.0.0', () => {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║   🤖 LunacyMedia Bot запущен!             ║');
  console.log('║   🌐 Порт: ' + API_PORT + '                            ║');
  console.log('╚══════════════════════════════════════════╝');
  console.log('');
  console.log('👑 Админы:', ADMIN_IDS.join(', '));
  console.log('👥 Пользователей в БД:', Object.keys(db.users).length);
  console.log('🎯 Участников команды:', Object.keys(db.team).length);
  console.log('');
});
