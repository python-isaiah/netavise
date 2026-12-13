// components/FadeInWrapper.tsx
"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

export default function FadeInWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="w-full flex justify-center"
    >
      {children}
    </motion.div>
  );
}