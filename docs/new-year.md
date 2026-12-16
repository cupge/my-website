# Новогодний модуль CUPGE

Отключение: в `js/new-year.js`, строка 2, установить
`window.NEW_YEAR_EFFECTS_ENABLED = false;`.
После обновления страницы декоративный DOM не создаётся, обработчики и циклы
анимации не запускаются. Для выключения уже открытой страницы:
`CupgeNewYear.setEnabled(false)`. Повторное включение: `CupgeNewYear.setEnabled(true)`.

## Файлы

Добавлены:
- `js/new-year.js` — независимый слой, гирлянда SVG, снег Canvas, управление жизненным циклом.
- `styles/new-year.css` — оформление, плавное свечение, мобильные размеры и reduced motion.
- `assets/new-year/branch.webp` — заснеженная ветка, используется в двух верхних углах.
- `assets/new-year/gift.webp` — подарок с синей лентой.
- `assets/new-year/baubles.webp` — синие и серебряные шары.
- `assets/new-year/drifts.webp` — снежная нижняя кромка.
- `tests/new-year.cjs` — браузерная проверка.
- `tests/new-year-desktop.png`, `tests/new-year-mobile.png` — снимки локальной версии.
- `docs/new-year.md` — эта инструкция.

Изменены:
- `index.html` — только два подключения модуля в head.
- `js/i18n.js` — переключение языка через History API, обновление существующих
  переводов и SEO; обработчик истории браузера. Это сохраняет анимацию и состояние
  страницы при смене языка. Существующий обработчик language-changed обновляет каталог и корзину.

## Поведение и ограничения

Все украшения имеют pointer-events:none, скрыты от дерева доступности и не входят
в поток документа. Слой находится ниже корзины, уведомлений и модальных окон.
Исходный фон, контент, размеры блоков, формы и метаданные не меняются оформлением.
Оттенок оригинального фона сохранён, поэтому он отличается от синего фона референса.
Верхняя гирлянда размещена у самой кромки, чтобы сохранить положение шапки.
На мобильных устройствах меньше частиц и меньше декор. Исходная мобильная шапка
уже шире узкого экрана; модуль не увеличивает существующее переполнение.

Снег рисуется до 30 раз в секунду, плотность пикселей ограничена 1.5,
кристаллы и мягкие частицы кэшируются. В скрытой вкладке цикл остановлен,
CSS-анимация поставлена на паузу. Reduced motion оставляет статичные украшения и снег.
WebP-изображения с прозрачностью суммарно занимают около 430 КиБ.

## Проверка

`node tests/new-year.cjs` — нужны установленный Playwright и Google Chrome.
Проверяются движение снега, CSS-анимация ламп, GE/RU/EN и история браузера,
единственность слоя после повторного подключения, корзина, ввод в форму,
фиксация при прокрутке, отсутствие смещения при выключении, мобильное переполнение
относительно исходной страницы, reduced motion и выключение конфигурационным параметром.
Ошибки JavaScript считаются ошибкой теста. Запрос в контактную форму не отправляется.
Проверка выполнена локально, публикация на cupge.com не выполнялась.

## Удаление

Удалить два подключения new-year в `index.html`, `js/new-year.js`,
`styles/new-year.css`, `assets/new-year/`. Изменение переключения языка может
остаться: оно не зависит от новогоднего модуля. Тест и эта инструкция необязательны.

## Графика

Создана встроенным imagegen, затем разделена на отдельные прозрачные WebP.
Исходный промпт:

> Use case: ads-marketing. Generate one transparent PNG texture atlas for realistic winter website decorations. Four fully separate assets in a 2x2 grid, generous transparent gutters, no overlap: top left snowy fir branch growing diagonally from upper left corner toward center (no other objects); top right a small white gift box with luxurious royal blue satin ribbon and bow nestled in snowy fir sprigs; bottom left cluster of royal blue and silver glass Christmas baubles with snowy fir sprigs; bottom right wide low horizontal strip of soft white-blue snowy drifts, full width of its quadrant, no fir or objects. Photorealistic high detail premium cool white blue lighting, individual needles, sparkling powder snow. Each group isolated on actual transparent background, no text, no website, no frame, no dark backdrop. Atlas square, each object fits entirely within its quadrant. Match blue and silver Christmas winter aesthetic.
