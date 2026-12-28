import Rahmen from "components/apps/Seite/Rahmen";
import { type ComponentProcessProps } from "components/system/Apps/RenderComponent";

const Tippspiel: FC<ComponentProcessProps> = ({ id }) => (
  <Rahmen adresse="/Program Files/TippBoy/index.html" id={id} />
);

export default Tippspiel;
