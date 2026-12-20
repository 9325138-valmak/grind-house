// Grind House's data and the three tools the chat may call. The menu here is the one source of truth for
// the tools: prices and items match menu.html.

export const CAFE = {
  name: 'Grind House',
  address: '142 Maple Street, Portland, OR 97205',
  phone: '+1 (503) 555-0142',
  email: 'hello@grindhouse.coffee',
  timeZone: 'America/Los_Angeles',
  // Day 0 is Sunday. Times are 24-hour, local to the cafe.
  hours: {
    0: { open: '08:00', close: '15:00' },
    1: { open: '07:00', close: '18:00' },
    2: { open: '07:00', close: '18:00' },
    3: { open: '07:00', close: '18:00' },
    4: { open: '07:00', close: '18:00' },
    5: { open: '07:00', close: '18:00' },
    6: { open: '08:00', close: '18:00' },
  },
  pricesIncludeTax: true,
  payment: 'Paid at the counter on pickup',
};

export const MENU = [
  { id: 'espresso', name: 'Espresso', category: 'coffee', price: 3.5 },
  { id: 'cappuccino', name: 'Cappuccino', category: 'coffee', price: 4.5 },
  {
    id: 'flat-white', name: 'Flat White', category: 'coffee', price: 4.75,
    description: 'Double ristretto, velvety steamed milk, poured tight. Our most-ordered cup.',
  },
  {
    id: 'pour-over', name: 'Pour Over', category: 'coffee', price: 5.0,
    description: 'Single-origin, brewed to order by hand. Bright and clean, different every season.',
  },
  {
    id: 'cold-brew', name: 'Cold Brew', category: 'coffee', price: 4.25,
    description: 'Steeped eighteen hours, served over ice. Smooth, low-acid, quietly strong.',
  },
  { id: 'cinnamon-roll', name: 'Cinnamon Roll', category: 'pastries', price: 4.0 },
  { id: 'almond-croissant', name: 'Almond Croissant', category: 'pastries', price: 4.5 },
  { id: 'banana-bread', name: 'Banana Bread', category: 'pastries', price: 3.75 },
  { id: 'avocado-toast', name: 'Avocado Toast', category: 'food', price: 8.0 },
  { id: 'house-granola', name: 'House Granola', category: 'food', price: 6.5 },
];

const CATEGORIES = [...new Set(MENU.map((item) => item.category))];
const ITEM_IDS = MENU.map((item) => item.id);

const MAX_PER_ITEM = 10;
const MAX_ITEMS_PER_ORDER = 20;
const MIN_LEAD_MINUTES = 15;

export const TOOLS = [
  {
    name: 'get_menu',
    description:
      'List Grind House menu items with id, name, category, price in US dollars (tax included) and a description when there is one. ' +
      'With no arguments it lists the whole menu. The menu has no allergen data: never guess ingredients or allergens.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: CATEGORIES, description: 'Only this category. Leave it out for the whole menu.' },
      },
    },
    annotations: { title: 'Read the menu', readOnlyHint: true },
  },
  {
    name: 'get_hours_and_location',
    description:
      'Opening hours for every day, whether the cafe is open right now, the current local time in Portland, the address, phone and email.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { title: 'Hours and location', readOnlyHint: true },
  },
  {
    name: 'place_pickup_order',
    description:
      'Send a pickup order to the cafe. Payment is at the counter. Only call this after the visitor has said which items, ' +
      'how many, the pickup time and a name, and has asked you to place the order. Pickup must be today, during opening hours, ' +
      `at least ${MIN_LEAD_MINUTES} minutes from now.`,
    inputSchema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          minItems: 1,
          description: 'The items to order.',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', enum: ITEM_IDS, description: 'Menu item id from get_menu.' },
              quantity: { type: 'integer', minimum: 1, maximum: MAX_PER_ITEM },
            },
            required: ['id', 'quantity'],
          },
        },
        pickupTime: { type: 'string', description: 'Pickup time today, 24-hour local time, such as "08:30".' },
        name: { type: 'string', description: 'Name for the order, as the visitor gave it.' },
        phone: { type: 'string', description: 'Optional phone number, only if the visitor gave one.' },
        note: { type: 'string', description: 'Optional short note, such as "oat milk" or "extra hot".' },
      },
      required: ['items', 'pickupTime', 'name'],
    },
    annotations: { title: 'Place a pickup order', readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  },
];

