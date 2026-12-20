/**
 * ================================================================
 *  STAROK — приймач замовлень для Google Sheets (Google Apps Script)
 * ================================================================
 *  Встановлення (детально в IMPLEMENTATION_AND_DEPLOY.md):
 *   1. Створіть Google Таблицю → Розширення → Apps Script.
 *   2. Вставте цей файл замість вмісту Code.gs → Зберегти.
 *   3. (Опційно) Налаштування проєкту → Властивості скрипту:
 *        TELEGRAM_BOT_TOKEN = 123456:ABC...
 *        TELEGRAM_CHAT_ID   = 123456789   (або -100... для групи)
 *   4. Запустіть функцію setup() один раз (надайте дозволи).
 *   5. Розгорнути → Нове розгортання → Вебзастосунок:
 *        Виконувати як: Я;  Доступ: Усі (Anyone).
 *   6. URL вебзастосунку (.../exec) → VITE_ORDERS_SHEET_URL.
 *
 *  Формат запиту (від сайту): POST, Content-Type: text/plain, тіло — JSON:
 *    { "type": "order", "order": {...} }
 *    { "type": "wholesale", "request": {...} }
 * ================================================================
 */

var SHEETS = {
  ORDERS: 'Замовлення',
  ITEMS: 'Позиції_Замовлень',
  WHOLESALE: 'Оптові_Заявки',
};

var HEADERS = {
  ORDERS: [
    'ID замовлення', 'Дата і час', 'Статус', 'Тип клієнта', 'ПІБ', 'Телефон', 'Email',
    'Компанія/ЄДРПОУ', 'Доставка', 'Місто', 'Відділення', 'Оплата', 'К-сть позицій',
    'Загальна сума (₴)', 'Коментар',
  ],
  ITEMS: ['ID замовлення', 'Дата', 'Товар', 'Категорія', 'Ціна (₴)', 'Кількість', 'Сума (₴)'],
  WHOLESALE: [
    'ID заявки', 'Дата і час', 'Статус', 'Компанія', 'Контактна особа', 'Телефон', 'Email',
    'Категорії', 'Обсяг / періодичність', 'Коментар',
  ],
};

var STATUS_OPTIONS = ['Нове', 'Підтверджено', 'Відправлено', 'Виконано', 'Скасовано'];
var BRAND_COLOR = '#141414';
var ACCENT_COLOR = '#c89b3c';
var TIMEZONE = 'Europe/Kyiv';

/* ---------------------------- HTTP ---------------------------- */

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(body);

    if (data.type === 'order' && data.order) {
      var created = saveOrder_(data.order);
      if (created) notifyTelegram_(formatOrderMessage_(data.order));
      return json_({ ok: true, id: data.order.id, duplicate: !created });
    }
    if (data.type === 'wholesale' && data.request) {
      var createdW = saveWholesale_(data.request);
      if (createdW) notifyTelegram_(formatWholesaleMessage_(data.request));
      return json_({ ok: true, id: data.request.id, duplicate: !createdW });
    }
    return json_({ ok: false, error: 'Unknown payload type' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

/** Перевірка, що вебзастосунок живий: відкрийте URL у браузері. */
function doGet() {
  return json_({ ok: true, service: 'Starok orders webhook', time: new Date().toISOString() });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* --------------------------- SHEETS --------------------------- */

/** Запустіть один раз вручну: створює й форматує всі аркуші. */
function setup() {
  ensureSheet_(SHEETS.ORDERS, HEADERS.ORDERS, { currencyCols: [14], statusCol: 3, textCols: [1, 6, 8, 11] });
  ensureSheet_(SHEETS.ITEMS, HEADERS.ITEMS, { currencyCols: [5, 7], textCols: [1] });
  ensureSheet_(SHEETS.WHOLESALE, HEADERS.WHOLESALE, { statusCol: 3, textCols: [1, 6] });
  // Прибираємо порожній «Аркуш1», якщо він є
  var ss = SpreadsheetApp.getActive();
  ['Аркуш1', 'Sheet1', 'Лист1'].forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (sh && ss.getSheets().length > 1 && sh.getLastRow() === 0) ss.deleteSheet(sh);
  });
}

function ensureSheet_(name, headers, opts) {
  opts = opts || {};
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);

  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  var header = sh.getRange(1, 1, 1, headers.length);
  header
    .setFontWeight('bold')
    .setFontColor('#ffffff')
    .setBackground(BRAND_COLOR)
    .setVerticalAlignment('middle')
    .setWrap(true);
  sh.getRange(1, 1, 1, 1).setBackground(ACCENT_COLOR).setFontColor(BRAND_COLOR);
  sh.setRowHeight(1, 36);
  sh.setFrozenRows(1);

  var maxRows = sh.getMaxRows();
  (opts.currencyCols || []).forEach(function (c) {
    sh.getRange(2, c, maxRows - 1, 1).setNumberFormat('#,##0.00 [$₴-uk-UA]');
  });
  (opts.textCols || []).forEach(function (c) {
    sh.getRange(2, c, maxRows - 1, 1).setNumberFormat('@');
  });
  if (opts.statusCol) {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUS_OPTIONS, true).setAllowInvalid(true).build();
    sh.getRange(2, opts.statusCol, maxRows - 1, 1).setDataValidation(rule);
  }
  if (!sh.getFilter()) sh.getRange(1, 1, maxRows, headers.length).createFilter();
  if (sh.getBandings().length === 0) {
    sh.getRange(1, 1, maxRows, headers.length)
      .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
    sh.getRange(1, 1, 1, headers.length).setBackground(BRAND_COLOR);
    sh.getRange(1, 1, 1, 1).setBackground(ACCENT_COLOR);
  }
  return sh;
}

