import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { addDays, addMonths, calcPlan, minDown, today, weekStart } from "./format";
import { hashPassword } from "./password";

// Sample data for the demo. Dates are relative to the day the database is first created,
// so the dashboard always opens with a full, current-looking history.

const CATS: [string, string, string, string][] = [
  ["refrigerators", "Refrigerators", "fridge", "pistachio"],
  ["air-conditioners", "Air conditioners", "ac", "powder"],
  ["washing-machines", "Washing machines", "washer", "blush"],
  ["led-tvs", "LED TVs", "tv", "butter"],
  ["deep-freezers", "Deep freezers", "freezer", "powder"],
  ["kitchen", "Kitchen appliances", "microwave", "apricot"],
  ["water-dispensers", "Water dispensers", "dispenser", "pistachio"],
  ["geysers", "Geysers", "geyser", "blush"],
  ["fans", "Fans", "fan", "butter"],
];

// category index, brand, model, name, art, tone, cost, price, old price, warranty, vendor index, featured, specs
type P = [number, string, string, string, string, string, number, number, number | null, string, number, number, string];
const PRODUCTS: P[] = [
  [0, "Haier", "HRF-336", "336 L inverter refrigerator", "fridge", "steel", 98500, 114900, 121900, "10 years compressor", 0, 1, "Capacity: 336 litres\nCompressor: Digital inverter\nCooling: Direct cool\nDoors: 2\nVoltage range: 135-260 V"],
  [0, "Dawlance", "DW-9191", "15 cu ft glass door refrigerator", "fridge", "red", 104000, 121500, null, "12 years compressor", 1, 1, "Capacity: 425 litres\nFinish: Tempered glass\nCooling: Direct cool\nDoors: 2\nStabiliser free: Yes"],
  [0, "PEL", "PRL-2550", "11 cu ft family refrigerator", "fridge", "black", 76000, 88900, 93900, "10 years compressor", 2, 0, "Capacity: 312 litres\nFinish: Glass\nCooling: Direct cool\nDoors: 2\nLow voltage start: 145 V"],
  [0, "Haier", "HRF-622", "Side by side no-frost refrigerator", "sidebyside", "black", 268000, 309900, 329900, "10 years compressor", 0, 1, "Capacity: 622 litres\nCompressor: Twin inverter\nCooling: No frost\nDoors: 2 full height\nDisplay: Touch control"],
  [0, "Orient", "OR-6057", "14 cu ft refrigerator", "fridge", "blue", 89000, 103500, null, "10 years compressor", 3, 0, "Capacity: 380 litres\nFinish: Glass\nCooling: Direct cool\nDoors: 2"],
  [1, "Gree", "GS-12PITH", "1 ton inverter AC, heat and cool", "ac", "white", 122000, 139900, 146900, "10 years compressor, 4 years PCB", 4, 1, "Capacity: 1 ton\nType: DC inverter\nModes: Heat and cool\nRoom size: up to 120 sq ft\nWi-Fi: Yes"],
  [1, "Gree", "GS-18PITH", "1.5 ton inverter AC, heat and cool", "ac", "white", 158000, 181900, null, "10 years compressor, 4 years PCB", 4, 1, "Capacity: 1.5 ton\nType: DC inverter\nModes: Heat and cool\nRoom size: up to 180 sq ft\nWi-Fi: Yes"],
  [1, "Haier", "HSU-18HFC", "1.5 ton triple inverter AC", "ac", "steel", 149000, 171500, 179900, "10 years compressor", 0, 0, "Capacity: 1.5 ton\nType: Triple inverter\nModes: Heat and cool\nSelf clean: Yes"],
  [1, "Dawlance", "Chrome-30", "1.5 ton inverter AC", "ac", "gold", 141000, 163900, null, "12 years compressor", 1, 0, "Capacity: 1.5 ton\nType: DC inverter\nModes: Heat and cool\nVoltage range: 150-260 V"],
  [1, "Kenwood", "KEA-2437", "2 ton inverter AC", "ac", "white", 196000, 226000, 234000, "10 years compressor", 3, 0, "Capacity: 2 ton\nType: DC inverter\nModes: Heat and cool\nRoom size: up to 250 sq ft"],
  [2, "Samsung", "WW80", "8 kg front load washer", "washer", "white", 132000, 153900, 161900, "10 years motor", 5, 1, "Capacity: 8 kg\nType: Fully automatic front load\nSpin speed: 1400 rpm\nSteam wash: Yes"],
  [2, "Haier", "HWM-120", "12 kg top load washer", "topload", "steel", 72500, 84900, null, "10 years motor", 0, 1, "Capacity: 12 kg\nType: Fully automatic top load\nPrograms: 8\nOne touch: Yes"],
  [2, "Dawlance", "DWT-270", "12 kg automatic washer", "topload", "black", 69000, 80500, 84500, "10 years motor", 1, 0, "Capacity: 12 kg\nType: Fully automatic top load\nPrograms: 10"],
  [2, "LG", "F4V5", "10.5 kg front load washer", "washer", "black", 189000, 219900, null, "10 years motor", 5, 0, "Capacity: 10.5 kg\nType: Direct drive front load\nSpin speed: 1400 rpm"],
  [3, "TCL", "55P755", "55 inch 4K smart TV", "tv", "black", 118000, 137900, 144900, "2 years panel", 6, 1, "Screen: 55 inch\nResolution: 4K UHD\nSystem: Google TV\nHDR: Dolby Vision\nPorts: 3 HDMI, 1 USB"],
  [3, "Samsung", "UA43", "43 inch crystal 4K TV", "tv", "black", 96000, 112500, null, "2 years panel", 5, 0, "Screen: 43 inch\nResolution: 4K UHD\nSystem: Tizen\nPorts: 3 HDMI, 1 USB"],
  [3, "TCL", "65C655", "65 inch QLED smart TV", "tv", "black", 208000, 242900, 256900, "2 years panel", 6, 1, "Screen: 65 inch\nPanel: QLED\nRefresh rate: 120 Hz\nSystem: Google TV"],
  [3, "Haier", "H32K", "32 inch smart LED TV", "tv", "black", 36500, 43900, 46500, "2 years panel", 0, 0, "Screen: 32 inch\nResolution: HD\nSystem: Google TV\nPorts: 2 HDMI, 1 USB"],
  [4, "Waves", "WDF-315", "Double door deep freezer", "freezer", "white", 82000, 95900, null, "10 years compressor", 3, 1, "Capacity: 15 cu ft\nDoors: 2\nCompressor: Inverter\nLock: Yes"],
  [4, "Haier", "HDF-245", "Single door deep freezer", "freezer", "steel", 68500, 79900, 83900, "10 years compressor", 0, 0, "Capacity: 9 cu ft\nDoors: 1\nCompressor: Inverter\nFreezer or fridge mode: Yes"],
  [4, "Dawlance", "DF-300", "Inverter chest freezer", "freezer", "blue", 78000, 91500, null, "12 years compressor", 1, 0, "Capacity: 11 cu ft\nDoors: 1\nCompressor: Inverter"],
  [5, "Dawlance", "DW-133G", "30 L grill microwave", "microwave", "black", 27500, 33900, 35900, "2 years", 1, 1, "Capacity: 30 litres\nPower: 900 W\nGrill: Yes\nPreset menus: 8"],
  [5, "Haier", "HMN-25", "25 L solo microwave", "microwave", "white", 19800, 24500, null, "1 year", 0, 0, "Capacity: 25 litres\nPower: 800 W\nTimer: 35 minutes"],
  [5, "Philips", "HD9252", "4.1 L digital air fryer", "airfryer", "black", 26500, 32900, null, "2 years", 6, 1, "Capacity: 4.1 litres\nPower: 1400 W\nPresets: 7"],
  [5, "Kenwood", "HFP-50", "5.5 L family air fryer", "airfryer", "steel", 21000, 26900, 28900, "1 year", 3, 0, "Capacity: 5.5 litres\nPower: 1700 W\nDishwasher safe basket: Yes"],
  [6, "Orient", "OWD-531", "3 tap water dispenser", "dispenser", "black", 31000, 37500, null, "3 years compressor", 3, 1, "Taps: Hot, cold, normal\nStorage: 16 litre cabinet\nChild lock: Yes"],
  [6, "PEL", "PWD-115", "2 tap water dispenser", "dispenser", "white", 25500, 30900, 32900, "3 years compressor", 2, 0, "Taps: Hot, cold\nRefrigerated cabinet: Yes"],
  [7, "Canon", "GWH-35", "35 gallon gas geyser", "geyser", "white", 34500, 41900, 43900, "5 years tank", 2, 1, "Capacity: 35 gallon\nFuel: Natural gas\nThermostat: Automatic"],
  [7, "Super Asia", "EH-650", "50 L electric geyser", "geyser", "steel", 23500, 28900, null, "2 years", 2, 0, "Capacity: 50 litres\nPower: 2000 W\nSafety cut-off: Yes"],
  [8, "GFC", "PF-24", "24 inch pedestal fan", "fan", "white", 10800, 13900, null, "2 years motor", 2, 1, "Size: 24 inch\nMotor: 99.9% copper\nPower: 60 W"],
  [8, "Royal", "RP-DC", "AC/DC pedestal fan", "fan", "black", 13200, 16900, 17900, "2 years motor", 2, 0, "Size: 18 inch\nRuns on: Mains or 12 V battery\nPower: 35 W"],
];

