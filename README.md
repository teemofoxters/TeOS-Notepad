# TeOS Notepad 1.0 (X)

**TeOS Notepad 1.0 (X)** (`TeOS_X_1.0`) — текстовый и код-редактор экосистемы **TeOS**, объединяющий мощь **Notepad++**, эргономику панели форматирования **macOS TextEdit** и **13 обновлённых тем TeOS X**.

## Основные возможности 1.0 (X)

- **13 обновлённых тем экосистемы TeOS X:**
  - `8 Classic`, `8 Reborn`, `Classic · Windows` (с выбором баннера `Windows 95/98/ME/2000/XP/Server 2003/Vista Classic/7 Classic` или `TeOS Notepad`), `Windows Aero`, `Windows Fluent` (Bloom/Mica), `OS X Mavericks` (Aqua), `OS X Yosemite` (Vibrancy), `Mac OS 9` (Platinum с полосками), `SerenityOS`, `iOS 7`, `iOS 26 · Liquid Glass`, `Light Design` и `Material Design 3 Expressive`.
- **Material Design 3 Expressive:** 6 динамических цветовых палитр (**Лаванда**, **Океан**, **Изумруд**, **Роза**, **Янтарь**, **Графит**).
- **iOS 26 · Liquid Glass:** переключение стиля иконок — **Обычные**, **Тёмные**, **Прозрачные** и **Цветные** с выбором любого оттенка.
- **Полная локализация на 5 языков:** Русский, English, Українська, 中文 (简体), 日本語.
- **Экран первого запуска «Что нового в 1.0 (X)»** с быстрым выбором темы.
- **Перенос профиля (`.teosprofile`):** экспорт и импорт темы, палитры MD3, стиля иконок iOS 26 и настроек — совместим с **TeOS Browser 1.0 (X)**.
- **Редактор Notepad++ × TextEdit:** многовкладочность, переключение режимов Code / Rich Text, линейка TextEdit, номера строк, подсветка синтаксиса 10 языков, Find & Replace (с Regex), Go to Line (`⌘G`), операции со строками (дублирование, сортировка, удаление дубликатов, регистр), `LF/CRLF/CR`, кодировки (`UTF-8`, `UTF-8 BOM`, `UTF-16 LE`), Drag & Drop и живой предпросмотр Markdown / HTML.

## Сборки (Downloads)

- **macOS Apple Silicon (`arm64`):** `.dmg` и `.zip`
- **macOS Intel (`x64`):** `.dmg` и `.zip`
- **Windows (`x64`):** `.zip` (`TeOS Notepad.exe`)
- **Linux (universal `x64`):** `.AppImage`

## Сборка из исходников

```bash
npm install
npm run start        # запуск в режиме разработки
npm run dist:mac     # macOS arm64 + x64 (DMG, ZIP)
npm run dist:win     # Windows x64 (ZIP)
npm run dist:linux   # Linux x64 (AppImage)
```

## Благодарности

- **Teemo Foxters** ([@TeemoFoxters](https://t.me/TeemoFoxters)) — создатель и автор экосистемы TeOS
- **Codex & Antigravity** (`GPT6 Sol` & `Gemini 4 Neon`) — разработка, дизайн и архитектура
- **Qwertyks_Tech** — за идеи
- **Виола Фрамитова** — за существование ✨
