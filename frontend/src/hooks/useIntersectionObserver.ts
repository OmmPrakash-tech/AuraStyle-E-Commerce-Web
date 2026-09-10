import { useEffect, useRef, useState } from "react";

export function useIntersectionObserver(options: TriggerOnceOptions = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const elementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const currentElement = elementRef.current;
    if (!currentElement) return;

    const observer = new IntersectionObserver(([entry]) => {
      setIsIntersecting(entry.isIntersecting);
      // If we only want to trigger once when visible:
      if (entry.isIntersecting && options.triggerOnce) {
        observer.unobserve(currentElement);
      }
    }, options);

    observer.observe(currentElement);

    return () => {
      if (currentElement && !options.triggerOnce) {
        observer.unobserve(currentElement);
      }
    };
  }, [
    options.root,
    options.rootMargin,
    options.threshold,
    options.triggerOnce,
  ]);

  return [elementRef, isIntersecting] as const;
}

interface TriggerOnceOptions extends IntersectionObserverInit {
  triggerOnce?: boolean;
}
