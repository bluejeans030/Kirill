import { useCallback, useEffect, useRef, useState } from "react";
import { type BlickName } from "components/system/BerlinScene/blicke";
import { type LoetStand } from "components/system/BerlinScene/loeten";
import Rechtliches from "components/system/BerlinScene/Rechtliches";
import { type RechtlichesSeite } from "components/system/BerlinScene/RechtlicheTexte";
import {
  StyledBuehne,
  StyledFuss,
  StyledHinweis,
  StyledHitze,
  StyledKnopf,
  StyledLoeten,
  StyledOberflaeche,
  StyledVorlesetext,
} from "components/system/BerlinScene/StyledBerlinScene";
import {
  type Griff,
  type starteSzene as StarteSzene,
  type Zeit,
} from "components/system/BerlinScene/szene";
import { withBasePath } from "utils/basePath";

type BerlinSceneProps = {
  isInsideLaptop: boolean;
  onEnterLaptop: () => void;
  onExitLaptop: () => void;
};

type Lage = "ausfall" | "bereit" | "laedt";

// So oft bauen wir nach einem GPU-Aussetzer neu auf, danach gibt's nur noch den Desktop
const MAX_NEUSTARTS = 2;

// Three.js kommt erst, wenn die Seite steht
const ladeSzene = async (): Promise<{ starteSzene: typeof StarteSzene }> =>
  import("components/system/BerlinScene/szene");

const egal = (): void => {
  // Klappt das Umschalten nicht, bleibt es halt, wie es ist
};

const LEERER_STAND: LoetStand = { fertig: 0, gesamt: 4, text: "" };

