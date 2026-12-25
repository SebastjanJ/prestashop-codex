# PrestaShop za Codex

Vprašaj svojo trgovino v slovenščini. Codex lahko poišče izdelek, preveri zalogo po velikostih, primerja dve trgovini ali pripravi tabelo za naročilo pri dobavitelju.

> Katere zračnice so na zalogi v obeh trgovinah? Če si delita zalogo, jo upoštevaj samo enkrat.

> Katere izdelke smo v zadnjih 30 dneh prodali vsaj desetkrat, zdaj pa imamo na zalogi manj kot tri kose?

**[Prenesi za Windows](https://github.com/SebastjanJ/prestashop-codex/archive/refs/heads/main.zip)** · [Kako deluje](#kako-deluje)

## Začni tukaj

1. Na računalniku potrebuješ [Codex](https://developers.openai.com/codex/app/) in [Node.js LTS](https://nodejs.org/).
2. Razširi preneseno datoteko ZIP. V mapi odpri **NAVODILA.html**. Tam je seznam dovoljenj za ključ v PrestaShopu.
3. V PrestaShopu ustvari ključ samo z dovoljenji **GET**. Za pregled prodaje potrebuješ še dostop do naročil, njihovih postavk in stanj.
4. Dvoklikni **install.cmd**, vnesi naslov trgovine in ključ ter izberi **samo branje**. Ključ vnesi samo v namestitveni program.
5. Znova zaženi Codex in vprašaj **»Katere trgovine vidiš in do katerih podatkov imaš dostop?«**

## Kako deluje

```mermaid
flowchart TD
    A["Tvoje vprašanje"] --> B["Codex"]
    B <-->|"Orodja MCP"| C["Povezovalnik na tvojem računalniku"]
    C <-->|"PrestaShop API"| D["Trgovina na drobno"]
    C <-->|"PrestaShop API"| E["Veleprodaja"]
```

Dovolj je ena trgovina. Če jih imaš več, pri spremembah povej, za katero gre. Nekatera polja so v skupnem PrestaShopu skupna vsem trgovinam.

**Zasebnost.** Ključ je v uporabniški mapi v datoteki `.prestashop-connector/config.json` v navadnem besedilu. Ne lepi ga v pogovor. Podatki, ki jih Codex prejme iz trgovine, se lahko pošljejo v obdelavo OpenAI. Začni s katalogom in zalogo. Dostop do naročil omogoči le, če imaš za to dovoljenje.

**Spremembe.** Ključ s pravicami GET omogoča samo branje. Če pozneje omogočiš pisanje, najprej preveri predogled in trgovino. Ob polnem dostopu brez potrjevanja lahko Codex spremembo izvede brez dodatnega okna za potrditev.

**Izklop.** V PrestaShopu onemogoči ključ. Za odstranitev povezovalnika v ukazni vrstici v razširjeni mapi zaženi `install.cmd --uninstall`. Nastavitve, zgodovina in izvozi ostanejo na računalniku.
