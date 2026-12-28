from io import BytesIO
from PIL import Image, ImageDraw, ImageFont, ImageOps

BG = "#080D18"
PANEL = "#101B2C"
CYAN = "#00D9FF"
WHITE = "#EEF5FF"
MUTED = "#91A2B8"

def _font(size: int, bold: bool = False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            pass
    return ImageFont.load_default()

def _wrap(draw, text, font, max_width):
    words = str(text or "").split()
    lines, current = [], ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if draw.textbbox((0, 0), candidate, font=font)[2] <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines

def build_product_card(photo_bytes: bytes, data: dict) -> bytes:
    canvas = Image.new("RGB", (1080, 1350), BG)
    draw = ImageDraw.Draw(canvas)
    margin = 58

    draw.rounded_rectangle((margin, 42, 1022, 112), radius=12, fill=PANEL, outline="#1B3850", width=2)
    draw.text((margin + 24, 58), "DH", font=_font(34, True), fill=CYAN)
    draw.text((margin + 100, 68), "DEALHUB  /  PRODUCT INTELLIGENCE", font=_font(19, True), fill=WHITE)
    draw.ellipse((955, 68, 973, 86), fill=CYAN)

    try:
        product = Image.open(BytesIO(photo_bytes)).convert("RGB")
        product = ImageOps.fit(product, (964, 690), method=Image.Resampling.LANCZOS, centering=(0.5, 0.45))
    except Exception:
        product = Image.new("RGB", (964, 690), PANEL)
    canvas.paste(product, (58, 145))
    draw.rounded_rectangle((58, 145, 1022, 835), radius=18, outline="#24516A", width=3)

    draw.text((58, 875), str(data.get("category", "PRODUCT")).upper()[:48], font=_font(18, True), fill=CYAN)
    title = str(data.get("product_name", "Товар")).strip()
    title_font = _font(48, True)
    title_lines = _wrap(draw, title, title_font, 964)[:2]
    y = 915
    for line in title_lines:
        draw.text((58, y), line, font=title_font, fill=WHITE)
        y += 61

    pitch_font = _font(25)
    for line in _wrap(draw, data.get("short_pitch", ""), pitch_font, 950)[:2]:
        draw.text((60, y + 6), line, font=pitch_font, fill=MUTED)
        y += 37

    y = max(y + 28, 1085)
    draw.line((58, y, 1022, y), fill="#1B3850", width=2)
    features = data.get("features", [])[:3]
    if features:
        y += 24
        draw.text((58, y), "KEY DETAILS", font=_font(17, True), fill=CYAN)
        y += 36
        for item in features:
            line = _wrap(draw, "• " + str(item), _font(19), 940)
            for part in line[:1]:
                draw.text((60, y), part, font=_font(19), fill=WHITE)
                y += 28

    draw.text((58, 1292), "SMARTER COMMERCE. CLEARER CHOICES.", font=_font(16, True), fill=MUTED)
    draw.text((920, 1290), "DEALHUB", font=_font(18, True), fill=CYAN)

    output = BytesIO()
    canvas.save(output, format="PNG", optimize=True)
    return output.getvalue()
