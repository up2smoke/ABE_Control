> 🇬🇧 **English** | 🇩🇪 [Deutsch](de/HOWTO.md)

# HOWTO: ABE Control (WLED & VESC CAN Integration)

Documentation and verification checklist for the `abe_control` firmware with optional WLED usermod bridge and VESC CAN-Bus integration.

---

## 1. Overview & Flashing

- **MCU:** ESP32-S3 Mini v1.0.0 (`ESP32-S3FH4R2`, 4 MB Flash, 2 MB PSRAM)
- **Web-Installer:** Flash directly via Chrome / Edge / Opera at **[up2smoke.github.io/ABE_Control/installer/](https://up2smoke.github.io/ABE_Control/installer/)**
- **Serial OTA (with WLED):** Upload via WLED `/update_s3` (~2 min over UART1)
- **Serial Monitor:** Native USB-CDC (`115200 Baud`)

---

## 2. Pinout Checklist

| GPIO | Function | Config Variable | Type | Hardware / Description |
| :--- | :--- | :--- | :--- | :--- |
| **15** | Light IN | `pinInLights` | Input (Button / Switch) | Headlight button / switch |
| **17** | Turn L IN | `pinInTurnL` | Input (Pull-Up) | Left turn-signal button / switch |
| **16** | Turn R IN | `pinInTurnR` | Input (Pull-Up) | Right turn-signal button / switch |
| **18** | Brake IN | `pinInBrake` | Input (Pull-Up) | Brake lever switch (active-low) |
| **21** | DDM IN | `pinInDdm` | Input (Pull-Up) | Dual-Motor switch / button |
| **47** | WS2812B | `pinLedStat` | Output (NeoPixel) | Onboard RGB status LED |
| **5** | Light OUT | `pinOutLights` | Output (LEDC PWM) | Headlight |
| **6** | Brakelight OUT | `pinOutBrake` | Output (LEDC PWM) | Brake light with fade-out |
| **7** | Turn L OUT | `pinOutTurnL` | Output (LEDC PWM) | Left turn signal (parabolic PWM) |
| **8** | Turn R OUT | `pinOutTurnR` | Output (LEDC PWM) | Right turn signal (parabolic PWM) |
| **9** | DDM OUT | `pinOutDdm` | Output (Digital) | Dual-Motor output |
| **12 / 13** | `EXT1` / `EXT2` | Custom Mapping | Output (Digital) | Assignable auxiliary outputs |
| **4** | CAN RX | `canRxPin` | TWAI RX | `SN65HVD230DR` transceiver |
| **37** | CAN TX | `canTxPin` | TWAI TX | `SN65HVD230DR` transceiver |
| **14** | `LED_SW` (PCB MOSFET) | *(unused in FW)* | Hardware | Populated on PCB (`IRLML6344`), not driven in current S3 firmware |
| **1** | `WLED_RX` | `WLED_RX_PIN` (UART1 RX) | Serial RX | Serial RX from WLED (`57600 Baud`) |
| **2** | `WLED_TX` | `WLED_TX_PIN` (UART1 TX) | Serial TX | Serial TX to WLED (`57600 Baud`) |

---

## 3. CAN-Bus Protocol with VESC (LispBM)

TWAI CAN initializes at **500 kBit/s** using 29-bit Extended Frames (even when BMS Bridge is disabled).

### A) Incoming (VESC → ESP32)

1. **Light Status (CAN EID `0x0A0001`):**
   - **Payload:** 1 Byte (`0` = Off, `1` = On)
   - **Trigger:** Display light button in VESC LispBM (`Vsett_lisp_M0D.lisp`).
   - **Action:** Updates `g_dispLightCanOn` (for WLED `Additional_Lights`) and — when `displayControlsLights = true` — soft-fades headlight (`pinOutLights`, GPIO 5).
   - **Test:** Toggle display light → headlight fades in (when `Display_Light` enabled); serial log (`Debug_BMS`): `[CAN RX] VESC Light status received: 1`.

2. **AmbiLight Status (CAN EID `0x0A0002`):**
   - **Payload:** 1 Byte (`0` = Off, `1` = On)
   - **Trigger:** Display `P01` setting (`Byte 9 Bit 5`).
   - **Action:** Updates `g_ambiLightOn` (`g_ambiLightValid = true`) and forwards state to WLED (`Display_P01` / `Additional_Lights`).
   - **Test:** Toggle `P01` on display → serial log (`Debug_BMS`): `[CAN RX] VESC AmbiLight status received: 1`.

3. **Speed Telemetry (CAN EID `0x0A0005`):**
   - **Payload:** 3 Bytes (`[0..1]` `uint16` BE `km/h × 10`, `[2]` Gear `0..3` \| S-Mode `<< 4`)
   - **Trigger:** Periodic `writer` loop in `Vsett_lisp_M0D.lisp` (`send_speed_can = 1`).
   - **Action:** Stores `g_vescSpeedKmh10` / `g_vescSpeedValid` and streams binary packet type `0x02` to WLED (`SpeedRamp-FX`).

### B) Outgoing (ESP32 → VESC)

1. **Turn-Signal Status (CAN EID `0x0A0003`):**
   - **Payload:** 1 Byte (`0` = Off, `1` = Left, `2` = Right, `3` = Hazard)
   - **Interval:** Immediately on state change + `500 ms` cyclic heartbeat while active.
   - **VESC Action:** Updates display UART arrow icons (`Byte 13`: `◄` / `►`).
   - **Test:** Press Left / Right / Hazard on handlebar → display arrows blink in sync with turn lights.

2. **Display-Light Sync (CAN EID `0x0A0004`):**
   - **Payload:** 1 Byte (`0` = Off, `1` = On)
   - **Trigger:** Any local headlight change on GPIO 15 (independent of `Display_Light`).
   - **Interval:** Immediately on change + 3 retries (`250 ms`, `+500 ms`, `+1500 ms`).
   - **VESC Action:** Syncs display light icon back to VESC (`Byte 3 Bit 1`).

---

## 4. Functional Verification Checklist

1. [ ] **Flash:** Flash firmware via Web-Installer (or WLED Serial OTA `/update_s3`, ~2 min).
2. [ ] **Boot Test:** Onboard status LED (GPIO 47) flashes white twice.
3. [ ] **Configuration / NVS:** Verify and save settings in USB Web Configurator or WLED (`Config -> Usermods -> ABE_Control`).
4. [ ] **Turn-Signal Test:**
   - Press Left (GPIO 17) → GPIO 7 blinks → VESC receives CAN `0x0A0003 = 1` → display shows `◄`.
   - Press Right (GPIO 16) → GPIO 8 blinks → VESC receives CAN `0x0A0003 = 2` → display shows `►`.
   - Hazard (long press) → both outputs blink → CAN `3` → display shows `◄` & `►`.
5. [ ] **Brake Light Test:**
   - Pull brake lever (GPIO 18 to GND) → GPIO 6 100 % PWM → release → smooth fade-out.
6. [ ] **Light & AmbiLight CAN Test:**
   - Turn on light on display → CAN `0x0A0001` arrives → GPIO 5 fades in (if `Display_Light` active).
   - Turn on light via handlebar switch/button (GPIO 15) → ESP32 sends CAN `0x0A0004 (1)` → display light icon lights up.
   - Toggle `P01` on display → CAN `0x0A0002` arrives → `g_ambiLightOn` updates (drives `Additional_Lights` if `Display_P01` active).

---

## 5. WLED Usermod Integration

- **Hardware Link:** GPIO 1 (RX) and GPIO 2 (TX) provide full-duplex UART1 (`57600 Baud`) to the WLED controller.
- **Details:** See [ABE Control Wiki](ABE_Control_Wiki.md#11-wled-usermod-integration).
