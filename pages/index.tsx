import { useCallback, useEffect, useState } from "react";
import AppsLoader from "components/system/Apps/AppsLoader";
import BerlinScene from "components/system/BerlinScene";
import {
  StyledKnopf,
  StyledLaptop,
  StyledRahmen,
} from "components/system/BerlinScene/StyledBerlinScene";
import Desktop from "components/system/Desktop";
import Taskbar from "components/system/Taskbar";
import useGlobalErrorHandler from "hooks/useGlobalErrorHandler";
import useGlobalKeyboardShortcuts from "hooks/useGlobalKeyboardShortcuts";
import useIFrameFocuser from "hooks/useIFrameFocuser";
import useUrlLoader from "hooks/useUrlLoader";
import { setzeDesktopSichtbar } from "utils/desktopSichtbar";
import { keepCanvasesReadable } from "utils/readableCanvas";

// Before any app creates a canvas context
if (typeof window !== "undefined") keepCanvasesReadable(window);

const Index: FC = () => {
  const [isInsideLaptop, setIsInsideLaptop] = useState(false);
  const handleEnterLaptop = useCallback(() => setIsInsideLaptop(true), []);
  const handleExitLaptop = useCallback(() => setIsInsideLaptop(false), []);

  useIFrameFocuser();
  useUrlLoader();
  useGlobalKeyboardShortcuts();
  useGlobalErrorHandler();

  // Das animierte Hintergrundbild rechnet nur, wenn man es auch sieht
  useEffect(() => setzeDesktopSichtbar(isInsideLaptop), [isInsideLaptop]);

  return (
    <>
      <BerlinScene
        isInsideLaptop={isInsideLaptop}
        onEnterLaptop={handleEnterLaptop}
        onExitLaptop={handleExitLaptop}
      />

      {/* Der echte daedalOS-Desktop im Laptop, auf dem Handy bildschirmfüllend */}
      <StyledLaptop
        $offen={isInsideLaptop}
        inert={!isInsideLaptop}
        onClick={handleExitLaptop}
      >
        <StyledRahmen
          $offen={isInsideLaptop}
          onClick={(ev) => ev.stopPropagation()}
        >
          <header>
            <StyledKnopf onClick={handleExitLaptop} type="button">
              ← Zurück zum Berliner Platz
            </StyledKnopf>
          </header>
          <section>
            <Desktop>
              <Taskbar />
              <AppsLoader />
            </Desktop>
          </section>
        </StyledRahmen>
      </StyledLaptop>
    </>
  );
};

export default Index;
