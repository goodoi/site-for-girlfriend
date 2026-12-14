import type { ReactNode } from "react";
import styles from "./turning-leaf.module.css";

// Cada faixa começa na borda da anterior. Os ângulos se somam sem abrir frestas.
const strips = 10;

export function TurningLeaf({ guard = false }: { guard?: boolean }) {
  let surface: ReactNode = null;
  for (let index = strips - 1; index >= 0; index--) {
    surface = <span className={styles.strip} style={{
      backgroundPositionX: `${100 * index / (strips - 1)}%`,
    }}>{surface}</span>;
  }

  return <span aria-hidden="true" className={styles.leaf} data-guard={guard}>
    {surface}
  </span>;
}
