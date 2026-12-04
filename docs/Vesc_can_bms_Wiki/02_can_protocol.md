# CAN-Protokoll: VESC BMS ↔ VESC

## Übersicht

Die Kommunikation zwischen dem VESC-BMS (oder einem kompatiblen BMS) und der VESC Motorregelung erfolgt über Standard-CAN-Frames (Extended ID). 

Das Protokoll verwendet die von VESC definierte Message-ID-Struktur:
`CAN_ID = (CONTROLLER_ID) | (CAN_PACKET_ID << 8)`

wobei `CONTROLLER_ID` typischerweise die CAN-ID des sendenden BMS ist (für Statusnachrichten).

## Relevante CAN-Nachrichten (BMS → VESC)

| Packet Name | CAN_PACKET_ID | Beschreibung |
| ----------- | ------------- | ------------ |
| `CAN_PACKET_BMS_V_TOT` | 38 (0x26) | Gesamtspannung & Ladespannung |
| `CAN_PACKET_BMS_I` | 39 (0x27) | Ströme (Pack & IC) |
| `CAN_PACKET_BMS_AH_WH` | 40 (0x28) | Kapazitätszähler (Ah & Wh) |
| `CAN_PACKET_BMS_V_CELL` | 41 (0x29) | Zellspannungen (Multiplexed) |
| `CAN_PACKET_BMS_BAL` | 42 (0x2A) | Balancing Status Bits |
| `CAN_PACKET_BMS_TEMPS` | 43 (0x2B) | Temperaturwerte (Multiplexed) |
| `CAN_PACKET_BMS_HUM` | 44 (0x2C) | Feuchtigkeit, IC Temp & Druck |
| `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` | 45 (0x2D) | SOC, SOH, Max Temp, Status Flags |
| `CAN_PACKET_BMS_AH_WH_CHG_TOTAL` | 53 (0x35) | Totale Ladezähler |
| `CAN_PACKET_BMS_AH_WH_DIS_TOTAL` | 54 (0x36) | Totale Entladezähler |
| `CAN_PACKET_BMS_STATUS_1`..`5` | 64..68 (0x40..0x44)| BMS Status Strings (Custom BMS) |

---

## Detaillierte Frame-Spezifikationen

### 1. `CAN_PACKET_BMS_V_TOT` (ID: 38)
*   **DLC**: 8
*   **Byte 0..3**: `v_tot` (Gesamtspannung). 32-bit IEEE 754 Float (Big Endian).
*   **Byte 4..7**: `v_charge` (Ladespannung). 32-bit IEEE 754 Float (Big Endian).
*   **Quelle**: `bms_if_get_v_tot()`, `bms_if_get_v_charge()`

### 2. `CAN_PACKET_BMS_I` (ID: 39)
*   **DLC**: 8
*   **Byte 0..3**: `i_in` (Eingangsstrom / Pack Current). 32-bit Float. 
    *   *Hinweis:* VESC Konvention: Entladestrom > 0, Ladestrom < 0.
*   **Byte 4..7**: `i_in_ic` (IC Strommessung). 32-bit Float.
*   **Quelle**: `bms_if_get_i_in()`, `bms_if_get_i_in_ic()`

### 3. `CAN_PACKET_BMS_AH_WH` (ID: 40)
*   **DLC**: 8
*   **Byte 0..3**: `ah_cnt` (Amperestunden-Zähler). 32-bit Float.
*   **Byte 4..7**: `wh_cnt` (Wattstunden-Zähler). 32-bit Float.

### 4. `CAN_PACKET_BMS_V_CELL` (ID: 41)
*   **DLC**: 8
*   **Byte 0**: `ofs` (Offset/Index der ersten Zelle in diesem Frame, 0-basiert).
*   **Byte 1**: `cell_num` (Gesamtzahl der Zellen im System).
*   **Byte 2..3**: Zellspannung `ofs + 0` in V. uint16 (Big Endian). Skalierung: `raw * 0.001` (mV Auflösung).
*   **Byte 4..5**: Zellspannung `ofs + 1` in V. uint16 (Big Endian). Skalierung: `raw * 0.001`.
*   **Byte 6..7**: Zellspannung `ofs + 2` in V. uint16 (Big Endian). Skalierung: `raw * 0.001`.
*   *Anmerkung:* Frames werden sequentiell gesendet, um alle Zellen zu übertragen.

