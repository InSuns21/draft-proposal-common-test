# 共通テスト試案

科学・理性・文化・人間の4科目からなる、全問記述式の架空の大学入学共通試験と、その学習・解説サイトを制作するプロジェクトです。実際の大学入学共通テストとは無関係の非公式の試案です。

19世紀科学総合問題の作問・検証方法を出発点に、資料を読み、考え、根拠を示して答える試験を設計します。

## 制作文書

- [AGENTS.md](AGENTS.md) — 作問・検証・開発の規約
- [DESIGN.md](DESIGN.md) — UI・配色・明暗・余白・アクセシビリティの共通規約
- [PLAN.md](PLAN.md) — サイト制作ロードマップ
- [plan/README.md](plan/README.md) — 個別計画・claim運用（[台帳](plan/tasks.json)、[進行中](plan_progress/)、[完了](plan_done/)）
- [試験制度・科目仕様](docs/EXAM_SPEC.md)
- [作問・想定解答テンプレート](docs/QUESTION_TEMPLATE.md)
- [年度テーマ候補](docs/THEME_BANK.md)

Phase 1では静的サイト基盤と4科目の短い動作確認用サンプルを実装します。サンプルは300分の本試験ではありません。正式な問題制作はPhase 2以降です。

参考プロジェクト: [19世紀科学総合問題](https://github.com/InSuns21/19c_science_comprehensive_question)


## 開発・検証

Node.js 22、npm が必要です。

```sh
npm ci --ignore-scripts --no-audit --no-fund
npx playwright install chromium
npm run check
npm run serve
```

ブラウザで http://localhost:4173/ を開きます。生成物は `dist/` に出力します。MathJaxはローカル配信し、外部CDNを必要としません。静的サイトのため、公開した解答を技術的に秘匿することはできません。

- `npm run validate`: コンテンツ構造・配点・時間・資料参照の検査
- `npm run build`: 静的HTML生成
- `npm run test:e2e`: Chromiumによる生成済みサイトの検査
- `npm run check:plans`: 個別計画の整合性・依存関係・状態・進捗
- `npm run check`: 計画台帳・単体テスト・検証・生成・E2E
- GitHub ActionsのCIはPRとmainで実行。Pages公開はmainへのpushで自動実行し、手動実行も可能です（初回は Settings → Pages → Source を GitHub Actions に設定）。公開ワークフローでも検証を行います。
- 依存関係はCIで生成したロックファイルで固定。CI成功時には静的プレビュー、検証用スクリーンショットをActionsのアーティファクトとして保存。

サイト設計の詳細: [SITE_ARCHITECTURE.md](docs/SITE_ARCHITECTURE.md)

印刷ボタンはMathJaxの描画とフォントの読み込みを待ってから印刷を開始します。問題・解答冊子の両方をA4印刷用CSSで検証します。

## 科目案内・語学

各科目の受験生向け・教員向けシラバスと、全科目共通の語学方針を公開サイトで閲覧できます。原稿は `content/guides/subjects.json` と `content/guides/language.json`。試験制度の細部は暫定です。
