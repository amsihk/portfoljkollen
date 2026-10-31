# Kravspecifikation – Portföljkollen

Detta dokument beskriver målet med Portföljkollen och vilka funktioner och egenskaper som ska finnas i den första versionen (MVP).

## 1. Målgrupp och syfte

Portföljkollen är ett analysverktyg för privata investerare. Syftet är att hjälpa användare att förstå riskerna i sina aktieportföljer genom att analysera exempelvis riskspridning, aktiernas samband och portföljens historiska utveckling.

## 2. Funktionella krav

### 2.1 Användarhantering

- **FR-01:** En användare ska kunna registrera ett konto med en unik e-postadress och ett lösenord.
- **FR-02:** En användare ska kunna logga in och logga ut från sitt konto.
- **FR-03:** En användare ska endast kunna se och ändra sina egna portföljer och innehav.

### 2.2 Portföljhantering

- **FR-04:** En användare ska kunna skapa flera portföljer med egna namn.
- **FR-05:** En användare ska kunna lägga till aktier genom att ange aktiens ticker, handelsplats, antal aktier och genomsnittligt inköpspris (GAV).
- **FR-06:** Systemet ska förhindra att samma aktie läggs till flera gånger i samma portfölj.
- **FR-07:** En användare ska kunna ändra och ta bort sina aktieinnehav.

### 2.3 Marknadsdata

- **FR-08:** Systemet ska kunna hämta historiska aktiekurser från en extern datakälla.
- **FR-09:** Hämtade aktiekurser ska sparas i databasen för att undvika onödiga upprepade hämtningar från den externa datakällan.

### 2.4 Riskanalys

- **FR-10:** Systemet ska beräkna portföljens volatilitet baserat på historiska aktiekurser.
- **FR-11:** Systemet ska visa hur starkt eller svagt sambandet är mellan portföljens olika aktier genom en korrelationsmatris.
- **FR-12:** Systemet ska beräkna portföljens diversifieringsgrad för att visa hur riskspridningen påverkar den totala risken.
- **FR-13:** Systemet ska kunna beräkna portföljens beta i förhållande till ett relevant marknadsindex, exempelvis OMXS30.

## 3. Icke-funktionella krav

### 3.1 Databas och datakvalitet

- **NFR-01:** Databasen ska använda lämplig decimalprecision för att lagra aktiepriser, antal aktier och andra finansiella värden.
- **NFR-02:** Databasen ska säkerställa att relationerna mellan användare, portföljer och aktieinnehav är korrekta.

### 3.2 Säkerhet

- **NFR-03:** Användarnas lösenord ska lagras på ett säkert sätt genom hashning. Lösenord i klartext får inte sparas.
- **NFR-04:** Systemet ska kontrollera att användare endast kan komma åt och ändra information som tillhör deras egna konton.

### 3.3 Prestanda och utvecklingsmiljö

- **NFR-05:** Databasen ska kunna startas lokalt med Docker Compose för att göra utvecklingsmiljön enkel att sätta upp.
- **NFR-06:** Systemet ska kunna hantera historiska kursdata och utföra riskberäkningar utan onödigt lång svarstid.

## 4. Användarberättelser

- **US-01:** Som investerare vill jag kunna lägga in mina aktieinnehav så att jag får en samlad bild av min portfölj.
- **US-02:** Som användare vill jag kunna se en korrelationsmatris så att jag kan förstå hur mina aktier påverkar varandra.
- **US-03:** Som användare vill jag kunna analysera min portföljs risk så att jag får en bättre förståelse för hur diversifierad den är.
- **US-04:** Som användare vill jag veta att mina portföljuppgifter är privata så att ingen annan kan se eller ändra mina innehav.