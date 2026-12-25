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

### Od vprašanja do naročila

Začni s pregledom prodaje iz zgornje tabele. Nato nadaljuj v istem pogovoru.

> Pokaži samo zračnice, pri katerih je prodaja v zadnjih 30 dneh presegla trenutno zalogo. Koliko kosov bi morali dokupiti, da bi zaloga zadoščala za še en tak mesec?

> Pripravi CSV za dobavitelja s šifro, nazivom in predlagano količino. Naročila ne oddaj.

To je preprost predlog na podlagi prodaje v PrestaShopu. Pred naročilom preveri še odprta naročila pri dobavitelju in morebitno prodajo zunaj spletne trgovine.

### Predogled spremembe cene

Če imaš omogočeno pisanje, v spodnjem primeru uporabi ime svoje trgovine in šifro svojega izdelka.

> V maloprodaji pripravi predogled spremembe cene izdelka ZR-700 na 7,20 € brez DDV. Pokaži staro in novo ceno ter povej, ali sprememba vpliva tudi na veleprodajo. Za zdaj ne shrani ničesar.

## Kako deluje povezava

Codex prebere navodila v `SKILL.md` in zažene lokalni strežnik MCP. Ta uporablja vgrajeni vmesnik PrestaShop Webservice. Na strežnik trgovine ni treba namestiti dodatnega modula.

```mermaid
flowchart TD
    subgraph Local["Na tvojem računalniku"]
        Skill["SKILL.md · navodila"] -.-> Client["Codex"]
        Client <-->|"MCP · JSON-RPC prek stdio"| Server["server.mjs · Node.js"]
        Config["config.json · naslov, ključ, način"] --> Server
        Server --> Read["Branje · GET"]
        Server --> Preview["Predogled spremembe"]
        Preview -->|"Potrditev in preverjanje"| Write["Zapis · PATCH, PUT, POST ali DELETE"]
    end
    Read <-->|"HTTPS"| API["PrestaShop Webservice · /api/"]
    Write -->|"HTTPS in XML"| API
    API -->|"id_shop = 1"| ShopA["Maloprodaja"]
    API -->|"id_shop = 2"| ShopB["Veleprodaja"]
```

Diagram prikazuje dve trgovini v eni namestitvi. Številki `id_shop` sta primera. Nekateri podatki, kot sta šifra izdelka in EAN, so skupni obema trgovinama. Pri ločenih namestitvah ima vsaka svoj naslov API in ključ. Povezovalnik deluje tudi z eno samo trgovino.

Pri spremembi Codex najprej pokliče `prestashop_preview_changes`. Predogled še ničesar ne zapiše v trgovino. Ob klicu `prestashop_apply_changes` povezovalnik preveri potrditev in pred posodobitvijo znova prebere zapis. Če se je vrednost vmes spremenila, zahtevaj nov predogled.

Preizkušeno na PrestaShopu 1.7.8.11, 8.2.9 in 9.2.2.

## Dostop in zasebnost

- **Ključ** je shranjen kot navadno besedilo v `%USERPROFILE%\.prestashop-connector\config.json`. Ne pošiljaj ga v pogovor. Podatki, ki jih Codex pridobi iz trgovine, se lahko pošljejo v obdelavo OpenAI.
- **Samo branje** zagotoviš tako, da ključu v PrestaShopu dodeliš samo GET. Če pozneje omogočiš pisanje, preveri trgovino in predogled spremembe. Ob polnem dostopu brez potrjevanja lahko Codex spremembo izvede brez dodatnega okna za potrditev.
- **Dostop prekineš** tako, da v PrestaShopu onemogočiš ključ. Za odstranitev povezovalnika v PowerShellu v mapi projekta zaženi `.\install.cmd --uninstall`. Nastavitve, zgodovina in izvozi ostanejo na računalniku.
