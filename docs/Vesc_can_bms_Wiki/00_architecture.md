# System-Architektur: BMS zu VESC

Dieses Dokument beschreibt die Gesamtarchitektur des Datenpfads von einem beliebigen BMS über CAN zur VESC-Motorregelung.

## Architekturübersicht

Die VESC-Architektur definiert eine strikte Abstraktion zwischen der Motorregelung (VESC) und dem Batteriemanagement (BMS). Das BMS agiert als eigenständiger Sensor-/Aktor-Knoten am CAN-Bus, während der VESC als Master fungiert, der die Messwerte empfängt, in seiner internen Telemetrie bereitstellt und zum Eigenschutz Limits daraus berechnet.

```mermaid
graph TD
    subgraph "Zukünftiges Gateway (ESP32/BLE)"
        B[Third-Party BMS (JBD, ANT, Daly, etc.)] -- Bluetooth (BLE) --> P[BMS Protocol Parser]
        P -- Raw Data --> C[Common BMS Data Model]
        C -- Scaling & Formatting --> E[VESC CAN Encoder]
    end

    subgraph "VESC Motor Controller (bldc-master)"
        E -- "CAN Bus (Extended ID)" --> R[VESC CAN Receiver]
        R -- "bms_process_can_frame()" --> M[m_values & m_stat_*]
        
        M -- "bms_update_limits()" --> L[Motor Control Limits]
        L -- "mc_interface" --> Motor[Motor Output]
        
        M -- "COMM_BMS_GET_VALUES" --> GUI[VESC Tool / Telemetry]
        M -- "bms_get_values()" --> LISP[LISP Custom Apps]
    end
```

## Rollenverteilung
1.  **BMS (Gateway):** Sammelt Spannungen, Ströme und Temperaturen von der Hardware. Hat die Hoheit über den Zustand der Batterie. Es schickt die Daten **aktiv** in festgelegten Intervallen (typischerweise 1-5 Hz) via CAN Broadcast an den VESC.
2.  **VESC (Motorregelung):** Empfängt passiv. Bewertet die eingehenden Messwerte anhand eigener konfigurierter Limits (z.B. maximale Rekuperationsspannung, minimale Zellspannung, maximale Zelltemperatur). 

## Wichtige Design-Prinzipien

1.  **Analoges Derating statt harter Flags:** Der VESC schaltet bei Fehlern nicht stumpf ab, wenn ein "Error-Flag" vom BMS kommt. Das BMS schickt die analogen Zellwerte. Wenn die Spannung einen Schwellwert erreicht, dimmt der VESC den Strom sanft auf 0.
2.  **Stateless Receiver:** Das VESC-BMS-System im VESC besitzt keine komplexe State-Machine, in der ein Fehler erst manuell zurückgesetzt werden muss. Werden für 2.0 Sekunden keine CAN-Nachrichten mehr empfangen, fallen die empfangenen Werte aus dem Timeout und das VESC-BMS-Derating wird deaktiviert (es greifen wieder die Hardware-Limits des VESC selbst). Kommen danach wieder gültige Werte, greift das Derating sofort wieder.
3.  **Broadcast-Design:** Alle VESC BMS CAN-Frames nutzen Extended IDs, wobei die ID das Paket und die Controller-ID kodiert. Es erfolgt kein "Request-Response" zwischen VESC und BMS im Normalbetrieb. Das BMS spammt den Bus mit Statusnachrichten.