// The cafe's local date and time, read in its own time zone whatever the server's is.
export function localNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: CAFE.timeZone, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((part) => [part.type, part.value]),
  );
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  return {
    weekday,
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    time: `${parts.hour}:${parts.minute}`,
  };
}

const toMinutes = (hhmm) => {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm).trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getMenu(args = {}) {
  const { category } = args;
  if (category !== undefined && category !== null && !CATEGORIES.includes(category)) {
    return { error: `Unknown category "${category}". Use one of: ${CATEGORIES.join(', ')}, or leave it out.` };
  }
  return {
    pricesIncludeTax: CAFE.pricesIncludeTax,
    currency: 'USD',
    allergenInfo: 'Not available online. Ask staff at the counter or call the cafe.',
    items: MENU.filter((item) => !category || item.category === category),
  };
}

export function getHoursAndLocation(now = new Date()) {
  const local = localNow(now);
  const today = CAFE.hours[local.weekday];
  const openNow = local.minutes >= toMinutes(today.open) && local.minutes < toMinutes(today.close);
  return {
    localTime: local.time,
    today: DAY_NAMES[local.weekday],
    openNow,
    todayHours: `${today.open} to ${today.close}`,
    hours: DAY_NAMES.map((day, index) => ({ day, open: CAFE.hours[index].open, close: CAFE.hours[index].close })),
    address: CAFE.address,
    phone: CAFE.phone,
    email: CAFE.email,
  };
}

const clean = (value, max) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');

// Checks an order against the menu and the opening hours. Returns { order } or { error } for the model to read.
export function validateOrder(args, now = new Date()) {
  if (!args || !Array.isArray(args.items) || args.items.length === 0) {
    return { error: 'items must list at least one menu item with a quantity.' };
  }
  const lines = new Map();
  for (const line of args.items) {
    const item = MENU.find((entry) => entry.id === line?.id);
    if (!item) {
      return { error: `"${line?.id}" is not on the menu. Use an id from get_menu.` };
    }
    const quantity = typeof line.quantity === 'string' ? Number(line.quantity) : line.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_PER_ITEM) {
      return { error: `quantity for ${item.name} must be a whole number from 1 to ${MAX_PER_ITEM}.` };
    }
    lines.set(item.id, (lines.get(item.id) ?? 0) + quantity);
  }
  const count = [...lines.values()].reduce((sum, quantity) => sum + quantity, 0);
  if (count > MAX_ITEMS_PER_ORDER || [...lines.values()].some((quantity) => quantity > MAX_PER_ITEM)) {
    return { error: `An online order holds at most ${MAX_PER_ITEM} of one item and ${MAX_ITEMS_PER_ORDER} items in all. For larger orders, call ${CAFE.phone}.` };
  }

  const name = clean(args.name, 60);
  if (!name) {
    return { error: 'A name for the order is required. Ask the visitor for one.' };
  }
  const phone = clean(args.phone, 30);
  if (phone && !/^[+()\d\s.-]{7,30}$/.test(phone)) {
    return { error: 'phone must be a phone number, or left out.' };
  }

  const pickup = toMinutes(args.pickupTime);
  if (pickup === null) {
    return { error: 'pickupTime must be a 24-hour time such as "08:30".' };
  }
  const local = localNow(now);
  const today = CAFE.hours[local.weekday];
  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  if (pickup < open || pickup >= close) {
    return { error: `Pickup must be during today's hours, ${today.open} to ${today.close}.` };
  }
  if (pickup < local.minutes + MIN_LEAD_MINUTES) {
    return { error: `Pickup must be at least ${MIN_LEAD_MINUTES} minutes from now. It is ${local.time} in Portland.` };
  }

  const items = [...lines.entries()].map(([id, quantity]) => {
    const item = MENU.find((entry) => entry.id === id);
    return { id, name: item.name, quantity, price: item.price, lineTotal: Math.round(item.price * quantity * 100) / 100 };
  });
  const total = Math.round(items.reduce((sum, line) => sum + line.lineTotal, 0) * 100) / 100;
  return {
    order: {
      items, total, currency: 'USD', name, phone: phone || undefined, note: clean(args.note, 140) || undefined,
      pickupDate: local.date, pickupTime: args.pickupTime.trim().padStart(5, '0'), payment: CAFE.payment,
    },
  };
}
