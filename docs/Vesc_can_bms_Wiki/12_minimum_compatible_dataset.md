# Minimal kompatibler Datensatz (Minimum Compatible Dataset)

Aus der Quellcode-Analyse von `bldc-master/bms.c` ergibt sich ein überraschend kleines Set an tatsächlich notwendigen Daten, das ein Third-Party-BMS (wie Daly, JBD, JK) an den VESC übermitteln muss, damit die BMS-Integration inklusive aller Schutzfunktionen fehlerfrei arbeitet.

Der VESC wertet viele Variablen lediglich als "Dead Data" für die Telemetrie aus, schützt den Motor und die Batterie aber nur basierend auf drei Parametern.

## 1. Zwingend erforderliche Werte (MANDATORY FUNCTIONAL)

Diese Werte müssen übermittelt werden, da sie direkt in die Leistungsbegrenzung (`bms_update_limits`) eingreifen und das System bei Nichtvorhandensein potenziell Schaden nehmen könnte, wenn Limits am VESC konfiguriert sind.

| Parameter | VESC Variable | Funktion | CAN Frame | Byte |
| :--- | :--- | :--- | :--- | :--- |
| **SOC** | `m_stat_soc_min` | Unterspannungs- bzw. Tiefentladeschutz durch Reduktion des Motorstroms. | `ID 45` | Byte 4 |
| **Min Cell Voltage** | `m_stat_vcell_min` | Harter Tiefentladeschutz basierend auf der schwächsten Einzelzelle. | `ID 45` | Byte 0-1 |
| **Max Cell Voltage** | `m_stat_vcell_max` | Überladeschutz (Bremskraftreduzierung), wenn eine Zelle voll ist. Verhindert das Auslösen des harten BMS-Cutoffs beim Rekuperieren. | `ID 45` | Byte 2-3 |
| **Max Temperature** | `m_stat_temp_max` | Thermischer Schutz der Batterie. Regelt Leistung bei Hitze ab. | `ID 45` | Byte 6 |

*Erstaunlich:* Alle zwingend für die Regelung benötigten Daten befinden sich in einem einzigen CAN-Frame (`CAN_PACKET_BMS_SOC_SOH_TEMP_STAT`, ID 45)!

## 2. Optionale Werte (FUNCTIONALLY DEAD / TELEMETRY ONLY)

Die folgenden Werte lösen im VESC **keine** automatische Schutzfunktion aus. Sie werden ausschließlich an angeschlossene Apps (VESC Tool, LISP-Displays, Metr, etc.) weitergereicht.

*   Pack Voltage (`v_tot`, `v_charge`)
*   Pack Current (`i_in`)
*   SOH (State of Health)
*   Kapazitätszähler (Ah, Wh, Charge Total, Discharge Total)
*   Alle individuellen Zellspannungen (Array `v_cell[]`)
*   Alle individuellen Temperaturen (Array `temps_adc[]`)
*   Balancing Status-Bits (welche Zelle wird gebalanced)
*   BMS Status Strings

## 3. Ungenutzte Flags (DEAD FLAGS)

*   `is_charging`
*   `is_balancing`
*   `is_charge_allowed`
*   `is_charge_ok`

Diese Bits (Byte 7 in ID 45) werden geparst, aber vom VESC (in C) ignoriert.

## Fazit für Gateway-Entwickler
Wenn die Systemressourcen (z.B. CAN-Bus-Bandbreite, RAM oder CPU auf dem ESP32) extrem limitiert sind, reicht es **völlig aus, nur den Frame 45 mit 1-5 Hz zu senden**, damit der VESC sicher in Verbindung mit dem Third-Party-BMS betrieben werden kann. 

Es empfiehlt sich jedoch, Frame 38 (Gesamtspannung) und 39 (Strom) zumindest mit 1 Hz zu senden, damit der Nutzer im VESC Tool eine Plausibilitätsprüfung vornehmen kann.
