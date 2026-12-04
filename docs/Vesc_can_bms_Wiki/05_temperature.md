# Messwerte: Temperatur

Dieses Dokument beleuchtet, wie Temperaturwerte vom BMS übermittelt und vom VESC verarbeitet werden.

## 1. Multiplexed Sensor-Temperaturen (Zell-/BMS-Sensoren)

### Datenfluss
1.  **Quelle (BMS):** `bms_if_get_temp(sensor_id)`. Erfasst eine beliebige Anzahl von Temperaturfühlern (typischerweise an den Zellen und am BMS-Board platziert).
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_TEMPS` (ID: 43)
    *   **Encoding:** Gemultiplext, bis zu 3 Sensoren pro Frame. Werte als int16, Skalierung: `raw * 0.01` °C.
3.  **Empfang (VESC):** `bldc-master/bms.c`.
4.  **Interne Speicherung:** Abgelegt im Array `m_values.temps_adc[]`. Die Anzahl der Sensoren wird in `m_values.temp_adc_num` gespeichert.
5.  **Consumer:**
    *   Diese spezifischen Sensor-Werte dienen im VESC *ausschließlich der Anzeige* (Telemetrie via `COMM_BMS_GET_VALUES`).
    *   Es gibt keine direkte funktionale Verknüpfung der einzelnen Array-Werte mit der Regelung.

## 2. Höchste gemessene Temperatur (Max Temperature)

Da das Iterieren über Arrays für Schutzfunktionen fehleranfällig und ineffizient sein kann, liefert das BMS zusätzlich die höchste gemessene Temperatur gesondert in einem priorisierten Status-Frame.

### Datenfluss
1.  **Quelle (BMS):** `HW_TEMP_CELLS_MAX()` - Das BMS berechnet selbständig die maximal vorliegende Temperatur.
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID: 45)
    *   **Encoding:** Byte 6 (`t_cell_max`). int8, Einheit: 1 °C (keine Skalierung).
3.  **Empfang (VESC):** `bldc-master/bms.c`.
4.  **Interne Speicherung:** 
    *   Der VESC ermittelt den globalen Maximalwert über alle BMS (`m_stat_temp_max`).
    *   Der letzte bekannte Maximalwert des primären BMS landet in `m_values.temp_max_cell`.
5.  **Consumer & Funktionale Wirkung:**
    *   **Regelung:** `bms_update_limits()` in `bldc-master/bms.c`.
    *   **Leistungsreduktion:** Ist der Temperaturschutz (`limit_mode`) aktiviert, wird ab einer Temperatur von `t_limit_start` der maximale Eingangs- sowie Rückspeisestrom (Lade-/Entladestrom) proportional gedrosselt. 
    *   **Shutdown:** Überschreitet `m_stat_temp_max.t_cell_max` den Wert `t_limit_end`, wird der Strom komplett auf 0A gesetzt (die Motorregelung greift hier hart durch).
    *   *Bemerkung:* Es wird aktuell kein expliziter VESC Fault Code (wie z.B. `FAULT_CODE_OVER_TEMP_FET`) generiert, wenn das BMS wegen Übertemperatur abschaltet. Der Code zeigt an, dass dies einkommentiert war, aber standardmäßig deaktiviert ist. Es findet "nur" eine Reduktion des Motor-Limits statt.

## 3. Zusätzliche Temperaturen (Luftfeuchte-/Druck-/IC-Sensor)

*   Das BMS kann Temperaturwerte eines Humiditätssensors (`temp_hum`), des BMS-ICs (`temp_ic`) und des Drucksensors übermitteln (`CAN_PACKET_BMS_HUM`).
*   Diese Werte werden in `m_values.temp_hum` und `m_values.temp_ic` gespeichert.
*   **Funktionale Wirkung:** Keine. Sie sind reine Telemetrie für das VESC Tool.
