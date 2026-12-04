@echo off
rem Vetrina Lotto: va in Esecuzione automatica (Windows + R, shell:startup).
rem Attende che il secondo monitor (HDMI wireless) sia collegato, poi apre la configurazione,
rem che proietta da sola la vetrina sul secondo schermo.
timeout /t 20 /nobreak >nul
start "" "https://tonii-dev.github.io/vetrina-tabaccheria/?avvio#config"
