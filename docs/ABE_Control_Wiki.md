> 🇬🇧 **English** | 🇩🇪 [Deutsch](de/ABE_Control_Wiki.md)

# ABE Control — Wiki

> **Hardware:** ESP32-S3 Mini v1.0.0 (`ESP32-S3FH4R2`, 4 MB Flash, 2 MB PSRAM)
> **Framework:** Arduino + FreeRTOS

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Hardware & Pins](#2-hardware--pins)
3. [User Settings](#3-user-settings)
4. [VESC CAN-Bus Protocol](#4-vesc-can-bus-protocol)
5. [FreeRTOS Architecture](#5-freertos-architecture)
6. [Shared State (lock-free)](#6-shared-state-lock-free)
7. [Input Logic](#7-input-logic)
8. [DDM (Dual Motor) Logic](#8-ddm-dual-motor-logic)
9. [Serial Monitor & Debug](#9-serial-monitor--debug)
10. [Integrated BMS Bridge](#10-integrated-bms-bridge)
11. [WLED Usermod Integration](#11-wled-usermod-integration)

---

## 1. System Overview

The ESP32-S3 communicates **directly over the VESC CAN-Bus** (TWAI / `SN65HVD230DR` transceiver).
The display remains natively wired to the VESC (no man-in-the-middle UART bridge required).
ABE Control reads handlebar buttons/switches, drives lighting via PWM/MOSFETs, and syncs light, turn-signal, speed, and BMS telemetry natively over CAN.

```text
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
                               Lights (15)        Headlight (5)
                               Turn_R (16)        BrakeLight(6)
                               Turn_L (17)        Turn_L    (7)
                               Brake  (18)        Turn_R    (8)
                                        │
                                  [DDM IN GPIO 21]
                                  [DDM OUT GPIO 9]
                                  [LED_SW / MOSFET GPIO 14]
                                  [WLED_RX GPIO 1]
                                  [WLED_TX GPIO 2]
                                  [WS2812B Status GPIO 47]
```

**Architecture Rules:**
- **Display ↔ VESC:** Direct native UART connection. VESC LispBM (`Vsett_lisp_M0D.lisp`) handles display frames.
- **VESC → ABE Control (CAN RX):** Light status (`0x0A0001`), AmbiLight status (`0x0A0002`), and speed telemetry (`0x0A0005`).
- **ABE Control → VESC (CAN TX):** Turn-signal status (`0x0A0003`), display light sync (`0x0A0004`), and VESC BMS telemetry.
- **ABE Control ↔ WLED (UART):** GPIO 1 (RX) and GPIO 2 (TX) for bidirectional serial communication.

---

## 2. Hardware & Pins

- **Board:** ESP32-S3 Mini v1.0.0 (`ESP32-S3FH4R2`)
- **USB:** Native USB-CDC (no external USB-UART bridge)

### CAN-Bus (TWAI)

| Interface | GPIO RX | GPIO TX | Transceiver | Baud |
|---|---|---|---|---|
| TWAI CAN | 4 | 37 | `SN65HVD230DR` | 500 kBit/s |

### Inputs

| GPIO | Function | Config (`g_config`) |
|---|---|---|
| 15 | Headlight (IN) | `pinInLights`, `lightsActiveLow`, `lightsIsPushbutton` |
| 16 | Turn Right (IN) | `pinInTurnR`, `turnRActiveLow`, `turnRIsPushbutton` |
| 17 | Turn Left (IN) | `pinInTurnL`, `turnLActiveLow`, `turnLIsPushbutton` |
| 18 | Brake (IN) | `pinInBrake`, `brakeActiveLow` (`INPUT_PULLUP`) |
| 21 | DDM (IN) | `pinInDdm`, `ddmActiveLow`, `ddmIsPushbutton` |

### PWM Outputs (LEDC, 1 kHz, 10-Bit)

| GPIO | LEDC Channel | Function |
|---|---|---|
| 5 | CH 3 | Headlight |
| 6 | CH 2 | Brake Light |
| 7 | CH 0 | Turn Signal Left |
| 8 | CH 1 | Turn Signal Right |

### Auxiliary & WLED

| GPIO | Function |
|---|---|
| 1 | `WLED_RX` (Serial RX from WLED) |
| 2 | `WLED_TX` (Serial TX to WLED) |
| 9 | DDM Output (digital, Custom Output Mapping) |
| 12 | `EXT1` (Default, Custom Output Mapping) |
| 13 | `EXT2` (Default, Custom Output Mapping) |
| 14 | `LED_SW` (WLED Power MOSFET `IRLML6344` populated on PCB — unused in current firmware) |
| 47 | WS2812B Status LED (onboard, 1 pixel) |

---

## 3. User Settings

All settings are stored persistently in NVS (`g_config`, `ABE_CONFIG_VERSION = 5`) and configured via the **USB Web Configurator** or **WLED Web UI** (`Config -> Usermods -> ABE_Control`).

#### Input Polarity

| Setting (`g_config`) | Default | Description |
|---|---|---|
| `lightsActiveLow` | `false` | `false` = active-high (10 kΩ pull-down **required**) |
| `brakeActiveLow` | `true` | `true` = active-low (`INPUT_PULLUP`) |
| `turnLActiveLow` | `true` | `true` = active-low |
| `turnRActiveLow` | `true` | `true` = active-low |

#### Input Type

| Setting (`g_config`) | Default | Description |
|---|---|---|
| `lightsIsPushbutton` | `true` | `true` = pushbutton, `false` = switch |
| `turnLIsPushbutton` | `true` | `true` = pushbutton, `false` = switch |
| `turnRIsPushbutton` | `true` | `true` = pushbutton, `false` = switch |
| `ddmIsPushbutton` | `false` | `false` = switch (latching), `true` = pushbutton (toggle) |

#### Display Control & Debug

| Setting (`g_config`) | Default | Description |
|---|---|---|
| `displayControlsLights` | `true` | `true` = display light button also controls physical headlight |
| `displayP01` | `false` | `true` = display `P01` toggles WLED `Additional_Lights` in RAM |
| `debugApp` / `debugBms` | `false` | Live runtime toggles for USB serial App / BMS-CAN logs |

#### DDM Polarity

| Setting (`g_config`) | Default | Description |
|---|---|---|
| `ddmActiveLow` | `true` | `true` = GND active (`INPUT_PULLUP`), `false` = 3.3 V active |

#### Timing

| Setting | Default | Description |
|---|---|---|
| `SHORT_PRESS_MAX` | 500 ms | Max duration for short press |
| `LONG_PRESS_MIN` | 800 ms | Min duration for long press |
| `DEBOUNCE_MS` | 15 ms | Input debounce time |
| `BLINK_ON_MS` / `blinkOffMs` | 500 ms / 400 ms | Turn signal ON / OFF phase |
| `BRAKE_FADEOUT_MS` | 400 ms | Brake light fade-out duration |
| `LIGHTS_FADE_MS` | 600 ms | Headlight fade-in / fade-out duration |
| `STROBE_ON_MS` / `strobeOffMs` | 50 ms / 50 ms | Strobe flash ON / OFF |
| `STROBE_COUNT` | 10 | Number of strobe flashes |
| `DOUBLE_PRESS_MS` | 500 ms | Double-press / double-toggle window |
| `PWM_MAX` | 250 | Max PWM duty (8-bit) |

---

## 4. VESC CAN-Bus Protocol

Communication uses 29-bit Extended CAN Frames (EID) at `500 kBit/s`:

### A) Incoming (VESC → ABE Control)

| CAN EID | Name | Payload | Function |
|---|---|---|---|
| `0x0A0001` | VESC Light | 1 Byte (`0` = Off, `1` = On) | Syncs `g_dispLightOn` and `g_dispLightCanOn` (for WLED `Additional_Lights`) |
| `0x0A0002` | AmbiLight | 1 Byte (`0` = Off, `1` = On) | Updates `g_ambiLightOn` (`g_ambiLightValid = true`) via `P01` and triggers WLED `Additional_Lights` (when `Display_P01` active) |
| `0x0A0005` | Speed Telemetry | 3 Bytes (`[0..1]` `uint16` BE `km/h × 10`, `[2]` Gear `0..3` \| S-Mode `<< 4`) | Transfers VESC speed for WLED `SpeedRamp-FX` (`2500 ms` watchdog timeout) |

### B) Outgoing (ABE Control → VESC)

| CAN EID | Name | Payload | Function |
|---|---|---|---|
| `0x0A0003` | Turn Signals | 1 Byte (`0`=Off, `1`=Left, `2`=Right, `3`=Hazard) | VESC Lisp displays arrow icons on scooter display |
| `0x0A0004` | Display-Light Sync | 1 Byte (`0`=Off, `1`=On) | Always syncs local light button/switch state back to display icon (4× retry burst `0 / 250 / 750 / 2250 ms`, independent of `Display_Light`) |
| `(CMD << 8) \| ID` | BMS Telemetry | VESC CAN packets (IDs 38–45, 64–68) | Cell voltages, current, SoC & temps for VESC derating |

---

## 5. FreeRTOS Architecture

| Task | Core | Prio | Stack | Function |
|---|---|---|---|---|
| `input_task` | 1 | 1 | 4096 | Poll GPIOs (`5 ms`) → `abe_update()` → PWM outputs → CAN Turn/Light TX |
| `led_task` | 1 | 1 | 3072 | Poll DDM input (`20 ms`) → `DDM_OUT` & Custom Output Mapping (`EXT1`, `EXT2`) |
| `wled_serial` | 1 | 2 | 8192 | UART1 bridge to WLED (JSON config, 16-byte binary stream, Serial OTA) |
| `canRxTask` | 0 | 2 | 4096 | Receives light/AmbiLight/speed frames (`0x0A0001`, `0x0A0002`, `0x0A0005`) & VESC Tool Ping/Comm |
| `canTask` | 0 | 2 | 4096 | Periodically (`200 ms` fast / `400 ms` slow) sends BMS data to VESC when BMS is active |
| `bms_conn` / `bms_poll` | 1 | 1 / 2 | 4096 | Event-driven BLE connect & periodic BMS polling (`2000 ms`) |

---

## 6. Shared State (lock-free)

```cpp
std::atomic<uint8_t>  g_tinyStatus{0};         // Lighting STATUS bitmask
std::atomic<bool>     g_ddmActive{false};      // DDM state
std::atomic<bool>     g_dispLightOn{false};    // VESC light state (incl. button sync if Display_Light active)
std::atomic<bool>     g_dispLightCanOn{false}; // Raw CAN 0x0A0001 display light state (for Additional Lights)
std::atomic<bool>     g_ambiLightOn{true};     // AmbiLight / P01 (synced via CAN 0x0A0002)
std::atomic<bool>     g_ambiLightValid{false}; // true once CAN 0x0A0002 received
std::atomic<uint16_t> g_vescSpeedKmh10{0};     // VESC speed in 0.1 km/h (CAN 0x0A0005)
std::atomic<uint8_t>  g_vescGearFlags{0};      // Gear (0..3) | (S-Mode << 4)
std::atomic<bool>     g_vescSpeedValid{false}; // true once CAN 0x0A0005 received
std::atomic<uint32_t> g_vescSpeedLastMs{0};    // millis() of last 0x0A0005 frame
```

---

## 7. Input Logic

Input handling runs inside `input_task` every `5 ms`.

### Turn Signals (`Turn_L` / `Turn_R`)

**Pushbutton Mode (`IS_PUSHBUTTON = true`):**

| Action | Result |
|---|---|
| Short press | Toggle turn signal ON ↔ OFF |
| Long press | Toggle hazard lights ON ↔ OFF |

**Switch Mode (`IS_PUSHBUTTON = false`):**

| Action | Result |
|---|---|
| Switch ON | Turn signal ON |
| Switch OFF (normal, `> SHORT_PRESS_MAX`) | Turn signal OFF |
| Quick toggle ON→OFF (`≤ SHORT_PRESS_MAX`) | Opens hazard window |
| Second toggle ON within `DOUBLE_PRESS_MS` | **Hazards ON** |
| Switch OFF while hazards active | Hazards OFF |
| Quick toggle without second → timeout | Turn signal stays OFF |

### Headlight (`Lights`)

**Pushbutton Mode (`IS_PUSHBUTTON = true`):**

| Action | Result |
|---|---|
| Single short press | No light action (opens `500 ms` double-press window) |
| Long press (`≥ 800 ms`) | Toggle headlight ON ↔ OFF (smooth fade) |
| Double press (2nd press within `500 ms`) | Starts strobe immediately (`STROBE_COUNT` flashes, default 10), restores previous state afterwards |

**Switch Mode (`IS_PUSHBUTTON = false`):**

| Action | Result |
|---|---|
| Switch ON | Fade headlight IN |
| Switch OFF (normal, `> SHORT_PRESS_MAX`) | Fade headlight OUT |
| Quick toggle ON→OFF (`≤ SHORT_PRESS_MAX`) | **Strobe (10 flashes) → light OFF (stays in sync with switch)** |

> [!NOTE]
> Switching back ON during a strobe burst cancels the strobe immediately and fades the headlight ON.

### Brake (`Brake`)

- Always pushbutton mode, active-low
- Pressed → 100 % PWM
- Released → smooth fade-out (`400 ms`)

### STATUS Byte (`g_tinyStatus`)

| Bit | Hex | Constant | Set when |
|---|---|---|---|
| 7 | `0x80` | `ST_LIGHTS_ON` | Headlight ≠ OFF |
| 6 | `0x40` | `ST_BRAKE_ON` | Brake pressed (not fading) |
| 5 | `0x20` | `ST_TURN_L_ON` | Left turn signal active |
| 4 | `0x10` | `ST_TURN_R_ON` | Right turn signal active |
| 3 | `0x08` | `ST_HAZARD_ON` | Hazard lights active |
| 2 | `0x04` | `ST_STROBE_ON` | Strobe burst active |

---

## 8. DDM (Dual Motor) Logic

GPIO 21 (IN) + GPIO 9 (OUT) control **Dual-Motor** state:

| `g_config.ddmIsPushbutton` | Behavior |
|---|---|
| `false` (Switch) | Output follows switch level directly |
| `true` (Pushbutton) | Output toggles on each rising edge |

| `g_config.ddmActiveLow` | Active when |
|---|---|
| `true` | GPIO = GND (internal `INPUT_PULLUP`) |
| `false` | GPIO = 3.3 V (external pull-down) |

---

## 9. Serial Monitor & Debug

**Connection:** Native USB-CDC (`115200 Baud`). All serial debug output is in English and disabled by default (`false`). Both streams can be toggled **live without rebooting** via USB Configurator or WLED (`Config -> Usermods -> ABE_Control` → `S3_System`):

- **`Debug_App` (`Serial App Logs`):** Boot/pin logs, 2 s status box, `[CAN-STATUS]`, and `[WLED_UART]` logs (`g_config.debugApp`)
- **`Debug_BMS` (`Serial BMS/CAN Logs`):** 2 s BMS cell/temperature telemetry and CAN RX logs (`g_config.debugBms`)

---

## 10. Integrated BMS Bridge

The **VESC BMS Bridge** is built directly into the ABE Control firmware. The ESP32-S3 acts as a BLE Central + Peripheral Proxy:
- Scans and connects to **JBD**, **ANT**, **JK**, or **Daly** Smart BMS.
- Broadcasts live telemetry (SoC, current, cell voltages, temps, FET status) as native VESC CAN-BMS packets (default `CAN ID 10`) for battery derating.

> [!TIP]
> See [BMS_Bridge_wiki.md](BMS_Bridge_wiki.md) for full BMS protocol and FreeRTOS task details.

---

## 11. WLED Usermod Integration

ABE Control integrates with WLED over **GPIO 1 (RX)** and **GPIO 2 (TX)** at **57600 Baud** (`WLED_BAUD = 57600`):
- Full configuration of pins, input modes, polarities, fade/strobe timings, BMS/CAN settings, `Display_P01`, `Debug_App`/`Debug_BMS`, and `Additional_Lights` (incl. `Boot`, `Strobe`, `SpeedRamp` & `Speed_Max`) directly in WLED (`Config -> Usermods -> ABE_Control`).
- Automatic NVS persistence on Save (`v3.3` schema), live pin reinitialization via `reinitHardwarePins()`, and automatic reboot only for red-marked `(S3 Reboot)` settings.
- Live 16-byte binary telemetry stream (buttons, display `0x0A0001`/`0x0A0002`, speed `0x0A0005`, BMS), JSON API (`/json/state` & `/json/info`), and Serial S3 OTA (`/update_s3`, 512-byte chunks in ~2 min).
