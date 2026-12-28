import styled, { css } from "styled-components";

// Schmaler Streifen ganz unten für Impressum und Datenschutz
const FUSS_HOEHE = "calc(24px + env(safe-area-inset-bottom))";

const rechtlicheTypo = css`
  color: #1a202c;
  font-size: 15px;
  line-height: 1.6;
  overflow-wrap: break-word;

  h2 {
    font-size: 22px;
    line-height: 1.25;
    margin-bottom: 14px;
    padding-right: 48px;
  }

  h3 {
    font-size: 15px;
    margin: 18px 0 4px;
  }

  p {
    margin-bottom: 8px;
    max-width: 68ch;
  }

  a {
    color: #0b46b8;
    cursor: pointer;
  }

  h2,
  h3,
  p,
  a,
  strong {
    user-select: text;
  }
`;

const GLAS = `
  backdrop-filter: blur(10px);
  background-color: rgb(16 20 32 / 62%);
  border: 1px solid rgb(255 255 255 / 20%);
  color: #f8fafc;
`;

export const StyledBuehne = styled.div<{ $bild: string }>`
  background: #1b1a24 url("${({ $bild }) => $bild}") center / cover no-repeat;
  height: 100vh;
  height: 100dvh;
  inset: 0 0 auto;
  overflow: hidden;
  position: fixed;
  touch-action: none;
  z-index: 1;

  canvas {
    inset: 0;
    position: absolute;
  }
`;

// Alles, was über der Szene liegt. Klicks gehen durch, außer auf Knöpfe.
export const StyledOberflaeche = styled.div`
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100vh;
  height: 100dvh;
  inset: 0 0 auto;
  justify-content: flex-end;
  padding: 12px max(10px, env(safe-area-inset-right)) ${FUSS_HOEHE}
    max(10px, env(safe-area-inset-left));
  pointer-events: none;
  position: fixed;
  text-align: center;
  z-index: 50;

  &[hidden] {
    display: none;
  }

  > * {
    pointer-events: auto;
  }
`;

export const StyledKnopf = styled.button<{ $an?: boolean }>`
  ${GLAS}
  border-radius: 12px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  min-height: 44px;
  min-width: 44px;
  padding: 0 14px;
  touch-action: manipulation;
  white-space: nowrap;

  ${({ $an }) =>
    $an &&
    `
    background-color: rgb(248 250 252 / 92%);
    color: #131826;
  `}

  &:active {
    transform: scale(0.97);
  }

  &:focus-visible {
    outline: 2px solid #ffd27a;
    outline-offset: 2px;
  }
`;

export const StyledLeiste = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  justify-content: center;

  > div {
    display: flex;
    gap: 6px;
  }

  @media (width <= 560px) {
    align-self: stretch;

    > div {
      width: 100%;
    }

    ${StyledKnopf} {
      flex: 1 1 auto;
      font-size: 13px;
      padding: 0 7px;
    }
  }

  @media (height <= 480px) {
    flex-wrap: nowrap;
    gap: 6px;

    ${StyledKnopf} {
      font-size: 13px;
      padding: 0 9px;
    }
  }
`;

export const StyledFuss = styled.footer`
  bottom: env(safe-area-inset-bottom);
  display: flex;
  left: max(2px, env(safe-area-inset-left));
  position: fixed;
  z-index: 70;

  button {
    background: none;
    color: rgb(255 255 255 / 72%);
    cursor: pointer;
    font-size: 11px;
    height: 24px;
    padding: 0 8px;
    text-shadow: 0 1px 3px rgb(0 0 0 / 80%);

    &:hover {
      color: #fff;
    }

    &:focus-visible {
      outline: 2px solid #ffd27a;
      outline-offset: -2px;
    }
  }
`;

export const StyledHinweis = styled.p`
  ${GLAS}
  align-self: center;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.4;
  max-width: 440px;
  padding: 9px 14px;
