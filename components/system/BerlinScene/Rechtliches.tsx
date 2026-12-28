import RechtlicheTexte, {
  RECHTLICHES_TITEL,
  type RechtlichesSeite,
} from "components/system/BerlinScene/RechtlicheTexte";
import {
  StyledFenster,
  StyledSchleier,
} from "components/system/BerlinScene/StyledBerlinScene";

type RechtlichesProps = {
  onZu: () => void;
  seite: RechtlichesSeite;
};

const Rechtliches: FC<RechtlichesProps> = ({ onZu, seite }) => (
  <StyledSchleier onClick={onZu}>
    <StyledFenster
      aria-label={RECHTLICHES_TITEL[seite]}
      aria-modal="true"
      onClick={(ev) => ev.stopPropagation()}
      role="dialog"
    >
      <button aria-label="Schließen" onClick={onZu} type="button">
        ×
      </button>
      <RechtlicheTexte seite={seite} />
    </StyledFenster>
  </StyledSchleier>
);

export default Rechtliches;
