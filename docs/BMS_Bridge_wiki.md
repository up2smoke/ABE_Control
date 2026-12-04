> 🇬🇧 **English** | 🇩🇪 [Deutsch](de/BMS_Bridge_wiki.md)

# BMS Bridge — Wiki

> **Module:** `lib/bms_bridge` (+ `src/vesc_can.cpp` / `lib/vesc_can.h` / `lib/bms_data.h`)
> **Drivers:** `bms_jbd`, `bms_ant`, `bms_jk`, `bms_daly`

---

## 1. Overview

The **BMS Bridge** is an integrated software module inside the `abe_control` firmware. It connects the ESP32-S3 via Bluetooth Low Energy (BLE) to the scooter's Smart Battery Management System (BMS) and reads live telemetry (pack/cell voltages, current, SoC, temperatures, FET status).
These values are broadcast to the VESC controller over CAN to enable dynamic power/regen derating when the battery is full or low.

## 2. Supported BMS Protocols

The architecture is modular (`IBmsDriver` interface). Currently supported protocols:

| BMS Type | Status | Notes |
|---|---|---|
| **JBD (Xiaoxiang)** | Stable | Standard JBD UART-over-BLE commands; supports BLE App Proxy advertising |
| **ANT** | Stable | Supports ANT-specific datagrams |
| **JK** | Alpha (Frozen) | Frozen in alpha; AES logic not finalized |
| **Daly** | Dev | Under active development |

## 3. Architecture & Data Flow

1. **Configuration:** Configure BMS type, MAC address, and target VESC CAN ID via the **USB Web Configurator** or the **WLED Web UI** (`Config -> Usermods -> ABE_Control` → `S3_BMS_CAN`).
2. **BLE Central (Scanner):** The bridge scans continuously in the background and connects automatically once the configured BMS MAC is discovered.
3. **Polling:** Queries the BMS every `2000 ms` via `poll()`. Incoming BLE notifications are decoded by the active driver and stored thread-safely (`g_mutex`) in `g_bms`.
4. **CAN Broadcast (VESC):** `canTask` broadcasts extended VESC CAN-BMS frames (`EID = (CMD << 8) | bmsCanId`) every **200 ms**:
   - **Fast (`200 ms`):** `HUM` (`44`), `SOC_SOH_TEMP_STAT` (`45`), `V_TOT` (`38`), `I` (`39`), `AH_WH` (`40`).
   - **Slow (`400 ms`, every 2nd cycle):** `V_CELL` (`41`), `BAL` (`42`), `TEMPS` (`43`), `STATUS_1..5` (`64..68`).
5. **BLE App Proxy (Peripheral):** In parallel, the ESP32 advertises as a BLE server cloning the real BMS name, service UUID, and manufacturer data so the stock smartphone BMS app (e.g. Xiaoxiang) can still connect transparently while VESC CAN telemetry continues uninterrupted.

## 4. Configuration

Configured in the **USB Web Configurator** or **WLED Web UI** (`Config -> Usermods -> ABE_Control` → `S3_BMS_CAN`):
- **CAN:** ON / OFF (incl. `CAN_RX` / `CAN_TX` GPIOs)
- **BMS:** JBD, ANT, JK, Daly (none selected = BMS Bridge disabled)
- **MAC:** Bluetooth MAC address of the real BMS
- **CAN_ID:** VESC BMS CAN ID (default: `10`)

## 5. FreeRTOS Tasks

- `bleConnectTask` (`bms_conn`): Event-driven BLE connection once the target MAC is found.
- `pollTask` (`bms_poll`): Periodic (`2000 ms`) read commands to the connected BMS.
- `canTask` (`bms_can`): Takes a mutex-protected snapshot of `g_bms` and sends VESC BMS frames every `200 ms` via TWAI.
- `canRxTask` (`can_rx`): Receives light/AmbiLight/speed frames (`0x0A0001`, `0x0A0002`, `0x0A0005`) and answers VESC Tool queries (`PING`, `COMM_FW_VERSION`, `COMM_BMS_GET_VALUES`).
- `printTask` (`bms_print`): Prints detailed BMS & cell telemetry every `2000 ms` when `Debug_BMS` is enabled (silent by default).
- **Proxy Callbacks:** Run asynchronously in the NimBLE event loop.
