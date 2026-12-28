export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const withBasePath = (assetPath: string): string => {
  // Nur eigene Pfade ab der Wurzel, blob:, data: und fremde Adressen bleiben
  if (!assetPath.startsWith("/") || assetPath.startsWith("//")) {
    return assetPath;
  }
  if (BASE_PATH && assetPath.startsWith(`${BASE_PATH}/`)) return assetPath;
  return `${BASE_PATH}${assetPath}`;
};

export const srcSetWithBasePath = (srcSet: string): string =>
  srcSet.split(", ").map(withBasePath).join(", ");

export const withoutBasePath = (pathname: string): string =>
  BASE_PATH && pathname.startsWith(`${BASE_PATH}/`)
    ? pathname.slice(BASE_PATH.length)
    : pathname;
