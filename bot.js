require('dotenv').config();

const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const WEATHER_KEY = process.env.OPENWEATHER_API_KEY;

if (!TOKEN) {
  console.error('ERROR: TELEGRAM_BOT_TOKEN не задан в .env');
  process.exit(1);
}

if (!WEATHER_KEY) {
  console.error('ERROR: OPENWEATHER_API_KEY не задан в .env');
  // можно не выходить, но чтобы по лабораторной было честно – лучше выйти
  process.exit(1);
}

// создаём бота в режиме long polling
const bot = new TelegramBot(TOKEN, { polling: true });

console.log('Бот запущен. Ожидаю сообщения...');

// ========== /start ==========
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const name = msg.from.first_name || 'путешественник';

  console.log(`/start от ${chatId} (${name})`);

  const text =
    `Привет, ${name}! 👋\n` +
    `Я бот-путеводитель.\n\n` +
    `Я умею:\n` +
    `• отвечать на простые сообщения\n` +
    `• отправлять картинку и стикер\n` +
    `• показывать погоду: /weather Город`;

  bot.sendMessage(chatId, text);
});

// ========== /help ==========
bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  console.log(`/help от ${chatId}`);

  const text =
    `Доступные команды:\n\n` +
    `/start — начать\n` +
    `/help — справка\n` +
    `/weather Город — погода в указанном городе\n\n` +
    `Также попробуй написать: "привет", "картинка" или "стикер".`;

  bot.sendMessage(chatId, text);
});

// ========== /weather <город> ==========
bot.onText(/\/weather (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const city = match[1].trim();

  console.log(`/weather "${city}" от ${chatId}`);

  if (!city) {
    return bot.sendMessage(
      chatId,
      'Пожалуйста, укажи город. Пример: /weather Курск'
    );
  }

  try {
    const url = 'https://api.openweathermap.org/data/2.5/weather';

    const params = {
      q: city,
      appid: WEATHER_KEY,
      units: 'metric',
      lang: 'ru',
    };

    const response = await axios.get(url, { params });

    console.log('Ответ OpenWeather:', response.status, response.data?.name);

    const data = response.data;

    const description = data.weather[0].description;
    const temp = data.main.temp;
    const feels = data.main.feels_like;
    const humidity = data.main.humidity;

    const text =
      `Погода в городе *${data.name}*:\n` +
      `• ${description}\n` +
      `• Температура: ${temp}°C\n` +
      `• Ощущается как: ${feels}°C\n` +
      `• Влажность: ${humidity}%`;

    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
  } catch (err) {
    // Очень важно логировать ошибку
    if (err.response) {
      console.error(
        'OpenWeather error:',
        err.response.status,
        err.response.data
      );
    } else {
      console.error('OpenWeather error:', err.message);
    }

    bot.sendMessage(
      chatId,
      `Не удалось получить погоду для города "${city}". ` +
        `Возможные причины: неверное название города или проблема с API.`
    );
  }
});

// ========== Общий обработчик сообщений ==========
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = (msg.text || '').toLowerCase();

  console.log(`Сообщение от ${chatId}: ${text}`);

  // Не мешаем обработке команд (их уже отловили onText)
  if (text.startsWith('/')) {
    return;
  }

  if (text.includes('привет') || text.includes('здравств')) {
    return bot.sendMessage(
      chatId,
      'Привет! Я бот-путеводитель по Курску. Напиши /help, чтобы узнать, что я умею 🙂'
    );
  }

  if (text.includes('картинка') || text.includes('фото')) {
    const photoUrl =
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Kursk_As_in_August_2016_img3.jpg/640px-Kursk_As_in_August_2016_img3.jpg';

    return bot.sendPhoto(chatId, photoUrl, {
      caption: 'Вот красивый вид Курска 🏙',
    });
  }

  if (text.includes('стикер')) {
    const stickerId =
      'CAACAgIAAxkBAAEEDwRkbiVyaVvV_0eQ9U1Lk0kTUz7F2AAC8QADwDZPE1bEj2wYfoZTNAQ'; // замени на свой при желании

    return bot.sendSticker(chatId, stickerId);
  }

  bot.sendMessage(
    chatId,
    'Я пока не знаю, что ответить на это сообщение 🤔\nПопробуй команды /help или /weather Город.'
  );
});
