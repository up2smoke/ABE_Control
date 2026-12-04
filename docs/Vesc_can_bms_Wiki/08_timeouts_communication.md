# Timeout- und Kommunikationsverhalten

Dieses Dokument beschreibt das Verhalten des VESC bei einem Ausfall der CAN-Kommunikation zum BMS.

## Erkennung von Kommunikationsverlust

Das VESC-System nutzt einen zeitbasierten Timeout-Mechanismus für jede vom BMS empfangene Variable.
In `bldc-master/bms.c` ist eine Konstante definiert:
```c
#define MAX_CAN_AGE_SEC 2.0
```

Jedes Mal, wenn ein BMS CAN-Frame (wie z.B. `CAN_PACKET_BMS_SOC_SOH_TEMP_STAT` oder `CAN_PACKET_BMS_V_TOT`) empfangen wird, aktualisiert der VESC den Zeitstempel (`rx_time` bzw. `update_time`) der zugehörigen Datenstruktur auf die aktuelle Systemzeit (`chVTGetSystemTimeX()`).

## Reaktion auf Timeouts

Bevor das VESC-System in `bms_update_limits()` die Motorströme basierend auf den BMS-Schutzfunktionen (Temperatur, SOC, VMIN, VMAX) drosselt, ruft es eine Hilfsfunktion auf:

```c
static void disable_on_timeout(volatile bms_soc_soh_temp_stat *stat) {
	if (UTILS_AGE_S(stat->rx_time) > MAX_CAN_AGE_SEC) {
		stat->id = -1;
	}
}
```

Diese Funktion überprüft das Alter (`UTILS_AGE_S`) der empfangenen Daten. Ist die letzte Nachricht älter als 2.0 Sekunden, wird die Struktur durch das Setzen der ID auf `-1` "deaktiviert".

### Funktionale Auswirkung (Fail-Safe)
Wenn eine Schutzstruktur (z.B. `m_stat_soc_min` oder `m_stat_temp_max`) aufgrund eines Timeouts deaktiviert wurde (`id == -1`), überspringt der VESC die Limit-Berechnung für diesen spezifischen Wert in `bms_update_limits()`.

Dies bedeutet: **Es findet kein automatischer Shutdown (0A) statt, wenn das BMS ausfällt!**
Stattdessen ignoriert das VESC die BMS-Eingriffsgrenzen und fährt mit den standardmäßigen VESC-Limits fort, die im Setup konfiguriert wurden.

Das Design wählt hier bewusst die Vermeidung einer Gefahrensituation (ein plötzlicher Motorausfall auf der Straße durch einen Wackelkontakt am CAN-Bus) gegenüber einem potenziellen Batterieschaden.

### Erholung (Recovery)
Da das System keinen gelatchten Fault-Zustand besitzt, "erholt" sich das System bei Wiederaufnahme der Kommunikation sofort und wendet ab dem Empfang der nächsten gültigen CAN-Nachricht wieder die BMS-Grenzwerte an. Es bedarf keines Resets oder Neustarts.
