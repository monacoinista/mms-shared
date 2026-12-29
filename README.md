# mms-shared

**にすた史料編纂局（`n-ista.org`）** と **モナコイニック・タイムズ（`portal.n-ista.org`）**（および将来の関連サイト）で共有する、統一規格ライブラリです。

- ビルド不要・外部依存ゼロ（`mms-id.js` + `mms-id.css` の2ファイルのみ）
- 配信URL（GitHub Pages）:
  - `https://monacoinista.github.io/mms-shared/mms-id.js`
  - `https://monacoinista.github.io/mms-shared/mms-id.css`

## 統合されている規格
1. **検閲シルエットSVG**：角丸フレーム（`rx=5`）・太めランダム破線リング（幅`2.2` / 8ペア不規則）・帽子4種（帽子なし70% / レア3種各10%）・顔暗色9×9モザイク丸（`#0B0C0E`, `#22252a`, `#353940`）＋レトロ金（`#d9a441`）モナコイン風M・胸10×2ヴィンテージ新聞6色モザイク帯（`#c84b31`, `#2b5b84`, `#d9a441`, `#3a7d5c`, `#0B0C0E`, `#FAF9F6`）
2. **IDメタ＆動的CLASS**：`MMS-XXXX-XXXX`、`DIRECTOR_ADDRESSES`（固定で `史料編纂局長`）、共通8実績ベースの `computeDynamicClass(achs, addr)`
3. **共通12実績＋全体ランク枠（全サイト統一表示）**：`visit` / `cross` / `articles` / `matome` / `featured` / `secret` / `card` / `issue` / `tip` / `monameshi` / `schedule` / `jan1`（銅=1 / 銀=2 / 金=3、`STANDARD` 0 / `BRONZE` 1–7 / `SILVER` 8–15 / `GOLD` 16+）。`jan1`（生誕記念日）は JST 1月1日〜3日（三が日）の接続記録を許容します。
4. **サイト拡張実績の差し込み（任意）**：`extraSlots` オプションで追加可能（既存IDと同名の場合は重複せず上書き、追加分は動的 `CLASS` 判定から除外）
5. **アバター画像エクスポート**：IDカードフッターの `PNG`（512×512） / `SVG` ボタンから保存可能（`showAvatarDownload: false` で非表示化可能）。API：`getIdenticonStandaloneSvg(hexHash, size)` / `downloadIdenticonSvg(hexHash, filename)` / `downloadIdenticonPng(hexHash, size, filename)`
6. **`.n-ista.org` 横断Cookie層**：
   - `mms_wallet`：共通ログインアドレス
   - `mms_stats`：編纂局側が書き込み（`m, d, b, mt, tip` に加え `f`［代表史料数］・`ga`［連携開始Unix秒］・`mn`［年代記第1編読了］を後方互換で共有。ポータル側は `MmsId.readStats()` で読み取り専用）
   - `mms_portal_stats`：ポータル側の来訪日数共有（`writePortalStats` / `readPortalStats`）
7. **Monaparty v2 照会**：`mb.monachaya.party/v2` から保有数・発行数を並列取得（`sessionStorage` 5分キャッシュ、失敗時は非キャッシュ）

## 導入例

```html
<link rel="stylesheet" href="https://monacoinista.github.io/mms-shared/mms-id.css" />
<script src="https://monacoinista.github.io/mms-shared/mms-id.js"></script>
<script>
  const addr = MmsId.readWallet('monatimes_wallet_address');
  const hex = await MmsId.sha256HexShort(addr);
  const stats = MmsId.readStats();
  const mpv2 = await MmsId.fetchMonapartyV2Counts(addr, hex);

  document.getElementById('mms-id-card-slot').innerHTML = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: {
      portalDays: 5,
      archiveDays: stats.d,
      blogCount: stats.b,
      matomeCount: stats.mt,
      featuredCount: stats.f,
      clearanceGrantedAt: stats.ga ? stats.ga * 1000 : 0,
      monameshiArc1: Boolean(stats.mn),
      tipCount: stats.tip,
      heldCount: mpv2.heldCount,
      issuedCount: mpv2.issuedCount,
      jan1Attended: MmsId.checkAndRecordJan1Attendance(hex),
    },
    statsCells: [
      { label: 'モナタイムズ (portal)', value: '5 日' },
      { label: '史料編纂局 (n-ista.org)', value: stats.m ? `${stats.m} 回（${stats.d} 日）` : '—' },
      { label: '記録ブログ / まとめ', value: `${stats.b} 記事（まとめ ${stats.mt}/8）` },
      { label: 'モナカード保有 / 発行', value: `${mpv2.heldCount ?? '—'} 種 / ${mpv2.issuedCount ?? '—'} 件` },
    ],
  });
</script>
```

## 開発・テスト
```bash
node test/test.js
```
`demo.html` をブラウザで開くと、全ランク枠・局長表示・カラーモザイク一覧をオフラインで確認できます。

## GitHub Pages 有効化手順
1. GitHub で空の公開リポジトリ `monacoinista/mms-shared` を作成
2. `git remote add origin https://github.com/monacoinista/mms-shared.git && git push -u origin main`
3. Repository Settings → Pages → Source を **Deploy from a branch** (`main` / `/ (root)`) に設定
4. 1〜2分後に `https://monacoinista.github.io/mms-shared/mms-id.js` が配信開始されます
