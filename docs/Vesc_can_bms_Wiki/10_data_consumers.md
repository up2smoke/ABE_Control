# Consumer-Analyse (Wer nutzt die Daten?)

Dieses Dokument listet alle Stellen im VESC-Code auf, die aktiv auf die abgeleiteten BMS-Daten zugreifen.

## 1. Motor Control Limits (`mc_interface.c`)

Die Motorregelung (FOC/BLDC) fragt vor jedem PWM-Zyklus die Limitierungen ab (`mc_interface_update_limits`).

### Call Flow
```text
mc_interface_update_limits()
 └─ bms_update_limits(&lo_in_min, &lo_in_max, conf->l_in_current_min, conf->l_in_current_max)
```

Dies ist der **einzige funktionale Consumer** der BMS-Daten. `bms_update_limits` liest folgende statische Variablen aus `bms.c`:
*   `m_stat_temp_max`
*   `m_stat_soc_min`
*   `m_stat_soc_max` (Aktuell de facto ungenutzt, da für VMAX `m_stat_vcell_max` verwendet wird)
*   `m_stat_vcell_min`
*   `m_stat_vcell_max`

## 2. VESC Tool & GUI Telemetrie (`commands.c`)

Wenn ein Client (z.B. VESC Tool über USB, UART oder Bluetooth) die BMS-Daten sehen möchte, sendet er `COMM_BMS_GET_VALUES`.

### Call Flow
```text
commands_process_packet() -> COMM_BMS_GET_VALUES
 └─ bms_process_cmd()
     ├─ liest m_values.* (Alle Rohdaten wie Spannung, Strom, Temp-Arrays, SOC)
     └─ antwortet mit einem großen Binärpaket
```
Dies ist ein rein passiver Lese-Prozess und hat keinen Einfluss auf das Fahrverhalten.

## 3. LISP-Skripte (`lispif_vesc_extensions.c`)

Custom-Apps, die in der VESC LISP-Umgebung laufen, können auf die BMS-Daten zugreifen.

### Call Flow
```text
LISP: (bms-get-values)
 └─ lispif_vesc_extensions.c: ext_bms_get_values()
     └─ bms_get_values() -> gibt einen Pointer auf m_values zurück
```
Dies ermöglicht Nutzern, eigene Logik basierend auf BMS-Daten zu programmieren (z.B. ein Display anzusteuern oder eigene Warnungen via CAN auszusenden).

## Zusammenfassung
Die strikte Trennung in der Architektur ist bemerkenswert: 
*   **Aktionsdaten** (die den Motor drosseln) werden als globale Minimum/Maximum-Strukturen (`m_stat_*`) vorgehalten und bedienen den Motor-Control-Task.
*   **Telemetriedaten** (Spannungen, Ströme, Zellarrays) verbleiben in der statischen Struktur `m_values` und werden nur auf asynchrone Anfrage nach außen gereicht.
