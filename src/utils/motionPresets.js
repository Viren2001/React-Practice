/** Shared motion tokens — 150-400ms transform/opacity transitions only */
export const EASE = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.4, 0, 0.2, 1],
  spring: { type: "spring", stiffness: 360, damping: 32 },
};

export const DURATION = {
  fast: 0.16,
  normal: 0.24,
  slow: 0.36,
  page: 0.28,
};

export const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.page, ease: EASE.out },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: DURATION.fast, ease: EASE.inOut },
  },
};

export const staggerContainer = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.055, delayChildren: 0.03 },
  },
};

export const staggerItem = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.normal, ease: EASE.out },
  },
};

export const fadeUp = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-48px" },
  transition: { duration: DURATION.slow, ease: EASE.out },
};

export const scrollStaggerContainer = {
  initial: {},
  whileInView: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
  viewport: { once: true, margin: "-48px" },
};

export const scrollStaggerItem = {
  initial: { opacity: 0, y: 12 },
  whileInView: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.normal, ease: EASE.out },
  },
};

export const listRow = (index = 0) => ({
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION.fast,
      delay: Math.min(index, 10) * 0.025,
      ease: EASE.out,
    },
  },
});

export const dropdownMenu = {
  initial: { opacity: 0, y: -4, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: DURATION.fast, ease: EASE.out },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.985,
    transition: { duration: 0.12, ease: EASE.inOut },
  },
};

export const collapseDrawer = {
  initial: { opacity: 0, y: -6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.normal, ease: EASE.out },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: DURATION.fast, ease: EASE.inOut },
  },
};

export const modalOverlay = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DURATION.fast, ease: EASE.out } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: EASE.inOut } },
};

export const modalContent = {
  initial: { opacity: 0, y: 10, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: DURATION.normal, ease: EASE.out },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.98,
    transition: { duration: 0.14, ease: EASE.inOut },
  },
};
