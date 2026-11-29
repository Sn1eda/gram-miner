# GRAM Miner

Telegram-бот + Mini App із симуляцією «хмарного майнінгу» GRAM. Бекенд — FastAPI + SQLAlchemy (Postgres/Supabase у проді, SQLite локально), фронтенд — чисті ES-модулі без збірки.

> **Важливо.** Баланс у застосунку — внутрішня демо-валюта. Застосунок не підключений до TON-майнінгу чи блокчейн-виплат. Не рекламуйте баланс як справжні TON/GRAM і не обіцяйте виведення, поки немає реальної системи виплат.

## Нова версія: `web/` + окремий бекенд

Mini App «Копальня» переписано на React + Vite у [`web/`](web/README.md) зі збереженням поточного дизайну: сервери за Stars/TON, GRAM як ігрова валюта з іконкою монети, скриньки за рефералів, ранги, джекпот. Бекенд — окремий репозиторій `gram-miner-backend` (TypeScript, Fastify, grammY, Prisma, BullMQ). Контракт API і правила відображення маси спільні: `web/src/shared/contracts.ts` і `web/src/shared/units.ts` синхронізуються з бекенду командою `pnpm sync:contracts`.

Python-бекенд і `static/` нижче — попередня версія. Вони лишаються робочими (і продовий деплой на Render їх використовує), доки новий стек не задеплоєно; після перемикання бота на новий бекенд їх можна видалити.

## Структура

```
main.py                    точка входу (Render: uvicorn main:app / python main.py)
app/
  main.py                  create_app(): збирає залежності, роутери, lifespan
  core/
    config.py              Settings з env + правила майнінгу (MiningRules)
    errors.py              AppError → JSON {"detail": ...}
    security.py            перевірка Telegram initData (HMAC)
  db/
    models.py              User, PendingReferral
    session.py             Database (engine + sessions)
    migrations.py          create_all + безпечні ALTER для старих таблиць
  telegram/
    client.py              обгортка Bot API (sendMessage, getChatMember, setWebhook)
    keyboards.py           хелпери інлайн-клавіатур
  bot/
    router.py              Router команд: @router.command("start")
    texts.py               усі тексти бота
    handlers/start.py      /start + реферальна атрибуція
  services/                бізнес-логіка без HTTP
    mining.py              нарахування, старт, claim (з блокуванням рядка)
    referrals.py           реферальні посилання та винагороди
    users.py               реєстрація користувача
    channel.py             перевірка підписки на канал
  api/
    deps.py                DI: сесія БД, ідентифікація, поточний користувач
    schemas.py             Pydantic-схеми відповідей
    routes/                miner.py (/api/*), telegram.py (вебхук), web.py (/, /health)
static/
  index.html               розмітка + SVG-спрайт іконок (Phosphor Icons, MIT)
  css/app.css              стилі (кольори — CSS-змінні в :root)
  i18n/                    en.json, uk.json — словники інтерфейсу
  js/                      main.js (оркестрація), turbine.js (фізика турбіни: тап, свайп, «Форсаж» на 10-й тап),
                           i18n.js, api.js, telegram.js, mining.js, format.js, ui.js
tests/                     pytest: initData, майнінг, API, бот
```

## Локальна розробка

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt

DEV_MODE=true DATABASE_URL=sqlite:///./gram_miner_local.db \
  .venv/bin/uvicorn main:app --reload --port 8000
```

Відкрийте http://127.0.0.1:8000 (у Chrome DevTools увімкніть мобільний режим). У `DEV_MODE` можна працювати без Telegram: користувач `local-tester`, перевірка підписки на канал пропускається. API-документація — http://127.0.0.1:8000/docs (лише в `DEV_MODE`).

⚠️ Не запускайте локально з продовим `BOT_TOKEN`: на старті застосунок перереєструє вебхук бота, і прод перестане отримувати `/start`.

Тести:

```bash
.venv/bin/python -m pytest -q
```

## Змінні оточення

| Змінна | Опис |
| --- | --- |
| `BOT_TOKEN` | токен бота від @BotFather |
| `BOT_USERNAME` | юзернейм бота без `@` (для реферальних посилань) |
| `DATABASE_URL` | Postgres (Supabase session pooler); `postgres://` конвертується автоматично |
| `WEBHOOK_SECRET` | випадковий секрет (літери, цифри, `_`, `-`, від 32 символів) |
| `PUBLIC_URL` | публічна адреса, напр. `https://gram-miner.onrender.com` (або береться `RENDER_EXTERNAL_URL`) |
| `CHANNEL_USERNAME` | канал для обов'язкової підписки, за замовчуванням `gram_miner_news` |
| `DEV_MODE` | `true` лише локально; у проді завжди `false` |

Токени, паролі БД і секрети не комітьте в GitHub і не надсилайте в чатах.

## Деплой (Render)

Render деплоїть гілку `main` автоматично. Команди сервісу не змінилися:

- Build: `pip install -r requirements.txt`
- Start: `uvicorn main:app --host 0.0.0.0 --port $PORT` (або `python main.py`)

Бот має бути адміністратором каналу `@gram_miner_news` (без прав на публікацію) — інакше Telegram не відповідає на перевірку підписки.

## Локалізація (українська / англійська)

- Мова береться з `language_code` користувача в Telegram: `uk` → українська, будь-яка інша → англійська. Локально можна перемкнути через `?lang=uk` або `?lang=en`.
- Mini App завантажує лише словник активної мови (`static/i18n/<lang>.json`, ~3 КБ), а не всі одразу.
- Тексти в розмітці позначені `data-i18n="ключ"` (а також `data-i18n-placeholder`, `data-i18n-label`). Динамічні значення підставляються через `{channel}`, `{reward}`, `{rate}`, `{min}`.
- API повертає помилки як `{"detail": "...", "code": "channel_required"}`. Фронтенд перекладає за `code` (ключі `errors.*`), а `detail` лишається англійською для логів і сумісності.
- Привітання бота на `/start` — у `app/bot/texts.py`.
- Тест `tests/test_i18n.py` перевіряє, що в обох словниках однакові ключі й плейсхолдери, що кожен код помилки має переклад і що кожен ключ з розмітки існує.

## Як розширювати

**Нова команда бота** — створіть `app/bot/handlers/<name>.py`:

```python
from app.bot.router import BotContext, IncomingMessage, Router

router = Router()

@router.command("help")
def help_command(message: IncomingMessage, ctx: BotContext) -> None:
    ctx.telegram.send_message(message.chat_id, "…")
```

і підключіть його в `app/bot/__init__.py`: `Router().include(start.router).include(help.router)`.

**Новий API-ендпоінт** — бізнес-логіка в `app/services/`, HTTP-обгортка в `app/api/routes/`, схема відповіді в `app/api/schemas.py`. Помилки кидайте як `AppError` / `Forbidden` / `Unauthorized` — фронтенд отримає `{"detail": "..."}`.

**Новий екран Mini App** — додайте `<section class="view" data-view="name">` в `index.html`, кнопку `data-nav="name"` у таббар, а дії — через `data-action` і об'єкт `actions` у `static/js/main.js`.

**Зміна схеми БД** — поки що через `app/db/migrations.py` (ідемпотентні `ALTER`). Коли змін стане більше, варто перейти на Alembic.
