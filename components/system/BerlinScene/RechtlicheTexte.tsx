export type RechtlichesSeite = "datenschutz" | "impressum";

export const RECHTLICHES_TITEL: Record<RechtlichesSeite, string> = {
  datenschutz: "Datenschutzerklärung",
  impressum: "Impressum",
};

const Anschrift: FC = () => (
  <>
    Kirill Gagay
    <br />
    Kolonnenstr. 2
    <br />
    10827 Berlin
  </>
);

const MAIL = "kirillberlin1991@gmail.com";

const Mail: FC = () => <a href={`mailto:${MAIL}`}>{MAIL}</a>;

const Extern: FC<{ href: string; text: string }> = ({ href, text }) => (
  <a href={href} rel="noopener noreferrer" target="_blank">
    {text}
  </a>
);

const Impressum: FC = () => (
  <>
    <h2>Impressum</h2>
    <h3>Angaben nach § 5 DDG und § 18 Abs. 1 MStV</h3>
    <p>
      <Anschrift />
    </p>
    <h3>Kontakt</h3>
    <p>
      E-Mail: <Mail />
    </p>
    <h3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
    <p>Kirill Gagay, Anschrift wie oben</p>
    <h3>Worum es hier geht</h3>
    <p>
      Das ist meine persönliche Seite. Ich zeige, was ich so mache. Verkauft
      wird hier nichts.
    </p>
    <h3>Bilder, Texte, Code</h3>
    <p>
      Texte und Fotos sind von mir, wenn nichts anderes dransteht. Bitte frag
      kurz, bevor du was davon übernimmst. Das Plakat zu „HU am I? zwei“ hat
      Antonela Bender gestaltet. Logos gehören denen, die sie führen.
    </p>
    <p>
      {`Der Desktop im Laptop baut auf `}
      <Extern href="https://github.com/DustinBrett/daedalOS" text="daedalOS" />
      {` von Dustin Brett auf (MIT-Lizenz). Die Pixelschrift ist eine verkleinerte Fassung von Press Start 2P (SIL Open Font License 1.1).`}
    </p>
    <h3>Links</h3>
    <p>
      Für fremde Seiten sind deren Betreiber verantwortlich. Beim Verlinken war
      für mich nichts Rechtswidriges zu sehen. Fällt dir was auf, schreib mir,
      dann fliegt der Link raus.
    </p>
  </>
);

