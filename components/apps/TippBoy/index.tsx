import { useEffect, useRef, useState } from "react";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import StyledLoading from "components/system/Apps/StyledLoading";
import { useProcess, useProcessesActions } from "contexts/process";
import { IFRAME_CONFIG } from "utils/constants";

const TippBoy: FC<ComponentProcessProps> = ({ id }) => {
  const { linkElement } = useProcessesActions();
  const { libs: [gameSrc = "/Program Files/TippBoy/index.html"] = [], title } =
    useProcess(id);
  const [loaded, setLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (loaded && iframeRef.current) {
      linkElement(id, "peekElement", iframeRef.current);
    }
  }, [id, linkElement, loaded]);

  return (
    <div style={{ background: "#141824", height: "100%", width: "100%" }}>
      {!loaded && <StyledLoading />}
      <iframe
        ref={iframeRef}
        aria-busy={!loaded || undefined}
        height="100%"
        onLoad={() => setLoaded(true)}
        src={gameSrc}
        style={{ border: 0, display: "block" }}
        title={title || "TippBoy Color 90s"}
        width="100%"
        {...IFRAME_CONFIG}
      />
    </div>
  );
};

export default TippBoy;
