# Spezifikation: Bluetooth → CAN Gateway (JBD/ANT/Daly zu VESC)

Dieses Dokument liefert die genaue Spezifikation für einen Mikrocontroller (z.B. ESP32), der per Bluetooth (BLE) Daten von einem Third-Party-BMS empfängt und diese als VESC-kompatibles CAN-Protokoll aussendet.

## Architektur
Das Gateway muss als Vermittler auftreten.
1. Es verbindet sich zyklisch mit dem BMS (Bluetooth/BLE).
2. Es parst die BMS-spezifischen Register (z.B. über JBD-Protokoll) in ein `Common Data Model`.
3. Es encodiert das `Common Data Model` in die VESC-CAN-Pakete und sendet sie asynchron (ohne Request seitens VESC) auf den Bus.

## CAN Hardware Setup
*   **Baudrate:** 500 kBit/s (Standard VESC), idealerweise konfigurierbar (125k, 250k, 500k, 1M).
*   **ID Typ:** Extended ID (29 Bit).
*   **Sendeintervall (Heartbeat):** Mindestens `1 Hz` (jede Sekunde). VESC erwartet Aktualisierungen innerhalb von 2.0 Sekunden (Timeout), sonst wird das BMS vom VESC temporär ignoriert. `2 Hz` bis `5 Hz` wird für kritische Regeldaten (SOC, Temperatur) empfohlen.

## Zu sendende CAN-Frames (Extended)

Eine CAN-Nachrichten-ID im VESC-Protokoll setzt sich zusammen aus:
`CAN_ID = (CONTROLLER_ID) | (CAN_PACKET_ID << 8)`

Die `CONTROLLER_ID` ist die ID des sendenden Gateways am CAN-Bus (sollte im Gateway frei wählbar sein, Default z.B. `10` oder `255`).

### 1. Pflicht-Frame: `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (Packet ID: 45 / 0x2D)
Ohne diesen Frame funktioniert keine VESC-Schutzabschaltung.

*   **CAN ID:** `(Gateway_ID) | (0x2D << 8)`
*   **DLC:** 8
*   **Byte 0-1:** Schwächste Zellspannung. Big Endian. `uint16_t( voltage_volts * 1000.0 )`
*   **Byte 2-3:** Stärkste Zellspannung. Big Endian. `uint16_t( voltage_volts * 1000.0 )`
*   **Byte 4:** State of Charge (SOC). `uint8_t( soc_percent * 2.55 )`
*   **Byte 5:** State of Health (SOH). `uint8_t( soh_percent * 2.55 )` (Optional: 255 (100%) senden, wenn SOH vom BMS nicht geliefert wird).
*   **Byte 6:** Höchste Temperatur (Zelle/FET). `int8_t( temp_celsius )`
*   **Byte 7:** Status Flags. Empfehlung: 
    *   Bit 0 = 1 (Laden) oder 0
    *   Bit 1 = 1 (Balancing aktiv) oder 0
    *   Bit 2 = 1 (Charge Allowed - Lade MOSFET an) oder 0
    *   *Hinweis: Der VESC verlässt sich für Schutzabschaltungen nicht auf diese Bits, sondern auf die obigen analogen Werte.*

### 2. Dringend empfohlener Frame: `CAN_PACKET_BMS_V_TOT` (Packet ID: 38 / 0x26)
Für die Anzeige im VESC Tool.

*   **CAN ID:** `(Gateway_ID) | (0x26 << 8)`
*   **DLC:** 8
*   **Byte 0-3:** Gesamtspannung der Batterie (`v_tot`). Big Endian. Kodiert als 32-Bit Float Auto (siehe `buffer_append_float32_auto` in der VESC Firmware).
*   **Byte 4-7:** Spannung am Ladeport (`v_charge`). Big Endian. 32-Bit Float Auto. (Optional: 0.0 senden, wenn vom BMS nicht erfasst).

### 3. Empfohlener Frame: `CAN_PACKET_BMS_I` (Packet ID: 39 / 0x27)
Für die Stromanzeige.

*   **CAN ID:** `(Gateway_ID) | (0x27 << 8)`
*   **DLC:** 8
*   **Byte 0-3:** Batteriestrom (`i_in`). Big Endian. 32-Bit Float Auto.
    *   **ACHTUNG Vorzeichen:** Im VESC-Ökosystem bedeutet positiv (`+`) Entladen (Strom fließt in den Motor) und negativ (`-`) Laden (Strom fließt in die Batterie). Die meisten externen BMS verwenden die umgekehrte Konvention. Das Gateway muss dies inventieren!
*   **Byte 4-7:** BMS IC Strom (`i_in_ic`). Big Endian. 32-Bit Float Auto. (Identisch zu `i_in` senden, wenn es keinen zweiten Sensor gibt).

### 4. Optionale Telemetrie-Frames
Für vollständige Kompatibilität und Zell-Diagnose im VESC Tool sollten folgende Frames ebenfalls periodisch (z.B. `0.5 Hz`) gesendet werden:
*   `CAN_PACKET_BMS_AH_WH` (ID 40): Für Verbrauchsanzeige.
*   `CAN_PACKET_BMS_V_CELL` (ID 41): Sendet das Array aller Zellspannungen (3 Zellen pro Frame gemultiplext über `ofs`).
*   `CAN_PACKET_BMS_TEMPS` (ID 43): Sendet die individuellen Temperatursensoren (3 pro Frame).

## C-Implementierungs-Hinweis für `float32_auto`
Das Gateway muss die VESC-spezifische Float-Kodierung implementieren, da Standard `memcpy(&float, buffer)` nicht funktioniert!
Die Implementierung (angelehnt an `frexpf`) findet sich im VESC-Code in `util/buffer.c: buffer_append_float32_auto`. Diese muss 1:1 in das Gateway (ESP32) übernommen werden.

## Default-Werte für nicht verfügbare BMS-Daten
Da manche Drittanbieter-BMS nicht alle Daten liefern, sollte das Gateway folgende Defaults einsetzen:
*   `v_charge` -> Identisch zu `v_tot` setzen.
*   `i_in_ic` -> Identisch zu `i_in` setzen.
*   `soh` -> 100% (255) setzen.
*   `is_charge_allowed` -> 1 setzen, außer das BMS meldet explizit einen Fehler (Charge MOSFET disabled).
