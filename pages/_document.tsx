import NextDocument, {
  type DocumentContext,
  type DocumentInitialProps,
  Head,
  Html,
  Main,
  NextScript,
} from "next/document";
import { ServerStyleSheet } from "styled-components";

const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

// Setzt /Kirill vor alles, was der Desktop selbst lädt. Die Liste steht ohne führenden
// Schrägstrich da: BrowserFS fragt so an, und patchBasePath.js lässt sie dann in Ruhe.
const SUBPATH_SHIM = BASE_PATH
  ? `(function(){var B=${JSON.stringify(BASE_PATH)};var P=["Users/","System/","Program Files/",".index/","models/","favicon.ico","session.json"];function r(u){if(typeof u!=="string")return u;try{var s=u.indexOf("http")===0?new URL(u):null;if(s&&s.origin!==location.origin)return u;var p=s?s.pathname:u;if(p.indexOf(B+"/")===0)return u;p=(p.charAt(0)==="/"?p.slice(1):p).replace(/%20/g," ");for(var i=0;i<P.length;i++){if(p.indexOf(P[i])===0){var q=(s?s.pathname:u).replace(/^\\/?/,"/");return s?s.origin+B+q+s.search+s.hash:B+q;}}}catch(e){}return u;}var oF=window.fetch;if(oF){window.fetch=function(i,n){if(typeof i==="string"){return oF.call(this,r(i),n);}return oF.call(this,i,n);};}var oO=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){var a=Array.prototype.slice.call(arguments);if(typeof u==="string")a[1]=r(u);return oO.apply(this,a);};})();`
  : "";

const withStyledComponents = async (
  ctx: DocumentContext
): Promise<DocumentInitialProps> => {
  const { renderPage } = ctx;
  const sheet = new ServerStyleSheet();

  try {
    ctx.renderPage = () =>
      renderPage({
        enhanceApp: (App) => (props) => sheet.collectStyles(<App {...props} />),
      });

    const { styles, ...initialProps } = await NextDocument.getInitialProps(ctx);

    return {
      ...initialProps,
      styles: [styles, sheet.getStyleElement()],
    };
  } finally {
    sheet.seal();
  }
};

// eslint-disable-next-line react/prefer-function-component
class Document extends NextDocument {
  public static override async getInitialProps(
    ctx: DocumentContext
  ): Promise<DocumentInitialProps> {
    return withStyledComponents(ctx);
  }

  public override render(): React.JSX.Element {
    return (
      <Html lang="de">
        <Head>
          {SUBPATH_SHIM && (
            <script
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: SUBPATH_SHIM }}
            />
          )}
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default Document;
