> 🇬🇧 [English](../BMS_Bridge_wiki.md) | 🇩🇪 **Deutsch**

# BMS Bridge – Wiki

> **Modul:** `lib/bms_bridge` (+ `src/vesc_can.cpp` / `lib/vesc_can.h` / `lib/bms_data.h`)
> **Dateien:** `bms_bridge.cpp`, `bms_bridge.h`, `bms_interface.h`, `bms_jbd.h`/`.cpp`, `bms_ant.h`/`.cpp`, `bms_jk.h`/`.cpp`, `bms_daly.h`/`.cpp`

---

## 1. Übersicht

Die "BMS Bridge" ist ein in die `abe_control`-Firmware (`src/abe_control.cpp`) integriertes Softwaremodul. Es verbindet den ESP32-S3 per Bluetooth Low Energy (BLE) mit dem Batterie-Management-System (BMS) des Scooters und liest Live-Daten (Spannung, Strom, SoC, Temperaturen, FET-Status) aus.
Diese Daten werden an den VESC-Controller gesendet, um dynamische Leistungsbegrenzungen (Derating) bei vollem oder leerem Akku zu ermöglichen.

## 2. Unterstützte BMS

Die Architektur ist objektorientiert und modular (`IBmsDriver` Interface). Aktuell unterstützte Protokolle:

| BMS Typ | Status | Besonderheiten |
|---------|--------|----------------|
| **JBD (Xiaoxiang)** | Stable | Nutzt standardmäßige JBD UART-über-BLE Commands. Proxy-Advertising wird unterstützt. |
| **ANT** | Stable | Unterstützt ANT-spezifische Datagramme. |
| **JK** | Alpha (Frozen) | Eingefroren in Alpha-Status, komplexe AES-Logik noch nicht finalisiert. |
| **Daly** | Dev | Noch in aktiver Entwicklung. |

## 3. Architektur & Ablauf

1. **Konfiguration:**
   Der Nutzer konfiguriert den BMS-Typ, die MAC-Adresse und den Ziel-CAN-Bus (VESC ID) im **WLED-Webinterface** unter `Config -> Usermods -> ABE_Control` (`S3_BMS_CAN`). Der WLED-Usermod überträgt die Einstellungen seriell per `setConfig` an den ESP32-S3.
   
2. **BLE Central (Scanner):**
   Die Bridge (`bms_bridge.cpp`) scannt kontinuierlich im Hintergrund. Sobald das konfigurierte BMS (via MAC) gefunden wird, stellt sie eine Verbindung her.

3. **Datenabfrage (Polling):**
   Das BMS wird in Intervallen (Standard: 2000 ms) via `poll()` nach seinen Statusdaten gefragt. Sobald eine BLE-Notify Antwort kommt, dekodiert der spezifische Treiber (z. B. `bms_jbd.cpp`) die Rohdaten und speichert sie per `g_mutex` geschützt in `g_bms`.

4. **CAN-Broadcast (VESC):**
   Der `canTask` sendet die ausgelesenen Daten alle **200 ms** (`CAN_SEND_INTERVAL_MS = 200`) als erweiterte VESC CAN-Pakete (`EID = (CMD << 8) | bmsCanId`) an den VESC:
   - **Fast (`200 ms`):** `HUM` (`44`), `SOC_SOH_TEMP_STAT` (`45`), `V_TOT` (`38`), `I` (`39`), `AH_WH` (`40`).
   - **Slow (`400 ms`, jeder 2. Zyklus):** `V_CELL` (`41`), `BAL` (`42`), `TEMPS` (`43`), `STATUS_1..5` (`64..68`).

5. **Proxy (BLE Peripheral):**
   Der ESP32 spannt parallel einen eigenen BLE Server (Proxy) auf und übernimmt den Namen, die Service-UUID und (sofern erforderlich) das Manufacturer Data des echten BMS. So kann sich die originale BMS-App (z. B. Xiaoxiang App) auf dem Smartphone mit dem ESP32 verbinden. Eingehende Writes und BLE-Notifications werden transparent zwischen App und BMS durchgereicht (`handleProxyWrite` / `forwardToProxy`), während das BMS gleichzeitig seine Telemetrie per CAN an den VESC liefert.

## 4. Konfiguration (WLED Usermod)

Die Steuerung des Moduls erfolgt in der **WLED-Weboberfläche** (`Config -> Usermods -> ABE_Control` → Bereich `S3_BMS_CAN`):
- **CAN:** AN / AUS (inkl. `CAN_RX` / `CAN_TX` GPIO)
- **BMS:** JBD, ANT, JK, Daly (keines angehakt = BMS Bridge deaktiviert)
- **MAC:** Bluetooth-MAC des echten BMS
- **CAN_ID:** Die ID des Motorcontrollers auf dem CAN-Bus (Standard: `10`)

## 5. FreeRTOS Tasks

Die BMS Bridge integriert sich schonend in das Gesamtsystem:
- `bleConnectTask` (`bms_conn`): Stellt bei Treffer im BLE-Scan die Verbindung ereignisgesteuert her.
- `pollTask` (`bms_poll`): Sendet zyklisch (2000 ms) Lese-Kommandos an das verbundene BMS.
- `canTask` (`bms_can`): Holt sich per `g_mutex` einen Snapshot von `g_bms` und sendet die VESC-BMS-Pakete alle 200 ms via TWAI-Treiber.
- `canRxTask` (`can_rx`): Empfängt Licht-/AmbiLight-Frames (`0x0A0001`, `0x0A0002`) und beantwortet VESC-Tool-Abfragen (`PING`, `COMM_FW_VERSION`, `COMM_BMS_GET_VALUES`).
- `printTask` (`bms_print`): Gibt alle 2000 ms detaillierte BMS- und Zellwerte aus, sobald `Debug_BMS` im WLED-Usermod (`S3_System`) aktiviert ist (sonst stumm ohne Neustart).
- `Proxy Callbacks`: Laufen asynchron im NimBLE Event-Loop.