const Datenschutz: FC = () => (
  <>
    <h2>Datenschutzerklärung</h2>
    <p>
      Kurz gesagt: kein Tracking, keine Werbung, keine Analyse, keine Cookies
      von mir. Ganz ohne Daten geht es aber nicht, deshalb hier genau, was
      passiert.
    </p>
    <h3>1. Verantwortlicher</h3>
    <p>
      <Anschrift />
      <br />
      E-Mail: <Mail />
    </p>
    <h3>2. Hosting bei GitHub Pages</h3>
    <p>
      Die Seite liegt bei GitHub Pages, einem Dienst der GitHub, Inc., 88 Colin
      P. Kelly Jr. Street, San Francisco, CA 94107, USA. Für Europa ist auch die
      GitHub B.V., Prins Bernhardplein 200, 1097 JB Amsterdam, Niederlande,
      zuständig.
    </p>
    <p>
      Rufst du die Seite auf, landet deine IP-Adresse in den Server-Logs von
      GitHub. GitHub speichert sie nach eigenen Angaben aus Sicherheitsgründen.
      Dazu können technische Angaben kommen, zum Beispiel Zeitpunkt, abgerufene
      Datei, Browser und Betriebssystem. An diese Logs komme ich nicht ran, und
      wie lange sie bleiben, legt GitHub fest.
    </p>
    <p>
      Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Mein berechtigtes
      Interesse: Die Seite soll sicher und zuverlässig laufen. Ohne deine
      IP-Adresse kann kein Server dir etwas ausliefern.
    </p>
    <p>
      {`Dabei gehen Daten in die USA. GitHub ist nach eigenen Angaben unter dem EU-U.S. Data Privacy Framework zertifiziert, dafür gibt es einen Angemessenheitsbeschluss der EU-Kommission (Art. 45 DSGVO). Mehr steht in der `}
      <Extern
        href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement"
        text="Datenschutzerklärung von GitHub"
      />
      .
    </p>
    <h3>3. Was in deinem Browser gespeichert wird</h3>
    <p>
      Der Desktop merkt sich lokal in deinem Browser (localStorage und
      IndexedDB), was du eingestellt hast: Fenster, Icons, Hintergrund und
      Dateien, die du selbst anlegst. Das Tippspiel merkt sich deinen Rekord und
      ob der Ton an ist. Diese Daten bleiben auf deinem Gerät, ich bekomme sie
      nicht.
    </p>
    <p>
      Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG, weil der Desktop und das
      Spiel sonst nicht so funktionieren, wie du sie aufrufst. Löschen kannst du
      alles jederzeit in den Einstellungen deines Browsers unter Websitedaten.
    </p>
    <h3>4. Keine Schriften, Analysen oder CDNs von außen</h3>
    <p>
      Schriften, 3D-Szene, Bilder und Skripte, die beim Aufruf geladen werden,
      liegen alle mit auf dieser Seite. Google Fonts, Google Analytics oder
      fremde CDNs sind nicht eingebunden.
    </p>
    <h3>5. Programme auf dem Desktop, die ins Netz gehen</h3>
    <p>
      Im Startmenü liegen Programme aus daedalOS, die sich mit fremden Servern
      verbinden, sobald du sie benutzt. Dazu gehören der Browser (startet mit
      Google), Messenger, IRC und Terminal, außerdem Videos von YouTube und
      einige Hintergrundbilder. Dann erfährt der jeweilige Anbieter deine
      IP-Adresse, auch außerhalb der EU, und es gelten seine Regeln. Startest du
      sie nicht, wird auch nichts übertragen. Rechtsgrundlage ist Art. 6 Abs. 1
      lit. f DSGVO: Du rufst die Funktion selbst auf, ich stelle sie dir bereit.
    </p>
    <h3>6. Wenn du mir schreibst</h3>
    <p>
      Dann habe ich deine E-Mail-Adresse und das, was du schreibst, und nutze
      beides nur, um dir zu antworten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f
      DSGVO, geht es um einen Vertrag, lit. b. Ist die Sache erledigt, lösche
      ich die Mail, außer ich muss sie von Gesetzes wegen aufheben.
    </p>
    <p>
      Mein Postfach läuft bei Gmail (Google Ireland Limited, Gordon House,
      Barrow Street, Dublin 4, Irland). Dabei können Daten auch bei Google LLC
      in den USA landen.
    </p>
    <h3>7. Fotos</h3>
    <p>
      Auf einigen Bildern sind Menschen zu sehen, vor allem Straßenszenen.
      Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO, mein Interesse ist, meine
      Fotografie zu zeigen. Du erkennst dich und willst das nicht? Schreib mir
      kurz, dann nehme ich das Bild runter.
    </p>
    <h3>8. Deine Rechte</h3>
    <p>
      Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16),
      Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18) und
      Datenübertragbarkeit (Art. 20). Hast du in etwas eingewilligt, kannst du
      das jederzeit für die Zukunft widerrufen (Art. 7 Abs. 3). Eine Mail an{" "}
      <Mail /> reicht.
    </p>
    <p>
      <strong>
        Widerspruchsrecht (Art. 21 DSGVO): Verarbeite ich Daten auf Grundlage
        von Art. 6 Abs. 1 lit. f DSGVO, kannst du dem aus Gründen, die sich aus
        deiner besonderen Situation ergeben, jederzeit widersprechen.
      </strong>
    </p>
    <p>
      {`Beschweren kannst du dich bei jeder Datenschutzbehörde (Art. 77 DSGVO). In Berlin ist das die Berliner Beauftragte für Datenschutz und Informationsfreiheit, Alt-Moabit 59–61, 10555 Berlin, `}
      <Extern
        href="https://www.datenschutz-berlin.de"
        text="datenschutz-berlin.de"
      />
      .
    </p>
    <h3>9. Der Rest</h3>
    <p>
      Du musst mir keine Daten geben. Automatisierte Entscheidungen oder
      Profiling (Art. 22 DSGVO) gibt es hier nicht.
    </p>
    <p>Stand: Dezember 2026</p>
  </>
);

const RechtlicheTexte: FC<{ seite: RechtlichesSeite }> = ({ seite }) =>
  seite === "impressum" ? <Impressum /> : <Datenschutz />;

export default RechtlicheTexte;
