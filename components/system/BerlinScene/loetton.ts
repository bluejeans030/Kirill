// Zischen und Pling, beides selbst erzeugt. Keine Audiodatei, kein Download.
export type Loetton = {
  entsorge: () => void;
  pling: () => void;
  schalte: (an: boolean) => void;
  zisch: (an: boolean) => void;
};

const egal = (): void => {
  // Dann eben ohne Ton
};

export const baueLoetton = (): Loetton => {
  let an = true;
  let ctx: AudioContext | undefined;
  let zischen: GainNode | undefined;
  let schlaf = 0;

  // Läuft der Kontext weiter, zeigt Safari dauerhaft den Lautsprecher an und
  // der Akku zahlt mit. Also kurz nach dem letzten Ton schlafen legen.
  const legeSchlafen = (): void => {
    window.clearTimeout(schlaf);
    schlaf = window.setTimeout(() => ctx?.suspend().catch(egal), 900);
  };

  // Erst beim ersten Tippen, vorher lässt der Browser eh keinen Ton raus
  const hole = (): AudioContext | undefined => {
    window.clearTimeout(schlaf);
    if (ctx) {
      if (ctx.state !== "running") ctx.resume().catch(egal);

      return ctx;
    }
    if (typeof AudioContext === "undefined") return undefined;

    ctx = new AudioContext();

    const rauschen = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const daten = rauschen.getChannelData(0);

    for (let i = 0; i < daten.length; i += 1) daten[i] = Math.random() * 2 - 1;

    const quelle = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();

    zischen = ctx.createGain();
    zischen.gain.value = 0;
    quelle.buffer = rauschen;
    quelle.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = 5200;
    filter.Q.value = 0.8;
    quelle.connect(filter).connect(zischen).connect(ctx.destination);
    quelle.start();

    return ctx;
  };

  const zisch = (laut: boolean): void => {
    if (laut && !an) return;
    const c = laut ? hole() : ctx;

    if (!c || !zischen) return;
    zischen.gain.setTargetAtTime(laut ? 0.05 : 0, c.currentTime, 0.06);
    if (!laut) legeSchlafen();
  };

  return {
    entsorge: () => {
      window.clearTimeout(schlaf);
      ctx?.close().catch(egal);
      ctx = undefined;
    },
    pling: () => {
      const c = an ? hole() : undefined;

      if (!c) return;
      [880, 1320].forEach((hertz, i) => {
        const start = c.currentTime + i * 0.09;
        const ton = c.createOscillator();
        const laut = c.createGain();

        ton.type = "triangle";
        ton.frequency.value = hertz;
        laut.gain.setValueAtTime(0.09, start);
        laut.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
        ton.connect(laut).connect(c.destination);
        ton.start(start);
        ton.stop(start + 0.36);
      });
      legeSchlafen();
    },
    schalte: (neu) => {
      an = neu;
      if (!neu) zisch(false);
    },
    zisch,
  };
};
