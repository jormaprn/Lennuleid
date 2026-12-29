# FlyTreasure ✈️

[Lennuotsing eesti ja inglise keeles](https://jormaprn.github.io/Lennuleid/) Tallinnast, Tartust ja Riiast väljuvatele lendudele.

- Vaata kuni 12 kuu pakkumisi ning filtreeri lennujaama, sihtkoha, kuupäeva ja lennufirma järgi.
- Võrdle ühe suuna ja edasi-tagasi lende ning hinnangulist pagasikulu.
- Salvesta lemmikud oma brauseris ja vali hele või tume teema.

Müüja kinnitab kohtade saadavuse, pagasitingimused ja lõpphinna. Kõik allikad ei võimalda automaatset hinnakontrolli. Näidishinnad aeguvad kolme päeva järel. Iga värskendus kontrollib etteantud allikaid ja jagab minuti jooksul päringute tulemusi külastajate vahel.

## Kohalik käivitamine

Vaja on Node.js 22.13+ ja npm-i. Rakendus kasutab Reacti, Vinexti ja Cloudflare D1 kohalikku andmebaasi. Käivita projekti juurkaustas järgmised käsud.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_yummy_edwin_jarvis.sql
npm run dev
```

Rakenda migratsioon uue andmebaasi puhul üks kord. Ava terminalis kuvatud kohalik aadress.

## Seadistamine

- Allikad on failis `app/sources.json` ja parserid failis `app/api/route.ts`. Allikatele viidatakse nende järjekorranumbri järgi.
- D1 sidumine kasutab nime `DB`. Avaldamiseks kasuta enda projekti ja andmebaasi.
- Täiendavate pakkumiste import on vaikimisi suletud. Soovi korral määra serveris oma salajane `EXTRA_KEY`. Ära lisa seda kliendikoodi ega hoidlasse.
- Algse lehe välised ajastatud otsingud ja isiklikud ChatGPT teavitused ei kandu kloonimisel üle.

## GitHub Pages

[Open FlyTreasure](https://jormaprn.github.io/Lennuleid/) and select EN for English. The destination map shows the lowest matching price by country. Remaining seats are shown only when the source provides a count for that fare.

Run `node scripts/pages.mjs` after installing the dependencies to regenerate the Pages bundle. The main branch serves index.html from its root. The live API runs separately. Forks must configure their own API origin and CORS policy. Map data licences are in public/map-licenses.txt.

