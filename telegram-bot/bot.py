import asyncio
import base64
import html
import json
import logging
import os
from io import BytesIO

from dotenv import load_dotenv
from openai import OpenAI
from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters

from product_card import build_product_card

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("dealhub-bot")

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
VISION_MODEL = os.getenv("OPENAI_VISION_MODEL", "gpt-4.1-mini")

if not BOT_TOKEN:
    raise RuntimeError("Set TELEGRAM_BOT_TOKEN in .env")
if not OPENAI_API_KEY:
    raise RuntimeError("Set OPENAI_API_KEY in .env")

ai = OpenAI(api_key=OPENAI_API_KEY)

ANALYSIS_PROMPT = """
Ты — специалист по товарному контенту интернет-магазина DealHub.
Проанализируй фотографию товара. Отвечай на русском языке и верни только JSON со следующими полями:
{
  "product_name": "короткое название без выдуманного бренда",
  "category": "категория",
  "short_pitch": "продающий подзаголовок, одно предложение",
  "description": "понятное и убедительное описание товара, 2-4 предложения",
  "features": ["до 4 характеристик, только видимые или достоверно выводимые"],
  "condition": "что можно сказать о состоянии по фото; если нельзя определить — 'Требует проверки'",
  "visual_facts": ["2-4 факта, которые действительно видны на фото"],
  "uncertain": ["важные сведения, которые нельзя подтвердить по фото"],
  "search_tags": ["до 8 поисковых тегов"]
}
Не угадывай точную модель, материал, размеры, совместимость, комплектность, цену, происхождение или бренд.
Если маркировка читается — используй её осторожно. Отличай наблюдаемые факты от предположений.
Не называй товар новым, оригинальным или сертифицированным без подтверждения.
"""

def analyse_product(image_bytes: bytes) -> dict:
    encoded = base64.b64encode(image_bytes).decode("ascii")
    response = ai.responses.create(
        model=VISION_MODEL,
        input=[{
            "role": "user",
            "content": [
                {"type": "input_text", "text": ANALYSIS_PROMPT},
                {"type": "input_image", "image_url": f"data:image/jpeg;base64,{encoded}"},
            ],
        }],
        text={"format": {"type": "json_object"}},
    )
    data = json.loads(response.output_text)
    for key in ("product_name", "category", "short_pitch", "description", "condition"):
        data.setdefault(key, "Требует уточнения")
    for key in ("features", "visual_facts", "uncertain", "search_tags"):
        if not isinstance(data.get(key), list):
            data[key] = []
    return data

def format_result(data: dict) -> str:
    safe = lambda value: html.escape(str(value))
    lines = [
        f"🛍 <b>{safe(data['product_name'])}</b>",
        f"<i>{safe(data['short_pitch'])}</i>",
        "",
        safe(data["description"]),
        "",
        "<b>Характеристики и наблюдения:</b>",
    ]
    for item in (data.get("features") or data.get("visual_facts") or [])[:4]:
        lines.append(f"• {safe(item)}")
    lines += ["", f"<b>Состояние:</b> {safe(data['condition'])}"]
    uncertain = data.get("uncertain", [])
    if uncertain:
        lines += ["", "<b>Нужно подтвердить:</b>"]
        lines.extend(f"• {safe(item)}" for item in uncertain[:4])
    tags = data.get("search_tags", [])
    if tags:
        lines += ["", "<b>Поисковые теги:</b> " + " · ".join(safe(tag) for tag in tags[:8])]
    lines += ["", "Проверь характеристики перед публикацией. Цена и наличие не определяются по фото."]
    return "\n".join(lines)

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await update.message.reply_text(
        "Привет! Я DealHub Business Bot. 📦\n\n"
        "Пришли фотографию товара — я распознаю его, подготовлю описание, "
        "характеристики, поисковые теги и графическую карточку в стиле DealHub.\n\n"
        "Пока работаю на русском языке. Все неподтверждённые характеристики отмечаю отдельно."
    )

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await start(update, context)

async def handle_photo(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    message = update.message
    status = await message.reply_text("🔎 Анализирую фотографию и готовлю карточку DealHub…")
    try:
        photo = message.photo[-1]
        telegram_file = await context.bot.get_file(photo.file_id)
        image_bytes = bytes(await telegram_file.download_as_bytearray())
        data = await asyncio.to_thread(analyse_product, image_bytes)
        card_bytes = await asyncio.to_thread(build_product_card, image_bytes, data)
        await status.delete()
        await message.reply_photo(
            photo=BytesIO(card_bytes),
            caption="DEALHUB / PRODUCT CARD\nЧерновик карточки. Проверь данные перед публикацией.",
        )
        await message.reply_text(format_result(data), parse_mode="HTML")
    except Exception:
        log.exception("Product analysis failed")
        await status.edit_text(
            "Не получилось обработать фото. Попробуй отправить изображение ещё раз. "
            "Если ошибка повторится, проверь настройки API."
        )

async def handle_other(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await update.message.reply_text("Отправь фотографию товара как изображение или используй /help.")

def main() -> None:
    app = Application.builder().token(BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("help", help_command))
    app.add_handler(MessageHandler(filters.PHOTO, handle_photo))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_other))
    log.info("DealHub Business Bot is starting")
    app.run_polling()

if __name__ == "__main__":
    main()
