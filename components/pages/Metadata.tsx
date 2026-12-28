import Head from "next/head";
import { useCursor } from "components/pages/hooks/useCursor";
import desktopIcons from "public/.index/desktopIcons.json";
import { srcSetWithBasePath, withBasePath } from "utils/basePath";
import {
  FAVICON_BASE_PATH,
  HIGH_PRIORITY_ELEMENT,
  PACKAGE_DATA,
} from "utils/constants";
import {
  getExtension,
  getMimeType,
  imageSrcs,
  isDynamicIcon,
} from "utils/functions";

const { description } = PACKAGE_DATA;

// Im Tab steht immer nur der Name, egal welches Fenster im Laptop offen ist
const TAB_TITLE = "Kirill Gagay";
const SHARE_TITLE = "Kirill Gagay | Medienwissenschaft, HU Berlin";
const SITE_URL = "https://kirill-gagay.de/";
const SHARE_IMAGE = `${SITE_URL}screenshot.png`;
const SHARE_IMAGE_ALT =
  "Schreibtisch mit Laptop am Wasser, links die Humboldt-Universität, rechts S-Bahn und Fernsehturm";

// Gleiche @id wie auf /ueber-mich/, damit Suchmaschinen beides derselben Person zuordnen
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@id": `${SITE_URL}#website`,
      "@type": "WebSite",
      about: { "@id": `${SITE_URL}#person` },
      description,
      inLanguage: "de-DE",
      name: "Kirill Gagay",
      url: SITE_URL,
    },
    {
      "@id": `${SITE_URL}#person`,
      "@type": "Person",
      affiliation: {
        "@type": "CollegeOrUniversity",
        name: "Humboldt-Universität zu Berlin",
        url: "https://www.hu-berlin.de/",
      },
      homeLocation: { "@type": "City", name: "Berlin" },
      mainEntityOfPage: `${SITE_URL}ueber-mich/`,
      name: "Kirill Gagay",
      sameAs: ["https://github.com/bluejeans030"],
      url: SITE_URL,
    },
  ],
};

const PreloadIcons: FC = () => (
  <>
    {desktopIcons.map((icon) => {
      const isSubIcon = icon.includes("/16x16/");
      const dynamicIcon = !isSubIcon && isDynamicIcon(icon);
      const extension = getExtension(icon);

      return (
        <link
          key={icon}
          as="image"
          href={dynamicIcon || isSubIcon ? undefined : withBasePath(icon)}
          imageSrcSet={
            dynamicIcon
              ? srcSetWithBasePath(imageSrcs(icon, 48, extension))
              : isSubIcon
                ? srcSetWithBasePath(
                    imageSrcs(icon.replace("16x16/", ""), 16, extension)
                  )
                : undefined
          }
          rel="preload"
          type={getMimeType(extension)}
          {...HIGH_PRIORITY_ELEMENT}
        />
      );
    })}
  </>
);

const Metadata: FC = () => (
  <Head>
    <title>{TAB_TITLE}</title>
    <link
      href={withBasePath(FAVICON_BASE_PATH)}
      rel="icon"
      sizes="16x16 32x32 48x48 64x64"
      type={getMimeType(FAVICON_BASE_PATH)}
    />
    <meta
      content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=5, interactive-widget=resizes-content"
      name="viewport"
    />
    <meta content={description} name="description" />
    <meta content="Kirill Gagay" name="author" />
    <meta content="index, follow, max-image-preview:large" name="robots" />
    <meta content="DE-BE" name="geo.region" />
    <meta content="Berlin" name="geo.placename" />
    <link href={SITE_URL} rel="canonical" />
    <meta content={SHARE_TITLE} property="og:title" />
    <meta content="website" property="og:type" />
    <meta content="de_DE" property="og:locale" />
    <meta content="Kirill Gagay" property="og:site_name" />
    <meta content={SITE_URL} property="og:url" />
    <meta content={SHARE_IMAGE} property="og:image" />
    <meta content="1200" property="og:image:width" />
    <meta content="630" property="og:image:height" />
    <meta content={SHARE_IMAGE_ALT} property="og:image:alt" />
    <meta content={description} property="og:description" />
    <meta content="summary_large_image" name="twitter:card" />
    <meta content={SHARE_TITLE} name="twitter:title" />
    <meta content={description} name="twitter:description" />
    <meta content={SHARE_IMAGE} name="twitter:image" />
    <script
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      type="application/ld+json"
    />
    <PreloadIcons />
    {useCursor()}
  </Head>
);

export default Metadata;