function getSheet_(key) {
  var opts = {
    ORDERS: { currencyCols: [14], statusCol: 3, textCols: [1, 6, 8, 11] },
    ITEMS: { currencyCols: [5, 7], textCols: [1] },
    WHOLESALE: { statusCol: 3, textCols: [1, 6] },
  }[key];
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS[key]);
  return sh || ensureSheet_(SHEETS[key], HEADERS[key], opts);
}

/** Ідемпотентність: повторний POST з тим самим ID не створює дубль. */
function idExists_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return false;
  var found = sh.getRange(2, 1, last - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  return Boolean(found);
}

function toDate_(iso) {
  var d = iso ? new Date(iso) : new Date();
  return isNaN(d.getTime()) ? new Date() : d;
}

function saveOrder_(o) {
  var orders = getSheet_('ORDERS');
  if (idExists_(orders, o.id)) return false;

  var c = o.customer || {};
  var d = o.delivery || {};
  var p = o.payment || {};
  var date = toDate_(o.createdAt);
  var company = [c.companyName, c.edrpou].filter(function (x) { return x; }).join(' / ');

  orders.appendRow([
    o.id, date, o.status || 'Нове', c.clientTypeLabel || '', c.fullName || '', c.phone || '', c.email || '',
    company, d.methodLabel || '', d.city || '', d.branch || '', p.methodLabel || '',
    Number(o.itemsCount) || (o.items || []).length, Number(o.total) || 0, o.comment || '',
  ]);
  var row = orders.getLastRow();
  orders.getRange(row, 2).setNumberFormat('dd.mm.yyyy hh:mm');
  orders.getRange(row, 14).setNumberFormat('#,##0.00 [$₴-uk-UA]');

  var items = getSheet_('ITEMS');
  var rows = (o.items || []).map(function (it) {
    return [o.id, date, it.name + (it.sku ? ' [' + it.sku + ']' : ''), it.category || '', Number(it.price) || 0, Number(it.qty) || 0, Number(it.sum) || 0];
  });
  if (rows.length) {
    var start = items.getLastRow() + 1;
    items.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
    items.getRange(start, 2, rows.length, 1).setNumberFormat('dd.mm.yyyy');
    items.getRange(start, 5, rows.length, 1).setNumberFormat('#,##0.00 [$₴-uk-UA]');
    items.getRange(start, 7, rows.length, 1).setNumberFormat('#,##0.00 [$₴-uk-UA]');
  }

  autoResize_(orders, HEADERS.ORDERS.length);
  autoResize_(items, HEADERS.ITEMS.length);
  return true;
}

function saveWholesale_(r) {
  var sh = getSheet_('WHOLESALE');
  if (idExists_(sh, r.id)) return false;
  sh.appendRow([
    r.id, toDate_(r.createdAt), 'Нове', r.companyName || '', r.contactName || '', r.phone || '', r.email || '',
    (r.categories || []).join(', '), r.volume || '', r.comment || '',
  ]);
  sh.getRange(sh.getLastRow(), 2).setNumberFormat('dd.mm.yyyy hh:mm');
  autoResize_(sh, HEADERS.WHOLESALE.length);
  return true;
}

