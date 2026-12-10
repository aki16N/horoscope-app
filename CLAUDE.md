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
- **ダミーデータ**: 平均ランキングが空にならないよう、`isDummy: true` のユーザー(星座ごとに1人、`prisma/seed.ts` で作成、id は `dummy-<星座>`)に毎日スコアを作る。Vercel Cron (`vercel.json`, `0 15 * * *` UTC = JST 0:00) が `/api/cron/daily-fortune` を叩く。`Authorization: Bearer ${CRON_SECRET}` が必須。同じ Cron で、当日分の作成後に **1カ月以上前(JST 0:00 基準)のダミーユーザーの Ranking を削除** する(ゲスト・ログインユーザーの Ranking は対象外)。
- **履歴ページ** (`/history`, ヘッダーと結果ページからリンク): 直近30日のあなたの順位と、選んだ星座の日ごとの順位(その日の平均スコアで12星座を順位付け)を折れ線グラフ (`components/RankTrendChart.tsx`、自前の SVG) で表示。ほかに今月の平均順位・最高順位・占った日数と、直近7日の星座別ランキング(件数で重み付けした平均スコア)を表示する。未占いのユーザーにも星座の推移とランキングは表示する。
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
  HoroscopeResult/     結果ページ (平均ランキングの集計 SQL はここ)
  history/             履歴ページ (30日分の個人スコアと星座別・日別平均を集計して HistoryView へ)
  api/cron/daily-fortune/  ダミーユーザーの日次スコア生成
  api/auth/[...nextauth]/  NextAuth
  login/, signup/      現在 notFound() で無効化
  error.tsx, not-found.tsx, robots.ts, sitemap.ts
auth/           NextAuth 設定 (authOption.ts, providers.ts)
components/     UI。MainForm(入力), HoroscopeResult(ピラミッド+表), HistoryView/RankTrendChart(履歴), StarField/ZodiacCircle(背景演出)
lib/
  prisma.ts      PrismaClient シングルトン
  user.ts        findUserId(): セッション or ゲスト Cookie から userId と星座を解決 (見つからなければ notFound())
                 findCurrentUser(): 同上だが見つからなければ null
  date.ts        getJapanTodayRange() / getJapanRecentDays() / getJapanStartOfMonth() / toJapanDateKey(): JST 基準の日付計算
  zodiac.ts      星座キー一覧と日本語名 (translateZodiacSign)
  ranking.ts     createCommonRanking(): 平均スコアから同率を考慮した順位を付ける
  message.ts     ERROR_MESSAGES / CONFIRM_MESSAGE (ユーザー向け文言はここに集約)
prisma/         schema.prisma, migrations, seed.ts
types/          AverageRanking 型, next-auth の Session 拡張
```

## データモデル (要点)

- `User`: NextAuth 標準項目 + `zodiacSign` (英語キー), `isGuest`, `isDummy`, `guestToken` (unique)
- `Ranking`: `id` (autoincrement), `score` (1〜12, 小さいほど上位), `userId`, `createdAt`
- 星座は `User.zodiacSign` に持ち、`Ranking` 側には持たない。集計は `Ranking JOIN User` で行う。そのためユーザーが星座を変えると、過去の Ranking も変更後の星座として集計される。

## 重要な規約・注意点

- **星座キー**: `aries, taurus, gemini, cancer, leo, virgo, libra, scorpius, sagittarius, capricornus, aquarius, pisces`(`scorpius` / `capricornus` 表記に注意)。日本語名への変換は `lib/zodiac.ts`、選択肢は `MainForm.tsx`、ダミーは `prisma/seed.ts` にそれぞれ定義されているので、変更時は全箇所を揃える。
- **「今日」は常に JST**。TS 側は `lib/date.ts` の `getJapanTodayRange()`、SQL 側は `date_trunc('day', NOW() AT TIME ZONE 'Asia/Tokyo') ...` を使う。Cron ルートには同等の関数が別途ローカル定義されている。
- **スコアは小さいほど良い**(1位が最良)。平均も昇順で並べる。
- **平均順位の同率処理**: `createCommonRanking()` で平均スコアが同値なら同順位(1,1,3…)にする。
- **ピラミッド上のマーカー位置**: 星座の平均順位の段(12分割)の中で、さらに自分のスコアで12分割した位置に置く (`getPyramidSvgPosition`)。
- テーブルの「平均順位」列は `averageRankings[i]` を index 参照しており、SQL 側の `ORDER BY AVG(r.score) ASC` と `commonRanking` のソート順が一致していることを前提にしている。並び順を変える場合は注意。
- **エラーハンドリング**: Server Action では Prisma の例外 (`PrismaClientInitializationError`, `P2002`, `P2025` など) を `ERROR_MESSAGES` の文言に変換して throw し、クライアント (`MainForm`) が `Alert` で表示する。ページ側の予期しない例外は `app/error.tsx` へ。新しい文言は `lib/message.ts` に追加する。
- 結果ページは `rankId` が自分 (セッション or ゲスト Cookie) の Ranking でなければ `/` にリダイレクトする。他人の rankId を見られないようにする条件 (`where: { id: rankId, userId }`) は維持すること。
- コメント・ログ・UI 文言は日本語。
