# CLAUDE.md

このファイルは、このリポジトリで作業する Claude Code 向けのガイドです。

## プロジェクト概要

「統計的星座占い」(https://www.statistical-horoscope.com) — ユーザーが自分の星座を選んで「占う」を押すと、その日の自分の順位(1〜12のランダムスコア)と、全ユーザーのスコアから集計した **星座ごとの平均順位ランキング** を表示する Web アプリ。

### メインフロー

1. トップページ (`app/page.tsx` → `components/MainForm.tsx`) でユーザーが星座を選択
2. 「占う」ボタン押下 → Server Action `createRanking(zodiacSign)` を呼ぶ
3. ログインセッションが無ければ `createGuestUser()` がゲストユーザーを作成し、`guestToken` を httpOnly Cookie に保存(有効期限1年、利用のたびに延長。既に Cookie があれば既存ユーザーを再利用)
4. `Ranking` テーブルに 1〜12 のランダムスコアを1件作成
5. `/HoroscopeResult?rankId=<id>` に遷移。ページ側で自分のスコアと、当日(JST)の星座別平均スコアを生SQLで集計
6. `components/HoroscopeResult.tsx` がピラミッド(SVG)とテーブルで表示

### 補足の挙動

- **1日1回**: トップページ表示時に `getTodayFortune(userId)` で当日(JST)の Ranking を取得。既にあればボタンが「占い結果」になり、同じ星座なら結果ページへ直接遷移する。
- **星座変更時**: 当日分があるのに別の星座を選ぶと confirm を出し、`updateRanking(rankId, newZodiacSign)` でユーザーの星座を更新し、同じ Ranking 行のスコアを振り直す(新規行は作らない)。
- **ダミーデータ**: 平均ランキングが空にならないよう、`isDummy: true` のユーザー(星座ごとに1人、`prisma/seed.ts` で作成、id は `dummy-<星座>`)に毎日スコアを作る。Vercel Cron (`vercel.json`, `0 15 * * *` UTC = JST 0:00) が `/api/cron/daily-fortune` を叩く。`Authorization: Bearer ${CRON_SECRET}` が必須。同じ Cron で、当日分の作成後に **前日分のランキングを `DailyZodiacRanking` に確定保存** し(直近28日でスナップショットが無い日も埋める。`lib/snapshot.ts`)、公開ランキングページを `revalidatePath` で作り直させてから、**1カ月以上前(JST 0:00 基準)のダミーユーザーの Ranking を削除** する(ゲスト・ログインユーザーの Ranking は対象外)。確定保存は削除より前に行うこと。
- **履歴ページ** (`/history`, ヘッダーと結果ページからリンク): あなたの順位と、選んだ星座の日ごとの順位(その日の平均スコアで12星座を順位付け)を折れ線グラフ (`components/RankTrendChart.tsx`、自前の SVG) と表で表示。ほかに今月の平均順位・最高順位・占った日数と、星座別ランキング(件数で重み付けした平均スコア)を表示する。グラフ・表とランキングはそれぞれ 7日 / 30日 を切り替えられる(期間は `lib/ranking.ts` の `HISTORY_PERIODS`。サーバーで最長期間分を取得し、表示側で切り出す)。未占いのユーザーにも星座の推移とランキングは表示する。
- **公開ランキングページ** (`/ranking`, ヘッダーとトップページからリンク): SEO 用に、ログインも Cookie も不要で当日(JST)の12星座ランキングをピラミッドと表で表示する。参加者数はダミーを除いて数える。`cookies()` やセッションは読まず、`export const revalidate = 300` の ISR で5分ごとに作り直す(ビルド時にも描画するので、`npm run build` には DB 接続が必要)。トップページの上位3星座は `unstable_cache` でデータだけ5分キャッシュする。結果ページは個人用なので `noindex`。
- **占いへの導線**: 占うのはトップページだけにし、公開ランキングページは結果の表示に絞る。公開ランキングの全ページ(今日・日別・週別・月別・星座別)の上部と下部の2か所に、トップへ移動するボタン (`RANKING_MESSAGES.JOIN_BUTTON`) を置く。移動元のページの星座は引き継がない(トップで星座が選択済みになるのは、以前に占ったことのあるユーザーだけ)。
- **ランキングのアーカイブ** (`/ranking/daily/[YYYY-MM-DD]`, `/ranking/weekly`, `/ranking/monthly/[YYYY-MM]`。`/ranking/monthly` は今月へリダイレクト): `Ranking` ではなくスナップショット `DailyZodiacRanking` から表示する(星座変更やダミー削除で過去の結果が変わらないように)。週別は昨日までの直近7日、月別は指定月(今月は昨日まで)を、件数で重み付けした平均で順位付けする。日別の今日は `/ranking` へリダイレクト、未来・データ無しは404(今月だけはデータ無しでも表示)。日別・月別は `generateStaticParams` が空配列 + `revalidate = 3600` で、初回アクセス時に作ってキャッシュする。ページ間は `components/RankingNav`(今日・昨日・今週・今月)でつなぐ。明日のランキングは作らない。
- **星座別ページ** (`/ranking/zodiac/[sign]`、12ページ): 今日の順位(`Ranking` から集計)、直近30日の順位の推移(過去日はスナップショット、最終日は今日の途中経過。`RankTrendChart` を再利用)、今月の平均順位・最高順位・1位の日数を表示する。`generateStaticParams` で12星座分をビルド時に作り、`dynamicParams = false` でそれ以外は404、`revalidate = 300`。
- **内部リンク**: 公開ランキングの各ページ下部に `components/ZodiacLinks`(12星座別ページへのリンク)を置く。`RankingTable` の星座名は星座別ページへのリンク。結果ページと履歴ページからも星座別ページへリンクする。
- **ログイン機能は現在無効**: NextAuth (GitHub Provider, PrismaAdapter, database セッション) の配線は残っているが、`app/login` と `app/signup` は先頭で `notFound()` を返す。実運用はゲストユーザーのみ。ただし Server Action やページは「セッションがあればそのユーザー、無ければゲスト」の分岐を持っているので、変更時は両方の経路を維持すること。

## 技術スタック

- Next.js 16 (App Router, Server Actions) / React 18 / TypeScript (strict)
- Prisma 6 + PostgreSQL (Neon on Vercel)
- NextAuth v4 (`@next-auth/prisma-adapter`)
- UI: react-bootstrap + Bootstrap CSS、コンポーネントごとの CSS Modules (`*.module.css`)。Tailwind v4 は PostCSS に入っているが実質未使用
- Vercel ホスティング / Vercel Analytics / Vercel Cron
- パスエイリアス: `@/*` → リポジトリルート

## コマンド

```bash
npm run dev          # 開発サーバー (http://localhost:3000)
npm run build        # 本番ビルド
npm run lint         # ESLint
npx prisma migrate dev --name <name>   # スキーマ変更時のマイグレーション作成
npx prisma generate  # Prisma Client 再生成
npx prisma db seed   # ダミーユーザー作成 (tsx prisma/seed.ts)
```

テストフレームワークは未導入。

環境変数は `.env.example` を参照(`DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `CRON_SECRET`, GitHub ログインを使う場合は `GITHUB_ID` / `GITHUB_SECRET`)。

## ディレクトリ構成

```
actions/        Server Actions ("use server")
  createGuestUser.ts   Cookie の guestToken からゲスト取得 or 新規作成
  createRanking.ts     ユーザー特定 → ランダムスコアで Ranking 作成
  updateRanking.ts     星座変更時にユーザー星座更新 + スコア振り直し
  findGuestUser.ts     Cookie からゲストの userId を取得 (無ければ null)
  getTodayFortune.ts   当日(JST)の Ranking を取得
app/
  page.tsx             トップ (サーバーでユーザーと当日結果を取得し MainForm へ)
  HoroscopeResult/     結果ページ (noindex)
  ranking/             公開ランキングページ (今日の12星座ランキング。ranking.module.css は公開ページ共通)
    daily/[date]/, weekly/, monthly/[month]/  日別・週別・月別のアーカイブ (スナップショットから表示)
    zodiac/[sign]/       星座別ページ
  history/             履歴ページ (30日分の個人スコアと星座別・日別平均、7日/30日の星座別ランキングを集計して HistoryView へ)
  api/cron/daily-fortune/  ダミーユーザーの日次スコア生成、前日分のスナップショット保存、古いダミーデータの削除
  api/auth/[...nextauth]/  NextAuth
  login/, signup/      現在 notFound() で無効化
  error.tsx, not-found.tsx, robots.ts, sitemap.ts
auth/           NextAuth 設定 (authOption.ts, providers.ts)
components/     UI。MainForm(入力 + 今日の上位3星座), HoroscopeResult(結果), RankingPyramid/RankingTable(結果ページと公開ページで共通のピラミッド・表), RankingNav/ZodiacLinks(公開ページ間のリンク), HistoryView/RankTrendChart(履歴), StarField/ZodiacCircle(背景演出)
lib/
  prisma.ts      PrismaClient シングルトン
  user.ts        findUserId(): セッション or ゲスト Cookie から userId と星座を解決 (見つからなければ notFound())
                 findCurrentUser(): 同上だが見つからなければ null
  date.ts        getJapanTodayRange() / getJapanRecentDays() / getJapanStartOfMonth() / toJapanDateKey() / getJapanTodayDateKey() / formatJapaneseDate(): JST 基準の日付計算と表示
  zodiac.ts      星座キー一覧と日本語名 (translateZodiacSign)、漢字名との併記 (formatZodiacSignWithKanji: 蠍座（さそり座）)
  ranking.ts     createCommonRanking(): 平均スコアから同率を考慮した順位を付ける / createWeightedRanking(): 複数日分を件数で重み付けして順位付け / createTopSummary(): 上位3星座の文 / HISTORY_PERIODS: 履歴ページの集計期間
  rankingQuery.ts 当日の星座別平均スコアの集計 SQL (getTodayAverageRankings)、参加者数、トップページ用の上位3星座 (キャッシュ付き)
  snapshot.ts    前日分などのスナップショットを DailyZodiacRanking に保存する (Cron から呼ぶ)
  archiveQuery.ts スナップショットの読み出しと期間集計 (日別・週別・月別ページ、sitemap)
  metadata.ts    公開ページ用のメタデータ (canonical・OGP) を作る createPageMetadata()
  message.ts     ERROR_MESSAGES / CONFIRM_MESSAGE / RANKING_MESSAGES (ユーザー向け文言はここに集約)
prisma/         schema.prisma, migrations, seed.ts
types/          AverageRanking 型, next-auth の Session 拡張
```

## データモデル (要点)

- `User`: NextAuth 標準項目 + `zodiacSign` (英語キー), `isGuest`, `isDummy`, `guestToken` (unique)
- `Ranking`: `id` (autoincrement), `score` (1〜12, 小さいほど上位), `userId`, `createdAt`
- `DailyZodiacRanking`: 日ごと・星座ごとの確定済みランキング。`date` (DATE 型、JST の日付), `zodiacSign`, `averageScore`, `rank`, `scoreSum`, `count` (ダミー込み), `participantCount` (ダミー除く)。`(date, zodiacSign)` で一意
- 星座は `User.zodiacSign` に持ち、`Ranking` 側には持たない。集計は `Ranking JOIN User` で行う。そのためユーザーが星座を変えると、過去の Ranking も変更後の星座として集計される。

## 重要な規約・注意点

- **星座キー**: `aries, taurus, gemini, cancer, leo, virgo, libra, scorpius, sagittarius, capricornus, aquarius, pisces`(`scorpius` / `capricornus` 表記に注意)。日本語名への変換は `lib/zodiac.ts`、選択肢は `MainForm.tsx`、ダミーは `prisma/seed.ts` にそれぞれ定義されているので、変更時は全箇所を揃える。
- **「今日」は常に JST**。TS 側は `lib/date.ts` の `getJapanTodayRange()`、SQL 側は `date_trunc('day', NOW() AT TIME ZONE 'Asia/Tokyo') ...` を使う。Cron ルートには同等の関数が別途ローカル定義されている。
- **スコアは小さいほど良い**(1位が最良)。平均も昇順で並べる。
- **平均順位の同率処理**: `createCommonRanking()` で平均スコアが同値なら同順位(1,1,3…)にする。
- **ピラミッド上のマーカー位置**: 星座の平均順位の段(12分割)の中で、さらに自分のスコアで12分割した位置に置く (`getPyramidSvgPosition`)。
- ランキング表 (`RankingTable`) の「平均順位」列は、各行の `ranking.averageScore` を読む(SQL の並び順には依存しない)。ピラミッドは同率があっても並び順で1段ずつ星座を置き、左の数字は同率込みの順位を表示する。
- **エラーハンドリング**: Server Action では Prisma の例外 (`PrismaClientInitializationError`, `P2002`, `P2025` など) を `ERROR_MESSAGES` の文言に変換して throw し、クライアント (`MainForm`) が `Alert` で表示する。ページ側の予期しない例外は `app/error.tsx` へ。新しい文言は `lib/message.ts` に追加する。
- 結果ページは `rankId` が自分 (セッション or ゲスト Cookie) の Ranking でなければ `/` にリダイレクトする。他人の rankId を見られないようにする条件 (`where: { id: rankId, userId }`) は維持すること。
- **レスポンシブ**: スマホ用のスタイルは各 CSS Modules の末尾に `@media (max-width: 575.98px)` (Bootstrap の sm 未満) でまとめる。幅320px でも横スクロールが出ないようにする。推移グラフ (`RankTrendChart`) は幅480px 未満で終端ラベルを省く。
- コメント・ログ・UI 文言は日本語。
