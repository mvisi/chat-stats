/**
 * Generates a realistic, entirely fictional WhatsApp group export so people
 * can explore the dashboard without uploading anything. Output is plain
 * Android-style export text, so it flows through the real parser.
 */

interface Persona {
  name: string;
  weight: number;
  /** Relative activity for each hour of the day. */
  hours: number[];
  emoji: string[];
  emojiRate: number;
  laughRate: number;
  mediaRate: number;
  questionRate: number;
  verbose: number;
  quirks: string[];
  /** Multiplier on reply gaps — lower is faster. */
  pace: number;
  /** How likely they are to kick off a conversation. */
  starter: number;
  /** How funny everyone else finds them. */
  funny: number;
}

const DAY = 86_400_000;
const MINUTE = 60_000;

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hourCurve(peaks: [number, number][], base = 0.05) {
  return Array.from({ length: 24 }, (_, hour) =>
    peaks.reduce((total, [peak, strength]) => {
      const distance = Math.min(Math.abs(hour - peak), 24 - Math.abs(hour - peak));
      return total + strength * Math.exp(-(distance * distance) / 6);
    }, base),
  );
}

const PERSONAS: Persona[] = [
  {
    name: "Maya Okafor",
    pace: 1, starter: 1, funny: 0.8,
    weight: 1.5,
    hours: hourCurve([[13, 0.6], [21, 1]]),
    emoji: ["😂", "❤️", "🙌", "✨", "😭"],
    emojiRate: 0.45,
    laughRate: 0.18,
    mediaRate: 0.07,
    questionRate: 0.22,
    verbose: 1,
    quirks: ["literally", "obsessed", "iconic", "bestie"],
  },
  {
    name: "Leo Brandt",
    pace: 0.45, starter: 0.6, funny: 2.6,
    weight: 1.1,
    hours: hourCurve([[23, 1], [2, 0.7], [16, 0.3]]),
    emoji: ["💀", "🔥", "🤝"],
    emojiRate: 0.2,
    laughRate: 0.25,
    mediaRate: 0.12,
    questionRate: 0.1,
    verbose: 0.6,
    quirks: ["bro", "lowkey", "vibes", "fr"],
  },
  {
    name: "Priya Nair",
    pace: 0.9, starter: 2.6, funny: 0.6,
    weight: 1,
    hours: hourCurve([[7, 1], [12, 0.7], [19, 0.4]]),
    emoji: ["☕", "🌞", "👍", "🙂"],
    emojiRate: 0.25,
    laughRate: 0.08,
    mediaRate: 0.05,
    questionRate: 0.3,
    verbose: 1.8,
    quirks: ["honestly", "schedule", "spreadsheet", "reminder"],
  },
  {
    name: "Sam Rivera",
    pace: 1.2, starter: 0.8, funny: 1.1,
    weight: 0.8,
    hours: hourCurve([[18, 1], [10, 0.4]]),
    emoji: ["😅", "🍕", "⚽", "🎮"],
    emojiRate: 0.3,
    laughRate: 0.15,
    mediaRate: 0.15,
    questionRate: 0.15,
    verbose: 0.8,
    quirks: ["pizza", "match", "ranked", "gg"],
  },
  {
    name: "Jonas Weber",
    pace: 3, starter: 0.4, funny: 1,
    weight: 0.35,
    hours: hourCurve([[20, 1]]),
    emoji: ["👀", "🙃"],
    emojiRate: 0.15,
    laughRate: 0.1,
    mediaRate: 0.04,
    questionRate: 0.2,
    verbose: 0.7,
    quirks: ["interesting", "hmm", "noted"],
  },
  {
    name: "Aisha Khan",
    pace: 1.1, starter: 0.9, funny: 1,
    weight: 0.6,
    hours: hourCurve([[15, 0.8], [22, 0.6]]),
    emoji: ["🌸", "💅", "😌", "🥹"],
    emojiRate: 0.5,
    laughRate: 0.12,
    mediaRate: 0.18,
    questionRate: 0.18,
    verbose: 1.1,
    quirks: ["cute", "slay", "outfit", "brunch"],
  },
];

const OPENERS = [
  "good morning everyone",
  "ok who's free this weekend",
  "guys you will not believe what just happened",
  "anyone up?",
  "random question",
  "so about saturday",
  "important announcement",
  "is it just me or is this week dragging",
  "update on the trip planning",
  "can we talk about last night",
  "who wants coffee later",
  "help me decide something",
];

