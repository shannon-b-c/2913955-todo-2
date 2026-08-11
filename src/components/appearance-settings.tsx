"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Sidebar } from "./sidebar";
import { Label } from "@/components/ui/label";
import type { Task } from "@/lib/dal";

const ACCENT_COLOURS = [
  { name: "Purple", hue: 285, css: "oklch(0.55 0.18 285)" },
  { name: "Blue", hue: 240, css: "oklch(0.55 0.18 240)" },
  { name: "Teal", hue: 180, css: "oklch(0.55 0.15 180)" },
  { name: "Green", hue: 145, css: "oklch(0.55 0.18 145)" },
  { name: "Orange", hue: 50, css: "oklch(0.60 0.18 50)" },
  { name: "Rose", hue: 350, css: "oklch(0.55 0.18 350)" },
];

const THEMES = [
  { value: "light", label: "Light", icon: "M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M3 12h1 M12 3v1 M20 12h1 M12 20v1 M5.6 5.6l.7 .7 M18.4 5.6l-.7 .7 M5.6 18.4l.7 -.7 M18.4 18.4l-.7 -.7" },
  { value: "dark", label: "Dark", icon: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" },
  { value: "system", label: "System", icon: "M20 3H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z M8 21h8 M12 17v4" },
];

type Density = "compact" | "comfortable";

interface AppearanceSettingsProps {
  activeTasks: Task[];
  archivedTasks: Task[];
}

export function AppearanceSettings({ activeTasks, archivedTasks }: AppearanceSettingsProps) {
  const { theme, setTheme } = useTheme();
  const [selectedHue, setSelectedHue] = useState(285);
  const [density, setDensity] = useState<Density>("comfortable");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedHue = localStorage.getItem("accent-hue");
    const savedDensity = localStorage.getItem("density");
    if (savedHue) setSelectedHue(parseInt(savedHue));
    if (savedDensity) setDensity(savedDensity as Density);
  }, []);

  function applyAccent(hue: number) {
    setSelectedHue(hue);
    localStorage.setItem("accent-hue", String(hue));
    document.documentElement.style.setProperty("--primary", `oklch(0.55 0.18 ${hue})`);
    document.documentElement.style.setProperty("--primary-dark", `oklch(0.70 0.15 ${hue})`);
  }

  function applyDensity(d: Density) {
    setDensity(d);
    localStorage.setItem("density", d);
    document.documentElement.setAttribute("data-density", d);
  }

  if (!mounted) return null;

  return (
    <div className="flex min-h-screen">
      <Sidebar activeView="settings" taskCount={activeTasks.length} archivedCount={archivedTasks.length} />

      <main className="flex-1 p-6 max-w-2xl">
        <h2 className="text-xl font-semibold mb-6">Appearance</h2>

        <div className="space-y-8">
          {/* Theme */}
          <section>
            <Label className="text-sm font-medium mb-3 block">Theme</Label>
            <div className="grid grid-cols-3 gap-3">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTheme(t.value)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-lg border transition-all ${
                    theme === t.value ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border hover:border-primary/40"
                  }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    {t.icon.split(" M").map((seg, i) => (
                      <path key={i} d={i === 0 ? seg : "M" + seg} />
                    ))}
                  </svg>
                  <span className="text-sm">{t.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Accent colour */}
          <section>
            <Label className="text-sm font-medium mb-3 block">Accent colour</Label>
            <div className="flex gap-3 flex-wrap">
              {ACCENT_COLOURS.map((c) => (
                <button
                  key={c.name}
                  onClick={() => applyAccent(c.hue)}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-lg transition-all ${
                    selectedHue === c.hue ? "ring-2 ring-offset-2 ring-offset-background ring-foreground/20" : "hover:bg-accent/50"
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-full border-2 border-background shadow-sm"
                    style={{ backgroundColor: c.css }}
                  />
                  <span className="text-[11px] text-muted-foreground">{c.name}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Density */}
          <section>
            <Label className="text-sm font-medium mb-3 block">Density</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => applyDensity("compact")}
                className={`p-4 rounded-lg border text-left transition-all ${
                  density === "compact" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                }`}
              >
                <div className="space-y-1 mb-2">
                  <div className="h-1.5 w-20 rounded bg-muted-foreground/20" />
                  <div className="h-1.5 w-16 rounded bg-muted-foreground/20" />
                  <div className="h-1.5 w-20 rounded bg-muted-foreground/20" />
                </div>
                <span className="text-sm font-medium">Compact</span>
                <p className="text-xs text-muted-foreground mt-0.5">Tighter row spacing</p>
              </button>

              <button
                onClick={() => applyDensity("comfortable")}
                className={`p-4 rounded-lg border text-left transition-all ${
                  density === "comfortable" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                }`}
              >
                <div className="space-y-2.5 mb-2">
                  <div className="h-1.5 w-20 rounded bg-muted-foreground/20" />
                  <div className="h-1.5 w-16 rounded bg-muted-foreground/20" />
                  <div className="h-1.5 w-20 rounded bg-muted-foreground/20" />
                </div>
                <span className="text-sm font-medium">Comfortable</span>
                <p className="text-xs text-muted-foreground mt-0.5">Relaxed spacing</p>
              </button>
            </div>
          </section>

          {/* Preview */}
          <section>
            <Label className="text-sm font-medium mb-3 block">Preview</Label>
            <div className="rounded-lg border border-border p-4 space-y-2">
              <div className={`flex items-center gap-3 ${density === "compact" ? "py-1" : "py-2"}`}>
                <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/40" />
                <span className="text-sm">Sample task title</span>
              </div>
              <div className={`flex items-center gap-3 ${density === "compact" ? "py-1" : "py-2"}`}>
                <div className="w-4 h-4 rounded-full border-2 border-primary bg-primary/20" />
                <span className="text-sm">Another task in progress</span>
              </div>
              <div className={`flex items-center gap-3 ${density === "compact" ? "py-1" : "py-2"}`}>
                <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-green-500" />
                <span className="text-sm line-through text-muted-foreground">Completed task</span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