const BerlinScene: FC<BerlinSceneProps> = ({
  isInsideLaptop,
  onEnterLaptop,
  onExitLaptop,
}) => {
  const buehne = useRef<HTMLDivElement>(null);
  const hitze = useRef<HTMLDivElement>(null);
  const griff = useRef<Griff>(undefined);
  const neustarts = useRef(0);
  const wartetAufNeustart = useRef(false);
  const imLaptop = useRef(isInsideLaptop);
  const zeitRef = useRef<Zeit>("Tag");

  const [lauf, setLauf] = useState(0);
  const [lage, setLage] = useState<Lage>("laedt");
  const [anteil, setAnteil] = useState(0);
  const [blick, setBlick] = useState<BlickName>("platz");
  const [ton, setTon] = useState(true);
  const [stand, setStand] = useState(LEERER_STAND);
  const [recht, setRecht] = useState<RechtlichesSeite>();

  const schau = useCallback((wohin: BlickName, fertig?: () => void) => {
    setBlick(wohin);
    griff.current?.geheZu(wohin, fertig);
  }, []);

  // Geht auch, wenn die Szene noch lädt oder gar nicht kommt
  const oeffneLaptop = useCallback(() => {
    if (griff.current) schau("laptop", onEnterLaptop);
    else onEnterLaptop();
  }, [onEnterLaptop, schau]);

  const wechselZeit = useCallback(() => {
    const neu = zeitRef.current === "Tag" ? "Nacht" : "Tag";

    zeitRef.current = neu;
    griff.current?.setzeZeit(neu).catch(egal);
  }, []);

  const starteNeu = useCallback(() => {
    wartetAufNeustart.current = false;
    setLage("laedt");
    setAnteil(0);
    setBlick("platz");
    setLauf((nr) => nr + 1);
  }, []);

  useEffect(() => {
    let weg = false;
    let meiner: Griff | undefined;

    const falleZurueck = (): void => {
      if (weg) return;
      meiner?.entsorge();
      meiner = undefined;
      griff.current = undefined;
      setLage("ausfall");
      onEnterLaptop();
    };

    const starte = async (): Promise<void> => {
      if (typeof WebGL2RenderingContext === "undefined") {
        throw new TypeError("kein WebGL 2");
      }

      const { starteSzene } = await ladeSzene();

      if (weg || !buehne.current) return;

      meiner = starteSzene(buehne.current, {
        onAusfall: falleZurueck,
        onBereit: () => {
          griff.current = meiner;
          meiner?.pausiere(imLaptop.current);
          setLage("bereit");
          if (zeitRef.current === "Nacht") {
            meiner?.setzeZeit("Nacht").catch(egal);
          }
        },
        onFortschritt: setAnteil,
        onHitze: (wert) =>
          hitze.current?.style.setProperty("--hitze", wert.toFixed(3)),
        onLampe: wechselZeit,
        onLaptop: oeffneLaptop,
        onLoeten: () => schau("loeten"),
        onLoetstand: setStand,
        onVerloren: () => {
          if (weg) return;
          griff.current = undefined;
          neustarts.current += 1;
          if (neustarts.current > MAX_NEUSTARTS) falleZurueck();
          else if (imLaptop.current) wartetAufNeustart.current = true;
          else starteNeu();
        },
      });
    };

    starte().catch(falleZurueck);

    return () => {
      weg = true;
      griff.current = undefined;
      meiner?.entsorge();
    };
    // "lauf" steht nur drin, damit ein Neustart den ganzen Aufbau wiederholt
    // eslint-disable-next-line react/exhaustive-effect-dependencies
  }, [lauf, oeffneLaptop, onEnterLaptop, schau, starteNeu, wechselZeit]);

  // Laptop offen: 3D steht still. Laptop zu: zurück auf den Stuhl.
  useEffect(() => {
    imLaptop.current = isInsideLaptop;

    let warte = 0;

    if (isInsideLaptop) {
      warte = window.setTimeout(() => griff.current?.pausiere(true), 450);
    } else {
      griff.current?.pausiere(false);
      griff.current?.geheZu("platz");
      // Oberfläche und Kamera sollen denselben Blick zeigen
      // eslint-disable-next-line react/set-state-in-effect
      setBlick("platz");
      if (wartetAufNeustart.current) starteNeu();
    }

    return () => window.clearTimeout(warte);
  }, [isInsideLaptop, starteNeu]);

  useEffect(() => {
    const taste = (ev: KeyboardEvent): void => {
      if (ev.key !== "Escape") return;
      if (recht) setRecht(undefined);
      else if (isInsideLaptop) onExitLaptop();
      else if (blick === "loeten") schau("platz");
    };

    window.addEventListener("keydown", taste);

    return () => window.removeEventListener("keydown", taste);
  }, [blick, isInsideLaptop, onExitLaptop, recht, schau]);

  // Von „Über mich“ geht es mit /#impressum direkt zum richtigen Text
  useEffect(() => {
    const seite = window.location.hash.slice(1);

    if (seite === "datenschutz" || seite === "impressum") {
      // Beim Bauen gibt es noch keine Adresse, deshalb erst hier
      // eslint-disable-next-line react/set-state-in-effect
      setRecht(seite);
    }
  }, []);

  const bereit = lage === "bereit";
  const alleFertig = stand.fertig === stand.gesamt;

  return (
    <>
      {/* Für alle, die das 3D-Bild nicht sehen */}
      <StyledVorlesetext>
        <h1>Kirill Gagay</h1>
        <p>
          Persönliche Webseite von Kirill Gagay aus Berlin. Medienwissenschaft
          (M.A.) und Kulturwissenschaft (B.A.) an der Humboldt-Universität zu
          Berlin, dazu Projekte aus Web, 3D, Elektronik und Film. Die Startseite
          ist eine 3D-Szene mit einem Schreibtisch am Wasser, der Laptop darauf
          öffnet die Projekte.
        </p>
      </StyledVorlesetext>

      <StyledBuehne
        ref={buehne}
        $bild={withBasePath("/models/berlin_vorschau.webp")}
        aria-label="3D-Ansicht: Schreibtisch am Wasser in Berlin"
        inert={isInsideLaptop}
        onClick={lage === "ausfall" ? onEnterLaptop : undefined}
        role="img"
      />

      <StyledOberflaeche hidden={isInsideLaptop} inert={isInsideLaptop}>
        {blick === "loeten" && bereit ? (
          <StyledLoeten>
            <div>
              <StyledKnopf onClick={() => schau("platz")} type="button">
                ← Zurück zum Platz
              </StyledKnopf>
              <StyledKnopf
                aria-pressed={ton}
                onClick={() => {
                  griff.current?.schalteTon(!ton);
                  setTon(!ton);
                }}
                type="button"
              >
                {ton ? "Ton an" : "Ton aus"}
              </StyledKnopf>
            </div>
            <section>
              <p aria-live="polite">
                {`${stand.text} (${stand.fertig}/${stand.gesamt})`}
              </p>
              {alleFertig ? (
                <StyledKnopf
                  onClick={() => griff.current?.neueRunde()}
                  type="button"
                >
                  Neue Runde
                </StyledKnopf>
              ) : (
                <StyledHitze ref={hitze} aria-hidden="true">
                  <span />
                </StyledHitze>
              )}
            </section>
          </StyledLoeten>
        ) : (
          <>
            {lage === "laedt" && (
              <StyledHinweis role="status">
                {`Berlin wird aufgebaut … ${Math.round(anteil * 100)} %`}
              </StyledHinweis>
            )}
            {lage === "ausfall" && (
              <>
                <StyledHinweis role="status">
                  3D läuft auf diesem Gerät gerade nicht. Der Desktop geht
                  trotzdem, einfach auf das Bild tippen.
                </StyledHinweis>
                <StyledKnopf
                  onClick={() => {
                    neustarts.current = 0;
                    starteNeu();
                  }}
                  type="button"
                >
                  3D neu laden
                </StyledKnopf>
              </>
            )}
          </>
        )}
      </StyledOberflaeche>

      {/* Steht immer unten links, auch bei offenem Laptop */}
      <StyledFuss>
        <a href={withBasePath("/ueber-mich/")}>Über mich</a>
        <button onClick={() => setRecht("impressum")} type="button">
          Impressum
        </button>
        <button onClick={() => setRecht("datenschutz")} type="button">
          Datenschutz
        </button>
      </StyledFuss>

      {recht && <Rechtliches onZu={() => setRecht(undefined)} seite={recht} />}
    </>
  );
};

export default BerlinScene;
