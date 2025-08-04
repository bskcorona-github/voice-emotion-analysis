# リアルタイム音声感情分析Webアプリ

OpenVokaturiを使用した高精度なリアルタイム音声感情認識システムです。

## 機能

- 🎤 **リアルタイム録音**: マイクからの音声をリアルタイムで録音・分析
- 🧠 **感情認識**: 5つの感情（中立、喜び、悲しみ、怒り、恐れ）を高精度で識別
- 📊 **リアルタイムグラフ**: Chart.jsを使用した美しい感情推移グラフ
- 📱 **レスポンシブデザイン**: モバイル・デスクトップ両対応の美しいUI
- 🔄 **WebSocket通信**: リアルタイムなデータ更新
- ⌨️ **キーボードショートカット**: スペースキーで録音開始、ESCキーで停止

## 技術スタック

- **バックエンド**: Python Flask + Socket.IO
- **フロントエンド**: HTML5 + CSS3 + JavaScript (ES6+)
- **音声処理**: PyAudio + OpenVokaturi
- **グラフ描画**: Chart.js
- **リアルタイム通信**: Socket.IO
- **感情分析エンジン**: OpenVokaturi 4.0

## セットアップ手順

### 1. 前提条件

- Python 3.8以上
- Windows 10/11 (64bit)
- マイクデバイス

### 2. 依存関係のインストール

```bash
pip install -r requirements.txt
```

### 3. PyAudioのインストール（Windows）

PyAudioのインストールでエラーが発生する場合は、以下を試してください：

```bash
# 方法1: pipwinを使用
pip install pipwin
pipwin install pyaudio

# 方法2: 事前ビルド済みバイナリを使用
pip install PyAudio-0.2.11-cp39-cp39-win_amd64.whl
```

### 4. OpenVokaturiライブラリの確認

プロジェクトルートに`OpenVokaturi-4-0`フォルダが存在することを確認してください。

### 5. アプリケーションの起動

```bash
python app.py
```

ブラウザで `http://localhost:5000` にアクセスしてください。

## 使用方法

### 基本的な使い方

1. **録音開始**: 「録音開始」ボタンをクリックまたはスペースキーを押す
2. **音声入力**: マイクに向かって話す
3. **リアルタイム分析**: 感情分析結果がリアルタイムで表示される
4. **録音停止**: 「録音停止」ボタンをクリックまたはESCキーを押す

### 表示される情報

- **感情分析結果**: 5つの感情の確率をパーセンテージで表示
- **リアルタイムグラフ**: 時間経過に伴う感情の変化を可視化
- **統計情報**: 分析時間、主要感情、信頼度を表示

### キーボードショートカット

- `Space`: 録音開始
- `Escape`: 録音停止

## 感情分析の詳細

### 認識される感情

1. **中立 (Neutrality)**: 感情的な起伏のない状態
2. **喜び (Happiness)**: ポジティブな感情、楽しさ
3. **悲しみ (Sadness)**: ネガティブな感情、落ち込み
4. **怒り (Anger)**: 攻撃的な感情、イライラ
5. **恐れ (Fear)**: 不安、恐怖、緊張

### 分析精度

- OpenVokaturiは音声の音響的特徴を分析
- 音声の品質が高いほど精度が向上
- 静かな環境での使用を推奨

## トラブルシューティング

### よくある問題

#### 1. PyAudioのインストールエラー

```bash
# 解決方法
pip install pipwin
pipwin install pyaudio
```

#### 2. マイクアクセス権限エラー

- ブラウザのマイク権限を許可
- Windowsのプライバシー設定でマイクアクセスを許可

#### 3. OpenVokaturiライブラリエラー

```bash
# ライブラリパスの確認
ls OpenVokaturi-4-0/lib/open/win/
```

#### 4. 音声が認識されない

- マイクデバイスが正しく接続されているか確認
- システムの音声設定でマイクが有効になっているか確認
- 他のアプリケーションがマイクを使用していないか確認

### ログの確認

アプリケーション起動時にコンソールに以下の情報が表示されます：

```
OpenVokaturiライブラリをロード中...
分析エンジン: OpenVokaturi 4.0 (2022-08-23)
音声分析器を初期化しました
リアルタイム音声感情分析Webアプリを起動中...
ブラウザで http://localhost:5000 にアクセスしてください
```

## 開発者向け情報

### プロジェクト構造

```
voice_emotion_analysis/
├── app.py                 # メインサーバーファイル
├── requirements.txt       # Python依存関係
├── README.md             # このファイル
├── templates/
│   └── index.html        # メインHTMLテンプレート
├── static/
│   ├── css/
│   │   └── style.css     # スタイルシート
│   └── js/
│       └── app.js        # フロントエンドJavaScript
└── OpenVokaturi-4-0/     # OpenVokaturiライブラリ
    ├── api/
    ├── lib/
    └── examples/
```

### API エンドポイント

- `GET /`: メインページ
- `POST /api/start_recording`: 録音開始
- `POST /api/stop_recording`: 録音停止
- `GET /api/status`: 現在の状態取得

### WebSocket イベント

- `connect`: 接続確立
- `disconnect`: 接続切断
- `emotion_update`: 感情分析結果更新
- `status`: ステータス更新

## ライセンス

このプロジェクトはMITライセンスの下で公開されています。

OpenVokaturiライブラリは独自のライセンスに従います。詳細は[OpenVokaturi公式サイト](https://vokaturi.com/)を参照してください。

## 貢献

バグ報告や機能要望は、GitHubのIssuesページでお知らせください。

## 更新履歴

### v1.0.0 (2024-01-XX)
- 初回リリース
- リアルタイム音声感情分析機能
- WebSocket通信によるリアルタイム更新
- レスポンシブデザイン
- Chart.jsによるグラフ表示 