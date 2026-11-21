import { useEffect, useState } from 'react';

/** Retrasa la actualización de un valor (ej. buscadores) para evitar filtrados o peticiones en cada tecla. */
export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
