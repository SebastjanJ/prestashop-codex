# PrestaShop za Codex

**Kaj bi vprašal svojo trgovino?** V slovenščini preveri zalogo, primerjaj maloprodajo in veleprodajo ali pripravi seznam izdelkov za naslednje naročilo.

> Katere zračnice smo v zadnjih 30 dneh prodali vsaj desetkrat, zdaj pa imamo na zalogi manj kot tri kose?

## Prvi zagon v Windows

Na računalniku odpri [Codex](https://developers.openai.com/codex/app/) in v nov pogovor prilepi spodnje besedilo. **Ključ za PrestaShop vpiši samo v namestitveni program.**

```text
Pomagaj mi pripraviti povezavo s PrestaShopom. Odgovarjaj v slovenščini.
Prenesi https://github.com/SebastjanJ/prestashop-codex v novo lokalno mapo.
Preveri, ali imam Node.js 18 ali novejši. Če ga nimam, mi pomagaj namestiti različico LTS.
Odpri NAVODILA.html v brskalniku in pokaži mapo z datoteko install.cmd.
Namestitev bom zagnal sam. Ne sprašuj me po ključu in ne odpiraj datoteke s ključi.
```

1. V PrestaShopu po navodilih ustvari ključ samo za branje (**GET**). Za začetek zadoščata katalog in zaloga.
2. Dvoklikni **install.cmd**, vnesi naslov trgovine in ključ ter izberi **1 – samo brati**.
3. Zapri in znova odpri Codex. V novem pogovoru vprašaj **»Katere trgovine vidiš in katere podatke lahko bereš?«**

<details>
<summary>Ročna namestitev z Gitom</summary>

Potrebuješ [Git](https://git-scm.com/downloads/win), [Node.js LTS](https://nodejs.org/) in Codex. V PowerShellu zaženi naslednje ukaze.

```powershell
git clone https://github.com/SebastjanJ/prestashop-codex.git
cd prestashop-codex
Start-Process .\NAVODILA.html
```

Sledi navodilom v brskalniku. Namestitveni program je v mapi `prestashop-codex`.

</details>

## Poskusi v svoji trgovini

| Kaj te zanima | Vprašaj Codex |
| --- | --- |
| Zaloga | Katere zračnice imajo na zalogi samo še en ali dva kosa? Dodaj šifro in velikost. |
| Dve trgovini | Kateri izdelki so aktivni samo v eni trgovini? Razvrsti jih po znamki. |
| Prodaja¹ | Za vsako zračnico primerjaj število prodanih kosov v zadnjih 30 dneh s trenutno zalogo. Izpusti preklicana naročila. Skupno zalogo štej samo enkrat. |

¹ Za prodajo omogoči GET še za `orders`, `order_details` in `order_states`, če imaš dovoljenje za obdelavo podatkov o naročilih.

<details>
<summary>Kako deluje povezava?</summary>

```mermaid
flowchart TD
    A["Tvoje vprašanje"] --> B["Codex"]
    B <-->|"Orodja MCP"| C["Povezovalnik na tvojem računalniku"]
    C <-->|"PrestaShop API"| D["Trgovina na drobno"]
    C <-->|"PrestaShop API"| E["Veleprodaja"]
```

Povezovalnik deluje na tvojem računalniku in uporablja spletno storitev PrestaShop. Deluje z eno ali več trgovinami. Preizkušen je bil na PrestaShopu 1.7.8.11, 8.2.9 in 9.2.2.

</details>

## Dostop in zasebnost

- **Ključ** je shranjen kot navadno besedilo v `%USERPROFILE%\.prestashop-connector\config.json`. Ne pošiljaj ga v pogovor. Podatki, ki jih Codex pridobi iz trgovine, se lahko pošljejo v obdelavo OpenAI.
- **Samo branje** zagotoviš tako, da ključu v PrestaShopu dodeliš samo GET. Če pozneje omogočiš pisanje, preveri trgovino in predogled spremembe. Ob polnem dostopu brez potrjevanja lahko Codex spremembo izvede brez dodatnega okna za potrditev.
- **Dostop prekineš** tako, da v PrestaShopu onemogočiš ključ. Za odstranitev povezovalnika v PowerShellu v mapi projekta zaženi `.\install.cmd --uninstall`. Nastavitve, zgodovina in izvozi ostanejo na računalniku.
