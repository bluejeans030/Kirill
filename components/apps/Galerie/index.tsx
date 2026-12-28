import { basename, extname, join } from "path";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import StyledGalerie from "components/apps/Galerie/StyledGalerie";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import { useFileSystemActions } from "contexts/fileSystem";
import { useProcess, useProcessesActions } from "contexts/process";
import { withBasePath } from "utils/basePath";
import {
  ICON_CACHE,
  ICON_CACHE_EXTENSION,
  IMAGE_FILE_EXTENSIONS,
} from "utils/constants";
import { getExtension, haltEvent } from "utils/functions";

const ZU = -1;

const adresse = (pfad: string): string => withBasePath(encodeURI(pfad));

// Nur für Screenreader, zu sehen ist kein Text. Die Nummer vorn sortiert nur.
const beschreibung = (datei: string): string =>
  basename(datei, extname(datei)).replace(/^\d+\s+/, "");

const Galerie: FC<ComponentProcessProps> = ({ id }) => {
  const { open, title } = useProcessesActions();
  const { componentWindow, url: start = "" } = useProcess(id);
  // Beim Schließen ist die Adresse schon weg, während das Fenster noch ausblendet
  // eslint-disable-next-line react/hook-use-state
  const [url] = useState(start);
  const { readdir } = useFileSystemActions();
  const [bilder, setBilder] = useState<string[]>([]);
  const [offen, setOffen] = useState(ZU);
  const band = useRef<HTMLDivElement>(null);
  const raster = useRef<HTMLUListElement>(null);
  const gross = offen !== ZU;
  const name = basename(url);

  const springe = (nr: number, sanft = true): void => {
    const { current } = band;

    current?.scrollTo({
      behavior: sanft ? "smooth" : "instant",
      left: nr * current.clientWidth,
    });
  };
  const schliesse = (): void => {
    const letztes = offen;

    setOffen(ZU);
    raster.current?.querySelectorAll("button")[letztes]?.focus();
  };

  useEffect(() => {
    let weg = false;

    if (url) {
      title(id, name);
      readdir(url).then((dateien) => {
        if (weg) return;
        setBilder(
          dateien
            .filter((datei) => IMAGE_FILE_EXTENSIONS.has(getExtension(datei)))
            .sort((a, b) => a.localeCompare(b, "de", { numeric: true }))
        );
      });
    }

    return () => {
      weg = true;
    };
  }, [id, name, readdir, title, url]);

  // Beim Aufmachen sofort aufs richtige Bild, ab dann führt das Band
  const zeigeGross = useEffectEvent((): void => {
    springe(offen, false);
    band.current?.focus({ preventScroll: true });
  });

  useLayoutEffect(() => {
    if (gross) zeigeGross();
  }, [gross]);

  useEffect(() => {
    const taste = (ev: KeyboardEvent): void => {
      if (!gross) return;
      if (ev.key === "Escape") schliesse();
      else if (ev.key === "ArrowRight") springe(offen + 1);
      else if (ev.key === "ArrowLeft") springe(offen - 1);
      else return;
      // Sonst klappt Esc gleich noch den ganzen Laptop zu
      haltEvent(ev);
    };

    componentWindow?.addEventListener("keydown", taste, { capture: true });

    return () =>
      componentWindow?.removeEventListener("keydown", taste, { capture: true });
  }, [componentWindow, gross, offen, schliesse, springe]);

  return (
    <StyledGalerie>
      <div inert={gross}>
        <header>
          <h1>{name}</h1>
          <span>{`${bilder.length} Bilder`}</span>
          <button onClick={() => open("FileExplorer", { url })} type="button">
            Als Ordner öffnen
          </button>
        </header>
        <ul ref={raster}>
          {bilder.map((datei, nr) => (
            <li key={datei}>
              <button
                aria-label={`${beschreibung(datei)} groß anzeigen`}
                onClick={() => setOffen(nr)}
                type="button"
              >
                <img
                  alt=""
                  decoding="async"
                  loading="lazy"
                  onError={({ currentTarget: bild }) => {
                    const original = adresse(join(url, datei));

                    // Kein Vorschaubild da, dann halt das große
                    if (!bild.src.endsWith(original)) {
                      bild.setAttribute("src", original);
                    }
                  }}
                  src={adresse(
                    join(ICON_CACHE, url, `${datei}${ICON_CACHE_EXTENSION}`)
                  )}
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {gross && (
        <section aria-label={`${name}, Großansicht`} role="dialog">
          <div
            ref={band}
            onScroll={({ currentTarget: { clientWidth, scrollLeft } }) => {
              if (clientWidth === 0) return;

              const nr = Math.round(scrollLeft / clientWidth);

              if (nr !== offen && bilder[nr]) setOffen(nr);
            }}
            tabIndex={-1}
          >
            {bilder.map((datei, nr) => (
              <figure key={datei}>
                {/* Nur das Bild und seine Nachbarn laden */}
                {Math.abs(nr - offen) <= 1 && (
                  <img
                    alt={beschreibung(datei)}
                    decoding="async"
                    draggable={false}
                    src={adresse(join(url, datei))}
                  />
                )}
              </figure>
            ))}
          </div>
          <button
            aria-label="Voriges Bild"
            disabled={offen === 0}
            onClick={() => springe(offen - 1)}
            type="button"
          >
            ‹
          </button>
          <button
            aria-label="Nächstes Bild"
            disabled={offen === bilder.length - 1}
            onClick={() => springe(offen + 1)}
            type="button"
          >
            ›
          </button>
          <button aria-label="Schließen" onClick={schliesse} type="button">
            ×
          </button>
        </section>
      )}
    </StyledGalerie>
  );
};

export default Galerie;
