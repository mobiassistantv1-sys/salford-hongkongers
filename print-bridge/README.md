# 打印中轉（print bridge）

打印機自己上唔到我哋伺服器時用。舖頭一部電腦（同打印機同一個網絡）代打印機攞單，再經網線／Wi-Fi 直接傳俾打印機（port 9100）。伺服器、落單頁、後台都唔使改。

1. 電腦裝 Node.js LTS（https://nodejs.org）。
2. 將 `bridge.mjs` 同 `start-bridge.bat` 放喺同一個資料夾。
3. 電腦連同打印機一樣嘅網絡。打印機 IP 睇自我測試紙（Current IP Address）；唔係 192.168.178.50 就改 `start-bridge.bat` 入面個 IP。
4. 雙擊 `start-bridge.bat`，見到 `bridge running` 即開始。每印一張會顯示 `printed`。
5. 電腦要一直開住（唔好閂蓋瞓覺）。

如果伺服器部署時設咗 `PRINTER_KEY`，要喺 bat 入面加 `set PRINTER_KEY=...`。
