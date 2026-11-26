## Entry: Architecting a Scalable Dashboard UI

**Status:** _UI Architecture Complete | Moving to Data Parsing_

As the requirements for the stats dashboard grew, I realized that hardcoding every chart into the main `ClientApp` component would quickly become unmaintainable. I needed a way to add, remove, and reorder stats without touching the core layout logic.

### The Challenge: "Component Soup" vs. Configuration

My initial thought was to use a JSON configuration array to define the charts. However, pure JSON is too rigid—it makes passing custom props or handling unique UI logic (like click handlers) difficult. I didn't want to create a massive `switch` statement to map string IDs to components.

### The Solution: The Registry Pattern

I settled on a **"Render Prop Registry"** approach. Instead of a static JSON config, I created a TypeScript file (`StatsRegistry.tsx`) that exports an array of objects. Crucially, each object contains a `render` function.

This gives me the best of both worlds:

1.  **Configuration:** I can define metadata like `category`, `id`, and `title` for filtering.
2.  **Flexibility:** The UI is just a function. I can return a simple `InfoCard`, a complex `BarChart`, or a custom HTML `div` right from the registry.

```tsx
// The core pattern
interface StatDefinition {
  id: string;
  category: "Overview" | "Activity";
  // The UI is fully decoupled from the config logic
  render: (data: ParsedData, key: string) => ReactNode;
}
```

### Solving Sections & Layout

I initially considered nesting arrays to handle "Sections" (e.g., Overview vs. User Stats), but that complicated the filtering logic.

I realized that **CSS Grid** is powerful enough to handle a flat list. I kept the registry flat and simply added "Header" items into the array. By giving these headers a `col-span-3` (full width) class within their render function, they naturally force a line break in the grid.

**The Result:**

- A clean `ClientApp.tsx` that simply filters the array and maps through it.
- Zero "div soup"—everything lives in one single grid container.
- Adding a new stat is as simple as appending an object to the registry.

**Next Steps:**
With the UI frame robust and ready to accept data, I'm shifting focus to the backend logic.

---

## Entry: The Rebuild

**Status:** _v1.0: production-ready_

The registry pattern got the first version off the ground, but the app had outgrown it. Parsing ran on the main thread during render, so every re-render re-parsed the whole chat. The stats object held `Set`s and `Date`s, which made it impossible to move the work anywhere else. And the parser only understood the happy path of one export format.

### What changed

1. **A normalized message model.** Each importer (WhatsApp Android/iOS, Telegram JSON) emits the same `ChatMessage` shape, including system and membership events, typed media, edits, deletions and explicit reply links. Analysis never sees a platform-specific string again.
2. **A single-pass, serializable analysis engine.** `analyze(chat, filter)` walks the messages once and returns plain JSON. Date and people filters are part of the input. Reply and silence detection runs over the full conversation even when only some people are selected, so filtered numbers stay truthful.
3. **A Web Worker.** The chat lives in the worker and the UI just asks questions (analyze, search, trend, context). Turbopack doesn't bundle module workers yet, so a tiny esbuild step prebuilds it, and the client falls back to the main thread if the worker can't boot.
4. **Fun, but grounded.** The 18 superlatives come from measurable behaviour. "Class Clown" counts how often the *next* message from someone else is laughter, and "Conversation Killer" counts who sent the last word before a 2-hour silence.
5. **Privacy you can verify.** A production CSP with `connect-src 'self'` means the page can't contact other origins.

### Lessons

- Emoji are sequences, not code points: 👨‍👩‍👧, 👍🏽 and 🇧🇷 are each one emoji. A sequence regex was 4× faster than `Intl.Segmenter`.
- iOS exports write system notices as if the *group* sent them, prefixed with an invisible U+200E. The old app counted the group name as a participant.
- Colors must follow the person, not their rank, or a filter repaints everyone.
