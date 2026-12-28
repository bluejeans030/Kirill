import { useState } from "react";
import Rahmen from "components/apps/Seite/Rahmen";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";
import { useProcess } from "contexts/process";

const Seite: FC<ComponentProcessProps> = ({ id }) => {
  const { url: start = "" } = useProcess(id);
  // Beim Schließen ist die Adresse schon weg, während das Fenster noch ausblendet
  // eslint-disable-next-line react/hook-use-state
  const [url] = useState(start);

  // eslint-disable-next-line unicorn/no-null
  return url ? <Rahmen adresse={`${url}/index.html`} id={id} /> : null;
};

export default Seite;
