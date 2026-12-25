> 🇬🇧 [English](README.md) | 🇩🇪 **Deutsch**

# ABE_Control

Integrierte Licht-, Blinker-, Bremslicht-, VESC-CAN-, BMS-BLE-Bridge- und optionale WLED-Steuerung für E-Scooter auf Basis des **ESP32-S3 Mini v1.0.0** (`ESP32-S3FH4R2`) mit direkter Anbindung an **VESC (LispBM + CAN-Bus)**.

## ⚡ **[Zum Online-Flasher & USB-Konfigurator →](https://up2smoke.github.io/ABE_Control/installer/)**

> [!NOTE]
> Dieses Repository enthält die **kompilierten Firmware-Binaries, den Browser-Web-Installer & USB-Konfigurator sowie die vollständige Dokumentation / Wikis** (ohne Firmware-Quellcode).

---

## Systemarchitektur

```text
[Vsett / H11 Display] ◄── UART (1200 Baud) ──► [VESC Master (LispBM)]
                                                      ▲
                                                      │ CAN-Bus (500 kBit/s, TWAI)
                                                      ▼
[Lenker-Taster / -Schalter] ──► [ABE Control (ESP32-S3 Mini v1.0.0)] ──► [PWM Licht / Bremse / Blinker / DDM / EXT1+2]
                                              ▲               │
                                    BLE (JBD/ANT/JK/Daly)   UART1 (57600 Baud, optional)
                                              │               ▼
                                       [Smart BMS]   [WLED Controller (D1 Mini)] ──► [WS2812B Ambient-LEDs]
```

- **Beleuchtung & Eingänge (ESP32-S3):** Taster- und Schalter-Logik für Fahrlicht (inkl. Strobe), Bremslicht mit Fade-Out, Blinker L/R, Warnblinker, DDM (Dual Motor) sowie frei zuordenbare Digital-Ausgänge `EXT1` / `EXT2` (funktioniert auch komplett **standalone ohne WLED**).
- **VESC CAN-Bus (`500 kBit/s` Extended Frames):**
  - `0x0A0001` / `0x0A0002` / `0x0A0005` (VESC → S3): Display-Lichtstatus, `P01` (AmbiLight) und Geschwindigkeits-Telemetrie (`km/h × 10`).
  - `0x0A0003` / `0x0A0004` (S3 → VESC): Blinker-Pfeile (`◄` / `►`) und bidirektionaler Licht-Sync ans Display.
- **Integrierte BMS Bridge (BLE → CAN):** Liest Smart-BMS-Daten per BLE (JBD, ANT, JK, Daly) inkl. App-Proxy und sendet Telemetrie als VESC-CAN-Pakete (`CAN ID 10`).

---

## Web-Installer & USB-Konfigurator

Der Browser-**Web-Installer & USB-Konfigurator** ([`docs/installer/`](docs/installer/)) flasht die Firmware per **ESP Web Tools** auf den ESP32-S3 und ermöglicht Live-Konfiguration & Diagnose per **Web Serial API** (Chrome / Edge / Opera):

- **Online:** [https://up2smoke.github.io/ABE_Control/installer/](https://up2smoke.github.io/ABE_Control/installer/)
- **Lokal ausführen:**
  ```powershell
  python -m http.server 8080 -d docs
  ```
  Danach `http://localhost:8080/installer/` in Chrome / Edge / Opera öffnen.

---

## Hardware & Pinout (ESP32-S3 Mini v1.0.0)

| GPIO | Funktion | Richtung / Typ |
| :--- | :--- | :--- |
| `15` | Fahrlicht | Eingang (Taster / Schalter) |
| `16` | Blinker Rechts | Eingang (Taster / Schalter) |
| `17` | Blinker Links | Eingang (Taster / Schalter) |
| `18` | Bremse | Eingang (`INPUT_PULLUP`, aktiv-low) |
| `21` | DDM | Eingang (Dual Motor) |
| `5` | Fahrlicht | Ausgang (LEDC PWM) |
| `6` | Bremslicht | Ausgang (LEDC PWM) |
| `7` | Blinker Links | Ausgang (LEDC PWM) |
| `8` | Blinker Rechts | Ausgang (LEDC PWM) |
| `9` | DDM | Ausgang (Digital, folgt fest `DDM_IN`) |
| `12` / `13` | `EXT1` / `EXT2` | Ausgang (Custom-Output-Mapping) |
| `1` / `2` | `WLED_RX` / `WLED_TX` | UART1 (`57600 Baud`) zu WLED (optional) |
| `4` / `37` | `CAN_RX` / `CAN_TX` | TWAI CAN (`SN65HVD230DR`) |
| `47` | Status-LED | WS2812B (Onboard) |

Siehe auch [ABE_Bridge_Pinout.md](docs/de/ABE_Bridge_Pinout.md) und [esp32-s3_mini_pinout.jpg](docs/esp32-s3_mini_pinout.jpg).

---

## Dokumentation & Wikis

- **[ABE Control Wiki](docs/de/ABE_Control_Wiki.md)** *(EN: [English](docs/ABE_Control_Wiki.md))* — Systemarchitektur, Pinout, Input-Logik & FreeRTOS-Tasks
- **[HOWTO & Testplan](docs/de/HOWTO.md)** *(EN: [English](docs/HOWTO.md))* — Inbetriebnahme, CAN-Protokoll & Funktionsprüfung
- **[BMS Bridge Wiki](docs/de/BMS_Bridge_wiki.md)** *(EN: [English](docs/BMS_Bridge_wiki.md))* — BLE-zu-CAN-Gateway & App-Proxy
- **[Pinout-Übersicht](docs/de/ABE_Bridge_Pinout.md)** *(EN: [English](docs/ABE_Bridge_Pinout.md))* — Kurzreferenz der PCB-Belegung
- **[VESC CAN-BMS Spezifikation](docs/Vesc_can_bms_Wiki/00_architecture.md)** — Referenz des VESC-BMS-CAN-Protokolls (EN)
- **[VESC Lisp Technical Reference](https://github.com/up2smoke/h11_VsettLisp_M0D/blob/main/REFERENCE.md)** — Fahrprofile, `P12` Drive Mode, `P11` Progressive E-Bremse, `E06–E09`, Police Mode / S-Mode & CAN-Sync (EN)

---

## Begleit-Projekte

- **[up2smoke/h11_VsettLisp_M0D](https://github.com/up2smoke/h11_VsettLisp_M0D)** — VESC LispBM-Skript *(VESC Firmware v7 erforderlich)*
- **[up2smoke/h11_ABE_Display_Updater](https://github.com/up2smoke/h11_ABE_Display_Updater)** — Display Firmware Updater *(Hitway H10/H11 & Ausom DT2/DT2 Pro)*

---

## Sicherheitshinweis

Änderungen an Beleuchtung, Verkabelung, CAN-Telemetrie und VESC-Einstellungen bergen technische Risiken und können die Straßenzulassung (z. B. eKFV / ABE) beeinflussen. Prüfe Verkabelung, Spannungspegel und lokale Vorschriften vor der Fahrt. Nutzung auf eigene Gefahr.
