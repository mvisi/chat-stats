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
