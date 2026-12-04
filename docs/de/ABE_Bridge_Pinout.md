> 🇬🇧 [English](../ABE_Bridge_Pinout.md) | 🇩🇪 **Deutsch**

EN = NC
1 = WLED_RX (Seriell RX von WLED D2 / GPIO 4 TX)
2 = WLED_TX (Seriell TX an WLED D1 / GPIO 5 RX)
3 = NC
4 = CAN_RX (SN65HVD230DR)
5 = Lights_OUT (PWM)
6 = BrakeLight_OUT (PWM)
7 = Turn_L_OUT (PWM)
8 = Turn_R_OUT (PWM)
9 = DDM_OUT
10 = NC
11 = NC
12 = EXT1 (Default, Custom-Output-Mapping)
13 = EXT2 (Default, Custom-Output-Mapping)
14 = LED_SW (WLED MOSFET IRLML6344, fest auf PCB verbaut – in aktueller Firmware ungenutzt)

3V = 3.3V (SN65HVD230DR)

15 = Lights_IN
16 = Turn_R_IN
17 = Turn_L_IN
18 = Brake_IN

21 = DDM_IN

33 = NC
34 = NC
35 = NC
36 = NC
37 = CAN_TX (SN65HVD230DR)
38 = NC

43 = Reserve / ehem. VESC_RX
44 = Reserve / ehem. DISP_TX
47 = WS2812B (Onboard Status LED)

GND = GND
VCC = 5V