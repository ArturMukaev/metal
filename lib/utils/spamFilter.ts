/**
 * Фильтр спама для заявок с сайта.
 *
 * Проверки:
 * 1. Honeypot — скрытое поле, которое человек не видит и не заполняет.
 * 2. Время заполнения — бот отправляет форму быстрее, чем человек.
 * 3. Фейковый телефон (+7 999 000-00-00, одинаковые цифры).
 * 4. Ссылки в сообщении.
 * 5. «Пишите в WhatsApp/мессенджер» без какой-либо сути заявки.
 * 6. Рекламные фразы (аудит сайта, продвижение, «первый месяц бесплатно» и т.п.).
 */

export interface SpamCheckInput {
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
  honeypot?: string;
  /** Время (мс) между открытием формы и отправкой. undefined — нет данных. */
  fillTimeMs?: number;
}

export interface SpamCheckResult {
  isSpam: boolean;
  reasons: string[];
}

const MIN_FILL_TIME_MS = 3000;

const MESSENGER_RE =
  /(whats\s*app|w\.?app|ватс?\s*апп?|вац\s*апп?|вотс\s*апп?|вотсап|уотсап|мессенджер|messenger|viber|вайбер|телеграм|telegram|(?<![а-яё])тг(?![а-яё]))/i;

// Слова, по которым видно, что человек пишет по делу.
const BUSINESS_RE =
  /(металл|сталь|нерж|алюмин|латун|медь|чугун|титан|резк|рез[аи]|лазер|плазм|гибк|гиб[ау]|свар|сверл|фрез|токар|точ[иь]|обработ|изготов|детал|заготов|лист|труб|профил|уголк|швеллер|балк|арматур|чертеж|чертёж|dxf|dwg|step|эскиз|размер|толщин|\d+\s*(мм|см|м|шт|кг|т)(?![а-яё])|стоимост|цен[аы]|расч[её]т|просчит|посчита|заказ|партия|объ[её]м|срок|доставк|станок|оборудован|конструкц|ворот|забор|навес|лестниц|перил)/i;

const URL_RE =
  /(https?:\/\/|www\.|\b[a-z0-9-]+\.(ru|com|net|org|рф|io|pro|site|online|shop|info|biz|xyz|club|store)\b)/i;

const AD_PHRASES: RegExp[] = [
  /аудит/i,
  /бесплатн/i,
  /первый месяц/i,
  /(увелич|повыс)\w*\s+(количеств\w*\s+)?(заяв|продаж|конверс|трафик)/i,
  /продвижени/i,
  /(?<![а-яёa-z])(seo|сео)(?![а-яёa-z])/i,
  /директ(?!ор)/i,
  /(ваш|вашего|вашем|на)\s+сайт/i,
  /конверси/i,
  /(отч[её]т|коммерческое предложение)\s+(отправлю|пришлю|вышлю)/i,
  /оставьте заявку на подключение/i,
  /(чат-?бот|нейросет|ИИ-ассистент|дворецкий)/i,
  /(рассылк|база клиентов|базы клиентов|лидогенерац|лиды)/i,
  /(кредит|займ|инвестиц|криптовалют|казино|ставки)/i,
];

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function isFakePhone(phone: string): boolean {
  const digits = digitsOnly(phone);
  if (digits.length !== 11) return false;
  const local = digits.slice(1); // без 7/8
  // 999 000-00-00, 900 000-00-00 и т.п.
  if (/0{6,}$/.test(local)) return true;
  // все 10 цифр одинаковые
  if (/^(\d)\1{9}$/.test(local)) return true;
  // 1234567890 / 9876543210
  if (local === "1234567890" || local === "9876543210") return true;
  return false;
}

export function checkSpam(input: SpamCheckInput): SpamCheckResult {
  const reasons: string[] = [];
  const message = (input.message ?? "").trim();
  const name = (input.name ?? "").trim();
  const text = `${name}\n${message}`;

  if (input.honeypot && input.honeypot.trim().length > 0) {
    reasons.push("honeypot");
  }

  if (input.fillTimeMs !== undefined && input.fillTimeMs < MIN_FILL_TIME_MS) {
    reasons.push(`fast-submit:${input.fillTimeMs}ms`);
  }

  if (input.phone && isFakePhone(input.phone)) {
    reasons.push("fake-phone");
  }

  if (URL_RE.test(text)) {
    reasons.push("url");
  }

  if (MESSENGER_RE.test(message) && !BUSINESS_RE.test(message)) {
    reasons.push("messenger-without-request");
  }

  const adHits = AD_PHRASES.filter(re => re.test(text)).length;
  if (adHits >= 2) {
    reasons.push(`ad-phrases:${adHits}`);
  }

  return { isSpam: reasons.length > 0, reasons };
}
