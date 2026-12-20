"use client";

import { motion } from "framer-motion";
import { EASE } from "@/components/primitives";

// Unified screen transition: soft crossfade + rise + focus pull.
// Context-specific hero/shared-element motion lives inside each view.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.55, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
