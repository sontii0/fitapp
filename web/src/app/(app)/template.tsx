"use client";

import { motion } from "framer-motion";

// Route-level transition is opacity-only on purpose: a residual transform/filter
// on this wrapper would become the containing block for `position: fixed`
// descendants (bottom sheets). Rich staggered motion lives inside each view.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