const VENDORS: [string, string, string, string][] = [
  ["Haier Karachi Distribution", "Imran Sheikh", "0300-5550101", "Karachi"],
  ["Al-Madina Dawlance Agency", "Rizwan Memon", "0321-5550102", "Karachi"],
  ["Punjab Home Appliances", "Tariq Butt", "0333-5550103", "Lahore"],
  ["United Trading House", "Shahid Ansari", "0312-5550104", "Karachi"],
  ["Cool Point Gree Dealer", "Waqas Ahmed", "0345-5550105", "Hyderabad"],
  ["Metro Digital Imports", "Naveed Qureshi", "0301-5550106", "Karachi"],
  ["Vision Electronics Supply", "Junaid Baig", "0336-5550107", "Karachi"],
];

const FIRST = ["Ahmed", "Bilal", "Usman", "Hassan", "Kamran", "Faisal", "Ayesha", "Sana", "Zubair", "Nadia", "Omar", "Saad", "Hina", "Adeel", "Farhan", "Rabia", "Yasir", "Maryam", "Asif", "Danish"];
const LAST = ["Khan", "Siddiqui", "Raza", "Hussain", "Malik", "Iqbal", "Shah", "Farooqi", "Javed", "Mirza"];
const AREAS = ["Gulshan-e-Iqbal", "North Nazimabad", "Korangi", "Malir", "Saddar", "Federal B Area", "Gulistan-e-Johar", "Landhi", "Clifton", "Orangi Town"];

