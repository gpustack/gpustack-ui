export default {
  'playground.video.extraParams': 'カスタムパラメーター（JSON）',
  'playground.video.extraParams.tips':
    'モデル固有のパラメーターを JSON オブジェクトで指定できます。空欄のままでも構いません。',
  'playground.video.extraParams.invalid':
    '有効な JSON オブジェクトを入力するか、空欄にしてください。',
  'playground.video.extraParams.conflict':
    '以下のパラメーターはフォームで設定します：{keys}。',
  'playground.video.cancelGeneration': '生成をキャンセル',
  'playground.video.clearRecord': 'ローカルの動画記録を消去',
  'playground.video.clearTitle': 'ローカルの動画記録を消去しますか？',
  'playground.video.clearConfirm':
    'このブラウザーに保存した動画 ID とパラメーターを消去します。現在のタスクとプレビューはこのページに残ります。',
  'playground.video.cacheUnavailable':
    'ブラウザーで保存済みの動画記録にアクセスできませんでした。',
  'playground.video.task.t2va': 'テキストから動画生成',
  'playground.video.task.fl2va': '開始・終了フレームから動画生成',
  'playground.video.task.ref2va': '参照メディアから動画生成',
  'playground.video.tasks.preview': '動画プレビュー',
  'playground.video.tasks.playbackError':
    'ブラウザーでこの動画を再生できませんでした。',
  'playground.video.loading': '動画を読み込み中…',
  'playground.video.tasks.status.queued': '待機中',
  'playground.video.tasks.status.in_progress': '生成中',
  'playground.video.tasks.status.completed': '完了',
  'playground.video.tasks.status.failed': '失敗',
  'playground.video.tasks.status.cancelled': 'キャンセル済み',
  'playground.video.tasks.status.expired': '期限切れ',

  'playground.params.aspectRatio': 'アスペクト比',
  'playground.params.modelDefault': 'モデルの既定値',
  'playground.image.compare.invalidParameters':
    '次のパラメーターを確認してください：{fields}。',
  'playground.image.compare.applyFailed':
    '次のモデルにパラメーターを適用できませんでした：{models}。',
  'playground.system.tips': 'システム指示をここに入力してください',
  'playground.title': 'プレイグラウンド',
  'playground.system': 'システム',
  'playground.systemMessage': 'システム指示',
  'playground.user': 'ユーザー',
  'playground.assistant': 'アシスタント',
  'playground.newMessage': '新しいメッセージ',
  'playground.viewcode': 'コードを表示',
  'playground.model': 'モデル',
  'playground.parameters': 'パラメータ',
  'playground.viewcode.info':
    '以下のコードを使用して、現在のプロンプトと設定をアプリケーションに統合できます。',
  'playground.completion': '補完',
  'playground.prompt': 'プロンプト',
  'playground.timeToFirstToken': '最初のTokenまでの時間',
  'playground.timePerOutputToken': '出力Tokenごとの時間',
  'playground.tokenusage': 'Token使用量',
  'models.openinplayground': 'プレイグラウンドで開く',
  'playground.tokenoutput': '出力',
  'playground.cachehitrate': 'キャッシュヒット率',
  'playground.cached': 'キャッシュヒット',
  'playground.cachewrite': 'キャッシュ書き込み',
  'playground.params.temperature.tips':
    'ランダム性を制御します：値を下げると、結果がより決定的になります。値が0に近づくと、モデルは決定的で反復的になります。',
  'playground.params.maxtokens.tips':
    '生成されるTokenの最大数。入力Tokenと生成Tokenの合計長は、モデルのコンテキスト長によって制限されます。',
  'playground.params.topp.tips':
    '核サンプリングで多様性を制御します。0.5 の場合、確率で重み付けされた候補の半分が考慮されます。',
  'playground.params.seed.tips':
    '指定された場合、同じシードとパラメータでのリクエストが同じ結果を返すように、システムは可能な限り決定的にサンプルを生成します。',
  'playground.params.stop.tips':
    '停止シーケンスは、AIがこれ以上Tokenを生成しないようにするための事前定義またはユーザー指定のテキスト文字列です。',
  'playground.viewcode.tips':
    'API キーは {here} で確認できます。環境変数またはシークレット管理ツールを使用して、アプリケーションにキーを渡してください。',
  'playground.viewcode.here': 'こちら',
  'playground.delete.img': '画像を削除',
  'playground.img.upload': '画像をアップロード',
  'playground.img.upload.success': 'アップロード成功',
  'playground.img.upload.error': 'アップロードエラー',
  'playground.toolbar.clearmsg': 'メッセージをクリア',
  'playground.toolbar.autoplay': '自動再生',
  'playground.toolbar.prompts': 'プロンプト',
  'playground.toolbar.compare2Model': '2モデル比較',
  'playground.toolbar.compare3Model': '3モデル比較',
  'playground.toolbar.compare4Model': '4モデル比較',
  'playground.toolbar.compare6Model': '6モデル比較',
  'playground.input.holder': '<kbd>/</kbd> を入力してメッセージを入力',
  'playground.input.prompt.holder': '<kbd>/</kbd> を入力してプロンプトを入力',
  'playground.input.keyword.holder': '<kbd>/</kbd> を入力してクエリを入力',
  'playground.input.text.holder': '<kbd>/</kbd> を入力してテキストを入力',
  'playground.compare.apply': '適用',
  'playground.compare.applytoall': 'すべてのモデルに適用',
  'playground.model.noavailable': '利用可能なモデルがありません',
  'playground.model.noavailable.tips':
    '最初にモデルをデプロイしてください。埋め込み専用モデルは使用できません。',
  'playground.params.counts': 'カウント',
  'playground.params.quality': '品質',
  'playground.params.style': 'スタイル',
  'playground.params.size': 'サイズ',
  'playground.params.voice': '声',
  'playground.params.format': '形式',
  'playground.params.speed': '速度',
  'playground.params.language': '言語',
  'playground.params.width': '幅',
  'playground.params.height': '高さ',
  'playground.params.custom': 'カスタム',
  'playground.params.empty.tips': '生成された画像はここに表示されます。',
  'playground.video.empty.tips': '生成された動画はここに表示されます。',
  'playground.video.generating': '生成中…',
  'playground.video.taskUnsupported':
    'このデプロイには、現在の Playground が対応するタスクがありません。モデルの分割を確認するか、参照入力による生成には API を使用してください。',
  'playground.video.firstFrame': '最初のフレーム',
  'playground.video.lastFrame': '最後のフレーム',
  'playground.video.media.uploadImage': '画像をアップロード',
  'playground.video.keyframes.required':
    '最初、最後、または両方のフレームを指定してください。',
  'playground.video.references': '参照メディア',
  'playground.video.references.required':
    '参照 URL またはファイルを指定してください。',
  'playground.video.references.visualRequired':
    '参照画像または参照動画を少なくとも 1 件指定してください。',
  'playground.video.media.image': '画像',
  'playground.video.media.video': '動画',
  'playground.video.media.audio': '音声',
  'playground.video.media.url': 'HTTP(S) URL を入力',
  'playground.video.media.invalid':
    '有効な HTTP または HTTPS URL を入力してください。',
  'playground.video.media.formats':
    '{formats}；1 ファイルあたり {size} MiB まで。',
  'playground.params.refImage': '参照画像',
  'playground.params.refImage.tips':
    '画像の URL を入力するか、PNG または JPEG をアップロードしてください。',
  'playground.params.refImage.invalid':
    '有効な HTTP または HTTPS の画像 URL を入力してください。',
  'playground.params.standard': '標準',
  'playground.params.hd': 'HD',
  'playground.params.style.vivid': '鮮やか',
  'playground.params.style.natural': '自然',
  'playground.embedding.documents': 'ドキュメント',
  'playground.embedding.addtext': 'ドキュメントを追加',
  'playground.embedding.inputyourtext': 'テキストを入力または画像を追加',
  'playground.embedding.output': '出力',
  'playground.embedding.chart': 'チャート',
  'playground.rerank.query': 'クエリ',
  'playground.rerank.rank': 'ランク',
  'playground.rerank.score': 'スコア',
  'playground.rerank.query.holder': 'クエリを入力してください',
  'playground.rerank.topN.placeholder': '空欄ですべて返す',
  'playground.rerank.topN.tips':
    '関連性が最も高いドキュメントの最大返却数です。空欄にするとすべてのドキュメントを返します。',
  'playground.image.prompt': 'テキストプロンプト',
  'playground.audio.textinput': 'テキスト入力',
  'playground.audio.texttospeech': 'テキストから音声へ',
  'playground.audio.speechtotext': '音声からテキストへ',
  'playground.audio.texttospeech.tips': '生成された音声はここに表示されます',
  'playground.audio.speechtotext.tips':
    '音声ファイルをアップロードするか録音を開始してください',
  'playground.audio.enablemic':
    'ブラウザの設定でマイクアクセスを有効にしてください。',
  'playground.audio.enablemic.doc': 'このリンクを参照してください',
  'playground.audio.startrecord': '録音を開始',
  'playground.audio.stoprecord': '録音を停止',
  'playground.audio.generating.tips':
    '生成されたテキストはここに表示されます。',
  'playground.audio.uploadfile.tips':
    '音声ファイルをアップロードしてください。対応フォーマット: {formats}',
  'playground.input.multiplePaste': 'バッチ入力モード',
  'playground.input.multiplePaste.tips':
    '有効にすると、貼り付けた複数行のテキストが自動的に改行で分割され、フォーム内の個別のエントリとして処理されます。',
  'playground.audio.button.generate': 'テキストコンテンツを生成',
  'playground.multiple.on': '有効',
  'playground.multiple.off': '無効',
  'playground.image.params.sampler': 'サンプル方法',
  'playground.image.params.schedule': 'スケジュール方法',
  'playground.image.params.samplerSteps': 'サンプリングステップ',
  'playground.image.params.seed': 'シード',
  'playground.image.params.randomseed': 'ランダムシード',
  'playground.image.params.negativePrompt': 'ネガティブプロンプト',
  'playground.image.params.cfgScale': 'スケールファクター',
  'playground.image.params.custom': '高度な設定',
  'playground.image.params.custom.tips': 'APIスタイル',
  'playground.image.params.openai': 'OpenAI互換',
  'playground.embedding.handler.tips': '高さをリサイズ',
  'playground.embedding.pcatips1':
    'PCA（主成分分析）は、埋め込みベクトルの次元を削減し、視覚化を容易にします。',
  'playground.embedding.pcatips2':
    'チャート内の点の距離は、対応するドキュメント間の類似性を示します。点が近いほど、類似性が高いことを意味します。',
  'playground.audio.button.play': '再生',
  'playground.audio.button.download': 'ダウンロード',
  'playground.audio.button.stop': '停止',
  'playground.image.prompt.random': 'ランダムプロンプト',
  'playground.audio.button.fast': '早送り',
  'playground.audio.button.slow': 'スロー再生',
  'playground.audio.generating': '生成中',
  'playgorund.audio.voice.error':
    '音声が利用できません。モデルが初期化中の可能性があります。少し待ってからリフレッシュしてください。',
  'playground.params.size.description':
    '生成される画像の最大サイズは、モデルのデプロイパラメータによって制御されます。<a href="https://github.com/gpustack/llama-box" target="_blank">このリンクを参照してください</a>',
  'playground.documents.verify.embedding':
    '少なくとも2つのドキュメントを追加してください。',
  'playground.documents.verify.rerank': 'ドキュメントは空にできません。',
  'playground.image.guidance.tip':
    'ガイダンススケールは、画像の品質と多様性に影響を与えます。',
  'playground.image.cfg_scale.tip':
    '分類器なしガイダンススケールは、プロンプトへの画像の適合性に影響を与えます。',
  'playground.image.strength.tip':
    '値が高いほど、元の画像への変更が大きくなります。',
  'playground.image.edit.tips':
    '画像をクリックまたはドラッグしてこのエリアにアップロード',
  'playground.image.saveMask': 'マスクを保存',
  'playground.image.negativeMask': 'マスクを反転',
  'playground.image.brushSize': 'ブラシサイズ',
  'playground.image.download': '画像をダウンロード',
  'playground.image.generate': '生成',
  'playground.image.edit': '編集',
  'playground.image.fitview': 'ビューに合わせる',
  'playground.chat.aithought': 'CoT',
  'playground.chat.thinking': '考え中...',
  'playground.image.mask.uploaded': 'マスクがアップロードされました',
  'playground.image.mask.upload':
    'マスクをアップロード: アップロード後は追加の描画はできません。',
  'playground.params.frequency_penalty.tips':
    '-2.0から2.0の間の数値。正の値は、これまでのテキストでの出現頻度に基づいて新しいTokenをペナルティ化し、同じ行をそのまま繰り返す可能性を減らします。',
  'playground.params.presence_penalty.tips':
    '-2.0から2.0の間の数値。正の値は、これまでのテキストでの出現に基づいて新しいTokenをペナルティ化し、新しいトピックについて話す可能性を高めます。',
  'playground.image.origin': 'オリジナル',
  'playground.image.mask': 'マスク',
  'playground.image.negativeMask.tips':
    '1. 選択後は追加のマスクを描画できません。そのため、最初にマスクを描画してからオプションを選択してください。\n 2. マスク画像をアップロードすると、追加のマスクを生成することはできません。',
  'playground.model.noavailable.tips2':
    '期待するモデルが表示されない場合は、モデルが実行中で正しく分類されていることを確認してください。カテゴリが間違っている場合は、モデルの設定で手動で調整できます。',
  'playground.rerank.query.validate': 'クエリを入力してください。',
  'playground.image.generate.error':
    'エラーが発生し、画像を生成できませんでした。',
  'playground.uploadfile.sizeError':
    'ファイルサイズが上限を超えています。最大サイズ：{size}。',
  'playground.uploadImage.url.invalid':
    '画像の直接 URL を入力してください（例：https://.../image.png）。キャンセルするには ESC を押してください。',
  'playground.uploadImage.url.holder': '画像の URL を入力',
  'playground.uploadImage.url.button': 'URL から画像を追加',
  'playground.params.duration': '長さ（秒）',
  'playground.params.resolution': '解像度',
  'playground.params.taskType': 'タスクの種類',
  'playground.params.instructions': '指示',
  'playground.params.instructions.tips': '声のスタイルや感情に関する指示',
  'playground.params.maxTokens': '新規 Token の最大数',
  'playground.params.refAudio': '参照音声',
  'playground.params.refAudio.tips':
    '参照音声の URL を入力するか、音声ファイルをアップロードしてください。',
  'playground.params.refAudio.text': '参照音声の文字起こし（ICL モード用）',
  'playground.params.refAudio.vectorMode': '話者埋め込みのみ使用（ICL なし）',
  'playground.params.streamMode': 'ストリーミングを有効にする',
  'playground.speech.rules.refAudio':
    '参照音声の文字起こし、または話者埋め込みのいずれかを設定してください。',
  'playground.decision.state': '状態',
  'playground.decision.state.tooltip':
    'プレーンテキスト、または JSON オブジェクト/配列（例：チャットメッセージ）。判断の対象となる状況を記述します。',
  'playground.decision.state.invalidJson': 'JSON が無効です: {message}',
  'playground.decision.state.required': '状態を入力してください。',
  'playground.decision.run.noModel': '実行するにはモデルを選択してください。',
  'playground.decision.run': '判断を実行',
  'playground.decision.run.scope':
    '現在の状態とすべての質問で判断を実行します。',
  'playground.decision.answers.expand': '回答を展開',
  'playground.decision.answers.collapse': '回答を折りたたむ',
  'playground.decision.answers.resize': '回答パネルの高さを調整',
  'playground.decision.answers.resize.tooltip':
    'ドラッグまたは矢印キーで高さを調整します。',
  'playground.decision.questions': '質問',
  'playground.decision.questions.type.choice': '選択',
  'playground.decision.questions.type.score': '評価',
  'playground.decision.questions.type.noul': 'はい／いいえ',
  'playground.decision.questions.format': 'フォーマット',
  'playground.decision.questions.invalidJson': 'JSON が無効です: {message}',
  'playground.decision.questions.notObject':
    '質問は JSON オブジェクトである必要があります。',
  'playground.decision.answers': '回答',
  'playground.decision.answers.placeholder':
    '判断を実行すると、結果が表示されます。',
  'playground.decision.answers.empty': 'レスポンスに回答が含まれていません。',
  'playground.decision.answer.choice': '選択',
  'playground.decision.answer.score': 'スコア',
  'playground.decision.answer.confidence': '信頼度',
  'playground.decision.images.upload': '画像',
  'playground.decision.images.copyPlaceholder': 'プレースホルダーをコピー',
  'playground.decision.images.notReferenced': '未参照',
  'playground.decision.assets': 'アセット',
  'playground.decision.assets.tooltip':
    'assets マップとして送信される画像。state または questions(指示・基準)の任意の文字列内でプレースホルダー(例: img-1)で参照します。',
  'playground.decision.assets.empty':
    'アセットはありません。画像をアップロードすると img-N で参照できます。',
  'playground.decision.assets.deletedStillReferenced':
    'Assets から削除しましたが、Questions ではまだ {placeholders} が参照されています。必要に応じて質問を調整してください。',
  'playground.decision.error.incompatibleImageParam':
    'この推論エンジンは画像パラメータ "{field}" を受け付けません。アップロードした画像を削除して再試行するか、このエンジンがサポートする画像入力形式を確認してください。',
  'playground.decision.error.incompatibleImageInput':
    'この推論エンジンは今回のリクエストの画像入力形式に対応していません。アップロードした画像を削除して再試行するか、このエンジンがサポートする画像入力形式を確認してください。',
  'playground.tool': 'ツール',
  'playground.tools.title': 'ツール',
  'playground.tools.tips':
    'Function Calling を切り替え、OpenAI 互換の関数スキーマを追加します。組み込みサンプル（calculator、get_weather、get_current_time）は自動実行され、その他の関数はモック出力の入力を待機します。',
  'playground.tools.examples': 'サンプル',
  'playground.tools.definition': '定義',
  'playground.tools.tag.builtin': '組み込み',
  'playground.tools.tag.custom': 'カスタム',
  'playground.tools.modal.addTitle': '関数を追加',
  'playground.tools.modal.editTitle': '関数を編集',
  'playground.tools.modal.customHint':
    "OpenAI 関数の JSON スキーマ（'{' name, description, parameters '}'）を定義するか、サンプルを選択してください。",
  'playground.tools.error.empty': 'ツール定義 JSON は空にできません。',
  'playground.tools.error.invalidJson': '無効な JSON: {message}',
  'playground.tools.error.mustBeObject':
    'ツール定義は JSON オブジェクトである必要があります。',
  'playground.tools.error.invalidType':
    'ツールの "type" は "function" である必要があります。',
  'playground.tools.error.missingFunction':
    'ツール定義には "function" オブジェクトが必要です。',
  'playground.tools.error.invalidName':
    '関数名 "name" は必須で、英数字・アンダースコア・ハイフンのみ使用できます（最大 64 文字）。',
  'playground.tools.error.duplicateName':
    '"{name}" という名前のツールは既に存在します。',
  'playground.tools.error.invalidParameters':
    '関数の "parameters" は JSON Schema オブジェクトである必要があります。',
  'playground.tools.error.invalidDescription':
    '関数の "description" は文字列である必要があります。',
  'playground.tools.error.invalidStrict':
    '関数の "strict" は真偽値である必要があります。',
  'playground.tools.error.schemaMustBeObject':
    '{field} はオブジェクトである必要があります。',
  'playground.tools.error.schemaMustBeObjectType':
    '{field} は "object" である必要があります。',
  'playground.tools.error.schemaInvalidType':
    '{field} は有効な JSON Schema 型（string、number、integer、boolean、object、array、null）またはそれらの配列である必要があります。',
  'playground.tools.error.schemaMustBeString':
    '{field} は文字列である必要があります。',
  'playground.tools.error.schemaMustBeBoolean':
    '{field} は真偽値である必要があります。',
  'playground.tools.error.schemaMustBeNumber':
    '{field} は数値である必要があります。',
  'playground.tools.error.schemaMustBePositiveNumber':
    '{field} は正の数値である必要があります。',
  'playground.tools.error.schemaMustBeNonNegativeInteger':
    '{field} は 0 以上の整数である必要があります。',
  'playground.tools.error.schemaMustBeStringArray':
    '{field} は文字列の配列である必要があります。',
  'playground.tools.error.schemaMustBeNonEmptyArray':
    '{field} は空でない配列である必要があります。',
  'playground.tools.error.schemaMustBeSchemaArray':
    '{field} は空でないスキーマオブジェクトの配列である必要があります。',
  'playground.tools.error.schemaInvalidItems':
    '{field} はスキーマオブジェクトまたはスキーマオブジェクトの配列である必要があります。',
  'playground.tools.error.schemaInvalidAdditionalProperties':
    '{field} は真偽値またはスキーマオブジェクトである必要があります。',
  'playground.tools.error.schemaTooDeep': '{field} のネストが深すぎます。',
  'playground.tools.error.emptyMockOutput':
    'モックツール出力は空にできません。',
  'playground.tools.status.calling': '呼び出し中...',
  'playground.tools.status.completed': '完了',
  'playground.tools.status.error': 'エラー',
  'playground.tools.status.awaiting': '出力待ち',
  'playground.tools.arguments': '引数',
  'playground.tools.result': '結果',
  'playground.tools.mockOutput': 'モックツール出力',
  'playground.tools.mockOutput.hint':
    '続行するためのモック JSON またはテキストを入力してください',
  'playground.tools.submitOutput': 'ツール出力を送信'
};
