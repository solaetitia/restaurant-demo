import { useCallback, useEffect, useState } from "react";
import { load, save } from "./storage.js";

// État conservé dans localStorage et resynchronisé entre onglets.
export function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => load(key, fallback));

  const update = useCallback((next) => {
    setValue((current) => {
      const resolved = typeof next === "function" ? next(current) : next;
      save(key, resolved);
      return resolved;
    });
  }, [key]);

  useEffect(() => {
    function onStorage(e) {
      if (e.key === key && e.newValue !== null) setValue(JSON.parse(e.newValue));
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  return [value, update];
}
