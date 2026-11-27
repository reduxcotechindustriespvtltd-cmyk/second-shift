"use client";

import { useEffect, useState } from "react";
import styles from "./registration.module.css";

/** Gold reading-progress fill that doubles as the sticky header's bottom rule.
 *  Purely additive — if JS never runs the bar simply stays empty. Entrance
 *  motion is left to CSS so no content depends on JavaScript to be visible. */
export function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <span className={styles.progressBar} style={{ transform: `scaleX(${progress})` }} />
  );
}
