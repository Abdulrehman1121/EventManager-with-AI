'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  formatter?: (val: number) => string;
  className?: string;
}

export default function AnimatedCounter({
  value,
  duration = 1.2,
  prefix = '',
  suffix = '',
  formatter,
  className = '',
}: AnimatedCounterProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const currentValRef = useRef<number>(0);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const hasTriggeredRef = useRef<boolean>(false);

  const format = (val: number) => (formatter ? formatter(val) : val.toLocaleString('en-US'));

  const [displayValue, setDisplayValue] = useState<string>(() => format(value));

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !containerRef.current) {
      currentValRef.current = value;
      setDisplayValue(format(value));
      return;
    }

    const el = containerRef.current;

    const animateToValue = (target: number) => {
      if (tweenRef.current) tweenRef.current.kill();

      const state = { current: currentValRef.current };
      tweenRef.current = gsap.to(state, {
        current: target,
        duration,
        ease: 'power2.out',
        onUpdate: () => {
          const rounded = Math.round(state.current);
          currentValRef.current = rounded;
          setDisplayValue(format(rounded));
        },
        onComplete: () => {
          currentValRef.current = target;
          setDisplayValue(format(target));
        },
      });
    };

    // If already triggered once, update to new value directly (e.g. filter changes)
    if (hasTriggeredRef.current) {
      animateToValue(value);
      return;
    }

    // First time entrance with ScrollTrigger
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 95%',
      once: true,
      onEnter: () => {
        hasTriggeredRef.current = true;
        animateToValue(value);
      },
      onRefresh: (self) => {
        // If element is already in viewport on initial load
        if (self.progress > 0 && !hasTriggeredRef.current) {
          hasTriggeredRef.current = true;
          animateToValue(value);
        }
      },
    });

    // Check if element is already within viewport immediately
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.95 && rect.bottom >= 0 && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      animateToValue(value);
    }

    return () => {
      if (tweenRef.current) tweenRef.current.kill();
      trigger.kill();
    };
  }, [value, duration]);

  return (
    <span ref={containerRef} className={className}>
      {prefix}
      {displayValue}
      {suffix}
    </span>
  );
}
