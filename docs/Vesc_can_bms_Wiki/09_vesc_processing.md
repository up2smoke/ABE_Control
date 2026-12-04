# VESC-Verarbeitung (Processing)

In diesem Dokument wird die Trace-Tabelle für alle empfangenen BMS-Werte im VESC dargestellt.

| BMS-Wert | Empfangsfunktion | Interne Variable | Consumer | Effekt |
| :--- | :--- | :--- | :--- | :--- |
| **Pack Voltage** | `bms_process_can_frame` (`ID: 38`) | `m_values.v_tot` | VESC Tool, LISP | Anzeige, Logging. *Kein funktionaler Effekt*. VESC nutzt die eigene `v_in` zur Abschaltung. |
| **Charge Voltage** | `bms_process_can_frame` (`ID: 38`) | `m_values.v_charge` | VESC Tool, LISP | Anzeige. |
| **Pack Current** | `bms_process_can_frame` (`ID: 39`) | `m_values.i_in` | VESC Tool, LISP | Anzeige. *Kein funktionaler Effekt*. VESC nutzt eigenen Shunt-Strom. |
| **Capacity (Ah/Wh)** | `bms_process_can_frame` (`ID: 40`, `53`, `54`) | `m_values.ah_cnt` etc. | VESC Tool, LISP | Anzeige. |
| **Cell Voltages** | `bms_process_can_frame` (`ID: 41`) | `m_values.v_cell[]` | VESC Tool, LISP | Anzeige. |
| **Balancing Status** | `bms_process_can_frame` (`ID: 42`) | `m_values.bal_state[]` | VESC Tool, LISP | Anzeige. |
| **Temperatures** | `bms_process_can_frame` (`ID: 43`, `44`) | `m_values.temps_adc[]`, `temp_hum`, etc. | VESC Tool, LISP | Anzeige. |
| **Min Cell Voltage** | `bms_process_can_frame` (`ID: 45`) | `m_stat_vcell_min.v_cell_min` | `bms_update_limits` | **Funktional:** Drosselt den Entladestrom auf 0A, wenn Zelle zu leer ist (`vmin_limit_end`). |
| **Max Cell Voltage** | `bms_process_can_frame` (`ID: 45`) | `m_stat_vcell_max.v_cell_max` | `bms_update_limits` | **Funktional:** Drosselt den Ladestrom (Rekuperation) auf 0A, wenn Zelle zu voll ist (`vmax_limit_end`). |
| **Max Temperature** | `bms_process_can_frame` (`ID: 45`) | `m_stat_temp_max.t_cell_max` | `bms_update_limits` | **Funktional:** Drosselt Motorstrom auf 0A bei Überhitzung (`t_limit_end`). |
| **SOC** | `bms_process_can_frame` (`ID: 45`) | `m_stat_soc_min.soc` | `bms_update_limits`, VESC Tool | **Funktional:** Drosselt Entladestrom bei niedrigem SOC. |
| **Status Flags** | `bms_process_can_frame` (`ID: 45`) | `m_values.is_charge_allowed` etc. | VESC Tool, LISP | Anzeige. *Kein funktionaler Effekt*. VESC ignoriert dies für die Abschaltung. |
| **BMS Status Strings** | `bms_process_can_frame` (`ID: 64-68`) | `m_values.status` | VESC Tool | Anzeige. |
