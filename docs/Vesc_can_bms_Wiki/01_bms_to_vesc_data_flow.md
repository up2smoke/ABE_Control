# Data Flow: Von der Quelle bis zum Shutdown

Dieses Dokument skizziert den vollständigen Fluss für zwei repräsentative Messwerte: SOC (für die Drosselung beim Entladen) und VMAX (für die Drosselung der Rekuperation).

## Beispiel 1: SOC unterschreitet das Limit

1.  **Erfassung:** Das BMS (z.B. JBD) liest 10% SOC.
2.  **Gateway:** 
    *   Der ESP32 empfängt via Bluetooth vom BMS `SOC = 10`.
    *   Das Common Data Model aktualisiert `soc = 10`.
3.  **CAN Encoding:** 
    *   Das Gateway kodiert 10% in `raw = 10 / 100 * 255 = 25`.
    *   `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID 45) wird generiert. Byte 4 wird auf `0x19` (25) gesetzt.
4.  **CAN Transport:** 
    *   Die Nachricht wird auf den CAN-Bus gelegt.
5.  **VESC Empfang:**
    *   `bldc-master/bms.c` `bms_process_can_frame()` wird durch einen CAN-Interrupt getriggert.
    *   Erkennt ID 45. Parst Byte 4 zurück auf `0x19 / 255.0 = 0.098` (ca. 10%).
    *   Vergleicht 10% mit dem bisher niedrigsten SOC in `m_stat_soc_min`. 10% gewinnt.
6.  **Motor Control Zyklus:**
    *   Der nächste PWM/FOC-Zyklus startet, ruft `mc_interface_update_limits()` auf.
    *   `mc_interface` hat im Setup z.B. `soc_limit_start = 20%` und `soc_limit_end = 5%` konfiguriert.
7.  **Derating-Berechnung (`bms_update_limits`):**
    *   Ist 10% > 20%? Nein.
    *   Ist 10% < 5%? Nein.
    *   `utils_map()` berechnet die Drosselung linear. Da 10% zu einem Drittel zwischen 5% und 20% liegt, wird der erlaubte Entladestrom auf 33% des normalen Limits reduziert.
8.  **Auswirkung:**
    *   Der VESC-Motor zieht statt maximal z.B. 100A nur noch 33A. Der Fahrer spürt einen Leistungsverlust.

## Beispiel 2: Überladung (VMAX überschritten)

1.  **Erfassung:** Das BMS registriert an einer Zelle 4.25V.
2.  **Gateway:**
    *   Liest Zellspannungen. Berechnet das Maximum: `v_cell_max = 4.25V`.
3.  **CAN Encoding:**
    *   `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` (ID 45) wird generiert.
    *   Byte 2 und 3 werden auf `4.25 / 0.001 = 4250` (`0x109A`) gesetzt (Big Endian).
4.  **VESC Empfang:**
    *   `bms_process_can_frame()` extrahiert `v_cell_max` (4.25V) in `m_stat_vcell_max`.
5.  **Derating-Berechnung (`bms_update_limits`):**
    *   Der VESC hat konfiguriert: `vmax_limit_start = 4.15V`, `vmax_limit_end = 4.25V`.
    *   Der VESC sieht: 4.25V erreicht den `_end` Schwellwert.
6.  **Auswirkung:**
    *   Der minimal erlaubte Eingangsstrom `i_in_min` (welcher beim Bremsen negativ ist und die Batterie lädt) wird hart auf `0.0A` gesetzt.
    *   Die elektrische Bremse (Rekuperation) wird sofort abgeschaltet. Der Fahrer muss mechanisch bremsen, um die Batterie nicht zu überladen und das BMS nicht zu provozieren, die Lade-MOSFETs hart abzuwerfen (was Spannungsspitzen erzeugen könnte, die den VESC zerstören).
