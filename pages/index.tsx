import { useCallback, useState } from "react";
import AppsLoader from "components/system/Apps/AppsLoader";
import BerlinScene from "components/system/BerlinScene";
import Desktop from "components/system/Desktop";
import Taskbar from "components/system/Taskbar";
import useGlobalErrorHandler from "hooks/useGlobalErrorHandler";
import useGlobalKeyboardShortcuts from "hooks/useGlobalKeyboardShortcuts";
import useIFrameFocuser from "hooks/useIFrameFocuser";
import useUrlLoader from "hooks/useUrlLoader";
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

  return (
    <>
      <BerlinScene
        isInsideLaptop={isInsideLaptop}
        onEnterLaptop={handleEnterLaptop}
        onExitLaptop={handleExitLaptop}
      />
      <Desktop>
        <Taskbar />
        <AppsLoader />
      </Desktop>
    </>
  );
};

export default Index;
