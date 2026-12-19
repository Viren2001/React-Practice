import React, { useEffect, useRef } from "react";
import { motion, useSpring, useTransform } from "framer-motion";

const AnimatedCounter = ({ value, prefix = "", suffix = "", fractionDigits = 0 }) => {
  const numericValue = Number.isFinite(Number(value)) ? Number(value) : 0;
  const isFirstMount = useRef(true);

  const spring = useSpring(numericValue, {
    mass: 1,
    stiffness: 95,
    damping: 18,
  });

  const display = useTransform(spring, (current) =>
    prefix +
    current.toLocaleString(undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }) +
    suffix
  );

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      spring.jump(numericValue);
      return;
    }
    spring.set(numericValue);
  }, [spring, numericValue]);

  return <motion.span>{display}</motion.span>;
};

export default AnimatedCounter;
