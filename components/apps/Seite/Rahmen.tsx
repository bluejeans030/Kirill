import { useEffect, useRef, useState } from "react";
import StyledLoading from "components/system/Apps/StyledLoading";
import { useProcess, useProcessesActions } from "contexts/process";
import { withBasePath } from "utils/basePath";
import { IFRAME_CONFIG } from "utils/constants";

type RahmenProps = {
  adresse: string;
  id: string;
};

// Eine eigene HTML-Seite im Fenster, ohne Adresszeile und Browser-Kram
const Rahmen: FC<RahmenProps> = ({ adresse, id }) => {
  const { linkElement, title: setTitle } = useProcessesActions();
  const { title } = useProcess(id);
  const [geladen, setGeladen] = useState(false);
  const iframe = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (geladen && iframe.current) {
      linkElement(id, "peekElement", iframe.current);
    }
  }, [geladen, id, linkElement]);

  return (
    <>
      {!geladen && <StyledLoading />}
      <iframe
        ref={iframe}
        aria-busy={!geladen || undefined}
        height="100%"
        onLoad={() => {
          const seitentitel = iframe.current?.contentDocument?.title;

          if (seitentitel) setTitle(id, seitentitel);
          setGeladen(true);
        }}
        src={withBasePath(encodeURI(adresse))}
        style={{ border: 0, display: "block" }}
        title={title}
        width="100%"
        {...IFRAME_CONFIG}
      />
    </>
  );
};

export default Rahmen;
