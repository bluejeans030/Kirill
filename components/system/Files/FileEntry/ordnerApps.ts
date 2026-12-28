import { DESKTOP_PATH } from "utils/constants";

// Diese Ordner gehen nicht im Explorer auf, sondern gleich als Galerie oder Webseite
const ORDNER_APPS: Record<string, string> = {
  [`${DESKTOP_PATH}/Berlin`]: "Galerie",
  [`${DESKTOP_PATH}/HU am I`]: "Seite",
  [`${DESKTOP_PATH}/Humboldt-Universität zu Berlin/Fachschaft Medienwissenschaft`]:
    "Seite",
  [`${DESKTOP_PATH}/Seoul`]: "Galerie",
};

export default ORDNER_APPS;
