"use client";

import { useEffect, useState } from "react";

type AnimatedNumberProps = {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  decimalSeparator?: "." | ",";
  delay?: number;
  className?: string;
};

const formatNumber = (
  value: number,
  decimals: number,
  decimalSeparator: "." | ",",
) => {
  const formatted = value.toFixed(decimals);
  return decimalSeparator === "," ? formatted.replace(".", ",") : formatted;
};

const AnimatedNumber = ({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  decimalSeparator = ".",
  delay = 0,
  className,
}: AnimatedNumberProps) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    setDisplayValue(0);
    let frame = 0;
    let startTime: number | undefined;
    const timeout = window.setTimeout(() => {
      const animate = (timestamp: number) => {
        startTime ??= timestamp;
        const progress = Math.min((timestamp - startTime) / 1100, 1);
        const easedProgress = 1 - (1 - progress) ** 3;
        const precision = 10 ** decimals;
        setDisplayValue(
          Math.round(value * easedProgress * precision) / precision,
        );

        if (progress < 1) frame = window.requestAnimationFrame(animate);
      };

      frame = window.requestAnimationFrame(animate);
    }, delay);

    return () => {
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
    };
  }, [decimals, delay, value]);

  return (
    <>
      <span className={className} aria-hidden="true">
        {prefix}
        {formatNumber(displayValue, decimals, decimalSeparator)}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {formatNumber(value, decimals, decimalSeparator)}
        {suffix}
      </span>
    </>
  );
};

export default AnimatedNumber;
