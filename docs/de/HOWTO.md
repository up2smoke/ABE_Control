> 🇬🇧 [English](../HOWTO.md) | 🇩🇪 **Deutsch**

# HOWTO: ABE Control (WLED & VESC CAN Integration)

Dokumentation und Checkliste zur Überprüfung der Firmware-Umgebung `abe_control` mit WLED-Usermod-Bridge und VESC CAN-Bus-Kommunikation.

---

## 1. Übersicht & PlatformIO Environment

* **Target Environment:** `[env:abe_control]` (in [`platformio.ini`](../platformio.ini))
* **MCU:** ESP32-S3 Mini v1.0.0 (ESP32-S3FH4R2, 4 MB Flash, 2 MB PSRAM)
* **Build-Befehl:**
  ```powershell
  pio run -e abe_control
  ```
* **Upload & Monitor:**
  ```powershell
  pio run -e abe_control -t upload
  pio device monitor -b 115200
  ```

---

## 2. Pinout Checkliste

| GPIO | Funktion | Variable | Typ | Hardware / Beschreibung |
| :--- | :--- | :--- | :--- | :--- |
| **15** | Light IN | `pinInLights` | Eingang (Taster/Schalter) | Lichttaster / Schalter |
| **17** | Turn L IN | `pinInTurnL` | Eingang (Pull-Up) | Blinker Links Taster |
| **16** | Turn R IN | `pinInTurnR` | Eingang (Pull-Up) | Blinker Rechts Taster |
| **18** | Brake IN | `pinInBrake` | Eingang (Pull-Up) | Bremshebelkontakt (aktiv-low) |
| **47** | WS2812B | `pinLedStat` | Ausgang (NeoPixel) | Onboard RGB-Status-LED |
| **5** | Light OUT | `pinOutLights` | Ausgang (LEDC PWM) | Hauptscheinwerfer |
| **6** | Brakelight OUT | `pinOutBrake` | Ausgang (LEDC PWM) | Bremslicht mit Fade-Out |
| **7** | Turn L OUT | `pinOutTurnL` | Ausgang (LEDC PWM) | Blinker Links (Parabel-PWM) |
| **8** | Turn R OUT | `pinOutTurnR` | Ausgang (LEDC PWM) | Blinker Rechts (Parabel-PWM) |
| **4** | CAN RX | `canRxPin` | TWAI RX | SN65HVD230DR Transceiver |
| **37** | CAN TX | `canTxPin` | TWAI TX | SN65HVD230DR Transceiver |
| **14** | `LED_SW` (PCB-MOSFET) | *(in FW ungenutzt)* | Hardware | Auf PCB verbaut (IRLML6344), in aktueller S3-Firmware nicht aktiv geschaltet |
| **1** | WLED_RX | `WLED_RX_PIN` (UART1 RX) | Serial RX | Serielle RX-Datenleitung von WLED (57600 Baud) |
| **2** | WLED_TX | `WLED_TX_PIN` (UART1 TX) | Serial TX | Serielle TX-Datenleitung zu WLED (57600 Baud) |

---

## 3. CAN-Bus Protokoll mit VESC (LispBM)

Die CAN-Initialisierung läuft immer (auch bei deaktiviertem BMS `DEFAULT_BMS_ENABLED=0` mit 500 kBit/s Extended Frames).

### A) Eingehend (VESC → ESP32)

1. **Licht-Status (CAN EID `0x0A0001`):**
   * **Payload:** 1 Byte (`0` = Aus, `1` = An)
   * **Auslöser:** Betätigung des Display-Lichttasters im VESC Lisp-Skript (`Vsett_lisp_M0D.lisp`).
   * **Reaktion:** ESP32 setzt `g_dispLightCanOn` (für WLED `Additional_Lights`) und – falls `displayControlsLights = true` – startet Soft-Fade für Fahrlicht (`pinOutLights`, GPIO 5).
   * **Test:** Display-Licht einschalten $\rightarrow$ Scheinwerfer blendet auf (wenn `Display_Light` aktiv), Serielle Ausgabe (bei `Debug_BMS`): `[CAN RX] VESC Light status received: 1`.

2. **AmbiLight-Status (CAN EID `0x0A0002`):**
   * **Payload:** 1 Byte (`0` = Aus, `1` = An)
   * **Auslöser:** P01-Einstellung am Display (Byte 9, Bit 5).
   * **Reaktion:** ESP32 setzt `g_ambiLightOn` (`g_ambiLightValid = true`) und leitet den Status an WLED (`Display_P01` / `Additional_Lights`) weiter (GPIO 14 ist auf dem PCB verbaut, wird in der Firmware aber nicht geschaltet).
   * **Test:** P01 am Display umschalten $\rightarrow$ Serielle Ausgabe (bei `Debug_BMS`): `[CAN RX] VESC AmbiLight status received: 1`.

