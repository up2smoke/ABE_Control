# Warnungen und Schutzfunktionen (Warnings & Protections)

Dieses Dokument untersucht, wie Warnungen und Schutzabschaltungen zwischen BMS und VESC kommuniziert werden und welche Aktionen sie auslösen.

## Zentrale Erkenntnis: "Raw Data over Flags"

Eine detaillierte Code-Analyse des VESC Firmware-Repositories (`bldc-master/bms.c`) offenbart eine sehr wichtige Design-Entscheidung:

**Die VESC Motorregelung reagiert NICHT auf spezifische Fehler- oder Schutz-Flags (Bits) eines BMS.**

Stattdessen übermittelt das BMS rohe Messdaten (Spannungen, SOC, Temperaturen) an den VESC. Der VESC berechnet daraus intern, ob und wie stark die Motorleistung gedrosselt werden muss. 

## Untersuchung der Status-Bits

Im Frame `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID 45) überträgt das BMS einige Status-Bits:
*   `is_charging`
*   `is_balancing`
*   `is_charge_allowed`
*   `is_charge_ok`

### Data Flow / Tracking
1.  **Empfang:** `bms_process_can_frame()` parst diese Bits.
2.  **Speicherung:** Werden in der Struktur `m_values` abgelegt.
3.  **Consumer / Aktion:** 
    *   Werden über `COMM_BMS_GET_VALUES` an das VESC Tool zur Anzeige gesendet.
    *   Können von LISP-Skripten (Custom Apps) über `bms_get_values()` abgefragt werden.
    *   **Funktionale Auswirkung:** **KEINE**. Die VESC C-Firmware (insbesondere die Limit-Berechnung in `mc_interface.c`) ignoriert diese Bits vollständig. Selbst wenn `is_charge_allowed` auf `0` (False) steht, schaltet der VESC die Rekuperation *nicht* von sich aus ab.

## Tatsächlicher Schutzmechanismus: Analoges Derating

Der tatsächliche Schutz der Batterie wird vom VESC durch "Analoges Derating" (Leistungsreduktion) vorgenommen. Dieser Mechanismus ist in `bms_update_limits()` implementiert und wird im Hauptregelkreis (`mc_interface.c`) aufgerufen.

Das Derating basiert auf drei Parametern:
1.  **Temperatur:** Wenn `t_cell_max` den Schwellwert `t_limit_start` überschreitet.
2.  **State of Charge (SOC):** Wenn `soc` den Schwellwert `soc_limit_start` unterschreitet.
3.  **Zellspannung:**
    *   **VMIN:** Wenn `v_cell_min` unter `vmin_limit_start` fällt (Reduktion des Entladestroms).
    *   **VMAX:** Wenn `v_cell_max` über `vmax_limit_start` steigt (Reduktion des Ladestroms / Rekuperation).

Sobald einer dieser Werte seinen konfigurierten `_end` Schwellwert erreicht, wird der entsprechende Strom (Lade- oder Entladestrom) hart auf 0A gesetzt.

## Fazit für Gateway-Entwickler
Ein Gateway muss sich keine Mühe geben, proprietäre BMS-Fehlercodes in VESC-spezifische Bits zu übersetzen, da der VESC diese auf C-Ebene gar nicht auswertet. Es ist **zwingend erforderlich**, dass das Gateway die korrekten Zellspannungen, Temperaturen und den SOC übermittelt, da der VESC seinen Schutzmechanismus ausschließlich auf Basis dieser Rohdaten durchführt.
