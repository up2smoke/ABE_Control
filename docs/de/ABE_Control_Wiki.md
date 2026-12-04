> 🇬🇧 [English](../ABE_Control_Wiki.md) | 🇩🇪 **Deutsch**

# ABE Control – Wiki

> **Hardware:** ESP32-S3 Mini v1.0.0 (ESP32-S3FH4R2, 4 MB Flash, 2 MB PSRAM)
> **Framework:** Arduino + FreeRTOS (PlatformIO)
> **Datei:** ``src/abe_control.cpp`` + ``lib/abe_shared.h`` + ``lib/abe_config.h``
> **PlatformIO-Environment:** `abe_control`

---

## Inhaltsverzeichnis

1. [Systemübersicht](#1-systemübersicht)
2. [Hardware & Pins](#2-hardware--pins)
3. [User Settings](#3-user-settings)
4. [VESC CAN-Bus Protokoll](#4-vesc-can-bus-protokoll)
5. [FreeRTOS Architektur](#5-freertos-architektur)
6. [Shared State (lock-free)](#6-shared-state-lock-free)
7. [Input-Logik (abe_shared.h)](#7-input-logik)
8. [DDM (Dual Motor) Logik](#8-ddm-dual-motor-logik)
9. [Serial Monitor & Debug](#9-serial-monitor--debug)
10. [Integrierte BMS Bridge](#10-integrierte-bms-bridge)
11. [WLED Usermod Integration](#11-wled-usermod-integration)

---

## 1. Systemübersicht

Der ESP32-S3 kommuniziert **direkt über den VESC CAN-Bus** (TWAI / SN65HVD230DR Transceiver).
Das Vsett Display ist direkt mit dem VESC verbunden (kein Man-in-the-Middle UART-Bridge mehr nötig).
Die ABE Control liest Taster/Schalter-Eingänge, steuert die Beleuchtung per PWM/MOSFET und synchronisiert Licht- sowie Blinkerstatus nativ über CAN.

```
[Vsett / H11 Display] ←──────UART──────→ [VESC Motorcontroller]
                                                ▲
                                                │ CAN-Bus (500 kBit/s)
                                                ▼
                                    [ESP32-S3 Mini v1.0.0]
                                      (CAN RX=4, TX=37)
                                                │
                                        ┌───────┴───────┐
                                        │   input_task   │
                                        │  (abe_shared)  │
                                        │                │
                                 GPIO IN:           GPIO OUT:
                               Lights (15)        Fahrlicht (5)
                               Turn_R (16)        Bremslicht(6)
                               Turn_L (17)        Blinker_L (7)
                               Brake  (18)        Blinker_R (8)
                                        │
                                  [DDM IN GPIO 21]
                                  [DDM OUT GPIO 9]
                                  [LED_SW / MOSFET GPIO 14]
                                  [WLED_RX GPIO 1]
                                  [WLED_TX GPIO 2]
                                  [WS2812B Status GPIO 47]
```

**Architektur-Regeln:**
- **Display $\leftrightarrow$ VESC:** Direkte native Verbindung. VESC LispBM (`Vsett_lisp_M0D.lisp`) verarbeitet Display-Pakete.
- **VESC $\rightarrow$ ABE Control (CAN RX):** Licht-Status (`0x0A0001`), AmbiLight-Status (`0x0A0002`) und Geschwindigkeits-Telemetrie (`0x0A0005`).
- **ABE Control $\rightarrow$ VESC (CAN TX):** Blinker-Status (`0x0A0003`), Display-Light-Sync (`0x0A0004`) und VESC BMS-Telemetrie.
- **ABE Control $\leftrightarrow$ WLED (UART):** GPIO 1 (RX) und GPIO 2 (TX) für bidirektionale serielle Kommunikation.

---

## 2. Hardware & Pins

**Board:** ESP32-S3 Mini v1.0.0 (`boards/esp32s3_mini_FH4R2.json`)
**USB:** Native USB-CDC (kein USB-UART-Chip) – `ARDUINO_USB_CDC_ON_BOOT=1`

### CAN-Bus (TWAI)

| Interface | GPIO RX | GPIO TX | Transceiver | Baud |
|-----------|---------|---------|-------------|------|
| TWAI CAN  | 4       | 37      | SN65HVD230DR | 500 kBit/s |

### Eingänge (→ abe_shared.h)

| GPIO | Funktion | Konfiguration (`g_config`) |
|------|----------|----------------------------|
| 15 | Fahrlicht (IN) | `pinInLights`, `lightsActiveLow`, `lightsIsPushbutton` |
| 16 | Blinker Rechts (IN) | `pinInTurnR`, `turnRActiveLow`, `turnRIsPushbutton` |
| 17 | Blinker Links (IN) | `pinInTurnL`, `turnLActiveLow`, `turnLIsPushbutton` |
| 18 | Bremse (IN) | `pinInBrake`, `brakeActiveLow` (INPUT_PULLUP) |
| 21 | DDM IN | `pinInDdm`, `ddmActiveLow`, `ddmIsPushbutton` |

### PWM-Ausgänge (LEDC, 1 kHz, 10-Bit)

| GPIO | LEDC Kanal | Funktion |
|------|------------|----------|
| 5  | CH 3 | Fahrlicht |
| 6  | CH 2 | Bremslicht |
| 7  | CH 0 | Blinker Links |
| 8  | CH 1 | Blinker Rechts |

### Sonstige & WLED

| GPIO | Funktion |
|------|---------|
| 1  | WLED_RX (Seriell RX zu WLED) |
| 2  | WLED_TX (Seriell TX zu WLED) |
| 9  | DDM Ausgang (digital, Custom-Output-Mapping) |
| 12 | `EXT1` (Default, Custom-Output-Mapping) |
| 13 | `EXT2` (Default, Custom-Output-Mapping) |
| 14 | `LED_SW` (WLED Power MOSFET IRLML6344 – fest auf PCB verbaut, in Firmware aktuell ungenutzt) |
| 47 | WS2812B Status (onboard, 1 Pixel) |

---

## 3. User Settings

Alle konfigurierbaren Einstellungen werden in **`g_config`** (`lib/abe_config.h`, mit NVS-Persistenz `ABE_CONFIG_VERSION = 5`) gespeichert und über das **WLED-Webinterface** (`Config -> Usermods -> ABE_Control`) bzw. den USB-Web-Konfigurator konfiguriert; `lib/abe_shared.h` nutzt für häufig verwendete Felder Kurzform-Makros.

#### Eingang Polarität

| Setting (`g_config`) | Default | Beschreibung |
|----------------------|---------|--------------|
| `lightsActiveLow` | `false` | `false` = aktiv-high (10kΩ Pull-Down **zwingend!**) |
| `brakeActiveLow` | `true` | `true` = aktiv-low (INPUT_PULLUP) |
| `turnLActiveLow` | `true` | `true` = aktiv-low |
| `turnRActiveLow` | `true` | `true` = aktiv-low |

#### Eingang Typ

| Setting (`g_config`) | Default | Beschreibung |
|----------------------|---------|--------------|
| `lightsIsPushbutton` | `true` | `true` = Taster, `false` = Schalter |
| `turnLIsPushbutton` | `true` | `true` = Taster, `false` = Schalter |
| `turnRIsPushbutton` | `true` = Taster, `false` = Schalter |
| `ddmIsPushbutton` | `false` | `false` = Schalter (Latching), `true` = Taster (Toggle) |

#### Display-Steuerung & Debug

| Setting (`g_config`) | Default | Beschreibung |
|----------------------|---------|--------------|
| `displayControlsLights` | `true` | `true` = Display-Licht-Button steuert physisches Licht mit |
| `displayP01` | `false` | `true` = Display-`P01` schaltet WLED `Additional_Lights` im RAM |
| `debugApp` / `debugBms` | `false` | Laufzeit-Umschaltung der seriellen App- / BMS-CAN-Logs |

#### DDM Polarität

| Setting (`g_config`) | Default | Beschreibung |
|----------------------|---------|--------------|
| `ddmActiveLow` | `true` | `true` = GND = aktiv (Pull-up), `false` = 3.3V = aktiv |

#### Timing

| Setting | Default | Beschreibung |
|---------|---------|--------------|
| `SHORT_PRESS_MAX` | 500 ms | Maximale Dauer für Kurzdruck |
| `LONG_PRESS_MIN` | 800 ms | Mindestdauer für Langdruck |
| `DEBOUNCE_MS` | 15 ms | Entprellzeit |
| `BLINK_ON_MS` / `blinkOffMs` | 500 ms / 400 ms | Blinker Ein- / Aus-Phase |
| `BRAKE_FADEOUT_MS` | 400 ms | Bremslicht Fade-Out |
| `LIGHTS_FADE_MS` | 600 ms | Fahrlicht Fade In/Out |
| `STROBE_ON_MS` / `strobeOffMs` | 50 ms / 50 ms | Strobe-Blitz Ein / Aus |
| `STROBE_COUNT` | 10 | Anzahl Strobe-Blitze |
| `DOUBLE_PRESS_MS` | 500 ms | Fenster für Doppeldruck / Doppel-Toggle |
| `PWM_MAX` | 250 | Maximaler PWM-Duty (8-Bit) |

---

## 4. VESC CAN-Bus Protokoll

Die Kommunikation zwischen VESC und ABE Control erfolgt über Standard 29-Bit Extended CAN-Frames (EID):

### A) Eingehend (VESC → ABE Control)

| CAN EID | Name | Payload | Funktion |
|---------|------|---------|----------|
| `0x0A0001` | VESC Licht | 1 Byte (`0` = Aus, `1` = An) | Synchronisiert `g_dispLightOn` sowie `g_dispLightCanOn` (für WLED `Additional_Lights`) |
| `0x0A0002` | AmbiLight | 1 Byte (`0` = Aus, `1` = An) | Schaltet `g_ambiLightOn` (`g_ambiLightValid = true`) via `P01` und triggert WLED `Additional_Lights` (wenn `Display_P01` aktiv) |
| `0x0A0005` | Speed-Telemetrie | 3 Byte (`[0..1]` uint16 BE `km/h × 10`, `[2]` Gang `0..3` \| S-Mode `<< 4`) | Überträgt VESC-Geschwindigkeit für WLED `SpeedRamp-FX` (`2500 ms` Watchdog-Timeout) |

### B) Ausgehend (ABE Control → VESC)

| CAN EID | Name | Payload | Funktion |
|---------|------|---------|----------|
| `0x0A0003` | Blinker | 1 Byte (`0`=Aus, `1`=Links, `2`=Rechts, `3`=Warnblinker) | VESC Lisp zeigt Pfeil-Icons im Display |
| `0x0A0004` | Display-Light Sync | 1 Byte (`0`=Aus, `1`=An) | Synchronisiert lokale Taster-/Schalter-Änderung immer zurück ans Display-Icon (mit 4-fach Retry-Burst `0 / 250 / 750 / 2250 ms`, unabhängig von `Display_Light`) |
| `(CMD << 8) \| ID` | BMS Telemetrie | VESC CAN-Pakete (IDs 38, 39, 40, 41, 42, 43, 44, 45, 64-68) | Zellspannungen, Strom, SOC für Derating |

---

## 5. FreeRTOS Architektur

| Task | Core | Prio | Stack | Funktion |
|------|------|------|-------|----------|
| `input_task` | 1 | 1 | 4096 | GPIO lesen (5 ms) → `abe_update()` → PWM-Ausgänge → CAN Blinker/Light TX |
| `led_task` | 1 | 1 | 3072 | DDM-Eingang lesen (20 ms) → `DDM_OUT` & Custom-Output-Mapping (`EXT1`, `EXT2`) |
| `wled_serial` | 1 | 2 | 8192 | UART1-Bridge zu WLED (Konfig-JSON, 16-B-Binärstream, Serial OTA) |
| `canRxTask` | 0 | 2 | 4096 | Empfängt Licht-/AmbiLight-/Speed-Frames (`0x0A0001`, `0x0A0002`, `0x0A0005`) & VESC Tool Ping/Comm |
| `canTask` | 0 | 2 | 4096 | Sendet periodisch (200 ms Fast / 400 ms Slow) BMS-Daten an VESC (wenn BMS aktiv) |
| `bms_conn` / `bms_poll` | 1 | 1 / 2 | 4096 | Event-gesteuerter BLE-Connect & periodisches BMS-Polling (2000 ms) |

---

## 6. Shared State (lock-free)

```cpp
std::atomic<uint8_t>  g_tinyStatus{0};       // STATUS-Byte für Beleuchtungszustände
std::atomic<bool>     g_ddmActive{false};     // DDM-Status
std::atomic<bool>     g_dispLightOn{false};   // VESC Licht-Status (inkl. Button-Sync falls Display_Light aktiv)
std::atomic<bool>     g_dispLightCanOn{false}; // Reiner CAN 0x0A0001 Display-Light-Status (für Additional Lights)
std::atomic<bool>     g_ambiLightOn{true};     // AmbiLight / P01 (via CAN 0x0A0002 synchronisiert)
std::atomic<bool>     g_ambiLightValid{false};  // true sobald CAN 0x0A0002 empfangen wurde
std::atomic<uint16_t> g_vescSpeedKmh10{0};     // VESC Geschwindigkeit in 0,1 km/h (CAN 0x0A0005)
std::atomic<uint8_t>  g_vescGearFlags{0};      // Gang (0..3) | (S-Mode << 4)
std::atomic<bool>     g_vescSpeedValid{false}; // true sobald CAN 0x0A0005 empfangen wurde
std::atomic<uint32_t> g_vescSpeedLastMs{0};    // millis() des letzten 0x0A0005 Frames
```

---

## 7. Input-Logik

Die Input-Logik ist in `abe_shared.h` implementiert und wird von `input_task` alle 5 ms aufgerufen.

### Blinker (Turn_L / Turn_R)

**Taster-Modus (`IS_PUSHBUTTON = true`):**

| Aktion | Ergebnis |
|--------|----------|
| Kurzdruck | Blinker an ↔ aus (toggle) |
| Langdruck | Warnblinker an ↔ aus |

**Schalter-Modus (`IS_PUSHBUTTON = false`):**

| Aktion | Ergebnis |
|--------|----------|
| Schalter AN | Blinker an |
| Schalter AUS (normal, > SHORT_PRESS_MAX) | Blinker aus |
| Kurzes Toggle ON→OFF (≤ SHORT_PRESS_MAX) | Warnblinker-Fenster öffnen |
| Zweites Toggle ON innerhalb DOUBLE_PRESS_MS | **Warnblinker AN** |
| Schalter AUS während Warnblinker | Warnblinker AUS |
| Kurzes Toggle ohne zweites → Timeout | Blinker bleibt aus (Einzel-Toggle bestätigt) |

> [!NOTE]
> Das Warnblinker-Fenster („Doppel-Toggle“) funktioniert ähnlich wie der Doppeldruck beim Taster,
> aber über zwei schnelle Schalter-Zyklen (ON→OFF→ON).

### Fahrlicht (Lights)

**Taster-Modus (`IS_PUSHBUTTON = true`):**

| Aktion | Ergebnis |
|--------|----------|
| Kurzdruck (einzeln) | Keine Licht-Aktion (öffnet nur 500 ms Doppelklick-Fenster) |
| Langdruck (≥ 800 ms) | Licht an ↔ aus (Fade) |
| Doppeldruck (2. Druck innerhalb 500 ms) | Strobe startet sofort beim 2. Druck (`STROBE_COUNT` Blitze, Default 10), endet im vorherigen Zustand |

**Schalter-Modus (`IS_PUSHBUTTON = false`):**

| Aktion | Ergebnis |
|--------|----------|
| Schalter AN | Licht einblenden (Fade-In) |
| Schalter AUS (normal, > SHORT_PRESS_MAX) | Licht ausblenden (Fade-Out) |
| Kurzes Toggle ON→OFF (≤ SHORT_PRESS_MAX) | **Strobe (10 Blitze) → danach Licht AUS (synchron zur Schalterstellung)** |

> [!NOTE]
> Das kurze Toggle am Schalter aktiviert den Strobe-Effekt; anschließend bleibt das Licht im Zustand `OFF`, sodass die mechanische Schalterstellung (`AUS`) und das Fahrlicht synchron bleiben. Wird der Schalter noch während des Bursts wieder auf AN geschaltet, bricht der Strobe sofort ab und das Fahrlicht blendet ein.

### Bremse (Brake)

- Immer Taster-Modus, aktiv-low
- Gedrückt → PWM 100%
- Losgelassen → Fade-Out (400 ms)

### STATUS-Byte Aufbau (g_tinyStatus)

| Bit | Hex | Konstante | Gesetzt wenn |
|-----|-----|-----------|-------------|
| 7 | `0x80` | `ST_LIGHTS_ON` | Licht ≠ OFF |
| 6 | `0x40` | `ST_BRAKE_ON` | Bremse gedrückt (nicht Fading) |
| 5 | `0x20` | `ST_TURN_L_ON` | Blinker Links aktiv |
| 4 | `0x10` | `ST_TURN_R_ON` | Blinker Rechts aktiv |
| 3 | `0x08` | `ST_HAZARD_ON` | Warnblinker aktiv |
| 2 | `0x04` | `ST_STROBE_ON` | Strobe läuft |

---

## 8. DDM (Dual Motor) Logik

GPIO 21 (IN) + GPIO 9 (OUT) steuern den **Dual-Motor-Modus**.

| `g_config.ddmIsPushbutton` | Verhalten |
|--------------------------|-----------|
| `false` (Switch) | Icon folgt direkt dem Schalter-Pegel |
| `true` (Pushbutton) | Icon togglet bei jeder steigenden Flanke |

| `g_config.ddmActiveLow` | Aktiv wenn |
|-------------------------|------------|
| `true` | GPIO = GND (Pull-up intern, `INPUT_PULLUP`) |
| `false` | GPIO = 3,3 V (externe Pull-down) |

---

## 9. Serial Monitor & Debug

**Verbindung:** USB-CDC (nativer USB-Port) – kein USB-UART-Chip nötig. Alle seriellen Logs erfolgen auf Englisch.

### Boot-Ausgabe (bei aktiviertem `Debug_App`)

```
============================================
  ABE Control - VESC CAN & WLED Edition
  ESP32-S3 Mini v1.0.0
============================================
[CFG]  --- Settings ---
[CFG]  DDM_IS_PUSHBUTTON = 0  (Switch)
[CFG]  DDM_ACTIVE_LOW    = 1  (active-low (pull-up))
[CFG]  PINS IN:  Light=15, Brake=18, TurnL=17, TurnR=16, DDM=21
[CFG]  PINS OUT: Light=5, Brake=6, TurnL=7, TurnR=8, DDM=9
[CFG]  POLARITY: BrakeActiveLow=1, LightActiveLow=0
[CFG]  ---
[INIT] LEDC PWM (active channels only)   OK
[INIT] Status LED                        OK
[CAN] TWAI started – TX=GPIO37  RX=GPIO4  500kBit/s  BMS-ID=10
[INIT] WLED Serial Bridge                OK
[INIT] FreeRTOS tasks started            OK
>>> READY - waiting for data...
```

### Status-Report (alle 2 s, bei `Debug_App`)

```
[CAN-STATUS] RUNNING (OK) | TEC=0 REC=0 BusErrors=0
┌──────────────────────────────────────────┐
│ Status: LGT=1 AMBI=0 BRK=0 L=0 R=0 HZ=0 DDM=0 │
│ Speed: 0.0 km/h (valid=1)               │
└──────────────────────────────────────────┘
```

### Debug aktivieren / deaktivieren (Laufzeit)

Standardmäßig sind alle seriellen Debug-Ausgaben deaktiviert (`false`). Beide Streams lassen sich getrennt und **live ohne S3-Neustart** in WLED unter `Config -> Usermods -> ABE_Control` (`S3_System`) umschalten und im S3-NVS speichern:

- **`Debug_App` (`Serial App Logs`):** System-/Pin-Logs, 2s-Statusbox, `[CAN-STATUS]` und `[WLED_UART]`-Ausgaben (`g_config.debugApp`)
- **`Debug_BMS` (`Serial BMS/CAN Logs`):** 2s-BMS-Telemetrie (Zellspannungen, Temperaturen, Status) und CAN-RX-Paketlogs (`g_config.debugBms`)

*(Einmalige Boot-Meldungen wie `[CFG]`/`[INIT]` erscheinen beim Einschalten ebenfalls, sofern das jeweilige Flag bereits im NVS aktiviert gespeichert ist.)*

---

## 10. Integrierte BMS Bridge

Die Funktionalität der "VESC BMS Bridge" ist direkt in die ABE-Control-Firmware integriert. Der ESP32-S3 agiert als BLE Central:
- Er scannt nach **JBD**, **ANT**, **JK** oder **Daly** BMS.
- Er liest die Livedaten (SOC, Strom, Spannungen, T1/T2, FET-Status) aus.
- Er sendet die Daten als native VESC CAN-Pakete (Standard CAN ID 10) an den Motorcontroller, was ein **Derating** bei vollem Akku ermöglicht.

Die komplette Konfiguration der BMS-Bridge (`BMS`, `MAC`, `CAN`, `CAN_ID`), der Pins, Polaritäten, Timings und Event-Presets erfolgt über das **WLED-Webinterface** (`Config -> Usermods -> ABE_Control`).

> [!TIP]
> Details zur Implementierung der BMS Protokolle und CAN-Messages finden sich in der [`BMS_Bridge_wiki.md`](BMS_Bridge_wiki.md).

---

## 11. WLED Usermod Integration

Die ABE Control kann vollständig über das **WLED-Webinterface** konfiguriert und überwacht werden. Die Kommunikation erfolgt über die serielle Schnittstelle auf **GPIO 1 (RX)** und **GPIO 2 (TX)** mit **57600 Baud** (`WLED_BAUD = 57600`).

* **Usermod Header-Datei:** ``wled usermod/ABE_control/usermod_abe_control.h`` bzw. aktiv im WLED-Projekt unter ``wled_project/usermods/ABE_Control/usermod_abe_control.h``
* **Detaillierte Schritt-für-Schritt Anleitung:** ``wled usermod/WLED_Usermod_Integration.md``
* **Funktionen:**
  * Konfiguration aller Pins, Taster-Modi, Polaritäten, Fade-/Strobe-Timings, BMS/CAN-Settings, `Display_P01`, `Debug_App`/`Debug_BMS` und `Additional_Lights` (inkl. `Boot`, `Strobe`, `SpeedRamp` & `Speed_Max`) direkt in WLED unter `Config -> Usermods -> ABE_Control`.
  * Automatisches Speichern im Flash-Speicher (NVS) der ABE Control beim Klick auf "Save" in WLED (reines `v3.3`-Schema ohne Altlast-Migration; mit 80-ms-ACK-Empfangsfenster unter pausiertem `strip.service()`), inkl. automatischem S3-Neustart bei rot markierten `(S3 Reboot)`-Änderungen bzw. Live-Übernahme via `reinitHardwarePins()` ohne Reboot.
  * Live-Streaming aller Taster-, Display- (`0x0A0001` / `0x0A0002`), Geschwindigkeits- (`0x0A0005` → Typ `0x02`) und BMS-Daten als 16-Byte-Binärpakete, JSON-API (`/json/state` & `/json/info`) sowie serielles S3-OTA (`/update_s3`, 512-Byte-Chunks in ~2 min).

