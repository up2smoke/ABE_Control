# BMS Status vs. VESC Fault-System

Dieses Dokument beleuchtet die Grenze zwischen BMS-Fehlern und dem VESC-eigenen Fault-System.

## Untersuchung der Fault-Codes
Im Repository `vesc_bms_fw-main` existiert ein Enum für BMS-Fehler (`datatypes.h`):
```c
typedef enum {
	FAULT_CODE_NONE = 0,
	FAULT_CODE_CHARGE_OVERCURRENT,
	FAULT_CODE_CHARGE_OVERTEMP,
	FAULT_CODE_HUMIDITY,
	NBR_OF_FAULT_CODES,
} bms_fault_code;
```

### Datenfluss & Auswertung
Unsere Analyse des Codes zeigt jedoch eindeutig:
1.  **Keine Übertragung:** Es existiert kein CAN-Packet (Frame), das diese spezifischen BMS-Fault-Codes an den VESC übermittelt.
2.  **Keine Generierung im VESC:** Die VESC-Motorregelung (`bldc-master`) generiert selbst **keine** eigenen Fehlercodes (wie `FAULT_CODE_OVER_TEMP_FET` oder ähnliche interne VESC-Fehler) als direkte Reaktion auf schlechte BMS-Werte.

Ein entsprechender Code-Schnipsel in `bldc-master/bms.c` zeigt, dass die Idee zur Generierung von VESC-Fehlern aufgrund von BMS-Daten angedacht, aber deaktiviert wurde:
```c
// Maybe add fault code?
// mc_interface_fault_stop(FAULT_CODE_OVER_TEMP_FET, false, false);
```

## Trennung der Systeme
*   **VESC Fault-System:** Das VESC Fault-System (welches das rote Blinken der LED und einen vollständigen Motorstopp verursacht) reagiert ausschließlich auf VESC-interne Ereignisse (z.B. Hardware-Overcurrent am Shunt, Sensor-Fehler, Überhitzung der eigenen MOSFETs).
*   **BMS Status-System:** Das BMS-System im VESC operiert asynchron und "weicher". Es erzwingt keinen harten System-Fault, sondern modifiziert (wie in `06_warnings_protections.md` beschrieben) kontinuierlich die maximal erlaubten Motorströme (`lo_in_max`, `lo_in_min`). Wenn ein kritischer Zustand vom BMS gemeldet wird (z.B. Zelle leer), regelt der VESC die Leistung sanft (oder schlussendlich hart) auf 0, **ohne** dabei in den Status `FAULT` zu wechseln.

## Fazit
Ein BMS-Fehler wird niemals zu einem VESC-Fehler. Das VESC-System verlässt sich auf die Leistungsreduzierung auf 0A, um auf BMS-Grenzwerte zu reagieren, hält das System aber weiterhin funktionstüchtig (ohne Fault-State), sodass z.B. bei Besserung der Werte die Fahrt nahtlos fortgesetzt werden kann.
