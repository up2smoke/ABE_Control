# Messwerte: Ladezustand (SOC) und Kapazität

Dieses Dokument beleuchtet den Umgang des VESC mit dem Ladezustand und den Kapazitätszählern (Ah / Wh) des BMS.

## 1. State of Charge (SOC)

### Datenfluss
1.  **Quelle (BMS):** `bms_if_get_soc()` (üblicherweise 0.0 - 1.0)
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID: 45)
    *   **Encoding:** uint8, formatiert als `raw / 255.0`.
3.  **Empfang (VESC):** `bldc-master/bms.c`.
4.  **Interne Speicherung:**
    *   Der minimalste sowie der maximalste gemeldete SOC (über alle angeschlossenen BMS) werden in `m_stat_soc_min` und `m_stat_soc_max` gespeichert.
    *   Der letzte aktuelle SOC-Wert wird in `m_values.soc` gespeichert.
5.  **Consumer & Funktionale Wirkung:**
    *   **Regelung:** `bms_update_limits()` in `bldc-master/bms.c`.
    *   **Leistungsreduktion:** Ist das Limit-Feature für den SOC aktiviert (`m_conf.limit_mode`), drosselt der VESC die Leistungsabnahme in Abhängigkeit vom **geringsten gemeldeten SOC** (`m_stat_soc_min`). 
    *   Fällt der SOC unter `soc_limit_start`, wird der Eingangsstrom des Motors proportional gedrosselt. Erreicht oder unterschreitet der SOC `soc_limit_end`, wird die Leistung (Entladestrom) komplett auf 0A geregelt (Shutdown).
    *   *Anzeige:* Übermittlung an das VESC Tool zur Visualisierung.

## 2. State of Health (SOH)

### Datenfluss
1.  **Quelle (BMS):** `bms_if_get_soh()`
2.  **CAN-Übertragung:**
    *   **Frame:** `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID: 45)
    *   **Encoding:** uint8, `raw / 255.0`.
3.  **Empfang (VESC):** `bldc-master/bms.c`.
4.  **Interne Speicherung:** `m_values.soh`.
5.  **Consumer:**
    *   Ausschließlich Anzeige via VESC Tool (`COMM_BMS_GET_VALUES`).
    *   Keine funktionale Auswirkung.

## 3. Kapazität und Zähler (Ah / Wh)

Das VESC-BMS sendet mehrere Zählerstände, um entnommene und eingeladene Kapazität zu verfolgen.

### Aktuelle Zyklus-Zähler (Ah / Wh)
*   **Frame:** `CAN_PACKET_BMS_AH_WH` (ID: 40)
*   **Encoding:** 32-Bit Float Auto.
*   **Speicherung:** `m_values.ah_cnt`, `m_values.wh_cnt`.

### Totale Ladezähler (Ah / Wh)
*   **Frame:** `CAN_PACKET_BMS_AH_WH_CHG_TOTAL` (ID: 53)
*   **Encoding:** 32-Bit Float Auto.
*   **Speicherung:** `m_values.ah_cnt_chg_total`, `m_values.wh_cnt_chg_total`.

### Totale Entladezähler (Ah / Wh)
*   **Frame:** `CAN_PACKET_BMS_AH_WH_DIS_TOTAL` (ID: 54)
*   **Encoding:** 32-Bit Float Auto.
*   **Speicherung:** `m_values.ah_cnt_dis_total`, `m_values.wh_cnt_dis_total`.

### Consumer
Die gesamten Kapazitätszähler werden im VESC **nicht für Regelzwecke** herangezogen. Sie werden über `COMM_BMS_GET_VALUES` direkt an das VESC Tool (oder andere LISP-Anwendungen/UIs via `bms_get_values()`) zur reinen Anzeige weitergereicht.
