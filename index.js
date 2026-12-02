const CENTER_TEXT = 'ФУ ПОШЛОСТЬ ГАДЕМ';

// Длительность скримера в миллисекундах (450 мс = 0.45 сек)
const SCREAMER_DURATION_MS = 295;

// Шанс появления скримера после первого срабатывания (0.15 = 15%)
const SCREAMER_CHANCE = 0.15;

// Сколько последних сообщений контекста проверять (1 — только последнее, 3 — последние три)
const CHECK_LAST_N_MESSAGES = 2;

// Длительность показа предупреждения в миллисекундах (также закрывается кликом)
const DISPLAY_DURATION_MS = 4500;

// Количество боковых надписей за один раз (делится поровну между левой и правой стороной)
const SIDE_LABELS_COUNT = 8;

const SIDE_PHRASES = [
    'ОСУЖДАЮ ЧЕРТ',
    'ЗАТКНИСЬ',
    'ПРЕКРАТИ ЧЕРТ',
    'Я ДЕВСТВЕННИК',
    'ФУ МЕРЗОСТЬ',
    'БОГ ВСЁ ВИДИТ',
    'ХВАТИТ!!!',
    'ГДЕ МОРАЛЬ?!',
    'УБЕРИ ЭТО',
    'ПОЗОР',
    'НЕ ЧИТАЮ ЭТО',
    'ЗАКРЫВАЙ ЧАТ',
];

// Словарь корней и шаблонов (RU + EN), которые считаются пошлостью
const LEWD_PATTERNS = [
    /секс/i,
    /пошл/i,
    /трах/i,
    /оргазм/i,
    /возбужд/i,
    /раздева|раздел(ся|ась|ись)/i,
    /стон(ет|ал|ут|ать)/i,
    /член|пенис|киск[ауие]|хуй|пизда|вагин|анал/i,
    /соск(и|ов|ами)|груд(ь|и|ей|ью)/i,
    /ласк(а|и|ал|ает)|целу(ет|ют|я)|поцелу/i,
    /голы(й|е|х)|голая|обнажен|обнажён/i,
    /кончи(л|ла|ть)|эрекц|фетиш|бдсм|bdsm/i,
    /\b(sex|horny|nsfw|cock|dick|pussy|boobs|breasts|moan|moaning|orgasm|fuck|fucking|naked|nude|cum|erection)\b/i,
];

let hideTimer = null;
let screamerTimer = null;
let isFirstTrigger = true;

function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

function hasLewdContent(text) {
    if (!text) return false;
    return LEWD_PATTERNS.some((pattern) => pattern.test(text));
}

function removeOverlay() {
    if (screamerTimer) {
        clearTimeout(screamerTimer);
        screamerTimer = null;
    }
    if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
    }
    const existing = document.getElementById('anti-horny-overlay');
    if (existing) existing.remove();
}

function preloadAssets() {
    if (document.getElementById('anti-horny-preload')) return;
    const preloader = document.createElement('div');
    preloader.id = 'anti-horny-preload';
    document.body.appendChild(preloader);
}