export function seed(d: DatabaseSync) {
  let s = 20261;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const pick = <T,>(a: T[]) => a[int(0, a.length - 1)];
  const ins = (table: string, row: Record<string, SQLInputValue>) => {
    const k = Object.keys(row);
    return Number(d.prepare(`INSERT INTO ${table}(${k.join(",")}) VALUES(${k.map(() => "?").join(",")})`).run(...Object.values(row)).lastInsertRowid);
  };
  const now = today();
  const thisMonth = now.slice(0, 7);

  ins("users", { name: "Shop Owner", email: "owner@demo.pk", password_hash: hashPassword("demo1234"), role: "owner", status: "active", created_at: now });
  ins("users", { name: "Counter Staff", email: "staff@demo.pk", password_hash: hashPassword("demo1234"), role: "staff", status: "active", created_at: now });

  const settings: Record<string, string> = {
    shop_name: "Roshan Electronics",
    tagline: "Home appliances on cash and easy installments",
    phone: "021-5550100",
    whatsapp: "923005550100",
    address: "Shop 12, Electronics Market, Saddar, Karachi",
    hours: "Monday to Saturday, 11 am to 9 pm",
    receipt_note: "Goods once sold are exchanged only under company warranty. Please keep this receipt safe.",
  };
  for (const [key, value] of Object.entries(settings)) ins("settings", { key, value });

  const plans = [[3, 0, 40], [6, 10, 30], [9, 15, 25], [12, 20, 25], [18, 30, 20], [24, 40, 20]];
  for (const [months, markup_pct, min_down_pct] of plans) ins("plans", { months, markup_pct, min_down_pct });

  CATS.forEach(([slug, name, art, wall], i) => ins("categories", { slug, name, art, wall, sort: i }));
  VENDORS.forEach(([name, contact, phone, city]) => ins("vendors", { name, contact, phone, city }));

  const products = PRODUCTS.map((p) => {
    const [c, brand, model, name, art, tone, cost, price, old, warranty, vendor, featured, specs] = p;
    const id = ins("products", {
      slug: `${brand}-${model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"), category_id: c + 1, brand, model, name, specs, cost_price: cost, sale_price: price,
      old_price: old, warranty, art, tone, featured,
      description: `${name} from ${brand}. See it running in our showroom, then take it home on cash or a monthly plan. Official ${brand} warranty is included.`,
    });
    return { id, brand, model, name, cost, price, vendor: vendor + 1, cat: c };
  });

  const banner = (title: string, subtitle: string, model: string, wall: string, sort: number) =>
    ins("banners", { title, subtitle, wall, sort, product_id: products.find((p) => p.model === model)!.id });
  banner("Cool in June. Warm in January.", "Heat and cool inverter ACs, on up to 24 monthly payments.", "GS-18PITH", "powder", 0);
  banner("A bigger fridge, in smaller payments.", "Take it home with a down payment and pay the rest month by month.", "DW-9191", "pistachio", 1);
  banner("Wash day, sorted.", "Front load and top load machines, ready to see in the showroom.", "WW80", "blush", 2);
  banner("The big match deserves a bigger screen.", "4K and QLED smart TVs, from 32 to 65 inches.", "65C655", "apricot", 3);

  const salesmen = [["Hamza Yousuf", 1.5], ["Arsalan Tariq", 1.25], ["Shoaib Akram", 1], ["Mehwish Noor", 1.25]].map(([name, pct], i) => ({
    id: ins("salesmen", { name, phone: `0315-555020${i}`, commission_pct: pct, joined_on: addMonths(now, -20 + i * 3) }), pct: pct as number,
  }));

  const cnic = () => `42${int(101, 501)}-${int(1000000, 9999999)}-${int(1, 9)}`;
  const phone = () => `03${int(10, 49)}-555${int(1000, 9999)}`;
  const customers = Array.from({ length: 90 }, () => ins("customers", {
    name: `${pick(FIRST)} ${pick(LAST)}`, phone: phone(), cnic: cnic(), address: `House ${int(1, 240)}, Block ${pick(["A", "B", "C", "D"])}, ${pick(AREAS)}, Karachi`,
    guarantor_name: `${pick(FIRST)} ${pick(LAST)}`, guarantor_phone: phone(), guarantor_cnic: cnic(),
  }));

  // 1. Decide every unit first, so purchases can be grouped by week and vendor before inserting.
  type Unit = { p: (typeof products)[number]; received: string; sale?: number };
  const units: Unit[] = [];
  const sales: { date: string; units: Unit[] }[] = [];
  const start = addDays(`${addMonths(now, -8).slice(0, 7)}-01`, 0);
  const seasonal = (cat: number, month: number) => {
    const winter = month >= 11 || month <= 2;
    if (cat === 1) return winter ? 0.5 : 1.7;
    if (cat === 7) return winter ? 2.2 : 0.2;
    if (cat === 8) return winter ? 0.2 : 1.8;
    return 1;
  };
  for (let day = start; day <= now; day = addDays(day, 1)) {
    if (new Date(`${day}T00:00:00Z`).getUTCDay() === 0) continue; // closed on Sunday
    const n = pick([0, 1, 1, 2, 2, 3]);
    for (let i = 0; i < n; i++) {
      const month = Number(day.slice(5, 7));
      const items: Unit[] = [];
      const count = rnd() < 0.14 ? 2 : 1;
      while (items.length < count) {
        const p = pick(products);
        if (rnd() * 2.2 > seasonal(p.cat, month)) continue;
        const u: Unit = { p, received: weekStart(addDays(day, -int(3, 20))), sale: sales.length };
        items.push(u);
        units.push(u);
      }
      sales.push({ date: day, units: items });
    }
  }
  products.forEach((p, i) => {
    const n = i % 9 === 4 ? 1 : i % 13 === 7 ? 0 : int(2, 6);
    for (let k = 0; k < n; k++) units.push({ p, received: weekStart(addDays(now, -int(0, 34))) });
  });

  // 2. Weekly purchases and vendor payments.
  const batches = new Map<string, Unit[]>();
  for (const u of units) {
    const k = `${u.received}|${u.p.vendor}`;
    batches.set(k, [...(batches.get(k) ?? []), u]);
  }
  const unitIds = new Map<Unit, { id: number; serial: string }>();
  let serialNo = 10001;
  for (const [k, list] of [...batches].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const [date, vendor] = k.split("|");
    const total = list.reduce((t, u) => t + u.p.cost, 0);
    const purchase_id = ins("purchases", { vendor_id: Number(vendor), date, total });
    for (const u of list) {
      const serial = `${u.p.brand.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}-${date.slice(2, 4)}${date.slice(5, 7)}-${serialNo++}`;
      unitIds.set(u, { serial, id: ins("units", { serial, product_id: u.p.id, purchase_id, cost: u.p.cost, price: u.p.price, received_on: date }) });
    }
    const payOn = addDays(date, int(7, 24));
    if (payOn <= now) ins("vendor_payments", { vendor_id: Number(vendor), date: payOn, amount: rnd() < 0.82 ? total : Math.round((total * 0.6) / 1000) * 1000, method: "Bank transfer", note: `Against stock of ${date}` });
  }

  // 3. Sales, schedules and collections.
  let receipt = 1;
  const pays: { sale: number; date: string; amount: number; kind: string; note: string }[] = [];
  const earned = new Map<string, number>();
  sales.forEach((sale, i) => {
    const subtotal = sale.units.reduce((t, u) => t + u.p.price, 0);
    const cost_total = sale.units.reduce((t, u) => t + u.p.cost, 0);
    const discount = rnd() < 0.3 ? int(1, 4) * 500 : 0;
    const price = subtotal - discount;
    const onPlan = price > 25000 && rnd() < 0.58;
    const [months, pct, downPct] = onPlan ? pick(plans) : [0, 0, 0];
    const down = onPlan ? minDown(price, downPct + pick([0, 0, 5, 10])) : price;
    const c = onPlan ? calcPlan(price, down, months, pct) : null;
    const man = pick([salesmen[0], salesmen[0], ...salesmen]);
    const commission = Math.round((price * man.pct) / 100);
    const id = ins("sales", {
      invoice_no: `INV-${String(i + 1).padStart(5, "0")}`, date: sale.date, customer_id: pick(customers), salesman_id: man.id, type: onPlan ? "installment" : "cash",
      subtotal, discount, markup: c?.markup ?? 0, total: price + (c?.markup ?? 0), down_payment: down, months, markup_pct: pct, cost_total, commission_pct: man.pct, commission, user_id: 1,
    });
    const key = `${man.id}|${sale.date.slice(0, 7)}`;
    earned.set(key, (earned.get(key) ?? 0) + commission);
    for (const u of sale.units) {
      const m = unitIds.get(u)!;
      d.prepare("UPDATE units SET status='sold', sale_id=? WHERE id=?").run(id, m.id);
      ins("sale_items", { sale_id: id, unit_id: m.id, product_id: u.p.id, serial: m.serial, name: `${u.p.brand} ${u.p.model} ${u.p.name}`, price: u.p.price, cost: u.p.cost });
    }
    pays.push({ sale: id, date: sale.date, amount: down, kind: onPlan ? "down" : "cash", note: onPlan ? "Down payment" : "Full payment" });
    if (!c) return;
    const late = rnd() < 0.12; // some customers fall behind
    let stopped = false;
    for (let no = 1; no <= months; no++) {
      const due = addMonths(sale.date, no);
      const amount = no === months ? c.last : c.monthly;
      const paidOn = addDays(due, int(-3, 4));
      if (late && no > 1 && rnd() < 0.5) stopped = true;
      const paid = !stopped && paidOn <= now ? amount : 0;
      if (!paid) stopped = true;
      ins("installments", { sale_id: id, no, due_date: due, amount, paid });
      if (paid) pays.push({ sale: id, date: paidOn, amount, kind: "installment", note: `Installment ${no} of ${months}` });
    }
  });
  pays.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.sale - b.sale));
  for (const p of pays) ins("payments", { receipt_no: `RCT-${String(receipt++).padStart(5, "0")}`, sale_id: p.sale, date: p.date, amount: p.amount, method: pick(["Cash", "Cash", "Cash", "Bank transfer", "JazzCash", "Easypaisa"]), kind: p.kind, note: p.note, user_id: 1 });

  // 4. Commission is settled for every finished month except two salesmen last month, so there is something to pay in the demo.
  const lastMonth = addMonths(`${thisMonth}-01`, -1).slice(0, 7);
  for (const [k, amount] of earned) {
    const [id, month] = k.split("|");
    if (month === thisMonth || (month === lastMonth && Number(id) <= 2)) continue;
    ins("commission_payouts", { salesman_id: Number(id), month, amount, date: `${addMonths(`${month}-01`, 1).slice(0, 7)}-01`, method: "Cash" });
  }

  // 5. Running costs.
  for (let m = start; m <= now; m = addMonths(m, 1)) {
    const ym = m.slice(0, 7);
    const rows: [string, number, string, string][] = [["01", 140000, "Rent", "Showroom rent"], ["05", 165000, "Salaries", "Staff salaries"], ["12", int(28, 52) * 1000, "Electricity", "Showroom electricity bill"], ["18", int(12, 26) * 1000, "Transport", "Delivery van fuel"], ["21", int(8, 30) * 1000, "Marketing", "Facebook ads and flyers"]];
    for (const [day, amount, category, note] of rows) if (`${ym}-${day}` <= now) ins("expenses", { date: `${ym}-${day}`, amount, category, note });
  }
}
