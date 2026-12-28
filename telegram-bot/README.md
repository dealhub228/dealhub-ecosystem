# DealHub Business Telegram Bot

Telegram assistant that analyses a product photo, drafts a product listing, and creates a branded DealHub product-card image.

## Features (MVP)
- Receives a Telegram photo.
- Uses a vision-capable OpenAI model to identify visible product details.
- Drafts a Russian product name, pitch, description, visible features, uncertainty notes, and search tags.
- Creates a 1080x1350 product-card graphic using the DealHub palette.
- Explicitly avoids guessing price, stock, exact model, material, dimensions, compatibility, or authenticity.

## Run locally
1. Create a Telegram bot with [@BotFather](https://t.me/BotFather) and copy its token.
2. Create an OpenAI API key.
3. Copy `.env.example` to `.env` and fill in both secrets.
4. Install Python 3.11+.
5. Run:

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
python bot.py
```

## Security
- Never commit `.env` or paste tokens into chat.
- Rotate the Telegram token with BotFather if it is exposed.
- Use a private deployment environment for production.
- This MVP does not publish listings to a store; it prepares drafts for human review.

## Next
- Add language selection (RU/EN/CZ).
- Add product category templates and store-specific export formats.
- Add an approval workflow and persistent product catalogue.
- Deploy with a process manager or container and monitoring.