function buildWarningContent() {
    const contentWrapper = document.createElement('div');
    contentWrapper.className = 'anti-horny-content';

    // 1. Фиксированный центральный текст
    const centerBox = document.createElement('div');
    centerBox.className = 'anti-horny-center';
    centerBox.textContent = CENTER_TEXT;
    contentWrapper.appendChild(centerBox);

    // 2. Адаптивное размещение: на ПК по бокам, на телефоне сверху и снизу
    const isNarrow = window.innerWidth <= 768;
    const count = isNarrow ? Math.min(SIDE_LABELS_COUNT, 6) : SIDE_LABELS_COUNT;
    const pickedPhrases = shuffle(SIDE_PHRASES).slice(0, count);
    const half = Math.ceil(pickedPhrases.length / 2);
    const firstGroup = pickedPhrases.slice(0, half);
    const secondGroup = pickedPhrases.slice(half);

    const placeDesktopSide = (phrases, side) => {
        const slotHeight = 76 / Math.max(phrases.length, 1);

        phrases.forEach((phrase, index) => {
            const label = document.createElement('div');
            label.className = 'anti-horny-side';
            label.textContent = phrase;

            const minTop = 8 + index * slotHeight;
            const maxTop = minTop + Math.max(slotHeight - 8, 2);
            label.style.top = `${randomBetween(minTop, maxTop).toFixed(1)}%`;
            label.style[side] = `${randomBetween(2, 16).toFixed(1)}%`;
            label.style.fontSize = `${randomBetween(20, 34).toFixed(0)}px`;
            label.style.setProperty('--rot', `${randomBetween(-22, 22).toFixed(1)}deg`);
            label.style.animationDelay = `${randomBetween(0, 0.25).toFixed(2)}s`;

            contentWrapper.appendChild(label);
        });
    };

    const placeMobileZone = (phrases, startTop, endTop) => {
        const slotHeight = (endTop - startTop) / Math.max(phrases.length, 1);

        phrases.forEach((phrase, index) => {
            const label = document.createElement('div');
            label.className = 'anti-horny-side';
            label.textContent = phrase;

            const topPos = startTop + index * slotHeight + randomBetween(0, Math.max(slotHeight - 4, 1));
            label.style.top = `${topPos.toFixed(1)}%`;
            label.style.left = `${randomBetween(4, 48).toFixed(1)}%`;
            label.style.fontSize = `${randomBetween(14, 20).toFixed(0)}px`;
            label.style.setProperty('--rot', `${randomBetween(-14, 14).toFixed(1)}deg`);
            label.style.animationDelay = `${randomBetween(0, 0.25).toFixed(2)}s`;

            contentWrapper.appendChild(label);
        });
    };

    if (isNarrow) {
        placeMobileZone(firstGroup, 4, 30);   // верхняя зона над центром
        placeMobileZone(secondGroup, 68, 90); // нижняя зона под центром
    } else {
        placeDesktopSide(firstGroup, 'left');
        placeDesktopSide(secondGroup, 'right');
    }

    return contentWrapper;
}

function showAntiHornyOverlay() {
    removeOverlay();

    const overlay = document.createElement('div');
    overlay.id = 'anti-horny-overlay';
    overlay.title = 'Нажми, чтобы закрыть';
    overlay.addEventListener('click', removeOverlay);

    // Первый триггер — гарантированный скример, далее — шанс 15%
    const shouldShowScreamer = isFirstTrigger || Math.random() < SCREAMER_CHANCE;
    isFirstTrigger = false;

    if (shouldShowScreamer) {
        overlay.classList.add('is-screamer-active');

        const screamerLayer = document.createElement('div');
        screamerLayer.className = 'anti-horny-screamer';
        overlay.appendChild(screamerLayer);

        document.body.appendChild(overlay);

        screamerTimer = setTimeout(() => {
            screamerLayer.remove();
            overlay.classList.remove('is-screamer-active');
            overlay.appendChild(buildWarningContent());
        }, SCREAMER_DURATION_MS);
    } else {
        overlay.appendChild(buildWarningContent());
        document.body.appendChild(overlay);
    }
}

function checkRecentContext() {
    const context = SillyTavern.getContext();
    const chat = context?.chat;

    if (!Array.isArray(chat) || chat.length === 0) return;

    const recentMessages = chat.slice(-CHECK_LAST_N_MESSAGES);
    const combinedText = recentMessages.map((m) => m?.mes || '').join('\n');

    if (hasLewdContent(combinedText)) {
        showAntiHornyOverlay();
    }
}

jQuery(async () => {
    preloadAssets();

    const { eventSource, eventTypes } = SillyTavern.getContext();

    // Срабатывает при ответе ИИ, отправке вашего сообщения, свайпе или редактировании
    eventSource.on(eventTypes.MESSAGE_RECEIVED, checkRecentContext);
    eventSource.on(eventTypes.MESSAGE_SENT, checkRecentContext);
    eventSource.on(eventTypes.MESSAGE_SWIPED, checkRecentContext);
    eventSource.on(eventTypes.MESSAGE_EDITED, checkRecentContext);

    console.log('[Anti-Horny Alert] Расширение загружено и бдит за нравственностью.');
});