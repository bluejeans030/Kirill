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

const { author, description } = PACKAGE_DATA;

// Im Tab steht immer nur der Name, egal welches Fenster im Laptop offen ist
const TAB_TITLE = "Kirill Gagay";
const SITE_TITLE = "Kirill Gagay — Berlin | Interaktives 3D-Portfolio";
const SITE_URL = "https://kirill-gagay.de/";
const SITE_KEYWORDS =
  "Kirill Gagay, Berlin, Portfolio, Humboldt-Universität zu Berlin, Krumme Lanke, Fernsehturm, S-Bahn Berlin, Dreamer3000, Seoul, Webentwicklung, 3D Portfolio, daedalOS";

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      address: {
        "@type": "PostalAddress",
        addressCountry: "DE",
        addressLocality: "Berlin",
      },
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "Humboldt-Universität zu Berlin",
      },
      email: "mailto:kirillberlin1991@gmail.com",
      name: "Kirill Gagay",
      sameAs: ["https://github.com/bluejeans030"],
      url: SITE_URL,
    },
    {
      "@type": "WebSite",
      author: {
        "@type": "Person",
        name: "Kirill Gagay",
      },
      description,
      inLanguage: "de-DE",
      name: "Kirill Gagay — Berlin",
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
    <meta content={SITE_KEYWORDS} name="keywords" />
    <meta content="Kirill Gagay" name="author" />
    <meta content="index, follow" name="robots" />
    <meta content="DE-BE" name="geo.region" />
    <meta content="Berlin" name="geo.placename" />
    <link href={SITE_URL} rel="canonical" />
    <meta content={SITE_TITLE} property="og:title" />
    <meta content="website" property="og:type" />
    <meta content="de_DE" property="og:locale" />
    <meta content="Kirill Gagay — Berlin" property="og:site_name" />
    <meta content={SITE_URL} property="og:url" />
    <meta content={`${author.url}/screenshot.png`} property="og:image" />
    <meta content={description} property="og:description" />
    <meta content="summary_large_image" name="twitter:card" />
    <meta content={SITE_TITLE} name="twitter:title" />
    <meta content={description} name="twitter:description" />
    <meta content={`${author.url}/screenshot.png`} name="twitter:image" />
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
