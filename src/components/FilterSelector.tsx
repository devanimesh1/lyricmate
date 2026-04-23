"use client";

export type FilterName =
  | "none"
  | "grayscale"
  | "sepia"
  | "vintage"
  | "cool"
  | "warm"
  | "high-contrast";

export const FILTERS: { name: FilterName; label: string; css: string }[] = [
  { name: "none", label: "Normal", css: "none" },
  { name: "grayscale", label: "B&W", css: "grayscale(100%)" },
  { name: "sepia", label: "Sepia", css: "sepia(80%)" },
  {
    name: "vintage",
    label: "Vintage",
    css: "sepia(40%) contrast(90%) brightness(95%) saturate(80%)",
  },
  {
    name: "cool",
    label: "Cool",
    css: "saturate(80%) hue-rotate(15deg) brightness(105%)",
  },
  {
    name: "warm",
    label: "Warm",
    css: "saturate(120%) hue-rotate(-10deg) brightness(105%)",
  },
  {
    name: "high-contrast",
    label: "Hi-Con",
    css: "contrast(140%) brightness(95%)",
  },
];

export function filterCss(name: string | null | undefined): string {
  const found = FILTERS.find((f) => f.name === name);
  return found ? found.css : "none";
}

export function FilterSelector({
  previewUrl,
  selected,
  onChange,
}: {
  previewUrl: string | null;
  selected: FilterName;
  onChange: (name: FilterName) => void;
}) {
  if (!previewUrl) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-zinc-400">Filters</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.name}
            onClick={() => onChange(f.name)}
            className={`flex flex-shrink-0 flex-col items-center gap-1 rounded-lg p-1 ${
              selected === f.name
                ? "ring-2 ring-fuchsia-500"
                : "ring-1 ring-zinc-800"
            }`}
          >
            <div
              className="h-14 w-14 overflow-hidden rounded-md bg-zinc-900"
              style={{ filter: f.css }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            <span className="text-[10px] text-zinc-400">{f.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