const TOPICS: Record<string, string[]> = {
  trip: [
    "the cabin has a hot tub btw",
    "flights to lisbon are cheap in may",
    "we need to book the trip before prices go up",
    "I made a packing list for the trip",
    "should we rent a car or take the train",
    "the beach house is still available",
    "who's driving on the trip",
  ],
  food: [
    "pizza tonight?",
    "that new ramen place is so good",
    "I'm making pasta, come over",
    "brunch on sunday?",
    "coffee at the usual spot",
    "the tacos last week were elite",
    "I need snacks immediately",
  ],
  life: [
    "work has been insane this week",
    "my landlord finally fixed the heating",
    "I started going to the gym again",
    "just finished that series everyone talked about",
    "my cat knocked over my plant again",
    "I think I'm getting a cold",
    "the bus was late AGAIN",
    "I booked the dentist finally",
  ],
  plans: [
    "movie night at mine?",
    "let's do board games friday",
    "football match on saturday, who's in",
    "concert tickets go on sale tomorrow",
    "birthday dinner plans for sam",
    "karaoke? karaoke.",
    "picnic in the park if the weather holds",
  ],
};

const REPLIES = [
  "yesss",
  "I'm in",
  "count me out this time",
  "wait what",
  "no way",
  "same",
  "omg",
  "that's actually a great idea",
  "depends what time",
  "I can do after 7",
  "who else is coming?",
  "sounds good to me",
  "send pics",
  "I'm literally on my way",
  "can't, family stuff",
  "maybe?",
  "100%",
  "you're joking",
  "let me check my calendar",
  "classic",
  "ok but why",
  "agreed",
  "I'll bring drinks",
  "this is the best news",
  "wait I'm confused",
  "nooo",
  "love that",
  "sorry just saw this",
  "true",
  "on it",
];

const LAUGHS = ["hahaha", "haha", "lmao", "LOL", "😂😂😂", "I'm crying", "hahahahaha", "dead 💀", "lol"];
const LINKS = [
  "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
  "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "https://maps.google.com/?q=cabin",
  "https://www.airbnb.com/rooms/123456",
  "https://www.instagram.com/p/C0ffee/",
  "https://www.reddit.com/r/aww/",
];
const LONG_MESSAGES = [
  "ok so long story but basically I was on the train and this guy sits next to me with a whole birthday cake on his lap and then the train brakes really hard and the cake just flies, and somehow I'm the one who caught it, so now I'm a hero apparently and he gave me a slice",
  "honestly I've been thinking about the trip a lot and I think if we split the cabin six ways it's really not that expensive, plus we can cook most meals ourselves, I made a spreadsheet with all the costs and I'll share it tonight so everyone can check it",
  "can we all agree that next time we pick a restaurant at least a day in advance because standing on the street for forty minutes scrolling through reviews was not it, I love you all but that was chaos",
];

function attachment(random: () => number, ts: number) {
  const date = new Date(ts);
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const id = String(Math.floor(random() * 9000) + 1000);
  const roll = random();
  if (roll < 0.5) return `IMG-${stamp}-WA${id}.jpg (file attached)`;
  if (roll < 0.62) return `VID-${stamp}-WA${id}.mp4 (file attached)`;
  if (roll < 0.78) return `PTT-${stamp}-WA${id}.opus (file attached)`;
  if (roll < 0.94) return `STK-${stamp}-WA${id}.webp (file attached)`;
  return `IMG-${stamp}-WA${id}.gif (file attached)`;
}

function pick<T>(random: () => number, items: T[]) {
  return items[Math.floor(random() * items.length)];
}

