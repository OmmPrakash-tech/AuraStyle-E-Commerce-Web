import React, { useRef, useState } from "react";
import { motion, HTMLMotionProps } from "motion/react";
import { cn } from "../../utils/cn";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children?: React.ReactNode;
  variant?: "primary" | "secondary" | "glass" | "neon";
  size?: "sm" | "md" | "lg";
  glow?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className,
  variant = "primary",
  size = "md",
  glow = false,
  ...props
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [ripples, setRipples] = useState<
    { id: number; x: number; y: number }[]
  >([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();

    setRipples((prev) => [...prev, { id, x, y }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 600);

    if (props.onClick) {
      props.onClick(e);
    }
  };

  const sizeClasses = {
    sm: "px-4 py-2 text-xs tracking-widest font-mono uppercase",
    md: "px-7 py-3 text-sm tracking-widest font-sans uppercase font-medium",
    lg: "px-10 py-4 text-base tracking-widest font-sans uppercase font-semibold",
  };

  const baseClasses =
    "relative overflow-hidden cursor-pointer flex items-center justify-center transition-all duration-300 active:scale-[0.98] outline-none select-none";

  const variantClasses = {
    primary: cn(
      "bg-neutral-900 text-neutral-100 hover:bg-neutral-850 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white",
      "border border-transparent hover:rounded-[1.5rem] rounded-md transition-all ease-out duration-500",
      glow &&
        "shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_30px_rgba(255,255,255,0.35)]",
    ),
    secondary: cn(
      "bg-transparent text-neutral-900 border border-neutral-300 hover:border-neutral-900",
      "dark:text-neutral-100 dark:border-neutral-700 dark:hover:border-neutral-100",
      "rounded-md hover:rounded-[1.5rem] transition-all ease-out duration-500",
    ),
    glass: cn(
      "bg-white/10 text-neutral-900 border border-white/20 backdrop-blur-md",
      "dark:text-white dark:bg-black/20 dark:border-white/10 dark:hover:bg-white/25",
      "rounded-md hover:rounded-[1.5rem] transition-all ease-out duration-500",
    ),
    neon: cn(
      "bg-neutral-950 text-white border border-neutral-800",
      "hover:border-neutral-500 hover:shadow-[0_0_20px_rgba(255,255,255,0.15)]",
      "rounded-md hover:rounded-[1.5rem] transition-all ease-out duration-500",
    ),
  };

  return (
    <motion.button
      ref={buttonRef}
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      onClick={handleClick}
      whileHover={{ scale: 1.02, y: -1 }}
      whileTap={{ scale: 0.98 }}
      {...props}
    >
      {/* Ripple particles */}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="absolute bg-white/25 rounded-full pointer-events-none transform -translate-x-1/2 -translate-y-1/2 animate-ping"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: "100px",
            height: "100px",
            animationDuration: "0.6s",
          }}
        />
      ))}
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </motion.button>
  );
};