3. **Speed-Telemetrie (CAN EID `0x0A0005`):**
   * **Payload:** 3 Byte (`[0..1]` `uint16` BE `km/h × 10`, `[2]` Gang `0..3` \| S-Mode `<< 4`)
   * **Auslöser:** Zyklischer `writer`-Loop in `Vsett_lisp_M0D.lisp` (`send_speed_can = 1`).
   * **Reaktion:** ESP32 speichert `g_vescSpeedKmh10` / `g_vescSpeedValid` und streamt die Daten als Binärpaket Typ `0x02` an WLED (`SpeedRamp-FX`).

---

### B) Ausgehend (ESP32 → VESC)

3. **Blinker-Status (CAN EID `0x0A0003`):**
   * **Payload:** 1 Byte
     * `0` = Blinker Aus
     * `1` = Blinker Links aktiv
     * `2` = Blinker Rechts aktiv
     * `3` = Warnblinker aktiv (beide)
   * **Intervall:** Sofort bei jeder Statusänderung + 500 ms zyklischer Heartbeat (solange Blinker aktiv).
   * **Reaktion im VESC:** Das Lisp-Skript liest EID `0x0A0003` und setzt im Display-UART-Paket (Byte 13) die Blink-Pfeile (`◄`, `►`).
   * **Test:** Blinker Links / Rechts / Warnblinker am Lenker drücken $\rightarrow$ Pfeile im Display blinken synchron mit den Leuchten.

4. **Display-Light Sync (CAN EID `0x0A0004`):**
   * **Payload:** 1 Byte (`0` = Aus, `1` = An)
   * **Auslöser:** Jede lokale Licht-Änderung am Taster/Schalter (GPIO 15), **unabhängig** davon ob `Display_Light` (`displayControlsLights`) aktiviert ist.
   * **Intervall:** Sofort bei Änderung + 3 Wiederholungen nach `250 ms`, `+500 ms` und `+1500 ms` (bzw. alle `100 ms` falls CAN beim Boot noch nicht bereit ist).
   * **Reaktion im VESC:** Synchronisiert das Display-Lichtsymbol zurück zum VESC (`can-event-handler`, Byte 3 Bit 1).

---

## 4. Funktionsprüfung (Schritt-für-Schritt Testplan)

1. [ ] **Flashen:** Firmware mit `pio run -e abe_control -t upload` auf den ESP32-S3 flashen (oder per Serial OTA via WLED `/update_s3`, ~2 min).
2. [ ] **Boot-Test:** Status-LED (GPIO 47) blitzt 2x weiß auf.
3. [ ] **WLED Usermod / NVS:** In WLED unter `Config -> Usermods -> ABE_Control` Konfiguration prüfen und speichern.
4. [ ] **Blinker-Test:**
   * Taster Links (GPIO 17) drücken $\rightarrow$ Blinker Links (GPIO 7) blinkt $\rightarrow$ VESC empfängt CAN `0x0A0003` Wert `1` $\rightarrow$ Display zeigt `◄`.
   * Taster Rechts (GPIO 16) drücken $\rightarrow$ Blinker Rechts (GPIO 8) blinkt $\rightarrow$ VESC empfängt CAN `0x0A0003` Wert `2` $\rightarrow$ Display zeigt `►`.
   * Warnblinker (Langer Druck) $\rightarrow$ Beide Ausgänge blinken $\rightarrow$ CAN Wert `3` $\rightarrow$ Display zeigt `◄` & `►`.
5. [ ] **Bremslicht-Test:**
   * Bremshebel ziehen (GPIO 18 auf GND) $\rightarrow$ Bremslicht (GPIO 6) 100% PWM $\rightarrow$ Loslassen $\rightarrow$ sanftes Ausblenden.
6. [ ] **Licht & AmbiLight Test (CAN RX/TX):**
   * Licht am Display einschalten $\rightarrow$ CAN `0x0A0001` kommt an $\rightarrow$ GPIO 5 blendet auf (sofern `Display_Light` aktiv).
   * Licht am Schalter/Taster (GPIO 15) einschalten $\rightarrow$ ESP32 sendet CAN `0x0A0004` (`1`) $\rightarrow$ Licht-Icon im Display leuchtet auf.
   * P01 am Display einschalten $\rightarrow$ CAN `0x0A0002` kommt an $\rightarrow$ `g_ambiLightOn` wechselt auf `1` (und steuert `Additional_Lights`, sofern `Display_P01` aktiv).

---

## 5. WLED Usermod Integration

* **Hardware-Verbindung:** GPIO 1 (RX) und GPIO 2 (TX) dienen als serielle Vollduplex-Verbindung (`57600 Baud`) zum WLED-Controller (GPIO 14 ist als WLED-MOSFET fest auf dem PCB verbaut, wird in der aktuellen Firmware aber nicht mehr geschaltet).
* **Integration & Protokoll:** Siehe ``wled usermod/WLED_Usermod_Integration.md`` und [`docs/ABE_Control_Wiki.md`](ABE_Control_Wiki.md).