function weightedPick<T>(random: () => number, items: T[], weight: (item: T) => number) {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let target = random() * total;
  for (const item of items) {
    target -= weight(item);
    if (target <= 0) return item;
  }
  return items[items.length - 1];
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatLine(ts: number, author: string | null, text: string): [number, string] {
  const date = new Date(ts);
  const stamp = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return [ts, author ? `${stamp} - ${author}: ${text}` : `${stamp} - ${text}`];
}

function decorate(random: () => number, persona: Persona, base: string, season: string) {
  let text = base;
  if (random() < 0.12) text = `${pick(random, persona.quirks)} ${text}`;
  if (random() < 0.08) text = `${text} ${pick(random, persona.quirks)}`;
  if (season === "summer" && random() < 0.05) text += " beach day soon??";
  if (random() < persona.emojiRate) {
    const count = random() < 0.3 ? 2 + Math.floor(random() * 2) : 1;
    text += ` ${Array.from({ length: count }, () => pick(random, persona.emoji)).join("")}`;
  }
  if (random() < 0.04) text = text.toUpperCase();
  return text;
}

export const DEMO_TITLE = "Weekend Crew 🏕️";

export function generateDemoChat(seed = 7, endDate = new Date()): string {
  const random = mulberry32(seed);
  const entries: [number, string][] = [];
  const lines = {
    push: (line: [number, string]) => entries.push(line),
  };
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime();
  const start = end - 420 * DAY;
  const creator = PERSONAS[0];

  lines.push(formatLine(start + 9 * 60 * MINUTE, null, "Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them."));
  lines.push(formatLine(start + 9 * 60 * MINUTE, null, `${creator.name} created group "${DEMO_TITLE}"`));
  for (const persona of PERSONAS.slice(1)) {
    lines.push(formatLine(start + 9 * 60 * MINUTE + MINUTE, null, `${creator.name} added ${persona.name}`));
  }

  // A quiet stretch in winter makes the "dry spell" stat meaningful.
  const drySpellStart = start + 240 * DAY;
  const drySpellEnd = drySpellStart + 11 * DAY;
  const burstDay = start + 300 * DAY;

  for (let day = start; day < end; day += DAY) {
    if (day >= drySpellStart && day < drySpellEnd) continue;
    const date = new Date(day);
    const month = date.getMonth();
    const season = month >= 5 && month <= 7 ? "summer" : month <= 1 || month === 11 ? "winter" : "mid";
    const weekend = date.getDay() === 0 || date.getDay() === 5 || date.getDay() === 6;
    const intensity = (weekend ? 1.6 : 1) * (season === "summer" ? 1.3 : 1) * (0.7 + 0.6 * Math.sin(day / (DAY * 40)) ** 2);
    let sessions = Math.floor(intensity * 1.6 + random() * 1.8);
    if (Math.abs(day - burstDay) < DAY / 2) sessions += 4;

    const usedMinutes = new Set<number>();

    for (let session = 0; session < sessions; session += 1) {
      const starter = weightedPick(random, PERSONAS, (persona) => persona.weight * persona.starter);
      const hour = Math.floor(weightedPick(random, Array.from({ length: 24 }, (_, index) => index), (index) => starter.hours[index]));
      let ts = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, Math.floor(random() * 60)).getTime();
      const slot = Math.floor(ts / (30 * MINUTE));
      if (usedMinutes.has(slot)) continue;
      usedMinutes.add(slot);

      const topic = pick(random, Object.keys(TOPICS));
      const isBurst = Math.abs(day - burstDay) < DAY / 2 && session === 0;
      const length = isBurst ? 140 : 3 + Math.floor(-Math.log(1 - random()) * 9);
      let previous = starter;
      let lastText = "";

      for (let index = 0; index < length; index += 1) {
        const speaker =
          index === 0
            ? starter
            : random() < 0.22
              ? previous
              : weightedPick(random, PERSONAS.filter((persona) => persona !== previous), (persona) => persona.weight);
        const gap = isBurst ? 2_000 + random() * 8_000 : Math.min(90 * MINUTE, -Math.log(1 - random()) * (2.5 * MINUTE) * speaker.pace);
        if (index > 0) ts += gap;

        let text: string;
        let plain = false;
        const roll = random();
        const closing = index === length - 1 && length > 3 && speaker === PERSONAS[3] && random() < 0.6;
        if (index === 0) {
          text = decorate(random, speaker, random() < 0.5 ? pick(random, OPENERS) : pick(random, TOPICS[topic]), season);
        } else if (closing) {
          text = pick(random, ["gn everyone", "ok I'm off, gg", "anyway bed time", "later nerds"]);
        } else if (lastText && random() < speaker.laughRate * 1.6 * previous.funny) {
          text = pick(random, LAUGHS);
        } else if (roll < speaker.mediaRate) {
          text = random() < 0.92 ? attachment(random, ts) : "This message was deleted";
          plain = true;
        } else if (roll < speaker.mediaRate + 0.02) {
          text = pick(random, LINKS);
          plain = true;
        } else if (roll < speaker.mediaRate + 0.025 && speaker.verbose > 0.9) {
          text = pick(random, LONG_MESSAGES);
        } else if (roll < speaker.mediaRate + 0.2) {
          text = decorate(random, speaker, pick(random, TOPICS[topic]), season);
        } else if (random() < speaker.laughRate) {
          text = pick(random, LAUGHS);
        } else {
          text = decorate(random, speaker, pick(random, REPLIES), season);
          if (random() < speaker.questionRate * 0.5 && !text.endsWith("?")) text += "?";
        }

        if (!plain && speaker.verbose > 1.5 && random() < 0.25) text += `. ${pick(random, TOPICS[topic])}`;
        if (!plain && random() < 0.012) text += " <This message was edited>";

        const away = speaker === PERSONAS[4] && day >= start + 200 * DAY && day < start + 230 * DAY;
        if (!away) lines.push(formatLine(ts, speaker.name, text));
        lastText = text;
        previous = speaker;
      }
    }

    if (day === start + 120 * DAY) {
      lines.push(formatLine(day + 20 * 60 * MINUTE, PERSONAS[2].name, "POLL:\nWhere should we go for the summer trip?\nOPTION: Lisbon (3 votes)\nOPTION: Cabin in the woods (2 votes)\nOPTION: Stay home (1 vote)"));
    }
    if (day === start + 200 * DAY) {
      lines.push(formatLine(day + 22 * 60 * MINUTE, null, `${PERSONAS[4].name} left`));
    }
    if (day === start + 230 * DAY) {
      lines.push(formatLine(day + 12 * 60 * MINUTE, null, `${PERSONAS[4].name} joined using this group's invite link`));
    }
  }

  return entries
    .filter(([ts]) => ts < end + DAY)
    .sort((a, b) => a[0] - b[0])
    .map(([, line]) => line)
    .join("\n");
}
