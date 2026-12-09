"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import type { ThemeMode } from "@/types";

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);

    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.style.colorScheme = "light";
    }

    try {
      localStorage.setItem("dc-theme", nextTheme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  const label =
    mounted && theme === "dark"
      ? "Switch to light theme"
      : "Switch to dark theme";

  return (
    <IconButton
      label={label}
      onClick={toggleTheme}
      variant="ghost"
      size="sm"
      aria-pressed={mounted ? theme === "dark" : false}
    >
      {mounted && theme === "dark" ? (
        <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
      )}
    </IconButton>
  );
}