function autoResize_(sh, cols) {
  // Автоширина обмежена, щоб довгі коментарі не розтягували таблицю
  sh.autoResizeColumns(1, cols);
  for (var i = 1; i <= cols; i++) {
    var w = sh.getColumnWidth(i);
    if (w > 360) sh.setColumnWidth(i, 360);
    if (w < 90) sh.setColumnWidth(i, 90);
  }
}

/* -------------------------- TELEGRAM -------------------------- */

function notifyTelegram_(text) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TELEGRAM_BOT_TOKEN');
  var chatId = props.getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chatId) return; // сповіщення вимкнено
  try {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
  } catch (err) {
    console.error('Telegram error: ' + err);
  }
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function money_(n) {
  return Utilities.formatString('%.2f', Number(n) || 0).replace('.', ',') + ' ₴';
}

function formatOrderMessage_(o) {
  var c = o.customer || {};
  var d = o.delivery || {};
  var lines = (o.items || []).slice(0, 25).map(function (it, i) {
    return (i + 1) + '. ' + esc_(it.name) + ' — ' + it.qty + ' × ' + money_(it.price) + ' = <b>' + money_(it.sum) + '</b>';
  });
  if ((o.items || []).length > 25) lines.push('… та ще ' + (o.items.length - 25) + ' поз.');
  return [
    '🧾 <b>Нове замовлення ' + esc_(o.id) + '</b>',
    Utilities.formatDate(toDate_(o.createdAt), TIMEZONE, 'dd.MM.yyyy HH:mm'),
    '',
    '👤 ' + esc_(c.fullName) + ' (' + esc_(c.clientTypeLabel) + ')',
    '📞 ' + esc_(c.phone) + (c.email ? ' · ' + esc_(c.email) : ''),
    c.companyName ? '🏢 ' + esc_(c.companyName) + (c.edrpou ? ' / ' + esc_(c.edrpou) : '') : '',
    '🚚 ' + esc_(d.methodLabel) + (d.city ? ', ' + esc_(d.city) : '') + (d.branch ? ', ' + esc_(d.branch) : ''),
    '💳 ' + esc_((o.payment || {}).methodLabel),
    '',
    lines.join('\n'),
    '',
    '💰 <b>Разом: ' + money_(o.total) + '</b>',
    o.comment ? '\n💬 ' + esc_(o.comment) : '',
  ].filter(function (x) { return x !== ''; }).join('\n');
}

function formatWholesaleMessage_(r) {
  return [
    '📦 <b>Оптова заявка ' + esc_(r.id) + '</b>',
    '🏢 ' + esc_(r.companyName || '—'),
    '👤 ' + esc_(r.contactName) + ' · 📞 ' + esc_(r.phone) + (r.email ? ' · ' + esc_(r.email) : ''),
    (r.categories || []).length ? '🗂 ' + esc_(r.categories.join(', ')) : '',
    r.volume ? '📊 ' + esc_(r.volume) : '',
    r.comment ? '💬 ' + esc_(r.comment) : '',
  ].filter(function (x) { return x !== ''; }).join('\n');
}

/* --------------------------- ТЕСТ ----------------------------- */

/** Запустіть вручну в редакторі, щоб перевірити запис без сайту. */
function testOrder() {
  var fake = {
    postData: {
      contents: JSON.stringify({
        type: 'order',
        order: {
          id: 'STK-TEST-' + Math.floor(Math.random() * 9000 + 1000),
          createdAt: new Date().toISOString(),
          status: 'Нове',
          customer: { fullName: 'Тест Тестович', phone: '+380679025518', email: '', clientType: 'individual', clientTypeLabel: 'Фізична особа', companyName: '', edrpou: '' },
          delivery: { method: 'nova-poshta', methodLabel: 'Нова Пошта', city: 'Київ', branch: 'Відділення №1' },
          payment: { method: 'cod', methodLabel: 'Післяплата (накладений платіж)' },
          comment: 'Тестове замовлення',
          items: [{ productId: 7, sku: 'STK-B-0933-10100', name: 'DIN933 Болт М10х100', category: 'Болти', unit: 'кг', price: 109.8, qty: 2, sum: 219.6 }],
          itemsCount: 1,
          total: 219.6,
        },
      }),
    },
  };
  Logger.log(doPost(fake).getContent());
}
