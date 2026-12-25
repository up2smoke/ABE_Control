> 🇬🇧 **English** | 🇩🇪 [Deutsch](README_DE.md)

# ABE_Control

Integrated lighting, turn-signal, brake-light, VESC CAN, BLE-to-CAN Smart-BMS bridge, and optional WLED ambient controller for e-scooters based on the **ESP32-S3 Mini v1.0.0** (`ESP32-S3FH4R2`) with native **VESC (LispBM + CAN-Bus)** integration.

## ⚡ **[Open Online Web-Flasher & USB Configurator →](https://up2smoke.github.io/ABE_Control/installer/)**

> [!NOTE]
> This repository contains the **compiled firmware binaries, browser Web-Installer & USB Configurator, and complete documentation / wikis** (no firmware source code).

---

## System Architecture

```text
[Vsett / H11 Display] ◄── UART (1200 Baud) ──► [VESC Master (LispBM)]
                                                      ▲
                                                      │ CAN-Bus (500 kBit/s, TWAI)
                                                      ▼
[Handlebar Buttons / Switches] ──► [ABE Control (ESP32-S3 Mini v1.0.0)] ──► [PWM Light / Brake / Turn / DDM / EXT1+2]
                                              ▲               │
                                    BLE (JBD/ANT/JK/Daly)   UART1 (57600 Baud, optional)
                                              │               ▼
                                       [Smart BMS]   [WLED Controller (D1 Mini)] ──► [WS2812B Ambient LEDs]
```

- **Lighting & Inputs (ESP32-S3):** Pushbutton and switch logic for headlight (incl. strobe), brake light with fade-out, left/right turn signals, hazards, DDM (Dual Motor), and assignable digital outputs `EXT1` / `EXT2` (runs fully **standalone without WLED**).
- **VESC CAN-Bus (`500 kBit/s` Extended Frames):**
  - `0x0A0001` / `0x0A0002` / `0x0A0005` (VESC → S3): Display light status, `P01` (AmbiLight), and speed telemetry (`km/h × 10`).
  - `0x0A0003` / `0x0A0004` (S3 → VESC): Turn-signal arrows (`◄` / `►`) and bidirectional light sync back to the display.
- **Integrated BMS Bridge (BLE → CAN):** Reads Smart-BMS telemetry via BLE (JBD, ANT, JK, Daly) including BLE App Proxy and broadcasts VESC CAN-BMS packets (`CAN ID 10`).

---

## Web-Installer & USB Configurator

The browser-based **Web-Installer & USB Configurator** ([`docs/installer/`](docs/installer/)) flashes firmware via **ESP Web Tools** and provides live configuration & diagnostics over the **Web Serial API** (Chrome / Edge / Opera):

- **Online:** [https://up2smoke.github.io/ABE_Control/installer/](https://up2smoke.github.io/ABE_Control/installer/)
- **Run locally:**
  ```powershell
  python -m http.server 8080 -d docs
  ```
  Then open `http://localhost:8080/installer/` in Chrome / Edge / Opera.

---

## Hardware & Pinout (ESP32-S3 Mini v1.0.0)

| GPIO | Function | Direction / Type |
| :--- | :--- | :--- |
| `15` | Headlight | Input (Pushbutton / Switch) |
| `16` | Turn Signal Right | Input (Pushbutton / Switch) |
| `17` | Turn Signal Left | Input (Pushbutton / Switch) |
| `18` | Brake | Input (`INPUT_PULLUP`, active-low) |
| `21` | DDM | Input (Dual Motor) |
| `5` | Headlight | Output (LEDC PWM) |
| `6` | Brake Light | Output (LEDC PWM) |
| `7` | Turn Signal Left | Output (LEDC PWM) |
| `8` | Turn Signal Right | Output (LEDC PWM) |
| `9` | DDM | Output (Digital, follows `DDM_IN`) |
| `12` / `13` | `EXT1` / `EXT2` | Output (Custom Output Mapping) |
| `1` / `2` | `WLED_RX` / `WLED_TX` | UART1 (`57600 Baud`) to WLED (optional) |
| `4` / `37` | `CAN_RX` / `CAN_TX` | TWAI CAN (`SN65HVD230DR`) |
| `47` | Status LED | WS2812B (Onboard) |

See also [ABE_Bridge_Pinout.md](docs/ABE_Bridge_Pinout.md) and [esp32-s3_mini_pinout.jpg](docs/esp32-s3_mini_pinout.jpg).

---

## Technical Documentation & Wikis

- **[ABE Control Wiki](docs/ABE_Control_Wiki.md)** *(DE: [Deutsch](docs/de/ABE_Control_Wiki.md))* — System architecture, pinout, input logic & FreeRTOS tasks
- **[HOWTO & Test Plan](docs/HOWTO.md)** *(DE: [Deutsch](docs/de/HOWTO.md))* — Bring-up, CAN protocol & step-by-step verification
- **[BMS Bridge Wiki](docs/BMS_Bridge_wiki.md)** *(DE: [Deutsch](docs/de/BMS_Bridge_wiki.md))* — BLE-to-CAN gateway & BLE App Proxy
- **[Pinout Reference](docs/ABE_Bridge_Pinout.md)** *(DE: [Deutsch](docs/de/ABE_Bridge_Pinout.md))* — Quick PCB pin reference
- **[VESC CAN-BMS Specification](docs/Vesc_can_bms_Wiki/00_architecture.md)** — VESC BMS CAN protocol reference
- **[VESC Lisp Technical Reference](https://github.com/up2smoke/h11_VsettLisp_M0D/blob/main/REFERENCE.md)** — Riding profiles, `P12` drive mode, `P11` progressive E-brake, `E06–E09`, Police Mode / S-Mode & CAN sync

---

## Companion Projects

- **[up2smoke/h11_VsettLisp_M0D](https://github.com/up2smoke/h11_VsettLisp_M0D)** — Extended VESC LispBM riding script *(VESC Firmware v7 required)*
- **[up2smoke/h11_ABE_Display_Updater](https://github.com/up2smoke/h11_ABE_Display_Updater)** — VESC Tool package & custom `h11Display_vesc.bin` display firmware *(Hitway H10/H11 & Ausom DT2/DT2 Pro)*

---

## Safety Disclaimer

Modifying e-scooter lighting, wiring, CAN telemetry, and VESC controller settings carries inherent hardware and riding risks. Always verify wiring, voltage levels, and compliance with local laws and road regulations before riding. Use at your own risk.