### 5. `CAN_PACKET_BMS_BAL` (ID: 42)
*   **DLC**: 7
*   **Byte 0**: `cell_num` (Gesamtzahl der Zellen).
*   **Byte 1..6**: `bal_state` (Bitfeld für Balancing). 
    *   Big Endian (Byte 1 = Bits 47..40, ..., Byte 6 = Bits 7..0).
    *   Bit *n* = 1 bedeutet, Zelle *n* wird gebalanced.

### 6. `CAN_PACKET_BMS_TEMPS` (ID: 43)
*   **DLC**: 8
*   **Byte 0**: `ofs` (Offset/Index des ersten Temperatursensors in diesem Frame).
*   **Byte 1**: `temp_adc_num` (Gesamtzahl der Temperatursensoren).
*   **Byte 2..3**: Temperatur `ofs + 0` in °C. int16 (Big Endian). Skalierung: `raw * 0.01`.
*   **Byte 4..5**: Temperatur `ofs + 1` in °C. int16 (Big Endian). Skalierung: `raw * 0.01`.
*   **Byte 6..7**: Temperatur `ofs + 2` in °C. int16 (Big Endian). Skalierung: `raw * 0.01`.

### 7. `CAN_PACKET_BMS_HUM` (ID: 44)
*   **DLC**: 8
*   **Byte 0..1**: `temp_hum` (Temperatur des Luftfeuchtigkeitssensors). int16, `raw * 0.01` °C.
*   **Byte 2..3**: `hum` (Luftfeuchtigkeit). int16, `raw * 0.01` %.
*   **Byte 4..5**: `temp_ic` (Temperatur des BMS-ICs). int16, `raw * 0.01` °C.
*   **Byte 6..7**: `pressure` (Druck). int16, `raw * 10` Pa (Skalierungsfaktor 1e-1).

### 8. `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID: 45)
*   **DLC**: 8
*   **Byte 0..1**: `v_cell_min` (Niedrigste Zellspannung). uint16, `raw * 0.001` V.
*   **Byte 2..3**: `v_cell_max` (Höchste Zellspannung). uint16, `raw * 0.001` V.
*   **Byte 4**: `soc` (State of Charge). uint8. Skalierung: `raw / 255.0` (entspricht 0-100%).
*   **Byte 5**: `soh` (State of Health). uint8. Skalierung: `raw / 255.0` (entspricht 0-100%).
*   **Byte 6**: `t_cell_max` (Höchste Zelltemperatur). int8. Einheit: °C (direkter Wert).
*   **Byte 7**: `stat` (Status Bitfeld).
    *   `Bit 0`: `is_charging` (Wird gerade geladen?)
    *   `Bit 1`: `is_balancing` (Ist Balancing aktiv?)
    *   `Bit 2`: `is_charge_allowed` (Ist Laden grundsätzlich erlaubt?)
    *   `Bit 3`: `is_charge_ok` (Ist der Ladezustand fehlerfrei? *Wird vom VESC momentan ignoriert*)
    *   `Bits 4..7`: `data_version` (Version des Datensatzes)

### 9. `CAN_PACKET_BMS_STATUS_1` .. `5` (ID: 64 .. 68)
*   **DLC**: 8
*   Ermöglicht den Transport eines bis zu 40 Zeichen langen Status-Strings (null-terminiert). Das VESC leitet diesen nur weiter an VESC Tool für Anzeige/Diagnosezwecke, verarbeitet ihn aber nicht logisch.

## Float32 Auto-Formatierung
Einige Felder nutzen die `buffer_append_float32_auto` Funktion, welche aus der Standard `frexpf` Funktion abgeleitet ist und effektiv 32-Bit IEEE 754 Single-Precision Floats generiert. Sie werden Big Endian übermittelt.

## Bemerkungen & Nachweise
- **Endianness:** Alle multi-byte Felder sind **Big Endian** (wie im gesamten VESC-Ecosystem üblich).
- Alle Definitionen stammen aus `vesc_bms_fw-main/comm_can.c` (`cancom_status_thread`) sowie `bldc-master/bms.c` (`bms_process_can_frame`).
