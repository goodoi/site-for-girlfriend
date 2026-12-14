import type { ReactNode } from "react";
import { TurningLeaf } from "@/components/album/turning-leaf";

// O Next monta uma nova folha a cada capítulo, sem reanimar o sumário.
export default function ChapterTemplate({ children }: { children: ReactNode }) {
  return <>
    {children}
    <TurningLeaf />
  </>;
}
