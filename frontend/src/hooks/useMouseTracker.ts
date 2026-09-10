import { useEffect, useState } from "react";

export function useMouseTracker() {
  const [mousePosition, setMousePosition] = useState({
    x: 0,
    y: 0,
    percentageX: 0,
    percentageY: 0,
  });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { innerWidth, innerHeight } = window;
      const x = e.clientX;
      const y = e.clientY;
      const percentageX = (x / innerWidth - 0.5) * 2; // -1 to 1
      const percentageY = (y / innerHeight - 0.5) * 2; // -1 to 1

      setMousePosition({ x, y, percentageX, percentageY });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return mousePosition;
}
