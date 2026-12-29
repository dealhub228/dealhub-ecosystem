const crypto = require("crypto");

const BOT_USERNAME = "DealHubMarketBot";
const SITE_URL = "https://dealhub-cz-ippc.onrender.com";

module.exports = function registerTelegram(app, prisma) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

  async function telegram(method, body) {
    if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.description || `Telegram API ${method} failed`);
    return data.result;
  }

  async function send(chatId, text, replyMarkup) {
    return telegram("sendMessage", {
      chat_id: chatId,
      text,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      disable_web_page_preview: true
    });
  }

  const menu = {
    inline_keyboard: [
      [{ text: "🛍 Каталог", callback_data: "catalog" }, { text: "🎁 Mystery Boxes", callback_data: "mystery" }],
      [{ text: "🤖 Связаться с ATLAS", callback_data: "agent" }],
      [{ text: "🌐 Открыть DealHub CZ", url: SITE_URL }]
    ]
  };

  function productText(p) {
    const price = p.priceMinor > 0
      ? new Intl.NumberFormat("cs-CZ", { style: "currency", currency: p.currency || "CZK" }).format(p.priceMinor / 100)
      : "Цена по запросу";
    return `• ${p.title}\nКатегория: ${p.category}\nСостояние: ${p.condition}\nЦена: ${price}`;
  }

  async function showProducts(chatId, mysteryOnly = false) {
    const items = await prisma.product.findMany({
      where: {
        active: true,
        ...(mysteryOnly ? {
          OR: [
            { category: { contains: "mystery", mode: "insensitive" } },
            { category: { contains: "box", mode: "insensitive" } },
            { title: { contains: "mystery", mode: "insensitive" } }
          ]
        } : {})
      },
      select: { title: true, category: true, condition: true, priceMinor: true, currency: true },
      orderBy: { createdAt: "desc" },
      take: 12
    });
    if (!items.length) {
      await send(chatId, mysteryOnly
        ? "🎁 Сейчас Mystery Boxes ещё не опубликованы. Напишите нам — поможем уточнить ближайшее поступление."
        : "Каталог пока наполняется. Посмотрите обновления на сайте DealHub CZ.", menu);
      return;
    }
    const heading = mysteryOnly ? "🎁 Mystery Boxes" : "🛍 Актуальные предложения DealHub CZ";
    await send(chatId, heading + "\n\n" + items.map(productText).join("\n\n") + "\n\nДля заказа откройте сайт или свяжитесь с ATLAS.", menu);
  }

  async function handleMessage(message) {
    const chatId = message.chat.id;
    const text = String(message.text || "").trim();
    const command = text.split(/\s+/)[0].split("@")[0].toLowerCase();

    if (command === "/start" || command === "/help") {
      await send(chatId,
        "Добро пожаловать в DealHub CZ! 👋\n\nЗдесь можно посмотреть оптовые палеты, товары и Mystery Boxes, а также связаться с командой DealHub.\n\nВыберите действие:",
        menu);
      return;
    }
    if (command === "/catalog") return showProducts(chatId, false);
    if (command === "/mystery") return showProducts(chatId, true);
    if (command === "/agent") {
      await send(chatId,
        adminChatId
          ? "🤖 ATLAS на связи. Напишите следующим сообщением ваш вопрос или запрос — передам его администратору DealHub."
          : "🤖 Связь с ATLAS пока настраивается. Откройте DealHub CZ и воспользуйтесь кнопкой агента на сайте.",
        menu);
      return;
    }
    if (text && adminChatId) {
      const from = message.from || {};
      const who = [from.first_name, from.last_name].filter(Boolean).join(" ") || "Пользователь Telegram";
      await telegram("sendMessage", {
        chat_id: adminChatId,
        text: `📩 Сообщение DealHubMarketBot\nОт: ${who}\nTelegram ID: ${from.id || "неизвестен"}\n\n${text.slice(0, 3000)}`
      });
      await send(chatId, "Спасибо! Передал сообщение команде DealHub. Мы ответим, как только сможем.", menu);
      return;
    }
    await send(chatId, "Выберите действие в меню или используйте /catalog, /mystery, /agent.", menu);
  }

  async function handleUpdate(update) {
    if (update.callback_query) {
      const query = update.callback_query;
      await telegram("answerCallbackQuery", { callback_query_id: query.id });
      const chatId = query.message?.chat?.id;
      if (!chatId) return;
      if (query.data === "catalog") return showProducts(chatId, false);
      if (query.data === "mystery") return showProducts(chatId, true);
      if (query.data === "agent") return handleMessage({ chat: { id: chatId }, text: "/agent" });
      return;
    }
    if (update.message) await handleMessage(update.message);
  }

  app.post("/api/telegram/webhook", async (req, res) => {
    if (!secret || req.get("x-telegram-bot-api-secret-token") !== secret) {
      return res.sendStatus(401);
    }
    res.sendStatus(200);
    try {
      await handleUpdate(req.body || {});
    } catch (error) {
      console.error("Telegram update failed:", error.message);
    }
  });

  async function configureWebhook() {
    if (!token) {
      console.log("Telegram bot disabled: TELEGRAM_BOT_TOKEN is not set");
      return;
    }
    if (!secret) {
      console.warn("Telegram bot webhook not configured: TELEGRAM_WEBHOOK_SECRET is not set");
      return;
    }
    const baseUrl = process.env.RENDER_EXTERNAL_URL || SITE_URL;
    const url = `${baseUrl.replace(/\/$/, "")}/api/telegram/webhook`;
    try {
      await telegram("setWebhook", {
        url,
        secret_token: secret,
        allowed_updates: ["message", "callback_query"],
        drop_pending_updates: false
      });
      await telegram("setMyCommands", {
        commands: [
          { command: "start", description: "Открыть главное меню" },
          { command: "catalog", description: "Посмотреть каталог" },
          { command: "mystery", description: "Mystery Boxes" },
          { command: "agent", description: "Связаться с ATLAS" },
          { command: "help", description: "Помощь" }
        ]
      });
      console.log("Telegram webhook configured:", url);
    } catch (error) {
      console.error("Telegram webhook setup failed:", error.message);
    }
  }

  if (token && secret) setTimeout(configureWebhook, 1500);
};
