# Messwerte: Spannung und Strom

Dieses Dokument analysiert den Datenfluss von Spannungs- und Stromwerten vom VESC BMS zum VESC Motorcontroller.

## 1. Gesamt- und Ladespannung (Pack Voltage)

### Datenfluss
1.  **Quelle (BMS):** `bms_if_get_v_tot()` und `bms_if_get_v_charge()` in `vesc_bms_fw-main/comm_can.c` (`cancom_status_thread`).
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_V_TOT` (ID: 38)
    *   **Encoding:** `buffer_append_float32_auto` (32-Bit IEEE 754 Float kompatibel, Big Endian).
3.  **Empfang (VESC):** `bldc-master/bms.c` (`bms_process_can_frame`).
4.  **Interne Speicherung:** `m_values.v_tot` und `m_values.v_charge`.
5.  **Consumer (VESC):**
    *   Wird über `COMM_BMS_GET_VALUES` an das VESC Tool zur Anzeige gesendet.
    *   *Keine funktionale Limitierung* auf Basis der Gesamtspannung durch das BMS-Modul (`m_values.v_tot` fließt nicht in `bms_update_limits` ein). Die VESC-Spannungsabschaltung basiert standardmäßig auf ihrer *eigenen* ADC-Spannungsmessung (`v_in`).

## 2. Zellspannungen (Cell Voltages)

### Datenfluss
1.  **Quelle (BMS):** `bms_if_get_v_cell(index)` in `vesc_bms_fw-main/comm_can.c`.
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_V_CELL` (ID: 41)
    *   **Encoding:** Gemultiplext. 3 Zellen pro Frame (uint16, in mV).
3.  **Empfang (VESC):** `bldc-master/bms.c`.
4.  **Interne Speicherung:** Array `m_values.v_cell[]`.
5.  **Consumer (VESC):**
    *   Ausschließlich Anzeige via VESC Tool (`COMM_BMS_GET_VALUES`).
    *   *Keine funktionale Limitierung* durch die einzelnen Zellspannungen. 

## 3. Min/Max Zellspannung (Cell Min/Max)

### Datenfluss
1.  **Quelle (BMS):** `bms_if_get_v_cell_min()` und `bms_if_get_v_cell_max()`.
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID: 45)
    *   **Encoding:** uint16, mV (raw * 0.001).
3.  **Empfang (VESC):** `bldc-master/bms.c`.
4.  **Interne Speicherung:**
    *   Die absoluten Min/Max Werte über *alle* möglicherweise am Bus befindlichen BMS werden in `m_stat_vcell_min` und `m_stat_vcell_max` (vom Typ `bms_soc_soh_temp_stat`) mitgeführt.
    *   Der letzte gemeldete Wert wird in `m_values.v_cell_min` und `m_values.v_cell_max` gespeichert.
5.  **Consumer & Funktionale Wirkung:**
    *   **Regelung:** `bms_update_limits()` in `bldc-master/bms.c`.
    *   **VMIN (Entlade-Limit):** Wenn `m_stat_vcell_min.v_cell_min` unter `vmin_limit_start` fällt, wird der maximal erlaubte Motor-Eingangsstrom (`i_in_max`) proportional reduziert, bis er bei `vmin_limit_end` 0A erreicht.
    *   **VMAX (Regen-Limit):** Wenn `m_stat_vcell_max.v_cell_max` über `vmax_limit_start` steigt, wird der minimal erlaubte Eingangsstrom (`i_in_min`, negativ, also Brems-/Lade-Strom) proportional in Richtung 0A reduziert, bis er bei `vmax_limit_end` komplett abgeriegelt ist (0A).

## 4. Ströme (Current)

### Datenfluss
1.  **Quelle (BMS):** `bms_if_get_i_in()` (Pack-Strom) und `bms_if_get_i_in_ic()` (IC-Strommessung).
    *   *Vorzeichen:* Positiv (+) = Entladen (Motor verbraucht Strom), Negativ (-) = Laden (Bremsen / Ladegerät).
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_I` (ID: 39)
    *   **Encoding:** 32-Bit Float Auto.
3.  **Empfang (VESC):** `bldc-master/bms.c`.
4.  **Interne Speicherung:** `m_values.i_in` und `m_values.i_in_ic`.
5.  **Consumer (VESC):**
    *   Wird *nur* für die Telemetrie (VESC Tool) via `COMM_BMS_GET_VALUES` verwendet.
    *   *Wichtig:* Die VESC Motorregelung nutzt für Limitierungen **immer ihre eigene** Strommessung. Der vom BMS gemeldete Strom dient lediglich Informations- und Log-Zwecken.
