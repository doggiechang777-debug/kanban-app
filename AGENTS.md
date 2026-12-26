# kanban-app 開發規範

- **語言與介面**：UI 文案與回覆預設使用繁體中文。
- **技術棧**：維持零相依純前端（`index.html`、`style.css`、`app.js`）與 `localStorage` 本地儲存，未經要求不引入建置工具或外部套件。
- **修改前確認**：進行「局部新增欄位／保留其他功能」的修改前，先檢查目標檔案大小與內容，避免在空白檔上覆寫既有開發中的本機檔案。
- **日期處理**：
  - 截止日期比較一律使用本地日曆日期字串 `YYYY-MM-DD`（禁止直接用 UTC `toISOString()` 比對「今天」）。
  - 任務卡片顯示格式為 `YYYY/MM/DD`；若未填寫則不顯示標籤。
  - 今天或已過期的日期標籤須加上 `.is-overdue` 並以紅色顯示。
- **驗證與部署**：commit / push 至 `main` 前，先執行 `node --check app.js` 確認語法正確；推送後留意 GitHub Pages 自動部署狀態（`https://doggiechang777-debug.github.io/kanban-app/`）。
