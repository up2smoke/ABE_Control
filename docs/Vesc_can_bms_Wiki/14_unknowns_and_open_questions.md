# Unklarheiten und offene Fragen (Unknowns & Open Questions)

Dieses Dokument fasst Erkenntnisse zusammen, die durch den Code nicht abschließend zu 100% geklärt werden konnten, oder die für eine Gateway-Implementierung noch evaluiert werden müssen.

## 1. Float32 Auto Skalierung Edge-Cases (STRONGLY IMPLIED)
Die VESC-eigene `buffer_append_float32_auto`-Funktion hat Edge-Cases bei der Behandlung von subnormalen Zahlen:
```c
if (fabsf(number) < 1.5e-38) {
    number = 0.0;
}
```
*   **Frage:** Wirft dies Performance- oder Rundungsprobleme auf einem ESP32 Gateway auf, wenn das ESP32 Float-Format minimal von der IEEE-Standard-Erwartung des VESC abweicht?
*   **Annahme:** Da `frexpf` eine Standard-C-Bibliotheksfunktion ist, sollte sie auf dem ESP32 identisch arbeiten wie auf dem STM32 des VESC.

## 2. CAN Extended ID Controller ID Maskierung (CONFIRMED)
Die BMS-CAN-ID setzt sich zusammen aus `id | (PACKET_ID << 8)`.
Der VESC-Code prüft beim Empfang in `bms_process_can_frame`:
```c
uint8_t id = can_id & 0xFF;
if (id == m_values.can_id || m_values.can_id == -1 || UTILS_AGE_S(m_values.update_time) > MAX_CAN_AGE_SEC) {
    m_values.can_id = id;
    ...
```
*   **Erkenntnis:** Der VESC "loggt" sich auf die erste Controller-ID ein, die er sieht, und ignoriert danach alle anderen, bis die erste ID in einen Timeout läuft (> 2.0s).
*   **Frage:** Was passiert, wenn zwei BMS am Bus sind?
*   **Antwort:** Nur die Limiting-Werte (`m_stat_temp_max`, `m_stat_soc_min`, etc.) werden über *alle* IDs hinweg mitgeschrieben (Minimum/Maximum-Suche). Die Telemetrie-Daten (`m_values`) springen im Falle von zwei BMS eventuell hin und her, oder der VESC bleibt auf dem zuerst empfangenen BMS, bis es ausfällt. Ein Gateway sollte also zwingend nur eine statische, feste ID (z.B. `10`) auf dem Bus verwenden.

## 3. `is_charge_ok` Status Bit (CONFIRMED DEAD)
Das Bit `is_charge_ok` in `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` wird vom VESC zwar geparst:
```c
msg.is_charge_ok = (stat >> 3) & 1; // Hinweis: Code parst data_version bei Bit 4.
```
*   **Status:** Es wird in den Limits von `bms_update_limits()` nicht referenziert.
*   **Offene Frage:** Hat es in zukünftigen VESC-Versionen (oder in Beta-Versionen für VESC-Charger) eine Bedeutung? Derzeit kann es auf `1` gesetzt bleiben.

## 4. `CAN_PACKET_BMS_BAL` Padding (CONFIRMED)
Der VESC überträgt den Balancing-State für bis zu 48 Zellen über 6 Bytes in `CAN_PACKET_BMS_BAL`.
*   **Offene Frage:** Wenn ein JBD-BMS nur 16 Zellen hat, müssen die restlichen Bits zwingend `0` sein?
*   **Antwort:** Ja, da der VESC `cell_num` mitschickt und in `bms_process_can_frame` nur so viele Bits liest, wie `cell_num` vorgibt. Der Rest der 6 Bytes kann `0` sein.
