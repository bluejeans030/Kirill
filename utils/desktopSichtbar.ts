// Merkt sich, ob der Laptop offen ist. Das Hintergrundbild vom Desktop hört hier mit.
const EREIGNIS = "desktop-sichtbar";

let sichtbar = false;

export const setzeDesktopSichtbar = (neu: boolean): void => {
  if (sichtbar === neu) return;
  sichtbar = neu;
  window.dispatchEvent(new Event(EREIGNIS));
};

export const istDesktopSichtbar = (): boolean => sichtbar && !document.hidden;

export const beiDesktopWechsel = (hoerer: () => void): (() => void) => {
  window.addEventListener(EREIGNIS, hoerer);

  return () => window.removeEventListener(EREIGNIS, hoerer);
};
