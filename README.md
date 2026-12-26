# 栗子喝水

倉鼠栗子陪你喝水的 Android App：按一下記一杯，栗子提醒，達標存瓜子。

- `web/`：App 畫面。`core.js` 是計算規則，`kuri.js` 是栗子的畫法。
- `android/`：外殼、通知提醒、主畫面小工具。`Logic.java` 的規則要和 `core.js` 一致。
- `android/build.sh`：打包（不用 Gradle）。
- `tests/`：計算、畫面、模擬手機的測試。

推到 `main` 就會自動測試。設好 `KURI_KEY` 之後，會把安裝檔放到 Releases。
App 沒有網路權限，紀錄只存在手機裡。字型是 [Huninn](https://github.com/justfont/Huninn)（SIL OFL 1.1）。
