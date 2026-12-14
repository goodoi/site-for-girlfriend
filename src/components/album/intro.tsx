"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Star, TurtleMark } from "@/components/identity/marks";
import { TurningLeaf } from "./turning-leaf";
import styles from "./intro.module.css";

const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
const numbers = new Intl.NumberFormat("pt-BR");

function DaysTogether({ start }: { start: number }) {
  const [days, setDays] = useState<number>();
  useEffect(() => {
    function update() {
      // Compara datas de calendário, independentemente do fuso do dispositivo.
      const today = Date.parse(calendar.format(new Date()));
      setDays(Math.max(0, Math.round((today - start) / 86400000)));
    }
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, [start]);

  return <span className={styles.days}>{days !== undefined && `${numbers.format(days)} dias juntos`}</span>;
}

export function Intro({ dateLabel, start }: { dateLabel: string; start: number }) {
  const reduced = useReducedMotion();
  const print = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // O primeiro quadro após o login pode levar mais tempo que a própria abertura.
    // Só solta a capa depois que o navegador desenhar o livro fechado.
    let disposed = false;
    let frame = 0;
    let timeout = 0;
    const resources = Promise.allSettled([document.fonts.ready, print.current?.decode()]);
    const limit = new Promise<void>(resolve => { timeout = window.setTimeout(resolve, 250); });
    Promise.race([resources, limit]).then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setReady(true));
      });
    });

    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <article data-chapter="intro" data-ready={ready} className={styles.book}>
    <div className={styles.cover} aria-hidden="true">
      <Star />
      <i className={styles.sheen} />
      <span>Nosso<br />Pequeno<br /><em>Universo</em></span>
      <TurtleMark />
    </div>
    <div className={styles.left}>
      <div className={styles.print}>
        <Image ref={print} src="/arte/estampa-botanica.webp" width={940} height={627}
          sizes="(max-width: 639px) 78vw, 405px" loading="eager"
          alt="Lírios brancos e rosas vermelhas em aquarela sobre papel envelhecido." />
      </div>
      <div className={styles.caption}>
        <TurtleMark /><span>Três anos de nós</span>
      </div>
    </div>
    <div className={styles.right}>
      <motion.div className={styles.sheet}
        initial={{ opacity: .75, y: 6 }}
        animate={ready ? { opacity: 1, y: 0 } : false}
        transition={reduced ? { duration: 0 } : { delay: .5, duration: .5, ease: [.2, .8, .2, 1] }}>
        <p className={styles.volume}>Introdução</p>
        <h1>Nosso Pequeno <em>Universo</em></h1>
        <svg className={styles.flourish} viewBox="0 0 178 28" aria-hidden="true">
          <path d="M1 21q43-9 76-6c6 .3 10 3 15 8-8-5-16-17-10-20 5-2 9 6 10 10 3-6 6-12 11-10 7 4-3 16-11 20 14-9 49-13 85-8" />
        </svg>
        <p className={styles.date}>{dateLabel}</p>
        <DaysTogether start={start} />
        <Link href="/album/prologo" className={styles.read}>Ler o prólogo <ArrowRight size={18} aria-hidden="true" /></Link>
      </motion.div>
      <TurningLeaf guard />
    </div>
  </article>;
}