`;

export const StyledLoeten = styled.div`
  align-items: flex-start;
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;

  > div {
    display: flex;
    gap: 8px;
    justify-content: space-between;
    pointer-events: auto;
    width: 100%;
  }

  > section {
    ${GLAS}
    align-self: center;
    border-radius: 14px;
    margin-bottom: 10px;
    max-width: 420px;
    padding: 12px 16px 14px;
    pointer-events: auto;
    width: 100%;

    p {
      font-size: 15px;
      line-height: 1.35;
    }

    ${StyledKnopf} {
      margin-top: 10px;
    }
  }

  @media (height <= 480px) {
    /* Querformat am Handy: zwischen die Knöpfe nach oben, unten sind die Lötpunkte */
    > section {
      left: 50%;
      margin: 0;
      max-width: min(400px, calc(100vw - 330px));
      padding: 7px 14px 9px;
      position: absolute;
      top: 12px;
      transform: translateX(-50%);

      p {
        font-size: 14px;
      }
    }
  }
`;

// Hitze-Anzeige: Balken wächst, der grüne Bereich ist das Fenster zum Loslassen
export const StyledHitze = styled.div`
  background: linear-gradient(
    90deg,
    rgb(255 255 255 / 16%) 50%,
    rgb(74 222 128 / 55%) 50% 95%,
    rgb(255 77 61 / 60%) 95%
  );
  border-radius: 5px;
  height: 10px;
  margin-top: 9px;
  overflow: hidden;

  span {
    background: #fff;
    display: block;
    height: 100%;
    opacity: 85%;
    transform: scaleX(var(--hitze, 0));
    transform-origin: left;
  }
`;

export const StyledSchleier = styled.div`
  align-items: center;
  background: rgb(10 14 24 / 62%);
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 16px;
  position: fixed;
  z-index: 200;
`;

export const StyledFenster = styled.div`
  ${rechtlicheTypo}
  background: rgb(252 250 248 / 97%);
  border-radius: 16px;
  box-shadow: 0 24px 64px rgb(0 0 0 / 45%);
  max-height: 82vh;
  max-height: 82dvh;
  max-width: 560px;
  overflow-y: auto;
  padding: 24px 26px;
  position: relative;
  touch-action: pan-y;
  width: 100%;

  > button {
    background: #e2e8f0;
    border-radius: 50%;
    color: #1a202c;
    cursor: pointer;
    font-size: 20px;
    height: 44px;
    position: absolute;
    right: 10px;
    top: 10px;
    width: 44px;
  }
`;

// Laptop-Rahmen um daedalOS: am großen Schirm mit Rand, auf dem Handy randlos
export const StyledLaptop = styled.div<{ $offen: boolean }>`
  align-items: center;
  display: flex;
  height: 100vh;
  height: 100dvh;
  inset: 0 0 auto;
  justify-content: center;
  opacity: ${({ $offen }) => ($offen ? "100%" : "0%")};
  padding: 20px;
  pointer-events: ${({ $offen }) => ($offen ? "auto" : "none")};
  position: fixed;
  transition:
    opacity 420ms ease,
    visibility 0s linear ${({ $offen }) => ($offen ? "0s" : "420ms")};
  visibility: ${({ $offen }) => ($offen ? "visible" : "hidden")};
  z-index: 60;

  > div > header {
    display: flex;
    padding-bottom: 6px;
  }

  > div > section {
    background: #0d1b34;
    border-radius: 8px;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    position: relative;
    width: 100%;
  }

  @media (width <= 820px), (height <= 520px) {
    background: #071022;
    padding: 0 0 ${FUSS_HOEHE};

    > div {
      border: 0;
      border-radius: 0;
      height: 100%;
      padding: 4px 0 0;
      width: 100%;
    }

    > div > header {
      padding: 0 6px 4px;
    }

    > div > section {
      border-radius: 0;
    }
  }
`;

export const StyledRahmen = styled.div<{ $offen: boolean }>`
  background: linear-gradient(145deg, #102447, #09152b 60%, #071022);
  border: 2px solid rgb(110 160 235 / 42%);
  border-radius: 16px;
  box-shadow: 0 28px 80px rgb(0 0 0 / 62%);
  display: flex;
  flex-direction: column;
  height: min(86vh, 780px);
  padding: 6px 10px 12px;
  transform: ${({ $offen }) => ($offen ? "none" : "scale(0.86)")};
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
  width: min(94vw, 1240px);
`;
