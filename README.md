# Campus Compass DEMO7

AI相談は、動作確認を優先するためブラウザのJavaScriptからGemini APIを直接呼び出します。

## Gemini APIキーの設定

`gemini-config.js` を開き、次の値を実際のAPIキーに置き換えてください。

```js
window.GEMINI_CONFIG = {
  apiKey: "YOUR_GEMINI_API_KEY"
};
```

この構成ではAPIキーがブラウザから見えるため、本番公開には適していません。本番ではCloud Functionsなどのサーバー側でGemini APIを呼び出し、APIキーをクライアントへ配布しない構成に戻してください。

## AI相談の流れ

1. `ai.html` の質問フォームから質問文を取得します。
2. `script.js` が保存済みプロフィールと現在の時間割情報をまとめます。
3. `script.js` が `https://generativelanguage.googleapis.com/v1beta/interactions` に直接POSTします。
4. Geminiの回答を `answerBox` に表示します。

使用モデル: `gemini-3-flash-preview`
