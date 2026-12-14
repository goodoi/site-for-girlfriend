"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Star, TurtleMark } from "@/components/identity/marks";
import styles from "./envelope.module.css";

type EnvelopeProps = {
  children: ReactNode;
  dates: ReactNode;
  navigation: ReactNode;
};

export function Envelope({ children, dates, navigation }: EnvelopeProps) {
  const letter = useRef<HTMLDialogElement>(null);

  function openLetter() {
    const sheet = letter.current;
    if (!sheet || sheet.open) return;
    sheet.showModal();
    sheet.scrollTop = 0;
  }

  return <article className={styles.page} data-chapter="carta">
    <div className={styles.cover}>
      <h1><Star />Carta <em>final</em><Star /></h1>
      <button className={styles.trigger} type="button" onClick={openLetter}
        aria-haspopup="dialog" aria-controls="carta">
        <span className={styles.envelope} aria-hidden="true">
          <span className={styles.insert}><TurtleMark /></span>
          <span className={styles.pocket} />
          <span className={styles.flap} />
          <Image className={styles.seal} src="/arte/lacre.webp" width={240} height={240}
            sizes="(max-width: 650px) 17vw, 114px" alt="" />
          <Image className={styles.flowers} src="/arte/canto-floral.webp" width={680} height={707}
            sizes="(max-width: 650px) 35vw, 244px" alt="" />
        </span>
        <span className={styles.action}>Abrir o envelope</span>
      </button>
      <dialog className={styles.letter} ref={letter} id="carta" aria-label="Carta final"
        onClick={event => {
          if (event.target === event.currentTarget) letter.current?.close();
        }}>
        <div className={styles.paper}>
          <button type="button" className={styles.close} autoFocus aria-label="Fechar o envelope"
            onClick={() => letter.current?.close()}><X size={21} /></button>
          <div className={styles.dates}>{dates}</div>
          {children ?? <Image className={styles.bouquet} src="/arte/lirio-e-rosa.webp"
            width={820} height={1230} sizes="260px" alt="Lírio branco e rosa vermelha unidos por um laço bordô." />}
          <div className={styles.signature}><TurtleMark /></div>
        </div>
      </dialog>
    </div>
    {navigation}
  </article>;
}
